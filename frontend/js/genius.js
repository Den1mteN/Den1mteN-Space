function getGeniusUser() {
    if (typeof window !== "undefined" && window.currentUser) return window.currentUser;
    if (typeof currentUser !== "undefined" && currentUser) return currentUser;
    return null;
}

function geniusAuthHeaders(json = false) {
    const headers = {};
    const token = localStorage.getItem("token");
    if (token) headers.Authorization = `Bearer ${token}`;
    if (json) headers["Content-Type"] = "application/json";
    return headers;
}

function geniusRequireLogin() {
    if (getGeniusUser()) return true;
    alert("Увійди в акаунт, щоб поставити лайк або залишити коментар.");
    return false;
}

let geniusPhotoList = [];
let geniusCurrentPhotoIndex = 0;

function geniusCreateLightbox() {
    let lightbox = document.getElementById("geniusLightbox");
    if (lightbox) return lightbox;

    if (!document.getElementById("geniusLightboxStyles")) {
        const style = document.createElement("style");
        style.id = "geniusLightboxStyles";
        style.textContent = `
            .genius-photo-wrap {
                position: relative;
                overflow: hidden;
                border-radius: 10px;
                cursor: zoom-in;
            }
            .genius-photo-wrap img {
                display: block;
                width: 100%;
                transition: transform 0.25s ease;
            }
            .genius-photo-wrap:hover img {
                transform: scale(1.02);
            }
            .genius-fullscreen-btn {
                position: absolute;
                right: 10px;
                bottom: 10px;
                background: rgba(15, 23, 42, 0.82);
                color: #fff;
                border: 1px solid rgba(255, 255, 255, 0.25);
                border-radius: 8px;
                padding: 6px 10px;
                font-size: 13px;
                cursor: pointer;
                backdrop-filter: blur(4px);
                z-index: 2;
            }
            .genius-fullscreen-btn:hover {
                background: rgba(255, 180, 0, 0.9);
                color: #0b1120;
            }
            .genius-lightbox {
                position: fixed;
                inset: 0;
                z-index: 99999;
                background: rgba(5, 8, 18, 0.94);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 20px;
                backdrop-filter: blur(6px);
            }
            .genius-lightbox[hidden] {
                display: none !important;
            }
            .genius-lightbox img {
                max-width: 94vw;
                max-height: 82vh;
                object-fit: contain;
                border-radius: 10px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.75);
                user-select: none;
            }
            .genius-lightbox-caption {
                margin-top: 12px;
                color: #e2e8f0;
                font-size: 15px;
                text-align: center;
                max-width: 85vw;
            }
            .genius-lightbox-close {
                position: fixed;
                top: 16px;
                right: 22px;
                width: 44px;
                height: 44px;
                border-radius: 50%;
                border: 1px solid rgba(255, 255, 255, 0.25);
                background: rgba(15, 23, 42, 0.85);
                color: #fff;
                font-size: 28px;
                line-height: 1;
                cursor: pointer;
                z-index: 100000;
            }
            .genius-lightbox-nav {
                position: fixed;
                top: 50%;
                transform: translateY(-50%);
                width: 46px;
                height: 46px;
                border-radius: 50%;
                border: 1px solid rgba(255, 255, 255, 0.25);
                background: rgba(15, 23, 42, 0.8);
                color: #fff;
                font-size: 26px;
                cursor: pointer;
                z-index: 100000;
            }
            .genius-lightbox-prev { left: 16px; }
            .genius-lightbox-next { right: 16px; }
            .genius-lightbox-close:hover,
            .genius-lightbox-nav:hover {
                background: #ffb400;
                color: #0b1120;
            }
        `;
        document.head.appendChild(style);
    }

    lightbox = document.createElement("div");
    lightbox.id = "geniusLightbox";
    lightbox.className = "genius-lightbox";
    lightbox.hidden = true;
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "Перегляд фото на весь екран");

    const close = document.createElement("button");
    close.type = "button";
    close.className = "genius-lightbox-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Закрити");

    const prev = document.createElement("button");
    prev.type = "button";
    prev.className = "genius-lightbox-nav genius-lightbox-prev";
    prev.textContent = "‹";
    prev.setAttribute("aria-label", "Попереднє фото");

    const next = document.createElement("button");
    next.type = "button";
    next.className = "genius-lightbox-nav genius-lightbox-next";
    next.textContent = "›";
    next.setAttribute("aria-label", "Наступне фото");

    const image = document.createElement("img");
    image.alt = "Фото Real Genius";

    const caption = document.createElement("div");
    caption.className = "genius-lightbox-caption";

    lightbox.append(close, prev, image, next, caption);
    document.body.appendChild(lightbox);

    const showAt = (index) => {
        if (!geniusPhotoList.length) return;
        geniusCurrentPhotoIndex = (index + geniusPhotoList.length) % geniusPhotoList.length;
        const current = geniusPhotoList[geniusCurrentPhotoIndex];
        image.src = current.image_url;
        caption.textContent = current.caption || "";
        prev.style.display = geniusPhotoList.length > 1 ? "block" : "none";
        next.style.display = geniusPhotoList.length > 1 ? "block" : "none";
    };

    lightbox.openPhoto = (index) => {
        showAt(index);
        lightbox.hidden = false;
        document.body.style.overflow = "hidden";
    };

    const closeLightbox = () => {
        lightbox.hidden = true;
        document.body.style.overflow = "";
        image.removeAttribute("src");
    };

    prev.addEventListener("click", (e) => {
        e.stopPropagation();
        showAt(geniusCurrentPhotoIndex - 1);
    });
    next.addEventListener("click", (e) => {
        e.stopPropagation();
        showAt(geniusCurrentPhotoIndex + 1);
    });
    close.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", event => {
        if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", event => {
        if (lightbox.hidden) return;
        if (event.key === "Escape") closeLightbox();
        if (event.key === "ArrowLeft") showAt(geniusCurrentPhotoIndex - 1);
        if (event.key === "ArrowRight") showAt(geniusCurrentPhotoIndex + 1);
    });

    return lightbox;
}

async function geniusLoadComments(type, id, list, countLabel) {
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.textContent = "Завантаження коментарів…";
    list.appendChild(loading);

    try {
        const endpoint = type === "photo"
            ? `/api/genius-photos/${encodeURIComponent(id)}/comments`
            : `/api/videos/${encodeURIComponent(id)}/comments`;

        const response = await fetch(endpoint);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Не вдалося завантажити коментарі");
        }

        const comments = Array.isArray(data.comments) ? data.comments : [];
        list.replaceChildren();
        countLabel.textContent = String(comments.length);

        if (!comments.length) {
            const empty = document.createElement("p");
            empty.textContent = "Коментарів поки немає.";
            list.appendChild(empty);
            return;
        }

        comments.forEach(comment => {
            const row = document.createElement("div");
            row.className = "genius-comment";

            const author = comment.username ? document.createElement("a") : document.createElement("span");
            author.className = "genius-comment-author member-link";
            if (comment.username) {
                author.href = "/member.html?u=" + encodeURIComponent(comment.username);
            }
            author.textContent = comment.username || "Користувач";

            const content = document.createElement("span");
            content.textContent = comment.content || "";

            row.append(author, content);
            list.appendChild(row);
        });
    } catch (error) {
        console.error("Genius comments error:", error);
        list.replaceChildren();
        const message = document.createElement("p");
        message.textContent = "Не вдалося завантажити коментарі.";
        list.appendChild(message);
    }
}

async function loadGeniusGallery() {
    const photosGallery = document.getElementById("geniusPhotosGallery");
    const videosGallery = document.getElementById("geniusVideosGallery");
    if (!photosGallery && !videosGallery) return;

    try {
        const [photosRes, videosRes] = await Promise.all([
            fetch("/api/genius-photos", { headers: geniusAuthHeaders() }),
            fetch("/api/videos?category=real-genius", { headers: geniusAuthHeaders() })
        ]);

        if (!photosRes.ok || !videosRes.ok) {
            throw new Error("Помилка відповіді API галереї");
        }

        const photosData = await photosRes.json();
        const videosData = await videosRes.json();

        const photos = (photosData.success && Array.isArray(photosData.photos) ? photosData.photos : [])
            .map(item => ({ type: "photo", item }));

        const videos = (videosData.success && Array.isArray(videosData.videos) ? videosData.videos : [])
            .map(item => ({ type: "video", item }));

        const activeUser = getGeniusUser();
        const isAdmin = Boolean(activeUser && activeUser.role === "admin");
        geniusPhotoList = photos.map(p => p.item);
        const lightbox = geniusCreateLightbox();

        const renderToContainer = (container, entries, emptyText) => {
            if (!container) return;
            container.replaceChildren();

            if (!entries.length) {
                const empty = document.createElement("p");
                empty.textContent = emptyText;
                container.appendChild(empty);
                return;
            }

            for (const entry of entries) {
                const item = entry.item;
                const type = entry.type;
                const id = item.id;

                const card = document.createElement("article");
                card.className = "genius-item";

                if (type === "photo") {
                    const photoIndex = geniusPhotoList.findIndex(p => p.id === item.id);
                    const openFullscreen = () => lightbox.openPhoto(photoIndex >= 0 ? photoIndex : 0);

                    const photoWrap = document.createElement("div");
                    photoWrap.className = "genius-photo-wrap";

                    const image = document.createElement("img");
                    image.src = item.image_url;
                    image.alt = item.caption || "Real Genius";
                    image.loading = "lazy";
                    image.addEventListener("click", openFullscreen);

                    const expandBtn = document.createElement("button");
                    expandBtn.type = "button";
                    expandBtn.className = "genius-fullscreen-btn";
                    expandBtn.textContent = "⛶ На весь екран";
                    expandBtn.addEventListener("click", (e) => {
                        e.stopPropagation();
                        openFullscreen();
                    });

                    photoWrap.append(image, expandBtn);
                    card.appendChild(photoWrap);
                } else if (item.source_type === "youtube") {
                    const frame = document.createElement("iframe");
                    frame.src = item.video_url;
                    frame.title = item.title || "Real Genius video";
                    frame.style.cssText = "width:100%;height:260px;border:0;display:block;";
                    frame.allowFullscreen = true;
                    frame.loading = "lazy";
                    card.appendChild(frame);
                } else {
                    const video = document.createElement("video");
                    video.src = item.video_url;
                    video.controls = true;
                    video.muted = true;
                    video.playsInline = true;
                    video.preload = "metadata";
                    video.style.width = "100%";
                    card.appendChild(video);
                }

                const caption = document.createElement("div");
                caption.className = "genius-item-caption";
                caption.textContent = type === "photo"
                    ? (item.caption || "")
                    : (item.title || "");
                card.appendChild(caption);

                const actions = document.createElement("div");
                actions.className = "genius-item-actions";

                const likeButton = document.createElement("button");
                likeButton.type = "button";
                likeButton.className = "genius-like-button";
                likeButton.textContent = `${item.liked_by_me ? "❤️" : "🤍"} Подобається `;
                const likeCount = document.createElement("span");
                likeCount.textContent = String(Number(item.likes_count) || 0);
                likeButton.appendChild(likeCount);

                if (item.liked_by_me) likeButton.classList.add("is-liked");

                likeButton.addEventListener("click", async () => {
                    if (!geniusRequireLogin()) return;

                    likeButton.disabled = true;
                    try {
                        const endpoint = type === "photo"
                            ? `/api/genius-photos/${encodeURIComponent(id)}/like`
                            : `/api/videos/${encodeURIComponent(id)}/like`;

                        const response = await fetch(endpoint, {
                            method: "POST",
                            headers: geniusAuthHeaders()
                        });
                        const data = await response.json();

                        if (!response.ok || !data.success) {
                            throw new Error(data.message || "Не вдалося змінити лайк");
                        }

                        likeCount.textContent = String(Number(data.likes_count) || 0);
                        likeButton.classList.toggle("is-liked", Boolean(data.liked));
                        likeButton.firstChild.textContent = `${data.liked ? "❤️" : "🤍"} Подобається `;
                    } catch (error) {
                        console.error("Genius like error:", error);
                        alert(error.message || "Помилка лайка. Спробуй ще раз.");
                    } finally {
                        likeButton.disabled = false;
                    }
                });

                actions.appendChild(likeButton);

                const commentsLabel = document.createElement("span");
                commentsLabel.append("💬 Коментарі: ");
                const commentsCount = document.createElement("span");
                commentsCount.textContent = String(Number(item.comments_count) || 0);
                commentsLabel.appendChild(commentsCount);
                actions.appendChild(commentsLabel);
                card.appendChild(actions);

                const commentsSection = document.createElement("section");
                commentsSection.className = "genius-comments";

                const commentsList = document.createElement("div");
                commentsList.className = "genius-comments-list";
                commentsSection.appendChild(commentsList);

                if (activeUser) {
                    const form = document.createElement("form");
                    form.className = "genius-comment-form";

                    const textarea = document.createElement("textarea");
                    textarea.name = "content";
                    textarea.rows = 2;
                    textarea.maxLength = 2000;
                    textarea.placeholder = "Напиши коментар…";
                    textarea.required = true;

                    const submit = document.createElement("button");
                    submit.type = "submit";
                    submit.textContent = "Надіслати";

                    form.append(textarea, submit);
                    form.addEventListener("submit", async event => {
                        event.preventDefault();
                        const content = textarea.value.trim();
                        if (!content) return;

                        submit.disabled = true;
                        try {
                            const endpoint = type === "photo"
                                ? `/api/genius-photos/${encodeURIComponent(id)}/comments`
                                : `/api/videos/${encodeURIComponent(id)}/comments`;

                            const response = await fetch(endpoint, {
                                method: "POST",
                                headers: geniusAuthHeaders(true),
                                body: JSON.stringify({ content })
                            });
                            const data = await response.json();

                            if (!response.ok || !data.success) {
                                throw new Error(data.message || "Не вдалося додати коментар");
                            }

                            textarea.value = "";
                            await geniusLoadComments(type, id, commentsList, commentsCount);
                        } catch (error) {
                            console.error("Genius comment error:", error);
                            alert(error.message || "Помилка коментаря. Спробуй ще раз.");
                        } finally {
                            submit.disabled = false;
                        }
                    });

                    commentsSection.appendChild(form);
                } else {
                    const loginHint = document.createElement("p");
                    loginHint.textContent = "Увійди в акаунт, щоб коментувати.";
                    commentsSection.appendChild(loginHint);
                }

                card.appendChild(commentsSection);
                container.appendChild(card);

                geniusLoadComments(type, id, commentsList, commentsCount);

                if (isAdmin) {
                    const deleteButton = document.createElement("button");
                    deleteButton.type = "button";
                    deleteButton.className = "genius-item-delete";
                    deleteButton.textContent = "🗑️ Видалити";

                    deleteButton.addEventListener("click", async () => {
                        if (!confirm("Видалити цей елемент?")) return;

                        const path = type === "photo"
                            ? `/api/genius-photos/${encodeURIComponent(id)}`
                            : `/api/videos/${encodeURIComponent(id)}`;

                        deleteButton.disabled = true;
                        try {
                            const response = await fetch(path, {
                                method: "DELETE",
                                headers: geniusAuthHeaders()
                            });
                            const data = await response.json();

                            if (!response.ok || !data.success) {
                                throw new Error(data.message || "Не вдалося видалити елемент");
                            }

                            await loadGeniusGallery();
                        } catch (error) {
                            console.error("Delete genius item error:", error);
                            alert(error.message || "Помилка видалення.");
                            deleteButton.disabled = false;
                        }
                    });

                    card.appendChild(deleteButton);
                }
            }
        };

        renderToContainer(photosGallery, photos, "Поки немає фото.");
        renderToContainer(videosGallery, videos, "Поки немає відео.");
    } catch (error) {
        console.error("Load genius gallery error:", error);
        [photosGallery, videosGallery].forEach(el => {
            if (!el) return;
            el.replaceChildren();
            const message = document.createElement("p");
            message.textContent = "⚠️ Не вдалося завантажити галерею.";
            el.appendChild(message);
        });
    }
}

function setupGeniusForms() {
    const activeUser = getGeniusUser();
    if (!activeUser || activeUser.role !== "admin") {
        return;
    }

    const photoForm = document.getElementById("addGeniusPhotoForm");
    const videoForm = document.getElementById("addGeniusVideoForm");

    if (photoForm) photoForm.style.display = "block";
    if (videoForm) videoForm.style.display = "block";

    const photoSubmitBtn = document.getElementById("submitNewGeniusPhotoButton");
    if (photoSubmitBtn && !photoSubmitBtn.dataset.bound) {
        photoSubmitBtn.dataset.bound = "1";
        photoSubmitBtn.addEventListener("click", async () => {
            const fileInput = document.getElementById("newGeniusPhotoFile");
            const captionInput = document.getElementById("newGeniusPhotoCaption");
            const statusElement = document.getElementById("newGeniusPhotoStatus");

            const file = fileInput.files[0];
            if (!file) {
                statusElement.textContent = "⚠️ Вибери файл фото";
                return;
            }

            const token = localStorage.getItem("token");
            const formData = new FormData();
            formData.append("photo", file);
            formData.append("caption", captionInput.value.trim());

            try {
                photoSubmitBtn.disabled = true;
                statusElement.textContent = "⏳ Завантаження...";

                const response = await fetch("/api/genius-photos", {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` },
                    body: formData
                });

                const data = await response.json();
                if (!response.ok || !data.success) {
                    statusElement.textContent = "⚠️ " + (data.message || "Помилка");
                    return;
                }

                statusElement.textContent = "✅ Фото додано";
                fileInput.value = "";
                captionInput.value = "";
                loadGeniusGallery();
            } catch (err) {
                console.error("Upload genius photo error:", err);
                statusElement.textContent = "⚠️ Помилка завантаження";
            } finally {
                photoSubmitBtn.disabled = false;
            }
        });
    }

    const videoSourceSelect = document.getElementById("newGeniusVideoSourceType");
    const videoFileInput = document.getElementById("newGeniusVideoFile");
    const videoYoutubeInput = document.getElementById("newGeniusVideoYoutubeUrl");

    if (videoSourceSelect && !videoSourceSelect.dataset.bound) {
        videoSourceSelect.dataset.bound = "1";
        videoSourceSelect.addEventListener("change", () => {
            if (videoSourceSelect.value === "youtube") {
                videoFileInput.style.display = "none";
                videoYoutubeInput.style.display = "block";
            } else {
                videoFileInput.style.display = "block";
                videoYoutubeInput.style.display = "none";
            }
        });
    }

    const videoSubmitBtn = document.getElementById("submitNewGeniusVideoButton");
    if (videoSubmitBtn && !videoSubmitBtn.dataset.bound) {
        videoSubmitBtn.dataset.bound = "1";
        videoSubmitBtn.addEventListener("click", async () => {
            const titleInput = document.getElementById("newGeniusVideoTitle");
            const statusElement = document.getElementById("newGeniusVideoStatus");

            const title = titleInput.value.trim();
            if (!title) {
                statusElement.textContent = "⚠️ Назва обов'язкова";
                return;
            }

            const token = localStorage.getItem("token");
            const formData = new FormData();
            formData.append("title", title);
            formData.append("sourceType", videoSourceSelect.value);
            formData.append("category", "real-genius");

            if (videoSourceSelect.value === "youtube") {
                const youtubeUrl = videoYoutubeInput.value.trim();
                if (!youtubeUrl) {
                    statusElement.textContent = "⚠️ Вкажи YouTube посилання";
                    return;
                }
                formData.append("youtubeUrl", youtubeUrl);
            } else {
                const file = videoFileInput.files[0];
                if (!file) {
                    statusElement.textContent = "⚠️ Вибери відеофайл";
                    return;
                }
                formData.append("video", file);
            }

            try {
                videoSubmitBtn.disabled = true;
                statusElement.textContent = "⏳ Завантаження...";

                const response = await fetch("/api/videos", {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` },
                    body: formData
                });

                const data = await response.json();
                if (!response.ok || !data.success) {
                    statusElement.textContent = "⚠️ " + (data.message || "Помилка");
                    return;
                }

                statusElement.textContent = "✅ Відео додано";
                titleInput.value = "";
                loadGeniusGallery();
            } catch (err) {
                console.error("Upload genius video error:", err);
                statusElement.textContent = "⚠️ Помилка завантаження";
            } finally {
                videoSubmitBtn.disabled = false;
            }
        });
    }
}

function initGeniusModule() {
    setupGeniusForms();
    loadGeniusGallery();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGeniusModule);
} else {
    initGeniusModule();
}

document.addEventListener("click", (e) => {
    const tab = e.target.closest('[data-section="genius"], [onclick*="genius"]');
    if (tab) {
        initGeniusModule();
    }
});
