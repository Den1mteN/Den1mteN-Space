BEGIN;

ALTER TABLE wallet_transactions
  ADD COLUMN IF NOT EXISTS ref_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS wallet_tx_ref_once
  ON wallet_transactions (user_id, kind, ref_key)
  WHERE ref_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS wallet_tx_kind_day_idx
  ON wallet_transactions (user_id, kind, created_at);

COMMIT;
