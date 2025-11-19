import pg from "pg";
const { Pool } = pg;

export const db = new Pool({
  host: "timescaledb",   // <-- IMPORTANTE!!
  port: 5432,
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASS || "postgres",
  database: process.env.DB_NAME || "market"
});
