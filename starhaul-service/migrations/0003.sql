-- Recovery credentials stay separate from game saves, seasons and public state.
CREATE TABLE recovery_codes (
  pilot INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('backup', 'owner')),
  digest TEXT NOT NULL,
  expires INTEGER,
  CHECK((kind = 'owner' AND expires IS NOT NULL) OR (kind = 'backup' AND expires IS NULL)),
  PRIMARY KEY(pilot, digest)
);
CREATE UNIQUE INDEX one_owner_code ON recovery_codes(pilot) WHERE kind = 'owner';
