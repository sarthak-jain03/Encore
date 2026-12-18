import jwt from "jsonwebtoken";
import * as Session from "../models/session.model.js";

export function validateCredentials(req, res, next) {
  const { email, password } = req.body;
  const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  if (typeof email !== "string" || !emailPattern.test(email.trim())) {
    return res.status(400).json({ error: "Enter a valid email and password" });
  }
  if (typeof password !== "string") {
    return res.status(400).json({ error: "Enter a valid email and password" });
  }

  if (Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: "Password must be at most 72 bytes" });
  }

  req.body.email = email.trim().toLowerCase();
  next();
}

export default async function auth(req, res, next) {
  const header = req.get("Authorization");
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Please sign in again" });
  }

  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, req.app.locals.jwtSecret, { algorithms: ["HS256"] });
    const user = await Session.findUser(req.db, decoded.id, token);

    if (!user) {
      return res.status(401).json({ error: "Please sign in again" });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: "Please sign in again" });
    }
    next(error);
  }
}

export function adminOnly(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
}
