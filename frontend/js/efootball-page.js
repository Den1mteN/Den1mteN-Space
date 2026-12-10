(function () {
/* ✨ glow */

setInterval(()=>{

    document.querySelector('.glow')
    .style.opacity =
    Math.random()*0.5+0.5;

},2000);

(function () {
    var box = document.getElementById("pollLightbox");
    var img = document.getElementById("pollLightboxImg");
    var closeBtn = document.getElementById("pollLightboxClose");
    if (!box || !img || !closeBtn) return;

    function openLightbox(src, alt) {
        img.src = src;
        img.alt = alt || "";
        box.classList.add("is-open");
    }
    function closeLightbox() {
        box.classList.remove("is-open");
        img.src = "";
    }

    document.addEventListener("click", function (e) {
        var targetImg = e.target.closest(".poll-opt img, .poll-media");
        if (targetImg && targetImg.getAttribute("src")) {
            // Якщо опитування завершене або користувач клікнув безпосередньо по картинці — відкриваємо у повний розмір
            e.preventDefault();
            e.stopPropagation();
            openLightbox(targetImg.getAttribute("src"), targetImg.getAttribute("alt"));
            return;
        }
        if (e.target === box || e.target === closeBtn) {
            closeLightbox();
        }
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && box.classList.contains("is-open")) {
            closeLightbox();
        }
    });
})();


(function () {
    var root = document.getElementById("etigersMascotWidget");
    if (!root) return;

    var bubble = document.getElementById("etigersMascotBubble");
    var textEl = document.getElementById("etigersMascotText");
    var closeBtn = document.getElementById("etigersMascotClose");
    var restoreBtn = document.getElementById("etigersMascotRestore");
    var trigger = document.getElementById("etigersMascotTrigger");
    var video = document.getElementById("etigersMascotVideo");
    var fallback = document.getElementById("etigersMascotFallback");

    var phrases = [
        "Кидай інші ігри — залітай на турнір eTigers!",
        "Готовий перевірити скіл у коопі? Тисни сюди!",
        "М'яч сам у сітку не залетить — го на поле eTigers!",
        "Відкриті турніри чекають на чемпіона!"
    ];
    var idx = 0;

    if (video && fallback) {
        var hideFallback = function () { fallback.style.display = "none"; };
        var showFallback = function () { fallback.style.display = "flex"; };
        video.addEventListener("loadeddata", hideFallback);
        video.addEventListener("playing", hideFallback);
        video.addEventListener("error", showFallback);
        var srcEl = video.querySelector("source");
        if (srcEl) {
            srcEl.addEventListener("error", showFallback);
        }
    }

    function setCollapsed(collapsed) {
        root.classList.toggle("is-collapsed", collapsed);
        if (restoreBtn) restoreBtn.hidden = !collapsed;
        try {
            sessionStorage.setItem("etigers_mascot_collapsed", collapsed ? "1" : "0");
        } catch (e) {}
    }

    try {
        if (sessionStorage.getItem("etigers_mascot_collapsed") === "1") {
            setCollapsed(true);
        }
    } catch (e) {}

    if (closeBtn) {
        closeBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            setCollapsed(true);
        });
    }
    if (restoreBtn) {
        restoreBtn.addEventListener("click", function () {
            setCollapsed(false);
        });
    }

    function goToTournaments() {
        var target = document.getElementById("tmTitle") || document.getElementById("tmBlock") || document.getElementById("efootballWeeklyVideoRoot");
        if (!target) return;
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        var card = target.closest(".card") || target;
        card.classList.add("etigers-mascot-highlight");
        setTimeout(function () {
            card.classList.remove("etigers-mascot-highlight");
        }, 1600);
    }

    var modal = document.getElementById("etigersMascotModal");
    var modalVideo = document.getElementById("etigersModalVideo");
    var modalClose = document.getElementById("etigersModalClose");
    var modalCta = document.getElementById("etigersModalCta");

    function openMascotModal() {
        if (!modal || !modalVideo) {
            goToTournaments();
            return;
        }
        if (video) {
            try { video.pause(); } catch (e) {}
        }
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        modalVideo.currentTime = 0;
        modalVideo.muted = false;
        modalVideo.volume = 1;
        var playPromise = modalVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(function () {});
        }
    }

    function closeMascotModal() {
        if (!modal) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        if (modalVideo) {
            try {
                modalVideo.pause();
                modalVideo.muted = true;
            } catch (e) {}
        }
        if (video && !root.classList.contains("is-collapsed")) {
            try { video.play(); } catch (e) {}
        }
    }

    if (trigger) trigger.addEventListener("click", openMascotModal);
    if (bubble) bubble.addEventListener("click", openMascotModal);
    if (modalClose) modalClose.addEventListener("click", closeMascotModal);
    if (modal) {
        modal.addEventListener("click", function (e) {
            if (e.target === modal) closeMascotModal();
        });
    }
    if (modalCta) {
        modalCta.addEventListener("click", function () {
            closeMascotModal();
            goToTournaments();
        });
    }
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && modal && modal.classList.contains("is-open")) {
            closeMascotModal();
        }
    });

    setInterval(function () {
        if (root.classList.contains("is-collapsed") || !textEl || !bubble) return;
        bubble.classList.add("is-switching");
        setTimeout(function () {
            idx = (idx + 1) % phrases.length;
            textEl.textContent = phrases[idx];
            bubble.classList.remove("is-switching");
        }, 240);
    }, 6800);
})();

})();
