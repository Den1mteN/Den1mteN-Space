CREATE TABLE tournament1_matches (
  id SERIAL PRIMARY KEY,
  player1_id INTEGER NOT NULL REFERENCES tournament1_stats(id),
  player2_id INTEGER NOT NULL REFERENCES tournament1_stats(id),
  score1 INTEGER NOT NULL CHECK (score1 >= 0),
  score2 INTEGER NOT NULL CHECK (score2 >= 0),
  created_at TIMESTAMP DEFAULT NOW(),
  CHECK (player1_id <> player2_id)
);

CREATE TABLE tournament1_state (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  finished BOOLEAN NOT NULL DEFAULT FALSE,
  finished_at TIMESTAMP
);

INSERT INTO tournament1_state (id) VALUES (1);
