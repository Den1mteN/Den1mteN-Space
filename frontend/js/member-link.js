(function () {
    function esc(s) {
        return String(s == null ? "" : s)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function getToken() {
        if (typeof window.getToken === "function") {
            try { return window.getToken() || ""; } catch (_) {}
        }
        try {
            return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
        } catch (_) {
            return "";
        }
    }

    function decodeJwtUsername(token) {
        if (!token || token.split(".").length < 2) return "";
        try {
            var payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
            return (payload.username || payload.user || payload.name || "").trim();
        } catch (_) {
            return "";
        }
    }

    function extractUsernameFromHref(href) {
        if (!href) return "";
        try {
            var u = new URL(href, window.location.origin);
            if (u.pathname.endsWith("/member.html")) {
                return (u.searchParams.get("u") || "").trim();
            }
        } catch (_) {}
        return "";
    }

    var ROLE_CACHE_KEY = "den1mten_member_roles_v1";
    var roleCache = {};
    try {
        roleCache = JSON.parse(localStorage.getItem(ROLE_CACHE_KEY) || "{}") || {};
    } catch (_) {
        roleCache = {};
    }

    function saveRoleCache() {
        try {
            localStorage.setItem(ROLE_CACHE_KEY, JSON.stringify(roleCache));
        } catch (_) {}
    }

    function detectRoleByUsername(username, explicitRole) {
        var r = String(explicitRole || "").trim().toLowerCase();
        if (r === "admin" || r === "administrator" || r === "superadmin") return "admin";
        if (r === "mod" || r === "moderator" || r.endsWith("_moderator")) return "mod";

        var u = String(username || "").trim().toLowerCase();
        if (!u) return "user";
        if (u === "admin" || u === "super_admin" || u === "superadmin" || u.indexOf("admin_") === 0 || u.indexOf("admin-") === 0 || u.indexOf("super_admin") === 0) return "admin";
        if (u === "mod" || u === "moder" || u.indexOf("moder_") === 0 || u.indexOf("moder-") === 0 || u.indexOf("mod_") === 0 || u.indexOf("mod-") === 0) return "mod";

        var cached = roleCache[u];
        if (cached === "admin" || cached === "mod") return cached;
        return "user";
    }

    function roleClassName(role) {
        if (role === "admin") return " member-role-admin";
        if (role === "mod") return " member-role-mod";
        return "";
    }

    function applyRoleToDom(username, role) {
        var u = String(username || "").trim();
        var key = u.toLowerCase();
        if (!key) return;
        if (role === "admin" || role === "mod") {
            roleCache[key] = role;
            saveRoleCache();
        }
        var cls = roleClassName(role);
        document.querySelectorAll(".member-link").forEach(function (el) {
            var mName = (el.getAttribute("data-member") || el.textContent || "").trim().toLowerCase();
            if (mName === key) {
                el.classList.remove("member-role-admin", "member-role-mod");
                if (cls) el.classList.add(cls.trim());
                el.setAttribute("data-member-role", role);
            }
        });
    }

    
    (function loadPublicRoles() {
        try {
            fetch("/api/public/roles")
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (d) {
                    if (!d || !d.roles || typeof d.roles !== "object") return;
                    Object.keys(d.roles).forEach(function (u) {
                        var role = d.roles[u];
                        if (role === "admin" || role === "mod") {
                            applyRoleToDom(u, role);
                        }
                    });
                })
                .catch(function () {});
        } catch (_) {}
    })();

    window.memberUrl = function (username) {
        return "/member.html?u=" + encodeURIComponent(username);
    };

    window.memberLinkHtml = function (username, explicitRole) {
        var clean = String(username == null ? "" : username).trim();
        if (!clean) return "";
        var role = detectRoleByUsername(clean, explicitRole);
        return '<a class="member-link' + roleClassName(role) + '" data-member="' + esc(clean) +
            '" data-member-role="' + esc(role) + '" href="' +
            esc(window.memberUrl(clean)) + '">' +
            esc(clean) + "</a>";
    };

    var style = document.createElement("style");
    style.textContent =
        ".member-link{color:#22e5ff;text-decoration:none;cursor:pointer;touch-action:manipulation}" +
        ".member-link:hover{text-decoration:underline}" +
        ".member-role-admin{color:#fbbf24 !important;font-weight:800 !important;text-shadow:0 0 12px rgba(251,191,36,0.5)}" +
        ".member-role-admin::after{content:\" 👑\";font-size:0.9em}" +
        ".member-role-mod{color:#a78bfa !important;font-weight:700 !important;text-shadow:0 0 12px rgba(167,139,250,0.45)}" +
        ".member-role-mod::after{content:\" 🛡️\";font-size:0.9em}" +
        ".mm-backdrop{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(4,8,15,0.78);backdrop-filter:blur(6px);overflow-y:auto}" +
        ".mm-backdrop.open{display:flex}" +
        ".mm-card{position:relative;width:100%;max-width:360px;max-height:90dvh;overflow-y:auto;background:#0e1624;border:1px solid rgba(34,229,255,0.28);border-radius:18px;padding:20px;color:#e2e8f0;box-shadow:0 20px 50px rgba(0,0,0,0.65);font-family:inherit}" +
        ".mm-close{position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:999px;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.06);color:#cbd5e1;font-size:18px;line-height:1;cursor:pointer}" +
        ".mm-close:hover{background:rgba(255,255,255,0.14);color:#fff}" +
        ".mm-head{display:flex;align-items:center;gap:14px;margin-bottom:12px}" +
        ".mm-ava{width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid rgba(34,229,255,0.45);background:rgba(255,255,255,0.06);flex-shrink:0}" +
        ".mm-ava-fallback{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:#22e5ff;background:rgba(34,229,255,0.12);border:2px solid rgba(34,229,255,0.35);flex-shrink:0}" +
        ".mm-name{margin:0;font-size:18px;font-weight:700;color:#fff;word-break:break-word}" +
        ".mm-sub{margin:4px 0 0;font-size:12px;color:#94a3b8}" +
        ".mm-meta{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}" +
        ".mm-chip{font-size:11px;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);color:#cbd5e1}" +
        ".mm-actions{display:flex;align-items:center;gap:10px;margin-top:14px}" +
        ".mm-like-btn{padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.07);color:#e2e8f0;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px}" +
        ".mm-like-btn.liked{border-color:rgba(244,63,94,0.6);background:rgba(244,63,94,0.18);color:#fda4af}" +
        ".mm-like-btn:disabled{opacity:0.6;cursor:default}" +
        ".mm-full-link{margin-left:auto;font-size:12px;color:#22e5ff;text-decoration:none;font-weight:600}" +
        ".mm-full-link:hover{text-decoration:underline}" +
        ".mm-msg{font-size:13px;color:#cbd5e1;line-height:1.45;margin:8px 0}" +
        ".mm-fab{position:fixed;right:16px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:99950;display:inline-flex;align-items:center;gap:8px;padding:11px 16px;border-radius:999px;border:1.5px solid #22e5ff;background:linear-gradient(135deg,#0c223a 0%,#13385c 100%);color:#ffffff;font-size:13.5px;font-weight:800;letter-spacing:0.01em;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,0.6),0 0 18px rgba(34,229,255,0.34);backdrop-filter:blur(10px);touch-action:manipulation;transition:transform 0.16s ease,box-shadow 0.16s ease}" +
        ".mm-fab:hover,.mm-fab:active{transform:translateY(-2px) scale(1.03);box-shadow:0 12px 30px rgba(0,0,0,0.65),0 0 24px rgba(34,229,255,0.55)}" +
        ".mm-fab-badge{display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#f43f5e;color:#fff;font-size:11px;font-weight:800;box-shadow:0 2px 8px rgba(244,63,94,0.5)}" +
        "@media(max-width:640px){.mm-fab{right:14px;bottom:calc(20px + env(safe-area-inset-bottom,0px));padding:12px 17px;font-size:14px}}";
    document.head.appendChild(style);

    var backdrop = document.createElement("div");
    backdrop.className = "mm-backdrop";
    backdrop.id = "memberQuickModal";
    backdrop.innerHTML =
        '<div class="mm-card" role="dialog" aria-modal="true">' +
            '<button type="button" class="mm-close" id="mmCloseBtn" aria-label="Закрити">×</button>' +
            '<div id="mmBody"></div>' +
        "</div>";
    document.body.appendChild(backdrop);

    var mmBody = document.getElementById("mmBody");
    var mmClose = document.getElementById("mmCloseBtn");

    function closeModal() {
        backdrop.classList.remove("open");
    }

    mmClose.addEventListener("click", closeModal);
    backdrop.addEventListener("click", function (e) {
        if (e.target === backdrop) closeModal();
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && backdrop.classList.contains("open")) closeModal();
    });

    function formatDate(iso) {
        if (!iso) return "";
        var d = new Date(iso);
        if (isNaN(d.getTime())) return "";
        return d.toLocaleDateString("uk-UA", { year: "numeric", month: "short", day: "numeric" });
    }

    async function openMemberModal(username) {
        var clean = String(username || "").trim();
        if (!clean) return;
        var fullHref = window.memberUrl(clean);
        window.location.href = fullHref;
        return;
        backdrop.classList.add("open");
        mmBody.innerHTML =
            '<div class="mm-head">' +
                '<div class="mm-ava-fallback">' + esc(clean.slice(0, 1).toUpperCase() || "?") + "</div>" +
                "<div>" +
                    '<h3 class="mm-name">' + esc(clean) + "</h3>" +
                    '<p class="mm-sub">Завантаження профілю...</p>' +
                "</div>" +
            "</div>";

        try {
            var token = getToken();
            var headers = token ? { Authorization: "Bearer " + token } : {};
            var res = await fetch("/api/members/" + encodeURIComponent(clean), { headers: headers });
            var data = await res.json();

            if (!res.ok || !data || !data.success || !data.member) {
                mmBody.innerHTML =
                    '<h3 class="mm-name">' + esc(clean) + "</h3>" +
                    '<p class="mm-msg">' + esc((data && data.message) || "Профіль не знайдено.") + "</p>" +
                    '<div class="mm-actions"><a class="mm-full-link" href="' + esc(fullHref) + '">Відкрити сторінку →</a></div>';
                return;
            }

            var m = data.member;
            var badges = Array.isArray(data.badges) ? data.badges : [];
            var sinceText = formatDate(m.created_at);
            var avaHtml = m.avatar_url
                ? '<img class="mm-ava" src="' + esc(m.avatar_url) + '" alt="' + esc(m.username) + '">'
                : '<div class="mm-ava-fallback">' + esc((m.username || "?").slice(0, 1).toUpperCase()) + "</div>";

            var chipsHtml = '<span class="mm-chip">🎁 Подарунків: ' + Number(data.gifts_count || 0) + "</span>";
            for (var i = 0; i < badges.length; i++) {
                chipsHtml += '<span class="mm-chip">' + esc(badges[i].icon || "🏅") + " " + esc(badges[i].title) + "</span>";
            }

            var liked = Boolean(m.avatar_liked_by_me !== undefined ? m.avatar_liked_by_me : data.avatar_liked_by_me);
            var rawInit = (m.avatar_likes_count !== undefined ? m.avatar_likes_count : data.avatar_likes_count); var count = Number(rawInit || 0);

            mmBody.innerHTML =
                '<div class="mm-head">' +
                    avaHtml +
                    "<div>" +
                        '<h3 class="mm-name">' + esc(m.username) + "</h3>" +
                        '<p class="mm-sub">' + (sinceText ? "У спільноті з " + esc(sinceText) : "Учасник спільноти") + "</p>" +
                    "</div>" +
                "</div>" +
                '<div class="mm-meta">' + chipsHtml + "</div>" +
                '<div class="mm-actions">' +
                    '<button type="button" class="mm-like-btn' + (liked ? " liked" : "") + '" id="mmLikeBtn">' +
                        (liked ? "❤️" : "🤍") + ' <span id="mmLikeCount">' + count + "</span>" +
                    "</button>" +
                    '<a class="mm-full-link" href="' + esc(fullHref) + '">Повний профіль →</a>' +
                "</div>";


        var fullLinkEl = mmBody.querySelector(".mm-full-link");
        if (fullLinkEl) {
            fullLinkEl.addEventListener("click", function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                window.location.assign(fullHref);
            });
        }
    
                        // mmFullLinkBound
            var fullLinkEl = mmBody.querySelector(".mm-full-link");
            if (fullLinkEl) {
                fullLinkEl.addEventListener("click", function (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    window.location.assign(fullHref);
                });
            }
            var likeBtn = document.getElementById("mmLikeBtn");
            // fullLinkHandlerBound
            var busy = false;
            if (likeBtn) {
                likeBtn.addEventListener("click", async function () {
                    if (busy) return;
                    if (!token) {
                        window.location.href = fullHref;
                        return;
                    }
                    busy = true;
                    likeBtn.disabled = true;
                    try {
                        var lRes = await fetch("/api/members/" + encodeURIComponent(m.username) + "/avatar-like", {
                            method: "POST",
                            headers: { Authorization: "Bearer " + token }
                        });
                        var lData = lRes.ok ? await lRes.json() : null;
                        if (lData && lData.success) {
                            liked = Boolean(lData.liked);
                            var rawCnt = (lData.count !== undefined ? lData.count : lData.likes_count); count = Number(rawCnt || 0);
                            likeBtn.classList.toggle("liked", liked);
                            m.avatar_liked_by_me = liked; m.avatar_likes_count = count; likeBtn.innerHTML = (liked ? "❤️" : "🤍") + ' <span id="mmLikeCount">' + count + "</span>";
                        }
                    } finally {
                        busy = false;
                        likeBtn.disabled = false;
                    }
                });
            }
        } catch (_) {
            mmBody.innerHTML =
                '<h3 class="mm-name">' + esc(clean) + "</h3>" +
                '<p class="mm-msg">Помилка мережі при завантаженні профілю.</p>' +
                '<div class="mm-actions"><a class="mm-full-link" href="' + esc(fullHref) + '">Відкрити сторінку →</a></div>';
        }
    }

    window.openMemberProfileModal = openMemberModal;


    var rolesFetchedOnce = false;
    function syncRolesFromApi() {
        if (rolesFetchedOnce) return;
        var token = getToken();
        if (!token) return;
        rolesFetchedOnce = true;
        fetch("/api/members/roles", {
            headers: { Authorization: "Bearer " + token }
        })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (data) {
                if (!data || !data.success || !data.roles) return;
                Object.keys(data.roles).forEach(function (uname) {
                    var rawRole = String(data.roles[uname] || "").toLowerCase();
                    var normRole = (rawRole === "admin" || rawRole === "administrator" || rawRole === "superadmin")
                        ? "admin"
                        : ((rawRole === "mod" || rawRole === "moderator") ? "mod" : "user");
                    applyRoleToDom(uname, normRole);
                });
            })
            .catch(function () {});
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", syncRolesFromApi);
    } else {
        syncRolesFromApi();
    }

    function enhancePlainUsernames() {
        var targets = document.querySelectorAll(
            ".comment-author strong, .comment-meta strong, .genius-comment-author, .post-author, .note-author, .forum-author, .player-name, .efootball-player, #memberUsername, #dmPeerTitle, .dm-thread-name, .dm-msg-sender, [data-member], [data-username]"
        );
        targets.forEach(function (el) {
            if (el.closest("a") || el.querySelector("a.member-link, .member-role-admin, .member-role-mod")) return;
            var u = (el.getAttribute("data-member") || el.getAttribute("data-username") || el.textContent || "").trim();
            if (!u || u === "Користувач") return;
            var r = detectRoleByUsername(u, el.getAttribute("data-member-role") || el.getAttribute("data-role"));
            el.classList.add("member-link");
            el.classList.remove("member-role-admin", "member-role-mod");
            if (r === "admin" || r === "mod") {
                el.classList.add(roleClassName(r).trim());
            }
            el.setAttribute("data-member-role", r);
            if (!el.getAttribute("data-member")) {
                el.setAttribute("data-member", u);
            }
        });
    }

    function ensureUniversalProfileFab() {
        var oldFab = document.getElementById("mmUniversalFab");
        if (oldFab) oldFab.remove();
    }

    function handleActivation(e) {
        if (e.button !== undefined && e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (e.target.closest("#homeFullProfileLink, [data-direct-profile]")) return;
        var target = e.target.closest('a.member-link, a[href*="/member.html?u="], .member-link[data-member], [data-username]');
        if (!target) return;
        var username = (
            target.getAttribute("data-member") ||
            target.getAttribute("data-username") ||
            extractUsernameFromHref(target.getAttribute("href")) ||
            target.textContent ||
            ""
        ).trim();
        if (!username || username === "Користувач") return;
        if (e.cancelable) e.preventDefault();
        openMemberModal(username);
    }

    document.addEventListener("click", handleActivation, true);

    var observer = new MutationObserver(function () {
        enhancePlainUsernames();
        ensureUniversalProfileFab();
    });

    function init() {
        enhancePlainUsernames();
        ensureUniversalProfileFab();
        if (document.body) {
            observer.observe(document.body, { childList: true, subtree: true });
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
