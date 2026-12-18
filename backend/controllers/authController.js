import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import * as User from "../models/user.model.js";
import * as Session from "../models/session.model.js";

async function sendToken(user, res, status = 200) {
  const token = jwt.sign({ id: user.id }, res.app.locals.jwtSecret, {
    expiresIn: "24h",
    jwtid: randomUUID()
  });

  await Session.create(res.req.db, user.id, token);
  res.status(status).json({ token, email: user.email, role: user.role });
}

export const signup = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (password.length < 8)
      return res.status(400).json({ error: "Use at least 8 characters" });

    const existingUser = await User.findByEmail(req.db, email);
    if (existingUser)
      return res.status(409).json({ error: "Email already registered" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create(req.db, email, hashedPassword);
    if (!user) return res.status(409).json({ error: "Email already registered" });

    await sendToken(user, res, 201);
  } catch (error) {
    res.status(500).json({ error: "Registration failed" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findByEmail(req.db, email);
    if (!user)
      return res.status(401).json({ error: "Incorrect email or password" });

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch)
      return res.status(401).json({ error: "Incorrect email or password" });

    await sendToken(user, res);
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
};

export const logout = async (req, res) => {
  try {
    await Session.remove(req.db, req.token);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: "Logout failed" });
  }
};
