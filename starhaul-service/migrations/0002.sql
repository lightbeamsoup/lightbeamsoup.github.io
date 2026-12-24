-- The owner routes stay disabled until a key digest is provisioned.
CREATE TABLE control (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  season INTEGER NOT NULL CHECK(season > 0),
  started INTEGER NOT NULL,
  digest TEXT CHECK(length(digest) = 64 AND digest NOT GLOB '*[^0-9a-f]*')
);
INSERT INTO control(id, season, started)
VALUES(1, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000);

CREATE TABLE season_archive (
  season INTEGER PRIMARY KEY,
  started INTEGER NOT NULL,
  ended INTEGER NOT NULL,
  pilots INTEGER NOT NULL,
  world TEXT NOT NULL,
  reset_id TEXT NOT NULL UNIQUE
);

-- Store game data alone, one row per ship to avoid D1's row size limit.
CREATE TABLE pilot_archive (
  season INTEGER NOT NULL REFERENCES season_archive(season),
  pilot INTEGER NOT NULL,
  name TEXT NOT NULL,
  ship TEXT NOT NULL,
  version INTEGER NOT NULL,
  PRIMARY KEY(season, pilot)
);
