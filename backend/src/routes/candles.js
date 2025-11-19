import express from "express";
import {
  getLatest,
  getRange,
  getCompressed,
  getPriceRange
} from "../services/candleService.js";

const router = express.Router();

router.get("/latest/:symbol/:interval", async (req, res) => {
  res.json(await getLatest(req.params.symbol, req.params.interval));
});

router.get("/range", async (req, res) => {
  const { symbol, interval, start, end } = req.query;
  res.json(await getRange(symbol, interval, start, end));
});

router.get("/compressed", async (req, res) => {
  const { symbol, interval, limit } = req.query;
  res.json(await getCompressed(symbol, interval, limit));
});

router.get("/price-range", async (req, res) => {
  const { symbol, interval, limit } = req.query;
  res.json(await getPriceRange(symbol, interval, limit));
});

export default router;
