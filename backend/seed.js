import { connect } from "./db.js";
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
const db = await connect(process.env.DATABASE_URL, process.env.DEMO_FILE);
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
try {
  if (ADMIN_EMAIL) {
    if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8 || Buffer.byteLength(ADMIN_PASSWORD) > 72)
      throw Error("Set an admin password of at least 8 characters and at most 72 bytes");
    await db.query(
      "INSERT INTO users(id,email,password_hash,role) VALUES($1,$2,$3,'admin') ON CONFLICT(email) DO NOTHING",
      [
        randomUUID(),
        ADMIN_EMAIL.trim().toLowerCase(),
        await bcrypt.hash(ADMIN_PASSWORD, 10),
      ]
    );
  }
  const shows = [
    ["Midnight Frequency", "Music", "High Spirits, Pune", 799, 42],
    ["The Last Act", "Theatre", "Prithvi Theatre, Mumbai", 450, 18],
    ["City Open", "Sports", "Kanteerava Stadium, Bengaluru", 350, 120],
    ["Design Assembly", "Conference", "India Habitat Centre, Delhi", 1200, 65],
    ["Indie After Hours", "Music", "The Piano Man, Delhi", 599, 0],
    ["A Comedy of Errors", "Theatre", "Bharat Bhavan, Bhopal", 250, 24],
  ];
  for (const [i, [name, category, venue, price, seats]] of shows.entries()) {
    const date = new Date(Date.now() + (i + 1) * 3 * 86400000);
    date.setUTCHours(13, i % 2 ? 30 : 0, 0, 0);
    await db.query(
      "INSERT INTO events(id,code,name,venue,category,date,cents,seats) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(code) DO NOTHING",
      [
        randomUUID(),
        "EN0" + i,
        name,
        venue,
        category,
        date.toISOString(),
        price * 100,
        seats,
      ]
    );
  }
  console.log("Sample events ready");
} finally {
  await db.close();
}
