(function () {
    function initPasswordToggles() {
        document.querySelectorAll('input[type="password"]').forEach(function (input) {
            if (input.dataset.pwToggleInit) return;
            input.dataset.pwToggleInit = "1";

            var wrap = document.createElement("div");
            wrap.style.cssText = "position:relative;display:flex;align-items:center;width:100%;";
            input.parentNode.insertBefore(wrap, input);
            wrap.appendChild(input);

            input.style.paddingRight = "40px";
            input.style.width = "100%";
            input.style.boxSizing = "border-box";

            var btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = "👁";
            btn.title = "Показати пароль";
            btn.setAttribute("aria-label", "Показати пароль");
            btn.style.cssText = "position:absolute;right:8px;background:transparent;border:0;color:#94a3b8;cursor:pointer;font-size:1rem;padding:4px;line-height:1;";

            btn.addEventListener("click", function () {
                var show = input.type === "password";
                input.type = show ? "text" : "password";
                btn.textContent = show ? "🙈" : "👁";
                btn.title = show ? "Сховати пароль" : "Показати пароль";
            });

            wrap.appendChild(btn);
        });
    }
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initPasswordToggles);
    } else {
        initPasswordToggles();
    }
})();
