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
const event = {
  code: crypto.randomUUID(),
  name: "Monsoon",
  venue: "Pune",
  category: "Music",
  date: new Date(Date.now() + 86400000).toISOString(),
  price: 199.95,
  seats: 3,
};
let id, path;
test("only admins can publish valid events", async () => {
  await call("events", 403, user.token, event);
  await call("events", 400, admin.token, { ...event, price: -1 });
  id = (await call("events", 201, admin.token, event)).id;
  path = "events/" + id;
});
test("event codes unique on create and edit", async () => {
  await call("events", 409, admin.token, event);
  const b = await call("events", 201, admin.token, {
    ...event,
    code: crypto.randomUUID(),
  });
  await call("events/" + b.id, 409, admin.token, event, "PUT");
  await call("events/" + b.id, 200, admin.token, null, "DELETE");
});
test("combined search filters and seat additions", async () => {
  const results = await call(
    "events/search?name=mon&venue=pune&category=Music&minPrice=190&maxPrice=200&from=2020-01-01",
    200,
    user.token
  );
  assert.ok(results.some((x) => x.id === id));
  assert.ok(
    !(await call("events/search?maxPrice=100", 200, user.token)).some(
      (x) => x.id === id
    )
  );
  await call(path + "/add-seats", 403, user.token, { seats: 1 });
  assert.equal(
    (await call(path + "/add-seats", 200, admin.token, { seats: 1 })).seats,
    4
  );
});
