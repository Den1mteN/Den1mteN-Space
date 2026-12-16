BEGIN;

CREATE TABLE IF NOT EXISTS user_gift_entitlements (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    gift_id INTEGER NOT NULL REFERENCES gifts(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, gift_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON
    user_gift_entitlements
    TO den1mten_app;

GRANT USAGE, SELECT ON SEQUENCE
    user_gift_entitlements_id_seq
    TO den1mten_app;

COMMIT;
