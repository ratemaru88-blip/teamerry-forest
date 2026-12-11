/* Starwind Terrace lightweight loading (2026-12-12)
   方針: 静止画を先に表示し、動画・音源・手紙画像は必要時/アイドル時に読み込む。
   ティールームの優先先読み（asset-queue.js）の考え方を簡略化したもの:
   - 初期表示に必要なものだけ即時読み込み
   - 操作で必要になる素材はホバー/フォーカス/タッチ開始で先読み
   - 表示完了後のアイドル時に、優先順位順に1本ずつ低優先度で先読み
     （Save-Data / 2G 回線ではアイドル先読みを行わない）
   投稿処理は既存の接続を使用する。 */
(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const videos = {
    receive: () => $("#driftBottleReceiveVideo"),
    flush: () => $("#bottleFlushVideo"),
    wish: () => $("#wishLanternVideo"),
  };

  function ensureVideo(video) {
    if (!video) return;
    if (!video.getAttribute("src") && video.dataset.src) {
      video.preload = "auto";
      video.src = video.dataset.src;
      video.load();
    }
  }

  function ensurePaper() {
    const img = $(".drift-bottle-letter-paper-image");
    if (img && !img.getAttribute("src") && img.dataset.src) {
      img.src = img.dataset.src;
    }
  }

  /* --- 背景: 現在必要な1枚だけ読み込む --- */
  function currentBackground() {
    // is-night クラス付与前（observatory.js実行前）でも判定できるよう時刻/パラメータでも判定する
    const t = new URLSearchParams(location.search).get("time");
    const hour = new Date().getHours();
    const night = document.getElementById("observatory")?.classList.contains("is-night")
      || t === "night" || (t !== "day" && (hour < 6 || hour >= 18));
    const mobile = window.matchMedia("(max-width: 768px), (hover: none) and (pointer: coarse)").matches;
    return $(`.observatory-scene__image--${night ? "night" : "day"}-${mobile ? "mobile" : "pc"}`);
  }
  function ensureBackground() {
    const img = currentBackground();
    if (img && img.dataset.src && img.getAttribute("src") !== img.dataset.src) {
      img.src = img.dataset.src;
    }
  }
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(ensureBackground, 200);
  });
  const observatoryEl = document.getElementById("observatory");
  if (observatoryEl) {
    new MutationObserver(ensureBackground).observe(observatoryEl, {
      attributes: true, attributeFilter: ["class"],
    });
  }

  /* --- 操作直前の先読み（ホバー/フォーカス/タッチ開始） --- */
  function bindPrefetch(selector, fn) {
    document.querySelectorAll(selector).forEach((el) => {
      ["pointerenter", "focus", "touchstart"].forEach((ev) =>
        el.addEventListener(ev, fn, { passive: true }));
    });
  }
  bindPrefetch("#bottleMailButton, #bottleMailSignButton, #bottleMailDeskButton",
    () => ensureVideo(videos.flush()));
  bindPrefetch("#wishStarButton", () => ensureVideo(videos.wish()));
  bindPrefetch("#driftBottleButton", () => { ensureVideo(videos.receive()); ensurePaper(); });
  bindPrefetch("#bottleHokkoriButton, #wishHokkoriButton, #hokkoriButton, #hokkoriNightButton",
    ensurePaper);

  /* --- 表示完了後のアイドル先読み（優先順位順に1本ずつ） --- */
  function idlePrefetch() {
    const conn = navigator.connection;
    if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ""))) return;
    const queue = [
      () => ensureVideo(videos.receive()),
      ensurePaper,
      () => ensureVideo(videos.flush()),
      () => ensureVideo(videos.wish()),
    ];
    const step = () => {
      const job = queue.shift();
      if (!job) return;
      job();
      // 次の素材は少し間隔を空けて読み込む（表示・操作を邪魔しない）
      window.setTimeout(() => {
        if ("requestIdleCallback" in window) requestIdleCallback(step, { timeout: 4000 });
        else step();
      }, 1200);
    };
    if ("requestIdleCallback" in window) requestIdleCallback(step, { timeout: 4000 });
    else window.setTimeout(step, 1000);
  }
  if (document.readyState === "complete") window.setTimeout(idlePrefetch, 1500);
  else window.addEventListener("load", () => window.setTimeout(idlePrefetch, 1500), { once: true });

  window.StarwindLite = Object.freeze({ ensureVideo, ensurePaper, ensureBackground });
  ensureBackground();
})();
