import axios from "axios";
import { getCache, setCache } from "../redisClient.js";

const TTL_ALL = 3;
const TTL_ONE = 2;
const TTL_24H = 10;

function key(...parts) {
  return ["tickers", ...parts].join(":");
}

export async function getAllTickers() {
  const redisKey = key("all");

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const { data } = await axios.get(
    "https://api.binance.com/api/v3/ticker/price"
  );

  await setCache(redisKey, data, TTL_ALL);
  return data;
}

export async function getTicker(symbol) {
  const redisKey = key("one", symbol);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const { data } = await axios.get(
    `https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`
  );

  await setCache(redisKey, data, TTL_ONE);
  return data;
}

export async function get24h() {
  const redisKey = key("stats24h");

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const { data } = await axios.get(
    "https://api.binance.com/api/v3/ticker/24hr"
  );

  await setCache(redisKey, data, TTL_24H);
  return data;
}
