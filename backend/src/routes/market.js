import express from "express";
import {
  marketSummary,
  heatmap,
  topGainers,
  topLosers,
  dominance
} from "../services/marketService.js";

const router = express.Router();

router.get("/summary", async (_, res) => {
  res.json(await marketSummary());
});

router.get("/heatmap", async (_, res) => {
  res.json(await heatmap());
});

router.get("/top-gainers", async (req, res) => {
  res.json(await topGainers(req.query.limit || 10));
});

router.get("/top-losers", async (req, res) => {
  res.json(await topLosers(req.query.limit || 10));
});

router.get("/dominance", async (_, res) => {
  res.json(await dominance());
});

export default router;
