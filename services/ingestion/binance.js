import axios from "axios";

export async function getCandles(symbol, interval, limit = 500) {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;

  const { data } = await axios.get(url);

  return data.map(c => ({
    symbol,
    interval,
    open_time: new Date(c[0]).toISOString(), // 🔧 ISO timestamp preventivo
    open: parseFloat(c[1]),
    high: parseFloat(c[2]),
    low: parseFloat(c[3]),
    close: parseFloat(c[4]),
    volume: parseFloat(c[5]),
  }));
}
