import logger from "../logger.js";
import { redisClient } from "../redisClient.js";

let subscriber;
let forwardUpdate;

export async function startCandleListener(onUpdate) {
  if (subscriber) return;
  forwardUpdate = onUpdate;

  subscriber = redisClient.duplicate();
  subscriber.on("error", (err) => {
    logger.error({ err }, "Erro no subscriber Redis (WS)");
  });

  await subscriber.connect();
  await subscriber.subscribe("candles:updated", async (message) => {
    try {
      const payload = JSON.parse(message);
      if (forwardUpdate) {
        await forwardUpdate(payload.symbol, payload.interval);
      }
    } catch (err) {
      logger.warn({ err, message }, "Mensagem inválida em candles:updated");
    }
  });

  logger.info("👂 Listener de candles conectado ao Redis");
}

