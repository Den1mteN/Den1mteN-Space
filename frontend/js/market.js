(function () {

    var CATEGORY_LABELS = {
        electronics: "Електроніка",
        clothes: "Одяг",
        home: "Дім",
        hobby: "Хобі",
        services: "Послуги",
        other: "Інше"
    };

    var STATUS_LABELS = {
        pending: "На розгляді",
        approved: "Опубліковано",
        rejected: "Відхилено",
        closed: "Закрито"
    };

    var MAX_PHOTOS = 3;
    var MAX_PHOTO_SIZE = 3 * 1024 * 1024;
    var PHOTO_PREFIX = "/assets/images/market/";
    var SUBMIT_LABEL = "Надіслати на розгляд";

    var token = localStorage.getItem("token");

    var notice = document.getElementById("marketNotice");
    var grid = document.getElementById("marketGrid");
    var filter = document.getElementById("categoryFilter");
    var freeFilter = document.getElementById("freeFilter");
    var myBox = document.getElementById("myListings");
    var adminSection = document.getElementById("adminSection");
    var pendingBox = document.getElementById("pendingList");

    var fTitle = document.getElementById("mTitle");
    var fCategory = document.getElementById("mCategory");
    var fPrice = document.getElementById("mPrice");
    var fFree = document.getElementById("mFree");
    var fContact = document.getElementById("mContact");
    var fDescription = document.getElementById("mDescription");
    var fPhotos = document.getElementById("mPhotos");
    var submitBtn = document.getElementById("mSubmit");
    var statusBox = document.getElementById("mStatus");

    var editBanner = document.getElementById("mEditBanner");
    var editText = document.getElementById("mEditText");
    var editCancel = document.getElementById("mEditCancel");
    var keepBox = document.getElementById("mKeep");

    var editing = null;

    function el(tag, className, text) {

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
        statusBox.textContent = text;
        statusBox.className = "send-status " + (ok ? "ok" : "err");
    }

    function formatDate(value) {
        return new Date(value).toLocaleDateString("uk-UA");
    }

    function handleAuthError() {
        showNotice("Сесія завершилась. Увійдіть знову на головній сторінці.");
    }

    async function api(path, method, body) {

        var headers = { Authorization: "Bearer " + token };

        if (body) {
            headers["Content-Type"] = "application/json";
        }

        var res = await fetch(path, {
            method: method || "GET",
            headers: headers,
            body: body ? JSON.stringify(body) : undefined,
            cache: "no-store"
        });

        var data = {};

        try {
            data = await res.json();
        } catch (e) {
            data = {};
        }

        return { status: res.status, data: data };

    }

    function photosEl(urls) {

        var box = el("div", "market-photos");

        (urls || []).forEach(function (url) {

            if (typeof url !== "string" || url.indexOf(PHOTO_PREFIX) !== 0) {
                return;
            }

            var link = el("a");
            link.href = url;
            link.target = "_blank";
            link.rel = "noopener";

            var img = el("img");
            img.src = url;
            img.alt = "";
            img.loading = "lazy";

            link.appendChild(img);
            box.appendChild(link);

        });

        return box;

    }

    function sellerLink(username) {

        var link = el("a", "member-link", username);
        link.href = "/member.html?u=" + encodeURIComponent(username);

        return link;

    }

    function priceInfo(item) {

        if (item.is_free) {
            return " • Даром";
        }

        return item.price ? " • " + item.price : "";

    }

    function renderMarket(list) {

        grid.textContent = "";

        if (!list.length) {
            grid.appendChild(el("div", "empty", "Поки що опублікованих оголошень немає."));
            return;
        }

        list.forEach(function (item) {

            var card = el("div", "market-card");

            card.appendChild(photosEl(item.image_urls));
            card.appendChild(el("div", "market-card-title", item.title));
            card.appendChild(el("span", "market-cat", CATEGORY_LABELS[item.category] || item.category));

            if (item.is_free) {
                card.appendChild(el("div", "market-price", "Віддам даром 🎁"));
            } else if (item.price) {
                card.appendChild(el("div", "market-price", item.price));
            }

            card.appendChild(el("div", "market-desc", item.description));

            if (item.contact) {
                card.appendChild(el("div", "market-contact", "Контакт: " + item.contact));
            }

            var meta = el("div", "market-meta");
            meta.appendChild(document.createTextNode("Продавець: "));
            meta.appendChild(sellerLink(item.seller_username));
            meta.appendChild(document.createTextNode(" • " + formatDate(item.approved_at)));
            card.appendChild(meta);

            grid.appendChild(card);

        });

    }

    function actionButton(label, danger, handler) {

        var btn = el("button", "market-btn" + (danger ? " danger" : ""), label);
        btn.type = "button";
        btn.addEventListener("click", handler);

        return btn;

    }

    async function runAction(path, method, body) {

        var r = await api(path, method, body);

        if (!r.data.success) {
            alert(r.data.message || "Не вдалося виконати дію");
        }

        await refreshAll();

    }

    // ===== Режим редагування =====

    function renderKeep() {

        keepBox.textContent = "";

        if (!editing || editing.original.length === 0) {
            keepBox.hidden = true;
            return;
        }

        keepBox.hidden = false;

        keepBox.appendChild(
            el("div", "photo-label", "Поточні фото: натисніть, щоб прибрати або повернути")
        );

        var wrap = el("div", "market-photos");

        editing.original.forEach(function (url) {

            if (typeof url !== "string" || url.indexOf(PHOTO_PREFIX) !== 0) {
                return;
            }

            var kept = editing.keep.indexOf(url) !== -1;

            var btn = el("button", "keep-thumb" + (kept ? "" : " removed"));
            btn.type = "button";

            var img = el("img");
            img.src = url;
            img.alt = "";

            btn.appendChild(img);

            btn.addEventListener("click", function () {
                toggleKeep(url);
            });

            wrap.appendChild(btn);

        });

        keepBox.appendChild(wrap);

    }

    function toggleKeep(url) {

        var index = editing.keep.indexOf(url);

        if (index === -1) {
            editing.keep.push(url);
        } else {
            editing.keep.splice(index, 1);
        }

        renderKeep();

    }

    function resetForm() {

        fTitle.value = "";
        fCategory.value = "";
        fPrice.value = "";
        fPrice.disabled = false;
        fFree.checked = false;
        fContact.value = "";
        fDescription.value = "";
        fPhotos.value = "";

    }

    function cancelEdit() {

        editing = null;

        resetForm();

        editBanner.hidden = true;
        keepBox.hidden = true;
        keepBox.textContent = "";
        submitBtn.textContent = SUBMIT_LABEL;

    }

    function startEdit(item) {

        if (item.status === "closed") {
            return;
        }

        if (item.status === "approved") {

            var ok = confirm(
                "Після збереження оголошення тимчасово зникне з каталогу й піде на повторний розгляд. Продовжити?"
            );

            if (!ok) {
                return;
            }

        }

        var urls = (item.image_urls || []).slice();

        editing = {
            id: item.id,
            original: urls,
            keep: urls.slice()
        };

        fTitle.value = item.title;
        fCategory.value = item.category;
        fFree.checked = item.is_free === true;
        fPrice.value = item.is_free ? "" : (item.price || "");
        fPrice.disabled = item.is_free === true;
        fContact.value = item.contact || "";
        fDescription.value = item.description;
        fPhotos.value = "";

        editText.textContent = "Редагування оголошення: після збереження воно піде на повторний розгляд.";
        editBanner.hidden = false;
        submitBtn.textContent = "Зберегти зміни";

        setStatus("", true);
        renderKeep();

        fTitle.scrollIntoView({ behavior: "smooth", block: "center" });

    }

    // ===== Списки =====

    function renderMine(list) {

        myBox.textContent = "";

        if (!list.length) {
            myBox.appendChild(el("div", "empty", "Ви ще не додавали оголошень."));
            return;
        }

        list.forEach(function (item) {

            var row = el("div", "market-row");

            row.appendChild(el("div", "market-card-title", item.title));
            row.appendChild(photosEl(item.image_urls));
            row.appendChild(
                el("span", "market-status status-" + item.status, STATUS_LABELS[item.status] || item.status)
            );

            var info = (CATEGORY_LABELS[item.category] || item.category) +
                priceInfo(item) +
                " • " + formatDate(item.created_at);

            row.appendChild(el("div", "market-meta", info));

            if (item.status === "rejected" && item.reject_reason) {
                row.appendChild(el("div", "market-reason", "Причина відмови: " + item.reject_reason));
            }

            var actions = el("div", "market-actions");

            if (item.status !== "closed") {
                actions.appendChild(actionButton("Редагувати", false, function () {
                    startEdit(item);
                }));
            }

            if (item.status === "approved") {
                actions.appendChild(actionButton("Закрити (продано)", false, function () {
                    runAction("/api/market/" + item.id + "/close", "POST");
                }));
            }

            actions.appendChild(actionButton("Видалити", true, function () {
                if (confirm("Видалити це оголошення?")) {
                    if (editing && editing.id === item.id) {
                        cancelEdit();
                    }
                    runAction("/api/market/" + item.id, "DELETE");
                }
            }));

            row.appendChild(actions);
            myBox.appendChild(row);

        });

    }

    function renderPending(list) {

        pendingBox.textContent = "";

        if (!list.length) {
            pendingBox.appendChild(el("div", "empty", "Черга порожня."));
            return;
        }

        list.forEach(function (item) {

            var row = el("div", "market-row");

            row.appendChild(el("div", "market-card-title", item.title));
            row.appendChild(photosEl(item.image_urls));

            var meta = el("div", "market-meta");
            meta.appendChild(document.createTextNode(
                (CATEGORY_LABELS[item.category] || item.category) + priceInfo(item) + " • "
            ));
            meta.appendChild(sellerLink(item.seller_username));
            row.appendChild(meta);

            row.appendChild(el("div", "market-desc", item.description));

            if (item.contact) {
                row.appendChild(el("div", "market-contact", "Контакт: " + item.contact));
            }

            var actions = el("div", "market-actions");

            actions.appendChild(actionButton("Схвалити", false, function () {
                runAction("/api/market/" + item.id + "/approve", "POST");
            }));

            actions.appendChild(actionButton("Відхилити", true, function () {

                var reason = prompt("Причина відмови (необов’язково, до 200 символів):");

                if (reason === null) {
                    return;
                }

                runAction("/api/market/" + item.id + "/reject", "POST", { reason: reason });

            }));

            row.appendChild(actions);
            pendingBox.appendChild(row);

        });

    }

    async function loadMarket() {

        var path = "/api/market";
        var params = [];

        if (filter.value) {
            params.push("category=" + encodeURIComponent(filter.value));
        }

        if (freeFilter.checked) {
            params.push("free=1");
        }

        if (params.length) {
            path += "?" + params.join("&");
        }

        var r = await api(path);

        if (r.status === 401) {
            handleAuthError();
            return;
        }

        if (r.data.success) {
            renderMarket(r.data.listings);
        }

    }

    async function loadMine() {

        var r = await api("/api/market/mine");

        if (r.data.success) {
            renderMine(r.data.listings);
        }

    }

    async function loadPending() {

        var r = await api("/api/market/admin/pending");

        if (r.status === 200 && r.data.success) {
            adminSection.hidden = false;
            renderPending(r.data.listings);
        } else {
            adminSection.hidden = true;
        }

    }

    async function refreshAll() {

        try {
            await Promise.all([loadMarket(), loadMine(), loadPending()]);
        } catch (e) {
            console.error("Market load error:", e);
        }

    }

    // ===== Відправка форми =====

    async function submitListing() {

        if (fTitle.value.trim().length < 3) {
            setStatus("Вкажіть назву, мінімум 3 символи", false);
            return;
        }

        if (!fCategory.value) {
            setStatus("Оберіть категорію", false);
            return;
        }

        if (fDescription.value.trim().length < 10) {
            setStatus("Опис має містити мінімум 10 символів", false);
            return;
        }

        var keepCount = editing ? editing.keep.length : 0;

        if (keepCount + fPhotos.files.length > MAX_PHOTOS) {
            setStatus("Можна мати не більше 3 фото", false);
            return;
        }

        var tooBig = Array.prototype.some.call(fPhotos.files, function (f) {
            return f.size > MAX_PHOTO_SIZE;
        });

        if (tooBig) {
            setStatus("Кожне фото має бути до 3 МБ", false);
            return;
        }

        var fd = new FormData();

        fd.append("title", fTitle.value);
        fd.append("category", fCategory.value);
        fd.append("price", fFree.checked ? "" : fPrice.value);
        fd.append("contact", fContact.value);
        fd.append("description", fDescription.value);
        fd.append("is_free", fFree.checked ? "true" : "false");

        if (editing) {
            fd.append("keep_images", JSON.stringify(editing.keep));
        }

        Array.prototype.forEach.call(fPhotos.files, function (f) {
            fd.append("photos", f);
        });

        var url = editing ? "/api/market/" + editing.id : "/api/market";
        var method = editing ? "PUT" : "POST";

        submitBtn.disabled = true;

        try {

            var res = await fetch(url, {
                method: method,
                headers: { Authorization: "Bearer " + token },
                body: fd
            });

            if (res.status === 401) {
                handleAuthError();
                return;
            }

            var data = {};

            try {
                data = await res.json();
            } catch (e) {
                data = {};
            }

            if (data.success) {

                var wasEditing = editing !== null;

                cancelEdit();

                setStatus(
                    wasEditing
                        ? "Зміни збережено, оголошення знову на розгляді 🎉"
                        : "Оголошення надіслано на розгляд 🎉",
                    true
                );

                await refreshAll();

            } else {

                setStatus(data.message || "Не вдалося зберегти оголошення", false);

            }

        } catch (e) {

            console.error("Submit listing error:", e);
            setStatus("Помилка мережі, спробуйте ще раз", false);

        } finally {

            submitBtn.disabled = false;

        }

    }

    filter.addEventListener("change", function () {
        loadMarket();
    });

    freeFilter.addEventListener("change", function () {
        loadMarket();
    });

    fFree.addEventListener("change", function () {

        fPrice.disabled = fFree.checked;

        if (fFree.checked) {
            fPrice.value = "";
        }

    });

    editCancel.addEventListener("click", function () {
        cancelEdit();
        setStatus("", true);
    });

    submitBtn.addEventListener("click", submitListing);

    if (!token) {
        grid.textContent = "";
        showNotice("Маркет доступний учасникам. Увійдіть на головній сторінці.");
        submitBtn.disabled = true;
        return;
    }

    refreshAll();

})();
