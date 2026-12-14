let currentUser = null;

function canManageBlog(user) {
    if (typeof window.hasTabAccess === "function") {
        return window.hasTabAccess(user, "blog");
    }
    return Boolean(user && (user.role === "admin" || user.role === "moderator" || user.role === "blog_moderator"));
}

async function loadCurrentUser() {

    const token =
        localStorage.getItem("token");

    if (!token) {

        currentUser = null;
        return;

    }

    try {

        const response =
            await fetch(
                "/api/me",
                {
                    headers: {
                        "Authorization":
                            `Bearer ${token}`
                    }
                }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {

            currentUser = null;
            return;

        }

        currentUser =
            data.user;

    } catch (err) {

        console.error(
            "Load current user error:",
            err
        );

        currentUser = null;

    }

}

async function loadBlogPosts() {

    const postsContainer =
        document.getElementById("postsContainer");

    if (!postsContainer) return;

    try {

        const response =
            await fetch("/api/posts");

        const data =
            await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                "Failed to load posts"
            );

        }

        const posts =
            data.posts;

        if (!posts.length) {

            postsContainer.innerHTML = `
                <div class="post">

                    <div class="post-title">
                        Поки що немає постів 🌌
                    </div>

                    <p>
                        Будь першим, хто щось опублікує!
                    </p>

                </div>
            `;

            return;
        }

        postsContainer.innerHTML =
            posts.map((post, index) => `

                <article
                    class="post latest-post-item"
                    data-post-id="${post.id}"
                    style="${index >= 3 ? "display:none;" : ""}"
                >

                    <div class="post-title">
                        ${escapeHtml(post.title)}
                    </div>

                    <p>
                        ${escapeHtml(post.content)}
                    </p>


                    <div class="post-meta">

                        👤 ${window.memberLinkHtml ? window.memberLinkHtml(post.username) : escapeHtml(post.username)}
                        • 📅 ${formatDate(post.created_at)}

                    </div>

                    <button
                        type="button"
                        class="like-button ${post.liked_by_me ? "liked" : ""}"
                        data-post-id="${post.id}"
                    >
                        ${post.liked_by_me ? "❤️" : "🤍"}
                        <span class="likes-count">${post.likes_count}</span>
                    </button>

                    <span class="views-count" data-post-id="${post.id}">
                        👁️ ${post.views_count}
                    </span>

                    <span class="comments-count" data-post-id="${post.id}" style="margin-left:12px;">
                        💬 ${post.comments_count || 0}
                    </span>

                </article>

            `).join("");
             const postModal =
    document.getElementById("postModal");

const closePostModal =
    document.getElementById("closePostModal");

const modalPostTitle =
    document.getElementById("modalPostTitle");

const modalPostMeta =
    document.getElementById("modalPostMeta");

const modalPostImage =
    document.getElementById("modalPostImage");

const modalPostContent =
    document.getElementById("modalPostContent");

const editPostButton =
    document.getElementById("editPostButton");

const deletePostButton =
    document.getElementById("deletePostButton");

document
    .querySelectorAll(".like-button[data-post-id]")
    .forEach(button => {

        button.addEventListener("click", () => {

            toggleLike(
                Number(button.dataset.postId),
                button
            );

        });

    });

const modalLikeButton =
    document.getElementById("modalLikeButton");

const modalViewsCount =
    document.getElementById("modalViewsCount");


if (modalLikeButton) {

    modalLikeButton.addEventListener("click", () => {

        const postId =
            Number(modalLikeButton.dataset.postId);

        if (postId) {
            toggleLike(postId, modalLikeButton);
        }

    });

}
document
    .querySelectorAll(".latest-post-item")
    .forEach(postElement => {

        postElement.addEventListener(
            "click",
            () => {

                const postId =
                    Number(
                        postElement.dataset.postId
                    );

                const post =
                    posts.find(
                        item => item.id === postId
                    );

                if (!post) return;

                const isAuthor =
    currentUser &&
    (Number(currentUser.id) === Number(post.user_id) || canManageBlog(currentUser));

editPostButton.style.display =
    isAuthor ? "block" : "none";

deletePostButton.style.display =
    isAuthor ? "block" : "none";

               deletePostButton.dataset.postId =
                   post.id;

               editPostButton.dataset.postId =
    post.id;

                modalPostTitle.textContent =
                    post.title;


                modalPostMeta.innerHTML =
                    `👤 ${window.memberLinkHtml ? window.memberLinkHtml(post.username) : escapeHtml(post.username)} • 📅 ${escapeHtml(formatDate(post.created_at))}`;


                modalPostContent.textContent =
                    post.content;


                if (post.image_url) {

                    modalPostImage.innerHTML = `
                        <img
                            src="${escapeHtml(post.image_url)}"
                            alt="${escapeHtml(post.title)}"
                        >
                    `;

                } else {

                    modalPostImage.innerHTML = "";

                }


                postModal.style.display =
                    "flex";

                loadComments(postId);
 
		
                if (modalLikeButton) {

                    modalLikeButton.dataset.postId =
                        post.id;

                    modalLikeButton.classList.toggle(
                        "liked",
                        post.liked_by_me
                    );

                    modalLikeButton.innerHTML = `
                        ${post.liked_by_me ? "❤️" : "🤍"}
                        <span class="likes-count">${post.likes_count}</span>
                    `;

                }   
                
                if (modalViewsCount) {

                    modalViewsCount.textContent =
                        `👁️ ${post.views_count}`;

                }

                registerView(post.id);             

                const addCommentButton =
                    document.getElementById("addCommentButton");

                if (addCommentButton) {

                    addCommentButton.onclick = () => {
                        addComment(postId);
                    };

                }

            }
        );

    });

// =====================================
// OPEN POST FROM URL HASH
// =====================================

const hash = window.location.hash;

if (hash.startsWith("#post-")) {

    const postId = hash.replace("#post-", "");

    const targetPost =
        document.querySelector(
            `.latest-post-item[data-post-id="${postId}"]`
        );

    if (targetPost) {

        targetPost.style.display = "block";

        targetPost.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        setTimeout(() => {

            targetPost.click();

            setTimeout(() => {

                targetPost.classList.add(
                    "hash-highlight"
                );

                setTimeout(() => {
                    targetPost.classList.remove(
                        "hash-highlight"
                    );
                }, 1800);

            }, 150);

        }, 400);

    }
}

if (closePostModal) {

    closePostModal.onclick = () => {

        postModal.style.display =
            "none";

    };

}


if (postModal) {

    postModal.addEventListener(
        "click",
        event => {

            if (event.target === postModal) {

                postModal.style.display =
                    "none";

            }

        }
    );

}


if (editPostButton) {

    console.log("🟢 EDIT BUTTON HANDLER ATTACHED");


    editPostButton.onclick = async () => {

        console.log("🟢 EDIT BUTTON CLICKED");


        const postId =
            editPostButton.dataset.postId ||
            deletePostButton.dataset.postId;

        if (!postId) return;

        const token =
            localStorage.getItem("token");

        if (!token) {
            alert("Потрібно увійти в акаунт");
            return;
        }

        const isEditing =
            editPostButton.dataset.editing === "true";


        // =====================================
        // START EDITING
        // =====================================

        if (!isEditing) {

            const post =
                posts.find(
                    item =>
                        Number(item.id) === Number(postId)
                );

            if (!post) return;

            modalPostTitle.innerHTML = `
                <input
                    id="editPostTitle"
                    type="text"
                    value="${escapeHtml(post.title)}"
                    maxlength="200"
                >
            `;

            modalPostContent.innerHTML = `
                <textarea
                    id="editPostContent"
                    rows="10"
                >${escapeHtml(post.content)}</textarea>
            `;

            editPostButton.dataset.postId =
                post.id;

            editPostButton.dataset.editing =
                "true";

            editPostButton.textContent =
                "💾 Зберегти";

            return;
        }


        // =====================================
        // SAVE EDIT
        // =====================================

        const titleInput =
            document.getElementById("editPostTitle");

        const contentInput =
            document.getElementById("editPostContent");

        if (!titleInput || !contentInput) return;


        const title =
            titleInput.value.trim();

        const content =
            contentInput.value.trim();


        if (!title || !content) {

            alert(
                "Заголовок і текст не можуть бути порожніми"
            );

            return;
        }


        try {

            editPostButton.disabled = true;

            editPostButton.textContent =
                "⏳ Збереження...";


            console.log(
                "✏️ Updating post:",
                postId
            );


            const response =
                await fetch(
                    `/api/posts/${postId}`,
                    {
                        method: "PUT",

                        headers: {
                            "Content-Type":
                                "application/json",

                            "Authorization":
                                `Bearer ${token}`
                        },

                        body: JSON.stringify({
                            title,
                            content
                        })
                    }
                );


            const data =
                await response.json();


            if (!response.ok || !data.success) {

                throw new Error(
                    data.message ||
                    "Не вдалося оновити пост"
                );
            }


            console.log(
                "✅ Post updated:",
                data
            );


            editPostButton.disabled =
                false;

            editPostButton.dataset.editing =
                "false";

            editPostButton.textContent =
                "✏️ Редагувати пост";


            await loadBlogPosts();


            postModal.style.display =
                "none";


        } catch (err) {

            console.error(
                "Edit post error:",
                err
            );


            editPostButton.disabled =
                false;

            editPostButton.textContent =
                "💾 Зберегти";


            alert(
                "❌ " + err.message
            );
        }

    };

}

if (deletePostButton) {

    deletePostButton.onclick = async () => {

        const postId =
            deletePostButton.dataset.postId;

        if (!postId) return;

        const token =
    localStorage.getItem("token");


        if (!token) {
            alert("Потрібно увійти в акаунт");
            return;
        }

        try {

            const response =
                await fetch(
                    `/api/posts/${postId}`,
                    {
                        method: "DELETE",
                        headers: {
                            "Authorization":
                                `Bearer ${token}`
                        }
                    }
                );

            const data =
                await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message ||
                    "Не вдалося видалити пост"
                );

            }

            postModal.style.display =
                "none";

            await loadBlogPosts();

        } catch (err) {

            console.error(
                "Delete post error:",
                err
            );

            alert(
                "❌ " + err.message
            );

        }

    };

}

        const latestPostsToggle =
            document.getElementById("latestPostsToggle");

        if (latestPostsToggle) {

            latestPostsToggle.onclick = () => {

                const hiddenPosts =
                    document.querySelectorAll(
                        ".latest-post-item:nth-child(n+4)"
                    );

                const isExpanded =
                    [...hiddenPosts].some(
                        post => post.style.display !== "none"
                    );

                hiddenPosts.forEach(post => {

                    post.style.display =
                        isExpanded ? "none" : "block";

                });

                latestPostsToggle.title =
                    isExpanded
                    ? "Показати всі пости"
                    : "Сховати додаткові пости";

            };

        }

    } catch (err) {

        console.error(
            "Blog posts error:",
            err
        );

        postsContainer.innerHTML = `
            <div class="post">

                <div class="post-title">
                    ⚠️ Не вдалося завантажити пости
                </div>

                <p>
                    Спробуй оновити сторінку.
                </p>

            </div>
        `;

    }
}

function hasViewedInSession(postId) {

    const viewed =
        JSON.parse(
            sessionStorage.getItem("den1mten_viewed_posts") || "[]"
        );

    return viewed.includes(postId);

}


function markViewedInSession(postId) {

    const viewed =
        JSON.parse(
            sessionStorage.getItem("den1mten_viewed_posts") || "[]"
        );

    if (!viewed.includes(postId)) {

        viewed.push(postId);

        sessionStorage.setItem(
            "den1mten_viewed_posts",
            JSON.stringify(viewed)
        );

    }

}


async function registerView(postId) {

    if (hasViewedInSession(postId)) {
        return;
    }

    try {

        const response =
            await fetch(
                `/api/posts/${postId}/view`,
                { method: "POST" }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {
            return;
        }

        markViewedInSession(postId);

        if (modalViewsCount) {

            modalViewsCount.textContent =
                `👁️ ${data.views_count}`;

        }

        const cardViewsElement =
            document.querySelector(
                `.views-count[data-post-id="${postId}"]`
            );

        if (cardViewsElement) {

            cardViewsElement.textContent =
                `👁️ ${data.views_count}`;

        }

    } catch (err) {

        console.error("Register view error:", err);

    }

}
async function toggleLike(postId, buttonElement) {

    const token =
        localStorage.getItem("token");

    if (!token) {
        alert("Потрібно увійти в акаунт");
        return;
    }

    try {

        buttonElement.disabled = true;

        const response =
            await fetch(
                `/api/posts/${postId}/like`,
                {
                    method: "POST",

                    headers: {
                        "Authorization":
                            `Bearer ${token}`
                    }
                }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                "Не вдалося оновити лайк"
            );
        }

        buttonElement.classList.toggle(
            "liked",
            data.liked
        );

        buttonElement.querySelector(".likes-count").textContent =
            data.likes_count;

        buttonElement.innerHTML = `
            ${data.liked ? "❤️" : "🤍"}
            <span class="likes-count">${data.likes_count}</span>
        `;

        document
            .querySelectorAll(`.like-button[data-post-id="${postId}"]`)
            .forEach(button => {

                button.classList.toggle("liked", data.liked);

                button.innerHTML = `
                    ${data.liked ? "❤️" : "🤍"}
                    <span class="likes-count">${data.likes_count}</span>
                `;

            });

        if (
            modalLikeButton &&
            modalLikeButton.dataset.postId === String(postId)
        ) {

            modalLikeButton.classList.toggle("liked", data.liked);

            modalLikeButton.innerHTML = `
                ${data.liked ? "❤️" : "🤍"}
                <span class="likes-count">${data.likes_count}</span>
            `;

        }

    } catch (err) {

        console.error("Toggle like error:", err);

        alert(err.message);

    } finally {

        buttonElement.disabled = false;

    }

}
async function loadComments(postId) {

    const commentsList =
        document.getElementById("commentsList");

    if (!commentsList) return;

    commentsList.innerHTML =
        "Завантаження коментарів...";

    try {

        const response =
            await fetch(
                `/api/posts/${postId}/comments`
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                "Не вдалося завантажити коментарі"
            );
        }

        const comments =
            data.comments;

          // оновлюємо лічильник коментарів у списку Latest Posts
          const countBadge = document.querySelector('.comments-count[data-post-id="' + postId + '"]');
          if (countBadge) countBadge.textContent = "💬 " + comments.length;

        if (!comments.length) {

            commentsList.innerHTML =
                "<p>Поки що немає коментарів.</p>";

            return;
        }

                commentsList.innerHTML =
            comments.map(comment => {

                const isCommentAuthor =
                    currentUser &&
                    (Number(currentUser.id) === Number(comment.user_id) || canManageBlog(currentUser));

                return `
                    <div class="comment-item" data-comment-id="${comment.id}">
                        <div class="comment-meta">
                            👤 ${window.memberLinkHtml ? window.memberLinkHtml(comment.username) : escapeHtml(comment.username)}
                            • 📅 ${formatDate(comment.created_at)}
                            ${isCommentAuthor ? `
                                <span class="comment-actions">
                                    <button type="button" class="comment-edit" data-comment-id="${comment.id}">✏️</button>
                                    <button type="button" class="comment-delete" data-comment-id="${comment.id}">🗑️</button>
                                </span>
                            ` : ""}
                        </div>
                        <div class="comment-text">${escapeHtml(comment.content)}</div>
                    </div>
                `;

            }).join("");

        commentsList
            .querySelectorAll(".comment-edit")
            .forEach(button => {

                button.addEventListener("click", () => {
                    startEditComment(
                        button.dataset.commentId,
                        postId
                    );
                });

            });

        commentsList
            .querySelectorAll(".comment-delete")
            .forEach(button => {

                button.addEventListener("click", () => {
                    deleteComment(
                        button.dataset.commentId,
                        postId
                    );
                });

            });

    } catch (err) {

        console.error("Load comments error:", err);

        commentsList.innerHTML =
            "<p>⚠️ Не вдалося завантажити коментарі.</p>";

    }

}

function startEditComment(commentId, postId) {

    const commentItem =
        document.querySelector(
            `.comment-item[data-comment-id="${commentId}"]`
        );

    if (!commentItem) return;

    const textElement =
        commentItem.querySelector(".comment-text");

    const currentText =
        textElement.textContent;

    textElement.innerHTML = `
        <textarea
            class="comment-edit-input"
            rows="2"
        >${escapeHtml(currentText)}</textarea>

        <div class="comment-edit-actions">
            <button type="button" class="comment-save-edit">💾 Зберегти</button>
            <button type="button" class="comment-cancel-edit">✖ Скасувати</button>
        </div>
    `;

    textElement
        .querySelector(".comment-save-edit")
        .addEventListener("click", () => {
            saveEditComment(commentId, postId);
        });

    textElement
        .querySelector(".comment-cancel-edit")
        .addEventListener("click", () => {
            loadComments(postId);
        });

}


async function saveEditComment(commentId, postId) {

    const textarea =
        document.querySelector(
            `.comment-item[data-comment-id="${commentId}"] .comment-edit-input`
        );

    if (!textarea) return;

    const content =
        textarea.value.trim();

    if (!content) return;

    const token =
        localStorage.getItem("token");

    if (!token) {
        alert("Потрібно увійти в акаунт");
        return;
    }

    try {

        const response =
            await fetch(
                `/api/comments/${commentId}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type":
                            "application/json",

                        "Authorization":
                            `Bearer ${token}`
                    },

                    body: JSON.stringify({ content })
                }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                "Не вдалося зберегти коментар"
            );
        }

        loadComments(postId);

    } catch (err) {

        console.error("Edit comment error:", err);

        alert(err.message);

    }

}


async function deleteComment(commentId, postId) {

    if (!confirm("Видалити цей коментар?")) return;

    const token =
        localStorage.getItem("token");

    if (!token) {
        alert("Потрібно увійти в акаунт");
        return;
    }

    try {

        const response =
            await fetch(
                `/api/comments/${commentId}`,
                {
                    method: "DELETE",

                    headers: {
                        "Authorization":
                            `Bearer ${token}`
                    }
                }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                "Не вдалося видалити коментар"
            );
        }

        loadComments(postId);

    } catch (err) {

        console.error("Delete comment error:", err);

        alert(err.message);

    }

}
async function addComment(postId) {

    const commentInput =
        document.getElementById("commentInput");

    const addCommentButton =
        document.getElementById("addCommentButton");

    if (!commentInput) return;

    const token =
        localStorage.getItem("token");

    if (!token) {
        alert("Потрібно увійти в акаунт");
        return;
    }

    const content =
        commentInput.value.trim();

    if (!content) return;

    try {

        addCommentButton.disabled = true;

        const response =
            await fetch(
                `/api/posts/${postId}/comments`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json",

                        "Authorization":
                            `Bearer ${token}`
                    },

                    body: JSON.stringify({ content })
                }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                "Не вдалося додати коментар"
            );
        }

        commentInput.value = "";

        loadComments(postId);

    } catch (err) {

        console.error("Add comment error:", err);

        alert(err.message);

    } finally {

        addCommentButton.disabled = false;

    }

}
function escapeHtml(value) {

    const div =
        document.createElement("div");

    div.textContent =
        value ?? "";

    return div.innerHTML;
}


function formatDate(date) {

    return new Date(date).toLocaleString(
        "uk-UA",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    );
}

// =====================================
// CREATE POST
// =====================================

const createPostForm =
    document.getElementById("createPostForm");

const createPostSection =
    document.getElementById("createPostSection");

const createPostMessage =
    document.getElementById("createPostMessage");


function updateCreatePostVisibility() {

    if (!createPostSection) return;

    const token =
        localStorage.getItem("token");

    if (token) {

        createPostSection.style.display = "block";

    } else {

        createPostSection.style.display = "none";

    }

}


updateCreatePostVisibility();

setInterval(
    updateCreatePostVisibility,
    500
);

window.addEventListener(
    "authChanged",
    updateCreatePostVisibility
);

window.addEventListener(
    "storage",
    updateCreatePostVisibility
);


if (createPostForm) {

    createPostForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            const title =
                document.getElementById("postTitle")
                    .value
                    .trim();

            const content =
                document.getElementById("postContent")
                    .value
                    .trim();

            const imageInput =
                document.getElementById("postImage");

            const imageFile =
                imageInput?.files[0] || null;


            if (!title || !content) {

                createPostMessage.textContent =
                    "Заповни заголовок і текст поста.";

                return;

            }


            const currentToken =
                localStorage.getItem("token");


            if (!currentToken) {

                createPostMessage.textContent =
                    "Спочатку потрібно увійти в акаунт.";

                return;

            }


            try {

                createPostMessage.textContent =
                    "Публікуємо...";


                const formData =
                    new FormData();

                formData.append(
                    "title",
                    title
                );

                formData.append(
                    "content",
                    content
                );


                if (imageFile) {

                    formData.append(
                        "image",
                        imageFile
                    );

                }

console.log("🖼️ IMAGE FILE:", imageFile);
console.log("📦 FORMDATA:");

for (const [key, value] of formData.entries()) {
    console.log(
        key,
        value instanceof File
            ? `FILE: ${value.name}`
            : value
    );
}

                const response =
                    await fetch(
                        "/api/posts",
                        {

                            method: "POST",

                            headers: {

                                "Authorization":
                                    `Bearer ${currentToken}`

                            },

                            body: formData

                        }
                    );


                const data =
                    await response.json();


                if (
                    !response.ok ||
                    !data.success
                ) {

                    throw new Error(
                        data.message ||
                        "Не вдалося створити пост"
                    );

                }


                createPostMessage.textContent =
                    "✅ Пост опубліковано!";


                createPostForm.reset();


                await loadBlogPosts();


            } catch (err) {

                console.error(
                    "Create post error:",
                    err
                );

                createPostMessage.textContent =
                    "❌ " + err.message;

            }

        }
    );
}

// =====================================
// COMMUNITY CHAT
// =====================================

async function editChatMessage(messageId) {

    const token =
        localStorage.getItem("token");

    if (!token) {
        if (chatStatus) {
            chatStatus.textContent =
                "🔒 Потрібен вхід в акаунт.";
        }
        return;
    }

    const messageElement =
        document.querySelector(
            `.message[data-message-id="${messageId}"]`
        );

    if (!messageElement) return;

    const textElement =
        messageElement.querySelector(".message-text");

    const currentContent =
        textElement
            ? textElement.textContent.trim()
            : "";

    const newContent =
        prompt(
            "Редагувати повідомлення:",
            currentContent
        );

    if (newContent === null) return;

    const content =
        newContent.trim();

    if (!content) {
        alert("Повідомлення не може бути порожнім.");
        return;
    }

    try {

        const response =
            await fetch(
                `/api/chat/${messageId}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type":
                            "application/json",

                        "Authorization":
                            `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        content
                    })
                }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message ||
                "Не вдалося змінити повідомлення"
            );
        }

        await loadChatMessages();

    } catch (err) {

        console.error(
            "Chat edit error:",
            err
        );

        if (chatStatus) {
            chatStatus.textContent =
                `⚠️ ${err.message}`;
        }
    }
}


async function deleteChatMessage(messageId) {

    const token =
        localStorage.getItem("token");

    if (!token) {
        if (chatStatus) {
            chatStatus.textContent =
                "🔒 Потрібен вхід в акаунт.";
        }
        return;
    }

    const confirmed =
        confirm(
            "Видалити це повідомлення?"
        );

    if (!confirmed) return;

    try {

        const response =
            await fetch(
                `/api/chat/${messageId}`,
                {
                    method: "DELETE",

                    headers: {
                        "Authorization":
                            `Bearer ${token}`
                    }
                }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message ||
                "Не вдалося видалити повідомлення"
            );
        }

        await loadChatMessages();

    } catch (err) {

        console.error(
            "Chat delete error:",
            err
        );

        if (chatStatus) {
            chatStatus.textContent =
                `⚠️ ${err.message}`;
        }
    }
}


async function loadChatMessages() {

    const chatMessages =
        document.getElementById("chatMessages");

    if (!chatMessages) return;

    try {

        const response =
            await fetch("/api/chat");

        const data =
            await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                "Failed to load chat"
            );

        }

        const messages =
            data.messages || [];

        messages.reverse();

        if (!messages.length) {

            chatMessages.innerHTML = `
                <div class="message">

                    <div class="message-text">
                        Поки що тут тихо 🌌
                    </div>

                </div>
            `;

            return;
        }

        const isAdmin =
            canManageBlog(currentUser);

        chatMessages.innerHTML =
            messages.map(message => `

                <div
                    class="message"
                    data-message-id="${message.id}"
                >

                    <div class="message-author">
                        ${typeof window.memberLinkHtml === "function"
                            ? window.memberLinkHtml(message.username)
                            : `<a class="member-link" data-member="${escapeHtml(message.username)}" href="/member.html?u=${encodeURIComponent(message.username || "")}">${escapeHtml(message.username)}</a>`}
                    </div>

                    <div class="message-text">${escapeHtml(message.content.trim())}</div>

                    <div class="message-time">
                        ${formatDate(message.created_at)}
                    </div>

                    ${isAdmin ? `
                        <div class="chat-admin-actions">

                            <button
                                type="button"
                                class="chat-edit-button"
                                data-message-id="${message.id}"
                                title="Редагувати"
                            >
                                ✏️ Редагувати
                            </button>

                            <button
                                type="button"
                                class="chat-delete-button"
                                data-message-id="${message.id}"
                                title="Видалити"
                            >
                                🗑️ Видалити
                            </button>

                        </div>
                    ` : ""}

                </div>

            `).join("");

        if (isAdmin) {

            chatMessages
                .querySelectorAll(".chat-edit-button")
                .forEach(button => {

                    button.addEventListener(
                        "click",
                        () => {
                            editChatMessage(
                                button.dataset.messageId
                            );
                        }
                    );

                });

            chatMessages
                .querySelectorAll(".chat-delete-button")
                .forEach(button => {

                    button.addEventListener(
                        "click",
                        () => {
                            deleteChatMessage(
                                button.dataset.messageId
                            );
                        }
                    );

                });

        }

        if (!chatMessages.dataset.memberClickBound) {
            chatMessages.dataset.memberClickBound = "1";
            chatMessages.addEventListener("click", function (event) {
                const authorEl = event.target.closest(".message-author, .member-link, [data-member]");
                if (!authorEl || !chatMessages.contains(authorEl)) return;
                if (event.target.closest("button")) return;
                const username = (
                    authorEl.getAttribute("data-member") ||
                    authorEl.textContent ||
                    ""
                ).trim();
                if (!username) return;
                event.preventDefault();
                event.stopPropagation();
                if (typeof window.openMemberProfileModal === "function") {
                    window.openMemberProfileModal(username);
                } else {
                    window.location.href = "/member.html?u=" + encodeURIComponent(username);
                }
            });
        }
        chatMessages.scrollTop = 0;

    } catch (err) {

        console.error(
            "Chat load error:",
            err
        );

        chatMessages.innerHTML = `
            <div class="message">

                <div class="message-text">
                    ⚠️ Не вдалося завантажити чат
                </div>

            </div>
        `;

    }

}

// =====================================
// SEND CHAT MESSAGE
// =====================================

const chatForm =
    document.getElementById("chatForm");

const chatInput =
    document.getElementById("chatInput");


const chatStatus =
    document.getElementById("chatMessage");


if (chatForm) {

    chatForm.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            const content =
                chatInput.value.trim();

            if (!content) return;


            const token =
                localStorage.getItem("token");


            if (!token) {

                chatStatus.textContent =
                    "🔒 Увійди в акаунт, щоб писати в чат.";

                return;

            }




            try {

                const response =
                    await fetch(
                        "/api/chat",
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json",

                                "Authorization":
                                    `Bearer ${token}`
                            },

                            body: JSON.stringify({
                                content
                            })
                        }
                    );


                const data =
                    await response.json();


                if (!response.ok || !data.success) {

                    throw new Error(
                        data.message ||
                        "Message sending failed"
                    );

                }


                chatInput.value = "";

                await loadChatMessages();


            } catch (err) {

                console.error(
                    "Chat send error:",
                    err
                );


                chatStatus.textContent =
                    `⚠️ ${err.message}`;


                /*
                 * Якщо JWT протермінований,
                 * не вигадуємо новий токен.
                 * Користувач просто побачить,
                 * що потрібно авторизуватися.
                 */

            } finally {


                chatInput.focus();

            }

        }
    );

}


// =====================================
// 🎥 CONFERENCE MANAGEMENT
// =====================================

async function deleteConference(conferenceId) {

    const token =
        localStorage.getItem("token");

    if (!token) {
        alert("Потрібно увійти в акаунт.");
        return;
    }

    if (
        !currentUser ||
        !canManageBlog(currentUser)
    ) {
        alert("Недостатньо прав.");
        return;
    }

    if (!confirm("Видалити цю конференцію?")) {
        return;
    }

    try {

        const response =
            await fetch(
                `/api/conferences/${conferenceId}`,
                {
                    method: "DELETE",

                    headers: {
                        "Authorization":
                            `Bearer ${token}`
                    }
                }
            );

        const data =
            await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message ||
                "Не вдалося видалити конференцію"
            );
        }

        if (window.blogConference) {

            try {
                window.blogConference.dispose();
            } catch (err) {
                console.warn(
                    "Failed to dispose conference:",
                    err
                );
            }

            window.blogConference = null;
        }

        const conferenceContainer =
            document.getElementById(
                "jitsiConference"
            );

        if (conferenceContainer) {
            conferenceContainer.style.display =
                "none";
            conferenceContainer.innerHTML = "";
        }

        const conferenceStatus =
            document.getElementById(
                "conferenceStatus"
            );

        if (conferenceStatus) {
            conferenceStatus.textContent =
                "✅ Конференцію видалено.";
        }

        await loadConferences();

    } catch (err) {

        console.error(
            "Delete conference error:",
            err
        );

        alert(
            err.message ||
            "Не вдалося видалити конференцію."
        );

    }

}


async function loadConferences() {

    const conferenceList =
        document.getElementById("conferenceList");

    if (!conferenceList || !currentUser) {
        return;
    }

    try {

        const token =
            localStorage.getItem("token");

        const response = await fetch(
            "/api/conferences",
            {
                headers: {
                    Authorization:
                        `Bearer ${token}`
                }
            }
        );

        const data =
            await response.json();

        if (
            !response.ok ||
            !data.success
        ) {
            throw new Error(
                data.message ||
                "Не вдалося завантажити конференції"
            );
        }

        conferenceList.innerHTML = "";

        if (
            !data.conferences ||
            data.conferences.length === 0
        ) {

            conferenceList.innerHTML = `
                <p style="opacity:0.7;">
                    ℹ️ Активних конференцій зараз немає.
                </p>
            `;

            return;
        }

        data.conferences.forEach(function (conference) {

            const item =
                document.createElement("div");

            item.style.cssText = `
                padding:14px;
                margin-bottom:10px;
                border-radius:12px;
                background:rgba(255,255,255,0.04);
                border:1px solid rgba(255,255,255,0.10);
            `;

            item.innerHTML = `
                <div
                    style="
                        display:flex;
                        justify-content:space-between;
                        align-items:center;
                        gap:10px;
                        flex-wrap:wrap;
                    "
                >

                    <strong>
                        🎥 ${escapeHtml(conference.name)}
                    </strong>

                    <button
                        type="button"
                        class="join-conference-btn"
                        data-room="${escapeHtml(conference.room_name)}"
                    >
                        ▶️ Приєднатися
                    </button>

                    ${canManageBlog(currentUser) ? `
                        <button
                            type="button"
                            class="delete-conference-btn"
                            data-conference-id="${conference.id}"
                        >
                            🗑️ Видалити
                        </button>
                    ` : ""}

                </div>
            `;

            conferenceList.appendChild(item);

        });

        document
            .querySelectorAll(".delete-conference-btn")
            .forEach(function (button) {

                button.addEventListener(
                    "click",
                    function () {

                        const conferenceId =
                            Number(
                                button.dataset.conferenceId
                            );

                        deleteConference(
                            conferenceId
                        );

                    }
                );

            });


        document
            .querySelectorAll(".join-conference-btn")
            .forEach(function (button) {

                button.addEventListener(
                    "click",
                    function () {

                        const roomName =
                            button.dataset.room;

                        openConference(roomName);

                    }
                );

            });

    } catch (err) {

        console.error(
            "loadConferences error:",
            err
        );

        conferenceList.innerHTML = `
            <p style="opacity:0.8;">
                ⚠️ Не вдалося завантажити конференції.
            </p>
        `;

    }

}


async function createConference() {

    const input =
        document.getElementById(
            "conferenceNameInput"
        );

    const button =
        document.getElementById(
            "createConferenceBtn"
        );

    if (!input || !button) {
        return;
    }

    const name =
        input.value.trim();

    if (!name) {

        alert(
            "Введи назву конференції."
        );

        input.focus();

        return;
    }

    try {

        button.disabled = true;

        button.textContent =
            "⏳ Створення...";

        const token =
            localStorage.getItem("token");

        const response = await fetch(
            "/api/conferences",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json",

                    Authorization:
                        `Bearer ${token}`
                },

                body: JSON.stringify({
                    name: name
                })
            }
        );

        const data =
            await response.json();

        if (
            !response.ok ||
            !data.success
        ) {

            throw new Error(
                data.message ||
                "Не вдалося створити конференцію"
            );

        }

        input.value = "";

        await loadConferences();

        openConference(
            data.conference.room_name
        );

    } catch (err) {

        console.error(
            "createConference error:",
            err
        );

        alert(
            err.message ||
            "Не вдалося створити конференцію."
        );

    } finally {

        button.disabled = false;

        button.textContent =
            "➕ Створити конференцію";

    }

}


function openConference(roomName) {

    const conferenceStatus =
        document.getElementById(
            "conferenceStatus"
        );

    const conferenceContainer =
        document.getElementById(
            "jitsiConference"
        );

    if (
        !conferenceStatus ||
        !conferenceContainer ||
        !roomName
    ) {
        return;
    }

    if (
        typeof JitsiMeetExternalAPI ===
        "undefined"
    ) {

        conferenceStatus.textContent =
            "⚠️ Jitsi ще не завантажився.";

        return;
    }

    if (window.blogConference) {

        try {
            window.blogConference.dispose();
        } catch (err) {
            console.warn(
                "Failed to dispose previous conference:",
                err
            );
        }

        window.blogConference = null;
    }

    conferenceStatus.textContent =
        "✅ Підключення до конференції...";

    conferenceContainer.style.display =
        "block";

    window.blogConference =
        new JitsiMeetExternalAPI(
            "meet.jit.si",
            {
                roomName: roomName,
                width: "100%",
                height: 650,
                parentNode:
                    conferenceContainer,
                lang: "uk"
            }
        );

}


function initializeConferenceManagement() {

    const adminPanel =
        document.getElementById(
            "conferenceAdmin"
        );

    const createButton =
        document.getElementById(
            "createConferenceBtn"
        );

    if (!currentUser) {
        return;
    }

    if (
        canManageBlog(currentUser) &&
        adminPanel
    ) {

        adminPanel.style.display =
            "block";

    }

    if (createButton) {

        createButton.addEventListener(
            "click",
            createConference
        );

    }

    loadConferences();

}

// =====================================
// 🎥 BLOG ONLINE CONFERENCE
// =====================================

async function initializeConference() {

    const conferenceSection =
        document.getElementById("conferenceSection");

    const conferenceStatus =
        document.getElementById("conferenceStatus");

    const conferenceContainer =
        document.getElementById("jitsiConference");

    if (
        !conferenceSection ||
        !conferenceStatus ||
        !conferenceContainer
    ) {
        return;
    }

    if (!currentUser) {

        conferenceStatus.textContent =
            "🔒 Увійди в акаунт, щоб приєднатися до конференції.";

        return;
    }

    if (
        typeof JitsiMeetExternalAPI ===
        "undefined"
    ) {

        conferenceStatus.textContent =
            "⚠️ Не вдалося завантажити конференцію.";

        return;
    }

    try {

        conferenceStatus.textContent =
            "🔄 Завантаження активної конференції...";

        const token =
            localStorage.getItem("token");

        const response = await fetch(
            "/api/conferences",
            {
                headers: {
                    Authorization:
                        `Bearer ${token}`
                }
            }
        );

        const data =
            await response.json();

        if (
            !response.ok ||
            !data.success
        ) {

            throw new Error(
                data.message ||
                "Не вдалося отримати конференції"
            );

        }

        if (
            !data.conferences ||
            data.conferences.length === 0
        ) {

            conferenceStatus.textContent =
                "ℹ️ Зараз немає активної конференції.";

            conferenceContainer.style.display =
                "none";

            return;
        }

        const conference =
            data.conferences[0];

        conferenceStatus.textContent =
            `🎥 ${conference.name} — підключення...`;

        conferenceContainer.style.display =
            "block";

        const domain =
            "meet.jit.si";

        const options = {

            roomName:
                conference.room_name,

            width:
                "100%",

            height:
                650,

            parentNode:
                conferenceContainer,

            lang:
                "uk"
        };

        window.blogConference =
            new JitsiMeetExternalAPI(
                domain,
                options
            );

    } catch (err) {

        console.error(
            "Conference initialization error:",
            err
        );

        conferenceStatus.textContent =
            "⚠️ Не вдалося завантажити конференцію.";

        conferenceContainer.style.display =
            "none";
    }

}


// =====================================
// ⚽ PENALTY SHOOTOUT
// =====================================

function initializePenaltyGame() {

    const scoreElement =
        document.getElementById("penaltyScore");

    const shotElement =
        document.getElementById("penaltyShot");

    const keeperElement =
        document.getElementById("penaltyKeeper");

    const ballElement =
        document.getElementById("penaltyBall");

    const messageElement =
        document.getElementById("penaltyMessage");

    const restartButton =
        document.getElementById("penaltyRestart");

    const targetButtons =
        document.querySelectorAll(".penalty-target");

    if (
        !scoreElement ||
        !shotElement ||
        !keeperElement ||
        !ballElement ||
        !messageElement ||
        !restartButton ||
        !targetButtons.length
    ) {
        return;
    }

    const directions = [
        "left",
        "center",
        "right",
        "low-left",
        "low-center",
        "low-right"
    ];

    let score = 0;
    let shot = 1;
    let locked = false;

    function getPosition(direction) {

        const positions = {
            "left": {
                left: "22%",
                bottom: "142px",
                tilt: "-28deg"
            },
            "center": {
                left: "50%",
                bottom: "146px",
                tilt: "0deg"
            },
            "right": {
                left: "78%",
                bottom: "142px",
                tilt: "28deg"
            },
            "low-left": {
                left: "22%",
                bottom: "96px",
                tilt: "-45deg"
            },
            "low-center": {
                left: "50%",
                bottom: "94px",
                tilt: "0deg"
            },
            "low-right": {
                left: "78%",
                bottom: "96px",
                tilt: "45deg"
            }
        };

        return positions[direction];
    }

    function moveKeeper(direction) {
        const position = getPosition(direction);
        keeperElement.style.left = position.left;
        keeperElement.style.bottom = position.bottom;
        keeperElement.style.transform = "translateX(-50%) rotate(" + position.tilt + ") scale(1.12)";
    }

    function moveBall(direction) {

        const position =
            getPosition(direction);

        ballElement.style.left =
            position.left;

        ballElement.style.bottom =
            position.bottom;

        ballElement.style.transform =
            "translateX(-50%) scale(1.15)";
    }

    function resetBall() {

        ballElement.style.left =
            "50%";

        ballElement.style.bottom =
            "18px";

        ballElement.style.transform =
            "translateX(-50%) scale(1)";
    }

    function resetKeeper() {
        keeperElement.style.left = "50%";
        keeperElement.style.bottom = "112px";
        keeperElement.style.transform = "translateX(-50%) rotate(0deg) scale(1)";
    }

    function finishGame() {

        locked = true;

        targetButtons.forEach(button => {
            button.disabled = true;
        });

        restartButton.style.display =
            "block";

        messageElement.textContent =
            `🏁 Серія завершена! Результат: ${score}/5`;
    }

    function shoot(playerDirection) {

        if (locked) {
            return;
        }

        locked = true;

        targetButtons.forEach(button => {
            button.disabled = true;
        });

        const keeperDirection =
            directions[
                Math.floor(
                    Math.random() *
                    directions.length
                )
            ];

        moveKeeper(keeperDirection);
        moveBall(playerDirection);

        const isGoal =
            playerDirection !== keeperDirection;

        setTimeout(() => {

            if (isGoal) {

                score++;

                scoreElement.textContent =
                    String(score);

                messageElement.textContent =
                    "⚽ ГОЛ! Красиво забито!";

            } else {

                messageElement.textContent =
                    "🧤 СЕЙВ! Воротар вгадав напрямок.";

            }

        }, 450);

        setTimeout(() => {

            if (shot >= 5) {

                finishGame();
                return;
            }

            shot++;

            shotElement.textContent =
                String(shot);

            resetBall();
            resetKeeper();

            messageElement.textContent =
                "Обери напрямок удару";

            targetButtons.forEach(button => {
                button.disabled = false;
            });

            locked = false;

        }, 1100);
    }

    targetButtons.forEach(button => {

        button.addEventListener(
            "click",
            () => {

                shoot(
                    (button.dataset.target || button.dataset.direction)
                );

            }
        );

    });

    restartButton.addEventListener(
        "click",
        () => {

            score = 0;
            shot = 1;
            locked = false;

            scoreElement.textContent =
                "0";

            shotElement.textContent =
                "1";

            messageElement.textContent =
                "Обери напрямок удару";

            restartButton.style.display =
                "none";

            resetBall();
            resetKeeper();

            targetButtons.forEach(button => {
                button.disabled = false;
            });

        }
    );

    resetBall();
    resetKeeper();
}


async function initializeBlog() {
    try { initializePenaltyGame(); } catch (e) { console.error("penalty:", e); }
    try { await loadCurrentUser(); } catch (e) { console.error("user:", e); }
    try { await loadChatMessages(); } catch (e) { console.error("chat:", e); }
    try { initializeConferenceManagement(); } catch (e) { console.error("conf:", e); }
    try { await loadBlogPosts(); } catch (e) { console.error("posts:", e); }
}

initializeBlog();
