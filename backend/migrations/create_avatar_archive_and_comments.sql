BEGIN;

CREATE TABLE IF NOT EXISTS user_avatars (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_avatars_user_created
    ON user_avatars(user_id, created_at DESC, id DESC);

-- Переносимо поточні аватарки користувачів у таблицю архіву, якщо їх там ще немає
INSERT INTO user_avatars (user_id, image_url, is_current, created_at)
SELECT u.id, u.avatar_url, TRUE, COALESCE(u.created_at, NOW())
FROM users u
WHERE u.avatar_url IS NOT NULL
  AND u.avatar_url <> ''
  AND NOT EXISTS (
      SELECT 1 FROM user_avatars ua
      WHERE ua.user_id = u.id AND ua.image_url = u.avatar_url
  );

CREATE TABLE IF NOT EXISTS avatar_photo_likes (
    avatar_id INTEGER NOT NULL REFERENCES user_avatars(id) ON DELETE CASCADE,
    liker_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (avatar_id, liker_user_id)
);

-- Переносимо вже існуючі лайки на поточний аватар користувача
INSERT INTO avatar_photo_likes (avatar_id, liker_user_id)
SELECT ua.id, al.liker_user_id
FROM avatar_likes al
JOIN user_avatars ua ON ua.user_id = al.target_user_id AND ua.is_current = TRUE
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS avatar_photo_comments (
    id SERIAL PRIMARY KEY,
    avatar_id INTEGER NOT NULL REFERENCES user_avatars(id) ON DELETE CASCADE,
    author_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 400),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_avatar_photo_comments_avatar_created
    ON avatar_photo_comments(avatar_id, created_at ASC, id ASC);

GRANT SELECT, INSERT, UPDATE, DELETE ON
    user_avatars,
    avatar_photo_likes,
    avatar_photo_comments
    TO den1mten_app;

GRANT USAGE, SELECT ON SEQUENCE
    user_avatars_id_seq,
    avatar_photo_comments_id_seq
    TO den1mten_app;

COMMIT;
