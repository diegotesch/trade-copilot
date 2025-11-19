import express from "express";
import health from "./routes/health.js";
import candles from "./routes/candles.js";
import indicators from "./routes/indicators.js";
import market from "./routes/market.js";
import tickers from "./routes/tickers.js";
import trades from "./routes/trades.js";
import orderbook from "./routes/orderbook.js";

const app = express();
app.use(express.json());

app.use("/health", health);
app.use("/candles", candles);
app.use("/indicators", indicators);
app.use("/market", market);
app.use("/tickers", tickers);
app.use("/trades", trades);
app.use("/orderbook", orderbook);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`🚀 API rodando na porta ${PORT}`)
);
