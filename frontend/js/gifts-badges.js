(function () {

    var box = document.getElementById("badgeList");

    if (!box) {
        return;
    }

    var token = localStorage.getItem("token");

    if (!token) {
        box.textContent = "Увійдіть, щоб побачити свої відзнаки.";
        return;
    }

    async function get(path) {

        var res = await fetch(path, {
            headers: { Authorization: "Bearer " + token },
            cache: "no-store"
        });

        if (!res.ok) {
            return null;
        }

        return res.json();

    }

    async function load() {

        try {

            var me = await get("/api/me");

            if (!me || !me.success) {
                box.textContent = "Не вдалося завантажити відзнаки.";
                return;
            }

            var data = await get("/api/members/" + encodeURIComponent(me.user.username));

            if (!data || !data.success) {
                box.textContent = "Не вдалося завантажити відзнаки.";
                return;
            }

            window.renderBadges(
                box,
                data.badges,
                "Поки що відзнак немає. Нові нагороди з’являтимуться тут."
            );

        } catch (e) {
            console.error("Badges error:", e);
            box.textContent = "Не вдалося завантажити відзнаки.";
        }

    }

    load();

})();
