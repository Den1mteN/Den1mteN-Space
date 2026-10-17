const express = require("express");
const pool = require("../db/postgres");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

const LAUNCH_START = "2026-10-09 21:00:00";
const LAUNCH_END = "2026-10-17 21:00:00";

router.get("/members/:username", authMiddleware, async (req, res) => {

    const username = String(req.params.username || "").trim();

    if (!username || username.length > 50) {
        return res.status(400).json({
            success: false,
            message: "Некоректний нікнейм"
        });
    }

    try {

        const userResult = await pool.query(
            `
            SELECT
                id,
                username,
                avatar_url,
                created_at,
                (created_at >= $2::timestamp AND created_at < $3::timestamp) AS is_pioneer
            FROM users
            WHERE username = $1
            `,
            [username, LAUNCH_START, LAUNCH_END]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Учасника не знайдено"
            });
        }

        const member = userResult.rows[0];
        const viewerId = req.user.id;
        const isSelf = member.id === viewerId;

        const badgeRows = await pool.query(
            `
            SELECT badge_key, period_key, place, points
            FROM user_badges
            WHERE user_id = $1
            ORDER BY awarded_at DESC
            `,
            [member.id]
        );

        const badges = [];

        if (member.is_pioneer) {
            badges.push({
                id: "pioneer",
                title: "Pioneer",
                description: "Перші учасники Den1mteN Space",
                icon: "🚀"
            });
        }

        const topActive = badgeRows.rows.find(function (b) {
            return b.badge_key === "top-active" && b.period_key === "launch-2026";
        });

        if (topActive) {
            badges.push({
                id: "top-active",
                title: "Top Active in Launch Week",
                description:
                    "Топ-5 найактивніших Launch Week · " +
                    topActive.place + " місце, " + topActive.points + " балів",
                icon: "🏆"
            });
        }

        const countResult = await pool.query(
            `
            SELECT COUNT(*)::int AS cnt
            FROM gift_sends
            WHERE to_user_id = $1
              AND (is_public = TRUE OR $1::int = $2::int)
            `,
            [member.id, viewerId]
        );

        const giftsResult = await pool.query(
            `
            SELECT
                gs.id,
                gs.created_at,
                gs.is_public,
                g.name,
                g.icon,
                u.username AS from_username,
                CASE
                    WHEN gs.to_user_id = $2 OR gs.from_user_id = $2
                    THEN gs.message
                    ELSE NULL
                END AS message
            FROM gift_sends gs
            JOIN gifts g ON g.id = gs.gift_id
            JOIN users u ON u.id = gs.from_user_id
            WHERE gs.to_user_id = $1
              AND (gs.is_public = TRUE OR $1::int = $2::int)
            ORDER BY gs.created_at DESC
            LIMIT 20
            `,
            [member.id, viewerId]
        );

        return res.json({
            success: true,
            member: {
                username: member.username,
                avatar_url: member.avatar_url,
                created_at: member.created_at,
                is_self: isSelf
            },
            badges: badges,
            gifts_count: countResult.rows[0].cnt,
            gifts: giftsResult.rows
        });

    } catch (err) {

        console.error("GET /api/members/:username error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

});

module.exports = router;
