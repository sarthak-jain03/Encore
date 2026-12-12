import express from "express";
import {
  scrypt,
  randomBytes,
  createHash,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
const digest = (value) => createHash("sha256").update(value).digest("hex");
export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(Error(message), { status });
}
export const route = (fn) => (req, res, next) =>
  Promise.resolve()
    .then(() => fn(req, res, next))
    .catch(next);
export async function hashPassword(
  password,
  salt = randomBytes(16).toString("hex")
) {
  return salt + ":" + (await derive(password, salt, 64)).toString("hex");
}
export function createApp(db) {
  const app = express();
  app.use(express.json({ limit: "32kb" }));
  for (const action of ["register", "login"])
    app.post(
      "/api/auth/" + action,
      route(async (req, res) => {
        const email =
          typeof req.body.email === "string"
            ? req.body.email.trim().toLowerCase()
            : "";
        const password = req.body.password;
        check(
          /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) &&
            typeof password === "string" &&
            password.length <= 256,
          "Enter a valid email and password"
        );
        const register = action === "register";
        if (register) {
          check(password.length >= 8, "Use at least 8 characters");
          await db.query(
            "INSERT INTO users(id,email,password_hash) VALUES($1,$2,$3)",
            [randomUUID(), email, await hashPassword(password)]
          );
        }
        const [user] = await db.query("SELECT * FROM users WHERE email=$1", [
          email,
        ]);
        if (!register)
          check(
            user &&
              timingSafeEqual(
                Buffer.from(user.password_hash),
                Buffer.from(
                  await hashPassword(password, user.password_hash.split(":")[0])
                )
              ),
            "Incorrect email or password",
            401
          );
        const token = randomBytes(32).toString("hex");
        await db.query("INSERT INTO sessions VALUES($1,$2,$3)", [
          digest(token),
          user.id,
          Date.now() + 86400000,
        ]);
        res
          .status(register ? 201 : 200)
          .json({ token, email, role: user.role });
      })
    );
  app.use(
    "/api",
    route(async (req, res, next) => {
      const token = req.get("authorization")?.match(/^Bearer (\w+)$/)?.[1];
      const [user] = await db.query(
        "SELECT u.id,u.role FROM sessions s JOIN users u ON s.user_id=u.id WHERE digest=$1 AND expires>$2",
        [digest(token || ""), Date.now()]
      );
      check(user, "Please sign in again", 401);
      req.user = user;
      req.digest = digest(token);
      next();
    })
  );
  app.post(
    "/api/logout",
    route(async (req, res) => {
      await db.query("DELETE FROM sessions WHERE digest=$1", [req.digest]);
      res.json({ ok: true });
    })
  );
  events(app, db);
  bookings(app, db);
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
  app.use((err, req, res, next) => {
    if (err.code === "23505" || err.message.includes("UNIQUE constraint"))
      return res.status(409).json({
        error: req.path.includes("auth")
          ? "Email already registered"
          : "Event code already exists",
      });
    if (!err.status) console.error(err.message);
    res
      .status(err.status || 500)
      .json({ error: err.status ? err.message : "Unexpected server error" });
  });
  return app;
}

import { events } from "./events.js";

import { bookings } from "./bookings.js";
