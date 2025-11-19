import axios from "axios";
import { getCache, setCache } from "../redisClient.js";

const TTL = 0.3; // 300ms

function key(...parts) {
  return ["orderbook", ...parts].join(":");
}

export async function getOrderbook(symbol, limit = 50) {
  const redisKey = key(symbol, limit);

  // 1 — Tenta pegar do cache
  const cached = await getCache(redisKey);
  if (cached) return cached;

  // 2 — Se não tiver, busca da Binance
  const { data } = await axios.get(
    `https://api.binance.com/api/v3/depth?symbol=${symbol}&limit=${limit}`
  );

  // 3 — Salva no Redis com TTL ultra-curto
  await setCache(redisKey, data, TTL);

  return data;
}

export async function getTop(symbol) {
  // Não mexe no limite → top usa um depth curto
  const orderbook = await getOrderbook(symbol, 5);

  return {
    bestBid: orderbook.bids[0] || null,
    bestAsk: orderbook.asks[0] || null
  };
}

export async function getDepth(symbol, limit = 100) {
  // Depth usa o mesmo cache
  return getOrderbook(symbol, limit);
}
