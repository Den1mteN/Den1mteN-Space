const express = require("express");
const pool = require("../db/postgres");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

const STARTER_GIFTS = 10;
const MAX_MESSAGE_LENGTH = 200;
const MAX_SENDS_PER_HOUR = 30;

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

async function ensureWallet(client, userId) {

    await client.query(
        `
        INSERT INTO user_wallets (user_id)
        VALUES ($1)
        ON CONFLICT (user_id) DO NOTHING
        `,
        [userId]
    );

    const starter = await client.query(
        `
        INSERT INTO wallet_transactions (user_id, kind, stock_delta, note)
        VALUES ($1, 'starter_gifts', $2, 'Стартовий запас подарунків')
        ON CONFLICT (user_id) WHERE kind = 'starter_gifts' DO NOTHING
        RETURNING id
        `,
        [userId, STARTER_GIFTS]
    );

    if (starter.rows.length > 0) {

        await client.query(
            `
            UPDATE user_wallets
            SET gift_stock = gift_stock + $2,
                updated_at = NOW()
            WHERE user_id = $1
            `,
            [userId, STARTER_GIFTS]
        );

    }

}

async function safeRollback(client) {

    try {
        await client.query("ROLLBACK");
    } catch (err) {
        console.error("Gifts rollback error:", err);
    }

}

// Каталог подарунків
router.get("/gifts", async (req, res) => {

    try {

        const result = await pool.query(
            `
            SELECT gift_key, name, description, icon, price_points
            FROM gifts
            WHERE is_active = TRUE
            ORDER BY position, id
            `
        );

        return res.json({
            success: true,
            gifts: result.rows
        });

    } catch (err) {

        console.error("GET /api/gifts error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

});

// Мій гаманець: запас подарунків, D-бали та персональні подарунки
router.get("/gifts/wallet", authMiddleware, async (req, res) => {

    const client = await pool.connect();

    try {

        await client.query("BEGIN");

        await ensureWallet(client, req.user.id);

        const wallet = await client.query(
            `
            SELECT gift_stock, d_points
            FROM user_wallets
            WHERE user_id = $1
            `,
            [req.user.id]
        );

        const personalGifts = await client.query(
            `
            SELECT
                g.gift_key,
                g.name,
                g.icon,
                g.price_points,
                e.quantity
            FROM user_gift_entitlements e
            JOIN gifts g ON g.id = e.gift_id
            WHERE e.user_id = $1
              AND e.quantity > 0
              AND g.is_active = TRUE
            ORDER BY g.position, g.id
            `,
            [req.user.id]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            wallet: wallet.rows[0],
            personal_gifts: personalGifts.rows
        });

    } catch (err) {

        await safeRollback(client);

        console.error("GET /api/gifts/wallet error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    } finally {

        client.release();

    }

});

// Надіслати подарунок
router.post("/gifts/send", authMiddleware, async (req, res) => {

    const fromUserId = req.user.id;
    const giftKey = String(req.body.gift_key || "").trim();
    const toUsername = String(req.body.to_username || "").trim();
    const isPublic = req.body.is_public !== false;
    let message = String(req.body.message || "").trim();

    if (!giftKey) {
        return res.status(400).json({ success: false, message: "Оберіть подарунок" });
    }

    if (!toUsername) {
        return res.status(400).json({ success: false, message: "Вкажіть одержувача" });
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
        return res.status(400).json({
            success: false,
            message: "Повідомлення задовге, максимум " + MAX_MESSAGE_LENGTH + " символів"
        });
    }

    if (message === "") {
        message = null;
    }

    const client = await pool.connect();

    try {

        await client.query("BEGIN");

        const giftResult = await client.query(
            `
            SELECT id, name, price_points
            FROM gifts
            WHERE gift_key = $1 AND is_active = TRUE
            `,
            [giftKey]
        );

        if (giftResult.rows.length === 0) {
            throw new HttpError(404, "Подарунок не знайдено");
        }

        const gift = giftResult.rows[0];

        const userResult = await client.query(
            `
            SELECT id, username
            FROM users
            WHERE username = $1
            `,
            [toUsername]
        );

        if (userResult.rows.length === 0) {
            throw new HttpError(404, "Користувача не знайдено");
        }

        const toUser = userResult.rows[0];

        if (toUser.id === fromUserId) {
            throw new HttpError(400, "Не можна подарувати подарунок самому собі");
        }

        await ensureWallet(client, fromUserId);

        const recent = await client.query(
            `
            SELECT COUNT(*)::int AS cnt
            FROM gift_sends
            WHERE from_user_id = $1
              AND created_at > NOW() - INTERVAL '1 hour'
            `,
            [fromUserId]
        );

        if (recent.rows[0].cnt >= MAX_SENDS_PER_HOUR) {
            throw new HttpError(429, "Забагато подарунків за годину, спробуйте пізніше");
        }

        const walletResult = await client.query(
            `
            SELECT gift_stock, d_points
            FROM user_wallets
            WHERE user_id = $1
            FOR UPDATE
            `,
            [fromUserId]
        );

        const wallet = walletResult.rows[0];

        const entitlementResult = await client.query(
            `
            SELECT quantity
            FROM user_gift_entitlements
            WHERE user_id = $1 AND gift_id = $2
            FOR UPDATE
            `,
            [fromUserId, gift.id]
        );

        const hasEntitlement =
            entitlementResult.rows.length > 0 &&
            entitlementResult.rows[0].quantity > 0;

        const isBaseGift = gift.price_points === 0;
        const useFreeStock = !hasEntitlement && isBaseGift && wallet.gift_stock > 0;
        const effectivePrice = hasEntitlement || useFreeStock ? 0 : (isBaseGift ? 10 : gift.price_points);

        if (!hasEntitlement && !useFreeStock && wallet.d_points < effectivePrice) {
            throw new HttpError(400, "Недостатньо D-балів (потрібно " + effectivePrice + ")");
        }

        if (hasEntitlement) {
            const consumed = await client.query(
                `
                UPDATE user_gift_entitlements
                SET quantity = quantity - 1,
                    updated_at = NOW()
                WHERE user_id = $1
                  AND gift_id = $2
                  AND quantity > 0
                `,
                [fromUserId, gift.id]
            );

            if (consumed.rowCount !== 1) {
                throw new HttpError(409, "Не вдалося використати персональний подарунок");
            }
        }

        const stockDelta = useFreeStock ? -1 : 0;
        const pointsDelta = (hasEntitlement || useFreeStock) ? 0 : -effectivePrice;

        await client.query(
            `
            UPDATE user_wallets
            SET gift_stock = gift_stock + $2,
                d_points = d_points + $3,
                updated_at = NOW()
            WHERE user_id = $1
            `,
            [fromUserId, stockDelta, pointsDelta]
        );

        const sendResult = await client.query(
            `
            INSERT INTO gift_sends
                (gift_id, from_user_id, to_user_id, message, is_public)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, created_at
            `,
            [gift.id, fromUserId, toUser.id, message, isPublic]
        );

        await client.query(
            `
            INSERT INTO wallet_transactions
                (user_id, kind, stock_delta, points_delta, ref_id, note)
            VALUES ($1, 'gift_sent', $2, $3, $4, $5)
            `,
            [fromUserId, stockDelta, pointsDelta, sendResult.rows[0].id, hasEntitlement ? "Персональний безкоштовний екземпляр: " + gift.name : gift.name]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Подарунок надіслано",
            wallet: {
                gift_stock: wallet.gift_stock + stockDelta,
                d_points: wallet.d_points + pointsDelta
            }
        });

    } catch (err) {

        await safeRollback(client);

        if (err instanceof HttpError) {
            return res.status(err.status).json({
                success: false,
                message: err.message
            });
        }

        console.error("POST /api/gifts/send error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    } finally {

        client.release();

    }

});

// Отримані подарунки користувача
router.get("/users/:id/gifts", authMiddleware, async (req, res) => {

    const userId = parseInt(req.params.id, 10);

    if (!Number.isInteger(userId)) {
        return res.status(400).json({ success: false, message: "Некоректний id" });
    }

    try {

        const result = await pool.query(
            `
            SELECT
                gs.id,
                gs.created_at,
                gs.message,
                gs.is_public,
                g.gift_key,
                g.name,
                g.icon,
                u.username AS from_username
            FROM gift_sends gs
            JOIN gifts g ON g.id = gs.gift_id
            JOIN users u ON u.id = gs.from_user_id
            WHERE gs.to_user_id = $1
              AND (
                    gs.is_public = TRUE
                 OR gs.to_user_id = $2
                 OR gs.from_user_id = $2
              )
            ORDER BY gs.created_at DESC
            LIMIT 50
            `,
            [userId, req.user.id]
        );

        return res.json({
            success: true,
            gifts: result.rows
        });

    } catch (err) {

        console.error("GET /api/users/:id/gifts error:", err);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }

});

module.exports = router;
