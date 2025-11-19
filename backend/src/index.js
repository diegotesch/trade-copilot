import express from "express";
import pinoHttp from "pino-http";
import { createServer } from "http";
import health from "./routes/health.js";
import candles from "./routes/candles.js";
import indicators from "./routes/indicators.js";
import market from "./routes/market.js";
import tickers from "./routes/tickers.js";
import trades from "./routes/trades.js";
import orderbook from "./routes/orderbook.js";
import metricsRoute from "./routes/metrics.js";
import logger from "./logger.js";
import { recordHttpMetric } from "./metrics.js";
import { initWebsocketServer } from "./ws/hub.js";
import { startCandleListener } from "./ws/candlesListener.js";

const app = express();
app.use(express.json());
app.use(pinoHttp({ logger }));

app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const durationNs = Number(process.hrtime.bigint() - start);
    const durationMs = durationNs / 1e6;
    recordHttpMetric(req.method, req.originalUrl, res.statusCode, durationMs);
  });
  next();
});

app.use("/health", health);
app.use("/candles", candles);
app.use("/indicators", indicators);
app.use("/market", market);
app.use("/tickers", tickers);
app.use("/trades", trades);
app.use("/orderbook", orderbook);
app.use("/metrics", metricsRoute);

const PORT = process.env.PORT || 3000;
const server = createServer(app);

const wsHub = initWebsocketServer(server);
startCandleListener(wsHub.broadcastUpdate)
  .catch((err) => logger.error({ err }, "Falha ao iniciar listener de candles"));

server.listen(PORT, () =>
  logger.info({ port: PORT }, "🚀 API rodando")
);
