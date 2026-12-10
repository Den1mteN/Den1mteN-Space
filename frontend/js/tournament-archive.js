(function () {

    const winnerCard = document.getElementById("winnerCard");
    const archiveCard = document.getElementById("archiveCard");

    if (!winnerCard && !archiveCard) return;

    const winnerContent = winnerCard ? winnerCard.querySelector(".achievement-content") : null;
    const archiveContent = archiveCard ? archiveCard.querySelector(".achievement-content") : null;

    // запам'ятовуємо стартові заглушки, щоб повернути їх, коли архів порожній
    const winnerPlaceholder = winnerContent ? winnerContent.innerHTML : "";
    const archivePlaceholder = archiveContent ? archiveContent.innerHTML : "";

    function isAdmin() {

        const token = localStorage.getItem("token");

        if (!token) return false;

        try {

            return JSON.parse(atob(token.split(".")[1])).role === "admin";

        } catch (e) {

            return false;

        }

    }

    function esc(text) {

        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    }

    function fmtDate(iso) {

        return new Date(iso).toLocaleDateString("uk-UA");

    }

    function medalsHtml(standings) {

        const medals = [
            { icon: "🥈", item: standings[1] },
            { icon: "🥉", item: standings[2] }
        ];

        const chips = medals
            .filter(function (m) { return m.item; })
            .map(function (m) {
                return '<span class="winner-medal" title="' + m.item.points + ' очок">' +
                    m.icon + ' ' + esc(m.item.nickname) + '</span>';
            })
            .join("");

        return chips ? '<div class="winner-medals">' + chips + '</div>' : '';

    }

    function renderWinner(t) {

        if (!winnerContent) return;

        const first = (t.standings || [])[0];

        if (!t.winner_nickname || !first) {

            winnerContent.innerHTML = winnerPlaceholder;

            return;

        }

        const avatar = t.winner_avatar_url || "/assets/images/player.jpg";

        const adminBlock = (isAdmin() && t.id)
            ? '<div class="winner-admin"><label class="winner-avatar-btn">📷 Змінити аватар' +
              '<input type="file" id="winnerAvatarInput" data-id="' + t.id + '"' +
              ' accept="image/jpeg,image/png,image/webp,image/gif" hidden>' +
              '</label><span class="winner-avatar-status" id="winnerAvatarStatus"></span></div>'
            : '';

        winnerContent.innerHTML =
            '<img class="achievement-avatar" src="' + esc(avatar) + '">' +
            '<div class="winner-name">🏆 ' + esc(t.winner_nickname) + '</div>' +
            '<div class="winner-meta">' + esc(t.title) + ' · ' + fmtDate(t.finished_at) + '</div>' +
            '<div class="winner-stats">' +
                first.points + ' очок · ' +
                first.wins + 'В ' + first.draws + 'Н ' + first.losses + 'П · голи ' +
                first.goals_scored + ':' + first.goals_conceded +
            '</div>' +
            medalsHtml(t.standings || []) +
            adminBlock;

    }

    function podiumHtml(standings) {

        const medals = ["🥇", "🥈", "🥉"];
        const classes = ["p1", "p2", "p3"];

        // порядок на п'єдесталі зліва направо: 2 місце, 1 місце, 3 місце
        const order = [1, 0, 2];

        return '<div class="archive-podium">' + order.map(function (i) {

            const s = standings[i];

            if (!s) return '<div class="podium-col"></div>';

            return '<div class="podium-col ' + classes[i] + '">' +
                '<div class="podium-nick" title="' + esc(s.nickname) + '">' + esc(s.nickname) + '</div>' +
                '<div class="podium-step">' + medals[i] + '<br>' + s.points + '</div>' +
                '</div>';

        }).join("") + '</div>';

    }

    function standingsTableHtml(standings) {

        if (!standings.length) return '';

        return '<div class="achv-table-wrap"><table class="achv-table"><thead><tr>' +
            '<th>#</th><th>Нік</th><th>І</th><th>В</th><th>Н</th><th>П</th>' +
            '<th>ЗГ</th><th>ПГ</th><th>РМ</th><th>Очки</th>' +
            '</tr></thead><tbody>' +
            standings.map(function (s) {
                return '<tr><td>' + s.place + '</td><td>' + esc(s.nickname) + '</td>' +
                    '<td>' + s.games + '</td><td>' + s.wins + '</td><td>' + s.draws + '</td>' +
                    '<td>' + s.losses + '</td><td>' + s.goals_scored + '</td>' +
                    '<td>' + s.goals_conceded + '</td><td>' + s.goal_difference + '</td>' +
                    '<td>' + s.points + '</td></tr>';
            }).join("") +
            '</tbody></table></div>';

    }

    function simpleListHtml(rows, valueKey) {

        if (!rows || !rows.length) return '';

        return '<ol class="archive-list">' + rows.slice(0, 5).map(function (r) {
            return '<li>' + esc(r.nickname) + ' — <b>' + r[valueKey] + '</b></li>';
        }).join("") + '</ol>';

    }

    function entryBodyHtml(t) {

        const standings = t.standings || [];

        let html = '<div class="archive-meta">' + fmtDate(t.finished_at) +
            ' · матчів: ' + t.matches_count +
            ' · учасників: ' + standings.length + '</div>' +
            podiumHtml(standings) +
            '<div class="archive-subtitle">📊 Турнірна таблиця</div>' +
            standingsTableHtml(standings);

        const scorers = simpleListHtml(t.scorers, "goals");
        const defense = simpleListHtml(t.defense, "clean_sheets");

        if (scorers) html += '<details class="archive-sub"><summary>⚽ Бомбардири</summary>' + scorers + '</details>';
        if (defense) html += '<details class="archive-sub"><summary>🧤 Сухі ворота</summary>' + defense + '</details>';

        return html;

    }

    function delBtn(t, admin) {

        return admin
            ? '<button class="archive-del" type="button" data-id="' + t.id + '">🗑️</button>'
            : '';

    }

    function latestHtml(t, admin) {

        return '<div class="archive-item">' +
            '<div class="archive-head"><span class="archive-title">' + esc(t.title) + '</span>' +
            delBtn(t, admin) + '</div>' +
            entryBodyHtml(t) +
            '</div>';

    }

    function olderHtml(t, admin) {

        return '<details class="archive-old-item"><summary>' +
            '<span class="archive-title">' + esc(t.title) + '</span>' +
            '<span class="archive-date">' + fmtDate(t.finished_at) + '</span>' +
            delBtn(t, admin) + '</summary>' +
            entryBodyHtml(t) +
            '</details>';

    }

    function renderArchive(list) {

        if (!archiveContent) return;

        if (list.length === 0) {

            archiveContent.innerHTML = archivePlaceholder;

            return;

        }

        const admin = isAdmin();

        let html = latestHtml(list[0], admin);

        if (list.length > 1) {

            html += '<details class="archive-older"><summary>📚 Попередні турніри (' +
                (list.length - 1) + ')</summary>' +
                list.slice(1).map(function (t) { return olderHtml(t, admin); }).join("") +
                '</details>';

        }

        archiveContent.innerHTML = html;

    }

    async function load() {

        try {

            const res = await fetch("/api/tournament_archive");
            const data = await res.json();
            const list = data.tournaments || [];

            renderWinner(list[0] || {});
            renderArchive(list);

        } catch (err) {

            console.error("Tournament archive load error:", err);

        }

    }

    if (archiveContent) {

        archiveContent.addEventListener("click", async function (e) {

            const btn = e.target.closest(".archive-del");

            if (!btn) return;

            // кнопка лежить усередині <summary>, тому гасимо стандартне розгортання
            e.preventDefault();

            if (!confirm("Видалити цей турнір з архіву?\nЧисла, вже перенесені в рейтинг, залишаться там.")) return;

            try {

                const res = await fetch("/api/tournament_archive/" + btn.dataset.id, {
                    method: "DELETE",
                    headers: { "Authorization": "Bearer " + localStorage.getItem("token") }
                });

                const data = await res.json();

                if (!res.ok || !data.success) {

                    alert("Помилка: " + (data.message || ""));

                    return;

                }

                load();

            } catch (err) {

                console.error("Delete archive entry error:", err);

            }

        });

    }

    if (winnerContent) {

        winnerContent.addEventListener("change", async function (e) {

            const input = e.target.closest("#winnerAvatarInput");

            if (!input || !input.files[0]) return;

            const status = document.getElementById("winnerAvatarStatus");
            const formData = new FormData();

            formData.append("avatar", input.files[0]);

            status.textContent = "⏳";

            try {

                const res = await fetch("/api/tournament_archive/" + input.dataset.id + "/avatar", {
                    method: "POST",
                    headers: { "Authorization": "Bearer " + localStorage.getItem("token") },
                    body: formData
                });

                const data = await res.json();

                if (!res.ok || !data.success) {

                    status.textContent = "⚠️ " + (data.message || "Помилка");

                    return;

                }

                load();

            } catch (err) {

                console.error("Winner avatar upload error:", err);

                status.textContent = "⚠️ Помилка завантаження";

            }

        });

    }

    // коли турнір завершили (подію надсилає tournament-matches.js), оновлюємо картки
    document.addEventListener("tournament-finished", load);

    load();

})();
