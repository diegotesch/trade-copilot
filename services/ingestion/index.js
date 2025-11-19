import { CONFIG } from "./config.js";
import { getCandles } from "./binance.js";
import { db } from "./db.js";

// Aguarda banco ficar disponível (retry)
async function waitForDB() {
  while (true) {
    try {
      console.log("⏳ Tentando conectar ao DB...");
      await db.query("SELECT NOW()");
      console.log("✅ DB conectado!");
      return;
    } catch (err) {
      console.log("❌ DB indisponível, tentando novamente em 3s...");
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
  } catch (err) {
    console.error("❌ Erro ao salvar batch:", err?.message ?? err);
  }
}

async function cycle() {
  console.log(`🚀 Iniciando ciclo às ${new Date().toISOString()}`);

  for (const symbol of CONFIG.symbols) {
    for (const interval of CONFIG.intervals) {
      try {
        const candles = await getCandles(symbol, interval);

        if (!Array.isArray(candles)) {
          console.error(`⚠ Resposta inválida da API para ${symbol} (${interval})`);
          console.error("Conteúdo recebido:", candles);
          continue;
        }

        await saveCandlesBatch(candles);

        console.log(`✓ ${symbol} [${interval}] → ${candles.length} candles salvos`);
      } catch (err) {
        console.error(`❌ Erro em ${symbol} ${interval}:`, err?.message ?? err);
        console.error("🔍 Detalhes completos do erro:", JSON.stringify(err, null, 2));
      }
    }
  }

  console.log("⏳ Ciclo concluído.\n");
}

async function main() {
  await waitForDB();

  // primeiro ciclo imediato
  await cycle();

  // ciclos subsequentes
  setInterval(cycle, CONFIG.cycles * 1000);
}

main();
