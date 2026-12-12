import { createApp } from "./app.js";
import { connect } from "./db.js";
import express from "express";
const app = createApp(await connect());
if (process.argv.includes("--dev")) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: "frontend",
    server: { middlewareMode: true, hmr: false },
  });
  app.use(vite.middlewares);
} else app.use(express.static("frontend/dist"));
const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log("Encore on http://localhost:" + port));
