BEGIN;

CREATE TABLE IF NOT EXISTS market_listings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 100),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000),
  category TEXT NOT NULL,
  price TEXT CHECK (price IS NULL OR char_length(price) <= 40),
  contact TEXT CHECK (contact IS NULL OR char_length(contact) <= 100),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'closed')),
  reject_reason TEXT CHECK (reject_reason IS NULL OR char_length(reject_reason) <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS market_listings_status_idx
  ON market_listings (status, approved_at DESC);

CREATE INDEX IF NOT EXISTS market_listings_user_idx
  ON market_listings (user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON market_listings TO den1mten_app;
GRANT USAGE, SELECT ON SEQUENCE market_listings_id_seq TO den1mten_app;

COMMIT;
