(() => {
  const base = "./assets/images/observatory/backgrounds/英語バージョンDATA/星風英語バージョンWebp/";
  const selectors = {".observatory-scene__image--day-pc":"observatory_day_pc_eng.webp", ".observatory-scene__image--night-pc":"../星風英語バージョン＿PNG画像/observatory_night_pc_eng_v01.webp", ".observatory-scene__image--day-mobile":"observatory_day_mobile_eng.webp", ".observatory-scene__image--night-mobile":"observatory_night_mobile_eng.webp"};
  const originals = new Map(Object.keys(selectors).map(s => [s, document.querySelector(s)?.dataset.originalSrc]));
  let movie;
  let movieTimer;
  function apply() {
    const winter = [12, 1, 2].includes(new Date().getMonth() + 1);
    const english = TeaMerryForestUI.readLocale() === "en";
    for (const [selector,file] of Object.entries(selectors)) {
      const node = document.querySelector(selector); if (node) {
        const key = selector.replace(".observatory-scene__image--", "");
        node.dataset.src = winter ? "./assets/winter/20261215-terrace/terrace-" + key + "-" + (english ? "en" : "ja") + ".webp" : english ? base + file : originals.get(selector);
      }
    }
    /* 軽量化: 背景は現在必要な1枚だけ読み込む */
    if (window.StarwindLite) window.StarwindLite.ensureBackground();
    const showMovie = !winter && english && matchMedia("(min-width:769px)").matches
      && !matchMedia("(hover: none) and (pointer: coarse)").matches
      && !document.getElementById("observatory").classList.contains("is-night");
    if (showMovie && !movie) {
      movie = document.createElement("video"); movie.className = "observatory-day-english-video";
      movie.preload = "none"; movie.poster = base + "observatory_day_pc_eng.webp";
      movie.loop = true; movie.muted = true; movie.playsInline = true; movie.setAttribute("aria-hidden","true");
      document.querySelector(".observatory-stage").insertBefore(movie, document.querySelector(".fairy-area"));
      movie.addEventListener("error", () => movie.style.display = "none");
    }
    if (movie) {
      movie.hidden = !showMovie;
      window.clearTimeout(movieTimer);
      if (showMovie) {
        if (movie.getAttribute("src")) movie.play().catch(() => {});
        else movieTimer = window.setTimeout(() => {
          movie.src = base + "observatory_day_pc_eng.webm";
          movie.play().catch(() => {});
        }, 2500);
      } else movie.pause();
    }
  }
  new MutationObserver(apply).observe(document.getElementById("observatory"),{attributes:true,attributeFilter:["class"]});
  matchMedia("(min-width:769px)").addEventListener("change",apply);
  matchMedia("(hover: none) and (pointer: coarse)").addEventListener("change",apply);
  apply(); window.addEventListener("teamerry:forest-locale",apply); window.addEventListener("popstate",apply);
})();
