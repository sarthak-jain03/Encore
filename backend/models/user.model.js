import { randomUUID } from "node:crypto";

export async function create(db, email, hash) {
  const users = await db.query(
    "INSERT INTO users(id, email, password_hash) VALUES($1, $2, $3) ON CONFLICT(email) DO NOTHING RETURNING id, email, role",
    [randomUUID(), email, hash]
  );
  return users[0];
}

export async function findByEmail(db, email) {
  const users = await db.query("SELECT * FROM users WHERE email = $1", [email]);
  return users[0];
}
