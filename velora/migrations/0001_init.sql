CREATE TABLE users (id TEXT PRIMARY KEY, sub TEXT NOT NULL UNIQUE, name TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE bookings (
  id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, user_id TEXT, name TEXT NOT NULL, phone TEXT NOT NULL,
  staff TEXT NOT NULL, date TEXT NOT NULL, start INTEGER NOT NULL, "end" INTEGER NOT NULL, ends_at INTEGER NOT NULL,
  items TEXT NOT NULL, price INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'booked', created INTEGER NOT NULL
);
CREATE INDEX bookings_user ON bookings (user_id, ends_at);
CREATE INDEX bookings_phone ON bookings (phone, ends_at);
-- One row per 15 minutes per barber. The primary key is what makes a double booking impossible.
CREATE TABLE slots (staff TEXT NOT NULL, date TEXT NOT NULL, block INTEGER NOT NULL, booking_id TEXT NOT NULL, PRIMARY KEY (staff, date, block)) WITHOUT ROWID;
CREATE INDEX slots_booking ON slots (booking_id);
CREATE TABLE outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id TEXT NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL, payload TEXT,
  attempts INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL, done_at INTEGER, error TEXT
);
CREATE INDEX outbox_due ON outbox (done_at, next_at);
CREATE TABLE hits (key TEXT NOT NULL, hour INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (key, hour)) WITHOUT ROWID;
