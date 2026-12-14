(function () {
    const ROLE_LABELS = {
        admin: "👑 Суперадмін (увесь сайт)",
        moderator: "🛡️ Глобальний модератор (усі вкладки)",
        blog_moderator: "📝 Модератор: Blog",
        efootball_moderator: "⚽ Модератор: eFootball",
        music_moderator: "🎵 Модератор: Music",
        anime_moderator: "🎌 Модератор: Anime",
        healthy_moderator: "💪 Модератор: Healthy",
        notes_moderator: "📒 Модератор: Notes",
        market_moderator: "🛒 Модератор: Market",
        gifts_moderator: "🎁 Модератор: Gifts",
        user: "👤 Звичайний користувач"
    };

    const TAB_NAME_BY_PATH = {
        "blog.html": "Blog",
        "efootball.html": "eFootball",
        "music.html": "Music",
        "anime.html": "Anime",
        "healthy.html": "Healthy",
        "notes.html": "Notes",
        "market.html": "Market",
        "gifts.html": "Gifts"
    };

    function getCurrentTabKey() {
        const file = (window.location.pathname.split("/").pop() || "").toLowerCase();
        return file.replace(".html", "");
    }

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&")
            .replace(/</g, "<")
            .replace(/>/g, ">")
            .replace(/"/g, "&quot;");
    }

    function injectStyles() {
        if (document.getElementById("rbacAdminStyles")) return;
        const style = document.createElement("style");
        style.id = "rbacAdminStyles";
        style.textContent = `
            .rbac-fab {
                position: fixed;
                left: 16px;
                bottom: 16px;
                z-index: 9400;
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 9px 14px;
                border-radius: 999px;
                border: 1px solid rgba(56, 189, 248, 0.55);
                background: rgba(10, 16, 30, 0.92);
                color: #f8fafc;
                font-size: 12.5px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
                backdrop-filter: blur(8px);
                transition: transform 0.18s ease, border-color 0.18s ease;
            }
            .rbac-fab:hover {
                transform: translateY(-2px);
                border-color: #38bdf8;
            }
            .rbac-mod-pill {
                position: fixed;
                left: 16px;
                bottom: 16px;
                z-index: 9300;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 7px 12px;
                border-radius: 999px;
                border: 1px solid rgba(52, 211, 153, 0.5);
                background: rgba(6, 24, 22, 0.9);
                color: #6ee7b7;
                font-size: 12px;
                font-weight: 700;
                backdrop-filter: blur(8px);
                box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
            }
            .rbac-modal {
                position: fixed;
                inset: 0;
                z-index: 9998;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
                background: rgba(3, 7, 18, 0.85);
                backdrop-filter: blur(8px);
            }
            .rbac-modal.is-open {
                display: flex;
            }
            .rbac-dialog {
                width: 100%;
                max-width: 560px;
                max-height: 88dvh;
                overflow-y: auto;
                border-radius: 20px;
                padding: 20px;
                background: linear-gradient(160deg, #0f172a, #070b14);
                border: 1px solid rgba(56, 189, 248, 0.45);
                color: #f8fafc;
                box-shadow: 0 24px 70px rgba(0, 0, 0, 0.78);
                display: flex;
                flex-direction: column;
                gap: 14px;
            }
            .rbac-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }
            .rbac-head h3 {
                margin: 0;
                font-size: 18px;
                color: #38bdf8;
            }
            .rbac-close {
                width: 32px;
                height: 32px;
                border-radius: 50%;
                border: 1px solid rgba(255, 255, 255, 0.2);
                background: rgba(30, 41, 59, 0.85);
                color: #fff;
                font-size: 18px;
                cursor: pointer;
            }
            .rbac-form {
                display: grid;
                grid-template-columns: 1fr 1fr auto;
                gap: 8px;
            }
            @media (max-width: 600px) {
                .rbac-form {
                    grid-template-columns: 1fr;
                }
            }
            .rbac-input, .rbac-select {
                padding: 9px 11px;
                border-radius: 10px;
                border: 1px solid rgba(255, 255, 255, 0.16);
                background: #1e293b;
                color: #f8fafc;
                font-size: 13px;
            }
            .rbac-save-btn {
                padding: 9px 15px;
                border-radius: 10px;
                border: 1px solid rgba(56, 189, 248, 0.55);
                background: linear-gradient(135deg, #0284c7, #2563eb);
                color: #fff;
                font-size: 13px;
                font-weight: 800;
                cursor: pointer;
            }
            .rbac-staff-list {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .rbac-staff-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 9px 12px;
                border-radius: 12px;
                background: rgba(30, 41, 59, 0.65);
                border: 1px solid rgba(255, 255, 255, 0.08);
                font-size: 13px;
            }
            .rbac-revoke-btn {
                padding: 5px 10px;
                border-radius: 8px;
                border: 1px solid rgba(244, 63, 94, 0.45);
                background: rgba(244, 63, 94, 0.18);
                color: #fda4af;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
            }
        `;
        document.head.appendChild(style);
    }

    async function initRbacUi() {
        const token = localStorage.getItem("token");
        if (!token) return;

        let me = null;
        try {
            const res = await fetch("/api/me", {
                headers: { Authorization: "Bearer " + token }
            });
            const data = await res.json();
            if (res.ok && data.success) me = data.user;
        } catch (e) {}

        if (!me || !me.role || me.role === "user") return;
        injectStyles();

        // Для модераторів вкладок показуємо бейдж на їхній активній вкладці
        if (me.role !== "admin") {
            const tabKey = getCurrentTabKey();
            const file = (window.location.pathname.split("/").pop() || "").toLowerCase();
            if (typeof window.hasTabAccess === "function" && window.hasTabAccess(me, tabKey) && TAB_NAME_BY_PATH[file]) {
                const pill = document.createElement("div");
                pill.className = "rbac-mod-pill";
                pill.innerHTML = "🛡️ Модератор вкладки: <strong>" + escapeHtml(TAB_NAME_BY_PATH[file]) + "</strong>";
                document.body.appendChild(pill);
            }
            return;
        }

        // Для admin створюємо кнопку відкриття веб-меню модераторів
        const fab = document.createElement("button");
        fab.type = "button";
        fab.className = "rbac-fab";
        fab.innerHTML = "🛡️ Модератори вкладок";
        document.body.appendChild(fab);

        const modal = document.createElement("div");
        modal.className = "rbac-modal";
        modal.innerHTML = `
            <div class="rbac-dialog" role="dialog" aria-modal="true" aria-label="Керування модераторами вкладок">
                <div class="rbac-head">
                    <h3>🛡️ Веб-меню модераторів вкладок</h3>
                    <button type="button" class="rbac-close" id="rbacCloseBtn">×</button>
                </div>
                <p style="margin:0;font-size:12.5px;color:#94a3b8;">
                    Обери користувача та признач йому повні права модератора для конкретної вкладки або всього сайту.
                </p>
                <form class="rbac-form" id="rbacAssignForm">
                    <input type="text" id="rbacUsernameInput" list="rbacUsersDatalist" class="rbac-input" placeholder="Нік користувача..." required autocomplete="off">
                    <datalist id="rbacUsersDatalist"></datalist>
                    <select id="rbacRoleSelect" class="rbac-select">
                        <option value="blog_moderator">📝 Модератор: Blog</option>
                        <option value="efootball_moderator">⚽ Модератор: eFootball</option>
                        <option value="music_moderator">🎵 Модератор: Music</option>
                        <option value="anime_moderator">🎌 Модератор: Anime</option>
                        <option value="healthy_moderator">💪 Модератор: Healthy</option>
                        <option value="notes_moderator">📒 Модератор: Notes</option>
                        <option value="market_moderator">🛒 Модератор: Market</option>
                        <option value="gifts_moderator">🎁 Модератор: Gifts</option>
                        <option value="moderator">🛡️ Глобальний модератор (усі вкладки)</option>
                        <option value="admin">👑 Суперадмін</option>
                    </select>
                    <button type="submit" class="rbac-save-btn">Призначити</button>
                </form>
                <div id="rbacStatusMsg" style="font-size:12.5px;color:#38bdf8;min-height:16px;"></div>
                <div style="font-size:12px;font-weight:700;color:#cbd5e1;">Активні адміністратори та модератори:</div>
                <div id="rbacStaffList" class="rbac-staff-list">Завантаження...</div>
            </div>
        `;
        document.body.appendChild(modal);

        const closeBtn = modal.querySelector("#rbacCloseBtn");
        const form = modal.querySelector("#rbacAssignForm");
        const usernameInput = modal.querySelector("#rbacUsernameInput");
        const datalist = modal.querySelector("#rbacUsersDatalist");
        const roleSelect = modal.querySelector("#rbacRoleSelect");
        const statusMsg = modal.querySelector("#rbacStatusMsg");
        const staffList = modal.querySelector("#rbacStaffList");

        async function refreshRolesData() {
            staffList.textContent = "Оновлення...";
            try {
                const res = await fetch("/api/admin/roles", {
                    headers: { Authorization: "Bearer " + token }
                });
                const data = await res.json();
                if (!res.ok || !data.success) {
                    staffList.textContent = data.message || "Помилка завантаження";
                    return;
                }
                datalist.innerHTML = (data.users || [])
                    .map(u => `<option value="${escapeHtml(u.username)}">`)
                    .join("");

                const staff = data.staff || [];
                if (!staff.length) {
                    staffList.innerHTML = "<div style='color:#94a3b8;font-size:12.5px;'>Поки немає призначених модераторів.</div>";
                    return;
                }
                staffList.innerHTML = staff.map(person => {
                    const isSelf = String(person.username).toLowerCase() === String(me.username).toLowerCase();
                    return `
                        <div class="rbac-staff-row">
                            <div>
                                <strong>${escapeHtml(person.username)}</strong>
                                <div style="font-size:11.5px;color:#94a3b8;">${escapeHtml(ROLE_LABELS[person.role] || person.role)}</div>
                            </div>
                            ${isSelf ? `<span style="font-size:11.5px;color:#38bdf8;">Це ти</span>` : `
                                <button type="button" class="rbac-revoke-btn" data-user="${escapeHtml(person.username)}">Зняти роль</button>
                            `}
                        </div>
                    `;
                }).join("");

                staffList.querySelectorAll(".rbac-revoke-btn").forEach(btn => {
                    btn.addEventListener("click", async () => {
                        const targetUser = btn.getAttribute("data-user");
                        await assignRole(targetUser, "user");
                    });
                });
            } catch (e) {
                staffList.textContent = "Помилка мережі";
            }
        }

        async function assignRole(username, role) {
            statusMsg.style.color = "#38bdf8";
            statusMsg.textContent = "Збереження...";
            try {
                const res = await fetch("/api/admin/users/role", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " + token
                    },
                    body: JSON.stringify({ username, role })
                });
                const data = await res.json();
                if (!res.ok || !data.success) {
                    statusMsg.style.color = "#fb7185";
                    statusMsg.textContent = data.message || "Не вдалося оновити роль";
                    return;
                }
                statusMsg.style.color = "#34d399";
                statusMsg.textContent = role === "user"
                    ? `Права модератора знято з ${data.user.username}`
                    : `${data.user.username} призначено: ${ROLE_LABELS[data.user.role] || data.user.role}`;
                usernameInput.value = "";
                await refreshRolesData();
            } catch (e) {
                statusMsg.style.color = "#fb7185";
                statusMsg.textContent = "Помилка запиту до сервера";
            }
        }

        fab.addEventListener("click", () => {
            modal.classList.add("is-open");
            refreshRolesData();
        });
        closeBtn.addEventListener("click", () => modal.classList.remove("is-open"));
        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.classList.remove("is-open");
        });
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const u = usernameInput.value.trim();
            if (!u) return;
            assignRole(u, roleSelect.value);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initRbacUi);
    } else {
        initRbacUi();
    }
})();
