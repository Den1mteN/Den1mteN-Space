const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const pool = require("../db/postgres");
const authMiddleware = require("../middleware/auth");
const { optionalUserId } = require("../lib/points-hooks");

const router = express.Router();
const ANIME_ADMINS = ["den1mten"];
const animeUploadDir = "/var/lib/den1mten-uploads/anime";
fs.mkdirSync(animeUploadDir, { recursive: true });
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, animeUploadDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
        cb(null, `anime-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    }
});
const uploadPoster = multer({ storage, limits: { fileSize: 6 * 1024 * 1024 } });

async function getUserInfo(userId) {
    if (!userId) return { id: null, username: null, isAdmin: false };
    const res = await pool.query("SELECT id, username FROM users WHERE id = $1", [userId]);
    if (!res.rows.length) return { id: null, username: null, isAdmin: false };
    const u = res.rows[0];
    return { id: u.id, username: u.username, isAdmin: ANIME_ADMINS.includes(String(u.username || "").trim().toLowerCase()) };
}
router.get("/anime", async (req, res) => {
    try {
        const viewer = await getUserInfo(optionalUserId(req));
        const search = String(req.query.q || "").trim();
        const sort = String(req.query.sort || "rating").trim();
        const params = [viewer.id || 0];
        const where = [];
        if (search) {
            params.push(`%${search}%`);
            where.push(`(a.title ILIKE $${params.length} OR a.original_title ILIKE $${params.length} OR a.genres ILIKE $${params.length})`);
        }
        const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
        const orderSql = sort === "newest" ? "ORDER BY a.created_at DESC" : "ORDER BY avg_score DESC, ratings_count DESC, a.created_at DESC";
        const rowsRes = await pool.query(`
            SELECT a.*, u.username AS author_username,
                COALESCE(ROUND(AVG(r.score)::numeric, 1), 0)::float AS avg_score,
                COUNT(r.user_id)::int AS ratings_count,
                MAX(CASE WHEN r.user_id = $1 THEN r.score ELSE NULL END)::int AS my_score
            FROM anime_items a
            LEFT JOIN users u ON u.id = a.created_by
            LEFT JOIN anime_ratings r ON r.anime_id = a.id
            ${whereSql} GROUP BY a.id, u.username ${orderSql}
        `, params);
        res.json({ success: true, can_manage: viewer.isAdmin, is_authenticated: Boolean(viewer.id), total: rowsRes.rows.length, items: rowsRes.rows });
    } catch (err) {
        console.error("GET /api/anime error:", err);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
});
router.post("/anime", authMiddleware, uploadPoster.single("poster"), async (req, res) => {
    try {
        const viewer = await getUserInfo(req.user.id);
        if (!viewer.isAdmin) return res.status(403).json({ success: false, message: "Тільки для адмінів" });
        const title = String(req.body.title || "").trim();
        if (!title) return res.status(400).json({ success: false, message: "Вкажіть назву аніме" });
        const posterUrl = req.file ? `/assets/images/anime/${req.file.filename}` : (String(req.body.poster_url || "").trim() || null);
        const year = req.body.release_year ? parseInt(req.body.release_year, 10) : null;
        const ins = await pool.query(
            `INSERT INTO anime_items (title, original_title, genres, release_year, episodes, poster_url, description, created_by)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
            [title, req.body.original_title || null, req.body.genres || null, Number.isFinite(year) ? year : null, req.body.episodes || null, posterUrl, req.body.description || null, viewer.id]
        );
        res.json({ success: true, item: ins.rows[0] });
    } catch (err) {
        console.error("POST /api/anime error:", err);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
});

router.post("/anime/:id/rate", authMiddleware, async (req, res) => {
    const animeId = parseInt(req.params.id, 10);
    const score = parseInt(req.body.score, 10);
    if (!Number.isFinite(animeId) || score < 1 || score > 10) return res.status(400).json({ success: false, message: "Оцінка 1..10" });
    try {
        await pool.query(
            `INSERT INTO anime_ratings (anime_id, user_id, score, updated_at) VALUES ($1,$2,$3,NOW())
             ON CONFLICT (anime_id, user_id) DO UPDATE SET score = EXCLUDED.score, updated_at = NOW()`,
            [animeId, req.user.id, score]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
});

router.delete("/anime/:id", authMiddleware, async (req, res) => {
    const viewer = await getUserInfo(req.user.id);
    if (!viewer.isAdmin) return res.status(403).json({ success: false, message: "Тільки для адмінів" });
    await pool.query("DELETE FROM anime_items WHERE id = $1", [parseInt(req.params.id, 10)]);
    res.json({ success: true });
});

module.exports = router;
