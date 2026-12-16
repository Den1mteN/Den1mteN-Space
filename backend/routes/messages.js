const express = require("express");
const pool = require("../db/postgres");
const authMiddleware = require("../middleware/auth");

const router = express.Router();
const MAX_DM_LENGTH = 1000;

// Кількість непрочитаних вхідних повідомлень
router.get("/messages/unread-count", authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT COUNT(*)::int AS cnt FROM direct_messages WHERE recipient_id = $1 AND is_read = FALSE",
            [req.user.id]
        );
        return res.json({ success: true, unread: result.rows[0].cnt });
    } catch (err) {
        console.error("GET /api/messages/unread-count error:", err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

// Список усіх діалогів поточного користувача
router.get("/messages/dialogs", authMiddleware, async (req, res) => {
    const me = req.user.id;
    try {
        const result = await pool.query(
            `
            WITH ranked AS (
                SELECT
                    dm.id,
                    dm.sender_id,
                    dm.recipient_id,
                    dm.body,
                    dm.is_read,
                    dm.created_at,
                    CASE WHEN dm.sender_id = $1 THEN dm.recipient_id ELSE dm.sender_id END AS peer_id,
                    ROW_NUMBER() OVER (
                        PARTITION BY LEAST(dm.sender_id, dm.recipient_id), GREATEST(dm.sender_id, dm.recipient_id)
                        ORDER BY dm.created_at DESC, dm.id DESC
                    ) AS rn
                FROM direct_messages dm
                WHERE dm.sender_id = $1 OR dm.recipient_id = $1
            ),
            unread_counts AS (
                SELECT sender_id AS peer_id, COUNT(*)::int AS unread_cnt
                FROM direct_messages
                WHERE recipient_id = $1 AND is_read = FALSE
                GROUP BY sender_id
            )
            SELECT
                r.peer_id,
                u.username AS peer_username,
                u.avatar_url AS peer_avatar_url,
                r.body AS last_body,
                r.sender_id = $1 AS last_is_mine,
                r.created_at AS last_created_at,
                COALESCE(uc.unread_cnt, 0)::int AS unread_count
            FROM ranked r
            JOIN users u ON u.id = r.peer_id
            LEFT JOIN unread_counts uc ON uc.peer_id = r.peer_id
            WHERE r.rn = 1
            ORDER BY r.created_at DESC, r.id DESC
            `,
            [me]
        );
        return res.json({ success: true, dialogs: result.rows });
    } catch (err) {
        console.error("GET /api/messages/dialogs error:", err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

// Історія переписки з конкретним учасником (+ позначення вхідних прочитаними)
router.get("/messages/with/:username", authMiddleware, async (req, res) => {
    const me = req.user.id;
    const username = String(req.params.username || "").trim();
    if (!username || username.length > 50) {
        return res.status(400).json({ success: false, message: "Некоректний нікнейм" });
    }
    try {
        const peerRes = await pool.query(
            "SELECT id, username, avatar_url FROM users WHERE username = $1",
            [username]
        );
        if (!peerRes.rows.length) {
            return res.status(404).json({ success: false, message: "Учасника не знайдено" });
        }
        const peer = peerRes.rows[0];
        if (peer.id === me) {
            return res.status(400).json({ success: false, message: "Не можна відкрити чат із самим собою" });
        }

        await pool.query(
            "UPDATE direct_messages SET is_read = TRUE WHERE sender_id = $1 AND recipient_id = $2 AND is_read = FALSE",
            [peer.id, me]
        );

        const msgsRes = await pool.query(
            `
            SELECT id, sender_id, recipient_id, body, is_read, created_at
            FROM (
                SELECT id, sender_id, recipient_id, body, is_read, created_at
                FROM direct_messages
                WHERE (sender_id = $1 AND recipient_id = $2)
                   OR (sender_id = $2 AND recipient_id = $1)
                ORDER BY created_at DESC, id DESC
                LIMIT 100
            ) sub
            ORDER BY created_at ASC, id ASC
            `,
            [me, peer.id]
        );

        return res.json({
            success: true,
            peer: {
                id: peer.id,
                username: peer.username,
                avatar_url: peer.avatar_url
            },
            messages: msgsRes.rows.map((m) => ({
                id: m.id,
                is_mine: m.sender_id === me,
                body: m.body,
                is_read: m.is_read,
                created_at: m.created_at
            }))
        });
    } catch (err) {
        console.error("GET /api/messages/with/:username error:", err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

// Надіслати повідомлення учаснику
router.post("/messages/with/:username", authMiddleware, async (req, res) => {
    const me = req.user.id;
    const username = String(req.params.username || "").trim();
    const body = String(req.body.body || "").trim();

    if (!username || username.length > 50) {
        return res.status(400).json({ success: false, message: "Некоректний нікнейм" });
    }
    if (!body || body.length > MAX_DM_LENGTH) {
        return res.status(400).json({ success: false, message: "Повідомлення має містити від 1 до " + MAX_DM_LENGTH + " символів" });
    }

    try {
        const peerRes = await pool.query(
            "SELECT id, username FROM users WHERE username = $1",
            [username]
        );
        if (!peerRes.rows.length) {
            return res.status(404).json({ success: false, message: "Учасника не знайдено" });
        }
        const peer = peerRes.rows[0];
        if (peer.id === me) {
            return res.status(400).json({ success: false, message: "Не можна надіслати повідомлення самому собі" });
        }

        const rateRes = await pool.query(
            "SELECT COUNT(*)::int AS cnt FROM direct_messages WHERE sender_id = $1 AND created_at > NOW() - INTERVAL '1 minute'",
            [me]
        );
        if (rateRes.rows[0].cnt >= 25) {
            return res.status(429).json({ success: false, message: "Забагато повідомлень за хвилину, зачекайте трохи" });
        }

        const ins = await pool.query(
            `
            INSERT INTO direct_messages (sender_id, recipient_id, body)
            VALUES ($1, $2, $3)
            RETURNING id, body, is_read, created_at
            `,
            [me, peer.id, body]
        );

        return res.json({
            success: true,
            message: {
                id: ins.rows[0].id,
                is_mine: true,
                body: ins.rows[0].body,
                is_read: ins.rows[0].is_read,
                created_at: ins.rows[0].created_at
            }
        });
    } catch (err) {
        console.error("POST /api/messages/with/:username error:", err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});


// Пошук учасників для початку нового діалогу
router.get("/messages/users", authMiddleware, async (req, res) => {
    const me = req.user.id;
    const q = String(req.query.q || "").trim();
    try {
        const result = await pool.query(
            `
            SELECT id, username, avatar_url
            FROM users
            WHERE id <> $1
              AND username IS NOT NULL
              AND ($2 = '' OR username ILIKE '%' || $2 || '%')
            ORDER BY username ASC
            LIMIT 25
            `,
            [me, q]
        );
        return res.json({ success: true, users: result.rows });
    } catch (err) {
        console.error("GET /api/messages/users error:", err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

module.exports = router;
