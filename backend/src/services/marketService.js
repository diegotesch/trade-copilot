import { db } from "../db.js";

/** MARKET SUMMARY */
export async function marketSummary() {
  const q = `
    SELECT symbol, price, change
    FROM (
      SELECT 
        symbol,
        close AS price,
        close - LAG(close) OVER (
          PARTITION BY symbol 
          ORDER BY open_time
        ) AS change,
        open_time
      FROM candles
      WHERE interval = '1h'
    ) t
    ORDER BY open_time DESC
    LIMIT 100;
  `;
  return (await db.query(q)).rows;
}


/** HEATMAP */
export async function heatmap() {
  const q = `
    SELECT 
      symbol,
      AVG(close) AS avg_price,
      MAX(high) AS high,
      MIN(low) AS low
    FROM candles
    WHERE interval = '1h'
    GROUP BY symbol;
  `;
  return (await db.query(q)).rows;
}


/** TOP GAINERS */
export async function topGainers(limit = 10) {
  const q = `
    SELECT symbol, pct
    FROM (
      SELECT 
        symbol,
        close,
        LAG(close) OVER (
          PARTITION BY symbol 
          ORDER BY open_time
        ) AS prev_close,
        (close - LAG(close) OVER (
          PARTITION BY symbol 
          ORDER BY open_time
        )) / NULLIF(LAG(close) OVER (
          PARTITION BY symbol 
          ORDER BY open_time
        ), 0) AS pct
      FROM candles
      WHERE interval = '1h'
    ) t
    WHERE pct IS NOT NULL
    ORDER BY pct DESC
    LIMIT $1;
  `;
  return (await db.query(q, [limit])).rows;
}


/** TOP LOSERS */
export async function topLosers(limit = 10) {
  const q = `
    SELECT symbol, pct
    FROM (
      SELECT 
        symbol,
        close,
        LAG(close) OVER (
          PARTITION BY symbol 
          ORDER BY open_time
        ) AS prev_close,
        (close - LAG(close) OVER (
          PARTITION BY symbol 
          ORDER BY open_time
        )) / NULLIF(LAG(close) OVER (
          PARTITION BY symbol 
          ORDER BY open_time
        ), 0) AS pct
      FROM candles
      WHERE interval = '1h'
    ) t
    WHERE pct IS NOT NULL
    ORDER BY pct ASC
    LIMIT $1;
  `;
  return (await db.query(q, [limit])).rows;
}


/** DOMINANCE */
export async function dominance() {
  const q = `
    SELECT symbol, SUM(volume) AS vol
    FROM candles
    GROUP BY symbol
    ORDER BY vol DESC
    LIMIT 10;
  `;
  return (await db.query(q)).rows;
}
