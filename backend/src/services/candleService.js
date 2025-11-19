import { db } from "../db.js";
import { getCache, setCache, getNamespaceVersion } from "../redisClient.js";

// TTLs
const TTL_LATEST = 3;
const TTL_RANGE = 10;
const TTL_COMPRESSED = 30;
const TTL_PRICE_RANGE = 8;

function key(...parts) {
  return ["candles", ...parts].join(":");
}

const VERSION_NS = "candles";

async function versionedKey(type, symbol, interval, ...parts) {
  const version = await getNamespaceVersion(VERSION_NS, symbol, interval);
  return key(type, symbol, interval, version, ...parts);
}

export async function getLatest(symbol, interval) {
  const redisKey = await versionedKey("latest", symbol, interval);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const q = `
    SELECT * FROM candles
    WHERE symbol = $1 AND interval = $2
    ORDER BY open_time DESC
    LIMIT 1
  `;
  const result = (await db.query(q, [symbol, interval])).rows[0];

  await setCache(redisKey, result, TTL_LATEST);
  return result;
}

export async function getRange(symbol, interval, start, end) {
  const redisKey = await versionedKey("range", symbol, interval, start, end);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const q = `
    SELECT * FROM candles
    WHERE symbol = $1 AND interval = $2
      AND open_time BETWEEN $3 AND $4
    ORDER BY open_time ASC
  `;
  const rows = (await db.query(q, [symbol, interval, start, end])).rows;

  await setCache(redisKey, rows, TTL_RANGE);
  return rows;
}

export async function getCompressed(symbol, interval, limit = 500) {
  const redisKey = await versionedKey("compressed", symbol, interval, limit);

  const cached = await getCache(redisKey);
  if (cached) return cached;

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

  await setCache(redisKey, rows, TTL_COMPRESSED);
  return rows;
}

export async function getPriceRange(symbol, interval, limit) {
  const redisKey = await versionedKey("priceRange", symbol, interval, limit);

  const cached = await getCache(redisKey);
  if (cached) return cached;

  const q = `
    SELECT 
      MIN(low) AS low,
      MAX(high) AS high
    FROM candles
    WHERE symbol = $1 AND interval = $2
    LIMIT $3
  `;
  const result = (await db.query(q, [symbol, interval, limit])).rows[0];

  await setCache(redisKey, result, TTL_PRICE_RANGE);
  return result;
}
