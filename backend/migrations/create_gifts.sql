BEGIN;

CREATE TABLE IF NOT EXISTS gifts (
  id SERIAL PRIMARY KEY,
  gift_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT NOT NULL,
  price_points INTEGER NOT NULL DEFAULT 0 CHECK (price_points >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_wallets (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  gift_stock INTEGER NOT NULL DEFAULT 0 CHECK (gift_stock >= 0),
  d_points INTEGER NOT NULL DEFAULT 0 CHECK (d_points >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  stock_delta INTEGER NOT NULL DEFAULT 0,
  points_delta INTEGER NOT NULL DEFAULT 0,
  ref_id INTEGER,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS wallet_tx_starter_once
  ON wallet_transactions (user_id) WHERE kind = 'starter_gifts';

CREATE INDEX IF NOT EXISTS wallet_tx_user_idx
  ON wallet_transactions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS gift_sends (
  id SERIAL PRIMARY KEY,
  gift_id INTEGER NOT NULL REFERENCES gifts(id),
  from_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT CHECK (message IS NULL OR char_length(message) <= 200),
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (from_user_id <> to_user_id)
);

CREATE INDEX IF NOT EXISTS gift_sends_to_idx
  ON gift_sends (to_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS gift_sends_from_idx
  ON gift_sends (from_user_id, created_at DESC);

INSERT INTO gifts (gift_key, name, description, icon, price_points, position) VALUES
  ('thanks',  'Подяка',  'Просто сказати дякую',          '🙏', 0,   1),
  ('heart',   'Серце',   'Знак симпатії',                 '💙', 0,   2),
  ('star',    'Зірка',   'За цікаву публікацію',          '⭐', 0,   3),
  ('trophy',  'Кубок',   'Особливий подарунок',           '🏆', 50,  4),
  ('crown',   'Корона',  'Знак особливої поваги',         '👑', 100, 5),
  ('diamond', 'Діамант', 'Рідкісний символ спільноти',    '💎', 250, 6)
ON CONFLICT (gift_key) DO NOTHING;

WITH new_tx AS (
  INSERT INTO wallet_transactions (user_id, kind, stock_delta, note)
  SELECT u.id, 'starter_gifts', 10, 'Стартовий запас подарунків'
  FROM users u
  WHERE NOT EXISTS (
    SELECT 1 FROM wallet_transactions t
    WHERE t.user_id = u.id AND t.kind = 'starter_gifts'
  )
  RETURNING user_id, stock_delta
)
INSERT INTO user_wallets (user_id, gift_stock)
SELECT user_id, stock_delta FROM new_tx
ON CONFLICT (user_id) DO UPDATE
  SET gift_stock = user_wallets.gift_stock + EXCLUDED.gift_stock,
      updated_at = NOW();

GRANT SELECT, INSERT, UPDATE, DELETE ON
  gifts, user_wallets, wallet_transactions, gift_sends
  TO den1mten_app;

GRANT USAGE, SELECT ON SEQUENCE
  gifts_id_seq, wallet_transactions_id_seq, gift_sends_id_seq
  TO den1mten_app;

COMMIT;
