import express from "express";
import { getMetricsSnapshot } from "../metrics.js";

const router = express.Router();

router.get("/", (_, res) => {
  res.json(getMetricsSnapshot());
});

export default router;

