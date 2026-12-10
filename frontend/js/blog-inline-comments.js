(function () {
    "use strict";

    const postsContainer = document.getElementById("postsContainer");
    if (!postsContainer) return;

    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[char];
        });
    }

    function formatCommentDate(value) {
        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Дата невідома";
        }

        return date.toLocaleString("uk-UA", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function createInlineComments(card) {
        const postId = card.dataset.postId;

        if (!postId || card.querySelector(".inline-comments")) return;

        const section = document.createElement("section");
        section.className = "inline-comments";
        section.dataset.postId = postId;
        section.setAttribute("aria-label", "Коментарі до поста");

        section.innerHTML = `
            <div class="inline-comments__heading">
                <strong>💬 Коментарі</strong>
                <span class="inline-comments__count">Завантаження...</span>
            </div>
            <div class="inline-comments__list">
                <p class="inline-comments__empty">Завантажуємо коментарі...</p>
            </div>
        `;

        // Clicking a comment must not open the post modal.
        section.addEventListener("click", function (event) {
            event.stopPropagation();
        });

        card.appendChild(section);
        loadInlineComments(card, section);
    }

    async function loadInlineComments(card, section, forceRefresh) {
        if (section.dataset.loading === "true") return;

        if (section.dataset.loaded === "true" && !forceRefresh) {
            return;
        }

        section.dataset.loading = "true";

        const list = section.querySelector(".inline-comments__list");
        const count = section.querySelector(".inline-comments__count");

        try {
            const response = await fetch(
                `/api/posts/${encodeURIComponent(section.dataset.postId)}/comments`,
                { cache: "no-store" }
            );

            const data = await response.json();

            if (!response.ok || !data.success || !Array.isArray(data.comments)) {
                throw new Error(data.message || "Не вдалося отримати коментарі");
            }

            // Ignore responses for cards that have been replaced in the feed.
            if (!card.isConnected || !section.isConnected) return;

            const comments = data.comments;
            const latestComments = comments.slice(-3);

            count.textContent = comments.length > 3
                ? `(${latestComments.length} останні з ${comments.length})`
                : `(${comments.length})`;

            if (comments.length === 0) {
                list.innerHTML = `
                    <p class="inline-comments__empty">
                        Поки що немає коментарів.
                    </p>
                `;
            } else {
                list.innerHTML = latestComments.map(function (comment) {
                    return `
                        <article class="inline-comment">
                            <div class="inline-comment__meta">
                                <strong>${escapeHtml(comment.username)}</strong>
                                <time>${escapeHtml(formatCommentDate(comment.created_at))}</time>
                            </div>
                            <div class="inline-comment__text">${escapeHtml(comment.content)}</div>
                        </article>
                    `;
                }).join("");
            }

            section.dataset.loaded = "true";
        } catch (error) {
            if (!section.isConnected) return;

            console.error("Inline comments error:", error);
            count.textContent = "";

            list.innerHTML = `
                <p class="inline-comments__empty">
                    ⚠️ Не вдалося завантажити коментарі.
                    <button type="button" class="inline-comments__retry">
                        Спробувати ще раз
                    </button>
                </p>
            `;

            list.querySelector(".inline-comments__retry")
                .addEventListener("click", function () {
                    loadInlineComments(card, section, true);
                });
        } finally {
            delete section.dataset.loading;
        }
    }

    function decoratePosts() {
        postsContainer
            .querySelectorAll(".latest-post-item[data-post-id]")
            .forEach(createInlineComments);
    }

    // Add comments when the feed first appears or is re-rendered.
    const feedObserver = new MutationObserver(decoratePosts);

    feedObserver.observe(postsContainer, {
        childList: true,
        subtree: true
    });

    decoratePosts();

    // Refresh inline comments when the page becomes active again.
    async function refreshVisiblePostComments() {
        if (document.visibilityState !== "visible") return;

        const cards = postsContainer.querySelectorAll(
            ".latest-post-item[data-post-id]"
        );

        cards.forEach(function (card) {
            const section = card.querySelector(".inline-comments");
            if (section) loadInlineComments(card, section, true);
        });
    }

    window.addEventListener("focus", refreshVisiblePostComments);

    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") {
            refreshVisiblePostComments();
        }
    });

    // When comments are changed in the existing modal, refresh that post in the feed.
    const modalComments = document.getElementById("commentsList");

    if (modalComments) {
        let modalRefreshTimer = null;

        const modalObserver = new MutationObserver(function () {
            clearTimeout(modalRefreshTimer);

            modalRefreshTimer = setTimeout(function () {
                const modalLikeButton = document.getElementById("modalLikeButton");
                const postId = modalLikeButton && modalLikeButton.dataset.postId;

                if (!postId) return;

                const card = postsContainer.querySelector(
                    `.latest-post-item[data-post-id="${CSS.escape(String(postId))}"]`
                );

                const section = card && card.querySelector(".inline-comments");

                if (card && section) {
                    loadInlineComments(card, section, true);
                }
            }, 250);
        });

        modalObserver.observe(modalComments, {
            childList: true,
            subtree: true
        });
    }
})();
