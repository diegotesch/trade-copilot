import { CONFIG } from "./config.js";
import { getCandles } from "./binance.js";
import { db } from "./db.js";
import { bumpCandlesVersion, emitCandleUpdate } from "./redisClient.js";
import { logger } from "./logger.js";

// Aguarda banco ficar disponível (retry)
async function waitForDB() {
  while (true) {
    try {
      logger.info("⏳ Tentando conectar ao DB...");
      await db.query("SELECT NOW()");
      logger.info("✅ DB conectado!");
      return;
    } catch (err) {
      logger.warn({ err }, "❌ DB indisponível, tentando novamente em 3s...");
      await new Promise(res => setTimeout(res, 3000));
    }
  }
}

async function saveCandlesBatch(candles) {
  if (!candles.length) return;

  const query = `
    INSERT INTO candles (symbol, interval, open_time, open, high, low, close, volume)
    VALUES 
    ${candles.map((_, i) =>
      `($${i * 8 + 1}, $${i * 8 + 2}, $${i * 8 + 3}, $${i * 8 + 4}, $${i * 8 + 5}, $${i * 8 + 6}, $${i * 8 + 7}, $${i * 8 + 8})`
    ).join(",")}
    ON CONFLICT DO NOTHING
  `;

  const params = candles.flatMap(c => [
    c.symbol,
    c.interval,
    c.open_time,
    c.open,
    c.high,
    c.low,
    c.close,
    c.volume
  ]);

  try {
    await db.query(query, params);
    logger.debug({ batchSize: candles.length }, "💾 Batch salvo");
  } catch (err) {
    logger.error({ err }, "❌ Erro ao salvar batch");
  }
}

async function cycle() {
  logger.info({ at: new Date().toISOString() }, "🚀 Iniciando ciclo");

  for (const symbol of CONFIG.symbols) {
    for (const interval of CONFIG.intervals) {
      try {
        const candles = await getCandles(symbol, interval);

        if (!Array.isArray(candles)) {
          logger.warn({ symbol, interval, payload: candles }, "⚠ Resposta inválida da API");
          continue;
        }

        await saveCandlesBatch(candles);
        await bumpCandlesVersion(symbol, interval);
        await emitCandleUpdate(symbol, interval);

        logger.info({
          symbol,
          interval,
          candles: candles.length
        }, "✓ Candles salvos e cache invalidado");
      } catch (err) {
        logger.error({
          symbol,
          interval,
          err
        }, "❌ Erro durante ingestão");
      }
    }
  }

  logger.info("⏳ Ciclo concluído.");
}

async function main() {
  await waitForDB();

  // primeiro ciclo imediato
  await cycle();

  // ciclos subsequentes
  setInterval(cycle, CONFIG.cycles * 1000);
}

main();
