import pg from "pg";
import { readFileSync } from "node:fs";

function connectPostgres(url) {
  const pool = new pg.Pool({
    connectionString: url,
    max: 4,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000
  });

  async function query(sql, values = []) {
    const result = await pool.query(sql, values);
    return result.rows;
  }

  async function transaction(work, details) {
    const client = await pool.connect();

    // Every query in a transaction must use the same connection.
    async function runQuery(sql, values = []) {
      const result = await client.query(sql, values);
      return result.rows;
    }

    try {
      await client.query("BEGIN");
      const result = await work(runQuery, details);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  return { query, transaction, close: () => pool.end() };
}

export async function connect(url = process.env.DATABASE_URL, file = "encore.db") {
  let db;
  if (url) {
    db = connectPostgres(url);
  } else {
    if (process.env.NODE_ENV === "production") throw Error("DATABASE_URL required");
    const { connectSqlite } = await import("./sqlite.js");
    db = await connectSqlite(file);
  }
  try {
    const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
    for (const sql of schema.split(";")) {
      if (sql.trim()) await db.query(sql);
    }
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
