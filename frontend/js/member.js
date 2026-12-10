(function () {
    var params = new URLSearchParams(window.location.search);
    var username = (params.get("u") || "").trim();
    var token = localStorage.getItem("token");

    var topbarNick = document.getElementById("topbarNick");
    var closeBtn = document.getElementById("closeProfileBtn");
    var notice = document.getElementById("memberNotice");
    var hero = document.getElementById("memberHero");
    var avatarImg = document.getElementById("memberAvatar");
    var statusPill = document.getElementById("avatarStatusPill");
    var likeBtn = document.getElementById("avatarLikeBtn");
    var setCurrentBtn = document.getElementById("setCurrentAvatarBtn");
    var archiveWrap = document.getElementById("archiveStripWrap");
    var archiveLabel = document.getElementById("archiveLabel");
    var archiveStrip = document.getElementById("archiveStrip");
    var nameEl = document.getElementById("memberName");
    var sinceEl = document.getElementById("memberSince");
    var giveLink = document.getElementById("giveLink");
    var commentsTitle = document.getElementById("commentsTitle");
    var commentsFeed = document.getElementById("avatarCommentsFeed");
    var commentForm = document.getElementById("avatarCommentForm");
    var commentInput = document.getElementById("avatarCommentInput");
    var commentSubmit = document.getElementById("avatarCommentSubmit");
    var badgesSection = document.getElementById("memberBadgesSection");
    var badgesBox = document.getElementById("memberBadges");
    var giftsSection = document.getElementById("memberGiftsSection");
    var giftsTitle = document.getElementById("memberGiftsTitle");
    var giftsBox = document.getElementById("memberGifts");

    var state = { member: null, avatars: [], activeAvatarId: null };

    if (closeBtn) {
        closeBtn.addEventListener("click", function () {
            if (window.history.length > 1 && document.referrer && document.referrer.indexOf(window.location.origin) === 0) {
                window.history.back();
            } else {
                window.location.href = "/";
            }
        });
    }

    function showNotice(text) { notice.textContent = text; notice.hidden = false; }
    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }
    function getActiveAvatar() {
        return state.avatars.find(function (a) { return a.id === state.activeAvatarId; }) || state.avatars[0] || null;
    }

    function renderComments(photo) {
        commentsFeed.textContent = "";
        var list = (photo && photo.comments) ? photo.comments : [];
        commentsTitle.textContent = "Коментарі до фото (" + list.length + ")";
        if (!photo) {
            commentsFeed.appendChild(el("div", "empty", "Учасник ще не додав фото профілю."));
            commentInput.disabled = true; commentSubmit.disabled = true; return;
        }
        commentInput.disabled = false; commentSubmit.disabled = false;
        if (!list.length) {
            commentsFeed.appendChild(el("div", "empty", "Поки що коментарів немає. Будьте першим!"));
            return;
        }
        list.forEach(function (c) {
            var item = el("div", "comment-item");
            var head = el("div", "comment-head");
            var author = el("a", "comment-author", c.author_username);
            author.href = "/member.html?u=" + encodeURIComponent(c.author_username);
            head.appendChild(author);
            head.appendChild(el("span", "comment-date", new Date(c.created_at).toLocaleString("uk-UA")));
            item.appendChild(head);
            item.appendChild(el("div", "comment-body", c.body));
            commentsFeed.appendChild(item);
        });
        commentsFeed.scrollTop = commentsFeed.scrollHeight;
    }

    function renderAvatarStage() {
        var photo = getActiveAvatar();
        if (!photo) {
            avatarImg.src = (state.member && state.member.avatar_url) || "/assets/images/default-avatar.png?v=2";
            statusPill.textContent = "Без фото";
            likeBtn.hidden = true; setCurrentBtn.hidden = true; archiveWrap.hidden = true;
            renderComments(null); return;
        }
        avatarImg.src = photo.image_url;
        statusPill.textContent = photo.is_current ? "Поточний аватар" : "Архів • " + new Date(photo.created_at).toLocaleDateString("uk-UA");

        likeBtn.hidden = false;
        var liked = Boolean(photo.liked_by_me);
        var count = Number(photo.likes_count || 0);
        likeBtn.innerHTML = (liked ? "❤️" : "🤍") + " <span>" + count + "</span>";
        likeBtn.style.borderColor = liked ? "rgba(244,63,94,0.6)" : "rgba(255,255,255,0.2)";
        likeBtn.style.background = liked ? "rgba(244,63,94,0.18)" : "rgba(255,255,255,0.07)";
        likeBtn.style.color = liked ? "#fda4af" : "#e2e8f0";

        if (state.member && state.member.is_self) {
            likeBtn.style.cursor = "default"; avatarImg.style.cursor = "default";
        } else {
            likeBtn.style.cursor = "pointer"; avatarImg.style.cursor = "pointer";
        }

        setCurrentBtn.hidden = !(state.member && state.member.is_self && !photo.is_current);

        if (state.avatars.length > 1) {
            archiveWrap.hidden = false;
            archiveLabel.textContent = "Усі фото профілю (" + state.avatars.length + ")";
            archiveStrip.textContent = "";
            state.avatars.forEach(function (item) {
                var btn = el("button", "archive-thumb" + (item.id === photo.id ? " active" : ""));
                btn.type = "button";
                var img = document.createElement("img");
                img.src = item.image_url; img.alt = "Аватар";
                btn.appendChild(img);
                btn.addEventListener("click", function () { state.activeAvatarId = item.id; renderAvatarStage(); });
                archiveStrip.appendChild(btn);
            });
        } else {
            archiveWrap.hidden = true;
        }
        renderComments(photo);
    }

    async function toggleLike() {
        var photo = getActiveAvatar();
        if (!photo || !state.member || state.member.is_self) return;
        likeBtn.disabled = true;
        try {
            var res = await fetch("/api/members/" + encodeURIComponent(state.member.username) + "/avatars/" + photo.id + "/like", {
                method: "POST", headers: { Authorization: "Bearer " + token }
            });
            var data = res.ok ? await res.json() : null;
            if (data && data.success) { photo.liked_by_me = Boolean(data.liked); photo.likes_count = Number(data.count || 0); renderAvatarStage(); }
        } finally { likeBtn.disabled = false; }
    }

    likeBtn.addEventListener("click", toggleLike);
    avatarImg.addEventListener("click", toggleLike);

    if (setCurrentBtn) {
        setCurrentBtn.addEventListener("click", async function () {
            var photo = getActiveAvatar();
            if (!photo || !state.member || !state.member.is_self || photo.is_current) return;
            setCurrentBtn.disabled = true;
            try {
                var res = await fetch("/api/members/" + encodeURIComponent(state.member.username) + "/avatars/" + photo.id + "/set-current", {
                    method: "POST", headers: { Authorization: "Bearer " + token }
                });
                var data = res.ok ? await res.json() : null;
                if (data && data.success) {
                    state.avatars.forEach(function (a) { a.is_current = (a.id === photo.id); });
                    renderAvatarStage();
                }
            } finally { setCurrentBtn.disabled = false; }
        });
    }

    if (commentForm) {
        commentForm.addEventListener("submit", async function (ev) {
            ev.preventDefault();
            var photo = getActiveAvatar();
            var text = (commentInput.value || "").trim();
            if (!photo || !state.member || !text) return;
            commentSubmit.disabled = true;
            try {
                var res = await fetch("/api/members/" + encodeURIComponent(state.member.username) + "/avatars/" + photo.id + "/comments", {
                    method: "POST",
                    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
                    body: JSON.stringify({ body: text })
                });
                var data = res.ok ? await res.json() : null;
                if (data && data.success && data.comment) {
                    (photo.comments ||= []).push(data.comment);
                    commentInput.value = "";
                    renderAvatarStage();
                }
            } finally { commentSubmit.disabled = false; }
        });
    }

    function renderGifts(gifts, count, isSelf) {
        var list = Array.isArray(gifts) ? gifts : [];
        giftsTitle.textContent = "Вітрина подарунків • " + count;
        giftsBox.textContent = "";
        giftsBox.style.maxHeight = "";
        if (!list.length) { giftsBox.appendChild(el("div", "empty", "Публічних подарунків поки немає.")); return; }
        list.forEach(function (item) {
            var row = el("div", "received-item");
            row.appendChild(el("div", "received-icon", item.icon));
            var main = el("div", "received-main");
            var title = el("div", "received-title");
            title.appendChild(document.createTextNode(item.name + " • від "));
            var link = el("a", "member-link", item.from_username);
            link.href = "/member.html?u=" + encodeURIComponent(item.from_username);
            title.appendChild(link);
            main.appendChild(title);
            if (item.message) main.appendChild(el("div", "received-message", item.message));
            var meta = new Date(item.created_at).toLocaleString("uk-UA");
            if (isSelf && !item.is_public) meta += " • приватно";
            main.appendChild(el("div", "received-meta", meta));
            row.appendChild(main);
            giftsBox.appendChild(row);
        });
        if (list.length > 5) {
            requestAnimationFrame(function () {
                var items = giftsBox.children;
                if (items.length > 5) {
                    var top0 = items[0].offsetTop;
                    var bottom5 = items[4].offsetTop + items[4].offsetHeight;
                    var h = bottom5 - top0;
                    if (h > 40) giftsBox.style.maxHeight = h + "px";
                }
            });
        }
    }

    async function load() {
        var searchForm = document.getElementById("memberSearchForm");
        var searchInput = document.getElementById("memberSearchInput");
        if (searchInput && username) searchInput.value = username;
        if (searchForm) {
            searchForm.addEventListener("submit", function (ev) {
                ev.preventDefault();
                var q = (searchInput && searchInput.value || "").trim();
                if (q) window.location.href = "/member.html?u=" + encodeURIComponent(q);
            });
        }
        if (!token) { showNotice("Увійдіть на головній сторінці, щоб переглядати профілі учасників."); return; }
        if (!username) {
            try {
                var meRes = await fetch("/api/me", { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
                var meData = meRes.ok ? await meRes.json() : null;
                if (meData && meData.success && meData.user && meData.user.username) {
                    username = meData.user.username;
                    if (searchInput) searchInput.value = username;
                } else { showNotice("Введіть нікнейм учасника у пошук вгорі."); return; }
            } catch (_) { showNotice("Введіть нікнейм учасника у пошук вгорі."); return; }
        }
        try {
            var res = await fetch("/api/members/" + encodeURIComponent(username), { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
            if (res.status === 401) { showNotice("Сесія завершилась. Увійдіть знову на головній сторінці."); return; }
            if (res.status === 404) { showNotice("Учасника не знайдено."); return; }
            var data = await res.json();
            if (!data.success) { showNotice("Не вдалося завантажити профіль."); return; }

            state.member = data.member;
            state.avatars = data.avatars || [];
            var currentPhoto = state.avatars.find(function (a) { return a.is_current; }) || state.avatars[0];
            state.activeAvatarId = currentPhoto ? currentPhoto.id : null;

            document.title = data.member.username + " • Den1mteN Space";
            topbarNick.textContent = "@" + data.member.username;
            nameEl.textContent = data.member.username;
            sinceEl.textContent = "З нами з " + new Date(data.member.created_at).toLocaleDateString("uk-UA");

            var emailText = document.getElementById("memberEmailText");
            var editEmailBtn = document.getElementById("editEmailBtn");
            var emailForm = document.getElementById("memberEmailForm");
            var emailInput = document.getElementById("memberEmailInput");
            var emailStatus = document.getElementById("memberEmailStatus");

            function paintEmail() {
                if (!emailText) return;
                if (data.member.is_self) {
                    emailText.textContent = data.member.email || "Пошту не прив’язано";
                    emailText.style.color = data.member.email ? "#f8fafc" : "#94a3b8";
                    if (editEmailBtn) {
                        editEmailBtn.textContent = data.member.email ? "Змінити" : "Прив’язати";
                        editEmailBtn.hidden = false;
                    }
                    if (emailInput) emailInput.value = data.member.email || "";
                } else {
                    emailText.textContent = data.member.has_email ? "Пошту прив’язано" : "Без пошти";
                    emailText.style.color = data.member.has_email ? "#4ade80" : "#94a3b8";
                    if (editEmailBtn) editEmailBtn.hidden = true;
                }
            }
            paintEmail();

            if (editEmailBtn && emailForm) {
                editEmailBtn.onclick = function () {
                    var open = emailForm.style.display === "flex";
                    emailForm.style.display = open ? "none" : "flex";
                    emailForm.hidden = open;
                    if (!open && emailInput) emailInput.focus();
                };
            }

            if (emailForm) {
                emailForm.onsubmit = async function (ev) {
                    ev.preventDefault();
                    var val = (emailInput && emailInput.value || "").trim();
                    try {
                        var eRes = await fetch("/api/members/me/email", {
                            method: "POST",
                            headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
                            body: JSON.stringify({ email: val })
                        });
                        var eData = await eRes.json();
                        if (eData && eData.success) {
                            data.member.email = eData.email;
                            data.member.has_email = Boolean(eData.email);
                            paintEmail();
                            emailForm.style.display = "none";
                            emailForm.hidden = true;
                            if (emailStatus) {
                                emailStatus.textContent = eData.email ? "Пошту збережено ✓" : "Пошту відв’язано";
                                emailStatus.style.color = "#4ade80";
                                emailStatus.hidden = false;
                            }
                        } else if (emailStatus) {
                            emailStatus.textContent = (eData && eData.message) || "Помилка збереження";
                            emailStatus.style.color = "#fda4af";
                            emailStatus.hidden = false;
                        }
                    } catch (_) {
                        if (emailStatus) {
                            emailStatus.textContent = "Помилка мережі";
                            emailStatus.style.color = "#fda4af";
                            emailStatus.hidden = false;
                        }
                    }
                };
            }


            if (!data.member.is_self) {
                giveLink.href = "/gifts.html?to=" + encodeURIComponent(data.member.username);
                giveLink.hidden = false;
                if (writeDmBtn) {
                    writeDmBtn.hidden = false;
                    writeDmBtn.onclick = function () { openDmModal(data.member.username); };
                }
            }
            refreshUnreadBadge();

            renderAvatarStage();
            hero.hidden = false;
            window.renderBadges(badgesBox, data.badges, "Поки що відзнак немає.");
            badgesSection.hidden = false;
            renderGifts(data.gifts, data.gifts_count, data.member.is_self);
            giftsSection.hidden = false;
        } catch (e) {
            console.error("Member page error:", e);
            showNotice("Помилка мережі, спробуйте ще раз.");
        }
    }

    // === Direct Messages (Особисті повідомлення) ===
    var openInboxBtn = document.getElementById("openInboxBtn");
    var unreadBadge = document.getElementById("inboxUnreadBadge");
    var writeDmBtn = document.getElementById("writeDmBtn");
    var dmBackdrop = document.getElementById("dmModalBackdrop");
    var closeDmBtn = document.getElementById("closeDmModalBtn");
    var dmDialogsList = document.getElementById("dmDialogsList");
    var dmChatTitle = document.getElementById("dmChatTitle");
    var dmFeed = document.getElementById("dmMessagesFeed");
    var dmForm = document.getElementById("dmSendForm");
    var dmInput = document.getElementById("dmMessageInput");
    if (dmInput && dmInput.tagName === "INPUT") {
        var ta = document.createElement("textarea");
        ta.id = dmInput.id;
        ta.rows = 1;
        ta.maxLength = dmInput.maxLength || 1000;
        ta.placeholder = dmInput.placeholder || "Написати повідомлення...";
        ta.autocomplete = "off";
        ta.disabled = dmInput.disabled;
        ta.value = dmInput.value || "";
        ta.style.cssText = "flex:1;min-width:0;padding:10px 14px;border-radius:12px;border:1px solid rgba(148,163,184,0.22);background:rgba(255,255,255,0.06);color:#fff;font-family:inherit;font-size:16px;line-height:1.35;outline:none;resize:none;overflow-y:auto;min-height:42px;max-height:120px;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;";
        dmInput.parentNode.replaceChild(ta, dmInput);
        dmInput = ta;
    }
    var dmSubmit = document.getElementById("dmSendSubmit");

    var dmState = { activePeer: null, pollTimer: null };

    function resizeDmInput() {
        if (!dmInput) return;
        dmInput.style.height = "auto";
        dmInput.style.height = Math.min(dmInput.scrollHeight, 120) + "px";
    }
    if (dmInput) {
        ["input", "keyup", "change", "compositionupdate", "focus"].forEach(function (evtName) {
            dmInput.addEventListener(evtName, resizeDmInput);
        });
        dmInput.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
                ev.preventDefault();
                if (dmForm && !dmSubmit.disabled) {
                    if (typeof dmForm.requestSubmit === "function") {
                        dmForm.requestSubmit();
                    } else {
                        dmForm.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
                    }
                }
            }
        });
    }

    var _dmBackBtn = document.getElementById("dmBackToDialogsBtn");
    if (_dmBackBtn) {
        _dmBackBtn.addEventListener("click", function () {
            var c = document.getElementById("dmModalCard");
            if (c) c.classList.remove("dm-mobile-chat-open");
        });
    }
    var _dmCloseMobBtn = document.getElementById("dmCloseDialogsMobileBtn");
    if (_dmCloseMobBtn && closeDmBtn) {
        _dmCloseMobBtn.addEventListener("click", function () { closeDmBtn.click(); });
    }


    async function refreshUnreadBadge() {
        if (!token || !unreadBadge) return;
        try {
            var r = await fetch("/api/messages/unread-count", { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
            var d = r.ok ? await r.json() : null;
            if (d && d.success) {
                var cnt = Number(d.unread || 0);
                unreadBadge.textContent = String(cnt);
                unreadBadge.hidden = cnt < 1;
            }
        } catch (_) {}
    }

    async function loadDialogsList() {
        if (!dmDialogsList) return;
        try {
            var r = await fetch("/api/messages/dialogs", { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
            var d = r.ok ? await r.json() : null;
            dmDialogsList.textContent = "";
            var list = (d && d.success && d.dialogs) ? d.dialogs : [];
            if (!list.length) {
                dmDialogsList.appendChild(el("div", "empty", "Поки що діалогів немає."));
                return;
            }
            list.forEach(function (item) {
                var btn = document.createElement("button");
                btn.type = "button";
                var active = dmState.activePeer === item.peer_username;
                btn.style.cssText = "text-align:left;padding:9px 10px;border-radius:12px;border:1px solid " +
                    (active ? "rgba(34,229,255,0.5)" : "rgba(255,255,255,0.08)") +
                    ";background:" + (active ? "rgba(34,229,255,0.14)" : "rgba(255,255,255,0.03)") +
                    ";color:#f8fafc;cursor:pointer;display:flex;flex-direction:column;gap:3px;";

                var topRow = document.createElement("div");
                topRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:700;font-size:13px;";
                var nameSpan = document.createElement("span");
                nameSpan.textContent = "@" + item.peer_username;
                topRow.appendChild(nameSpan);

                if (item.unread_count > 0) {
                    var b = document.createElement("span");
                    b.textContent = String(item.unread_count);
                    b.style.cssText = "padding:1px 6px;border-radius:999px;background:#f43f5e;color:#fff;font-size:10px;font-weight:800;";
                    topRow.appendChild(b);
                }

                var preview = document.createElement("div");
                preview.textContent = (item.last_is_mine ? "Ви: " : "") + item.last_body;
                preview.style.cssText = "font-size:11.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";

                btn.appendChild(topRow);
                btn.appendChild(preview);
                btn.onclick = function () { openChatWith(item.peer_username); };
                dmDialogsList.appendChild(btn);
            });
        } catch (_) {}
    }

    async function openChatWith(peerUsername, silent) {
        if (!peerUsername) return;
        dmState.activePeer = peerUsername;
        var _dmCard = document.getElementById("dmModalCard");
        if (_dmCard) _dmCard.classList.add("dm-mobile-chat-open");
        dmChatTitle.textContent = "Чат із @" + peerUsername;
        dmInput.disabled = false;
        dmSubmit.disabled = false;

        try {
            var r = await fetch("/api/messages/with/" + encodeURIComponent(peerUsername), {
                headers: { Authorization: "Bearer " + token },
                cache: "no-store"
            });
            var d = r.ok ? await r.json() : null;
            if (!d || !d.success) return;

            var wasNearBottom = (dmFeed.scrollHeight - dmFeed.scrollTop - dmFeed.clientHeight) < 60;
            dmFeed.textContent = "";
            if (!d.messages.length) {
                dmFeed.appendChild(el("div", "empty", "Почніть діалог із @" + peerUsername));
            } else {
                d.messages.forEach(function (m) {
                    var wrap = document.createElement("div");
                    wrap.style.cssText = "max-width:78%;padding:9px 13px;border-radius:14px;font-size:13.5px;line-height:1.4;word-break:break-word;align-self:" +
                        (m.is_mine ? "flex-end;background:rgba(34,229,255,0.2);border:1px solid rgba(34,229,255,0.4);color:#fff;" : "flex-start;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.1);color:#f1f5f9;");
                    var txt = document.createElement("div");
                    txt.textContent = m.body;
                    var meta = document.createElement("div");
                    meta.textContent = new Date(m.created_at).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }) + (m.is_mine ? (m.is_read ? " • прочитано" : " • надіслано") : "");
                    meta.style.cssText = "font-size:10.5px;color:#94a3b8;margin-top:4px;text-align:right;";
                    wrap.appendChild(txt);
                    wrap.appendChild(meta);
                    dmFeed.appendChild(wrap);
                });
            }
            if (!silent || wasNearBottom) {
                dmFeed.scrollTop = dmFeed.scrollHeight;
            }
            refreshUnreadBadge();
            loadDialogsList();
        } catch (_) {}
    }

    function openDmModal(initialPeer) {
        if (!dmBackdrop) return;
        dmBackdrop.hidden = false;
        dmBackdrop.style.display = "flex";
        loadDialogsList();
        if (initialPeer) {
            openChatWith(initialPeer);
        }
        if (dmState.pollTimer) clearInterval(dmState.pollTimer);
        dmState.pollTimer = setInterval(function () {
            if (dmState.activePeer) openChatWith(dmState.activePeer, true);
            else loadDialogsList();
        }, 4000);
    }

    function closeDmModal() {
        if (!dmBackdrop) return;
        dmBackdrop.style.display = "none";
        dmBackdrop.hidden = true;
        if (dmState.pollTimer) {
            clearInterval(dmState.pollTimer);
            dmState.pollTimer = null;
        }
    }


    var dmUserSearchInput = document.getElementById("dmUserSearchInput");
    var dmUserSearchResults = document.getElementById("dmUserSearchResults");
    var dmSearchTimer = null;

    async function searchDmUsers(query) {
        if (!dmUserSearchResults) return;
        try {
            var r = await fetch("/api/messages/users?q=" + encodeURIComponent(query || ""), {
                headers: { Authorization: "Bearer " + token },
                cache: "no-store"
            });
            var d = r.ok ? await r.json() : null;
            dmUserSearchResults.textContent = "";
            var users = (d && d.success && d.users) ? d.users : [];
            dmUserSearchResults.hidden = false;
            dmUserSearchResults.style.display = "flex";

            if (!users.length) {
                dmUserSearchResults.appendChild(el("div", "empty", "Нікого не знайдено"));
                return;
            }

            var hint = document.createElement("div");
            hint.textContent = query ? "Результати пошуку:" : "Усі учасники:";
            hint.style.cssText = "font-size:11px;color:#94a3b8;padding:2px 4px;";
            dmUserSearchResults.appendChild(hint);

            users.forEach(function (u) {
                var btn = document.createElement("button");
                btn.type = "button";
                btn.textContent = "@" + u.username;
                btn.style.cssText = "text-align:left;padding:6px 9px;border-radius:8px;border:1px solid rgba(34,229,255,0.22);background:rgba(255,255,255,0.04);color:#f8fafc;font-size:12.5px;font-weight:700;cursor:pointer;";
                btn.onclick = function () {
                    dmUserSearchInput.value = "";
                    dmUserSearchResults.style.display = "none";
                    dmUserSearchResults.hidden = true;
                    openChatWith(u.username);
                };
                dmUserSearchResults.appendChild(btn);
            });
        } catch (_) {}
    }

    if (dmUserSearchInput) {
        dmUserSearchInput.addEventListener("focus", function () {
            searchDmUsers(dmUserSearchInput.value.trim());
        });
        dmUserSearchInput.addEventListener("input", function () {
            clearTimeout(dmSearchTimer);
            dmSearchTimer = setTimeout(function () {
                searchDmUsers(dmUserSearchInput.value.trim());
            }, 180);
        });
    }

    if (openInboxBtn) openInboxBtn.onclick = function () { openDmModal(null); };
    if (closeDmBtn) closeDmBtn.onclick = closeDmModal;
    if (dmBackdrop) {
        dmBackdrop.addEventListener("click", function (ev) {
            if (ev.target === dmBackdrop) closeDmModal();
        });
    }

    if (dmForm) {
        dmForm.onsubmit = async function (ev) {
            ev.preventDefault();
            var text = (dmInput.value || "").trim();
            if (!dmState.activePeer || !text) return;
            dmSubmit.disabled = true;
            try {
                var r = await fetch("/api/messages/with/" + encodeURIComponent(dmState.activePeer), {
                    method: "POST",
                    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
                    body: JSON.stringify({ body: text })
                });
                var d = r.ok ? await r.json() : null;
                if (d && d.success) {
                    dmInput.value = "";
                    resizeDmInput();
                    await openChatWith(dmState.activePeer);
                }
            } finally {
                dmSubmit.disabled = false;
                dmInput.focus();
            }
        };
    }

    load();
})();
