import { createApp } from "../backend/app.js";
import { connect } from "../backend/db.js";

// Concurrent requests on one warm instance share the same database pool.
export function makeHandler(openDatabase) {
  let appPromise;
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "private, no-store");
    let app;
    try {
      appPromise ??= openDatabase().then(createApp);
      app = await appPromise;
    } catch (error) {
      appPromise = undefined;
      console.error("Database startup failed", error.code || error.name);
      res.statusCode = 503;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Database unavailable. Please try again." }));
      return;
    }
    return app(req, res);
  };
}

export default makeHandler(async () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET required");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
  return connect();
});
