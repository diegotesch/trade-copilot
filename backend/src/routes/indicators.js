import express from "express";
import {
  getSMA,
  getEMA,
  getRSI,
  getMACD,
  getBB
} from "../services/indicatorsService.js";

const router = express.Router();

router.get("/sma", async (req, res) => {
  res.json(await getSMA(req.query.symbol, req.query.interval, req.query.period));
});

router.get("/ema", async (req, res) => {
  res.json(await getEMA(req.query.symbol, req.query.interval, req.query.period));
});

router.get("/rsi", async (req, res) => {
  res.json(await getRSI(req.query.symbol, req.query.interval, req.query.period));
});

router.get("/macd", async (req, res) => {
  res.json(await getMACD(req.query.symbol, req.query.interval));
});

router.get("/bb", async (req, res) => {
  res.json(await getBB(req.query.symbol, req.query.interval, req.query.period));
});

export default router;
