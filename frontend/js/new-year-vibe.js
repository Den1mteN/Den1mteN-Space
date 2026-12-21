(() => {
    // Активно з моменту запуску до 14 січня 2027 включно (23:59:59)
    const END_DATE = new Date("2027-01-14T23:59:59");
    if (new Date() > END_DATE) return;

    const STORAGE_KEY = "den1mten_ny_snow_off";
    let isOff = localStorage.getItem(STORAGE_KEY) === "1";

    const style = document.createElement("style");
    style.textContent = `
        #ny-garland, #ny-garland *,
        #ny-branch, #ny-branch *,
        #ny-snow-layer, #ny-snow-layer * {
            pointer-events: none !important;
        }
        #ny-garland {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            height: 44px;
            display: flex;
            justify-content: space-around;
            align-items: flex-start;
            z-index: 2147483645;
            overflow: visible;
        }
        #ny-garland .ny-wire {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 28px;
        }
        #ny-garland .ny-bulb-wrap {
            position: relative;
            display: flex;
            flex-direction: column;
            align-items: center;
            transform-origin: top center;
            animation: nySwayBulb 3.5s ease-in-out infinite alternate;
        }
        #ny-garland .ny-cap {
            width: 8px;
            height: 6px;
            background: #1f2937;
            border: 1px solid #374151;
            border-radius: 2px 2px 1px 1px;
            margin-top: -1px;
        }
        #ny-garland .ny-bulb {
            width: 12px;
            height: 16px;
            border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%;
            animation: nyBlink 1.8s infinite alternate ease-in-out;
        }
        @keyframes nyBlink {
            0% { opacity: 0.45; transform: scale(0.92); box-shadow: 0 0 4px currentColor; }
            100% { opacity: 1; transform: scale(1.08); box-shadow: 0 0 12px currentColor, 0 0 22px currentColor; }
        }
        @keyframes nySwayBulb {
            0% { transform: rotate(-2deg); }
            100% { transform: rotate(2deg); }
        }
        #ny-branch {
            position: fixed;
            top: -10px;
            left: -12px;
            width: 250px;
            height: 205px;
            transform: scaleX(-1);
            z-index: 2147483645;
            filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.55));
        }
        #ny-ornament {
            transform-origin: 108px 28px;
            animation: nySway 4.2s ease-in-out infinite alternate;
        }
        @keyframes nySway {
            0% { transform: rotate(-2.5deg); }
            100% { transform: rotate(2.5deg); }
        }
        #ny-snow-layer {
            position: fixed;
            inset: 0;
            z-index: 2147483644;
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
            z-index: 2147483646;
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

    const bulbs = Math.max(10, Math.floor(window.innerWidth / 65));
    let pathD = "M0,4 ";
    const step = 100 / bulbs;
    for (let i = 0; i < bulbs; i++) {
        const x1 = (i * step + step * 0.5).toFixed(2);
        const x2 = ((i + 1) * step).toFixed(2);
        pathD += `Q${x1},18 ${x2},4 `;
    }
    const wireSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    wireSvg.setAttribute("class", "ny-wire");
    wireSvg.setAttribute("viewBox", "0 0 100 24");
    wireSvg.setAttribute("preserveAspectRatio", "none");
    wireSvg.innerHTML = `<path d="${pathD}" fill="none" stroke="#1e293b" stroke-width="0.35" />`;
    garland.appendChild(wireSvg);

    for (let i = 0; i < bulbs; i++) {
        const wrap = document.createElement("div");
        wrap.className = "ny-bulb-wrap";
        // Опускаємо лампочки трохи нижче по хвилі
        const drop = (i % 2 === 0) ? 10 : 16;
        wrap.style.marginTop = `${drop}px`;
        wrap.style.animationDelay = `${(i % 5) * 0.3}s`;

        const cap = document.createElement("div");
        cap.className = "ny-cap";

        const b = document.createElement("div");
        b.className = "ny-bulb";
        const c = colors[i % colors.length];
        b.style.color = c;
        b.style.background = `radial-gradient(circle at 35% 30%, #ffffff 0%, ${c} 45%, ${c} 100%)`;
        b.style.animationDelay = `${(i % 4) * 0.45}s`;

        wrap.appendChild(cap);
        wrap.appendChild(b);
        garland.appendChild(wrap);
    }

    // Пишна об'ємна гілочка ялинки з червоною іграшкою
    const branch = document.createElement("div");
    branch.id = "ny-branch";
    branch.innerHTML = `
        <svg viewBox="0 0 180 150" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <radialGradient id="nyBallGrad" cx="34%" cy="28%" r="72%">
                    <stop offset="0%" stop-color="#ff9999"/>
                    <stop offset="28%" stop-color="#ef4444"/>
                    <stop offset="68%" stop-color="#b91c1c"/>
                    <stop offset="100%" stop-color="#5c0a0a"/>
                </radialGradient>
                <linearGradient id="nyGoldCap" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#92400e"/>
                    <stop offset="35%" stop-color="#fcd34d"/>
                    <stop offset="65%" stop-color="#f59e0b"/>
                    <stop offset="100%" stop-color="#78350f"/>
                </linearGradient>
            </defs>

            <!-- Основні темно-зелені пухнасті шари (задній план) -->
            <path d="M178 4C142 14 96 28 38 50" stroke="#064e3b" stroke-width="18" stroke-linecap="round"/>
            <path d="M168 12C142 30 116 48 86 72" stroke="#064e3b" stroke-width="14" stroke-linecap="round"/>
            <path d="M150 6C124 10 96 14 68 20" stroke="#064e3b" stroke-width="12" stroke-linecap="round"/>

            <!-- Задня темна хвоя (об'єм) -->
            <path d="M172 6L154 -2M162 10L142 0M150 14L128 2M136 18L114 4M122 23L100 8M108 28L86 12M94 33L72 18M80 38L58 24M66 42L44 30M52 46L32 36" stroke="#14532d" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M170 10L166 36M156 14L148 44M142 19L132 50M128 24L116 56M114 29L100 62M100 34L84 66M86 39L68 69M72 43L52 70M58 46L38 69M46 49L26 66" stroke="#14532d" stroke-width="4.2" stroke-linecap="round"/>

            <!-- Середній шар яскравішої хвої -->
            <path d="M168 8L148 2M154 12L134 5M140 16L120 9M126 21L106 13M112 26L92 18M98 31L78 23M84 36L64 28M70 40L50 34M56 44L36 40" stroke="#15803d" stroke-width="3.4" stroke-linecap="round"/>
            <path d="M164 12L158 32M150 17L140 38M136 22L124 44M122 27L108 50M108 32L92 55M94 37L76 59M80 41L62 62M66 45L48 63" stroke="#16a34a" stroke-width="3" stroke-linecap="round"/>

            <!-- Додаткова бічна гілка вниз-вліво -->
            <path d="M152 16L138 30M142 26L126 42M132 36L114 54M122 46L102 64M112 56L94 72" stroke="#15803d" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M148 20L152 38M138 30L140 48M128 40L128 58M118 50L116 68" stroke="#166534" stroke-width="3.2" stroke-linecap="round"/>

            <!-- Світлі верхні відблиски та легкий іній/сніг -->
            <path d="M160 10L144 6M146 15L130 11M132 20L116 16M118 25L102 21M104 30L88 26M90 35L74 31M76 39L60 36" stroke="#22c55e" stroke-width="2" stroke-linecap="round"/>
            <path d="M156 11L142 9M138 17L124 15M120 23L106 21M96 31L84 29M74 39L62 38" stroke="rgba(255,255,255,0.55)" stroke-width="1.6" stroke-linecap="round"/>

            <!-- Дерев'яна гілка по центру -->
            <path d="M178 6C140 16 98 30 42 49" stroke="#3f2a1d" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M160 12C138 30 116 48 92 68" stroke="#3f2a1d" stroke-width="3" stroke-linecap="round"/>

            <!-- Червона об'ємна кулька (з легким похитуванням) -->
            <g id="ny-ornament">
                <path d="M108 28L108 56" stroke="#fcd34d" stroke-width="1.8"/>
                <rect x="100" y="53" width="16" height="9" rx="2.5" fill="url(#nyGoldCap)"/>
                <circle cx="108" cy="52" r="3" stroke="#fcd34d" stroke-width="1.6"/>
                <circle cx="108" cy="84" r="24" fill="url(#nyBallGrad)"/>
                <!-- Світловий блік -->
                <ellipse cx="99" cy="73" rx="7" ry="4.5" transform="rotate(-28 99 73)" fill="rgba(255,255,255,0.52)"/>
                <circle cx="93" cy="81" r="2" fill="rgba(255,255,255,0.38)"/>
                <!-- Нижній теплий рефлекс -->
                <path d="M96 101C103 105 113 105 120 100" stroke="rgba(255,200,150,0.35)" stroke-width="2" stroke-linecap="round"/>
            </g>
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
