(() => {
  const base = "./assets/images/observatory/backgrounds/英語バージョンDATA/星風英語バージョンWebp/";
  const selectors = {".observatory-scene__image--day-pc":"observatory_day_pc_eng.webp", ".observatory-scene__image--night-pc":"../星風英語バージョン＿PNG画像/observatory_night_pc_eng_v01.webp", ".observatory-scene__image--day-mobile":"observatory_day_mobile_eng.webp", ".observatory-scene__image--night-mobile":"observatory_night_mobile_eng.webp"};
  const originals = new Map(Object.keys(selectors).map(s => [s, document.querySelector(s)?.getAttribute("src")]));
  let movie;
  function apply() {
    const english = TeaMerryForestUI.readLocale() === "en";
    for (const [selector,file] of Object.entries(selectors)) {
      const node = document.querySelector(selector); if (node) node.src = english ? base + file : originals.get(selector);
    }
    if (english && !movie) {
      movie = document.createElement("video"); movie.className = "observatory-day-english-video";
      movie.src = base + "observatory_day_pc_eng.webm"; movie.poster = base + "observatory_day_pc_eng.webp";
      movie.loop = true; movie.muted = true; movie.playsInline = true; movie.setAttribute("aria-hidden","true");
      document.querySelector(".observatory-stage").insertBefore(movie, document.querySelector(".fairy-area"));
      movie.addEventListener("error", () => movie.style.display = "none");
    }
    if (movie) {
      movie.hidden = !english;
      if (english && matchMedia("(min-width:769px)").matches && !document.getElementById("observatory").classList.contains("is-night")) movie.play().catch(()=>{});
      else movie.pause();
    }
  }
  new MutationObserver(apply).observe(document.getElementById("observatory"),{attributes:true,attributeFilter:["class"]});
  matchMedia("(min-width:769px)").addEventListener("change",apply);
  apply(); window.addEventListener("teamerry:forest-locale",apply); window.addEventListener("popstate",apply);
})();
