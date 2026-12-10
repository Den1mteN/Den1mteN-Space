document.addEventListener("DOMContentLoaded", () => {

    const canvas = document.getElementById("snakeCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const scoreElement = document.getElementById("snakeScore");
    const startButton = document.getElementById("snakeStartButton");

    const STORAGE_KEY = "den1mten_snake_best_score";
    const gridSize = 15;
    const tileCount = canvas.width / gridSize;

    let snake = [{ x: 7, y: 7 }];
    let velocity = { x: 0, y: 0 };
    let nextVelocity = { x: 0, y: 0 };
    let food = { x: 10, y: 10 };
    let score = 0;
    let bestScore = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10) || 0;
    let gameLoopId = null;
    let isRunning = false;
    let isFullscreen = false;

    const originalParent = canvas.parentNode;
    const originalNextSibling = canvas.nextSibling;

    // Кнопка "На весь екран" поруч зі Стартом
    let fsOpenBtn = document.getElementById("snakeFullscreenBtn");
    if (!fsOpenBtn && startButton && startButton.parentNode) {
        fsOpenBtn = document.createElement("button");
        fsOpenBtn.type = "button";
        fsOpenBtn.id = "snakeFullscreenBtn";
        fsOpenBtn.textContent = "⛶ На весь екран";
        fsOpenBtn.style.cssText = [
            "margin-left: 8px",
            "padding: 8px 14px",
            "border-radius: 10px",
            "border: 1px solid rgba(0, 229, 255, 0.35)",
            "background: rgba(0, 229, 255, 0.12)",
            "color: #00e5ff",
            "font-weight: 600",
            "cursor: pointer"
        ].join(";");
        startButton.insertAdjacentElement("afterend", fsOpenBtn);
    }

    // Блок таблиці лідерів
    let boardBox = document.getElementById("snakeLeaderboardBox");
    if (!boardBox && startButton && startButton.parentNode) {
        boardBox = document.createElement("div");
        boardBox.id = "snakeLeaderboardBox";
        boardBox.style.cssText = [
            "margin-top: 12px",
            "padding: 10px 12px",
            "border-radius: 12px",
            "background: rgba(255, 255, 255, 0.04)",
            "border: 1px solid rgba(255, 255, 255, 0.09)",
            "font-size: 12px",
            "color: #cfd8e3",
            "text-align: left"
        ].join(";");
        (fsOpenBtn || startButton).insertAdjacentElement("afterend", boardBox);
    }

    // Повноекранний оверлей
    const fsOverlay = document.createElement("div");
    fsOverlay.id = "snakeFsOverlay";
    fsOverlay.style.cssText = [
        "position: fixed",
        "inset: 0",
        "z-index: 99999",
        "background: radial-gradient(circle at center, #0d1522 0%, #060911 100%)",
        "display: none",
        "flex-direction: column",
        "align-items: center",
        "justify-content: space-between",
        "padding: 12px 16px 18px",
        "box-sizing: border-box",
        "user-select: none",
        "-webkit-user-select: none",
        "touch-action: manipulation",
        "overflow: hidden"
    ].join(";");

    // Верхній HUD рахунку
    const fsTopBar = document.createElement("div");
    fsTopBar.style.cssText = [
        "width: 100%",
        "max-width: 1100px",
        "display: flex",
        "justify-content: center",
        "align-items: center",
        "flex-shrink: 0",
        "z-index: 100001"
    ].join(";");

    const fsHudScore = document.createElement("div");
    fsHudScore.style.cssText = [
        "padding: 8px 18px",
        "border-radius: 12px",
        "background: rgba(14, 22, 36, 0.72)",
        "backdrop-filter: blur(8px)",
        "border: 1px solid rgba(255, 255, 255, 0.14)",
        "color: #fff",
        "font-size: 15px",
        "font-weight: 700",
        "letter-spacing: 0.3px"
    ].join(";");

    fsTopBar.appendChild(fsHudScore);

    // Центральна зона для максимально великого canvas
    const fsStage = document.createElement("div");
    fsStage.style.cssText = [
        "flex: 1",
        "width: 100%",
        "display: flex",
        "align-items: center",
        "justify-content: center",
        "min-height: 0",
        "padding: 8px 0"
    ].join(";");

    // Нижній док під грою: зліва Заново/Вийти, справа великі кнопки керування
    const fsBottomDock = document.createElement("div");
    fsBottomDock.style.cssText = [
        "width: 100%",
        "max-width: 1100px",
        "display: flex",
        "justify-content: space-between",
        "align-items: flex-end",
        "gap: 16px",
        "flex-shrink: 0",
        "z-index: 100001"
    ].join(";");

    const fsActionGroup = document.createElement("div");
    fsActionGroup.style.cssText = [
        "display: flex",
        "flex-direction: column",
        "gap: 10px",
        "padding: 12px",
        "border-radius: 18px",
        "background: rgba(18, 28, 45, 0.48)",
        "backdrop-filter: blur(8px)",
        "-webkit-backdrop-filter: blur(8px)",
        "border: 1px solid rgba(255, 255, 255, 0.12)"
    ].join(";");

    const fsRestartBtn = document.createElement("button");
    fsRestartBtn.type = "button";
    fsRestartBtn.textContent = "▶️ Старт";
    fsRestartBtn.style.cssText = [
        "padding: 14px 22px",
        "border-radius: 14px",
        "border: 1px solid rgba(0, 229, 255, 0.45)",
        "background: rgba(0, 229, 255, 0.18)",
        "color: #00e5ff",
        "font-size: 16px",
        "font-weight: 700",
        "cursor: pointer",
        "min-width: 148px"
    ].join(";");

    const fsExitBtn = document.createElement("button");
    fsExitBtn.type = "button";
    fsExitBtn.textContent = "✕ Вийти";
    fsExitBtn.style.cssText = [
        "padding: 14px 22px",
        "border-radius: 14px",
        "border: 1px solid rgba(255, 107, 138, 0.45)",
        "background: rgba(255, 107, 138, 0.18)",
        "color: #ff8fa6",
        "font-size: 16px",
        "font-weight: 700",
        "cursor: pointer",
        "min-width: 148px"
    ].join(";");

    fsActionGroup.append(fsRestartBtn, fsExitBtn);

    // Збільшений втричі напівпрозорий D-pad
    const dpad = document.createElement("div");
    dpad.style.cssText = [
        "display: grid",
        "gap: 10px",
        "opacity: 0.72",
        "transition: opacity 0.2s ease",
        "flex-shrink: 0"
    ].join(";");
    dpad.addEventListener("pointerenter", () => { dpad.style.opacity = "0.95"; });
    dpad.addEventListener("pointerleave", () => { dpad.style.opacity = "0.72"; });

    const padButtons = [];

    function makePadBtn(label, dir) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = label;
        btn.style.cssText = [
            "border-radius: 22px",
            "border: 1px solid rgba(0, 229, 255, 0.38)",
            "background: rgba(18, 28, 45, 0.45)",
            "backdrop-filter: blur(8px)",
            "-webkit-backdrop-filter: blur(8px)",
            "color: #00e5ff",
            "font-weight: 700",
            "cursor: pointer",
            "display: flex",
            "align-items: center",
            "justify-content: center",
            "box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4)",
            "transition: background 0.1s ease, transform 0.08s ease"
        ].join(";");

        const triggerDir = (e) => {
            e.preventDefault();
            e.stopPropagation();
            btn.style.background = "rgba(0, 229, 255, 0.34)";
            btn.style.transform = "scale(0.96)";
            setTimeout(() => {
                btn.style.background = "rgba(18, 28, 45, 0.45)";
                btn.style.transform = "scale(1)";
            }, 110);
            if (!isRunning) {
                startGame();
            }
            setDirection(dir);
        };

        btn.addEventListener("pointerdown", triggerDir);
        padButtons.push(btn);
        return btn;
    }

    const emptyCell = () => document.createElement("div");

    dpad.append(
        emptyCell(), makePadBtn("▲", "UP"), emptyCell(),
        makePadBtn("◄", "LEFT"), emptyCell(), makePadBtn("►", "RIGHT"),
        emptyCell(), makePadBtn("▼", "DOWN"), emptyCell()
    );

    fsBottomDock.append(fsActionGroup, dpad);
    fsOverlay.append(fsTopBar, fsStage, fsBottomDock);
    document.body.appendChild(fsOverlay);

    function setDirection(dir) {
        if (dir === "UP" && velocity.y === 0) nextVelocity = { x: 0, y: -1 };
        if (dir === "DOWN" && velocity.y === 0) nextVelocity = { x: 0, y: 1 };
        if (dir === "LEFT" && velocity.x === 0) nextVelocity = { x: -1, y: 0 };
        if (dir === "RIGHT" && velocity.x === 0) nextVelocity = { x: 1, y: 0 };
    }

    function fitFullscreenLayout() {
        if (!isFullscreen) return;
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        // Розмір однієї кнопки D-pad (втричі більший за попередній, з адаптацією під вузькі екрани)
        const btnSize = vw < 640
            ? Math.max(58, Math.floor((vw - 210) / 3))
            : Math.min(116, Math.max(84, Math.floor(vh * 0.115)));

        dpad.style.gridTemplateColumns = `repeat(3, ${btnSize}px)`;
        dpad.style.gridTemplateRows = `repeat(3, ${btnSize}px)`;

        padButtons.forEach((b) => {
            b.style.width = btnSize + "px";
            b.style.height = btnSize + "px";
            b.style.fontSize = Math.round(btnSize * 0.42) + "px";
        });

        // Полотно гри займає весь доступний простір між верхнім HUD і нижнім доком
        const dockHeight = btnSize * 3 + 36;
        const topHeight = 58;
        const availableH = vh - topHeight - dockHeight - 24;
        const availableW = vw - 28;
        const canvasSize = Math.max(240, Math.min(availableW, availableH, 920));

        canvas.style.width = canvasSize + "px";
        canvas.style.height = canvasSize + "px";
        canvas.style.borderRadius = "18px";
        canvas.style.border = "2px solid rgba(0, 229, 255, 0.38)";
        canvas.style.boxShadow = "0 0 44px rgba(0, 229, 255, 0.16)";
    }

    function enterFullscreen() {
        if (isFullscreen) return;
        isFullscreen = true;
        fsOverlay.style.display = "flex";
        document.body.style.overflow = "hidden";
        fsStage.appendChild(canvas);
        fitFullscreenLayout();
        if (document.documentElement.requestFullscreen && window.innerWidth <= 900) {
            document.documentElement.requestFullscreen().catch(() => {});
        }
        if (!isRunning) {
            startGame();
        }
    }

    function exitFullscreen() {
        if (!isFullscreen) return;
        isFullscreen = false;
        fsOverlay.style.display = "none";
        document.body.style.overflow = "";
        canvas.style.width = "";
        canvas.style.height = "";
        canvas.style.borderRadius = "";
        canvas.style.border = "";
        canvas.style.boxShadow = "";
        if (originalNextSibling) {
            originalParent.insertBefore(canvas, originalNextSibling);
        } else {
            originalParent.appendChild(canvas);
        }
        if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
        }
    }

    window.addEventListener("resize", fitFullscreenLayout);
    fsOpenBtn.addEventListener("click", enterFullscreen);
    fsExitBtn.addEventListener("click", exitFullscreen);
    fsRestartBtn.addEventListener("click", startGame);

    function updateScoreLabel(isNewRecord = false) {
        const badge = isNewRecord ? " 🔥 НОВИЙ РЕКОРД!" : "";
        const text = `Рахунок: ${score}  •  🏆 Рекорд: ${bestScore}${badge}`;
        if (scoreElement) scoreElement.textContent = text;
        fsHudScore.textContent = text;
    }

    function renderLeaderboard(rows) {
        if (!boardBox) return;
        if (!Array.isArray(rows) || rows.length === 0) {
            boardBox.innerHTML = `<div style="opacity:0.75;text-align:center;">🏆 Таблиця рекордів поки порожня — стань першим!</div>`;
            return;
        }
        const medals = ["🥇", "🥈", "🥉", "4.", "5."];
        const itemsHtml = rows.map((row, idx) => {
            const name = String(row.player_name || "Гравець")
                .replace(/&/g, "&")
                .replace(/</g, "<")
                .replace(/>/g, ">");
            return `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                    <span>${medals[idx] || (idx + 1) + "."} <a class="member-link" href="/member.html?u=${encodeURIComponent(row.player_name || "")}"><strong>${name}</strong></a></span>
                    <span style="color:#00e5ff;font-weight:700;">${row.best_score}</span>
                </div>
            `;
        }).join("");

        boardBox.innerHTML = `
            <div style="font-weight:700;color:#00e5ff;margin-bottom:6px;letter-spacing:0.4px;">🏆 ТОП-5 РЕКОРДІВ SPACE</div>
            ${itemsHtml}
        `;
    }

    async function loadLeaderboard() {
        try {
            const token = localStorage.getItem("token");
            const headers = token ? { Authorization: "Bearer " + token } : {};
            const res = await fetch("/api/snake/leaderboard", { headers, cache: "no-store" });
            if (!res.ok) return;
            const data = await res.json();
            if (typeof data.my_best === "number" && data.my_best > bestScore) {
                bestScore = data.my_best;
                localStorage.setItem(STORAGE_KEY, String(bestScore));
                updateScoreLabel(false);
            }
            renderLeaderboard(data.leaderboard);
        } catch (_) {}
    }

    async function submitScore(finalScore) {
        if (finalScore <= 0) return;
        try {
            const token = localStorage.getItem("token");
            const headers = { "Content-Type": "application/json" };
            if (token) headers.Authorization = "Bearer " + token;

            const res = await fetch("/api/snake/score", {
                method: "POST",
                headers,
                body: JSON.stringify({ score: finalScore })
            });
            if (!res.ok) return;
            const data = await res.json();
            if (typeof data.my_best === "number" && data.my_best > bestScore) {
                bestScore = data.my_best;
                localStorage.setItem(STORAGE_KEY, String(bestScore));
            }
            renderLeaderboard(data.leaderboard);
        } catch (_) {}
    }

    function placeFood() {
        food = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        const onSnake = snake.some(part => part.x === food.x && part.y === food.y);
        if (onSnake) placeFood();
    }

    function resetGame() {
        snake = [{ x: 7, y: 7 }];
        velocity = { x: 0, y: 0 };
        nextVelocity = { x: 0, y: 0 };
        score = 0;
        updateScoreLabel(false);
        placeFood();
    }

    function draw() {
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#ff6b8a";
        ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize - 2, gridSize - 2);

        ctx.fillStyle = "#00e5ff";
        snake.forEach(part => {
            ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 2, gridSize - 2);
        });
    }

    function gameOver() {
        isRunning = false;
        clearInterval(gameLoopId);
        startButton.textContent = "🔁 Заново";
        fsRestartBtn.textContent = "🔁 Заново";

        const isNewRecord = score > 0 && score >= bestScore;
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem(STORAGE_KEY, String(bestScore));
        }
        updateScoreLabel(isNewRecord);
        submitScore(score);

        ctx.fillStyle = "rgba(0,0,0,0.68)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "white";
        ctx.font = "16px Arial";
        ctx.textAlign = "center";
        ctx.fillText(
            isNewRecord ? `🏆 Новий рекорд: ${score}!` : "Гру закінчено 💀",
            canvas.width / 2,
            canvas.height / 2
        );
    }

    function tick() {
        velocity = { ...nextVelocity };

        const head = {
            x: snake[0].x + velocity.x,
            y: snake[0].y + velocity.y
        };

        const hitWall = head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount;
        const hitSelf = snake.some(part => part.x === head.x && part.y === head.y);

        if (hitWall || hitSelf) {
            gameOver();
            return;
        }

        snake.unshift(head);

        const ateFood = head.x === food.x && head.y === food.y;
        if (ateFood) {
            score++;
            if (score > bestScore) {
                bestScore = score;
                localStorage.setItem(STORAGE_KEY, String(bestScore));
                updateScoreLabel(true);
            } else {
                updateScoreLabel(false);
            }
            placeFood();
        } else {
            snake.pop();
        }

        draw();
    }

    function startGame() {
        if (isRunning) return;

        resetGame();
        velocity = { x: 1, y: 0 };
        nextVelocity = { x: 1, y: 0 };
        isRunning = true;

        startButton.textContent = "⏸ Грається...";
        fsRestartBtn.textContent = "⏸ Грається...";
        startButton.blur();

        if (!isFullscreen) {
            canvas.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        draw();
        gameLoopId = setInterval(tick, 120);
    }

    startButton.addEventListener("click", startGame);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && isFullscreen) {
            event.preventDefault();
            exitFullscreen();
            return;
        }

        if (!isRunning && !isFullscreen) return;

        const tag = event.target && event.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || event.target.isContentEditable) {
            return;
        }

        const controlKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "];
        if (controlKeys.includes(event.key)) {
            event.preventDefault();
        }

        switch (event.key) {
            case "ArrowUp":
                setDirection("UP");
                break;
            case "ArrowDown":
                setDirection("DOWN");
                break;
            case "ArrowLeft":
                setDirection("LEFT");
                break;
            case "ArrowRight":
                setDirection("RIGHT");
                break;
        }
    }, { passive: false });

    updateScoreLabel(false);
    draw();
    loadLeaderboard();

});
