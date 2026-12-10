(function () {
    const card = document.getElementById("marketCard");
    if (!card) return;
    const openMarket = () => { window.location.href = "/market.html"; };
    card.classList.add("is-link");
    card.setAttribute("role", "link");
    card.setAttribute("tabindex", "0");
    card.addEventListener("click", openMarket);
    card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openMarket();
        }
    });
})();
