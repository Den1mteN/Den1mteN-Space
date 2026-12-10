const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const pool = require("../db/postgres");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

const CATEGORIES = ["electronics", "clothes", "home", "hobby", "services", "other"];
const MAX_PENDING = 3;
const MAX_PER_DAY = 5;
const MAX_PHOTOS = 3;
const MAX_PHOTO_SIZE = 3 * 1024 * 1024;

const UPLOAD_DIR = "/var/lib/den1mten-uploads/market";
const URL_PREFIX = "/assets/images/market/";

const EXT_BY_TYPE = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
};

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, UPLOAD_DIR);
    },
    filename: function (req, file, cb) {
        const ext = EXT_BY_TYPE[file.mimetype] || ".bin";
        cb(null, "market-" + Date.now() + "-" + crypto.randomBytes(8).toString("hex") + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: MAX_PHOTO_SIZE, files: MAX_PHOTOS },
    fileFilter: function (req, file, cb) {
        if (EXT_BY_TYPE[file.mimetype]) {
            cb(null, true);
        } else {
            cb(new Error("BAD_TYPE"));
        }
    }
});

function parseId(value) {
    const id = parseInt(value, 10);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function fail(res, status, message) {
    return res.status(status).json({ success: false, message: message });
}

function serverError(res, label, err) {
    console.error(label, err);
    return fail(res, 500, "Internal server error");
}

async function isAdmin(userId) {

    const result = await pool.query(
        "SELECT role FROM users WHERE id = $1",
        [userId]
    );

    return result.rows.length > 0 && result.rows[0].role === "admin";

}

async function cleanupFiles(files) {

    for (const file of files || []) {
        try {
            await fs.promises.unlink(file.path);
        } catch (e) {
            // файл уже видалено
        }
    }

}

async function removeStoredImages(urls) {

    for (const url of urls || []) {

        if (typeof url !== "string" || url.indexOf(URL_PREFIX) !== 0) {
            continue;
        }

        try {
            await fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(url)));
        } catch (e) {
            // файл уже видалено
        }

    }

}

async function isRealImage(filePath) {

    let handle;

    try {

        handle = await fs.promises.open(filePath, "r");

        const buf = Buffer.alloc(12);
        await handle.read(buf, 0, 12, 0);

        const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
        const isWebp = buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP";

        return isJpeg || isPng || isWebp;

    } catch (e) {

        return false;

    } finally {

        if (handle) {
            await handle.close();
        }

    }

}

function uploadPhotos(req, res, next) {

    upload.array("photos", MAX_PHOTOS)(req, res, function (err) {

        if (!err) {
            return next();
        }

        let message = "Не вдалося завантажити фото";

        if (err.code === "LIMIT_FILE_SIZE") {
            message = "Фото завелике, максимум 3 МБ";
        } else if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
            message = "Можна додати не більше 3 фото";
        } else if (err.message === "BAD_TYPE") {
            message = "Дозволені лише JPG, PNG і WebP";
        }

        return fail(res, 400, message);

    });

}

// Опубліковані оголошення
router.get("/market", authMiddleware, async (req, res) => {

    try {

        const category = String(req.query.category || "").trim();
        const params = [];
        let where = "l.status = 'approved'";

        if (category) {

            if (!CATEGORIES.includes(category)) {
                return fail(res, 400, "Невідома категорія");
            }

            params.push(category);
            where += " AND l.category = $1";

        }

        if (req.query.free === "1") {
            where += " AND l.is_free = TRUE";
        }

        const result = await pool.query(
            `
            SELECT
                l.id, l.title, l.description, l.category,
                l.price, l.contact, l.approved_at, l.is_free, l.image_urls,
                u.username AS seller_username
            FROM market_listings l
            JOIN users u ON u.id = l.user_id
            WHERE ${where}
            ORDER BY l.approved_at DESC
            LIMIT 100
            `,
            params
        );

        return res.json({ success: true, listings: result.rows });

    } catch (err) {
        return serverError(res, "GET /api/market error:", err);
    }

});

// Мої оголошення з будь-яким статусом
router.get("/market/mine", authMiddleware, async (req, res) => {

    try {

        const result = await pool.query(
            `
            SELECT id, title, description, category, price, contact, is_free,
                   image_urls, status, reject_reason, created_at, approved_at
            FROM market_listings
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT 100
            `,
            [req.user.id]
        );

        return res.json({ success: true, listings: result.rows });

    } catch (err) {
        return serverError(res, "GET /api/market/mine error:", err);
    }

});

// Черга на розгляд, лише для адміна
router.get("/market/admin/pending", authMiddleware, async (req, res) => {

    try {

        if (!(await isAdmin(req.user.id))) {
            return fail(res, 403, "Недостатньо прав");
        }

        const result = await pool.query(
            `
            SELECT
                l.id, l.title, l.description, l.category,
                l.price, l.contact, l.created_at, l.is_free, l.image_urls,
                u.username AS seller_username
            FROM market_listings l
            JOIN users u ON u.id = l.user_id
            WHERE l.status = 'pending'
            ORDER BY l.created_at ASC
            LIMIT 100
            `
        );

        return res.json({ success: true, listings: result.rows });

    } catch (err) {
        return serverError(res, "GET /api/market/admin/pending error:", err);
    }

});

// Створити оголошення, воно потрапляє на розгляд
router.post("/market", authMiddleware, uploadPhotos, async (req, res) => {

    const files = req.files || [];

    async function reject(status, message) {
        await cleanupFiles(files);
        return fail(res, status, message);
    }

    const isFree = req.body.is_free === true || req.body.is_free === "true";
    const title = String(req.body.title || "").trim();
    const description = String(req.body.description || "").trim();
    const category = String(req.body.category || "").trim();
    const price = isFree ? null : (String(req.body.price || "").trim() || null);
    const contact = String(req.body.contact || "").trim() || null;

    if (title.length < 3 || title.length > 100) {
        return reject(400, "Назва має містити від 3 до 100 символів");
    }

    if (description.length < 10 || description.length > 2000) {
        return reject(400, "Опис має містити від 10 до 2000 символів");
    }

    if (!CATEGORIES.includes(category)) {
        return reject(400, "Оберіть категорію");
    }

    if (price && price.length > 40) {
        return reject(400, "Ціна задовга, максимум 40 символів");
    }

    if (contact && contact.length > 100) {
        return reject(400, "Контакт задовгий, максимум 100 символів");
    }

    try {

        for (const file of files) {
            if (!(await isRealImage(file.path))) {
                return reject(400, "Один із файлів не схожий на зображення");
            }
        }

        const counts = await pool.query(
            `
            SELECT
                COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_cnt,
                COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '1 day')::int AS day_cnt
            FROM market_listings
            WHERE user_id = $1
            `,
            [req.user.id]
        );

        if (counts.rows[0].pending_cnt >= MAX_PENDING) {
            return reject(429, "Забагато оголошень на розгляді, дочекайтеся рішення модератора");
        }

        if (counts.rows[0].day_cnt >= MAX_PER_DAY) {
            return reject(429, "Ліміт нових оголошень на добу вичерпано");
        }

        const imageUrls = files.map(function (file) {
            return URL_PREFIX + file.filename;
        });

        const result = await pool.query(
            `
            INSERT INTO market_listings
                (user_id, title, description, category, price, contact, is_free, image_urls)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id, status, created_at
            `,
            [req.user.id, title, description, category, price, contact, isFree, imageUrls]
        );

        return res.status(201).json({
            success: true,
            message: "Оголошення надіслано на розгляд",
            listing: result.rows[0]
        });

    } catch (err) {

        await cleanupFiles(files);

        return serverError(res, "POST /api/market error:", err);

    }

});

// Схвалити, лише адмін
router.post("/market/:id/approve", authMiddleware, async (req, res) => {

    const id = parseId(req.params.id);

    if (!id) {
        return fail(res, 400, "Некоректний id");
    }

    try {

        if (!(await isAdmin(req.user.id))) {
            return fail(res, 403, "Недостатньо прав");
        }

        const result = await pool.query(
            `
            UPDATE market_listings
            SET status = 'approved', approved_at = NOW(), reject_reason = NULL
            WHERE id = $1 AND status = 'pending'
            RETURNING id
            `,
            [id]
        );

        if (result.rows.length === 0) {
            return fail(res, 404, "Оголошення не знайдено або вже розглянуте");
        }

        return res.json({ success: true, message: "Оголошення опубліковано" });

    } catch (err) {
        return serverError(res, "POST /api/market/:id/approve error:", err);
    }

});

// Відхилити, лише адмін
router.post("/market/:id/reject", authMiddleware, async (req, res) => {

    const id = parseId(req.params.id);
    const reason = String((req.body && req.body.reason) || "").trim() || null;

    if (!id) {
        return fail(res, 400, "Некоректний id");
    }

    if (reason && reason.length > 200) {
        return fail(res, 400, "Причина задовга, максимум 200 символів");
    }

    try {

        if (!(await isAdmin(req.user.id))) {
            return fail(res, 403, "Недостатньо прав");
        }

        const result = await pool.query(
            `
            UPDATE market_listings
            SET status = 'rejected', reject_reason = $2
            WHERE id = $1 AND status = 'pending'
            RETURNING id
            `,
            [id, reason]
        );

        if (result.rows.length === 0) {
            return fail(res, 404, "Оголошення не знайдено або вже розглянуте");
        }

        return res.json({ success: true, message: "Оголошення відхилено" });

    } catch (err) {
        return serverError(res, "POST /api/market/:id/reject error:", err);
    }

});

// Закрити своє оголошення, наприклад коли продано
router.post("/market/:id/close", authMiddleware, async (req, res) => {

    const id = parseId(req.params.id);

    if (!id) {
        return fail(res, 400, "Некоректний id");
    }

    try {

        const result = await pool.query(
            `
            UPDATE market_listings
            SET status = 'closed'
            WHERE id = $1 AND user_id = $2 AND status = 'approved'
            RETURNING id
            `,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return fail(res, 404, "Опубліковане оголошення не знайдено");
        }

        return res.json({ success: true, message: "Оголошення закрито" });

    } catch (err) {
        return serverError(res, "POST /api/market/:id/close error:", err);
    }

});

// Видалити: власник або адмін, разом з файлами фото
router.delete("/market/:id", authMiddleware, async (req, res) => {

    const id = parseId(req.params.id);

    if (!id) {
        return fail(res, 400, "Некоректний id");
    }

    try {

        const admin = await isAdmin(req.user.id);

        const result = await pool.query(
            `
            DELETE FROM market_listings
            WHERE id = $1 AND (user_id = $2 OR $3::boolean)
            RETURNING id, image_urls
            `,
            [id, req.user.id, admin]
        );

        if (result.rows.length === 0) {
            return fail(res, 404, "Оголошення не знайдено");
        }

        await removeStoredImages(result.rows[0].image_urls);

        return res.json({ success: true, message: "Оголошення видалено" });

    } catch (err) {
        return serverError(res, "DELETE /api/market/:id error:", err);
    }

});

// Редагувати своє оголошення, після чого воно знову йде на розгляд
router.put("/market/:id", authMiddleware, uploadPhotos, async (req, res) => {

    const files = req.files || [];

    async function reject(status, message) {
        await cleanupFiles(files);
        return fail(res, status, message);
    }

    const id = parseId(req.params.id);

    if (!id) {
        return reject(400, "Некоректний id");
    }

    const isFree = req.body.is_free === true || req.body.is_free === "true";
    const title = String(req.body.title || "").trim();
    const description = String(req.body.description || "").trim();
    const category = String(req.body.category || "").trim();
    const price = isFree ? null : (String(req.body.price || "").trim() || null);
    const contact = String(req.body.contact || "").trim() || null;

    if (title.length < 3 || title.length > 100) {
        return reject(400, "Назва має містити від 3 до 100 символів");
    }

    if (description.length < 10 || description.length > 2000) {
        return reject(400, "Опис має містити від 10 до 2000 символів");
    }

    if (!CATEGORIES.includes(category)) {
        return reject(400, "Оберіть категорію");
    }

    if (price && price.length > 40) {
        return reject(400, "Ціна задовга, максимум 40 символів");
    }

    if (contact && contact.length > 100) {
        return reject(400, "Контакт задовгий, максимум 100 символів");
    }

    let keepUrls = [];

    try {

        const parsed = JSON.parse(String(req.body.keep_images || "[]"));

        if (Array.isArray(parsed)) {
            keepUrls = parsed.filter(function (u) {
                return typeof u === "string";
            });
        }

    } catch (e) {
        return reject(400, "Некоректний список фото");
    }

    for (const file of files) {
        if (!(await isRealImage(file.path))) {
            return reject(400, "Один із файлів не схожий на зображення");
        }
    }

    const client = await pool.connect();

    try {

        await client.query("BEGIN");

        const current = await client.query(
            `
            SELECT image_urls, status
            FROM market_listings
            WHERE id = $1 AND user_id = $2
            FOR UPDATE
            `,
            [id, req.user.id]
        );

        if (current.rows.length === 0) {
            await client.query("ROLLBACK");
            return reject(404, "Оголошення не знайдено");
        }

        const row = current.rows[0];

        if (row.status === "closed") {
            await client.query("ROLLBACK");
            return reject(400, "Закрите оголошення редагувати не можна");
        }

        const oldUrls = row.image_urls || [];

        const kept = oldUrls.filter(function (u) {
            return keepUrls.includes(u);
        });

        if (kept.length + files.length > MAX_PHOTOS) {
            await client.query("ROLLBACK");
            return reject(400, "Можна мати не більше 3 фото");
        }

        const pendingCount = await client.query(
            `
            SELECT COUNT(*)::int AS cnt
            FROM market_listings
            WHERE user_id = $1 AND status = 'pending' AND id <> $2
            `,
            [req.user.id, id]
        );

        if (pendingCount.rows[0].cnt >= MAX_PENDING) {
            await client.query("ROLLBACK");
            return reject(429, "Забагато оголошень на розгляді, дочекайтеся рішення модератора");
        }

        const newUrls = kept.concat(files.map(function (file) {
            return URL_PREFIX + file.filename;
        }));

        await client.query(
            `
            UPDATE market_listings
            SET title = $3,
                description = $4,
                category = $5,
                price = $6,
                contact = $7,
                is_free = $8,
                image_urls = $9,
                status = 'pending',
                reject_reason = NULL,
                approved_at = NULL
            WHERE id = $1 AND user_id = $2
            `,
            [id, req.user.id, title, description, category, price, contact, isFree, newUrls]
        );

        await client.query("COMMIT");

        const removed = oldUrls.filter(function (u) {
            return !kept.includes(u);
        });

        await removeStoredImages(removed);

        return res.json({
            success: true,
            message: "Зміни збережено, оголошення надіслано на повторний розгляд"
        });

    } catch (err) {

        try {
            await client.query("ROLLBACK");
        } catch (e) {
            console.error("market edit rollback error:", e);
        }

        await cleanupFiles(files);

        return serverError(res, "PUT /api/market/:id error:", err);

    } finally {

        client.release();

    }

});

module.exports = router;
