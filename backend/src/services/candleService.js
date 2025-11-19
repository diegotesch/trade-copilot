import { db } from "../db.js";

export async function getLatest(symbol, interval) {
  const q = `
    SELECT * FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time DESC
    LIMIT 1
  `;
  return (await db.query(q, [symbol, interval])).rows[0];
}

export async function getRange(symbol, interval, start, end) {
  const q = `
    SELECT * FROM candles
    WHERE symbol = $1 AND interval = $2
      AND open_time BETWEEN $3 AND $4
    ORDER BY open_time ASC
  `;
  return (await db.query(q, [symbol, interval, start, end])).rows;
}

export async function getCompressed(symbol, interval, limit = 500) {
    const query = `
      SELECT 
        symbol,
        interval,
        time_bucket('${interval}', open_time) AS bucket,
        FIRST(open, open_time) AS open,
        MAX(high) AS high,
        MIN(low) AS low,
        LAST(close, open_time) AS close,
        SUM(volume) AS volume
      FROM candles
      WHERE symbol = $1
      GROUP BY symbol, interval, bucket
      ORDER BY bucket DESC
      LIMIT $2;
    `;
  
    const { rows } = await db.query(query, [symbol, limit]);
    return rows;
  }

export async function getPriceRange(symbol, interval, limit) {
  const q = `
    SELECT 
      MIN(low) AS low,
      MAX(high) AS high
    FROM candles
    WHERE symbol = $1 AND interval = $2
    LIMIT $3
  `;
  return (await db.query(q, [symbol, interval, limit])).rows[0];
}
