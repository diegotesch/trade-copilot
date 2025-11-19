import { WebSocketServer } from "ws";
import logger from "../logger.js";
import { getLatest } from "../services/candleService.js";
import {
  getSMA,
  getEMA,
  getRSI,
  getMACD,
  getBB
} from "../services/indicatorsService.js";

const DEFAULT_PERIODS = {
  sma: 14,
  ema: 12,
  rsi: 14,
  bb: 20
};

const clientStore = new Set();

function buildKey(symbol, interval) {
  return `${symbol}:${interval}`;
}

async function buildPayload(symbol, interval) {
  const latest = await getLatest(symbol, interval);
  const [sma, ema, rsi, macd, bb] = await Promise.all([
    getSMA(symbol, interval, DEFAULT_PERIODS.sma),
    getEMA(symbol, interval, DEFAULT_PERIODS.ema),
    getRSI(symbol, interval, DEFAULT_PERIODS.rsi),
    getMACD(symbol, interval),
    getBB(symbol, interval, DEFAULT_PERIODS.bb)
  ]);

  return {
    type: "update",
    symbol,
    interval,
    at: new Date().toISOString(),
    candle: latest,
    indicators: {
      [`sma${DEFAULT_PERIODS.sma}`]: sma,
      [`ema${DEFAULT_PERIODS.ema}`]: ema,
      [`rsi${DEFAULT_PERIODS.rsi}`]: rsi,
      macd,
      [`bb${DEFAULT_PERIODS.bb}`]: bb
    }
  };
}

async function dispatchUpdate(symbol, interval) {
  if (!clientStore.size) return;
  const key = buildKey(symbol, interval);

  let payload;
  for (const client of clientStore) {
    if (!client.subscriptions.has(key)) continue;
    if (!payload) {
      try {
        payload = await buildPayload(symbol, interval);
      } catch (err) {
        logger.error({ err, symbol, interval }, "Erro ao montar payload WS");
        return;
      }
    }
    try {
      client.send(JSON.stringify(payload));
    } catch (err) {
      logger.warn({ err }, "Falha ao enviar payload WS");
    }
  }
}

function parseMessage(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function handleMessage(socket, data) {
  const message = parseMessage(data);
  if (!message) {
    socket.send(JSON.stringify({ type: "error", message: "JSON inválido" }));
    return;
  }

  if (message.type === "subscribe") {
    const { symbol, interval } = message;
    if (!symbol || !interval) {
      socket.send(JSON.stringify({ type: "error", message: "symbol/interval obrigatórios" }));
      return;
    }
    const key = buildKey(symbol, interval);
    socket.subscriptions.add(key);
    socket.send(JSON.stringify({ type: "subscribed", symbol, interval }));
    logger.debug({ symbol, interval }, "WS subscribed");
    return;
  }

  if (message.type === "unsubscribe") {
    const { symbol, interval } = message;
    if (!symbol || !interval) return;
    const key = buildKey(symbol, interval);
    socket.subscriptions.delete(key);
    socket.send(JSON.stringify({ type: "unsubscribed", symbol, interval }));
    return;
  }

  socket.send(JSON.stringify({ type: "error", message: "tipo de mensagem desconhecido" }));
}

function cleanupSocket(socket) {
  clientStore.delete(socket);
}

export function initWebsocketServer(server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (socket) => {
    socket.subscriptions = new Set();
    clientStore.add(socket);
    socket.send(JSON.stringify({ type: "welcome", message: "Conectado ao Trade Copilot WS" }));

    socket.on("message", (data) => handleMessage(socket, data));
    socket.on("close", () => cleanupSocket(socket));
    socket.on("error", (err) => logger.warn({ err }, "WS socket error"));
  });

  logger.info("🌐 WebSocket ativo em /ws");

  return {
    broadcastUpdate: dispatchUpdate
  };
}

