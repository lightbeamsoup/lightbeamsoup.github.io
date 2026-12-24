CREATE TABLE players (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  salt TEXT NOT NULL,
  verifier TEXT NOT NULL,
  ship TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  sector INTEGER GENERATED ALWAYS AS (json_extract(ship, '$.sector')) VIRTUAL,
  credits INTEGER GENERATED ALWAYS AS (json_extract(ship, '$.credits')) VIRTUAL,
  mapped INTEGER GENERATED ALWAYS AS (json_array_length(ship, '$.mapped')) VIRTUAL
);
CREATE INDEX standings ON players(credits DESC, id);

CREATE TABLE sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  pilot INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL,
  seen INTEGER NOT NULL
);
CREATE INDEX expiry ON sessions(expires);
CREATE INDEX presence ON sessions(seen);

-- Each successful action assigns a new, unique revision, shared across pilots.
CREATE TABLE world (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  data TEXT NOT NULL,
  revision TEXT NOT NULL
);
