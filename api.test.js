import { test, after } from "node:test";
import assert from "node:assert/strict";
import { connect } from "./db.js";
import { createApp } from "./app.js";
import { once } from "node:events";
import { unlinkSync } from "node:fs";
const file = "test-" + process.pid + ".db";
const db = await connect(process.env.TEST_DATABASE_URL || "", file);
import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
const app = createApp(db);
after(async () => {
  await db.close();
  if (!process.env.TEST_DATABASE_URL) unlinkSync(file);
});
async function call(path, status, token, body, method = body ? "POST" : "GET") {
  const req = new IncomingMessage(new Socket());
  const payload = JSON.stringify(body) || "";
  req.method = method;
  req.url = "/api/" + path;
  req.headers = {
    "content-type": "application/json",
    "content-length": String(Buffer.byteLength(payload)),
    authorization: "Bearer " + token,
  };
  req.push(Buffer.from(payload));
  req.push(null);
  const res = new ServerResponse(req);
  const data = await new Promise((resolve) => {
    res.end = (value) => resolve(JSON.parse(value));
    app(req, res);
  });
  if (status) assert.equal(res.statusCode, status, JSON.stringify(data));
  return status ? data : res.statusCode;
}
const credentials = {
  email: crypto.randomUUID() + "@example.org",
  password: "correct horse",
};
let user, admin, other;
test("registration ignores role injection and never returns password", async () => {
  user = await call("auth/register", 201, null, {
    ...credentials,
    role: "admin",
  });
  assert.equal(user.role, "user");
  assert.ok(user.token);
  assert.ok(!user.password);
});
test("duplicate email and incorrect password rejected", async () => {
  await call("auth/register", 409, null, credentials);
  await call("auth/login", 401, null, { ...credentials, password: "wrong" });
});
test("sessions load current role and reject invalid tokens", async () => {
  await call("events", 401, "bad");
  other = await call("auth/register", 201, null, {
    ...credentials,
    email: "b" + credentials.email,
  });
  await db.query("UPDATE users SET role='admin' WHERE email=$1", [other.email]);
  admin = await call("auth/login", 200, null, {
    ...credentials,
    email: other.email,
  });
  assert.equal(admin.role, "admin");
});
