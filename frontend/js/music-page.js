(function () {
window.showSection = function showSection(sectionId){

    let sections =
    document.querySelectorAll('.section');

    sections.forEach(section=>{

        section.classList.remove('active');

    });

    document
    .getElementById(sectionId)
    .classList.add('active');
}

/* ✨ glow */

setInterval(()=>{

    document.querySelector('.glow')
    .style.opacity =
    Math.random()*0.5+0.5;

},2000);

document.addEventListener("play", (e) => {
    if (e.target && e.target.tagName === "AUDIO") {
        document.querySelectorAll("#tracksContainer .card.is-playing").forEach(c => c.classList.remove("is-playing"));
        const card = e.target.closest(".card");
        if (card) card.classList.add("is-playing");
    }
}, true);
document.addEventListener("pause", (e) => {
    if (e.target && e.target.tagName === "AUDIO") {
        const card = e.target.closest(".card");
        if (card) card.classList.remove("is-playing");
    }
}, true);
document.addEventListener("ended", (e) => {
    if (e.target && e.target.tagName === "AUDIO") {
        const card = e.target.closest(".card");
        if (card) card.classList.remove("is-playing");
    }
}, true);
})();
