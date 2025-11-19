import pkg from "pg";
import logger from "./logger.js";
import { recordDbQuery } from "./metrics.js";

const { Pool } = pkg;

const pool = new Pool({
  host: "timescaledb",
  port: 5432,
  user: "postgres",
  password: "postgres",
  database: "market"
});

export const db = {
  query: async (...args) => {
    const started = Date.now();
    try {
      return await pool.query(...args);
    } finally {
      const durationMs = Date.now() - started;
      recordDbQuery(durationMs);
      logger.debug({ durationMs }, "DB query executed");
    }
  }
};
