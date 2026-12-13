import pg from "pg";
import { readFileSync } from "node:fs";
export async function connect(
  url = process.env.DATABASE_URL,
  file = "encore.db"
) {
  let db;
  if (url) {
    const pool = new pg.Pool({ connectionString: url, max: 4, connectionTimeoutMillis: 8000, idleTimeoutMillis: 10000 });
    const run =
      (client) =>
      async (sql, args = []) =>
        (await client.query(sql, args)).rows;
    db = {
      query: run(pool),
      close: () => pool.end(),
      async transaction(fn) {
        const c = await pool.connect();
        try {
          await c.query("BEGIN");
          const result = await fn(run(c));
          await c.query("COMMIT");
          return result;
        } catch (e) {
          await c.query("ROLLBACK");
          throw e;
        } finally {
          c.release();
        }
      },
    };
  } else {
    if (process.env.NODE_ENV === "production")
      throw Error("DATABASE_URL required");
    const { DatabaseSync } = await import("node:sqlite");
    const local = new DatabaseSync(file);
    // Serialize the entire unit of work on SQLite's single connection.
    let tail = Promise.resolve();
    const queue = (fn) => {
      const job = tail.then(fn);
      tail = job.catch(() => {});
      return job;
    };
    function run(sql, args = []) {
      const values = [];
      const statement = sql
        .replace(/ FOR UPDATE/g, "")
        .replace(/\$(\d+)/g, (_, i) => {
          values.push(args[i - 1]);
          return "?";
        });
      return local.prepare(statement).all(...values);
    }
    db = {
      query: (...args) => queue(() => run(...args)),
      close: () => local.close(),
      transaction: (fn) =>
        queue(async () => {
          local.exec("BEGIN IMMEDIATE");
          try {
            const result = await fn(run);
            local.exec("COMMIT");
            return result;
          } catch (e) {
            local.exec("ROLLBACK");
            throw e;
          }
        }),
    };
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
