CREATE TABLE tournament_archive (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  finished_at TIMESTAMP NOT NULL DEFAULT NOW(),
  winner_nickname VARCHAR(100),
  standings JSONB NOT NULL,
  matches_count INTEGER NOT NULL DEFAULT 0
);
