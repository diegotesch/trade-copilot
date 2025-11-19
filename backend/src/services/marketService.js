import { db } from "../db.js";
import { getCache, setCache } from "../redisClient.js";

/** MARKET SUMMARY */
export async function marketSummary() {
  const cacheKey = "market:summary";
  const cached = await getCache(cacheKey);
  if (cached) return cached;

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

  const result = (await db.query(q)).rows;
  await setCache(cacheKey, result, 30); // 30s
  return result;
}


/** HEATMAP */
export async function heatmap() {
  const cacheKey = "market:heatmap";
  const cached = await getCache(cacheKey);
  if (cached) return cached;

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

  const result = (await db.query(q)).rows;
  await setCache(cacheKey, result, 60); // 1 min
  return result;
}


/** TOP GAINERS */
export async function topGainers(limit = 10) {
  const cacheKey = `market:topGainers:${limit}`;
  const cached = await getCache(cacheKey);
  if (cached) return cached;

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

  const result = (await db.query(q, [limit])).rows;
  await setCache(cacheKey, result, 30);
  return result;
}


/** TOP LOSERS */
export async function topLosers(limit = 10) {
  const cacheKey = `market:topLosers:${limit}`;
  const cached = await getCache(cacheKey);
  if (cached) return cached;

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

  const result = (await db.query(q, [limit])).rows;
  await setCache(cacheKey, result, 30);
  return result;
}


/** DOMINANCE */
export async function dominance() {
  const cacheKey = "market:dominance";
  const cached = await getCache(cacheKey);
  if (cached) return cached;

  const q = `
    SELECT symbol, SUM(volume) AS vol
    FROM candles
    GROUP BY symbol
    ORDER BY vol DESC
    LIMIT 10;
  `;

  const result = (await db.query(q)).rows;
  await setCache(cacheKey, result, 300); // 5 min
  return result;
}
