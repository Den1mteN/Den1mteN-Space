(function () {

    const lists = document.querySelectorAll(".polls-list");

    if (!lists.length) return;

    // у «міні-архіві» після стількох рядків вмикається прокрутка
    const MAX_VISIBLE = 10;

    function esc(text) {

        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    }

    function fmtDateTime(iso) {

        return new Date(iso).toLocaleString("uk-UA", {
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        });

    }

    function mediaHtml(p) {

        if (!p.media_url) return "";

        if (p.media_type === "youtube") {

            return '<iframe class="poll-media" src="' + esc(p.media_url) + '" allowfullscreen></iframe>';

        }

        if (p.media_type === "video") {

            return '<video class="poll-media" src="' + esc(p.media_url) + '" controls muted></video>';

        }

        return '<img class="poll-media" src="' + esc(p.media_url) + '" alt="">';

    }

    function stateText(p) {

        return p.active
            ? '🟢 Триває' + (p.ends_at ? ' · до ' + fmtDateTime(p.ends_at) : '')
            : '🔒 Завершено';

    }

    function pctOf(p, o) {

        return p.total_votes > 0 ? Math.round(o.votes * 100 / p.total_votes) : 0;

    }

    // варіант із картинкою (плитка)
    function tileHtml(p, o) {

        const pct = pctOf(p, o);
        const mine = p.my_option_id === o.id;

        const picture = o.image_url
            ? '<img src="' + esc(o.image_url) + '" alt="">'
            : '<div class="poll-opt-noimg">🗳️</div>';

        return '<button type="button" class="poll-opt' + (mine ? ' is-mine' : '') + '"' +
            ' data-poll-id="' + p.id + '" data-option-id="' + o.id + '"' +
            (p.active ? '' : ' disabled') + '>' +
            picture +
            '<div class="poll-opt-body">' +
                '<div class="poll-opt-label">' + (mine ? '✔ ' : '') + esc(o.label) + '</div>' +
                '<div class="poll-bar"><span style="width:' + pct + '%"></span></div>' +
                '<div class="poll-opt-pct">' + pct + '% · ' + o.votes + '</div>' +
            '</div>' +
            '</button>';

    }

    // варіант без картинки (рядок зі смужкою відсотків)
    function rowHtml(p, o) {

        const pct = pctOf(p, o);
        const mine = p.my_option_id === o.id;

        return '<button type="button" class="poll-row' + (mine ? ' is-mine' : '') + '"' +
            ' data-poll-id="' + p.id + '" data-option-id="' + o.id + '"' +
            (p.active ? '' : ' disabled') + '>' +
            '<span class="poll-row-bar" style="width:' + pct + '%"></span>' +
            '<span class="poll-row-label">' + (mine ? '✔ ' : '') + esc(o.label) + '</span>' +
            '<span class="poll-row-pct">' + pct + '% · ' + o.votes + '</span>' +
            '</button>';

    }

    function pollInnerHtml(p, withHead) {

        // якщо жоден варіант не має картинки, малюємо простим текстом
        const hasImages = p.options.some(function (o) { return o.image_url; });

        const head = withHead
            ? '<div class="poll-head">' +
                  '<span class="poll-q">' + esc(p.question) + '</span>' +
                  '<span class="poll-state">' + stateText(p) + '</span>' +
              '</div>'
            : '<div class="poll-state-line">' + stateText(p) + '</div>';

        const options = hasImages
            ? '<div class="poll-opts">' + p.options.map(function (o) { return tileHtml(p, o); }).join("") + '</div>'
            : '<div class="poll-rows">' + p.options.map(function (o) { return rowHtml(p, o); }).join("") + '</div>';

        return head +
            '<div class="poll-meta">Голосів: ' + p.total_votes + '</div>' +
            mediaHtml(p) +
            options +
            '<div class="poll-msg" id="pollMsg' + p.id + '"></div>';

    }

    function featuredHtml(p) {

        return '<div class="poll ' + (p.active ? 'poll-active' : 'poll-ended') + '" data-poll-id="' + p.id + '">' +
            pollInnerHtml(p, true) +
            '</div>';

    }

    function oldRowHtml(p) {

        return '<details class="poll-old ' + (p.active ? 'poll-active' : 'poll-ended') +
            '" data-poll-id="' + p.id + '">' +
            '<summary>' +
                (p.active ? '🟢 ' : '🔒 ') + esc(p.question) +
                '<span class="poll-old-info">' + p.total_votes + ' 🗳️</span>' +
            '</summary>' +
            '<div class="poll-old-body">' + pollInnerHtml(p, false) + '</div>' +
            '</details>';

    }

    function archiveHtml(rest) {

        return '<div class="polls-archive">' +
            '<div class="polls-archive-title">📚 Попередні голосування (' + rest.length + ')</div>' +
            '<div class="polls-archive-list">' + rest.map(oldRowHtml).join("") + '</div>' +
            '</div>';

    }

    function applyLimit(list) {

        const box = list.querySelector(".polls-archive-list");

        if (!box) return;

        box.style.maxHeight = "";

        const rows = box.querySelectorAll(":scope > .poll-old");

        if (rows.length <= MAX_VISIBLE) return;

        const last = rows[MAX_VISIBLE - 1];

        box.style.maxHeight = (last.offsetTop + last.offsetHeight) + "px";

    }

    async function loadList(list) {

        // запам'ятовуємо, що було розгорнуто і де прокручено, щоб оновлення не збивало вигляд
        const openIds = Array.from(list.querySelectorAll("details.poll-old[open]"))
            .map(function (d) { return d.dataset.pollId; });

        const oldBox = list.querySelector(".polls-archive-list");
        const oldScroll = oldBox ? oldBox.scrollTop : 0;

        const headers = {};
        const token = localStorage.getItem("token");

        if (token) headers.Authorization = "Bearer " + token;

        try {

            const res = await fetch(
                "/api/polls?block=" + encodeURIComponent(list.dataset.block),
                { headers: headers, cache: "no-store" }
            );

            const data = await res.json();
            const polls = data.polls || [];

            if (!data.success || polls.length === 0) {

                list.innerHTML = '<div class="poll-empty">Поки немає голосувань</div>';

                return;

            }

            list.innerHTML = featuredHtml(polls[0]) +
                (polls.length > 1 ? archiveHtml(polls.slice(1)) : "");

            openIds.forEach(function (id) {

                const d = list.querySelector('details.poll-old[data-poll-id="' + id + '"]');

                if (d) d.open = true;

            });

            applyLimit(list);

            const newBox = list.querySelector(".polls-archive-list");

            if (newBox) newBox.scrollTop = oldScroll;

            list._polls = polls;

            document.dispatchEvent(new CustomEvent("polls-rendered", { detail: { list: list } }));

        } catch (err) {

            console.error("Polls load error:", err);

            list.innerHTML = '<div class="poll-empty">Помилка завантаження</div>';

        }

    }

    async function vote(list, pollId, optionId) {

        const msg = document.getElementById("pollMsg" + pollId);
        const token = localStorage.getItem("token");

        if (!token) {

            if (msg) msg.textContent = "🔑 Увійди в акаунт, щоб голосувати";

            return;

        }

        try {

            const res = await fetch("/api/polls/" + pollId + "/vote", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },
                body: JSON.stringify({ option_id: optionId })
            });

            const data = await res.json();

            if (!res.ok || !data.success) {

                if (msg) msg.textContent = "⚠️ " + (data.message || "Помилка");

                return;

            }

            await loadList(list);

        } catch (err) {

            console.error("Vote error:", err);

            if (msg) msg.textContent = "⚠️ Помилка голосування";

        }

    }

    lists.forEach(function (list) {

        list.addEventListener("click", function (e) {

            const btn = e.target.closest("[data-option-id]");

            if (!btn || btn.disabled) return;

            vote(list, parseInt(btn.dataset.pollId, 10), parseInt(btn.dataset.optionId, 10));

        });

        loadList(list);

    });

    document.addEventListener("polls-changed", function () {

        lists.forEach(loadList);

    });

    window.addEventListener("resize", function () {

        lists.forEach(applyLimit);

    });

})();
