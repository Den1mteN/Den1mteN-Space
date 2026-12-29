const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const multer = require("multer");

function captureVideoFrame(videoPath, outPngPath) {
    return new Promise((resolve) => {
        execFile(
            "ffmpeg",
            ["-y", "-ss", "1", "-i", videoPath, "-frames:v", "1", "-q:v", "2", outPngPath],
            { timeout: 15000 },
            (err) => {
                if (!err && fs.existsSync(outPngPath)) return resolve(true);
                execFile(
                    "ffmpeg",
                    ["-y", "-ss", "0", "-i", videoPath, "-frames:v", "1", "-q:v", "2", outPngPath],
                    { timeout: 15000 },
                    (err2) => resolve(!err2 && fs.existsSync(outPngPath))
                );
            }
        );
    });
}

module.exports = function registerEfootballWeeklyRoutes(app, pool, authMiddleware, tournamentAdminOnly) {
    const weeklyDir = "/var/lib/den1mten-uploads/efootball-weekly";
    const archiveShotsDir = path.join(weeklyDir, "archive");
    const queueDir = path.join(weeklyDir, "queue");
    fs.mkdirSync(weeklyDir, { recursive: true });
    fs.mkdirSync(archiveShotsDir, { recursive: true });
    fs.mkdirSync(queueDir, { recursive: true });
    const legacyWeeklyFilePath = path.join(weeklyDir, "current-week.mp4");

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
        `);
        await pool.query(`ALTER TABLE efootball_video_stats ADD COLUMN IF NOT EXISTS comments_count INT NOT NULL DEFAULT 0;`);
        await pool.query(`ALTER TABLE efootball_video_stats ADD COLUMN IF NOT EXISTS screenshot_url TEXT;`);
        await pool.query(`ALTER TABLE efootball_video_stats ADD COLUMN IF NOT EXISTS status VARCHAR(16) NOT NULL DEFAULT 'archived';`);
        await pool.query(`ALTER TABLE efootball_video_stats ADD COLUMN IF NOT EXISTS is_next BOOLEAN NOT NULL DEFAULT FALSE;`);
        await pool.query(`ALTER TABLE efootball_video_stats ADD COLUMN IF NOT EXISTS file_path TEXT;`);
        await pool.query(`
            CREATE TABLE IF NOT EXISTS efootball_video_comments (
                id SERIAL PRIMARY KEY,
                video_id INT NOT NULL REFERENCES efootball_video_stats(id) ON DELETE CASCADE,
                author_name VARCHAR(64) NOT NULL DEFAULT 'Гравець eTigers',
                body TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);
        await pool.query(`UPDATE efootball_video_stats SET status = 'active' WHERE is_active = TRUE AND status = 'archived';`);
        await pool.query(`UPDATE efootball_video_stats SET file_path = $1 WHERE is_active = TRUE AND file_path IS NULL;`, [legacyWeeklyFilePath]);
    }
    initTable().catch((err) => console.error("initEfootballWeeklyTable error:", err));

    let rotating = false;
    async function rotateExpired() {
        if (rotating) return;
        rotating = true;
        try {
            const expired = await pool.query(`
                UPDATE efootball_video_stats
                SET is_active = FALSE, status = 'archived', archived_at = NOW()
                WHERE is_active = TRUE AND expires_at <= NOW()
                RETURNING id, file_path, screenshot_url;
            `);

            for (const row of expired.rows) {
                const fp = row.file_path || legacyWeeklyFilePath;
                if (fp && fs.existsSync(fp)) {
                    if (!row.screenshot_url) {
                        const shotPath = path.join(archiveShotsDir, `week-${row.id}.png`);
                        const ok = await captureVideoFrame(fp, shotPath);
                        if (ok) {
                            const shotUrl = `/api/efootball/weekly-video/shot/${row.id}?t=${Date.now()}`;
                            await pool.query(`UPDATE efootball_video_stats SET screenshot_url = $1 WHERE id = $2;`, [shotUrl, row.id]);
                        }
                    }
                    try {
                        fs.unlinkSync(fp);
                        await pool.query(`UPDATE efootball_video_stats SET file_path = NULL WHERE id = $1;`, [row.id]);
                        console.log(`🗑️ Видалено файл відпрацьованого відео тижня #${row.id}: ${fp}`);
                    } catch (unlinkErr) {
                        console.error("rotateExpired unlink error:", unlinkErr.message);
                    }
                }
            }

            const hasActive = await pool.query(`SELECT id FROM efootball_video_stats WHERE is_active = TRUE LIMIT 1;`);
            if (hasActive.rowCount === 0) {
                await pool.query(`
                    WITH next_video AS (
                        SELECT id FROM efootball_video_stats
                        WHERE status = 'queued'
                        ORDER BY is_next DESC, id DESC
                        LIMIT 1
                    )
                    UPDATE efootball_video_stats
                    SET is_active = TRUE,
                        status = 'active',
                        is_next = FALSE,
                        started_at = NOW(),
                        expires_at = NOW() + INTERVAL '7 days'
                    WHERE id IN (SELECT id FROM next_video);
                `);
            }
        } catch (err) {
            console.error("rotateExpiredEfootballVideo error:", err);
        } finally {
            rotating = false;
        }
    }
    setInterval(rotateExpired, 5 * 60 * 1000);

    pool.query(`CREATE TABLE IF NOT EXISTS efootball_video_likes (video_id INT NOT NULL REFERENCES efootball_video_stats(id) ON DELETE CASCADE, user_id INT NOT NULL, PRIMARY KEY (video_id, user_id));`).catch(() => {});

    app.get("/api/efootball/weekly-video", async (req, res) => {
        try {
            await rotateExpired();
            const act = await pool.query(`SELECT id, title, author, category, views_count, likes_count, comments_count, started_at, expires_at, archived_at, screenshot_url, status FROM efootball_video_stats WHERE is_active = TRUE ORDER BY id DESC LIMIT 1;`);
            const active = act.rows[0] || null;
            const comments = active ? (await pool.query(`SELECT id, author_name, body, created_at FROM efootball_video_comments WHERE video_id = $1 ORDER BY id DESC LIMIT 50;`, [active.id])).rows : [];
            const archive = (await pool.query(`SELECT id, title, author, category, views_count, likes_count, comments_count, started_at, expires_at, archived_at, screenshot_url FROM efootball_video_stats WHERE is_active = FALSE AND status = 'archived' ORDER BY COALESCE(archived_at, expires_at) DESC LIMIT 100;`)).rows;
            const queue = (await pool.query(`SELECT id, title, author, category, started_at, screenshot_url, status, is_next FROM efootball_video_stats WHERE status = 'queued' ORDER BY is_next DESC, id DESC;`)).rows;
            res.json({ active, comments, archive, queue });
        } catch (err) {
            console.error("GET /api/efootball/weekly-video error:", err);
            res.status(500).json({ error: "DB error" });
        }
    });

    app.get("/api/efootball/weekly-video/stream", async (req, res) => {
        try {
            const act = await pool.query(`SELECT file_path FROM efootball_video_stats WHERE is_active = TRUE ORDER BY id DESC LIMIT 1;`);
            const fp = act.rows[0]?.file_path || legacyWeeklyFilePath;
            if (!fp || !fs.existsSync(fp)) return res.status(404).end();
            res.sendFile(fp);
        } catch (err) {
            res.status(500).end();
        }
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

    app.post("/api/efootball/weekly-video/queue/:id/select-next", authMiddleware, tournamentAdminOnly, async (req, res) => {
        try {
            const qid = Number(req.params.id);
            if (!qid) return res.status(400).json({ error: "Невірний ID" });
            const target = await pool.query(
                `SELECT id FROM efootball_video_stats WHERE id = $1 AND status = 'queued' LIMIT 1;`,
                [qid]
            );
            if (target.rowCount === 0) return res.status(404).json({ error: "Відео не знайдено в черзі" });

            await pool.query(`UPDATE efootball_video_stats SET is_next = FALSE WHERE status = 'queued';`);
            const upd = await pool.query(
                `UPDATE efootball_video_stats SET is_next = TRUE WHERE id = $1 RETURNING id, title, is_next;`,
                [qid]
            );
            res.json({ success: true, next: upd.rows[0] });
        } catch (err) {
            console.error("POST /api/efootball/weekly-video/queue/:id/select-next error:", err);
            res.status(500).json({ error: "Помилка вибору відео на наступний тиждень" });
        }
    });

    app.delete("/api/efootball/weekly-video/queue/:id", authMiddleware, tournamentAdminOnly, async (req, res) => {
        const id = parseInt(req.params.id, 10);
        if (!Number.isInteger(id)) return res.status(400).json({ success: false });
        try {
            const del = await pool.query(
                `DELETE FROM efootball_video_stats WHERE id = $1 AND status = 'queued' RETURNING file_path;`,
                [id]
            );
            if (del.rowCount === 0) return res.status(404).json({ success: false, message: "Не знайдено в черзі" });
            const fp = del.rows[0].file_path;
            if (fp && fs.existsSync(fp)) await fs.promises.unlink(fp).catch(() => {});
            const shotPath = path.join(archiveShotsDir, `week-${id}.png`);
            if (fs.existsSync(shotPath)) await fs.promises.unlink(shotPath).catch(() => {});
            res.json({ success: true });
        } catch (err) {
            console.error("DELETE /api/efootball/weekly-video/queue/:id error:", err);
            res.status(500).json({ success: false });
        }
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

    const upload = multer({ dest: queueDir, limits: { fileSize: 150 * 1024 * 1024 } });
    app.post("/api/efootball/weekly-video", authMiddleware, tournamentAdminOnly, upload.single("video"), async (req, res) => {
        try {
            if (!req.file) return res.status(400).json({ success: false, message: "Файл не обрано" });
            await rotateExpired();

            const title = String(req.body.title || "").trim().slice(0, 150) || "Момент тижня";
            const author = String(req.body.author || "").trim().slice(0, 60) || "eTigers_Player";
            const category = String(req.body.category || "goal").trim().slice(0, 32);
            const forceReplace = String(req.body.replace_now || "").toLowerCase() === "true";

            const activeRes = await pool.query(`SELECT id, file_path FROM efootball_video_stats WHERE is_active = TRUE LIMIT 1;`);
            const shouldQueue = activeRes.rowCount > 0 && !forceReplace;

            if (forceReplace && activeRes.rowCount > 0) {
                for (const row of activeRes.rows) {
                    const oldFp = row.file_path || legacyWeeklyFilePath;
                    // автовидалення вимкнено — файли видаляє лише адмін вручну
                }
                await pool.query(`UPDATE efootball_video_stats SET is_active = FALSE, status = 'archived', archived_at = COALESCE(archived_at, NOW()) WHERE is_active = TRUE;`);
            }

            const ins = await pool.query(
                `INSERT INTO efootball_video_stats (title, author, category, is_active, status, started_at, expires_at)
                 VALUES ($1, $2, $3, $4, $5, NOW(), NOW() + INTERVAL '7 days')
                 RETURNING *;`,
                [title, author, category, !shouldQueue, shouldQueue ? "queued" : "active"]
            );
            const video = ins.rows[0];
            const finalPath = path.join(queueDir, `week-${video.id}.mp4`);
            await fs.promises.rename(req.file.path, finalPath);

            const shotPath = path.join(archiveShotsDir, `week-${video.id}.png`);
            const okShot = await captureVideoFrame(finalPath, shotPath);
            const shotUrl = okShot ? `/api/efootball/weekly-video/shot/${video.id}?t=${Date.now()}` : null;

            const upd = await pool.query(
                `UPDATE efootball_video_stats SET file_path = $1, screenshot_url = $2 WHERE id = $3 RETURNING *;`,
                [finalPath, shotUrl, video.id]
            );

            res.json({ success: true, queued: shouldQueue, video: upd.rows[0] });
        } catch (err) {
            console.error("POST /api/efootball/weekly-video error:", err);
            if (req.file?.path) await fs.promises.unlink(req.file.path).catch(() => {});
            res.status(500).json({ success: false, message: "Помилка завантаження" });
        }
    });
};
