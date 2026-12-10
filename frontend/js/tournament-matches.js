(function () {

    const listEl = document.getElementById("tmList");

    if (!listEl) return;

    const formEl = document.getElementById("tmForm");
    const finishedNote = document.getElementById("tmFinishedNote");
    const finishBtn = document.getElementById("tmFinishBtn");
    const saveBtn = document.getElementById("tmSaveBtn");
    const statusEl = document.getElementById("tmStatus");
    const sel1 = document.getElementById("tmPlayer1");
    const sel2 = document.getElementById("tmPlayer2");
    const score1 = document.getElementById("tmScore1");
    const score2 = document.getElementById("tmScore2");

    let finished = false;
    let playersKey = "";

    function isAdmin() {

        const token = localStorage.getItem("token");

        if (!token) return false;

        try {

            const payload = JSON.parse(atob(token.split(".")[1]));

            return payload.role === "admin";

        } catch (e) {

            return false;

        }

    }

    function authHeaders() {

        return {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + localStorage.getItem("token")
        };

    }

    function esc(text) {

        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    }

    function reloadTable(api) {

        const block = document.querySelector('.achv-table-block[data-api="' + api + '"]');

        if (block && typeof block._achvLoad === "function") {

            block._achvLoad();

        }

    }

    function formatDate(iso) {

        const d = new Date(iso);

        return d.toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit" }) +
            " " +
            d.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });

    }

    async function refreshPlayers() {

        try {

            const res = await fetch("/api/tournament1_stats");
            const data = await res.json();
            const rows = data.rows || [];

            const key = rows.map(r => r.id + ":" + r.nickname).join("|");

            if (key === playersKey) return;

            playersKey = key;

            [sel1, sel2].forEach(function (sel) {

                const prev = sel.value;

                sel.innerHTML = rows.map(function (r) {
                    return '<option value="' + r.id + '">' + esc(r.nickname) + '</option>';
                }).join("");

                if (prev && rows.some(r => String(r.id) === prev)) {
                    sel.value = prev;
                }

            });

            if (rows.length > 1 && sel1.value === sel2.value) {
                sel2.selectedIndex = (sel1.selectedIndex + 1) % rows.length;
            }

        } catch (err) {

            console.error("Tournament players load error:", err);

        }

    }

    async function loadMatches() {

        try {

            const res = await fetch("/api/tournament1_matches");
            const data = await res.json();
            const matches = data.matches || [];

            if (matches.length === 0) {

                listEl.innerHTML = '<div class="tm-empty">Поки немає матчів</div>';

                return;

            }

            const canDelete = isAdmin() && !finished;

            listEl.innerHTML = matches.map(function (m) {

                return '<div class="tm-item">' +
                    '<span class="tm-date">' + formatDate(m.created_at) + '</span>' +
                    '<span class="tm-teams">' + esc(m.player1_nickname) +
                    ' <b>' + m.score1 + ':' + m.score2 + '</b> ' +
                    esc(m.player2_nickname) + '</span>' +
                    (canDelete ? '<button class="tm-del" type="button" data-id="' + m.id + '">🗑️</button>' : '') +
                    '</div>';

            }).join("");

        } catch (err) {

            console.error("Tournament matches load error:", err);

            listEl.innerHTML = '<div class="tm-empty">Помилка завантаження</div>';

        }

    }

    async function loadState() {

        try {

            const res = await fetch("/api/tournament1_state");
            const data = await res.json();
            const state = data.state || {};

            finished = !!state.finished;

            const admin = isAdmin();

            formEl.style.display = (admin && !finished) ? "block" : "none";
            finishBtn.style.display = (admin && !finished) ? "block" : "none";

            if (finished) {

                const when = state.finished_at
                    ? " " + new Date(state.finished_at).toLocaleDateString("uk-UA")
                    : "";

                finishedNote.textContent =
                    "🏁 Турнір завершено" + when + ". Результати перенесено в рейтинг.";

                finishedNote.style.display = "block";

            } else {

                finishedNote.style.display = "none";

            }

        } catch (err) {

            console.error("Tournament state load error:", err);

        }

    }

    saveBtn.addEventListener("click", async function () {

        const s1 = parseInt(score1.value, 10);
        const s2 = parseInt(score2.value, 10);

        if (!sel1.value || !sel2.value) {
            statusEl.textContent = "⚠️ Спочатку додай гравців у таблицю";
            return;
        }

        if (sel1.value === sel2.value) {
            statusEl.textContent = "⚠️ Обери двох різних гравців";
            return;
        }

        if (!Number.isInteger(s1) || !Number.isInteger(s2) || s1 < 0 || s2 < 0) {
            statusEl.textContent = "⚠️ Рахунок має бути цілим числом від 0";
            return;
        }

        saveBtn.disabled = true;
        statusEl.textContent = "⏳ Збереження...";

        try {

            const res = await fetch("/api/tournament1_matches", {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({
                    player1_id: sel1.value,
                    player2_id: sel2.value,
                    score1: s1,
                    score2: s2
                })
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                statusEl.textContent = "⚠️ " + (data.message || "Помилка");
                return;
            }

            statusEl.textContent = "✅ Матч збережено";
            score1.value = 0;
            score2.value = 0;

            await loadMatches();
            reloadTable("/api/tournament1_stats");

        } catch (err) {

            console.error("Save match error:", err);
            statusEl.textContent = "⚠️ Помилка збереження";

        } finally {

            saveBtn.disabled = false;

        }

    });

    listEl.addEventListener("click", async function (e) {

        const btn = e.target.closest(".tm-del");

        if (!btn) return;

        if (!confirm("Видалити цей матч? Його внесок буде знято зі статистики гравців.")) return;

        try {

            const res = await fetch("/api/tournament1_matches/" + btn.dataset.id, {
                method: "DELETE",
                headers: authHeaders()
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                alert("Помилка: " + (data.message || ""));
                return;
            }

            await loadMatches();
            reloadTable("/api/tournament1_stats");

        } catch (err) {

            console.error("Delete match error:", err);

        }

    });

    finishBtn.addEventListener("click", async function () {

        if (!confirm("Завершити турнір і перенести результати в рейтинг?\nЦе можна зробити лише один раз, скасувати не вийде.")) return;

        try {

            const res = await fetch("/api/tournament1_finish", {
                method: "POST",
                headers: authHeaders()
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                alert("Помилка: " + (data.message || ""));
                return;
            }

            let msg = "Перенесено в рейтинг: " + (data.transferred.join(", ") || "—");

            if (data.skipped.length) {
                msg += "\nПропущено (нема в рейтингу): " + data.skipped.join(", ");
            }

            alert(msg);

            await init();
            reloadTable("/api/player-stats");
            document.dispatchEvent(new CustomEvent("tournament-finished"));

        } catch (err) {

            console.error("Finish tournament error:", err);

        }

    });

    formEl.addEventListener("focusin", refreshPlayers);

    async function init() {

        await loadState();
        await Promise.all([refreshPlayers(), loadMatches()]);

    }

    document.addEventListener("tournament-created", function () {

        playersKey = "";

        init();

        [
            "/api/tournament1_stats",
            "/api/tournament1_scorers",
            "/api/tournament1_defense"
        ].forEach(function (api) {

            reloadTable(api);

        });

    });

    init();

})();
