import axios from "axios";

export async function getTrades(symbol, limit = 100) {
  const { data } = await axios.get(
    `https://api.binance.com/api/v3/trades?symbol=${symbol}&limit=${limit}`
  );
  return data;
}

export async function getRecentTrades(symbol, limit = 100) {
  const { data } = await axios.get(
    `https://api.binance.com/api/v3/trades?symbol=${symbol}&limit=${limit}`
  );
  return data;
}

export async function getAggTrades(symbol, limit = 100) {
  const { data } = await axios.get(
    `https://api.binance.com/api/v3/aggTrades?symbol=${symbol}&limit=${limit}`
  );
  return data;
}
