(function () {
    const out = document.getElementById("devopsOutput");
    const inp = document.getElementById("devopsInput");
    const promptEl = document.getElementById("devopsPrompt");
    const questTitle = document.getElementById("devopsQuestTitle");
    const questText = document.getElementById("devopsQuestText");
    const pane = document.getElementById("devopsTermPane");
    if (!out || !inp) return;

    // 1. Вбудовуємо мінімальні стилі для повноекранного режиму та кнопки підказок
    const styleEl = document.createElement("style");
    styleEl.textContent = `

        @keyframes neonPurplePulse {
            0%, 100% {
                border-color: rgba(168, 85, 247, 0.55);
                box-shadow: 0 0 12px rgba(168, 85, 247, 0.25), inset 0 0 8px rgba(168, 85, 247, 0.08);
            }
            50% {
                border-color: rgba(217, 70, 239, 1);
                box-shadow: 0 0 24px rgba(192, 132, 252, 0.72), 0 0 42px rgba(168, 85, 247, 0.35), inset 0 0 14px rgba(217, 70, 239, 0.16);
            }
        }
        .devops-neon-section, main, .blog-container, .devops-lab-section {
            border: 1.5px solid rgba(168, 85, 247, 0.65) !important;
            border-radius: 16px !important;
            animation: neonPurplePulse 5.5s ease-in-out infinite !important;
        }
        .devops-neon-section {
            display: block !important;
            width: 100% !important;
            box-sizing: border-box !important;
        }
        .devops-split-grid {
            display: grid !important;
            grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr) !important;
            gap: 16px !important;
            width: 100% !important;
            margin-top: 0 !important;
            box-sizing: border-box !important;
        }
        @media (max-width: 900px) { .devops-split-grid { grid-template-columns: 1fr !important; } }
        .devops-block-card {
            background: rgba(15, 23, 42, 0.88) !important;
            border: 1.5px solid rgba(168, 85, 247, 0.7) !important;
            border-radius: 14px !important;
            padding: 14px !important;
            animation: neonPurplePulse 5.5s ease-in-out infinite !important;
        }
        .devops-block-card--quests { animation-delay: -2.75s !important; display: flex; flex-direction: column; gap: 10px; }
        .devops-input-row {
            border: 1.5px solid rgba(192, 132, 252, 0.75) !important;
            border-radius: 10px !important;
            padding: 6px 10px !important;
            background: rgba(11, 17, 32, 0.9) !important;
            animation: neonPurplePulse 4.5s ease-in-out infinite !important;
        }

        .devops-chips-under-quests {
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 8px !important;
            margin-top: 8px !important;
            padding-top: 10px !important;
            border-top: 1px dashed rgba(192, 132, 252, 0.35) !important;
        }
        .devops-toolbar {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            align-items: center;
            margin-bottom: 10px;
        }
        .devops-tool-btn {
            background: rgba(34, 211, 238, 0.12);
            color: #67e8f9;
            border: 1px solid rgba(34, 211, 238, 0.45);
            border-radius: 8px;
            padding: 6px 12px;
            font-size: 13px;
            cursor: pointer;
            transition: background .2s ease, border-color .2s ease;
        }
        .devops-tool-btn:hover {
            background: rgba(34, 211, 238, 0.24);
            border-color: rgba(34, 211, 238, 0.85);
        }
        .devops-hint-box {
            display: none;
            margin-top: 8px;
            margin-bottom: 12px;
            padding: 10px 14px;
            background: rgba(15, 23, 42, 0.92);
            border: 1px dashed rgba(251, 191, 36, 0.55);
            border-radius: 10px;
            color: #fde68a;
            font-size: 13px;
            line-height: 1.5;
            white-space: pre-wrap;
        }
        .devops-hint-box.is-open {
            display: block;
        }
        .devops-fullscreen-active {
            position: fixed !important;
            inset: 0 !important;
            z-index: 99999 !important;
            width: 100vw !important;
            height: 100vh !important;
            max-width: none !important;
            max-height: none !important;
            margin: 0 !important;
            padding: 16px !important;
            background: #0b1120 !important;
            border-radius: 0 !important;
            display: flex !important;
            flex-direction: column !important;
            box-sizing: border-box !important;
            overflow: auto !important;
        }
        .devops-fullscreen-active #devopsOutput {
            flex: 1 1 auto !important;
            max-height: none !important;
            min-height: 220px !important;
        }
    `;
    document.head.appendChild(styleEl);

    // 2. Знаходимо контейнер терміналу для повноекранного режиму та вставляємо панель кнопок
    const hostContainer = pane ? pane : (out.parentElement || document.body);
    const toolbar = document.createElement("div");
    toolbar.className = "devops-toolbar";

    const fsBtn = document.createElement("button");
    fsBtn.type = "button";
    fsBtn.className = "devops-tool-btn";
    fsBtn.textContent = "⛶ На весь екран";

    const hintBtn = document.createElement("button");
    hintBtn.type = "button";
    hintBtn.className = "devops-tool-btn";
    hintBtn.textContent = "💡 Показати підказку";

    toolbar.appendChild(fsBtn);
    toolbar.appendChild(hintBtn);

    const hintBox = document.createElement("div");
    hintBox.className = "devops-hint-box";
    hintBox.id = "devopsHintBox";

    hostContainer.classList.add("devops-block-card");
    const questContainer = questTitle ? (questTitle.parentElement || null) : null;
    if (questContainer && questContainer !== hostContainer && hostContainer.parentElement) {
        const parent = hostContainer.parentElement;
        parent.classList.add("devops-neon-section");
        if (!parent.querySelector(".devops-split-grid")) {
            const grid = document.createElement("div");
            grid.className = "devops-split-grid";
            questContainer.classList.add("devops-block-card", "devops-block-card--quests");
            parent.insertBefore(grid, hostContainer);
            grid.appendChild(hostContainer);
            grid.appendChild(questContainer);

            // Переносимо блок швидкого запуску команд (.devops-chip) прямо під квести праворуч
            const firstChip = document.querySelector(".devops-chip");
            if (firstChip) {
                const chipsWrap = firstChip.parentElement;
                if (chipsWrap && chipsWrap !== questContainer && !questContainer.contains(chipsWrap)) {
                    const oldSidebar = chipsWrap.parentElement;
                    chipsWrap.classList.add("devops-chips-under-quests");
                    questContainer.appendChild(chipsWrap);
                    if (oldSidebar && oldSidebar !== parent && oldSidebar !== grid && oldSidebar !== questContainer) {
                        oldSidebar.style.display = "none";
                    }
                }
            }
        }
    }
    hostContainer.insertBefore(hintBox, hostContainer.firstChild);
    hostContainer.insertBefore(toolbar, hostContainer.firstChild);

    function toggleFullscreen(forceState) {
        const shouldOpen = typeof forceState === "boolean"
            ? forceState
            : !hostContainer.classList.contains("devops-fullscreen-active");
        hostContainer.classList.toggle("devops-fullscreen-active", shouldOpen);
        fsBtn.textContent = shouldOpen ? "✕ Згорнути" : "⛶ На весь екран";
        document.body.style.overflow = shouldOpen ? "hidden" : "";
        inp.focus();
    }

    fsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFullscreen();
    });

    hintBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = hintBox.classList.toggle("is-open");
        hintBtn.textContent = isOpen ? "🙈 Сховати підказку" : "💡 Показати підказку";
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && hostContainer.classList.contains("devops-fullscreen-active")) {
            toggleFullscreen(false);
        }
    });

    // 3. Стан віртуальної Ubuntu
    let cwd = "/home/den1mten";
    const history = [];
    let histIdx = 0;
    let questIdx = 0;

    const state = {
        aptUpdated: false,
        installed: {
            tree: false,
            nano: false
        }
    };

    const FS = {
        "/": ["etc/", "home/", "opt/", "var/"],
        "/home": ["den1mten/"],
        "/home/den1mten": ["README.md", "deploy.sh", ".env.example"],
        "/var": ["log/", "www/"],
        "/var/log": ["nginx-error.log", "auth.log", "deploy.log"],
        "/var/www": ["html/"],
        "/var/www/html": ["index.html"],
        "/etc": ["netplan/", "nginx/"],
        "/etc/netplan": ["netplan.yaml"],
        "/etc/nginx": ["nginx.conf", "myproject.conf"],
        "/opt": ["space/"],
        "/opt/space": ["server.js", "docker-compose.yml"]
    };

    const FILES = {
        "/home/den1mten/README.md": "Welcome to Den1mteN Space Linux Sandbox!\nType 'help' to see available DevOps commands.",
        "/home/den1mten/deploy.sh": "#!/bin/bash\nrsync -av frontend/ /var/www/myproject/\npm2 restart space-api",
        "/home/den1mten/.env.example": "PORT=3000\nDB_HOST=127.0.0.1\nNODE_ENV=production",
        "/var/log/nginx-error.log": "2026/11/26 18:10:04 [warn] upstream response buffered\n2026/11/26 18:42:19 [error] 502 Bad Gateway -> 127.0.0.1:3000 (FLAG{SPACE_DEVOPS_PRO})",
        "/var/log/auth.log": "Nov 26 18:01:12 space sshd: Accepted publickey for den1mten",
        "/var/log/deploy.log": "[OK] Build #42 deployed in 1.8s",
        "/var/www/html/index.html": "<!DOCTYPE html>\n<html lang=\"uk\">\n<head><meta charset=\"UTF-8\"><title>Den1mteN Space</title></head>\n<body>\n  <h1>It works! /var/www/html/index.html</h1>\n</body>\n</html>",
        "/etc/netplan/netplan.yaml": [
            "network:",
            "  version: 2",
            "  renderer: networkd",
            "  ethernets:",
            "    eth0:",
            "      dhcp4: no",
            "      addresses:",
            "        - 192.168.1.50/24",
            "      routes:",
            "        - to: default",
            "          via: 192.168.1.1",
            "      nameservers:",
            "        addresses:",
            "          - 1.1.1.1",
            "          - 8.8.8.8"
        ].join("\n"),
        "/etc/nginx/myproject.conf": "server {\n  listen 80;\n  location /api { proxy_pass http://127.0.0.1:3000; }\n}",
        "/opt/space/docker-compose.yml": "services:\n  api:\n    image: node:20-alpine\n    ports: ['3000:3000']\n  db:\n    image: postgres:16"
    };

    const NETPLAN_EXPLANATION = [
        "",
        "── Пояснення кожного рядка netplan.yaml ──",
        "network:                 -> кореневий блок усієї мережевої конфігурації",
        "  version: 2             -> версія формату Netplan (в Ubuntu зазвичай 2)",
        "  renderer: networkd     -> хто керує мережею (systemd-networkd для серверів)",
        "  ethernets:             -> розділ дротових мережевих інтерфейсів",
        "    eth0:                -> ім'я мережевої карти",
        "      dhcp4: no          -> вимикаємо автоматичний IP (задаємо статичний вручну)",
        "      addresses:         -> список IP-адрес цього сервера",
        "        - 192.168.1.50/24 -> IPv4 адреса та маска підмережі (/24 = 255.255.255.0)",
        "      routes:            -> таблиця маршрутизації",
        "        - to: default    -> маршрут за замовчуванням (весь інтернет-трафік)",
        "          via: 192.168.1.1 -> адреса роутера/шлюзу, через який ідуть пакети",
        "      nameservers:       -> налаштування DNS-серверів",
        "        addresses:       -> список IP-адрес DNS",
        "          - 1.1.1.1      -> DNS від Cloudflare (перетворює домени в IP)",
        "          - 8.8.8.8      -> резервний DNS від Google"
    ].join("\n");

    const SUDO_THEORY = [
        "── Що таке команда sudo (теорія) ──",
        "sudo розшифровується як 'SuperUser DO' (виконати від імені суперкористувача root).",
        "• Навіщо потрібна: у Linux звичайний користувач не може змінювати системні файли",
        "  (/etc, /var/www), ставити програми (apt) чи перезапускати сервіси (systemctl).",
        "• Як працює: ти пишеш sudo перед командою, система перевіряє, чи є ти у файлі",
        "  sudoers, і тимчасово дає права root лише на одну команду.",
        "• Чому не сидять постійно під root: щоб випадкова помилка (наприклад, rm -rf)",
        "  не знищила всю систему. sudo змушує думати перед небезпечною дією.",
        "• Приклади:",
        "  sudo apt update        -> оновити список пакетів",
        "  sudo apt install nano  -> встановити програму",
        "  sudo systemctl restart nginx -> перезапустити вебсервер"
    ].join("\n");

    // 4. Послідовні квести (1–6) з абсолютними підказками
    const QUESTS = [
        {
            title: "Квест 1/7: Шлях до Netplan",
            desc: "Перейди по директоріях до папки /etc/netplan, де зберігаються налаштування мережі.",
            hint: "Введи команду:\ncd /etc/netplan\n(або покроково: cd /  →  cd etc  →  cd netplan)\nПеревірити поточний шлях можна через pwd.",
            check: (line) => cwd === "/etc/netplan" && line.startsWith("cd")
        },
        {
            title: "Квест 2/7: Оновлення та встановлення tree",
            desc: "Онови індекси пакетів Ubuntu та встанови утиліту tree.",
            hint: "Виконай дві команди по черзі:\n1) sudo apt update\n2) sudo apt install tree",
            check: (line) => state.aptUpdated && state.installed.tree && line.includes("apt install tree")
        },
        {
            title: "Квест 3/7: Читання netplan.yaml",
            desc: "Перебуваючи в /etc/netplan, відкрий файл netplan.yaml через cat і переглянь пояснення рядків.",
            hint: "Якщо ти вже в /etc/netplan, введи:\ncat netplan.yaml\nАбо з будь-якої папки:\ncat /etc/netplan/netplan.yaml",
            check: (line) => line.includes("cat") && line.includes("netplan.yaml")
        },
        {
            title: "Квест 4/7: Дерево /var/www/html/index.html",
            desc: "Застосуй встановлену команду tree до /var/www/html/index.html (або /var/www).",
            hint: "Введи:\ntree /var/www/html/index.html\n(або tree /var/www)",
            check: (line) => line.startsWith("tree") && line.includes("/var/www")
        },
        {
            title: "Квест 5/7: Власна директорія в /home/den1mten",
            desc: "Повернися до домашньої папки та створи свою власну директорію за допомогою mkdir.",
            hint: "Виконай:\n1) cd ~\n2) mkdir myfolder\nПотім перевір через ls.",
            check: (line) => {
                const clean = line.replace(/^sudo\s+/, "");
                return clean.startsWith("mkdir ") && cwd === "/home/den1mten";
            }
        },
        {
            title: "Квест 6/7: Перевірка інтернету (ping 8.8.8.8)",
            desc: "Перевір доступність інтернету, пропінгувавши Google DNS (8.8.8.8).",
            hint: "Введи команду:\nping 8.8.8.8\n(або ping -c 4 8.8.8.8)",
            check: (line) => line.startsWith("ping") && line.includes("8.8.8.8")
        },
        {
            title: "Квест 7/7: Теорія команди sudo",
            desc: "Ознайомся з тим, як працює sudo (це теоретичний квест — просто введи sudo або man sudo).",
            hint: "Введи команду:\nsudo\n(або man sudo) — термінал виведе коротку теорію.",
            check: (line) => line.trim() === "sudo" || line.trim() === "man sudo" || line.trim() === "sudo --help"
        }
    ];

    function print(text, cls = "") {
        const div = document.createElement("div");
        if (cls) div.className = cls;
        div.textContent = text;
        out.appendChild(div);
        out.scrollTop = out.scrollHeight;
    }

    function renderQuest() {
        const q = QUESTS[questIdx % QUESTS.length];
        if (questTitle) questTitle.textContent = q.title;
        if (questText) questText.textContent = q.desc;
        hintBox.textContent = `💡 Абсолютна підказка для "${q.title}":\n${q.hint}`;
        // При зміні квесту за замовчуванням ховаємо блок підказок
        hintBox.classList.remove("is-open");
        hintBtn.textContent = "💡 Показати підказку";
    }

    function resolvePath(arg) {
        if (!arg || arg === "~") return "/home/den1mten";
        const raw = arg.startsWith("/")
            ? arg
            : (arg.startsWith("~/") ? "/home/den1mten/" + arg.slice(2) : (cwd === "/" ? "" : cwd) + "/" + arg);
        const parts = [];
        for (const p of raw.split("/")) {
            if (!p || p === ".") continue;
            if (p === "..") parts.pop();
            else parts.push(p);
        }
        return "/" + parts.join("/");
    }

    function renderTree(dir, prefix = "") {
        const list = FS[dir];
        if (!list) return "";
        let res = "";
        list.forEach((entry, idx) => {
            const isLast = idx === list.length - 1;
            const clean = entry.replace(/\/$/, "");
            const full = (dir === "/" ? "" : dir) + "/" + clean;
            res += prefix + (isLast ? "└── " : "├── ") + entry + "\n";
            if (FS[full]) {
                res += renderTree(full, prefix + (isLast ? "    " : "│   "));
            }
        });
        return res;
    }

    function runCmd(raw) {
        const line = raw.trim();
        print(`${promptEl.textContent} ${line}`, "devops-line-cmd");
        if (!line) return;
        history.push(line);
        histIdx = history.length;

        // Окрема обробка теоретичної команди sudo
        if (line === "sudo" || line === "man sudo" || line === "sudo --help") {
            print(SUDO_THEORY, "devops-line-ok");
        } else {
            const cleanLine = line.replace(/^sudo\s+/, "");
            const [cmd, ...args] = cleanLine.split(/\s+/);
            const arg1 = args[0] || "";

            if (cmd === "help") {
                print("Доступні команди: ls, cd, pwd, mkdir <dir>, cat <file>, grep <word> <file>, apt update, apt install tree|nano, tree [path], nano <file>, ping 8.8.8.8, sudo (теорія), ss -tulpn, docker ps, git status, whoami, uname -a, clear", "devops-line-muted");
            } else if (cmd === "clear") {
                out.innerHTML = "";
            } else if (cmd === "pwd") {
                print(cwd);
            } else if (cmd === "whoami") {
                print("den1mten (DevOps & Fullstack Admin)");
            } else if (cmd === "uname") {
                print("Linux den1mten-space 6.8.0-ubuntu #42-SMP x86_64 GNU/Linux");
            } else if (cmd === "ping") {
                const target = args.find(a => !a.startsWith("-") && isNaN(Number(a))) || args[args.length - 1];
                if (!target) {
                    print("ping: usage error: Destination address required (наприклад: ping 8.8.8.8)", "devops-line-err");
                } else {
                    print([
                        `PING ${target} (${target}) 56(84) bytes of data.`,
                        `64 bytes from ${target}: icmp_seq=1 ttl=118 time=18.4 ms`,
                        `64 bytes from ${target}: icmp_seq=2 ttl=118 time=17.9 ms`,
                        `64 bytes from ${target}: icmp_seq=3 ttl=118 time=18.2 ms`,
                        `64 bytes from ${target}: icmp_seq=4 ttl=118 time=18.0 ms`,
                        `--- ${target} ping statistics ---`,
                        `4 packets transmitted, 4 received, 0% packet loss, time 3004ms`,
                        `rtt min/avg/max/mdev = 17.9/18.1/18.4/0.19 ms`
                    ].join("\n"), "devops-line-ok");
                }
            } else if (cmd === "mkdir") {
                if (!arg1) {
                    print("mkdir: missing operand. Приклад: mkdir myfolder", "devops-line-err");
                } else {
                    const target = resolvePath(arg1);
                    const parts = target.split("/").filter(Boolean);
                    const name = parts.pop();
                    const parent = "/" + parts.join("/");
                    if (!FS[parent]) {
                        print(`mkdir: cannot create directory '${arg1}': No such file or directory`, "devops-line-err");
                    } else if (FS[target]) {
                        print(`mkdir: cannot create directory '${arg1}': File exists`, "devops-line-err");
                    } else {
                        FS[target] = [];
                        FS[parent].push(name + "/");
                        FS[parent].sort();
                        print(`Директорію '${target}' створено ✅`, "devops-line-ok");
                    }
                }
            } else if (cmd === "apt" && arg1 === "update") {
                state.aptUpdated = true;
                print("Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nGet:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]\nReading package lists... Done\nBuilding dependency tree... Done\nAll packages are up to date.");
            } else if (cmd === "apt" && arg1 === "install") {
                const pkg = args[1] || "";
                if (!state.aptUpdated) {
                    print("E: Unable to locate package. Спершу виконай: sudo apt update", "devops-line-err");
                } else if (pkg === "tree" || pkg === "nano") {
                    if (state.installed[pkg]) {
                        print(`${pkg} is already the newest version.`);
                    } else {
                        state.installed[pkg] = true;
                        print(`Reading package lists... Done\nThe following NEW packages will be installed: ${pkg}\nSetting up ${pkg} ... Done ✅`, "devops-line-ok");
                    }
                } else {
                    print(`E: Package '${pkg || "(empty)"}' не додано в тренажер. Доступні: tree, nano`, "devops-line-err");
                }
            } else if (cmd === "tree") {
                if (!state.installed.tree) {
                    print("Command 'tree' not found, but can be installed with:\nsudo apt install tree", "devops-line-err");
                } else {
                    const target = resolvePath(arg1.startsWith("-") ? "" : arg1 || cwd);
                    if (FS[target]) {
                        print(`${target}\n${renderTree(target)}`);
                    } else if (FILES[target]) {
                        print(`${target} [файл]\n└── ${target.split("/").pop()}\n\n(Вміст можна відкрити через: cat ${target})`);
                    } else {
                        print(`tree: '${arg1 || target}': No such file or directory`, "devops-line-err");
                    }
                }
            } else if (cmd === "nano") {
                if (!state.installed.nano) {
                    print("Command 'nano' not found, but can be installed with:\nsudo apt install nano", "devops-line-err");
                } else if (!arg1) {
                    print("Usage: nano <filename>", "devops-line-err");
                } else {
                    const file = resolvePath(arg1);
                    if (FILES[file]) {
                        print(`--- GNU nano (${file}) ---\n${FILES[file]}\n---------------------------\n^X Exit (режим перегляду)`);
                        if (file === "/etc/netplan/netplan.yaml") print(NETPLAN_EXPLANATION, "devops-line-muted");
                    } else {
                        print(`nano: ${arg1}: No such file`, "devops-line-err");
                    }
                }
            } else if (cmd === "ls") {
                const target = resolvePath(arg1.startsWith("-") ? cwd : arg1 || cwd);
                const list = FS[target];
                if (!list) print(`ls: cannot access '${arg1}': No such file or directory`, "devops-line-err");
                else print(arg1.includes("l") ? list.map(f => `${f.endsWith("/") ? "drwxr-xr-x" : "-rw-r--r--"} 1 den1mten space 2.4K Nov 26 ${f}`).join("\n") : list.join("   "));
            } else if (cmd === "cd") {
                const target = resolvePath(arg1);
                if (FS[target]) {
                    cwd = target;
                    promptEl.textContent = `den1mten@space:${cwd === "/home/den1mten" ? "~" : cwd}$`;
                } else {
                    print(`bash: cd: ${arg1}: No such file or directory`, "devops-line-err");
                }
            } else if (cmd === "cat") {
                const file = resolvePath(arg1);
                if (FILES[file]) {
                    print(FILES[file]);
                    if (file === "/etc/netplan/netplan.yaml") {
                        print(NETPLAN_EXPLANATION, "devops-line-muted");
                    }
                } else {
                    print(`cat: ${arg1}: No such file`, "devops-line-err");
                }
            } else if (cmd === "grep") {
                const pattern = args[0] || "";
                const file = resolvePath(args[1] || "");
                if (!FILES[file]) print("Usage: grep <pattern> <file>", "devops-line-err");
                else print(FILES[file].split("\n").filter(l => l.includes(pattern)).join("\n") || "(no matches)");
            } else if (cmd === "ss") {
                print("Netid  State   Local Address:Port   Process\ntcp    LISTEN  0.0.0.0:80           nginx\ntcp    LISTEN  127.0.0.1:3000       node (space-api)\ntcp    LISTEN  127.0.0.1:5432       postgres");
            } else if (cmd === "docker") {
                print("CONTAINER ID   IMAGE             STATUS         PORTS\na91f3c82b104   node:20-alpine    Up 4 days      127.0.0.1:3000->3000/tcp\n77c2d01e94ab   postgres:16       Up 4 days      5432/tcp");
            } else if (cmd === "git") {
                print("On branch main\nYour branch is up to date with 'origin/main'.\nnothing to commit, working tree clean");
            } else {
                print(`bash: ${cmd}: command not found (введи 'help')`, "devops-line-err");
            }
        }

        if (QUESTS[questIdx % QUESTS.length].check(line)) {
            print("✅ Квест виконано! Переходимо до наступного завдання.", "devops-line-ok");
            questIdx++;
            renderQuest();
        }
    }

    inp.addEventListener("keydown", e => {
        if (e.key === "Enter") { const v = inp.value; inp.value = ""; runCmd(v); }
        else if (e.key === "ArrowUp" && histIdx > 0) { e.preventDefault(); histIdx--; inp.value = history[histIdx] || ""; }
        else if (e.key === "ArrowDown" && histIdx < history.length) { e.preventDefault(); histIdx = Math.min(history.length, histIdx + 1); inp.value = history[histIdx] || ""; }
    });

    document.querySelectorAll("[data-devcmd]").forEach(btn => {
        btn.addEventListener("click", () => { inp.value = btn.dataset.devcmd; inp.focus(); runCmd(inp.value); inp.value = ""; });
    });

    if (pane) pane.addEventListener("click", (e) => {
        if (!e.target.closest(".devops-tool-btn")) inp.focus();
    });
    print("Den1mteN Space Interactive Shell v3.1 — введи 'help' або натисни '💡 Показати підказку'.", "devops-line-muted");
    renderQuest();
})();
