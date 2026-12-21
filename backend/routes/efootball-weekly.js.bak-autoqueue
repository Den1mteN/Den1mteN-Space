const fs = require("fs");
const path = require("path");
const multer = require("multer");

module.exports = function registerEfootballWeeklyRoutes(app, pool, authMiddleware, tournamentAdminOnly) {
    const weeklyDir = "/var/lib/den1mten-uploads/efootball-weekly";
    const archiveShotsDir = path.join(weeklyDir, "archive");
    fs.mkdirSync(archiveShotsDir, { recursive: true });
    const weeklyFilePath = path.join(weeklyDir, "current-week.mp4");
    fs.mkdirSync(weeklyDir, { recursive: true });

    async function initTable() {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS efootball_video_stats (
                id SERIAL PRIMARY KEY,
                title VARCHAR(160) NOT NULL,
                author VARCHAR(64) NOT NULL,
                category VARCHAR(32) NOT NULL DEFAULT 'goal',
                views_count INT NOT NULL DEFAULT 0,
                likes_count INT NOT NULL DEFAULT 0,
                comments_count INT NOT NULL DEFAULT 0,
                is_active BOOLEAN NOT NULL DEFAULT FALSE,
                started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
                archived_at TIMESTAMPTZ
            );
            ALTER TABLE efootball_video_stats ADD COLUMN IF NOT EXISTS comments_count INT NOT NULL DEFAULT 0;
            ALTER TABLE efootball_video_stats ADD COLUMN IF NOT EXISTS screenshot_url TEXT;
            CREATE TABLE IF NOT EXISTS efootball_video_comments (
                id SERIAL PRIMARY KEY,
                video_id INT NOT NULL REFERENCES efootball_video_stats(id) ON DELETE CASCADE,
                author_name VARCHAR(64) NOT NULL DEFAULT 'Гравець eTigers',
                body TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);
    }
    initTable().catch((err) => console.error("initEfootballWeeklyTable error:", err));

    async function rotateExpired() {
        try {
            const expired = await pool.query(`
                UPDATE efootball_video_stats
                SET is_active = FALSE, archived_at = NOW()
                WHERE is_active = TRUE AND expires_at <= NOW()
                RETURNING id;
            `);
            if (expired.rowCount > 0) {
                await fs.promises.unlink(weeklyFilePath).catch(() => {});
            }
        } catch (err) {
            console.error("rotateExpiredEfootballVideo error:", err);
        }
    }
    setInterval(rotateExpired, 10 * 60 * 1000);

    pool.query(`CREATE TABLE IF NOT EXISTS efootball_video_likes (video_id INT NOT NULL REFERENCES efootball_video_stats(id) ON DELETE CASCADE, user_id INT NOT NULL, PRIMARY KEY (video_id, user_id));`).catch(() => {});

    app.get("/api/efootball/weekly-video", async (req, res) => {
        try {
            await rotateExpired();
            const act = await pool.query(`SELECT id, title, author, category, views_count, likes_count, comments_count, started_at, expires_at, archived_at, screenshot_url FROM efootball_video_stats WHERE is_active = TRUE ORDER BY id DESC LIMIT 1;`);
            const active = act.rows[0] || null;
            const comments = active ? (await pool.query(`SELECT id, author_name, body, created_at FROM efootball_video_comments WHERE video_id = $1 ORDER BY id DESC LIMIT 50;`, [active.id])).rows : [];
            const archive = (await pool.query(`SELECT id, title, author, category, views_count, likes_count, comments_count, started_at, expires_at, archived_at, screenshot_url FROM efootball_video_stats WHERE is_active = FALSE ORDER BY COALESCE(archived_at, expires_at) DESC LIMIT 100;`)).rows;
            res.json({ active, comments, archive });
        } catch (err) { res.status(500).json({ error: "DB error" }); }
    });

    app.get("/api/efootball/weekly-video/stream", (req, res) => {
        if (!fs.existsSync(weeklyFilePath)) return res.status(404).end();
        res.sendFile(weeklyFilePath);
    });

    app.post("/api/efootball/weekly-video/:id/view", async (req, res) => {
        const id = parseInt(req.params.id, 10);
        if (!Number.isInteger(id)) return res.status(400).end();
        const r = await pool.query(`UPDATE efootball_video_stats SET views_count = views_count + 1 WHERE id = $1 RETURNING views_count;`, [id]);
        res.json({ views_count: r.rows[0]?.views_count || 0 });
    });

    app.post("/api/efootball/weekly-video/:id/comments", async (req, res) => {
        const id = parseInt(req.params.id, 10);
        const body = String((req.body && req.body.body) || "").trim().slice(0, 300);
        const author = String((req.body && req.body.author_name) || "").trim().slice(0, 40) || "Гість eTigers";
        if (!Number.isInteger(id) || !body) return res.status(400).json({ error: "Empty comment" });
        const ins = await pool.query(`INSERT INTO efootball_video_comments (video_id, author_name, body) VALUES ($1, $2, $3) RETURNING id, author_name, body, created_at;`, [id, author, body]);
        const upd = await pool.query(`UPDATE efootball_video_stats SET comments_count = comments_count + 1 WHERE id = $1 RETURNING comments_count;`, [id]);
        res.json({ comment: ins.rows[0], comments_count: upd.rows[0]?.comments_count || 1 });
    });

    app.get("/api/efootball/weekly-video/admin-check", authMiddleware, tournamentAdminOnly, (req, res) => {
        res.json({ isAdmin: true });
    });

    app.post("/api/efootball/weekly-video/:id/like", authMiddleware, async (req, res) => {
        const id = parseInt(req.params.id, 10);
        const uid = req.user && req.user.id;
        if (!Number.isInteger(id) || !uid) return res.status(401).json({ error: "Auth required" });
        const ins = await pool.query(`INSERT INTO efootball_video_likes (video_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;`, [id, uid]);
        const r = ins.rowCount > 0
            ? await pool.query(`UPDATE efootball_video_stats SET likes_count = likes_count + 1 WHERE id = $1 RETURNING likes_count;`, [id])
            : await pool.query(`SELECT likes_count FROM efootball_video_stats WHERE id = $1;`, [id]);
        res.json({ likes_count: r.rows[0]?.likes_count || 0, alreadyLiked: ins.rowCount === 0 });
    });

    app.get("/api/efootball/weekly-video/shot/:id", (req, res) => {
        const fp = path.join(archiveShotsDir, `week-${parseInt(req.params.id, 10)}.png`);
        return fs.existsSync(fp) ? res.sendFile(fp) : res.status(404).end();
    });

    app.post("/api/efootball/weekly-video/:id/snapshot", authMiddleware, tournamentAdminOnly, async (req, res) => {
        const id = parseInt(req.params.id, 10);
        const img = String((req.body && req.body.image) || "");
        if (!Number.isInteger(id) || !img.startsWith("data:image/png;base64,")) return res.status(400).json({ success: false });
        await fs.promises.writeFile(path.join(archiveShotsDir, `week-${id}.png`), Buffer.from(img.slice(22), "base64"));
        const url = `/api/efootball/weekly-video/shot/${id}?t=${Date.now()}`;
        await pool.query(`UPDATE efootball_video_stats SET screenshot_url = $1 WHERE id = $2;`, [url, id]);
        res.json({ success: true, screenshot_url: url });
    });

    const upload = multer({ dest: weeklyDir, limits: { fileSize: 150 * 1024 * 1024 } });
    app.post("/api/efootball/weekly-video", authMiddleware, tournamentAdminOnly, upload.single("video"), async (req, res) => {
        try {
            if (!req.file) return res.status(400).json({ success: false, message: "Файл не обрано" });
            await pool.query(`UPDATE efootball_video_stats SET is_active = FALSE, archived_at = COALESCE(archived_at, NOW()) WHERE is_active = TRUE;`);
            await fs.promises.rename(req.file.path, weeklyFilePath);
            const ins = await pool.query(`INSERT INTO efootball_video_stats (title, author, category, is_active) VALUES ($1, $2, $3, TRUE) RETURNING *;`, [String(req.body.title || "").trim().slice(0, 150) || "Момент тижня", String(req.body.author || "").trim().slice(0, 60) || "eTigers_Player", String(req.body.category || "goal").trim().slice(0, 32)]);
            res.json({ success: true, video: ins.rows[0] });
        } catch (err) {
            if (req.file?.path) await fs.promises.unlink(req.file.path).catch(() => {});
            res.status(500).json({ success: false, message: "Помилка завантаження" });
        }
    });
};
