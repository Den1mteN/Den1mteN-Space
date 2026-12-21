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
        #ny-branch {
            position: fixed;
            top: -4px;
            right: -6px;
            width: 120px;
            height: 100px;
            pointer-events: none;
            z-index: 9998;
            filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.45));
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

    // Гілочка ялинки з червоною іграшкою у верхньому правому кутку
    const branch = document.createElement("div");
    branch.id = "ny-branch";
    branch.innerHTML = `
        <svg viewBox="0 0 140 120" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M138 6C106 16 74 28 32 46" stroke="#3f2a1d" stroke-width="4" stroke-linecap="round"/>
            <path d="M126 10C108 26 92 40 76 58" stroke="#3f2a1d" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M134 8L116 2M124 11L108 1M112 16L98 6M100 21L85 11M88 26L74 16M76 31L62 21M64 36L50 26M52 41L38 33M42 44L26 39" stroke="#166534" stroke-width="3" stroke-linecap="round"/>
            <path d="M132 10L128 28M120 14L114 34M108 19L100 38M96 24L88 43M84 29L74 47M72 34L62 52M60 39L50 56M48 43L38 59M38 45L26 57" stroke="#15803d" stroke-width="3" stroke-linecap="round"/>
            <path d="M120 16L106 20M112 24L96 28M104 32L86 38M96 40L78 46M88 48L72 56" stroke="#22c55e" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M92 26L92 44" stroke="#fbbf24" stroke-width="1.5"/>
            <rect x="87" y="42" width="10" height="6" rx="2" fill="#f59e0b"/>
            <circle cx="92" cy="64" r="18" fill="url(#nyBallGrad)"/>
            <ellipse cx="86" cy="57" rx="5" ry="3.5" transform="rotate(-25 86 57)" fill="rgba(255,255,255,0.45)"/>
            <defs>
                <radialGradient id="nyBallGrad" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stop-color="#ff6b6b"/>
                    <stop offset="55%" stop-color="#dc2626"/>
                    <stop offset="100%" stop-color="#7f1d1d"/>
                </radialGradient>
            </defs>
        </svg>
    `;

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
        branch.style.display = isOff ? "none" : "block";
        snowLayer.style.display = isOff ? "none" : "block";
        btn.textContent = isOff ? "❄️ Увімкнути свято" : "❄️ Вимкнути сніг";
    }

    btn.addEventListener("click", () => {
        isOff = !isOff;
        localStorage.setItem(STORAGE_KEY, isOff ? "1" : "0");
        applyState();
    });

    document.body.appendChild(garland);
    document.body.appendChild(branch);
    document.body.appendChild(snowLayer);
    document.body.appendChild(btn);
    applyState();
})();
