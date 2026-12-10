(function () {

    var token = localStorage.getItem("token");

    if (!token) {
        return;
    }

    var today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });

    if (localStorage.getItem("dailyVisitDone") === today) {
        return;
    }

    fetch("/api/points/daily-visit", {
        method: "POST",
        headers: { Authorization: "Bearer " + token }
    })
        .then(function (res) {
            return res.json();
        })
        .then(function (data) {
            if (data && data.success) {
                localStorage.setItem("dailyVisitDone", today);
            }
        })
        .catch(function () {});

})();
