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

    const state = { me: parseMe(), myProfile: null, players: [], rating: [], battles: [], mode: "1v1", search: "" };
    const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    async function loadAll() {
        const reqs = [
            fetch("/api/etigers/players"),
            fetch("/api/etigers/rating"),
            fetch("/api/etigers/battles")
        ];
        if (state.me && state.me.id) {
            reqs.push(fetch("/api/etigers/me", { headers: authHeaders() }));
        }
        const results = await Promise.all(reqs);
        const pData = await results[0].json().catch(() => ({}));
        const rData = await results[1].json().catch(() => ({}));
        const bData = await results[2].json().catch(() => ({}));
        const mData = results[3] ? await results[3].json().catch(() => ({})) : null;

        state.players = Array.isArray(pData.players) ? pData.players : [];
        state.rating = Array.isArray(rData.rating) ? rData.rating : [];
        state.battles = Array.isArray(bData.battles) ? bData.battles : [];
        if (mData && mData.profile) state.myProfile = mData.profile;
        syncHeaderNick();
        render();
    }

    function filteredPlayers(excludeId) {
        const q = state.search.trim().toLowerCase();
        return state.players.filter((p) => {
            if (Number(p.id) === Number(excludeId)) return false;
            if (!q) return true;
            return String(p.username || "").toLowerCase().includes(q);
        });
    }

    function playerOptions(excludeId) {
        return filteredPlayers(excludeId)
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


    function syncHeaderNick() {
        const me = state.me;
        const prof = state.myProfile;
        if (!me || !me.username || !prof) return;
        const show = prof.accepts_battles && prof.efootball_nick;
        document.querySelectorAll(".etb-header-nick-badge").forEach((el) => el.remove());
        if (!show) return;
        if (String(prof.efootball_nick).trim().toLowerCase() === String(me.username).trim().toLowerCase()) return;

        const header = document.querySelector("header, nav, .navbar, .topbar, .auth-bar");
        if (!header) return;
        const walker = document.createTreeWalker(header, NodeFilter.SHOW_ELEMENT);
        let node;
        while ((node = walker.nextNode())) {
            if (node.children.length === 0 && node.textContent && node.textContent.trim().includes(me.username)) {
                const badge = document.createElement("span");
                badge.className = "etb-header-nick-badge";
                badge.textContent = ` (⚽ ${prof.efootball_nick})`;
                badge.style.cssText = "color:#67e8f9;font-size:0.85em;font-weight:700;";
                node.appendChild(badge);
                break;
            }
        }
    }

    function render() {
        const me = state.me;
        const isAuth = !!(me && me.id);
        const isAdmin = isAuth && (me.role === "admin" || me.role === "moderator");
        const myNick = state.myProfile ? state.myProfile.efootball_nick : (me ? me.username : "");
        const myAccepts = state.myProfile ? state.myProfile.accepts_battles !== false : true;

        const profileHtml = isAuth
            ? `
            <form id="etbProfileForm" class="etb-card" style="display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;">
                <label style="flex:1;min-width:180px;">
                    <span style="display:block;font-size:11px;color:#94a3b8;margin-bottom:3px;">🎮 Мій ігровий нік eFootball (для рейтингу й пошуку)</span>
                    <input type="text" name="efootball_nick" maxlength="64" required class="etb-input" value="${esc(myNick)}">
                </label>
                <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;color:#e2e8f0;padding-bottom:6px;cursor:pointer;">
                    <input type="checkbox" name="accepts_battles" ${myAccepts ? "checked" : ""}>
                    <span>Показувати мене в пошуку та приймати виклики</span>
                </label>
                <button type="submit" class="etb-btn-ok">Зберегти</button>
            </form>`
            : "";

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
                <div style="margin-bottom:8px;">
                    <input type="text" id="etbSearchNick" class="etb-input" placeholder="🔍 Пошук гравця за ігровим ніком eFootball..." value="${esc(state.search)}">
                </div>
                <div class="etb-form-grid">
                    <label>
                        <span>Суперник (${filteredPlayers(me.id).length})</span>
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
                ${profileHtml}
                ${formHtml}
                <div class="etb-card">
                    <strong style="display:block;color:#f8fafc;font-size:0.95rem;margin-bottom:6px;">🔥 Активні та останні батли</strong>
                    <div class="etb-scroll-battles">
                        ${battlesHtml}
                    </div>
                </div>
                <div class="etb-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
                        <strong style="color:#f8fafc;font-size:0.95rem;">📊 Єдина таблиця рейтингу (1v1 + CO-OP)</strong>
                        <span style="font-size:11px;color:#94a3b8;">+3 перемога • +1 нічия • 0 поразка</span>
                    </div>
                    <div class="etb-scroll-rating">
                        <table class="etb-table">
                            <thead>
                                <tr><th>#</th><th style="text-align:left;">Гравець</th><th>Очки</th><th>Ігри (с/к)</th><th>В-Н-П</th><th>Голи</th></tr>
                            </thead>
                            <tbody>${ratingRows}</tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        document.getElementById("etbProfileForm")?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const r = await fetch("/api/etigers/me", {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({
                    efootball_nick: String(fd.get("efootball_nick") || "").trim(),
                    accepts_battles: e.target.querySelector('[name="accepts_battles"]').checked
                })
            });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) return alert(d.error || "Помилка збереження");
            loadAll();
        });

        const searchEl = document.getElementById("etbSearchNick");
        searchEl?.addEventListener("input", (e) => {
            state.search = e.target.value;
            render();
            const next = document.getElementById("etbSearchNick");
            if (next) {
                next.focus();
                next.setSelectionRange(state.search.length, state.search.length);
            }
        });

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
