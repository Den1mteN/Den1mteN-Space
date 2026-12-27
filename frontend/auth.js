// ============================================
// DEN1MTEN SPACE AUTH SYSTEM
// ============================================

// ---------- ELEMENTS ----------

const loginOpen = document.getElementById("loginOpen");
const loginModal = document.getElementById("loginModal");
const closeLogin = document.getElementById("closeLogin");
const loginBtn = document.getElementById("loginBtn");
const registerOpen = document.getElementById("registerOpen");
const registerModal = document.getElementById("registerModal");
const closeRegister = document.getElementById("closeRegister");
const registerBtn = document.getElementById("registerBtn");

// ---------- OPEN LOGIN ----------

if (loginOpen) {

    loginOpen.onclick = () => {

        loginModal.style.display = "flex";

    };

}

// ---------- OPEN REGISTER ----------

if (registerOpen) {

    registerOpen.onclick = () => {

        registerModal.style.display = "flex";

    };

}


// ---------- CLOSE LOGIN ----------

if (closeLogin) {

    closeLogin.onclick = () => {

        loginModal.style.display = "none";

    };

}

window.addEventListener("click", (e) => {

    if (e.target === loginModal) {

        loginModal.style.display = "none";

    }

});

window.addEventListener("keydown", (e) => {

    if (e.key === "Escape") {

        loginModal.style.display = "none";

    }

});

// ============================================
// LOGIN
// ============================================

async function login() {

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    try {

        const response = await fetch("/api/login", {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                email,
                password

            })

        });

        const data = await response.json();

        if (!data.success) {

            alert(data.message);

            return;

        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("username", data.user.username);
        localStorage.setItem("email", data.user.email);

        window.dispatchEvent(new Event("authChanged"));

        loginModal.style.display = "none";

        updateUserPanel();

    }

    catch (err) {

        console.error(err);

        alert("Server unavailable");

    }

}

if (loginBtn) {

    loginBtn.onclick = login;

}

async function register() {

    const username = document.getElementById("registerUsername").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {

        const response = await fetch("/api/register", {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                username,
                email,
                password

            })

        });

        const data = await response.json();

        if (!data.success) {

            alert(data.message);

            return;

        }

        alert("Account created successfully!");

        registerModal.style.display = "none";

    }

    catch (err) {

        console.error(err);

        alert("Server unavailable");

    }

}

if (registerBtn) {

    registerBtn.onclick = register;

}

// ============================================
// USER PANEL
// ============================================

function isJwtExpired(token) {
    if (!token || typeof token !== "string") return true;
    const parts = token.split(".");
    if (parts.length < 2) return true;
    try {
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(base64));
        if (payload.exp && payload.exp * 1000 <= Date.now()) return true;
        return false;
    } catch (e) {
        return true;
    }
}

function updateUserPanel() {

    let token = localStorage.getItem("token");

    if (token && isJwtExpired(token)) {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("email");
        token = null;
    }

    const username = localStorage.getItem("username");

    const panel = document.getElementById("userPanel");

    if (!panel) return;

    // -----------------------
    // NOT LOGGED
    // -----------------------

    if (!token || !username) {

        panel.innerHTML = `
            <button id="loginOpen">
                👤 Login
            </button>
        `;

        document
            .getElementById("loginOpen")
            .onclick = () => {

                loginModal.style.display = "flex";

            };

        return;

    }

    // -----------------------
    // LOGGED
    // -----------------------

    panel.innerHTML = `
        <button id="profileButton">
            👤 <span class="profile-username">${username}</span>
        </button>

        <div id="profileMenuContainer"></div>
    `;

    console.log("Перед renderProfileMenu");
    console.log(typeof renderProfileMenu);

    renderProfileMenu(username);

}

// ============================================
// LOGOUT
// ============================================

function logout() {

    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("email");

    updateUserPanel();

}

// ---------- START ----------

document.addEventListener("DOMContentLoaded", () => {

    updateUserPanel();

});

// Повідомлення, якщо сесія закінчилась (див. /js/session.js)
document.addEventListener("DOMContentLoaded", () => {
    if (sessionStorage.getItem("sessionExpired")) {
        sessionStorage.removeItem("sessionExpired");
        alert("Сесія закінчилась, увійди знову 🙂");
        if (loginModal) loginModal.style.display = "flex";
    }
});

// Авто-відкриття модального вікна входу за ?login=1 або #login
window.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("login") === "1" || window.location.hash === "#login") {
        const modal = document.getElementById("loginModal");
        if (modal) modal.style.display = "flex";
    }
});
