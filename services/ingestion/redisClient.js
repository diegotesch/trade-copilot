import { createClient } from "redis";
import { logger } from "./logger.js";

const client = createClient({
  url: process.env.REDIS_URL || "redis://redis:6379"
});

const VERSION_PREFIX = "cache:version";
const CHANNEL_CANDLES = "candles:updated";

client.on("error", (err) => {
  logger.error({ err }, "❌ Redis (ingestion) error");
});

client.on("connect", () => {
  logger.info("🔌 Redis (ingestion) conectado");
});

await client.connect();

function versionKey(parts) {
  return [VERSION_PREFIX, ...parts].join(":");
}

export async function bumpCandlesVersion(symbol, interval) {
  await client.incr(versionKey(["candles", symbol, interval]));
  logger.debug({ symbol, interval }, "🔁 Versão de cache incrementada");
}

export async function emitCandleUpdate(symbol, interval) {
  const payload = JSON.stringify({
    symbol,
    interval,
    updatedAt: new Date().toISOString()
  });
  await client.publish(CHANNEL_CANDLES, payload);
  logger.debug({ symbol, interval }, "📢 Evento de candle publicado");
}

process.on("SIGINT", async () => {
  await client.quit();
  process.exit(0);
});

