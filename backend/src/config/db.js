import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

pool.query("SELECT NOW()")
  .then(() => console.log("[db] PostgreSQL connected"))
  .catch((err) => {
    console.error("[db] Connection failed. Full error below:");
    console.error(err);
  });
