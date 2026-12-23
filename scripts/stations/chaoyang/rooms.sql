CREATE TABLE IF NOT EXISTS chaoyang_duets (
  room TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  state TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS chaoyang_duets_expiry ON chaoyang_duets (expires);
