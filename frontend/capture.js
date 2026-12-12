import { chromium } from "playwright";
import { connect } from "../backend/db.js";
import { createApp } from "../backend/app.js";
import express from "express";
import { once } from "node:events";
import { mkdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
const file = "capture-" + process.pid + ".db";
const env = {
  ...process.env,
  NODE_ENV: "development",
  DATABASE_URL: "",
  ADMIN_EMAIL: "demo@example.org",
  ADMIN_PASSWORD: crypto.randomUUID(),
  DEMO_FILE: file,
};
execFileSync(process.execPath, ["backend/seed.js"], { env });
const db = await connect("", file);
const server = createApp(db)
  .use(express.static("frontend/dist"))
  .listen(0, "127.0.0.1");
await once(server, "listening");
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1360, height: 960 },
  });
  mkdirSync("screenshots", { recursive: true });
  const shot = (name) =>
    page.screenshot({ path: "screenshots/" + name + ".png", fullPage: true });
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page.getByText("Welcome back").waitFor();
  await shot("login");
  await page.getByLabel("Email address").fill(env.ADMIN_EMAIL);
  await page.getByLabel("Password").fill(env.ADMIN_PASSWORD);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Sign in");
  await page.locator("article").first().waitFor();
  await shot("discover");
  await click("Book");
  await page.getByLabel("Tickets", { exact: true }).fill("2");
  await shot("checkout");
  await click("Confirm");
  await page.getByRole("status").waitFor();
  await click("My bookings");
  await page.getByText("Cancel", { exact: true }).waitFor();
  await shot("bookings");
  await click("Cancel");
  await click("Confirm");
  await page.getByText(/ticket\(s\).*cancelled/).waitFor();
  const md = ["login", "discover", "checkout", "bookings"]
    .map((n) => "![" + n + "](screenshots/" + n + ".png)")
    .join("\n\n");
  writeFileSync(
    "README.md",
    readFileSync("README.md", "utf8").replace("<!-- captures -->", md)
  );
} finally {
  await browser?.close();
  server.close();
  await db.close();
  unlinkSync(file);
}
