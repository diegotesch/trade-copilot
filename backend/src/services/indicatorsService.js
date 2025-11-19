import { db } from "../db.js";

// helper
function getNumericArray(rows) {
  return rows.map(r => parseFloat(r.close));
}

export async function getSMA(symbol, interval, period) {
  const q = `
    SELECT close FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time DESC
    LIMIT $3
  `;
  const rows = (await db.query(q, [symbol, interval, period])).rows;
  const closes = getNumericArray(rows);
  return closes.reduce((a, b) => a + b, 0) / period;
}

export async function getEMA(symbol, interval, period) {
  const q = `
    SELECT close FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time DESC
    LIMIT $3
  `;
  const rows = (await db.query(q, [symbol, interval, period * 2])).rows;
  const values = getNumericArray(rows);
  const k = 2 / (period + 1);

  return values.reverse().reduce((ema, price) => ema * (1 - k) + price * k);
}

export async function getRSI(symbol, interval, period) {
  const q = `
    SELECT close FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time ASC
  `;
  const rows = (await db.query(q, [symbol, interval])).rows;
  const prices = rows.map(r => r.close);

  let gains = 0, losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }

  const avgGain = gains / period;
  const avgLoss = losses / period;

  const rs = avgGain / (avgLoss || 1);
  return 100 - 100 / (1 + rs);
}

export async function getMACD(symbol, interval) {
  return {
    macd: await getEMA(symbol, interval, 12) - await getEMA(symbol, interval, 26)
  };
}

export async function getBB(symbol, interval, period = 20) {
  const q = `
    SELECT close FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time DESC
    LIMIT $3
  `;
  const rows = (await db.query(q, [symbol, interval, period])).rows;
  const closes = rows.map(r => r.close);

  const sma =
    closes.reduce((a, b) => a + b, 0) / period;

  const variance =
    closes.reduce((a, b) => a + Math.pow(b - sma, 2), 0) / period;

  const std = Math.sqrt(variance);

  return {
    middle: sma,
    upper: sma + 2 * std,
    lower: sma - 2 * std
  };
}
