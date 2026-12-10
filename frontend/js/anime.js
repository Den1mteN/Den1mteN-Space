(function () {
    const grid = document.getElementById("animeGrid");
    const searchInput = document.getElementById("animeSearch");
    const sortSelect = document.getElementById("animeSort");
    const toggleAddBtn = document.getElementById("animeToggleAddBtn");
    const addForm = document.getElementById("animeAddForm");
    const formStatus = document.getElementById("animeFormStatus");
    const getToken = () => localStorage.getItem("token") || "";
    const esc = s => String(s || "").replace(/&/g, "&").replace(/</g, "<").replace(/>/g, ">").replace(/"/g, """);
    async function loadAnime() {
        const q = searchInput ? searchInput.value.trim() : "";
        const sort = sortSelect ? sortSelect.value : "rating";
        const headers = getToken() ? { Authorization: "Bearer " + getToken() } : {};
        const res = await fetch(`/api/anime?q=${encodeURIComponent(q)}&sort=${encodeURIComponent(sort)}`, { headers });
        const data = await res.json();
        if (!data.success) { grid.innerHTML = `<div class="anime-loading">Помилка завантаження</div>`; return; }
        if (toggleAddBtn) { toggleAddBtn.hidden = !data.can_manage; if (!data.can_manage && addForm) addForm.hidden = true; }
        if (!data.items.length) { grid.innerHTML = `<div class="anime-loading">Поки що в базі немає тайтлів ✨</div>`; return; }
        grid.innerHTML = data.items.map(item => {
            const genres = (item.genres || "").split(",").map(g => g.trim()).filter(Boolean).map(g => `<span class="anime-tag">${esc(g)}</span>`).join("");
            const meta = [item.release_year ? `<span class="anime-tag">📅 ${esc(item.release_year)}</span>` : "", item.episodes ? `<span class="anime-tag">🎬 ${esc(item.episodes)}</span>` : "", genres].filter(Boolean).join("");
            const pills = Array.from({ length: 10 }, (_, i) => `<button type="button" class="anime-rate-pill${Number(item.my_score) === i + 1 ? " active" : ""}" data-id="${item.id}" data-score="${i + 1}">${i + 1}</button>`).join("");
            return `<article class="anime-card"><div class="anime-poster-wrap">${item.poster_url ? `<img src="${esc(item.poster_url)}" alt="${esc(item.title)}" loading="lazy">` : `<div class="anime-poster-placeholder">⛩️</div>`}<div class="anime-score-badge">★ ${Number(item.avg_score || 0).toFixed(1)} (${item.ratings_count || 0})</div>${data.can_manage ? `<button type="button" class="anime-del-btn" data-del="${item.id}">🗑</button>` : ""}</div><div class="anime-body"><h3 class="anime-title">${esc(item.title)}</h3>${item.original_title ? `<div class="anime-orig">${esc(item.original_title)}</div>` : ""}${meta ? `<div class="anime-meta">${meta}</div>` : ""}<p class="anime-desc">${esc(item.description || "Опис ще не додано.")}</p><div class="anime-rate-box"><div class="anime-rate-label">${data.is_authenticated ? (item.my_score ? `Ваша оцінка: ${item.my_score}/10` : "Оцініть (1–10):") : "Увійдіть, щоб оцінити"}</div><div class="anime-rate-pills">${pills}</div></div></div></article>`;
        }).join("");
    }
    if (toggleAddBtn && addForm) toggleAddBtn.onclick = () => { addForm.hidden = !addForm.hidden; };
    if (addForm) addForm.onsubmit = async e => {
        e.preventDefault();
        if (!getToken()) return;
        formStatus.textContent = "Збереження...";
        const res = await fetch("/api/anime", { method: "POST", headers: { Authorization: "Bearer " + getToken() }, body: new FormData(addForm) });
        const data = await res.json();
        if (data.success) { addForm.reset(); addForm.hidden = true; formStatus.textContent = ""; loadAnime(); }
        else formStatus.textContent = data.message || "Помилка";
    };
    if (grid) grid.onclick = async e => {
        const rb = e.target.closest(".anime-rate-pill");
        if (rb) {
            if (!getToken()) return alert("Увійдіть в акаунт!");
            const res = await fetch(`/api/anime/${rb.dataset.id}/rate`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + getToken() }, body: JSON.stringify({ score: Number(rb.dataset.score) }) });
            if ((await res.json()).success) loadAnime();
            return;
        }
        const db = e.target.closest(".anime-del-btn");
        if (db && confirm("Видалити це аніме?")) {
            const res = await fetch(`/api/anime/${db.dataset.del}`, { method: "DELETE", headers: { Authorization: "Bearer " + getToken() } });
            if ((await res.json()).success) loadAnime();
        }
    };
    let t = null;
    if (searchInput) searchInput.oninput = () => { clearTimeout(t); t = setTimeout(loadAnime, 250); };
    if (sortSelect) sortSelect.onchange = loadAnime;
    loadAnime();
})();
