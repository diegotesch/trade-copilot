import { db } from "../db.js";
import { getCache, setCache, getNamespaceVersion } from "../redisClient.js";

const TTL = 5; // indicadores mudam pouco, 5s é ideal

// Helper para chave Redis
function key(...parts) {
  return ["ind", ...parts].join(":");
}

const VERSION_NS = "candles";

async function versionedKey(type, symbol, interval, ...parts) {
  const version = await getNamespaceVersion(VERSION_NS, symbol, interval);
  return key(type, symbol, interval, version, ...parts);
}

// Helper para extrair closes numéricos
function getNumericArray(rows) {
  return rows.map(r => parseFloat(r.close));
}

/** =====================
 *       SMA
 * ===================== */
export async function getSMA(symbol, interval, period) {
  const redisKey = await versionedKey("sma", symbol, interval, period);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const q = `
    SELECT close FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time DESC
    LIMIT $3
  `;
  const rows = (await db.query(q, [symbol, interval, period])).rows;
  const closes = getNumericArray(rows);

  const sma = closes.reduce((a, b) => a + b, 0) / period;

  await setCache(redisKey, sma, TTL);
  return sma;
}

/** =====================
 *       EMA
 * ===================== */
export async function getEMA(symbol, interval, period) {
  const redisKey = await versionedKey("ema", symbol, interval, period);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const q = `
    SELECT close FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time DESC
    LIMIT $3
  `;
  const rows = (await db.query(q, [symbol, interval, period * 2])).rows;
  const values = getNumericArray(rows);
  const k = 2 / (period + 1);

  const ema = values.reverse().reduce((ema, price) =>
    ema * (1 - k) + price * k
  );

  await setCache(redisKey, ema, TTL);
  return ema;
}

/** =====================
 *        RSI
 * ===================== */
export async function getRSI(symbol, interval, period) {
  const redisKey = await versionedKey("rsi", symbol, interval, period);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const q = `
    SELECT close FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time ASC
  `;
  const rows = (await db.query(q, [symbol, interval])).rows;
  const prices = rows.map(r => r.close);

  let gains = 0, losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }

  const avgGain = gains / period;
  const avgLoss = losses / period;

  const rs = avgGain / (avgLoss || 1);
  const rsi = 100 - 100 / (1 + rs);

  await setCache(redisKey, rsi, TTL);
  return rsi;
}

/** =====================
 *        MACD
 * ===================== */
export async function getMACD(symbol, interval) {
  const redisKey = await versionedKey("macd", symbol, interval);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  // reusa EMA já com cache
  const macd = await getEMA(symbol, interval, 12) - await getEMA(symbol, interval, 26);

  await setCache(redisKey, macd, TTL);
  return macd;
}

/** =====================
 *     Bollinger Bands
 * ===================== */
export async function getBB(symbol, interval, period = 20) {
  const redisKey = await versionedKey("bb", symbol, interval, period);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const q = `
    SELECT close FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time DESC
    LIMIT $3
  `;
  const rows = (await db.query(q, [symbol, interval, period])).rows;
  const closes = rows.map(r => r.close);

  const sma = closes.reduce((a, b) => a + b, 0) / period;

  const variance = closes.reduce((a, b) =>
    a + Math.pow(b - sma, 2), 0
  ) / period;

  const std = Math.sqrt(variance);

  const result = {
    middle: sma,
    upper: sma + 2 * std,
    lower: sma - 2 * std
  };

  await setCache(redisKey, result, TTL);
  return result;
}
