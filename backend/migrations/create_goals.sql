CREATE TABLE goals (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           TEXT NOT NULL,
    description     TEXT,
    deadline        DATE,
    progress_mode   VARCHAR(20) NOT NULL DEFAULT 'manual'
                        CHECK (progress_mode IN ('manual', 'checklist', 'tasks')),
    manual_progress INTEGER NOT NULL DEFAULT 0
                        CHECK (manual_progress >= 0 AND manual_progress <= 100),
    completed       BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
