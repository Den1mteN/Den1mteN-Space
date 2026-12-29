(function () {
    const root = document.getElementById("efootballWeeklyVideoRoot");
    if (!root) return;

    const CATEGORIES = {
        goal: { icon: "⚽", label: "Кращий гол", color: "#fbbf24" },
        save: { icon: "🧤", label: "Оце сейв", color: "#38bdf8" },
        hype: { icon: "🔥", label: "Хайп з командою", color: "#fb7185" },
        assist: { icon: "🎯", label: "Тікі-така / Асист", color: "#34d399" },
        fail: { icon: "💀", label: "Фейл тижня", color: "#c084fc" },
        coop: { icon: "🤝", label: "Наш КООП", color: "#22d3ee" }
    };

    const state = { active: null, comments: [], archive: [], queue: [], isAdmin: false, filterCategory: "all", sortBy: "date", viewCountedForId: null, likeNotice: "" };

    function getAuthToken() {
        return localStorage.getItem("token") || localStorage.getItem("authToken") || localStorage.getItem("jwt") || "";
    }
    function isLoggedIn() { return Boolean(getAuthToken()); }
    function authHeaders(extra) {
        const t = getAuthToken();
        return Object.assign({}, extra || {}, t ? { Authorization: "Bearer " + t } : {});
    }
    function esc(s) {
        return String(s || "").replace(/&/g, "\u0026").replace(/</g, "\u003c").replace(/>/g, "\u003e").replace(/"/g, "\u0022");
    }
    function fmtDate(iso) {
        if (!iso) return "—";
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit" });
    }
    function fmtLeft(iso) {
        if (!iso) return "7 дн. 00 год";
        const diff = new Date(iso).getTime() - Date.now();
        return diff <= 0 ? "Оновлюється..." : `${Math.floor(diff / 86400000)} дн. ${Math.floor((diff / 3600000) % 24)} год`;
    }

    function injectStyles() {
        if (document.getElementById("efwSplitStyles")) return;
        const s = document.createElement("style");
        s.id = "efwSplitStyles";
        s.textContent = `
            .efw-split-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:stretch}
            @media(max-width:960px){.efw-split-grid{grid-template-columns:1fr}}
            .efw-col{background:rgba(15,23,42,.58);border:1px solid rgba(56,189,248,.22);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:12px}
            .efw-col-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
            .efw-col-title{margin:0;font-size:18px;font-weight:800;color:#f8fafc}
            .efw-badge-timer{font-size:12px;font-weight:700;color:#38bdf8;background:rgba(56,189,248,.14);border:1px solid rgba(56,189,248,.35);padding:4px 10px;border-radius:999px}
            .efw-btn{border:1px solid rgba(255,255,255,.16);background:rgba(30,41,59,.85);color:#f1f5f9;padding:7px 12px;border-radius:10px;font-size:12.5px;font-weight:700;cursor:pointer;transition:.18s ease}
            .efw-btn:hover:not(:disabled){border-color:#38bdf8;transform:translateY(-1px)}
            .efw-btn:disabled{opacity:.55;cursor:not-allowed}
            .efw-btn-primary{background:linear-gradient(135deg,#0284c7,#2563eb);border-color:rgba(125,211,252,.5);color:#fff}
            .efw-btn-like.is-liked{background:rgba(244,63,94,.24);border-color:#fb7185;color:#ffe4e6}
            .efw-video-box{position:relative;border-radius:12px;overflow:hidden;background:#050811;border:1px solid rgba(255,255,255,.12);aspect-ratio:16/9;display:flex;align-items:center;justify-content:center}
            .efw-video-box video{width:100%;height:100%;object-fit:cover;background:#000;display:block}
            .efw-placeholder{width:100%;height:100%;padding:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;background:radial-gradient(circle at center,rgba(14,165,233,.16),rgba(3,7,18,.95))}
            .efw-fs-btn{position:absolute;top:10px;right:10px;z-index:3;background:rgba(15,23,42,.78);border:1px solid rgba(255,255,255,.25);color:#fff;font-size:11.5px;font-weight:700;padding:5px 9px;border-radius:8px;cursor:pointer}
            .efw-info-card{background:rgba(30,41,59,.55);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:11px 13px;display:flex;flex-direction:column;gap:8px}
            .efw-cat-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
            .efw-cat-pill{font-size:11.5px;font-weight:800;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.07)}
            .efw-metrics{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
            .efw-metric{font-size:12.5px;font-weight:700;color:#cbd5e1;background:rgba(15,23,42,.75);padding:6px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.08)}
            .efw-comments-box{background:rgba(15,23,42,.5);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
            .efw-comm-form{display:flex;gap:6px}
            .efw-input,.efw-select{background:#1e293b;border:1px solid rgba(255,255,255,.16);color:#f8fafc;border-radius:9px;padding:7px 10px;font-size:12.5px}
            .efw-comm-list{max-height:98px;overflow-y:auto;overflow-x:hidden;padding-right:4px;display:flex;flex-direction:column;gap:6px;font-size:12px;scrollbar-width:thin;scrollbar-color:rgba(56,189,248,0.45) transparent;}
            .efw-comm-list.is-scrollable{max-height:98px;overflow-y:auto;padding-right:4px;scrollbar-width:thin;scrollbar-color:rgba(56,189,248,0.45) transparent;}
            .efw-comm-list::-webkit-scrollbar,.efw-comm-list.is-scrollable::-webkit-scrollbar{width:5px;}
            .efw-comm-list::-webkit-scrollbar-thumb,.efw-comm-list.is-scrollable::-webkit-scrollbar-thumb{background:rgba(56,189,248,0.45);border-radius:999px;}
            .efw-comm-item{background:rgba(30,41,59,.65);padding:6px 9px;border-radius:8px;color:#e2e8f0}
            .efw-tabs{display:flex;flex-wrap:wrap;gap:5px}
            .efw-tab{padding:5px 9px;border-radius:8px;font-size:11.5px;font-weight:700;border:1px solid rgba(255,255,255,.12);background:rgba(30,41,59,.65);color:#cbd5e1;cursor:pointer}
            .efw-tab.is-active{background:rgba(56,189,248,.22);border-color:#38bdf8;color:#fff}
            .efw-table-scroll{max-height:290px;overflow-y:auto;overflow-x:auto;scrollbar-width:thin;scrollbar-color:rgba(56,189,248,0.45) transparent;}
        .efw-table-scroll::-webkit-scrollbar{width:5px;height:5px;}
        .efw-table-scroll::-webkit-scrollbar-thumb{background:rgba(56,189,248,0.45);border-radius:999px;}
        .efw-table thead th{position:sticky;top:0;z-index:2;background:#0f172a;}
        .efw-table-scroll.efw-table-scroll-old{flex:1;overflow:auto;max-height:430px;border-radius:10px;border:1px solid rgba(255,255,255,.08)}
            .efw-table{width:100%;border-collapse:collapse;font-size:12.5px}
            .efw-table th,.efw-table td{padding:8px 9px;text-align:left;border-bottom:1px solid rgba(255,255,255,.07)}
            .efw-table th{position:sticky;top:0;background:#0f172a;color:#94a3b8;font-size:11.5px;z-index:1}
            .efw-shot-btn{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;border:1px solid rgba(56,189,248,.4);background:rgba(56,189,248,.14);color:#7dd3fc;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap}
            .efw-shot-btn:hover{background:rgba(56,189,248,.28);color:#fff}
            .efw-modal-bg{position:fixed;inset:0;z-index:9999;background:rgba(3,7,18,.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px}
            .efw-modal-card{width:100%;max-width:460px;background:#0f172a;border:1px solid rgba(56,189,248,.35);border-radius:16px;padding:18px;color:#f8fafc;display:flex;flex-direction:column;gap:12px}
            .efw-lightbox-wrap{position:relative;max-width:96vw;max-height:94vh;display:flex;flex-direction:column;align-items:center;gap:10px}
            .efw-lightbox-img{max-width:96vw;max-height:85vh;border-radius:14px;border:1px solid rgba(56,189,248,.45);box-shadow:0 24px 60px rgba(0,0,0,.85);object-fit:contain;background:#050811}
        `;
        document.head.appendChild(s);
    }

    async function checkAdmin() {
        if (!isLoggedIn()) return;
        try {
            const r = await fetch("/api/efootball/weekly-video/admin-check", { headers: authHeaders() });
            const d = await r.json();
            state.isAdmin = Boolean(d && d.isAdmin);
        } catch (e) {}
    }

    async function loadData() {
        try {
            const r = await fetch("/api/efootball/weekly-video");
            const d = await r.json();
            state.active = d.active || null;
            state.comments = Array.isArray(d.comments) ? d.comments : [];
            state.archive = Array.isArray(d.archive) ? d.archive : [];
            state.queue = Array.isArray(d.queue) ? d.queue : [];
        } catch (e) {}
        render();
    }

    function hasLiked(id) {
        try { return JSON.parse(localStorage.getItem("efw_liked_ids") || "[]").includes(id); } catch (e) { return false; }
    }
    function markLiked(id) {
        try {
            const a = JSON.parse(localStorage.getItem("efw_liked_ids") || "[]");
            if (!a.includes(id)) { a.push(id); localStorage.setItem("efw_liked_ids", JSON.stringify(a)); }
        } catch (e) {}
    }

    async function handleLike(id) {
        if (!id || hasLiked(id)) return;
        if (!isLoggedIn()) {
            state.likeNotice = "🔒 Лайки доступні лише авторизованим користувачам — увійди в акаунт.";
            render();
            return;
        }
        try {
            const r = await fetch(`/api/efootball/weekly-video/${id}/like`, { method: "POST", headers: authHeaders() });
            if (r.status === 401) {
                state.likeNotice = "🔒 Сесія завершилась — увійди знову, щоб лайкнути.";
                render();
                return;
            }
            const d = await r.json();
            if (d && typeof d.likes_count === "number" && state.active && state.active.id === id) {
                markLiked(id);
                state.likeNotice = "";
                state.active.likes_count = d.likes_count;
                render();
            }
        } catch (e) {}
    }

    async function registerView(id) {
        if (!id || state.viewCountedForId === id) return;
        state.viewCountedForId = id;
        try {
            const r = await fetch(`/api/efootball/weekly-video/${id}/view`, { method: "POST" });
            const d = await r.json();
            if (d && typeof d.views_count === "number" && state.active && state.active.id === id) {
                state.active.views_count = d.views_count;
                const el = document.getElementById("efwViewsNum");
                if (el) el.textContent = String(d.views_count);
            }
        } catch (e) {}
    }

    async function submitComment(id, authorName, body) {
        if (!id || !body) return;
        try {
            const r = await fetch(`/api/efootball/weekly-video/${id}/comments`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ author_name: authorName, body })
            });
            const d = await r.json();
            if (d && d.comment && state.active && state.active.id === id) {
                state.comments.unshift(d.comment);
                state.active.comments_count = d.comments_count;
                render();
            }
        } catch (e) {}
    }

    function buildSummarySnapshotDataUrl(item) {
        const canvas = document.createElement("canvas");
        canvas.width = 1280; canvas.height = 720;
        const ctx = canvas.getContext("2d");
        const grad = ctx.createLinearGradient(0, 0, 1280, 720);
        grad.addColorStop(0, "#050b18"); grad.addColorStop(0.5, "#0f172a"); grad.addColorStop(1, "#081226");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
        const videoEl = document.getElementById("efwPlayer");
        if (videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
            try {
                const s = Math.max(1280 / videoEl.videoWidth, 720 / videoEl.videoHeight);
                const dw = videoEl.videoWidth * s, dh = videoEl.videoHeight * s;
                ctx.drawImage(videoEl, (1280 - dw) / 2, (720 - dh) / 2, dw, dh);
            } catch (e) {}
        } else {
            ctx.font = "bold 70px sans-serif"; ctx.fillStyle = "#f8fafc"; ctx.textAlign = "center";
            ctx.fillText("🎬⚽ eTigers Weekly", 640, 310); ctx.textAlign = "left";
        }
        const ov = ctx.createLinearGradient(0, 320, 0, 720);
        ov.addColorStop(0, "rgba(3,7,18,.08)"); ov.addColorStop(.45, "rgba(3,7,18,.84)"); ov.addColorStop(1, "rgba(3,7,18,.97)");
        ctx.fillStyle = ov; ctx.fillRect(0, 320, 1280, 400);
        ctx.strokeStyle = "rgba(56,189,248,.45)"; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 1276, 716);
        const cat = CATEGORIES[item.category] || CATEGORIES.goal;
        const period = `${fmtDate(item.started_at)} — ${fmtDate(item.archived_at || item.expires_at || new Date().toISOString())}`;
        ctx.fillStyle = "rgba(15,23,42,.88)"; ctx.fillRect(48, 42, 430, 46); ctx.fillRect(920, 42, 312, 46);
        ctx.fillStyle = cat.color; ctx.font = "bold 22px sans-serif"; ctx.fillText(`${cat.icon} ${cat.label.toUpperCase()}`, 66, 73);
        ctx.fillStyle = "#7dd3fc"; ctx.font = "bold 20px sans-serif"; ctx.fillText(`📅 ${period}`, 940, 72);
        ctx.fillStyle = "#fff"; ctx.font = "bold 44px sans-serif"; ctx.fillText(String(item.title || "Відео тижня").slice(0, 46), 48, 535);
        ctx.fillStyle = "#38bdf8"; ctx.font = "bold 28px sans-serif"; ctx.fillText(`Автор: @${item.author || "eTigers_Player"}`, 48, 582);
        let sx = 48; ctx.font = "bold 24px sans-serif";
        [`👁 Перегляди: ${item.views_count || 0}`, `❤️ Лайки: ${item.likes_count || 0}`, `💬 Коментарі: ${item.comments_count || 0}`].forEach((t) => {
            const w = ctx.measureText(t).width + 44;
            ctx.fillStyle = "rgba(30,41,59,.92)"; ctx.fillRect(sx, 616, w, 54);
            ctx.strokeStyle = "rgba(125,211,252,.35)"; ctx.lineWidth = 2; ctx.strokeRect(sx, 616, w, 54);
            ctx.fillStyle = "#f8fafc"; ctx.fillText(t, sx + 22, 651); sx += w + 18;
        });
        ctx.fillStyle = "#94a3b8"; ctx.font = "bold 20px sans-serif"; ctx.fillText("eTigers Hall of Fame • den1mten.pp.ua", 880, 651);
        return canvas.toDataURL("image/png");
    }

    async function captureAndSaveSnapshot(item) {
        if (!item || !item.id || !state.isAdmin) return null;
        try {
            const r = await fetch(`/api/efootball/weekly-video/${item.id}/snapshot`, {
                method: "POST",
                headers: authHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ image: buildSummarySnapshotDataUrl(item) })
            });
            const d = await r.json();
            return d && d.screenshot_url ? d.screenshot_url : null;
        } catch (e) { return null; }
    }

    function openShotLightbox(imgUrl, titleText) {
        document.getElementById("efwShotLightbox")?.remove();
        const bg = document.createElement("div");
        bg.id = "efwShotLightbox";
        bg.className = "efw-modal-bg";
        bg.innerHTML = `<div class="efw-lightbox-wrap">
            <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;color:#f8fafc;">
                <strong style="font-size:15px;">🖼 ${esc(titleText || "Підсумковий скрін тижня")}</strong>
                <button type="button" class="efw-btn" id="efwCloseShot">✕ Закрити</button>
            </div>
            <img src="${esc(imgUrl)}" alt="${esc(titleText || "Скрін")}" class="efw-lightbox-img">
        </div>`;
        bg.addEventListener("click", (e) => { if (e.target === bg) bg.remove(); });
        bg.querySelector("#efwCloseShot").addEventListener("click", () => bg.remove());
        document.body.appendChild(bg);
    }

    function openUploadModal() {
        document.getElementById("efwUploadBg")?.remove();
        const bg = document.createElement("div");
        bg.id = "efwUploadBg";
        bg.className = "efw-modal-bg";
        const opts = Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v.icon} ${v.label}</option>`).join("");
        bg.innerHTML = `<div class="efw-modal-card">
            <div class="efw-col-head"><h3 style="margin:0;font-size:17px;">➕ Нове відео тижня</h3><button type="button" class="efw-btn" id="efwCloseUp">✕</button></div>
            <form id="efwUpForm" style="display:flex;flex-direction:column;gap:9px;">
                <select name="category" class="efw-select" required>${opts}</select>
                <input type="text" name="title" class="efw-input" maxlength="150" placeholder="Назва моменту" required>
                <input type="text" name="author" class="efw-input" maxlength="60" placeholder="Автор (нік)" required>
                <input type="file" name="video" class="efw-input" accept="video/*,.mp4,.webm,.mov,.mkv,.avi" required>
                <div id="efwUpStatus" style="font-size:12px;color:#38bdf8;"></div>
                <button type="submit" class="efw-btn efw-btn-primary">Опублікувати на 7 днів</button>
            </form>
        </div>`;
        bg.addEventListener("click", (e) => { if (e.target === bg) bg.remove(); });
        bg.querySelector("#efwCloseUp").addEventListener("click", () => bg.remove());
        bg.querySelector("#efwUpForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            const st = bg.querySelector("#efwUpStatus");
            if (state.active && state.active.id) { st.textContent = "Фіксуємо скрін попереднього відео..."; await captureAndSaveSnapshot(state.active); }
            st.textContent = "Завантаження відео на сервер...";
            try {
                const r = await fetch("/api/efootball/weekly-video", { method: "POST", headers: authHeaders(), body: new FormData(e.target) });
                const d = await r.json();
                if (!r.ok || !d.success) { st.style.color = "#fb7185"; st.textContent = d.message || "Помилка завантаження"; return; }
                bg.remove(); state.viewCountedForId = null; await loadData();
            } catch (err) { st.style.color = "#fb7185"; st.textContent = "Помилка мережі"; }
        });
        document.body.appendChild(bg);
    }

    function render() {
        const v = state.active;
        const cat = v ? (CATEGORIES[v.category] || CATEGORIES.goal) : CATEGORIES.goal;
        const liked = v ? hasLiked(v.id) : false;

        let rows = state.archive.slice();
        if (state.filterCategory !== "all") rows = rows.filter((x) => x.category === state.filterCategory);
        if (state.sortBy === "likes") rows.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
        else if (state.sortBy === "views") rows.sort((a, b) => (b.views_count || 0) - (a.views_count || 0));
        else if (state.sortBy === "comments") rows.sort((a, b) => (b.comments_count || 0) - (a.comments_count || 0));
        else rows.sort((a, b) => new Date(b.started_at) - new Date(a.started_at));

        const tabsHtml = [`<button type="button" class="efw-tab ${state.filterCategory === "all" ? "is-active" : ""}" data-cat="all">Усі (${state.archive.length})</button>`]
            .concat(Object.entries(CATEGORIES).map(([k, info]) => `<button type="button" class="efw-tab ${state.filterCategory === k ? "is-active" : ""}" data-cat="${k}">${info.icon} ${info.label} (${state.archive.filter((x) => x.category === k).length})</button>`)).join("");

        const activeMatchesCat = v && (state.filterCategory === "all" || v.category === state.filterCategory);
        const liveCommentsCount = Array.isArray(state.comments) ? state.comments.length : (v ? (v.comments_count || 0) : 0);
        const liveRowHtml = activeMatchesCat
            ? `<tr style="background:rgba(56,189,248,0.08);border-left:3px solid #38bdf8;"><td><span style="display:inline-block;padding:2px 6px;border-radius:6px;background:rgba(239,68,68,0.18);color:#f87171;font-weight:700;font-size:11px;">🔴 В ефірі</span><div style="font-size:11px;color:#94a3b8;margin-top:2px;">до ${fmtDate(v.expires_at)}</div></td><td><span style="color:${cat.color};font-weight:700;">${cat.icon} ${esc(cat.label)}</span></td><td><strong>${esc(v.title)}</strong><div style="font-size:11px;color:#38bdf8;">@${esc(v.author)}</div></td><td>❤️ ${v.likes_count || 0}</td><td>👁 ${v.views_count || 0}</td><td>💬 ${liveCommentsCount}</td><td><span style="font-size:11px;color:#38bdf8;">Триває</span></td></tr>`
            : "";

        const archiveRowsHtml = rows.length
            ? rows.map((item) => {
                const c = CATEGORIES[item.category] || CATEGORIES.goal;
                const shotCell = item.screenshot_url
                    ? `<button type="button" class="efw-shot-btn" data-shot-url="${esc(item.screenshot_url)}" data-shot-title="${esc(item.title)}">🖼 Скрін</button>`
                    : `<span style="font-size:11px;color:#64748b;">—</span>`;
                return `<tr><td>${fmtDate(item.started_at)}–${fmtDate(item.archived_at || item.expires_at)}</td><td><span style="color:${c.color};font-weight:700;">${c.icon} ${esc(c.label)}</span></td><td><strong>${esc(item.title)}</strong><div style="font-size:11px;color:#38bdf8;">@${esc(item.author)}</div></td><td>❤️ ${item.likes_count}</td><td>👁 ${item.views_count}</td><td>💬 ${item.comments_count || 0}</td><td>${shotCell}</td></tr>`;
            }).join("")
            : (liveRowHtml ? "" : `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:18px 10px;">🏆 Архів поповниться після завершення першого 7-денного тижня</td></tr>`);

        const tbodyHtml = liveRowHtml + archiveRowsHtml;

        const commHtml = state.comments.length
            ? state.comments.map((c) => `<div class="efw-comm-item"><strong style="color:#38bdf8;">${esc(c.author_name)}</strong>: ${esc(c.body)}</div>`).join("")
            : `<div style="color:#64748b;font-size:12px;">Коментарів поки немає — будь першим!</div>`;

        const leftHtml = v
            ? `<div class="efw-video-box"><video id="efwPlayer" src="/api/efootball/weekly-video/stream?v=${v.id}" controls playsinline preload="metadata"></video><button type="button" class="efw-fs-btn" id="efwFsBtn">⛶ На весь екран</button></div>
               <div class="efw-info-card">
                   <div class="efw-cat-row"><span class="efw-cat-pill" style="color:${cat.color};">${cat.icon} ${esc(cat.label)}</span><span style="font-size:12px;color:#38bdf8;font-weight:700;">@${esc(v.author)}</span></div>
                   <div style="font-size:15px;font-weight:800;color:#fff;">${esc(v.title)}</div>
                   <div class="efw-metrics">
                       <span class="efw-metric">👁 <strong id="efwViewsNum">${v.views_count}</strong></span>
                       <button type="button" class="efw-btn efw-btn-like ${liked ? "is-liked" : ""}" id="efwLikeBtn" ${liked ? "disabled" : ""}>${liked ? "❤️ Лайкнуто" : (isLoggedIn() ? "🤍 Лайк" : "🔒 Лайк")} (${v.likes_count})</button>
                       <span class="efw-metric">💬 ${v.comments_count || state.comments.length}</span>
                   </div>
                   ${state.likeNotice ? `<div style="font-size:12px;color:#fbbf24;font-weight:600;">${esc(state.likeNotice)}</div>` : ""}
               </div>
               <div class="efw-comments-box">
                   <form class="efw-comm-form" id="efwCommForm">
                       <input type="text" name="author_name" class="efw-input" style="width:115px;" maxlength="40" placeholder="Твій нік">
                       <input type="text" name="body" class="efw-input" style="flex:1;" maxlength="300" placeholder="Написати коментар..." required>
                       <button type="submit" class="efw-btn efw-btn-primary">➤</button>
                   </form>
                   <div class="efw-comm-list ${state.comments.length > 3 ? "is-scrollable" : ""}">${commHtml}</div>
               </div>`
            : `<div class="efw-video-box"><div class="efw-placeholder"><div style="font-size:34px;">🎬⚽</div><strong style="color:#f8fafc;">Відео тижня очікує публікації</strong><span style="font-size:12.5px;color:#94a3b8;">Таймер запуститься на 7 днів після завантаження ролика.</span>${state.isAdmin ? `<button type="button" class="efw-btn efw-btn-primary" id="efwPhUpload">+ Додати відео тижня</button>` : ""}</div></div>`;

        root.innerHTML = `<div class="efw-split-grid">
            <div class="efw-col"><div class="efw-col-head"><h3 class="efw-col-title">🔥 Відео тижня</h3><div style="display:flex;gap:6px;align-items:center;"><span class="efw-badge-timer">⏳ ${v ? fmtLeft(v.expires_at) : "7 дн. 00 год"}</span>${state.isAdmin && v ? `<button type="button" class="efw-btn" id="efwSnapNowBtn" title="Оновити підсумковий скрін">📸</button>` : ""}${state.isAdmin ? `<button type="button" class="efw-btn efw-btn-primary" id="efwTopUploadBtn">+ Відео</button>` : ""}</div></div>${leftHtml}${state.isAdmin ? `<div class="efw-queue-box" style="margin-top:10px;padding:10px;border:1px solid rgba(0,229,255,0.22);border-radius:10px;background:rgba(15,23,42,0.55);"><div style="font-size:12px;font-weight:700;color:#67e8f9;margin-bottom:6px;">⏳ У черзі (${(state.queue || []).length})${(state.queue || []).length ? " — наступним увімкнеться верхнє" : ""}</div>${(state.queue || []).length ? state.queue.map((q, i) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:${i ? "1px solid rgba(255,255,255,0.06)" : "none"};">${q.screenshot_url ? `<img src="${q.screenshot_url}" alt="" style="width:52px;height:30px;object-fit:cover;border-radius:4px;">` : ""}<div style="flex:1;min-width:0;"><div style="font-size:12px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${i === 0 ? "⭐ " : ""}${String(q.title || "Відео").replace(/</g, "<")}</div><div style="font-size:11px;color:#94a3b8;">${String(q.author || "").replace(/</g, "<")}</div></div>${q.is_next ? `<span style="font-size:11px;font-weight:700;color:#fbbf24;padding:3px 6px;border-radius:6px;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.35);">⭐ Наступне</span>` : `<button type="button" class="efw-btn efw-q-next" data-qid="${q.id}" title="Обрати на наступний тиждень (замінить після закінчення таймера)" style="padding:4px 8px;font-size:11px;background:rgba(34,211,238,0.16);border-color:rgba(34,211,238,0.45);color:#67e8f9;">⭐ На наступний</button>`}<button type="button" class="efw-btn efw-q-del" data-qid="${q.id}" title="Видалити з черги" style="padding:4px 8px;font-size:11px;background:rgba(244,63,94,0.18);border-color:rgba(244,63,94,0.4);color:#fda4af;">🗑️</button></div>`).join("") : `<div style="font-size:11.5px;color:#94a3b8;">Черга порожня. Завантаж відео наперед — воно автоматично з’явиться тут із авто-скріном і замінить поточне після закінчення 7 днів.</div>`}</div>` : ""}</div>
            <div class="efw-col"><div class="efw-col-head"><h3 class="efw-col-title">🏆 Зал слави</h3><select class="efw-select" id="efwSortSel"><option value="date" ${state.sortBy === "date" ? "selected" : ""}>Нові</option><option value="likes" ${state.sortBy === "likes" ? "selected" : ""}>За лайками</option><option value="views" ${state.sortBy === "views" ? "selected" : ""}>За переглядами</option><option value="comments" ${state.sortBy === "comments" ? "selected" : ""}>За коментарями</option></select></div><div class="efw-tabs">${tabsHtml}</div><div class="efw-table-scroll"><table class="efw-table"><thead><tr><th>Дати</th><th>Категорія</th><th>Момент</th><th>❤️</th><th>👁</th><th>💬</th><th>Скрін</th></tr></thead><tbody>${tbodyHtml}</tbody></table></div></div>
        </div>`;

        const commListEl = root.querySelector(".efw-comm-list");
        if (commListEl) {
            commListEl.scrollTop = 0;
        }
        root.querySelectorAll(".efw-tab").forEach((b) => b.addEventListener("click", () => { state.filterCategory = b.dataset.cat; render(); }));
        root.querySelectorAll(".efw-shot-btn[data-shot-url]").forEach((b) => b.addEventListener("click", () => openShotLightbox(b.dataset.shotUrl, b.dataset.shotTitle)));
        document.getElementById("efwSortSel")?.addEventListener("change", (e) => { state.sortBy = e.target.value; render(); });
        document.getElementById("efwTopUploadBtn")?.addEventListener("click", openUploadModal);
        document.getElementById("efwPhUpload")?.addEventListener("click", openUploadModal);
        document.getElementById("efwSnapNowBtn")?.addEventListener("click", async (e) => {
            if (!v) return;
            e.target.disabled = true;
            const url = await captureAndSaveSnapshot(v);
            e.target.disabled = false;
            if (url) openShotLightbox(url, v.title);
        });
        document.getElementById("efwLikeBtn")?.addEventListener("click", () => v && handleLike(v.id));
        document.getElementById("efwCommForm")?.addEventListener("submit", (e) => {
            e.preventDefault();
            if (!v) return;
            const fd = new FormData(e.target);
            submitComment(v.id, String(fd.get("author_name") || "").trim(), String(fd.get("body") || "").trim());
        });
        const player = document.getElementById("efwPlayer");
        player?.addEventListener("play", () => v && registerView(v.id), { once: true });
        document.getElementById("efwFsBtn")?.addEventListener("click", () => player?.requestFullscreen && player.requestFullscreen());
    }

    injectStyles();
    checkAdmin().finally(loadData);
})();


document.addEventListener("click", async (e) => {
    const btn = e.target && e.target.closest ? e.target.closest(".efw-q-del") : null;
    if (!btn) return;
    const qid = btn.getAttribute("data-qid");
    if (!qid || !confirm("Видалити це відео з черги назавжди?")) return;
    const tok = localStorage.getItem("token") || "";
    const r = await fetch(`/api/efootball/weekly-video/queue/${qid}`, {
        method: "DELETE",
        headers: tok ? { Authorization: "Bearer " + tok } : {}
    });
    if (r.ok) window.location.reload();
});


document.addEventListener("click", async (e) => {
    const btn = e.target && e.target.closest ? e.target.closest(".efw-q-next") : null;
    if (!btn) return;
    const qid = btn.getAttribute("data-qid");
    if (!qid) return;
    btn.disabled = true;
    const tok = localStorage.getItem("token") || "";
    try {
        const r = await fetch(`/api/efootball/weekly-video/queue/${qid}/select-next`, {
            method: "POST",
            headers: tok ? { Authorization: "Bearer " + tok } : {}
        });
        if (r.ok) {
            window.location.reload();
        } else {
            const err = await r.json().catch(() => ({}));
            alert(err.error || "Не вдалося обрати відео на наступний тиждень");
            btn.disabled = false;
        }
    } catch (err) {
        alert("Помилка мережі");
        btn.disabled = false;
    }
});
