(function () {
    const out = document.getElementById("devopsOutput");
    const inp = document.getElementById("devopsInput");
    const promptEl = document.getElementById("devopsPrompt");
    const questTitle = document.getElementById("devopsQuestTitle");
    const questText = document.getElementById("devopsQuestText");
    const pane = document.getElementById("devopsTermPane");
    if (!out || !inp) return;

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
        "/etc/netplan/netplan.yaml": "network:\n  version: 2\n  renderer: networkd\n  ethernets:\n    eth0:\n      dhcp4: no\n      addresses:\n        - 192.168.1.50/24\n      routes:\n        - to: default\n          via: 192.168.1.1\n      nameservers:\n        addresses:\n          - 1.1.1.1\n          - 8.8.8.8",
        "/etc/nginx/myproject.conf": "server {\n  listen 80;\n  location /api { proxy_pass http://127.0.0.1:3000; }\n}",
        "/opt/space/docker-compose.yml": "services:\n  api:\n    image: node:20-alpine\n    ports: ['3000:3000']\n  db:\n    image: postgres:16"
    };

    const QUESTS = [
        { title: "Квест 1/5: Логи інциденту", desc: "Перейди в /var/log, подивись список файлів і знайди FLAG{...} у логах Nginx.", check: cmd => cmd.includes("nginx-error.log") },
        { title: "Квест 2/5: Пакети Ubuntu", desc: "Онови списки пакетів (sudo apt update) і встанови tree або nano.", check: cmd => cmd.includes("apt install tree") || cmd.includes("apt install nano") },
        { title: "Квест 3/5: Мережа Netplan", desc: "Дістанься до /etc/netplan і відкрий netplan.yaml (cat або nano).", check: cmd => cmd.includes("netplan.yaml") },
        { title: "Квест 4/5: Перевірка портів", desc: "Перевір, які порти зараз слухає сервер (використай ss -tulpn).", check: cmd => cmd.startsWith("ss") },
        { title: "Квест 5/5: Контейнери та Git", desc: "Переглянь docker ps або git status.", check: cmd => cmd.startsWith("docker ps") || cmd.startsWith("git status") }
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

        const cleanLine = line.replace(/^sudo\s+/, "");
        const [cmd, ...args] = cleanLine.split(/\s+/);
        const arg1 = args[0] || "";

        if (cmd === "help") {
            print("Доступні команди: ls, cd, pwd, cat <file>, grep <word> <file>, apt update, apt install tree|nano, tree [dir], nano <file>, ss -tulpn, docker ps, git status, whoami, uname -a, clear", "devops-line-muted");
        } else if (cmd === "clear") {
            out.innerHTML = "";
        } else if (cmd === "pwd") {
            print(cwd);
        } else if (cmd === "whoami") {
            print("den1mten (DevOps & Fullstack Admin)");
        } else if (cmd === "uname") {
            print("Linux den1mten-space 6.8.0-ubuntu #42-SMP x86_64 GNU/Linux");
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
                if (!FS[target]) print(`tree: '${arg1 || target}': No such directory`, "devops-line-err");
                else print(`${target}\n${renderTree(target)}`);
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
            if (FILES[file]) print(FILES[file]);
            else print(`cat: ${arg1}: No such file`, "devops-line-err");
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

    if (pane) pane.addEventListener("click", () => inp.focus());
    print("Den1mteN Space Interactive Shell v2.7 — введи 'help' або натисни команду праворуч.", "devops-line-muted");
    renderQuest();
})();
