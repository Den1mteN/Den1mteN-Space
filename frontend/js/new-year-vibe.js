(() => {
    // Активно з моменту запуску до 14 січня 2027 включно (23:59:59)
    const END_DATE = new Date("2027-01-14T23:59:59");
    if (new Date() > END_DATE) return;

    const STORAGE_KEY = "den1mten_ny_snow_off";
    let isOff = localStorage.getItem(STORAGE_KEY) === "1";

    const style = document.createElement("style");
    style.textContent = `
        #ny-garland {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            height: 14px;
            display: flex;
            justify-content: space-around;
            pointer-events: none;
            z-index: 9998;
            overflow: hidden;
        }
        #ny-garland span {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            margin-top: 2px;
            animation: nyBlink 1.8s infinite alternate ease-in-out;
        }
        @keyframes nyBlink {
            0% { opacity: 0.35; transform: scale(0.9); }
            100% { opacity: 1; transform: scale(1.1); box-shadow: 0 0 8px currentColor; }
        }
        #ny-snow-layer {
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 9997;
            overflow: hidden;
        }
        .ny-flake {
            position: absolute;
            top: -12px;
            color: rgba(255, 255, 255, 0.78);
            user-select: none;
            animation: nyFall linear infinite;
        }
        @keyframes nyFall {
            to { transform: translateY(105vh) translateX(var(--ny-drift, 20px)) rotate(360deg); }
        }
        #ny-toggle-btn {
            position: fixed;
            right: 14px;
            bottom: 14px;
            z-index: 9999;
            padding: 6px 10px;
            font-size: 12px;
            border-radius: 999px;
            border: 1px solid rgba(34, 229, 255, 0.4);
            background: rgba(15, 23, 42, 0.85);
            color: #e2e8f0;
            cursor: pointer;
            backdrop-filter: blur(6px);
        }
        #ny-toggle-btn:hover {
            border-color: rgba(34, 229, 255, 0.8);
        }
    `;
    document.head.appendChild(style);

    // Гірлянда
    const colors = ["#22e5ff", "#fbbf24", "#fb7185", "#34d399"];
    const garland = document.createElement("div");
    garland.id = "ny-garland";
    const bulbs = Math.max(12, Math.floor(window.innerWidth / 55));
    for (let i = 0; i < bulbs; i++) {
        const b = document.createElement("span");
        const c = colors[i % colors.length];
        b.style.color = c;
        b.style.background = c;
        b.style.animationDelay = `${(i % 4) * 0.45}s`;
        garland.appendChild(b);
    }

    // Сніг
    const snowLayer = document.createElement("div");
    snowLayer.id = "ny-snow-layer";
    const count = window.innerWidth < 640 ? 18 : 30;
    for (let i = 0; i < count; i++) {
        const f = document.createElement("div");
        f.className = "ny-flake";
        f.textContent = i % 3 === 0 ? "❄" : "•";
        f.style.left = `${Math.random() * 100}%`;
        f.style.fontSize = `${10 + Math.random() * 10}px`;
        f.style.opacity = `${0.35 + Math.random() * 0.5}`;
        f.style.setProperty("--ny-drift", `${(Math.random() - 0.5) * 60}px`);
        f.style.animationDuration = `${7 + Math.random() * 8}s`;
        f.style.animationDelay = `-${Math.random() * 15}s`;
        snowLayer.appendChild(f);
    }

    // Кнопка вмик/вимик
    const btn = document.createElement("button");
    btn.id = "ny-toggle-btn";
    btn.type = "button";

    function applyState() {
        garland.style.display = isOff ? "none" : "flex";
        snowLayer.style.display = isOff ? "none" : "block";
        btn.textContent = isOff ? "❄️ Увімкнути свято" : "❄️ Вимкнути сніг";
    }

    btn.addEventListener("click", () => {
        isOff = !isOff;
        localStorage.setItem(STORAGE_KEY, isOff ? "1" : "0");
        applyState();
    });

    document.body.appendChild(garland);
    document.body.appendChild(snowLayer);
    document.body.appendChild(btn);
    applyState();
})();
