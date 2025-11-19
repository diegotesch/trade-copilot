import { createClient } from "redis";
import logger from "./logger.js";
import { recordCacheHit, recordCacheMiss } from "./metrics.js";

const client = createClient({
  url: process.env.REDIS_URL || "redis://redis:6379"
});

const VERSION_PREFIX = "cache:version";

client.on("error", (err) => {
  logger.error({ err }, "❌ Redis error");
});

client.on("connect", () => {
  logger.info("🔌 Redis conectado");
});

await client.connect();

function namespaceFromKey(key = "") {
  return key.split(":")[0] || "default";
}

export async function getCache(key) {
  const ns = namespaceFromKey(key);
  const started = Date.now();
  const data = await client.get(key);
  const durationMs = Date.now() - started;

  if (data) {
    recordCacheHit(ns);
    logger.debug({ key, ns, durationMs }, "Redis cache hit");
    try {
      return JSON.parse(data);
    } catch (err) {
      logger.warn({ key, err }, "Falha ao parsear cache");
      return null;
    }
  }

  recordCacheMiss(ns);
  logger.debug({ key, ns, durationMs }, "Redis cache miss");
  return null;
}

export async function setCache(key, value, ttl = 60) {
  const payload = JSON.stringify(value);

  if (ttl === undefined || ttl === null) {
    await client.set(key, payload);
    logger.debug({ key, ttl: "none" }, "Redis cache set");
    return;
  }

  if (ttl < 1) {
    const ttlMs = Math.max(1, Math.round(ttl * 1000));
    await client.set(key, payload, { PX: ttlMs });
    logger.debug({ key, ttlMs }, "Redis cache set");
  } else {
    const ttlSeconds = Math.max(1, Math.round(ttl));
    await client.set(key, payload, { EX: ttlSeconds });
    logger.debug({ key, ttlSeconds }, "Redis cache set");
  }
}

export async function delCache(key) {
  await client.del(key);
  logger.debug({ key }, "Redis cache delete");
}

function versionKey(parts) {
  return [VERSION_PREFIX, ...parts].join(":");
}

export async function getNamespaceVersion(...parts) {
  const key = versionKey(parts);
  const version = await client.get(key);
  return version ?? "0";
}

export async function bumpNamespaceVersion(...parts) {
  const key = versionKey(parts);
  return client.incr(key);
}

export { client as redisClient };
