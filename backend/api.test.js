import { test, after } from "node:test";
import assert from "node:assert/strict";
import { connect } from "./db.js";
import { createApp } from "./app.js";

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
  await call("events/" + b.id, 200, admin.token, undefined, "DELETE");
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
async function seats() {
  return (await call("events", 200, user.token)).find((e) => e.id === id).seats;
}
const book = (tickets) => call(path + "/book", null, user.token, { tickets });
let cancel;
test("invalid quantities and overselling leave seats untouched", async () => {
  for (const n of [0, -1, 1.5, "2", null, 5]) assert.equal(await book(n), 400);
  assert.equal(await seats(), 4);
});
test("competing buyers cannot both claim the final tickets", async () => {
  assert.deepEqual((await Promise.all([book(4), book(4)])).sort(), [201, 400]);
  assert.equal(await seats(), 0);
});
test("booking history preserves purchase price after edits", async () => {
  await call(path, 200, admin.token, { ...event, seats: 0, price: 500 }, "PUT");
  const [row] = await call("bookings/me", 200, user.token);
  assert.equal(row.total, 799.8);
  assert.equal(row.status, "confirmed");
  cancel = "bookings/" + row.id + "/cancel";
  assert.deepEqual(await call("bookings/me", 200, admin.token), []);
});
test("owner can cancel exactly once, even with concurrent requests", async () => {
  await call(cancel, 403, admin.token, {});
  const run = () => call(cancel, null, user.token, {});
  assert.deepEqual((await Promise.all([run(), run()])).sort(), [200, 409]);
  assert.equal(await seats(), 4);
  assert.equal(
    (await call("bookings/me", 200, user.token))[0].status,
    "cancelled"
  );
});
test("started events disappear and reject bookings and cancellations", async () => {
  const b = await call(path + "/book", 201, user.token, { tickets: 1 });
  await db.query("UPDATE events SET date=$1 WHERE id=$2", [
    new Date(0).toISOString(),
    id,
  ]);
  assert.equal(await book(1), 400);
  await call("bookings/" + b.id + "/cancel", 400, user.token, {});
  assert.ok(!(await call("events", 200, user.token)).some((x) => x.id === id));
});
test("stale admin edits cannot restore sold tickets", async () => {
  const fresh = await call("events", 201, admin.token, {
    ...event,
    code: crypto.randomUUID(),
  });
  await call("events/" + fresh.id + "/book", 201, user.token, { tickets: 1 });
  await call(
    "events/" + fresh.id,
    409,
    admin.token,
    { ...fresh, expectedSeats: 3 },
    "PUT"
  );
  assert.equal(
    (await call("events", 200, user.token)).find((x) => x.id === fresh.id)
      .seats,
    2
  );
});
test("logout revokes the access token", async () => {
  await call("logout", 200, user.token, {});
  await call("events", 401, user.token);
});

test("Vercel forwards nested API paths and keeps query parameters", async () => {
  const { makeHandler } = await import("../api/handler.js");
  const req = new IncomingMessage(new Socket());
  req.method = "GET";
  req.url = "/api/events/search?name=Monsoon";
  req.headers = { authorization: "Bearer " + admin.token };
  req.push(null);
  const res = new ServerResponse(req);
  const rows = await new Promise((resolve, reject) => {
    res.end = value => resolve(JSON.parse(value));
    makeHandler(async () => db)(req, res).catch(reject);
  });
  assert.equal(res.statusCode, 200);
  assert.ok(rows.length && rows.every(row => row.name.includes("Monsoon")));
});
