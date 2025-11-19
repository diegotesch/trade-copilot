import express from "express";
import {
  getTrades,
  getRecentTrades,
  getAggTrades
} from "../services/tradesService.js";

const router = express.Router();

router.get("/:symbol", async (req, res) => {
  res.json(await getTrades(req.params.symbol));
});

router.get("/:symbol/recent", async (req, res) => {
  res.json(await getRecentTrades(req.params.symbol));
});

router.get("/:symbol/agg", async (req, res) => {
  res.json(await getAggTrades(req.params.symbol));
});

export default router;
