const API_BASE = "/api/efootball";

function getCurrentUser() {
    const token = localStorage.getItem("token");
    if (!token) return null;

    try {
        const payloadBase64 = token.split(".")[1];
        const payloadJson = atob(payloadBase64.replace(/-/g, "+").replace(/_/g, "/"));
        const payload = JSON.parse(payloadJson);

        if (payload.exp && payload.exp * 1000 < Date.now()) {
            return null;
        }

        return payload;
    } catch (err) {
        console.error("Failed to decode token:", err);
        return null;
    }
}

function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

function formatDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString("uk-UA") + " " + d.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });
}

async function apiRequest(url, options = {}) {
    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers["Authorization"] = "Bearer " + token;
    }

    const response = await fetch(API_BASE + url, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

async function loadPosts() {
    const container = document.getElementById("forumPostsContainer");

    try {
        const data = await apiRequest("/posts");
        renderPosts(data.posts);

        // =====================================
        // OPEN POST FROM URL HASH (#post-ID)
        // =====================================
        const hash = window.location.hash;

        if (hash.startsWith("#post-")) {

            const postId = hash.replace("#post-", "");

            const targetPost = document.querySelector(
                `.forum-post[data-post-id="${postId}"]`
            );

            if (targetPost) {

                // Тема може бути прихована (index >= 3, "згорнута")
                targetPost.style.display = "block";

                targetPost.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });

                setTimeout(() => {

                    targetPost.classList.add("hash-highlight");

                    setTimeout(() => {
                        targetPost.classList.remove("hash-highlight");
                    }, 1800);

                }, 400);

            }
        }
    } catch (err) {
        container.innerHTML = '<p style="color:#f66">Не вдалося завантажити теми форуму.</p>';
        console.error(err);
    }
}

function renderPosts(posts) {
    const container = document.getElementById("forumPostsContainer");
    const currentUser = getCurrentUser();

    if (posts.length === 0) {
        container.innerHTML = '<p style="opacity:0.6">Поки немає жодної теми. Будь першим!</p>';
        return;
    }

    container.innerHTML = posts.map((post, index) => renderPostCard(post, currentUser, index)).join("");

openPostFromHash();

}

function openPostFromHash() {
    const hash = window.location.hash;

    if (!hash.startsWith("#post-")) return;

    const postId = hash.replace("#post-", "");
    const post = document.querySelector(`[data-post-id="${postId}"]`);

    if (!post) return;

    post.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    post.style.transition = "box-shadow 0.3s ease, border-color 0.3s ease";
    post.style.boxShadow = "0 0 25px rgba(255, 215, 0, 0.8)";
    post.style.borderColor = "#ffd700";

    setTimeout(() => {
        post.style.boxShadow = "";
        post.style.borderColor = "";
    }, 3000);
}

function canModify(authorId, currentUser) {
    if (!currentUser) return false;
    return currentUser.id === authorId || currentUser.role === "admin";
}

function renderPostCard(post, currentUser, index) {
    const editable = canModify(post.user_id, currentUser);

    return `
        <div class="forum-post latest-forum-item" data-post-id="${post.id}" style="${index >= 3 ? "display:none;" : ""}">
            <div class="forum-title">${escapeHtml(post.title)}</div>

            <div class="forum-meta" style="font-size:0.85em; opacity:0.7; margin:4px 0;">
                👤 ${typeof window.memberLinkHtml === "function" ? window.memberLinkHtml(post.username) : `<a class="member-link" data-member="${escapeHtml(post.username)}" href="/member.html?u=${encodeURIComponent(post.username || "")}">${escapeHtml(post.username)}</a>`} · ${formatDate(post.created_at)}
                ${post.updated_at !== post.created_at ? " (ред.)" : ""}
            </div>

            <div class="forum-text">${escapeHtml(post.content)}</div>

            <div class="forum-actions" style="margin-top:8px; display:flex; gap:10px; align-items:center;">
                <button data-action="like-post" data-post-id="${post.id}">
                    ❤️ <span id="post-likes-${post.id}">${post.likes_count}</span>
                </button>
                <button data-action="toggle-comments" data-post-id="${post.id}">💬 ${post.comments_count} коментарів</button>
                ${editable ? `<button data-action="edit-post" data-post-id="${post.id}" data-title="${escapeHtml(post.title)}" data-content="${escapeHtml(post.content)}">✏️ Редагувати</button>` : ""}
                ${editable ? `<button data-action="delete-post" data-post-id="${post.id}">🗑️ Видалити</button>` : ""}
            </div>

            <div id="comments-${post.id}" style="display:none; margin-top:12px; padding-top:12px; border-top:1px solid rgba(255,255,255,0.1);"></div>

        </div>
    `;
}

async function createPost() {
    const titleInput = document.getElementById("forumTitleInput");
    const contentInput = document.getElementById("forumContentInput");

    const title = titleInput.value.trim();
    const content = contentInput.value.trim();

    if (!getCurrentUser()) {
        alert("Увійдіть в акаунт, щоб створити тему.");
        return;
    }

    if (!title || !content) {
        alert("Заповніть назву і текст теми.");
        return;
    }

    try {
        await apiRequest("/posts", {
            method: "POST",
            body: JSON.stringify({ title, content })
        });

        titleInput.value = "";
        contentInput.value = "";

        loadPosts();
    } catch (err) {
        alert("Помилка: " + err.message);
    }
}

async function startEditPost(postId, currentTitle, currentContent) {
    const newTitle = prompt("Нова назва теми:", currentTitle);
    if (newTitle === null) return;

    const newContent = prompt("Новий текст теми:", currentContent);
    if (newContent === null) return;

    if (!newTitle.trim() || !newContent.trim()) {
        alert("Назва і текст не можуть бути порожніми.");
        return;
    }

    try {
        await apiRequest(`/posts/${postId}`, {
            method: "PUT",
            body: JSON.stringify({ title: newTitle.trim(), content: newContent.trim() })
        });

        loadPosts();
    } catch (err) {
        alert("Помилка: " + err.message);
    }
}

async function deletePost(postId) {
    if (!confirm("Видалити цю тему разом з усіма коментарями?")) return;

    try {
        await apiRequest(`/posts/${postId}`, { method: "DELETE" });
        loadPosts();
    } catch (err) {
        alert("Помилка: " + err.message);
    }
}

async function toggleLike(postId) {
    if (!getCurrentUser()) {
        alert("Увійдіть в акаунт, щоб лайкати.");
        return;
    }

    try {
        const data = await apiRequest(`/posts/${postId}/like`, { method: "POST" });
        const counter = document.getElementById(`post-likes-${postId}`);
        if (counter) counter.textContent = data.likes_count;
    } catch (err) {
        alert("Помилка: " + err.message);
    }
}

async function toggleComments(postId) {
    const block = document.getElementById(`comments-${postId}`);

    if (block.style.display === "none") {
        block.style.display = "block";
        await loadComments(postId);
    } else {
        block.style.display = "none";
    }
}

async function loadComments(postId) {
    const block = document.getElementById(`comments-${postId}`);
    block.innerHTML = '<p style="opacity:0.6">Завантаження коментарів...</p>';

    try {
        const data = await apiRequest(`/posts/${postId}/comments`);
        renderComments(postId, data.comments);
    } catch (err) {
        block.innerHTML = '<p style="color:#f66">Не вдалося завантажити коментарі.</p>';
    }
}

function renderComments(postId, comments) {
    const block = document.getElementById(`comments-${postId}`);
    const currentUser = getCurrentUser();

    const commentsHtml = comments.map(c => renderCommentItem(c, currentUser)).join("");

    const formHtml = currentUser ? `
        <div style="margin-top:8px; display:flex; gap:6px;">
            <input type="text" id="commentInput-${postId}" placeholder="Написати коментар..." style="flex:1;">
            <button data-action="send-comment" data-post-id="${postId}">Надіслати</button>
        </div>
    ` : `<p style="opacity:0.6; font-size:0.9em;">Увійдіть, щоб коментувати.</p>`;

    block.innerHTML = (comments.length === 0
        ? '<p style="opacity:0.6">Коментарів ще немає.</p>'
        : commentsHtml
    ) + formHtml;
}

function renderCommentItem(comment, currentUser) {
    const editable = canModify(comment.user_id, currentUser);

    return `
        <div class="forum-comment" data-comment-id="${comment.id}" style="padding:6px 0; font-size:0.9em;">
            <strong>${window.memberLinkHtml ? window.memberLinkHtml(comment.username) : escapeHtml(comment.username)}</strong>
            <span style="opacity:0.6;"> · ${formatDate(comment.created_at)}</span>
            <div>${escapeHtml(comment.content)}</div>
            <div style="display:flex; gap:8px; margin-top:2px;">
                <button data-action="like-comment" data-comment-id="${comment.id}">
                    ❤️ <span id="comment-likes-${comment.id}">${comment.likes_count}</span>
                </button>
                ${editable ? `<button data-action="edit-comment" data-comment-id="${comment.id}" data-post-id="${comment.post_id}" data-content="${escapeHtml(comment.content)}">✏️</button>` : ""}
                ${editable ? `<button data-action="delete-comment" data-comment-id="${comment.id}" data-post-id="${comment.post_id}">🗑️</button>` : ""}
            </div>
        </div>
    `;
}

async function createComment(postId) {
    const input = document.getElementById(`commentInput-${postId}`);
    const content = input.value.trim();

    if (!content) return;

    try {
        await apiRequest(`/posts/${postId}/comments`, {
            method: "POST",
            body: JSON.stringify({ content })
        });

        input.value = "";
        await loadComments(postId);
        loadPosts();
    } catch (err) {
        alert("Помилка: " + err.message);
    }
}

async function startEditComment(commentId, postId, currentContent) {
    const newContent = prompt("Редагувати коментар:", currentContent);
    if (newContent === null) return;

    if (!newContent.trim()) {
        alert("Коментар не може бути порожнім.");
        return;
    }

    try {
        await apiRequest(`/comments/${commentId}`, {
            method: "PUT",
            body: JSON.stringify({ content: newContent.trim() })
        });

        await loadComments(postId);
    } catch (err) {
        alert("Помилка: " + err.message);
    }
}

async function deleteComment(commentId, postId) {
    if (!confirm("Видалити цей коментар?")) return;

    try {
        await apiRequest(`/comments/${commentId}`, { method: "DELETE" });
        await loadComments(postId);
        loadPosts();
    } catch (err) {
        alert("Помилка: " + err.message);
    }
}

async function toggleCommentLike(commentId) {
    if (!getCurrentUser()) {
        alert("Увійдіть в акаунт, щоб лайкати.");
        return;
    }

    try {
        const data = await apiRequest(`/comments/${commentId}/like`, { method: "POST" });
        const counter = document.getElementById(`comment-likes-${commentId}`);
        if (counter) counter.textContent = data.likes_count;
    } catch (err) {
        alert("Помилка: " + err.message);
    }
}

function handleForumClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const postId = button.dataset.postId ? Number(button.dataset.postId) : null;
    const commentId = button.dataset.commentId ? Number(button.dataset.commentId) : null;

    switch (action) {
        case "like-post":
            toggleLike(postId);
            break;
        case "toggle-comments":
            toggleComments(postId);
            break;
        case "edit-post":
            startEditPost(postId, button.dataset.title, button.dataset.content);
            break;
        case "delete-post":
            deletePost(postId);
            break;
        case "send-comment":
            createComment(postId);
            break;
        case "like-comment":
            toggleCommentLike(commentId);
            break;
        case "edit-comment":
            startEditComment(commentId, postId, button.dataset.content);
            break;
        case "delete-comment":
            deleteComment(commentId, postId);
            break;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadPosts();

    const createBtn = document.getElementById("forumCreateBtn");
    if (createBtn) {
        createBtn.addEventListener("click", createPost);
    }

    const container = document.getElementById("forumPostsContainer");
    if (container) {
        container.addEventListener("click", handleForumClick);
    }
});

const forumPostsToggle = document.getElementById("forumPostsToggle");

if (forumPostsToggle) {
    forumPostsToggle.onclick = () => {
        const hiddenPosts = document.querySelectorAll(".latest-forum-item:nth-child(n+4)");

        const isExpanded = [...hiddenPosts].some(post => post.style.display !== "none");

        hiddenPosts.forEach(post => {
            post.style.display = isExpanded ? "none" : "block";
        });

        const newText = isExpanded ? "Показати всі теми ▾" : "Сховати додаткові теми ▴";
        forumPostsToggle.textContent = newText;
        forumPostsToggle.title = newText;
    };
}


document.addEventListener("click", function (event) {
    if (event.defaultPrevented) return;
    if (event.button !== undefined && event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.target.closest("button, input, textarea, select")) return;

    const el = event.target.closest(".forum-meta .member-link, .forum-comment .member-link, .forum-meta [data-member], .forum-comment [data-member]");
    if (!el) return;

    const username = (
        el.getAttribute("data-member") ||
        el.getAttribute("data-username") ||
        el.textContent ||
        ""
    ).trim();
    if (!username || username === "Користувач") return;

    event.preventDefault();
    event.stopPropagation();

    if (typeof window.openMemberProfileModal === "function") {
        window.openMemberProfileModal(username);
    } else {
        window.location.href = "/member.html?u=" + encodeURIComponent(username);
    }
}, true);
