(function () {
  const CONFIG = {
    basePath: "/assets/stickers/",
    mainFile: "stick26main.webp",
    mainIndex: 26,
    totalCount: 40,
    zipUrl: "/assets/stickers/den1mten-stickers.zip",
    telegramUrl: "https://t.me/addstickers/den1mten_by_Den1mteN_bot",
    title: "Den1mteN Sticker Pack",
    description: "40 авторських стікерів. Додавай у Telegram або завантажуй архів."
  };

  function getStickerFilename(index) {
    return (index === CONFIG.mainIndex ? CONFIG.mainFile : `stick${index}.webp`) + "?v=2";
  }

  async function fetchStats(hintEl, statsEl) {
    try {
      const res = await fetch("/api/stickers/stats");
      if (!res.ok) return;
      const data = await res.json();
      if (hintEl) hintEl.textContent = `✨ Стікерпак (40) • ⬇️ ${data.total}`;
      if (statsEl) {
        statsEl.textContent = `Всього завантажень: ${data.total} (Telegram: ${data.telegram} • ZIP: ${data.zip})`;
      }
    } catch (_) {}
  }

  async function trackDownload(type, hintEl, statsEl) {
    try {
      const res = await fetch("/api/stickers/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type })
      });
      if (!res.ok) return;
      const data = await res.json();
      if (hintEl) hintEl.textContent = `✨ Стікерпак (40) • ⬇️ ${data.total}`;
      if (statsEl) {
        statsEl.textContent = `Всього завантажень: ${data.total} (Telegram: ${data.telegram} • ZIP: ${data.zip})`;
      }
    } catch (_) {}
  }

  function initBrandSticker() {
    const anchor = document.getElementById("userPanel") || document.querySelector(".brand");
    if (!anchor || document.getElementById("brandStickerTrigger")) return;

    const wrap = document.createElement("div");
    wrap.className = "brand-sticker-wrap";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.id = "brandStickerTrigger";
    trigger.className = "brand-sticker-btn";
    trigger.title = "Натисни, щоб переглянути та завантажити стікерпак";

    const mainImg = document.createElement("img");
    mainImg.src = CONFIG.basePath + CONFIG.mainFile;
    mainImg.alt = CONFIG.title;

    const hint = document.createElement("span");
    hint.className = "brand-sticker-hint";
    hint.textContent = "✨ Забрати стікерпак (40)";

    trigger.append(mainImg, hint);
    wrap.appendChild(trigger);
    anchor.insertAdjacentElement("afterend", wrap);

    const backdrop = document.createElement("div");
    backdrop.className = "sticker-modal-backdrop";
    backdrop.hidden = true;

    const card = document.createElement("div");
    card.className = "sticker-modal-card";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "sticker-modal-close";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Закрити");

    const header = document.createElement("div");
    header.className = "sticker-modal-header";

    const title = document.createElement("h3");
    title.className = "sticker-modal-title";
    title.textContent = CONFIG.title;

    const desc = document.createElement("p");
    desc.className = "sticker-modal-desc";
    desc.textContent = CONFIG.description;

    const statsBar = document.createElement("div");
    statsBar.className = "sticker-stats-bar";
    statsBar.textContent = "Всього завантажень: ...";

    header.append(title, desc, statsBar);

    const grid = document.createElement("div");
    grid.className = "sticker-grid-preview";

    for (let i = 1; i <= CONFIG.totalCount; i++) {
      const cell = document.createElement("div");
      cell.className = "sticker-grid-item";

      const img = document.createElement("img");
      img.src = CONFIG.basePath + getStickerFilename(i);
      img.alt = `Стікер #${i}`;
      img.loading = "lazy";

      cell.appendChild(img);
      grid.appendChild(cell);
    }

    const shareRow = document.createElement("div");
    shareRow.className = "sticker-share-row";

    const linkInput = document.createElement("input");
    linkInput.type = "text";
    linkInput.className = "sticker-link-box";
    linkInput.value = CONFIG.telegramUrl;
    linkInput.readOnly = true;
    linkInput.addEventListener("click", () => linkInput.select());

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "sticker-btn-copy";
    copyBtn.textContent = "📋 Копіювати";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(CONFIG.telegramUrl);
        copyBtn.textContent = "✅ Скопійовано";
        setTimeout(() => { copyBtn.textContent = "📋 Копіювати"; }, 2000);
      } catch (_) {
        linkInput.select();
        document.execCommand("copy");
      }
    });

    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "sticker-btn-share";
    shareBtn.textContent = "📤 Переслати";
    shareBtn.addEventListener("click", () => {
      const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(CONFIG.telegramUrl)}&text=${encodeURIComponent("Тримай стікерпак Den1mteN Space (40 стікерів)!")}`;
      window.open(shareUrl, "_blank", "noopener,noreferrer");
    });

    shareRow.append(linkInput, copyBtn, shareBtn);

    const actions = document.createElement("div");
    actions.className = "sticker-modal-actions";

    const tgLink = document.createElement("a");
    tgLink.className = "sticker-btn-tg";
    tgLink.href = CONFIG.telegramUrl;
    tgLink.target = "_blank";
    tgLink.rel = "noopener noreferrer";
    tgLink.textContent = "✈️ Додати в Telegram";
    tgLink.addEventListener("click", () => trackDownload("telegram", hint, statsBar));

    const zipLink = document.createElement("a");
    zipLink.className = "sticker-btn-zip";
    zipLink.href = CONFIG.zipUrl;
    zipLink.setAttribute("download", "Den1mteN-Stickers.zip");
    zipLink.textContent = "📦 Завантажити пакет (.zip)";
    zipLink.addEventListener("click", () => trackDownload("zip", hint, statsBar));

    actions.append(tgLink, zipLink);

    card.append(closeBtn, header, grid, shareRow, actions);
    backdrop.appendChild(card);

    const openModal = () => {
      backdrop.hidden = false;
      document.body.style.overflow = "hidden";
      fetchStats(hint, statsBar);
    };

    const closeModal = () => {
      backdrop.hidden = true;
      document.body.style.overflow = "";
    };

    trigger.addEventListener("click", openModal);
    closeBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !backdrop.hidden) closeModal();
    });

    document.body.appendChild(backdrop);
    fetchStats(hint, statsBar);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBrandSticker);
  } else {
    initBrandSticker();
  }
})();
