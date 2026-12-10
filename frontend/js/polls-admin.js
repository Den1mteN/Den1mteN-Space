(function () {

    const lists = document.querySelectorAll(".polls-list");

    if (!lists.length) return;

    function token() {

        return localStorage.getItem("token");

    }

    function isAdmin() {

        if (!token()) return false;

        try {

            return JSON.parse(atob(token().split(".")[1])).role === "admin";

        } catch (e) {

            return false;

        }

    }

    // звичайні відвідувачі не отримують жодного адмін-інтерфейсу
    if (!isAdmin()) return;

    function esc(text) {

        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    }

    function toLocalInput(iso) {

        const d = new Date(iso);
        const pad = function (n) { return String(n).padStart(2, "0"); };

        return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
            "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());

    }

    function optionRowHtml(opt, edit) {

        return '<div class="pf-opt"' + (opt ? ' data-option-id="' + opt.id + '"' : '') + '>' +
            (opt && opt.image_url ? '<img class="pf-thumb" src="' + esc(opt.image_url) + '" alt="">' : '') +
            '<input type="text" class="pf-opt-label" maxlength="120" placeholder="Варіант" value="' +
                esc(opt ? opt.label : "") + '">' +
            '<input type="file" class="pf-opt-image" accept="image/jpeg,image/png,image/webp,image/gif">' +
            (edit ? '' : '<button type="button" class="pf-opt-del" title="Прибрати">✖</button>') +
            '</div>';

    }

    function attachmentHtml() {

        return '<div class="pf-label">Вкладення (за бажанням)</div>' +
            '<select class="pf-media-type">' +
                '<option value="">Без вкладення</option>' +
                '<option value="video">Відео-файл (.mp4)</option>' +
                '<option value="youtube">YouTube (embed-посилання)</option>' +
                '<option value="photo">Фото / скрін</option>' +
            '</select>' +
            '<input type="file" class="pf-media-file" style="display:none;">' +
            '<input type="text" class="pf-media-url" placeholder="https://www.youtube.com/embed/..." style="display:none;">';

    }

    function formHtml(poll) {

        const edit = !!poll;
        const options = edit ? poll.options : [null, null];

        return '<div class="pf-title">' + (edit ? '✏️ Редагувати голосування' : '🆕 Нове голосування') + '</div>' +
            '<input type="text" class="pf-question" maxlength="300" placeholder="Питання" value="' +
                esc(edit ? poll.question : "") + '">' +
            '<div class="pf-label">Варіанти' + (edit ? '' : ' (від 2 до 8, картинки за бажанням)') + '</div>' +
            '<div class="pf-options">' + options.map(function (o) { return optionRowHtml(o, edit); }).join("") + '</div>' +
            (edit ? '' : '<button type="button" class="poll-admin-btn pf-add-opt">➕ Додати варіант</button>') +
            '<div class="pf-label">Завершення (за бажанням)</div>' +
            '<input type="datetime-local" class="pf-end" value="' +
                (edit && poll.ends_at ? toLocalInput(poll.ends_at) : '') + '">' +
            (edit ? '' : attachmentHtml()) +
            '<div class="pf-actions">' +
                '<button type="button" class="poll-admin-btn pf-save">💾 Зберегти</button>' +
                '<button type="button" class="poll-admin-btn pf-cancel">Скасувати</button>' +
            '</div>' +
            '<p class="pf-status"></p>';

    }

    function openForm(list, poll) {

        const box = list._adminForm;

        box.innerHTML = formHtml(poll);
        box.dataset.pollId = poll ? poll.id : "";
        box.style.display = "block";
        box.scrollIntoView({ behavior: "smooth", block: "nearest" });

    }

    function closeForm(list) {

        const box = list._adminForm;

        box.style.display = "none";
        box.innerHTML = "";
        box.dataset.pollId = "";

    }

    function updateMediaInputs(box) {

        const kind = box.querySelector(".pf-media-type").value;
        const file = box.querySelector(".pf-media-file");
        const url = box.querySelector(".pf-media-url");

        file.style.display = (kind === "video" || kind === "photo") ? "block" : "none";
        url.style.display = kind === "youtube" ? "block" : "none";

        file.accept = kind === "video"
            ? "video/mp4"
            : "image/jpeg,image/png,image/webp,image/gif";

    }

    async function save(list, box) {

        const pollId = box.dataset.pollId;
        const edit = !!pollId;
        const status = box.querySelector(".pf-status");
        const saveBtn = box.querySelector(".pf-save");

        const question = box.querySelector(".pf-question").value.trim();
        const endValue = box.querySelector(".pf-end").value;
        const rows = Array.from(box.querySelectorAll(".pf-opt"));
        const labels = rows.map(function (r) { return r.querySelector(".pf-opt-label").value.trim(); });

        if (!question) { status.textContent = "⚠️ Введи питання"; return; }

        if (labels.some(function (l) { return !l; })) {

            status.textContent = "⚠️ Усі варіанти мають бути заповнені";

            return;

        }

        const fd = new FormData();

        fd.append("question", question);
        fd.append("ends_at", endValue ? new Date(endValue).toISOString() : "");

        if (!edit) {

            fd.append("block", list.dataset.block);
            fd.append("options", JSON.stringify(labels));

            rows.forEach(function (r, i) {

                const f = r.querySelector(".pf-opt-image").files[0];

                if (f) fd.append("image_" + i, f);

            });

            const kind = box.querySelector(".pf-media-type").value;

            if (kind) {

                fd.append("media_type", kind);

                if (kind === "youtube") {

                    fd.append("youtube_url", box.querySelector(".pf-media-url").value.trim());

                } else {

                    const mf = box.querySelector(".pf-media-file").files[0];

                    if (!mf) { status.textContent = "⚠️ Вибери файл вкладення"; return; }

                    fd.append("media", mf);

                }

            }

        } else {

            fd.append("labels", JSON.stringify(rows.map(function (r, i) {

                return { id: parseInt(r.dataset.optionId, 10), label: labels[i] };

            })));

            rows.forEach(function (r) {

                const f = r.querySelector(".pf-opt-image").files[0];

                if (f) fd.append("image_" + r.dataset.optionId, f);

            });

        }

        saveBtn.disabled = true;
        status.textContent = "⏳ Збереження...";

        try {

            const res = await fetch(edit ? "/api/polls/" + pollId : "/api/polls", {
                method: edit ? "PUT" : "POST",
                headers: { "Authorization": "Bearer " + token() },
                body: fd
            });

            if (res.status === 413) {

                status.textContent = "⚠️ Файл завеликий для сервера";

                return;

            }

            const data = await res.json();

            if (!res.ok || !data.success) {

                status.textContent = "⚠️ " + (data.message || "Помилка");

                return;

            }

            closeForm(list);

            document.dispatchEvent(new CustomEvent("polls-changed"));

        } catch (err) {

            console.error("Poll save error:", err);

            status.textContent = "⚠️ Помилка збереження";

        } finally {

            saveBtn.disabled = false;

        }

    }

    async function adminCall(method, url) {

        try {

            const res = await fetch(url, {
                method: method,
                headers: { "Authorization": "Bearer " + token() }
            });

            const data = await res.json();

            if (!res.ok || !data.success) {

                alert("Помилка: " + (data.message || ""));

                return;

            }

            document.dispatchEvent(new CustomEvent("polls-changed"));

        } catch (err) {

            console.error("Poll admin action error:", err);

        }

    }

    // додає панель кнопок до кожного намальованого голосування
    function decorate(list) {

        (list._polls || []).forEach(function (p) {

            const el = list.querySelector(
                '.poll[data-poll-id="' + p.id + '"], details.poll-old[data-poll-id="' + p.id + '"]'
            );

            if (!el) return;

            const host = el.classList.contains("poll-old") ? el.querySelector(".poll-old-body") : el;

            const bar = document.createElement("div");

            bar.className = "poll-admin-bar";

            bar.innerHTML =
                '<button type="button" class="poll-admin-btn" data-act="edit" data-id="' + p.id + '">✏️ Редагувати</button>' +
                '<button type="button" class="poll-admin-btn" data-act="' + (p.active ? 'close' : 'reopen') +
                    '" data-id="' + p.id + '">' + (p.active ? '⏹ Завершити' : '▶ Відкрити знову') + '</button>' +
                '<button type="button" class="poll-admin-btn" data-act="delete" data-id="' + p.id + '">🗑️ Видалити</button>';

            host.appendChild(bar);

        });

    }

    function initCard(list) {

        const card = list.closest(".voting-type-card");

        const wrap = document.createElement("div");

        wrap.className = "poll-admin-top";

        wrap.innerHTML =
            '<button type="button" class="poll-admin-btn" data-act="create">➕ Створити голосування</button>' +
            '<div class="poll-form" style="display:none;"></div>';

        card.insertBefore(wrap, list);

        const box = wrap.querySelector(".poll-form");

        list._adminForm = box;

        wrap.querySelector('[data-act="create"]').addEventListener("click", function () {

            openForm(list, null);

        });

        box.addEventListener("click", function (e) {

            if (e.target.closest(".pf-add-opt")) {

                if (box.querySelectorAll(".pf-opt").length < 8) {

                    box.querySelector(".pf-options").insertAdjacentHTML("beforeend", optionRowHtml(null, false));

                }

                return;

            }

            const del = e.target.closest(".pf-opt-del");

            if (del) {

                if (box.querySelectorAll(".pf-opt").length > 2) {

                    del.closest(".pf-opt").remove();

                } else {

                    box.querySelector(".pf-status").textContent = "⚠️ Потрібно щонайменше 2 варіанти";

                }

                return;

            }

            if (e.target.closest(".pf-cancel")) { closeForm(list); return; }

            if (e.target.closest(".pf-save")) { save(list, box); }

        });

        box.addEventListener("change", function (e) {

            if (e.target.classList.contains("pf-media-type")) updateMediaInputs(box);

        });

        list.addEventListener("click", function (e) {

            const btn = e.target.closest(".poll-admin-bar [data-act]");

            if (!btn) return;

            e.preventDefault();

            const id = parseInt(btn.dataset.id, 10);
            const act = btn.dataset.act;

            if (act === "edit") {

                const poll = (list._polls || []).find(function (x) { return x.id === id; });

                if (poll) openForm(list, poll);

                return;

            }

            if (act === "delete") {

                if (!confirm("Видалити це голосування разом з усіма голосами?")) return;

                adminCall("DELETE", "/api/polls/" + id);

                return;

            }

            adminCall("POST", "/api/polls/" + id + "/" + act);

        });

    }

    lists.forEach(initCard);

    document.addEventListener("polls-rendered", function (e) {

        decorate(e.detail.list);

    });

})();
