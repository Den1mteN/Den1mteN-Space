module.exports = function registerEtigersBattlesRoutes(app, pool, authMiddleware, tournamentAdminOnly) {
    // Список зареєстрованих гравців для селекторів (суперник / напарник)
    app.get("/api/etigers/players", async (req, res) => {
        try {
            const r = await pool.query(`
                SELECT id, username
                FROM users
                ORDER BY username ASC
                LIMIT 300;
            `);
            res.json({ players: r.rows });
        } catch (err) {
            console.error("GET /api/etigers/players error:", err);
            res.status(500).json({ error: "DB error" });
        }
    });

    // Єдиний рейтинг eTigers (1v1 + CO-OP в одному списку)
    app.get("/api/etigers/rating", async (req, res) => {
        try {
            const r = await pool.query(`
                SELECT
                    r.user_id,
                    u.username,
                    r.points,
                    r.played,
                    r.wins,
                    r.draws,
                    r.losses,
                    r.goals_for,
                    r.goals_against,
                    (r.goals_for - r.goals_against) AS goal_diff,
                    r.solo_played,
                    r.coop_played,
                    r.updated_at
                FROM etigers_rating r
                JOIN users u ON u.id = r.user_id
                ORDER BY r.points DESC, (r.goals_for - r.goals_against) DESC, r.wins DESC, u.username ASC;
            `);
            res.json({ rating: r.rows });
        } catch (err) {
            console.error("GET /api/etigers/rating error:", err);
            res.status(500).json({ error: "DB error" });
        }
    });

    // Список викликів (останні 50)
    app.get("/api/etigers/battles", async (req, res) => {
        try {
            const r = await pool.query(`
                SELECT
                    b.*,
                    ua1.username AS team_a_p1_name,
                    ua2.username AS team_a_p2_name,
                    ub1.username AS team_b_p1_name,
                    ub2.username AS team_b_p2_name
                FROM etigers_battles b
                JOIN users ua1 ON ua1.id = b.team_a_p1
                LEFT JOIN users ua2 ON ua2.id = b.team_a_p2
                JOIN users ub1 ON ub1.id = b.team_b_p1
                LEFT JOIN users ub2 ON ub2.id = b.team_b_p2
                ORDER BY
                    CASE b.status
                        WHEN 'reported' THEN 1
                        WHEN 'pending' THEN 2
                        WHEN 'accepted' THEN 3
                        ELSE 4
                    END,
                    b.id DESC
                LIMIT 50;
            `);
            res.json({ battles: r.rows });
        } catch (err) {
            console.error("GET /api/etigers/battles error:", err);
            res.status(500).json({ error: "DB error" });
        }
    });

    // Створити виклик (тільки зареєстрований → зареєстрованого)
    app.post("/api/etigers/battles", authMiddleware, async (req, res) => {
        try {
            const me = Number(req.user.id);
            const mode = req.body.mode === "coop" ? "coop" : "1v1";
            const opponentId = Number(req.body.team_b_p1);
            const mateA = mode === "coop" && req.body.team_a_p2 ? Number(req.body.team_a_p2) : null;
            const mateB = mode === "coop" && req.body.team_b_p2 ? Number(req.body.team_b_p2) : null;
            const note = String(req.body.note || "").trim().slice(0, 200) || null;

            if (!opponentId || opponentId === me) {
                return res.status(400).json({ error: "Обери іншого зареєстрованого гравця як суперника" });
            }
            const participants = [me, opponentId, mateA, mateB].filter(Boolean);
            if (new Set(participants).size !== participants.length) {
                return res.status(400).json({ error: "Гравці у виклику не можуть повторюватися" });
            }

            const ins = await pool.query(
                `INSERT INTO etigers_battles (mode, team_a_p1, team_a_p2, team_b_p1, team_b_p2, note, status)
                 VALUES ($1, $2, $3, $4, $5, $6, 'pending')
                 RETURNING *;`,
                [mode, me, mateA, opponentId, mateB, note]
            );
            res.json({ success: true, battle: ins.rows[0] });
        } catch (err) {
            console.error("POST /api/etigers/battles error:", err);
            res.status(500).json({ error: "Помилка створення виклику" });
        }
    });

    // Прийняти або відхилити виклик
    app.post("/api/etigers/battles/:id/respond", authMiddleware, async (req, res) => {
        try {
            const id = Number(req.params.id);
            const me = Number(req.user.id);
            const action = req.body.action === "decline" ? "decline" : "accept";

            const cur = await pool.query(`SELECT * FROM etigers_battles WHERE id = $1 LIMIT 1;`, [id]);
            if (cur.rowCount === 0) return res.status(404).json({ error: "Виклик не знайдено" });
            const b = cur.rows[0];
            if (b.status !== "pending") return res.status(400).json({ error: "Виклик уже опрацьовано" });

            const isTeamB = b.team_b_p1 === me || b.team_b_p2 === me;
            if (!isTeamB) return res.status(403).json({ error: "Прийняти або відхилити може лише команда суперника" });

            const newStatus = action === "accept" ? "accepted" : "declined";
            const upd = await pool.query(
                `UPDATE etigers_battles
                 SET status = $1, accepted_at = CASE WHEN $1 = 'accepted' THEN NOW() ELSE accepted_at END
                 WHERE id = $2 RETURNING *;`,
                [newStatus, id]
            );
            res.json({ success: true, battle: upd.rows[0] });
        } catch (err) {
            console.error("POST /api/etigers/battles/:id/respond error:", err);
            res.status(500).json({ error: "Помилка відповіді на виклик" });
        }
    });

    // Ввести рахунок
    app.post("/api/etigers/battles/:id/report", authMiddleware, async (req, res) => {
        try {
            const id = Number(req.params.id);
            const me = Number(req.user.id);
            const scoreA = parseInt(req.body.score_a, 10);
            const scoreB = parseInt(req.body.score_b, 10);
            if (!Number.isInteger(scoreA) || !Number.isInteger(scoreB) || scoreA < 0 || scoreB < 0) {
                return res.status(400).json({ error: "Вкажи коректний рахунок (0 або більше)" });
            }

            const cur = await pool.query(`SELECT * FROM etigers_battles WHERE id = $1 LIMIT 1;`, [id]);
            if (cur.rowCount === 0) return res.status(404).json({ error: "Виклик не знайдено" });
            const b = cur.rows[0];
            if (!["accepted", "reported"].includes(b.status)) {
                return res.status(400).json({ error: "Рахунок можна вводити лише для прийнятих матчів" });
            }

            const players = [b.team_a_p1, b.team_a_p2, b.team_b_p1, b.team_b_p2].filter(Boolean);
            if (!players.includes(me)) return res.status(403).json({ error: "Лише учасник матчу може подати рахунок" });

            const upd = await pool.query(
                `UPDATE etigers_battles
                 SET score_a = $1, score_b = $2, reported_by = $3, status = 'reported'
                 WHERE id = $4 RETURNING *;`,
                [scoreA, scoreB, me, id]
            );
            res.json({ success: true, battle: upd.rows[0] });
        } catch (err) {
            console.error("POST /api/etigers/battles/:id/report error:", err);
            res.status(500).json({ error: "Помилка збереження рахунку" });
        }
    });

    // Підтвердити рахунок і нарахувати очки в єдиний рейтинг
    app.post("/api/etigers/battles/:id/confirm", authMiddleware, async (req, res) => {
        const client = await pool.connect();
        try {
            const id = Number(req.params.id);
            const me = Number(req.user.id);
            const isAdmin = req.user.role === "admin" || req.user.role === "moderator";

            await client.query("BEGIN");
            const cur = await client.query(`SELECT * FROM etigers_battles WHERE id = $1 FOR UPDATE;`, [id]);
            if (cur.rowCount === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({ error: "Виклик не знайдено" });
            }
            const b = cur.rows[0];
            if (b.status !== "reported") {
                await client.query("ROLLBACK");
                return res.status(400).json({ error: "Матч ще не має поданого рахунку" });
            }

            const inTeamA = b.team_a_p1 === me || b.team_a_p2 === me;
            const inTeamB = b.team_b_p1 === me || b.team_b_p2 === me;
            const reporterInA = b.team_a_p1 === b.reported_by || b.team_a_p2 === b.reported_by;
            const isOppositeSide = (reporterInA && inTeamB) || (!reporterInA && inTeamA);

            if (!isOppositeSide && !isAdmin) {
                await client.query("ROLLBACK");
                return res.status(403).json({ error: "Підтвердити рахунок має суперник (або адмін)" });
            }

            const upd = await client.query(
                `UPDATE etigers_battles SET status = 'confirmed', confirmed_at = NOW() WHERE id = $1 RETURNING *;`,
                [id]
            );

            const aWin = b.score_a > b.score_b;
            const draw = b.score_a === b.score_b;
            const ptsA = aWin ? 3 : draw ? 1 : 0;
            const ptsB = aWin ? 0 : draw ? 1 : 3;
            const isCoop = b.mode === "coop" ? 1 : 0;
            const isSolo = b.mode === "1v1" ? 1 : 0;

            async function applyStats(userId, pts, w, d, l, gf, ga) {
                if (!userId) return;
                await client.query(
                    `INSERT INTO etigers_rating (user_id, points, played, wins, draws, losses, goals_for, goals_against, coop_played, solo_played, updated_at)
                     VALUES ($1, $2, 1, $3, $4, $5, $6, $7, $8, $9, NOW())
                     ON CONFLICT (user_id) DO UPDATE SET
                        points = etigers_rating.points + EXCLUDED.points,
                        played = etigers_rating.played + 1,
                        wins = etigers_rating.wins + EXCLUDED.wins,
                        draws = etigers_rating.draws + EXCLUDED.draws,
                        losses = etigers_rating.losses + EXCLUDED.losses,
                        goals_for = etigers_rating.goals_for + EXCLUDED.goals_for,
                        goals_against = etigers_rating.goals_against + EXCLUDED.goals_against,
                        coop_played = etigers_rating.coop_played + EXCLUDED.coop_played,
                        solo_played = etigers_rating.solo_played + EXCLUDED.solo_played,
                        updated_at = NOW();`,
                    [userId, pts, w, d, l, gf, ga, isCoop, isSolo]
                );
            }

            await applyStats(b.team_a_p1, ptsA, aWin ? 1 : 0, draw ? 1 : 0, !aWin && !draw ? 1 : 0, b.score_a, b.score_b);
            await applyStats(b.team_a_p2, ptsA, aWin ? 1 : 0, draw ? 1 : 0, !aWin && !draw ? 1 : 0, b.score_a, b.score_b);
            await applyStats(b.team_b_p1, ptsB, !aWin && !draw ? 1 : 0, draw ? 1 : 0, aWin ? 1 : 0, b.score_b, b.score_a);
            await applyStats(b.team_b_p2, ptsB, !aWin && !draw ? 1 : 0, draw ? 1 : 0, aWin ? 1 : 0, b.score_b, b.score_a);

            await client.query("COMMIT");
            res.json({ success: true, battle: upd.rows[0] });
        } catch (err) {
            await client.query("ROLLBACK");
            console.error("POST /api/etigers/battles/:id/confirm error:", err);
            res.status(500).json({ error: "Помилка підтвердження матчу" });
        } finally {
            client.release();
        }
    });
};
