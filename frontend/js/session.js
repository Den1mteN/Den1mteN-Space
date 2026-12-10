(function () {
    const originalFetch = window.fetch;

    function isTokenExpired(token) {
        if (!token || typeof token !== "string") return true;
        const parts = token.split(".");
        if (parts.length < 2) return true;
        try {
            const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
            const payload = JSON.parse(atob(base64));
            if (payload.exp && payload.exp * 1000 <= Date.now()) return true;
            return false;
        } catch (err) {
            return true;
        }
    }

    function clearAuthStorage() {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("email");
    }

    const existingToken = localStorage.getItem("token");
    if (existingToken && isTokenExpired(existingToken)) {
        clearAuthStorage();
        sessionStorage.setItem("sessionExpired", "1");
    }

    function handleSessionExpired() {
        if (window.__sessionExpiredHandled) return;
        window.__sessionExpiredHandled = true;

        clearAuthStorage();
        sessionStorage.setItem("sessionExpired", "1");

        if (typeof window.updateUserPanel === "function") {
            window.updateUserPanel();
        }
        window.dispatchEvent(new Event("authChanged"));

        const path = window.location.pathname;
        if (path !== "/" && path !== "/index.html") {
            window.location.assign("/");
        } else {
            sessionStorage.removeItem("sessionExpired");
            const modal = document.getElementById("loginModal");
            if (modal) modal.style.display = "flex";
        }
    }

    window.fetch = async function (input, init, ...rest) {
        const response = await originalFetch.apply(this, [input, init, ...rest]);

        if (response.status === 401) {
            const url = typeof input === "string"
                ? input
                : (input && input.url ? input.url : "");

            const isAuthEndpoint =
                url.includes("/api/login") ||
                url.includes("/api/register") ||
                url.includes("/api/account/password") ||
                url.includes("/api/account/email");

            if (!isAuthEndpoint && localStorage.getItem("token")) {
                handleSessionExpired();
            }
        }

        return response;
    };
})();
