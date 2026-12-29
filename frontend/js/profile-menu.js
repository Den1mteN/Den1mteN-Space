// =====================================
// DEN1MTEN SPACE PROFILE MENU
// =====================================

function renderProfileMenu(username) {

    console.log("renderProfileMenu() викликано", username);

    const container = document.getElementById("profileMenuContainer");

    if (!container) return;

    container.innerHTML = `

        <div id="profilePanel" class="profile-panel hidden">

            <div class="profile-header">

                <div class="profile-avatar">
        <img id="profileAvatar" src="/assets/images/default-avatar.png?v=2">
                </div>

<div class="profile-user">
    <h3>${username}</h3>
    <div class="status">🟢 Online</div>

    <button id="changeAvatarButton" class="menu-item">
        📷 Змінити аватар
    </button>

    <input
        type="file"
        id="avatarInput"
        accept=".jpg,.jpeg,.png,.webp"
        style="display: none;"
    >
</div>

            </div>

<style id="pmCompactStyles">
  #profilePanel {
    max-height: calc(100vh - 76px) !important;
    overflow-y: auto !important;
    padding: 12px 14px !important;
    box-sizing: border-box !important;
  }
  #profilePanel::-webkit-scrollbar,
  #pmEtbInvites::-webkit-scrollbar { width: 4px; }
  #profilePanel::-webkit-scrollbar-track,
  #pmEtbInvites::-webkit-scrollbar-track { background: transparent; }
  #profilePanel::-webkit-scrollbar-thumb,
  #pmEtbInvites::-webkit-scrollbar-thumb {
    background: rgba(103, 232, 249, 0.35);
    border-radius: 99px;
  }
  #profilePanel .profile-achievements { padding: 8px 10px !important; margin: 0 !important; }
  #profilePanel .profile-divider { margin: 8px 0 !important; }
  #profilePanel .profile-nav {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 6px !important;
  }
  #profilePanel .profile-nav .menu-item {
    padding: 7px 10px !important;
    font-size: 12.5px !important;
    min-height: 0 !important;
    margin: 0 !important;
  }
  #profilePanel .logout-btn {
    padding: 8px 12px !important;
    font-size: 13px !important;
    margin-top: 2px !important;
  }
</style>
            <section id="profileAchievements"
                     class="profile-achievements"
                     aria-label="Мої відзнаки">
                <div class="profile-achievements__heading">
                    <span aria-hidden="true">🏅</span>
                    <strong>Мої відзнаки</strong>
                </div>

                <div id="profileAchievementsList"
                     class="profile-achievements__list"
                     aria-live="polite">
                    <p class="profile-achievements__empty">
                        Завантажуємо відзнаки...
                    </p>
                </div>
            </section>

            <div class="profile-divider"></div>

            <section id="profileEtigersSection"
                     class="profile-achievements"
                     aria-label="eFootball профіль">
                <div class="profile-achievements__heading" style="display:flex;justify-content:space-between;align-items:center;">
                    <span><span aria-hidden="true">⚽</span> <strong>eFootball профіль</strong></span>
                    <span id="pmEtbStatus" style="font-size:11px;color:#94a3b8;">...</span>
                </div>
                <form id="pmEtbForm" style="display:flex;flex-direction:column;gap:5px;margin-top:5px;">
                    <div style="display:flex;gap:6px;align-items:center;">
                        <input id="pmEtbNick" type="text" maxlength="64" placeholder="Мій ігровий нік eFootball"
                               style="flex:1;min-width:0;box-sizing:border-box;background:rgba(2,6,23,0.75);border:1px solid rgba(103,232,249,0.3);border-radius:7px;color:#f8fafc;padding:5px 8px;font-size:12px;">
                        <button id="pmEtbSave" type="submit"
                                style="flex-shrink:0;background:rgba(34,211,238,0.18);color:#67e8f9;border:1px solid rgba(34,211,238,0.45);border-radius:7px;padding:5px 9px;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;">
                            Зберегти
                        </button>
                    </div>
                    <label style="display:flex;align-items:center;gap:6px;font-size:11px;color:#e2e8f0;cursor:pointer;">
                        <input id="pmEtbAccepts" type="checkbox">
                        <span>Показувати в пошуку та приймати виклики</span>
                    </label>
                </form>
                <div id="pmEtbInvites" style="margin-top:8px;font-size:11.5px;color:#cbd5e1;max-height:78px;overflow-y:auto;padding-right:4px;"></div>
            </section>

            <div class="profile-divider"></div>

            <div class="profile-nav">

                <button class="menu-item">Dashboard</button>
                <button class="menu-item">Music</button>
                <button class="menu-item">Blog</button>

                <button id="settingsButton" class="menu-item">
                    Settings
                </button>

            </div>

            <div class="profile-divider"></div>

            <button id="logoutBtn" class="logout-btn">
                Logout
            </button>

        </div>

    `;
    setupDashboardMenu();

    // eFootball профіль & історія запрошень у меню логіну
    (async () => {
        const token = localStorage.getItem("token");
        const nickIn = document.getElementById("pmEtbNick");
        const accIn = document.getElementById("pmEtbAccepts");
        const statusEl = document.getElementById("pmEtbStatus");
        const formEl = document.getElementById("pmEtbForm");
        const invitesEl = document.getElementById("pmEtbInvites");
        if (!token || !formEl) return;

        let myId = 0;
        try {
            const pl = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
            myId = Number(pl.id || pl.userId || 0);
        } catch {}

        const headers = { "Content-Type": "application/json", Authorization: "Bearer " + token };
        const esc = (s) => String(s || "").replace(/&/g, "&").replace(/</g, "<").replace(/>/g, ">");

        async function loadEtbMenu() {
            try {
                const [meRes, bRes] = await Promise.all([
                    fetch("/api/etigers/me", { headers }),
                    fetch("/api/etigers/battles")
                ]);
                const meData = await meRes.json().catch(() => ({}));
                const bData = await bRes.json().catch(() => ({}));

                if (meData.profile) {
                    nickIn.value = meData.profile.efootball_nick || "";
                    accIn.checked = Boolean(meData.profile.accepts_battles);
                    statusEl.textContent = accIn.checked ? "🟢 У пошуку" : "⚪ Приховано";
                }

                const list = Array.isArray(bData.battles) ? bData.battles : [];
                const mine = list.filter((b) => [b.team_a_p1, b.team_a_p2, b.team_b_p1, b.team_b_p2].includes(myId)).slice(0, 5);
                if (!mine.length) {
                    invitesEl.innerHTML = '<div style="opacity:0.65;">Поки немає викликів.</div>';
                } else {
                    const labels = { pending: "⏳", accepted: "⚔️", reported: "📝", confirmed: "✅", declined: "✖", cancelled: "✖" };
                    invitesEl.innerHTML =
                        '<div style="font-weight:700;color:#67e8f9;margin-bottom:4px;">⚔️ Історія запрошень:</div>' +
                        mine.map((b) => {
                            const sideA = esc(b.team_a_p1_name) + (b.team_a_p2_name ? " + " + esc(b.team_a_p2_name) : "");
                            const sideB = esc(b.team_b_p1_name) + (b.team_b_p2_name ? " + " + esc(b.team_b_p2_name) : "");
                            const score = (b.score_a !== null && b.score_b !== null) ? `${b.score_a}:${b.score_b}` : "vs";
                            return `<div style="padding:2px 0;border-bottom:1px solid rgba(148,163,184,0.12);">${labels[b.status] || "•"} ${sideA} <strong>${score}</strong> ${sideB}</div>`;
                        }).join("");
                }
            } catch {
                if (statusEl) statusEl.textContent = "Помилка";
            }
        }

        formEl.addEventListener("click", (e) => e.stopPropagation());
        formEl.addEventListener("submit", async (e) => {
            e.preventDefault();
            e.stopPropagation();
            statusEl.textContent = "Зберігаю...";
            const r = await fetch("/api/etigers/me", {
                method: "POST",
                headers,
                body: JSON.stringify({
                    efootball_nick: nickIn.value.trim(),
                    accepts_battles: accIn.checked
                })
            });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) {
                statusEl.textContent = "⚠️ Помилка";
                alert(d.error || "Не вдалося зберегти");
                return;
            }
            statusEl.textContent = accIn.checked ? "🟢 У пошуку" : "⚪ Приховано";
            loadEtbMenu();
        });

        loadEtbMenu();
    })();

    const profileButton = document.getElementById("profileButton");
    const profilePanel = document.getElementById("profilePanel");
    const settingsButton = document.getElementById("settingsButton");
    const changeAvatarButton = document.getElementById("changeAvatarButton");
    const avatarInput = document.getElementById("avatarInput");
    const logoutButton = document.getElementById("logoutBtn");

    if (!profileButton || !profilePanel) return;

// =====================================
// CHANGE AVATAR — FILE PICKER
// =====================================

if (changeAvatarButton && avatarInput) {

    changeAvatarButton.onclick = (e) => {

        e.stopPropagation();

        avatarInput.click();

    };

}

avatarInput.addEventListener("change", async () => {

    console.log("🔥 CHANGE AVATAR СПРАЦЮВАВ");

    const file = avatarInput.files[0];

    console.log("📁 FILE:", file);


    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {

        alert("Дозволені тільки JPG, PNG та WEBP.");

        avatarInput.value = "";

        return;
    }

    if (file.size > 5 * 1024 * 1024) {

        alert("Максимальний розмір аватарки — 5 MB.");

        avatarInput.value = "";

        return;
    }

    const formData = new FormData();

    formData.append("avatar", file);

    try {

        const response = await fetch("/api/account/avatar", {

            method: "POST",

            headers: {
                Authorization: "Bearer " + localStorage.getItem("token")
            },

            body: formData

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || "Не вдалося змінити аватар"
            );

        }

        const avatar = document.getElementById("profileAvatar");

        if (avatar && data.avatar_url) {

            avatar.src = data.avatar_url + "?v=" + Date.now();

        }

        console.log("Аватар оновлено:", data.avatar_url);

    } catch (error) {

        console.error("Avatar upload error:", error);

        alert(error.message);

    }

    avatarInput.value = "";

});

// =====================================
// LOAD USER AVATAR
// =====================================

fetch("/api/me", {
    headers: {
        Authorization: "Bearer " + localStorage.getItem("token")
    }
})
.then(response => response.json())
.then(data => {

    const avatar = document.getElementById("profileAvatar");

    if (!avatar) return;

    if (data.user && data.user.avatar_url) {
        avatar.src = data.user.avatar_url;
    }

})
.catch(error => {
    console.error("Не вдалося завантажити аватар:", error);
});

// =====================================
// LOAD USER AVATAR
// =====================================

fetch("/api/me", {
    headers: {
        Authorization: "Bearer " + localStorage.getItem("token")
    }
})
.then(response => response.json())
.then(data => {

    const avatar = document.getElementById("profileAvatar");

    if (!avatar) return;

    if (data.user && data.user.avatar_url) {
        avatar.src = data.user.avatar_url;
    }

})
.catch(error => {
    console.error("Не вдалося завантажити аватар:", error);
});

    // =====================================
    // PROFILE ACHIEVEMENTS CATALOG
    // Add future achievement definitions to achievementCatalog.
    // =====================================
    function initializeProfileAchievements() {
        const list = document.getElementById("profileAchievementsList");
        if (!list) return;

        let token = null;

        try {
            token = localStorage.getItem("token");
        } catch (error) {
            // Profile achievements require an authenticated account.
        }

        if (!token) {
            list.innerHTML =
                '<p class="profile-achievements__empty">' +
                'Увійдіть у Space, щоб переглянути відзнаки.' +
                '</p>';
            return;
        }

        const badgesPromise = fetch("/api/my-badges", {
            headers: {
                Authorization: "Bearer " + token
            },
            cache: "no-store"
        })
        .then(response => (response.ok ? response.json() : null))
        .catch(() => null);

        fetch("/api/launch-status", {
            headers: {
                Authorization: "Bearer " + token
            },
            cache: "no-store"
        })
        .then(response => {
            if (!response.ok) {
                throw new Error("Не вдалося отримати статус відзнак");
            }
            return response.json();
        })
        .then(async data => {
            if (!data || data.success !== true) {
                throw new Error("Некоректна відповідь API відзнак");
            }

            let topActive = null;
            let stickerCreator = null;
            const badgesData = await badgesPromise;
            if (badgesData && badgesData.success === true && Array.isArray(badgesData.badges)) {
                topActive = badgesData.badges.find(badge =>
                    badge.badge_key === "top-active" &&
                    badge.period_key === "launch-2026"
                ) || null;
                stickerCreator = badgesData.badges.find(badge =>
                    badge.badge_key === "sticker-creator"
                ) || null;
            }

            const achievementCatalog = [
                {
                    id: "pioneer",
                    title: "Pioneer",
                    description: "Перші учасники Den1mteN Space",
                    icon: "🚀",
                    earned: data.isPioneer === true
                },
                {
                    id: "top-active",
                    title: "Top Active in Launch Week",
                    description: topActive
                        ? "Топ-5 найактивніших Launch Week · " + topActive.place + " місце, " + topActive.points + " балів"
                        : "",
                    icon: "🏆",
                    earned: topActive !== null
                },
                {
                    id: "sticker-creator",
                    title: "Sticker Muse · Авторка наліпок",
                    description: "Авторка ідеї та дизайну фірмового стікерпаку Den1mteN Space",
                    icon: "🎨",
                    earned: stickerCreator !== null
                }
            ];

            const earnedAchievements =
                achievementCatalog.filter(achievement => achievement.earned);

            if (earnedAchievements.length === 0) {
                list.innerHTML =
                    '<p class="profile-achievements__empty">' +
                    'Поки що відзнак немає. Нові нагороди з’являтимуться тут.' +
                    '</p>';
                return;
            }

            list.innerHTML = earnedAchievements.map(achievement => `
                <article
                    class="profile-achievement"
                    data-achievement-id="${achievement.id}"
                >
                    <span class="profile-achievement__icon" aria-hidden="true">
                        ${achievement.icon}
                    </span>
                    <span class="profile-achievement__copy">
                        <strong>${achievement.title}</strong>
                        <small>${achievement.description}</small>
                    </span>
                </article>
            `).join("");
        })
        .catch(error => {
            console.error("Profile achievements error:", error);
            list.innerHTML =
                '<p class="profile-achievements__empty">' +
                'Не вдалося завантажити відзнаки.' +
                '</p>';
        });
    }

    initializeProfileAchievements();

    // =====================================
    // OPEN / CLOSE PROFILE MENU
    // =====================================

    profileButton.onclick = (e) => {

        e.stopPropagation();

        profilePanel.classList.toggle("hidden");

    };


    // =====================================
    // DON'T CLOSE WHEN CLICKING INSIDE
    // =====================================

    profilePanel.onclick = (e) => {

        e.stopPropagation();

    };


    // =====================================
    // SETTINGS
    // =====================================

    if (settingsButton) {

        settingsButton.onclick = (e) => {

            e.stopPropagation();

            console.log("Settings натиснуто");

            openSettings();

        };

    }


    // =====================================
    // LOGOUT
    // =====================================

    if (logoutButton) {

        logoutButton.onclick = (e) => {

            e.stopPropagation();

            logout();

        };

    }


    // =====================================
    // CLOSE WHEN CLICKING OUTSIDE
    // =====================================

    if (!window.__den1mtenProfileMenuHandler) {

        window.__den1mtenProfileMenuHandler = true;

        document.addEventListener("click", () => {

            const panel = document.getElementById("profilePanel");

            if (panel) {

                panel.classList.add("hidden");

            }

        });

    }


    // =====================================
    // CLOSE WITH ESCAPE
    // =====================================

    if (!window.__den1mtenProfileEscapeHandler) {

        window.__den1mtenProfileEscapeHandler = true;

        document.addEventListener("keydown", (e) => {

            if (e.key !== "Escape") return;

            const panel = document.getElementById("profilePanel");

            if (panel) {

                panel.classList.add("hidden");

            }

        });

    }

}

// =====================================
// DASHBOARD MENU
// =====================================

function setupDashboardMenu() {
    const menuItems = document.querySelectorAll(
        ".profile-nav .menu-item"
    );

    menuItems.forEach(button => {
        const text = button.textContent.trim();

        // Remove duplicate navigation items
        if (
            text === "Music" ||
            text === "Blog" ||
            text === "Notes"
        ) {
            button.remove();
            return;
        }

        // Dashboard
        if (text === "Dashboard") {
            button.onclick = function () {
                window.location.href = "/dashboard.html";
            };
        }
    });
}
