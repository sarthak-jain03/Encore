import { createHash } from "node:crypto";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function create(db, userId, token) {
  const expires = Date.now() + 24 * 60 * 60 * 1000;
  await db.query(
    "INSERT INTO sessions(digest, user_id, expires) VALUES($1, $2, $3)",
    [hashToken(token), userId, expires]
  );
}

export async function findUser(db, userId, token) {
  const users = await db.query(
    `SELECT users.id, users.role FROM users
     JOIN sessions ON users.id = sessions.user_id
     WHERE users.id = $1 AND sessions.digest = $2 AND sessions.expires > $3`,
    [userId, hashToken(token), Date.now()]
  );
  return users[0];
}

export async function remove(db, token) {
  await db.query("DELETE FROM sessions WHERE digest = $1", [hashToken(token)]);
}
