import axios from "axios";

export async function getAllTickers() {
  const { data } = await axios.get("https://api.binance.com/api/v3/ticker/price");
  return data;
}

export async function getTicker(symbol) {
  const { data } = await axios.get(
    `https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`
  );
  return data;
}

export async function get24h() {
  const { data } = await axios.get("https://api.binance.com/api/v3/ticker/24hr");
  return data;
}
