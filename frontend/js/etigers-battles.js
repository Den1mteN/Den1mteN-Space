(() => {
    const root = document.getElementById("etigersBattlesRoot");
    if (!root) return;

    const token = () => localStorage.getItem("token") || "";
    const authHeaders = () => {
        const t = token();
        return t
            ? { "Content-Type": "application/json", Authorization: "Bearer " + t }
            : { "Content-Type": "application/json" };
    };

    const parseMe = () => {
        try {
            const t = token();
            if (!t) return null;
            const payload = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
            return {
                id: Number(payload.id || payload.userId || 0),
                username: payload.username || "",
                role: payload.role || "user"
            };
        } catch {
            return null;
        }
    };

    const state = { me: parseMe(), players: [], rating: [], battles: [], mode: "1v1" };
    const esc = (s) => String(s || "").replace(/</g, "<").replace(/>/g, ">");

    async function loadAll() {
        const [pRes, rRes, bRes] = await Promise.all([
            fetch("/api/etigers/players"),
            fetch("/api/etigers/rating"),
            fetch("/api/etigers/battles")
        ]);
        const pData = await pRes.json().catch(() => ({}));
        const rData = await rRes.json().catch(() => ({}));
        const bData = await bRes.json().catch(() => ({}));
        state.players = Array.isArray(pData.players) ? pData.players : [];
        state.rating = Array.isArray(rData.rating) ? rData.rating : [];
        state.battles = Array.isArray(bData.battles) ? bData.battles : [];
        render();
    }

    function playerOptions(excludeId) {
        return state.players
            .filter((p) => Number(p.id) !== Number(excludeId))
            .map((p) => `<option value="${p.id}">${esc(p.username)}</option>`)
            .join("");
    }

    function statusBadge(s) {
        const map = {
            pending: ["⏳ Очікує відповіді", "#fbbf24", "rgba(251,191,36,0.14)"],
            accepted: ["⚔️ Прийнято — грайте", "#38bdf8", "rgba(56,189,248,0.14)"],
            reported: ["📝 Рахунок на підтвердженні", "#c084fc", "rgba(192,132,252,0.14)"],
            confirmed: ["✅ Зараховано в рейтинг", "#34d399", "rgba(52,211,153,0.14)"],
            declined: ["✖ Відхилено", "#fda4af", "rgba(244,63,94,0.14)"],
            cancelled: ["✖ Скасовано", "#94a3b8", "rgba(148,163,184,0.14)"]
        };
        const [txt, color, bg] = map[s] || [s, "#e2e8f0", "rgba(148,163,184,0.12)"];
        return `<span style="font-size:11px;font-weight:700;color:${color};background:${bg};padding:2px 7px;border-radius:6px;white-space:nowrap;">${txt}</span>`;
    }

    function render() {
        const me = state.me;
        const isAuth = !!(me && me.id);
        const isAdmin = isAuth && (me.role === "admin" || me.role === "moderator");

        const formHtml = isAuth
            ? `
            <form id="etbChallengeForm" class="etb-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                    <strong style="color:#f8fafc;font-size:0.95rem;">⚔️ Викликати на офіційний батл</strong>
                    <div style="display:flex;gap:6px;">
                        <button type="button" class="etb-mode-btn ${state.mode === "1v1" ? "is-active" : ""}" data-mode="1v1">1v1 Соло</button>
                        <button type="button" class="etb-mode-btn ${state.mode === "coop" ? "is-active" : ""}" data-mode="coop">CO-OP 2v2</button>
                    </div>
                </div>
                <div class="etb-form-grid">
                    <label>
                        <span>Суперник</span>
                        <select name="team_b_p1" required class="etb-input">
                            <option value="">— Обери гравця —</option>
                            ${playerOptions(me.id)}
                        </select>
                    </label>
                    ${state.mode === "coop" ? `
                    <label>
                        <span>Твій напарник</span>
                        <select name="team_a_p2" required class="etb-input">
                            <option value="">— Обери напарника —</option>
                            ${playerOptions(me.id)}
                        </select>
                    </label>
                    <label>
                        <span>Напарник суперника</span>
                        <select name="team_b_p2" required class="etb-input">
                            <option value="">— Обери напарника —</option>
                            ${playerOptions(me.id)}
                        </select>
                    </label>` : ""}
                    <label style="grid-column: 1 / -1;">
                        <span>Коментар / час гри (необов'язково)</span>
                        <input type="text" name="note" maxlength="200" class="etb-input" placeholder="Наприклад: сьогодні о 21:00, до 1 перемоги або BO3">
                    </label>
                </div>
                <button type="submit" class="etb-btn-primary" style="margin-top:10px;">Надіслати виклик</button>
            </form>`
            : `<div class="etb-card" style="color:#94a3b8;font-size:0.88rem;">🔒 Кидати виклики на офіційні батли (<strong>1v1</strong> та <strong>CO-OP</strong>) можуть лише зареєстровані гравці. Увійди в акаунт, щоб взяти участь!</div>`;

        const ratingRows = state.rating.length
            ? state.rating.map((r, i) => `
                <tr>
                    <td>${i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</td>
                    <td style="text-align:left;font-weight:600;color:#f8fafc;">${esc(r.username)}</td>
                    <td style="font-weight:800;color:#fbbf24;">${r.points}</td>
                    <td>${r.played} <span style="color:#94a3b8;font-size:11px;">(${r.solo_played}с/${r.coop_played}к)</span></td>
                    <td>${r.wins}-${r.draws}-${r.losses}</td>
                    <td>${r.goals_for}:${r.goals_against}</td>
                </tr>`).join("")
            : `<tr><td colspan="6" style="color:#94a3b8;padding:12px;">Ще немає зіграних підтверджених батлів. Стань першим!</td></tr>`;

        const battlesHtml = state.battles.length
            ? state.battles.map((b) => {
                const sideA = b.mode === "coop" && b.team_a_p2_name ? `${esc(b.team_a_p1_name)} + ${esc(b.team_a_p2_name)}` : esc(b.team_a_p1_name);
                const sideB = b.mode === "coop" && b.team_b_p2_name ? `${esc(b.team_b_p1_name)} + ${esc(b.team_b_p2_name)}` : esc(b.team_b_p1_name);
                const inA = isAuth && (b.team_a_p1 === me.id || b.team_a_p2 === me.id);
                const inB = isAuth && (b.team_b_p1 === me.id || b.team_b_p2 === me.id);
                const reporterInA = b.team_a_p1 === b.reported_by || b.team_a_p2 === b.reported_by;
                const canConfirm = b.status === "reported" && (isAdmin || (reporterInA && inB) || (!reporterInA && inA));

                let actions = "";
                if (b.status === "pending" && inB) {
                    actions = `
                        <button class="etb-btn-ok" data-act="accept" data-id="${b.id}">Прийняти</button>
                        <button class="etb-btn-del" data-act="decline" data-id="${b.id}">Відхилити</button>`;
                } else if ((b.status === "accepted" || b.status === "reported") && (inA || inB)) {
                    actions = `
                        <input type="number" min="0" max="99" value="${b.score_a ?? ""}" placeholder="А" class="etb-score-in" id="etbSa-${b.id}">
                        <span style="color:#94a3b8;">:</span>
                        <input type="number" min="0" max="99" value="${b.score_b ?? ""}" placeholder="Б" class="etb-score-in" id="etbSb-${b.id}">
                        <button class="etb-btn-ok" data-act="report" data-id="${b.id}">Подати</button>`;
                    if (canConfirm) {
                        actions += ` <button class="etb-btn-confirm" data-act="confirm" data-id="${b.id}">Підтвердити</button>`;
                    }
                } else if (canConfirm) {
                    actions = `<button class="etb-btn-confirm" data-act="confirm" data-id="${b.id}">Підтвердити</button>`;
                }

                return `
                <div class="etb-battle-row">
                    <div style="flex:1;min-width:220px;">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <span style="font-size:11px;font-weight:700;color:#67e8f9;background:rgba(34,211,238,0.12);padding:1px 6px;border-radius:5px;">${b.mode === "coop" ? "CO-OP" : "1v1"}</span>
                            <strong style="color:#f8fafc;font-size:0.88rem;">${sideA}</strong>
                            <span style="color:#f97316;font-weight:800;">${b.score_a !== null && b.score_b !== null ? `${b.score_a} : ${b.score_b}` : "vs"}</span>
                            <strong style="color:#f8fafc;font-size:0.88rem;">${sideB}</strong>
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;">
                            ${statusBadge(b.status)}
                            ${b.note ? `<span style="font-size:11.5px;color:#94a3b8;">${esc(b.note)}</span>` : ""}
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${actions}</div>
                </div>`;
            }).join("")
            : `<div style="color:#94a3b8;font-size:0.86rem;padding:10px 0;">Поки що немає активних викликів.</div>`;

        root.innerHTML = `
            <div class="etb-wrap">
                ${formHtml}
                <div class="etb-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
                        <strong style="color:#f8fafc;font-size:0.95rem;">📊 Єдина таблиця рейтингу (1v1 + CO-OP)</strong>
                        <span style="font-size:11px;color:#94a3b8;">+3 перемога • +1 нічия • 0 поразка</span>
                    </div>
                    <div style="overflow-x:auto;">
                        <table class="etb-table">
                            <thead>
                                <tr><th>#</th><th style="text-align:left;">Гравець</th><th>Очки</th><th>Ігри (с/к)</th><th>В-Н-П</th><th>Голи</th></tr>
                            </thead>
                            <tbody>${ratingRows}</tbody>
                        </table>
                    </div>
                </div>
                <div class="etb-card">
                    <strong style="display:block;color:#f8fafc;font-size:0.95rem;margin-bottom:6px;">🔥 Активні та останні батли</strong>
                    ${battlesHtml}
                </div>
            </div>
        `;

        root.querySelectorAll(".etb-mode-btn").forEach((btn) => {
            btn.addEventListener("click", () => { state.mode = btn.dataset.mode; render(); });
        });

        const form = document.getElementById("etbChallengeForm");
        form?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = new FormData(form);
            const body = {
                mode: state.mode,
                team_b_p1: fd.get("team_b_p1"),
                team_a_p2: fd.get("team_a_p2") || null,
                team_b_p2: fd.get("team_b_p2") || null,
                note: fd.get("note") || ""
            };
            const r = await fetch("/api/etigers/battles", {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify(body)
            });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) return alert(d.error || "Помилка створення виклику");
            loadAll();
        });

        root.querySelectorAll("[data-act]").forEach((btn) => {
            btn.addEventListener("click", async () => {
                const act = btn.dataset.act;
                const id = btn.dataset.id;
                btn.disabled = true;
                let url = "";
                let body = {};
                if (act === "accept" || act === "decline") {
                    url = `/api/etigers/battles/${id}/respond`;
                    body = { action: act };
                } else if (act === "report") {
                    url = `/api/etigers/battles/${id}/report`;
                    body = {
                        score_a: document.getElementById(`etbSa-${id}`)?.value,
                        score_b: document.getElementById(`etbSb-${id}`)?.value
                    };
                } else if (act === "confirm") {
                    url = `/api/etigers/battles/${id}/confirm`;
                }
                const r = await fetch(url, { method: "POST", headers: authHeaders(), body: JSON.stringify(body) });
                const d = await r.json().catch(() => ({}));
                if (!r.ok) {
                    alert(d.error || "Помилка");
                    btn.disabled = false;
                    return;
                }
                loadAll();
            });
        });
    }

    loadAll();
})();
