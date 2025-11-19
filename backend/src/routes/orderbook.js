import express from "express";
import {
  getOrderbook,
  getTop,
  getDepth
} from "../services/orderbookService.js";

const router = express.Router();

router.get("/:symbol", async (req, res) => {
  res.json(await getOrderbook(req.params.symbol));
});

router.get("/:symbol/top", async (req, res) => {
  res.json(await getTop(req.params.symbol));
});

router.get("/:symbol/depth", async (req, res) => {
  res.json(await getDepth(req.params.symbol));
});

export default router;
