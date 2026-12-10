(function () {

    var token = localStorage.getItem("token");

    var state = {
        gifts: [],
        selectedKey: null,
        wallet: null,
        userId: null
    };

    var notice = document.getElementById("giftsNotice");
    var walletStock = document.getElementById("walletStock");
    var walletPoints = document.getElementById("walletPoints");
    var giftGrid = document.getElementById("giftGrid");
    var selectedGift = document.getElementById("selectedGift");
    var toInput = document.getElementById("toUsername");
    var messageInput = document.getElementById("giftMessage");
    var msgCount = document.getElementById("msgCount");
    var publicInput = document.getElementById("giftPublic");
    var sendBtn = document.getElementById("sendGiftBtn");
    var sendStatus = document.getElementById("sendStatus");
    var receivedList = document.getElementById("receivedList");

    function makeEl(tag, className, text) {
        var node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (text !== undefined && text !== null) {
            node.textContent = text;
        }
        return node;
    }

    function showNotice(text) {
        notice.textContent = text;
        notice.hidden = false;
    }

    function setStatus(text, ok) {
        sendStatus.textContent = text;
        sendStatus.className = "send-status " + (ok ? "ok" : "err");
    }

    function disableForm() {
        sendBtn.disabled = true;
        toInput.disabled = true;
        messageInput.disabled = true;
    }

    function handleAuthError() {
        showNotice("Сесія завершилась. Увійдіть знову на головній сторінці.");
        disableForm();
    }

    async function api(path, method, body) {

        var headers = {};

        if (token) {
            headers.Authorization = "Bearer " + token;
        }

        if (body) {
            headers["Content-Type"] = "application/json";
        }

        var res = await fetch(path, {
            method: method || "GET",
            headers: headers,
            body: body ? JSON.stringify(body) : undefined
        });

        var data = {};

        try {
            data = await res.json();
        } catch (e) {
            data = {};
        }

        return { status: res.status, data: data };

    }

    function isFreeNow(gift) {
        if (gift.price_points !== 0) {
            return false;
        }
        return !state.wallet || state.wallet.gift_stock > 0;
    }

    function effectivePrice(gift) {
        if (gift.price_points === 0) {
            return isFreeNow(gift) ? 0 : 10;
        }
        return gift.price_points;
    }

    function isAvailable(gift) {
        if (!state.wallet) {
            return false;
        }
        var cost = effectivePrice(gift);
        return cost === 0 ? true : state.wallet.d_points >= cost;
    }

    function priceText(gift) {
        var cost = effectivePrice(gift);
        return cost === 0 ? "Безкоштовний" : cost + " D-балів";
    }

    function renderWallet() {
        walletStock.textContent = state.wallet ? state.wallet.gift_stock : "–";
        walletPoints.textContent = state.wallet ? state.wallet.d_points : "–";
    }

    function renderSelected() {

        var gift = state.gifts.find(function (g) {
            return g.gift_key === state.selectedKey;
        });

        if (!gift) {
            selectedGift.textContent = "Оберіть подарунок з каталогу";
            return;
        }

        selectedGift.textContent = gift.icon + " " + gift.name + " • " + priceText(gift);

    }

    function renderCatalog() {

        giftGrid.textContent = "";

        state.gifts.forEach(function (gift) {

            var card = makeEl("div", "gift-card");

            if (state.selectedKey === gift.gift_key) {
                card.classList.add("selected");
            }

            if (token && state.wallet && !isAvailable(gift)) {
                card.classList.add("locked");
            }

            card.appendChild(makeEl("div", "gift-icon", gift.icon));
            card.appendChild(makeEl("div", "gift-name", gift.name));
            card.appendChild(makeEl("div", "gift-desc", gift.description || ""));
            var priceEl = makeEl("div", "gift-price" + (isFreeNow(gift) ? " is-free" : ""), priceText(gift));
            card.appendChild(priceEl);

            card.addEventListener("click", function () {
                selectGift(gift);
            });

            giftGrid.appendChild(card);

        });

    }

    function selectGift(gift) {

        if (token && state.wallet && !isAvailable(gift)) {
            setStatus("Недостатньо запасу або D-балів для цього подарунка", false);
            return;
        }

        state.selectedKey = gift.gift_key;
        setStatus("", true);
        renderSelected();
        renderCatalog();

    }

    function renderReceived(list) {

        receivedList.textContent = "";

        if (!list.length) {
            receivedList.appendChild(
                makeEl("div", "empty", "Поки що подарунків немає. Нові подарунки будуть показані тут.")
            );
            return;
        }

        list.forEach(function (item) {

            var row = makeEl("div", "received-item");

            row.appendChild(makeEl("div", "received-icon", item.icon));

            var main = makeEl("div", "received-main");

            var title = makeEl("div", "received-title");
            title.appendChild(document.createTextNode(item.name + " • від "));

            var fromLink = makeEl("a", "member-link", item.from_username);
            fromLink.href = "/member.html?u=" + encodeURIComponent(item.from_username);
            title.appendChild(fromLink);

            main.appendChild(title);

            if (item.message) {
                main.appendChild(makeEl("div", "received-message", item.message));
            }

            var meta = new Date(item.created_at).toLocaleString("uk-UA");

            if (!item.is_public) {
                meta += " • приватно";
            }

            main.appendChild(makeEl("div", "received-meta", meta));

            row.appendChild(main);
            receivedList.appendChild(row);

        });

    }

    async function loadReceived() {

        try {

            var r = await api("/api/users/" + state.userId + "/gifts");

            if (r.data && r.data.success) {
                renderReceived(r.data.gifts);
            }

        } catch (e) {
            console.error("Gifts history error:", e);
        }

    }

    async function sendGift() {

        if (!token) {
            setStatus("Увійдіть, щоб надсилати подарунки", false);
            return;
        }

        if (!state.selectedKey) {
            setStatus("Оберіть подарунок з каталогу", false);
            return;
        }

        var to = toInput.value.trim();

        if (!to) {
            setStatus("Вкажіть нікнейм одержувача", false);
            return;
        }

        sendBtn.disabled = true;

        try {

            var r = await api("/api/gifts/send", "POST", {
                gift_key: state.selectedKey,
                to_username: to,
                message: messageInput.value,
                is_public: publicInput.checked
            });

            if (r.status === 401) {
                handleAuthError();
                return;
            }

            if (r.data && r.data.success) {

                state.wallet = r.data.wallet;
                renderWallet();
                renderSelected();
                renderCatalog();

                messageInput.value = "";
                updateCounter();

                setStatus("Подарунок надіслано 🎉", true);
                if (window.loadPointsHistory) { window.loadPointsHistory(); }

            } else {

                setStatus(
                    (r.data && r.data.message) || "Не вдалося надіслати подарунок",
                    false
                );

            }

        } catch (e) {

            console.error("Send gift error:", e);
            setStatus("Помилка мережі, спробуйте ще раз", false);

        } finally {

            if (token) {
                sendBtn.disabled = false;
            }

        }

    }

    function updateCounter() {
        msgCount.textContent = messageInput.value.length;
    }

    async function init() {

        try {

            var cat = await api("/api/gifts");

            if (cat.data && cat.data.success) {
                state.gifts = cat.data.gifts;
            }

        } catch (e) {
            console.error("Gifts catalog error:", e);
        }

        renderCatalog();

        if (!token) {
            showNotice("Щоб надсилати й отримувати подарунки, увійдіть на головній сторінці.");
            disableForm();
            return;
        }

        try {

            var w = await api("/api/gifts/wallet");

            if (w.status === 401) {
                handleAuthError();
                return;
            }

            if (w.data && w.data.success) {
                state.wallet = w.data.wallet;
            }

            var me = await api("/api/me");

            if (me.data && me.data.success) {
                state.userId = me.data.user.id;
                loadReceived();
            }

        } catch (e) {
            console.error("Gifts init error:", e);
        }

        renderWallet();
        renderCatalog();

        var toParam = new URLSearchParams(window.location.search).get("to");

        if (toParam) {
            toInput.value = toParam;
        }

    }

    messageInput.addEventListener("input", updateCounter);
    sendBtn.addEventListener("click", sendGift);

    init();

})();

(function () {
    var box = document.getElementById("receivedList");
    if (!box) return;
    function clampReceived() {
        var items = box.children;
        if (items.length > 5) {
            var h = 0;
            for (var i = 0; i < 5; i++) {
                h += items[i].offsetHeight;
            }
            var gap = parseFloat(getComputedStyle(box).rowGap || getComputedStyle(box).gap) || 10;
            box.style.maxHeight = (h + gap * 4) + "px";
            box.style.overflowY = "auto";
            box.style.paddingRight = "6px";
        } else {
            box.style.maxHeight = "";
            box.style.overflowY = "";
        }
    }
    new MutationObserver(clampReceived).observe(box, { childList: true });
    clampReceived();
})();
