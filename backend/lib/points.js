const pool = require("../db/postgres");

const RULES = {
    daily_visit: { points: 1, note: "Щоденний візит" },
    streak_7: { points: 10, note: "Серія 7 днів активності" },
    comment: { points: 2, dailyCap: 10, note: "Коментар" },
    forum_topic: { points: 5, dailyCap: 10, note: "Тема на форумі" },
    blog_post: { points: 5, dailyCap: 10, note: "Допис у блозі" },
    like_received: { points: 1, dailyCap: 10, note: "Отриманий лайк" },
    watch_video: { points: 3, dailyCap: 15, note: "Перегляд відео" },
    listen_track: { points: 3, dailyCap: 15, note: "Прослуховування треку" }
};

async function awardPoints(userId, kind, refKey) {

    const rule = RULES[kind];

    if (!rule || !Number.isInteger(userId) || !refKey) {
        return { awarded: false, reason: "invalid" };
    }

    const client = await pool.connect();

    try {

        await client.query("BEGIN");

        await client.query(
            `
            INSERT INTO user_wallets (user_id)
            VALUES ($1)
            ON CONFLICT (user_id) DO NOTHING
            `,
            [userId]
        );

        await client.query(
            `
            SELECT user_id
            FROM user_wallets
            WHERE user_id = $1
            FOR UPDATE
            `,
            [userId]
        );

        if (rule.dailyCap) {

            const today = await client.query(
                `
                SELECT COALESCE(SUM(points_delta), 0)::int AS total
                FROM wallet_transactions
                WHERE user_id = $1
                  AND kind = $2
                  AND created_at >= (
                      date_trunc('day', NOW() AT TIME ZONE 'Europe/Kyiv')
                      AT TIME ZONE 'Europe/Kyiv'
                  )
                `,
                [userId, kind]
            );

            if (today.rows[0].total + rule.points > rule.dailyCap) {
                await client.query("ROLLBACK");
                return { awarded: false, reason: "daily_cap" };
            }

        }

        const inserted = await client.query(
            `
            INSERT INTO wallet_transactions
                (user_id, kind, points_delta, ref_key, note)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (user_id, kind, ref_key)
                WHERE ref_key IS NOT NULL
            DO NOTHING
            RETURNING id
            `,
            [userId, kind, rule.points, String(refKey), rule.note]
        );

        if (inserted.rows.length === 0) {
            await client.query("ROLLBACK");
            return { awarded: false, reason: "duplicate" };
        }

        await client.query(
            `
            UPDATE user_wallets
            SET d_points = d_points + $2,
                updated_at = NOW()
            WHERE user_id = $1
            `,
            [userId, rule.points]
        );

        await client.query("COMMIT");

        return { awarded: true, points: rule.points };

    } catch (err) {

        try {
            await client.query("ROLLBACK");
        } catch (e) {
            console.error("awardPoints rollback error:", e);
        }

        console.error("awardPoints error:", err);

        return { awarded: false, reason: "error" };

    } finally {

        client.release();

    }

}

async function awardDailyVisit(userId) {

    const dayResult = await pool.query(
        `SELECT to_char(NOW() AT TIME ZONE 'Europe/Kyiv', 'YYYY-MM-DD') AS d`
    );

    const day = dayResult.rows[0].d;

    const visit = await awardPoints(userId, "daily_visit", day);

    let streak = false;

    if (visit.awarded) {

        const days = await pool.query(
            `
            SELECT COUNT(DISTINCT ref_key)::int AS cnt
            FROM wallet_transactions
            WHERE user_id = $1
              AND kind = 'daily_visit'
              AND ref_key >= to_char(
                  (NOW() AT TIME ZONE 'Europe/Kyiv') - INTERVAL '6 days',
                  'YYYY-MM-DD'
              )
            `,
            [userId]
        );

        if (days.rows[0].cnt >= 7) {

            const recent = await pool.query(
                `
                SELECT 1
                FROM wallet_transactions
                WHERE user_id = $1
                  AND kind = 'streak_7'
                  AND ref_key >= to_char(
                      (NOW() AT TIME ZONE 'Europe/Kyiv') - INTERVAL '6 days',
                      'YYYY-MM-DD'
                  )
                LIMIT 1
                `,
                [userId]
            );

            if (recent.rows.length === 0) {
                const bonus = await awardPoints(userId, "streak_7", day);
                streak = bonus.awarded;
            }

        }

    }

    return { awarded: visit.awarded, streak: streak };

}

module.exports = { awardPoints, awardDailyVisit, RULES };
