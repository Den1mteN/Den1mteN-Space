(function () {
    const card = document.getElementById("giftsCard");
    if (!card) return;
    const openGifts = () => { window.location.href = "/gifts.html"; };
    card.classList.add("is-link");
    card.setAttribute("role", "link");
    card.setAttribute("tabindex", "0");
    card.addEventListener("click", openGifts);
    card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openGifts();
        }
    });
})();
