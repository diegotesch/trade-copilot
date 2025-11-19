import express from "express";
import {
  getAllTickers,
  getTicker,
  get24h
} from "../services/tickersService.js";

const router = express.Router();

router.get("/", async (_, res) => {
  res.json(await getAllTickers());
});

router.get("/stats/24h", async (_, res) => {
    res.json(await get24h());
  });

router.get("/:symbol", async (req, res) => {
  res.json(await getTicker(req.params.symbol));
});


export default router;
