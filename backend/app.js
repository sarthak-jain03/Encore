import express from "express";
import { randomBytes } from "node:crypto";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";

const developmentSecret = randomBytes(48).toString("hex");

export function createApp(db) {
  const app = express();
  if (!process.env.JWT_SECRET && (process.env.NODE_ENV === "production" || process.env.VERCEL)) {
    throw new Error("Set JWT_SECRET before starting the server");
  }
  app.locals.jwtSecret = process.env.JWT_SECRET || developmentSecret;

  app.use(express.json({ limit: "32kb" }));
  app.use("/api", (req, res, next) => {
    req.db = db;
    next();
  });

  app.use("/api", authRoutes);
  app.use("/api/events", eventRoutes);
  app.use("/api/bookings", bookingRoutes);

  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
  app.use(handleError);
  return app;
}

function handleError(error, req, res, next) {
  if (error.code === "23505" || error.message.includes("UNIQUE constraint")) {
    if (req.path.startsWith("/api/auth/")) {
      return res.status(409).json({ error: "Email already registered" });
    }
    return res.status(409).json({ error: "Event code already exists" });
  }
  if (error.status) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error.message);
  res.status(500).json({ error: "Unexpected server error" });
}
