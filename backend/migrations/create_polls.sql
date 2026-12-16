CREATE TABLE polls (
  id SERIAL PRIMARY KEY,
  block VARCHAR(10) NOT NULL CHECK (block IN ('video', 'photo')),
  question TEXT NOT NULL,
  media_type VARCHAR(10) CHECK (media_type IN ('video', 'youtube', 'photo')),
  media_url TEXT,
  ends_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE poll_options (
  id SERIAL PRIMARY KEY,
  poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  image_url TEXT,
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE poll_votes (
  id SERIAL PRIMARY KEY,
  poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_id INTEGER NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (poll_id, user_id)
);

CREATE INDEX poll_votes_option_idx ON poll_votes (option_id);
