import axios from "axios";
import { getCache, setCache } from "../redisClient.js";

const TTL = 0.5; // 500ms - trades são muito dinâmicos

function key(...parts) {
  return ["trades", ...parts].join(":");
}

/** NORMAL TRADES */
export async function getTrades(symbol, limit = 100) {
  const redisKey = key("raw", symbol, limit);

  // cache
  const cached = await getCache(redisKey);
  if (cached) return cached;

  const { data } = await axios.get(
    `https://api.binance.com/api/v3/trades?symbol=${symbol}&limit=${limit}`
  );

  await setCache(redisKey, data, TTL);
  return data;
}

/** RECENT TRADES (mesmo endpoint da Binance) */
export async function getRecentTrades(symbol, limit = 100) {
  // Apenas reaproveita getTrades — evita duplicar requests
  return getTrades(symbol, limit);
}

/** AGGREGATED TRADES */
export async function getAggTrades(symbol, limit = 100) {
  const redisKey = key("agg", symbol, limit);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const { data } = await axios.get(
    `https://api.binance.com/api/v3/aggTrades?symbol=${symbol}&limit=${limit}`
  );

  await setCache(redisKey, data, TTL);
  return data;
}
