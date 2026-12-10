(function () {

    var box = document.getElementById("pointsHistory");

    if (!box) {
        return;
    }

    var token = localStorage.getItem("token");

    if (!token) {
        return;
    }

    function el(tag, className, text) {

        var node = document.createElement(tag);

        if (className) {
            node.className = className;
        }

        if (text !== undefined && text !== null) {
            node.textContent = text;
        }

        return node;

    }

    function deltaText(item) {

        var parts = [];

        if (item.points_delta !== 0) {
            parts.push((item.points_delta > 0 ? "+" : "") + item.points_delta + " D");
        }

        if (item.stock_delta !== 0) {
            parts.push((item.stock_delta > 0 ? "+" : "") + item.stock_delta + " 🎁");
        }

        return parts.join(" • ");

    }

    function render(list) {

        box.textContent = "";

        if (!list.length) {
            box.appendChild(el("div", "empty", "Історія балів поки порожня."));
            return;
        }

        list.forEach(function (item) {

            var row = el("div", "points-row");

            var left = el("div", "points-note", item.note || item.kind);
            left.appendChild(
                el("span", "points-date", new Date(item.created_at).toLocaleString("uk-UA"))
            );

            var positive = item.points_delta > 0 || item.stock_delta > 0;

            var right = el(
                "div",
                positive ? "points-plus" : "points-minus",
                deltaText(item)
            );

            row.appendChild(left);
            row.appendChild(right);
            box.appendChild(row);

        });

        function applyScrollLimit() {
            var rows = box.querySelectorAll(".points-row");
            if (rows.length > 10) {
                var h = 0;
                for (var i = 0; i < 10; i++) {
                    h += rows[i].offsetHeight || 44;
                }
                var gap = parseFloat(getComputedStyle(box).rowGap || getComputedStyle(box).gap) || 8;
                box.style.maxHeight = (h + gap * 9) + "px";
                box.style.overflowY = "auto";
                box.style.overflowX = "hidden";
                box.style.paddingRight = "6px";
            } else {
                box.style.maxHeight = "";
                box.style.overflowY = "";
                box.style.overflowX = "";
                box.style.paddingRight = "";
            }
        }
        applyScrollLimit();
        requestAnimationFrame(applyScrollLimit);

    }

    async function load() {

        try {

            var res = await fetch("/api/points/history", {
                headers: { Authorization: "Bearer " + token },
                cache: "no-store"
            });

            if (!res.ok) {
                return;
            }

            var data = await res.json();

            if (data && data.success) {
                render(data.history);
            }

        } catch (e) {
            console.error("Points history error:", e);
        }

    }

    window.loadPointsHistory = load;

    load();

})();
