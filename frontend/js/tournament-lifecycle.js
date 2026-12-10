(function () {

    const titleEl = document.getElementById("tmTitle");
    const waitingEl = document.getElementById("tmWaiting");

    if (!titleEl || !waitingEl) return;

    const card = titleEl.closest(".achv");
    const newForm = document.getElementById("tmNewForm");
    const newTitle = document.getElementById("tmNewTitle");
    const newBtn = document.getElementById("tmNewBtn");
    const newStatus = document.getElementById("tmNewStatus");

    function isAdmin() {

        const token = localStorage.getItem("token");

        if (!token) return false;

        try {

            return JSON.parse(atob(token.split(".")[1])).role === "admin";

        } catch (e) {

            return false;

        }

    }

    async function load() {

        try {

            const res = await fetch("/api/tournament1_state");
            const data = await res.json();
            const state = data.state || {};
            const waiting = !!state.finished;

            titleEl.textContent = waiting
                ? "🏅 Турнір СПІВТОВАРИСТВА"
                : "🏅 " + (state.title || "Турнір СПІВТОВАРИСТВА");

            // у режимі очікування ховаємо вкладки й панелі; порожній inline-стиль повертає керування класам
            card.querySelectorAll(".achv-buttons, .achv-panel").forEach(function (el) {
                el.style.display = waiting ? "none" : "";
            });

            waitingEl.style.display = waiting ? "block" : "none";
            newForm.style.display = (waiting && isAdmin()) ? "block" : "none";

            if (waiting && !newTitle.value) {

                newTitle.value = state.suggested_title || "";

            }

        } catch (err) {

            console.error("Tournament lifecycle load error:", err);

        }

    }

    newBtn.addEventListener("click", async function () {

        newBtn.disabled = true;
        newStatus.textContent = "⏳ Створення...";

        try {

            const res = await fetch("/api/tournament1_new", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + localStorage.getItem("token")
                },
                body: JSON.stringify({ title: newTitle.value.trim() })
            });

            const data = await res.json();

            if (!res.ok || !data.success) {

                newStatus.textContent = "⚠️ " + (data.message || "Помилка");

                return;

            }

            newStatus.textContent = "";
            newTitle.value = "";

            await load();

            document.dispatchEvent(new CustomEvent("tournament-created"));

        } catch (err) {

            console.error("Create tournament error:", err);

            newStatus.textContent = "⚠️ Помилка створення";

        } finally {

            newBtn.disabled = false;

        }

    });

    document.addEventListener("tournament-finished", load);

    load();

})();
