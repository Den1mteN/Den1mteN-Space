const express = require("express");
const pool = require("../db/postgres");
const authMiddleware = require("../middleware/auth");
const { awardDailyVisit } = require("../lib/points");

const router = express.Router();

router.post("/points/daily-visit", authMiddleware, async (req, res) => {

    try {

        const result = await awardDailyVisit(req.user.id);

        return res.json({
            success: true,
            awarded: result.awarded,
            streak: result.streak
        });

    } catch (err) {

        console.error("POST /api/points/daily-visit error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

});

router.get("/points/history", authMiddleware, async (req, res) => {

    try {

        const result = await pool.query(
            `
            SELECT kind, stock_delta, points_delta, note, created_at
            FROM wallet_transactions
            WHERE user_id = $1
              AND (points_delta <> 0 OR stock_delta <> 0)
            ORDER BY created_at DESC
            LIMIT 30
            `,
            [req.user.id]
        );

        return res.json({
            success: true,
            history: result.rows
        });

    } catch (err) {

        console.error("GET /api/points/history error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

});

module.exports = router;
