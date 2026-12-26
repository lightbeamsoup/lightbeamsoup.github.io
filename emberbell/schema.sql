-- Dedicated Emberbell D1 database. Safe to reapply.
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE COLLATE NOCASE,
  salt TEXT,
  verifier TEXT,
  format INTEGER NOT NULL DEFAULT 1,
  save TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  previous_save TEXT,
  last_dawn_save TEXT,
  last_request TEXT,
  last_message TEXT,
  updated INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  digest TEXT PRIMARY KEY,
  player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS session_expiration ON sessions(expires);
CREATE INDEX IF NOT EXISTS session_player ON sessions(player);

CREATE TABLE IF NOT EXISTS limits (
  bucket TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limit_expiration ON limits(expires);
