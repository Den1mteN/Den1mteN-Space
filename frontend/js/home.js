(function () {
    function initTabSplats() {
        if (!window.__tabSplatsClickBound) {
            window.__tabSplatsClickBound = true;
            document.addEventListener("click", (e) => {
                const splat = e.target.closest && e.target.closest(".tab-splat");
                if (!splat) return;
                splat.classList.add("is-clicked");
                setTimeout(() => { splat.classList.remove("is-clicked"); }, 220);
                if (typeof window.onTabSplatClick === "function") {
                    window.onTabSplatClick(splat);
                }
            });
        }

        if (window.__splatMobileModalInit) return;
        window.__splatMobileModalInit = true;

        const backdrop = document.createElement("div");
        backdrop.className = "splat-mobile-backdrop";
        backdrop.setAttribute("role", "dialog");
        backdrop.setAttribute("aria-modal", "true");
        backdrop.setAttribute("aria-hidden", "true");
        backdrop.innerHTML =
            '<div class="splat-mobile-dialog">' +
                '<button type="button" class="splat-mobile-close" aria-label="Закрити">×</button>' +
                '<div class="splat-mobile-badge" id="splatMobileBadge"></div>' +
                '<div class="splat-mobile-text" id="splatMobileText"></div>' +
            '</div>';
        document.body.appendChild(backdrop);

        const badgeEl = document.getElementById("splatMobileBadge");
        const textEl = document.getElementById("splatMobileText");
        const closeBtn = backdrop.querySelector(".splat-mobile-close");

        const closeModal = () => {
            backdrop.classList.remove("is-open");
            backdrop.setAttribute("aria-hidden", "true");
        };

        const prevHandler = window.onTabSplatClick;
        window.onTabSplatClick = function (splat) {
            if (typeof prevHandler === "function") prevHandler(splat);
            if (window.innerWidth <= 980) {
                const m = splat.className.match(/tab-splat--(\d+)/);
                badgeEl.textContent = m ? "Клякса К" + m[1] : "Клякса";
                const span = splat.querySelector("span");
                const raw = (span ? span.textContent : splat.textContent) || "";
                textEl.textContent = raw.trim() || splat.getAttribute("data-splat-text") || splat.getAttribute("aria-label") || "";
                backdrop.setAttribute("aria-hidden", "false");
                backdrop.classList.add("is-open");
            }
        };

        closeBtn.addEventListener("click", closeModal);
        backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && backdrop.classList.contains("is-open")) closeModal();
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initTabSplats);
    } else {
        initTabSplats();
    }
})();
