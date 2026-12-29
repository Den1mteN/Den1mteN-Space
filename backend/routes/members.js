const express = require("express");
const pool = require("../db/postgres");
const authMiddleware = require("../middleware/auth");
const router = express.Router();

const LAUNCH_START = "2026-10-09 21:00:00";
const LAUNCH_END = "2026-10-17 21:00:00";

router.get("/members/roles", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query("SELECT username, role FROM users");
        const roles = {};
        for (const row of result.rows) if (row.username) roles[row.username] = row.role || "user";
        return res.json({ success: true, roles });
    } catch (err) {
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

router.get("/members/:username", authMiddleware, async (req, res) => {
    const username = String(req.params.username || "").trim();
    if (!username || username.length > 50) return res.status(400).json({ success: false, message: "Некоректний нікнейм" });
    try {
        const userResult = await pool.query(
            `SELECT id, username, role, avatar_url, email, created_at,
             (created_at >= $2::timestamp AND created_at < $3::timestamp) AS is_pioneer
             FROM users WHERE username = $1`,
            [username, LAUNCH_START, LAUNCH_END]
        );
        if (!userResult.rows.length) return res.status(404).json({ success: false, message: "Учасника не знайдено" });

        const member = userResult.rows[0];
        const viewerId = req.user.id;

        if (member.avatar_url && member.avatar_url !== "/assets/images/default-avatar.png") {
            await pool.query(
                `INSERT INTO user_avatars (user_id, image_url, is_current, created_at)
                 SELECT $1, $2, TRUE, COALESCE($3, NOW())
                 WHERE NOT EXISTS (SELECT 1 FROM user_avatars WHERE user_id = $1 AND image_url = $2)`,
                [member.id, member.avatar_url, member.created_at]
            );
        }

        const avatarsRes = await pool.query(
            `SELECT ua.id, ua.image_url, ua.is_current, ua.created_at,
                    COALESCE(l.cnt, 0)::int AS likes_count,
                    COALESCE(l.liked_by_me, FALSE) AS liked_by_me
             FROM user_avatars ua
             LEFT JOIN (
                 SELECT avatar_id, COUNT(*) AS cnt, BOOL_OR(liker_user_id = $2) AS liked_by_me
                 FROM avatar_photo_likes GROUP BY avatar_id
             ) l ON l.avatar_id = ua.id
             WHERE ua.user_id = $1
             ORDER BY ua.is_current DESC, ua.created_at DESC, ua.id DESC`,
            [member.id, viewerId]
        );

        const commentsRes = await pool.query(
            `SELECT c.id, c.avatar_id, c.body, c.created_at, u.username AS author_username
             FROM avatar_photo_comments c
             JOIN user_avatars ua ON ua.id = c.avatar_id
             JOIN users u ON u.id = c.author_user_id
             WHERE ua.user_id = $1
             ORDER BY c.created_at ASC, c.id ASC`,
            [member.id]
        );

        const byAvatar = {};
        for (const c of commentsRes.rows) (byAvatar[c.avatar_id] ||= []).push(c);
        const avatars = avatarsRes.rows.map((a) => ({ ...a, comments: byAvatar[a.id] || [] }));

        const badgeRows = await pool.query(
            "SELECT badge_key, period_key, place, points FROM user_badges WHERE user_id = $1 ORDER BY awarded_at DESC",
            [member.id]
        );
        const badges = [];
        if (member.is_pioneer) badges.push({ id: "pioneer", title: "Pioneer", description: "Перші учасники Den1mteN Space", icon: "🚀" });
        const topActive = badgeRows.rows.find((b) => b.badge_key === "top-active" && b.period_key === "launch-2026");
        if (topActive) badges.push({ id: "top-active", title: "Top Active in Launch Week", description: `Топ-5 найактивніших Launch Week · ${topActive.place} місце, ${topActive.points} балів`, icon: "🏆" });
        const etigersGold = badgeRows.rows.find((b) => b.badge_key === "etigers-gold");
        if (etigersGold) badges.push({ id: "etigers-gold", title: "eTigers Champion · 1 місце", description: `Переможець турніру eTigers (${etigersGold.period_key}) · ${etigersGold.points} очок`, icon: "🥇" });
        const etigersSilver = badgeRows.rows.find((b) => b.badge_key === "etigers-silver");
        if (etigersSilver) badges.push({ id: "etigers-silver", title: "eTigers Finalist · 2 місце", description: `Срібний призер турніру eTigers (${etigersSilver.period_key}) · ${etigersSilver.points} очок`, icon: "🥈" });
        const etigersBronze = badgeRows.rows.find((b) => b.badge_key === "etigers-bronze");
        if (etigersBronze) badges.push({ id: "etigers-bronze", title: "eTigers Podium · 3 місце", description: `Бронзовий призер турніру eTigers (${etigersBronze.period_key}) · ${etigersBronze.points} очок`, icon: "🥉" });
        if (badgeRows.rows.some((b) => b.badge_key === "sticker-creator")) {
            badges.push({ id: "sticker-creator", title: "Sticker Muse · Авторка наліпок", description: "Авторка ідеї та дизайну фірмового стікерпаку Den1mteN Space", icon: "🎨" });
        }
        const milestoneUser = badgeRows.rows.find((b) => b.badge_key === "milestone-user");
        if (milestoneUser) {
            const num = Number(milestoneUser.place) || 50;
            badges.push({
                id: "milestone-user",
                title: `Ювілейний учасник #${num}`,
                description: `Став рівно ${num}-м зареєстрованим учасником Den1mteN Space`,
                icon: "🎖️"
            });
        }

        const countResult = await pool.query(
            "SELECT COUNT(*)::int AS cnt FROM gift_sends WHERE to_user_id = $1 AND (is_public = TRUE OR $1::int = $2::int)",
            [member.id, viewerId]
        );
        const giftsResult = await pool.query(
            `SELECT gs.id, gs.created_at, gs.is_public, g.name, g.icon, u.username AS from_username,
                    CASE WHEN gs.to_user_id = $2 OR gs.from_user_id = $2 THEN gs.message ELSE NULL END AS message
             FROM gift_sends gs
             JOIN gifts g ON g.id = gs.gift_id
             JOIN users u ON u.id = gs.from_user_id
             WHERE gs.to_user_id = $1 AND (gs.is_public = TRUE OR $1::int = $2::int)
             ORDER BY gs.created_at DESC LIMIT 20`,
            [member.id, viewerId]
        );

        return res.json({
            success: true,
            member: { username: member.username, role: member.role || "user", avatar_url: member.avatar_url, created_at: member.created_at, is_self: member.id === viewerId, has_email: Boolean(member.email), email: member.id === viewerId ? (member.email || null) : null },
            avatars,
            badges,
            gifts_count: countResult.rows[0].cnt,
            gifts: giftsResult.rows
        });
    } catch (err) {
        console.error("GET /api/members/:username error:", err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

router.post("/members/:username/avatars/:avatarId/like", authMiddleware, async (req, res) => {
    const username = String(req.params.username || "").trim();
    const avatarId = parseInt(req.params.avatarId, 10);
    if (!username || !Number.isInteger(avatarId)) return res.status(400).json({ success: false, message: "Некоректні параметри" });
    try {
        const check = await pool.query(
            "SELECT ua.id, ua.user_id FROM user_avatars ua JOIN users u ON u.id = ua.user_id WHERE u.username = $1 AND ua.id = $2",
            [username, avatarId]
        );
        if (!check.rows.length) return res.status(404).json({ success: false, message: "Фото не знайдено" });
        if (check.rows[0].user_id === req.user.id) return res.status(400).json({ success: false, message: "Не можна лайкнути власне фото" });

        const delRes = await pool.query("DELETE FROM avatar_photo_likes WHERE avatar_id = $1 AND liker_user_id = $2 RETURNING avatar_id", [avatarId, req.user.id]);
        let liked = false;
        if (!delRes.rows.length) {
            await pool.query("INSERT INTO avatar_photo_likes (avatar_id, liker_user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [avatarId, req.user.id]);
            liked = true;
        }
        const countRes = await pool.query("SELECT COUNT(*)::int AS cnt FROM avatar_photo_likes WHERE avatar_id = $1", [avatarId]);
        return res.json({ success: true, liked, count: countRes.rows[0].cnt });
    } catch (err) {
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

router.post("/members/:username/avatars/:avatarId/comments", authMiddleware, async (req, res) => {
    const username = String(req.params.username || "").trim();
    const avatarId = parseInt(req.params.avatarId, 10);
    const body = String(req.body.body || "").trim();
    if (!username || !Number.isInteger(avatarId) || !body || body.length > 400) {
        return res.status(400).json({ success: false, message: "Коментар має містити від 1 до 400 символів" });
    }
    try {
        const check = await pool.query(
            "SELECT ua.id FROM user_avatars ua JOIN users u ON u.id = ua.user_id WHERE u.username = $1 AND ua.id = $2",
            [username, avatarId]
        );
        if (!check.rows.length) return res.status(404).json({ success: false, message: "Фото не знайдено" });
        const ins = await pool.query(
            "INSERT INTO avatar_photo_comments (avatar_id, author_user_id, body) VALUES ($1, $2, $3) RETURNING id, avatar_id, body, created_at",
            [avatarId, req.user.id, body]
        );
        const authorRes = await pool.query("SELECT username FROM users WHERE id = $1", [req.user.id]);
        return res.json({ success: true, comment: { ...ins.rows[0], author_username: authorRes.rows[0].username } });
    } catch (err) {
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

router.post("/members/:username/avatars/:avatarId/set-current", authMiddleware, async (req, res) => {
    const username = String(req.params.username || "").trim();
    const avatarId = parseInt(req.params.avatarId, 10);
    if (!username || !Number.isInteger(avatarId)) return res.status(400).json({ success: false, message: "Некоректні параметри" });
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const check = await client.query(
            "SELECT ua.id, ua.user_id, ua.image_url FROM user_avatars ua JOIN users u ON u.id = ua.user_id WHERE u.username = $1 AND ua.id = $2",
            [username, avatarId]
        );
        if (!check.rows.length || check.rows[0].user_id !== req.user.id) {
            await client.query("ROLLBACK");
            return res.status(403).json({ success: false, message: "Немає прав" });
        }
        await client.query("UPDATE user_avatars SET is_current = FALSE WHERE user_id = $1", [req.user.id]);
        await client.query("UPDATE user_avatars SET is_current = TRUE WHERE id = $1", [avatarId]);
        await client.query("UPDATE users SET avatar_url = $1 WHERE id = $2", [check.rows[0].image_url, req.user.id]);
        await client.query("COMMIT");
        return res.json({ success: true, avatar_url: check.rows[0].image_url });
    } catch (err) {
        await client.query("ROLLBACK");
        return res.status(500).json({ success: false, message: "Internal server error" });
    } finally {
        client.release();
    }
});


router.post("/members/me/email", authMiddleware, async (req, res) => {
    const raw = String(req.body.email || "").trim().toLowerCase();
    if (!raw) {
        await pool.query("UPDATE users SET email = NULL WHERE id = $1", [req.user.id]);
        return res.json({ success: true, email: null });
    }
    if (raw.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
        return res.status(400).json({ success: false, message: "Некоректний формат електронної пошти" });
    }
    try {
        const dup = await pool.query(
            "SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2",
            [raw, req.user.id]
        );
        if (dup.rows.length > 0) {
            return res.status(409).json({ success: false, message: "Ця пошта вже прив'язана до іншого акаунта" });
        }
        await pool.query("UPDATE users SET email = $1 WHERE id = $2", [raw, req.user.id]);
        return res.json({ success: true, email: raw });
    } catch (err) {
        console.error("POST /api/members/me/email error:", err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

module.exports = router;
