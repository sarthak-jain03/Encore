import { DatabaseSync } from "node:sqlite";

// Only local development and tests use this file.
export function connectSqlite(file) {
  const db = new DatabaseSync(file);
  let pending = Promise.resolve();

  // SQLite shares one connection, so wait for the previous operation to finish.
  function enqueue(operation) {
    const result = pending.then(operation);
    pending = result.catch(() => {});
    return result;
  }

  function runQuery(sql, values = []) {
    const statement = sql.replaceAll(" FOR UPDATE", "");
    const params = {};
    for (let i = 0; i < values.length; i++) {
      params["$" + (i + 1)] = values[i];
    }
    return db.prepare(statement).all(params);
  }

  function query(sql, values) {
    return enqueue(() => runQuery(sql, values));
  }

  async function runTransaction(work, details) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = await work(runQuery, details);
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  function transaction(work, details) {
    return enqueue(() => runTransaction(work, details));
  }

  return { query, transaction, close: () => db.close() };
}
