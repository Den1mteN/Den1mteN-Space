// Одноразовий адмін-інструмент: видає користувачу тимчасовий пароль.
// Запуск з папки backend:  node tools/reset-password.js "нік"

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Pool } = require("pg");

const username = process.argv[2];

if (!username) {

    console.error('Вкажи нік: node tools/reset-password.js "нік"');
    process.exit(1);

}

// дізнаємось, якою бібліотекою хешує логін, щоб хеш був сумісний
const authSource = fs.readFileSync(
    path.join(__dirname, "..", "controllers", "authController.js"),
    "utf8"
);

let libName = null;

if (/require\(["']bcryptjs["']\)/.test(authSource)) libName = "bcryptjs";
else if (/require\(["']bcrypt["']\)/.test(authSource)) libName = "bcrypt";

if (!libName) {

    console.error("Не вдалося визначити бібліотеку хешування в authController.js. Нічого не змінено.");
    process.exit(1);

}

const hasher = require(libName);

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

function makeTempPassword() {

    const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let result = "";

    for (let i = 0; i < 12; i++) {

        result += alphabet[crypto.randomInt(alphabet.length)];

    }

    return result;

}

(async () => {

    try {

        const found = await pool.query(
            "SELECT id, username, password_hash FROM users WHERE LOWER(username) = LOWER($1)",
            [username]
        );

        if (found.rowCount !== 1) {

            console.error("Знайдено користувачів: " + found.rowCount + " (потрібен рівно 1). Нічого не змінено.");
            process.exit(1);

        }

        const user = found.rows[0];

        if (!String(user.password_hash).startsWith("$2")) {

            console.error("Поточний хеш не схожий на bcrypt. Нічого не змінено.");
            process.exit(1);

        }

        const temp = makeTempPassword();
        const hash = await hasher.hash(temp, 10);

        await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, user.id]);

        console.log("Готово. Користувач: " + user.username + " (id " + user.id + ")");
        console.log("Тимчасовий пароль: " + temp);
        console.log("Передай його власнику акаунта надійним каналом і попроси змінити після входу.");

    } catch (err) {

        console.error("Помилка:", err.message);
        process.exit(1);

    } finally {

        await pool.end();

    }

})();
