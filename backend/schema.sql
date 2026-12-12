CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
 role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin','user'))
);
CREATE TABLE IF NOT EXISTS sessions (
 digest TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
 id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, venue TEXT NOT NULL,
 category TEXT NOT NULL, date TEXT NOT NULL, cents INTEGER NOT NULL CHECK(cents>=0),
 seats INTEGER NOT NULL CHECK(seats>=0), deleted INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS upcoming ON events(deleted,date);
CREATE TABLE IF NOT EXISTS bookings (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
 event_id TEXT NOT NULL REFERENCES events(id), tickets INTEGER NOT NULL CHECK(tickets>0),
 total_cents BIGINT NOT NULL, booked_at TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled'))
);
CREATE INDEX IF NOT EXISTS user_history ON bookings(user_id,booked_at);
