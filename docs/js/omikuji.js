(() => {
  "use strict";
  const SECOND_QUIPS = [
    "もう一回ひく？　でも、未来が2倍分かるわけじゃないよ。",
    "もう一回ひく？　いいことだけ信じる。それもあり。",
    "納得いくまで何度でもどうぞ。\n運命は自分で切り開くもの…　らしいから…"
  ];
  // Alpha baselines keep the existing square fairy images standing on the branch.
  const FAIRY_FEET = {aco:.957, berry:.928, bumpy:.934, curly:.932, lavi:.955, lemon:.949, lilu:.902, miiru:.967, mint:.898, tiara:.895};
  function selectFortune(results, random = Math.random) {
    if (!Array.isArray(results) || !results.length) throw new Error("No fortunes");
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error("Invalid random value");
    return results[Math.floor(value * results.length)];
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { selectFortune, SECOND_QUIPS };
  if (typeof window === "undefined") return;
  const source = document.currentScript.src;
  const embedded = window.parent !== window;
  let savedLocale = "";
  try { savedLocale = localStorage.getItem("teaMerryOmikujiLocale") || ""; } catch {}
  const requestedLocale = new URLSearchParams(location.search).get("lang") || savedLocale;
  if (!embedded && matchMedia("(min-width: 760px)").matches) {
    const forest = new URL("../index.html", source);
    forest.searchParams.set("omikuji", "1");
    if (["ja", "en"].includes(requestedLocale)) forest.searchParams.set("lang", requestedLocale);
    location.replace(forest);
    return;
  }
  const $ = id => document.getElementById(id);
  const mobile = matchMedia("(max-width: 759px)");
  let config, data, ui, sound, pending, activeFairy, drawTimer = 0, peekTimer = 0, peekStart = 0;
  let drawing = false, remaining = 0, due = 0, suspended = document.hidden;
  let secondQuip = "", quipChanged = false, quipAnimation = null, ctaObserver = null;
  let locale = "ja", english = null, currentResult = null, secondQuipIndex = 0, localeLoading = false;
  let mapState = "", loadFailed = false;
  const englishFairyNames = {aco:"Aco",berry:"Berry",bumpy:"Bumpy",curly:"Curly",lavi:"Lavi",lemon:"Lemon",lilu:"Lilu",miiru:"Miiru",mint:"Mint",tiara:"Tiara"};
  function displayResult(result) {
    return locale === "en" ? english.results.find(value => value.resultId === result.resultId) : result;
  }
  function renderResult() {
    if (!currentResult) return;
    const result = displayResult(currentResult);
    $("resultTitle").textContent = result.title;
    $("mainText").textContent = result.main;
    $("loveLabel").textContent = ui.love;
    $("moneyLabel").textContent = ui.money;
    $("itemLabel").textContent = ui.item;
    $("loveText").textContent = currentResult.love.replace(/★/g, ui.leaf);
    $("moneyText").textContent = currentResult.work.replace(/★/g, ui.leaf);
    $("itemText").textContent = result.item;
    secondQuip = (locale === "en" ? english.secondQuips : SECOND_QUIPS)[secondQuipIndex];
    $("characterLine").textContent = quipChanged ? secondQuip : result.quip;
    const rank = config.ranks[config.resultRanks[currentResult.resultId]];
    $("rankLabel").textContent = locale === "en" ? rank.en : rank.ja;
    $("rankLeaves").replaceChildren(...Array.from({length:rank.leaves}, () => {
      const leaf = document.createElement("span"); leaf.className = "rank-leaf"; return leaf;
    }));
    $("resultRank").dataset.excellent = String(rank.leaves === 6);
    $("resultRank").setAttribute("aria-label", (locale === "en" ? rank.en : rank.ja) + ", " + rank.leaves + (locale === "en" ? " leaves" : "枚の葉っぱ"));
    $("resultFairy").alt = locale === "en" ? englishFairyNames[activeFairy.id] + " brought your fortune." : activeFairy.name + "がおみくじを届けてくれました";
  }
  function applyLocale() {
    ui = config.ui[locale]; document.documentElement.lang = locale;
    document.title = ui.pageTitle;
    $("languageSelect").value = locale;
    $("languageLabel").textContent = ui.language;
    document.querySelector("h1").textContent = ui.title;
    $("drawView").setAttribute("aria-label", ui.drawScene);
    $("drawLabel").textContent = ui.draw;
    $("drawButton").setAttribute("aria-label", ui.draw);
    $("retryLoad").textContent = ui.retry;
    document.querySelector(".result-comment").setAttribute("aria-label", ui.comment);
    $("resultCharacter").alt = ui.character;
    $("resultActions").setAttribute("aria-label", ui.after);
    $("omikujiMapTitle").textContent = ui.mapTitle;
    $("mapDestinations").setAttribute("aria-label", ui.corners);
    document.querySelector(".map-overview").alt = ui.mapAlt;
    for (const [element, text] of [["againButton",ui.again],["mapButton",ui.map],["closeMap",ui.close]]) {
      $(element).setAttribute("aria-label",text); $(element).title = text;
      const image = $(element).querySelector("img"); if (image) image.alt = text;
    }
    document.querySelectorAll(".entry-return, .forest-art").forEach(link => {
      link.href = locale === "en" ? "./index.html?lang=en" : "./index.html";
      link.setAttribute("aria-label",ui.back); link.title = ui.back; link.querySelector("img").alt = ui.back;
    });
    const artwork = [["#drawSign", "draw-fortune"], ["#againButton img", "draw-again"], ["#mapButton img", "view-map"], [".entry-return img", "back-to-forest"], [".forest-art img", "back-to-forest"]];
    for (const [selector, name] of artwork) {
      const image = document.querySelector(selector);
      if (!image.dataset.japaneseSrc) image.dataset.japaneseSrc = image.getAttribute("src");
      image.src = locale === "en" ? "./assets/images/ui/en/" + name + ".webp" : image.dataset.japaneseSrc;
    }
    $("mapDestinations").querySelectorAll("a").forEach(link => {
      const type = link.dataset.portal.replace("forest-portal--", "");
      const destination = new URL(link.href);
      if (destination.origin === location.origin && type !== "contact") { destination.searchParams.set("lang",locale); link.href = destination; }
      link.querySelector("span").textContent = window.TeaMerryForestUI.label(type, link.dataset.japanese, locale);
      const image = link.querySelector("img");
      if (image) image.src = window.TeaMerryForestUI.image(type, image.dataset.japaneseSrc, locale);
    });
    $("mapStatus").textContent = mapState === "loading" ? ui.preparing : mapState === "error" ? ui.mapError : "";
    $("drawStatus").textContent = loadFailed ? ui.error : "";
    renderResult(); alignBranch();
    if (embedded) window.parent.postMessage({type:"teamerry:omikuji-locale",locale},location.origin);
  }
  async function readEnglish() {
    if (english) return;
    const response = await fetch(new URL("../data/omikuji/en.json?v=2026.11.20-01", source));
    if (!response.ok) throw new Error("English results unavailable");
    const value = await response.json();
    const ids = new Set(value.results?.map(result => result.resultId));
    if (ids.size !== data.results.length || value.results.length !== data.results.length
      || data.results.some(result => !ids.has(result.resultId)) || value.results.some(result => ["title","main","item","quip","rank"].some(key => typeof result[key] !== "string"))
      || value.secondQuips?.length !== SECOND_QUIPS.length || value.secondQuips.some(text => typeof text !== "string")) throw new Error("Invalid English results");
    english = value;
  }
  async function changeLocale(next) {
    if (localeLoading || drawing || !config.availableLocales.includes(next)) return;
    localeLoading = true; $("languageSelect").disabled = true; $("drawButton").disabled = true;
    $("localeStatus").textContent = "";
    const scroll = window.scrollY;
    try {
      if (next === "en") await readEnglish();
      locale = next; loadFailed = false; applyLocale();
      $("retryLoad").hidden = true;
      // A failed initial English load has not created an entry fairy yet.
      if (!activeFairy) entry();
      const url = new URL(location.href); url.searchParams.set("lang",locale); history.replaceState(null,"",url);
      try { localStorage.setItem("teaMerryOmikujiLocale",locale); } catch {}
      window.scrollTo(0,scroll);
    } catch (error) {
      $("localeStatus").textContent = ui.languageError;
      $("languageSelect").value = locale; console.warn(error.message);
    } finally { localeLoading = false; $("languageSelect").disabled = false; $("drawButton").disabled = drawing || !data; }
  }
  function alignBranch() {
    if (!$("resultView").hidden) $("resultView").style.setProperty("--branch-y", document.body.offsetHeight * .2 + "px");
  }
  function checkSecondQuip() {
    if (suspended || quipChanged || $("resultView").hidden || window.scrollY < 32 || $("omikujiMap").open) return;
    if (Number(getComputedStyle(document.querySelector(".result-comment")).opacity) < .99) return;
    const rect = $("resultActions").getBoundingClientRect();
    if (rect.top >= innerHeight * .82 || rect.bottom <= 0) return;
    quipChanged = true;
    $("resultView").dataset.quipPhase = "second";
    $("characterLine").textContent = secondQuip;
    quipAnimation?.cancel();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      quipAnimation = document.querySelector(".comment-bubble").animate([
        {opacity:0,transform:"translateY(4px) rotate(-1deg) scale(.88)"},
        {opacity:1,transform:"translateY(-8px) rotate(2deg) scale(1.025)",offset:.75},
        {opacity:1,transform:"translateY(-6px) rotate(2deg) scale(1)"}
      ], {duration:650,easing:"cubic-bezier(.22,.61,.36,1)"});
    }
    alignBranch();
  }
  function silence() {
    if (!sound) return;
    sound.pause();
    try { sound.currentTime = 0; } catch {}
  }
  function hideFairy() {
    clearTimeout(peekTimer); clearTimeout(peekStart);
    $("peekFairy").classList.remove("is-peeking");
  }
  function peek() {
    hideFairy();
    let previous = "";
    try { previous = localStorage.getItem("teaMerryOmikujiLastFairy") || ""; } catch {}
    const candidates = config.fairies.filter(fairy => fairy.id !== previous);
    const fairy = selectFortune(candidates.length ? candidates : config.fairies);
    activeFairy = fairy;
    $("peekFairy").src = fairy.image;
    $("peekFairy").dataset.characterId = fairy.id;
    $("peekFairy").hidden = false;
    try { localStorage.setItem("teaMerryOmikujiLastFairy", fairy.id); } catch {}
    if (!mobile.matches || suspended) return;
    peekStart = setTimeout(() => {
      $("peekFairy").classList.add("is-peeking");
      peekTimer = setTimeout(hideFairy, config.peekDurationMs);
    }, 80);
  }
  function entry() {
    if (!config || !data) return;
    drawing = false; pending = null; remaining = 0;
    currentResult = null;
    clearTimeout(drawTimer); drawTimer = 0; silence();
    quipAnimation?.cancel(); quipAnimation = null; secondQuip = ""; quipChanged = false;
    $("resultView").dataset.quipPhase = "first";
    $("drawView").hidden = false; $("resultView").hidden = true;
    document.body.classList.remove("is-result");
    $("drawButton").disabled = false;
    $("drawButton").classList.remove("is-shaking");
    $("drawLabel").textContent = ui.draw; $("drawStatus").textContent = "";
    peek();
  }
  function reveal() {
    drawTimer = 0;
    if (suspended || !pending) return;
    const result = pending;
    currentResult = result;
    secondQuipIndex = selectFortune(SECOND_QUIPS.map((_,index) => index));
    quipChanged = false; $("resultView").dataset.quipPhase = "first";
    $("resultCharacter").src = config.legacyCharacters[result.char];
    $("resultFairy").src = activeFairy.image;
    $("resultFairy").dataset.characterId = activeFairy.id;
    $("resultFairy").alt = activeFairy.name + "がおみくじを届けてくれました";
    renderResult();
    $("resultView").style.setProperty("--fairy-foot", FAIRY_FEET[activeFairy.id] || .9);
    $("resultView").dataset.resultId = result.resultId;
    $("drawView").hidden = true; $("resultView").hidden = false;
    document.body.classList.add("is-result");
    $("resultView").classList.remove("is-revealing");
    void $("resultView").offsetWidth;
    $("resultView").classList.add("is-revealing");
    drawing = false; pending = null; silence();
    $("languageSelect").disabled = false;
    alignBranch();
    window.scrollTo(0, 0); $("resultTitle").focus({preventScroll:true});
  }
  function scheduleReveal(delay) {
    clearTimeout(drawTimer);
    remaining = delay; due = performance.now() + delay;
    drawTimer = setTimeout(reveal, delay);
  }
  function draw() {
    if (drawing || localeLoading || !data || suspended) return;
    drawing = true; pending = selectFortune(data.results);
    hideFairy();
    $("drawButton").disabled = true;
    $("languageSelect").disabled = true;
    $("drawStatus").textContent = "";
    $("drawButton").classList.add("is-shaking");
    silence();
    sound.play().catch(() => {});
    scheduleReveal(config.drawDelayMs);
  }
  function pause() {
    suspended = true; hideFairy(); silence();
    document.body.classList.add("is-suspended");
    quipAnimation?.cancel(); ctaObserver?.disconnect();
    if (drawTimer) { remaining = Math.max(0, due - performance.now()); clearTimeout(drawTimer); drawTimer = 0; }
    $("drawButton").classList.remove("is-shaking");
  }
  function resume() {
    suspended = document.hidden;
    document.body.classList.toggle("is-suspended", suspended);
    if (!suspended && drawing && pending && !drawTimer) scheduleReveal(remaining);
    if (!suspended) { ctaObserver?.observe($("resultActions")); checkSecondQuip(); }
  }
  async function load() {
    $("drawButton").disabled = true; $("retryLoad").hidden = true; $("languageSelect").disabled = true;
    english = null;
    try {
      const response = await fetch(new URL("../data/omikuji/config.json?v=2026.11.20-01", source));
      if (!response.ok) throw new Error("Config unavailable");
      config = await response.json();
      locale = config.availableLocales.includes(requestedLocale) ? requestedLocale : config.defaultLocale;
      ui = config.ui[locale]; document.documentElement.lang = locale;
      const resultResponse = await fetch(new URL("../data/omikuji/ja.json?v=2026.10.12-phase1-01", source));
      if (!resultResponse.ok) throw new Error("Results unavailable");
      data = await resultResponse.json();
      if (!data.results?.length || data.results.some(result => !config.legacyCharacters[result.char]
        || ["title","main","love","work","item","quip"].some(key => typeof result[key] !== "string"))) throw new Error("Invalid result data");
      sound = new Audio(config.assets.shakeSound); sound.preload = "auto";
      $("drawSign").src = config.assets.drawSign;
      $("drawLabel").textContent = ui.draw; $("drawButton").setAttribute("aria-label", ui.draw);
      $("againButton").setAttribute("aria-label", ui.again);
      if (locale === "en") await readEnglish();
      loadFailed = false; applyLocale();
      try { localStorage.setItem("teaMerryOmikujiLocale",locale); } catch {}
      entry();
      $("languageSelect").disabled = false;
    } catch (error) {
      loadFailed = true;
      if (config && ui) applyLocale();
      $("drawStatus").textContent = ui?.error || (requestedLocale === "en" ? "Your fortune could not be prepared. Please try again." : "おみくじの準備ができませんでした。");
      if (requestedLocale === "en") $("retryLoad").textContent = "Try again";
      $("retryLoad").hidden = false;
      if (config && data && sound) $("languageSelect").disabled = false;
      console.warn(error.message);
    }
  }
  $("drawButton").addEventListener("click", draw);
  $("languageSelect").addEventListener("change", event => changeLocale(event.target.value));
  $("againButton").addEventListener("click", () => { entry(); $("drawButton").focus({preventScroll:true}); window.scrollTo(0, 0); });
  $("retryLoad").addEventListener("click", load);
  if ("IntersectionObserver" in window) {
    ctaObserver = new IntersectionObserver(checkSecondQuip, {threshold:[0,.25,.5]});
    ctaObserver.observe($("resultActions"));
  }
  window.addEventListener("scroll", checkSecondQuip, {passive:true});
  if ("ResizeObserver" in window) new ResizeObserver(alignBranch).observe(document.body);
  window.addEventListener("resize", alignBranch);
  document.querySelector(".result-comment").addEventListener("animationend", checkSecondQuip);
  const mapDialog = $("omikujiMap");
  $("mapButton").addEventListener("click", async () => {
    silence();
    mapDialog.showModal();
    if ($("mapDestinations").children.length) return;
    mapState = "loading"; $("mapStatus").textContent = ui.preparing;
    try {
      // Read the authoritative portal list without running Forest scripts or audio.
      const response = await fetch(new URL("../forest.html", source));
      if (!response.ok) throw new Error("Map unavailable");
      const forest = new DOMParser().parseFromString(await response.text(), "text/html");
      const links = [...forest.querySelectorAll(".forest-portal, #fixedObservatoryPortal")];
      if (!links.length) throw new Error("Map destinations unavailable");
      const fragment = document.createDocumentFragment();
      for (const portal of links) {
        const link = document.createElement("a");
        link.className = "map-destination";
        const url = new URL(portal.getAttribute("href"), response.url);
        if (!["https:", "http:"].includes(url.protocol)) continue;
        if (url.origin === location.origin && !url.pathname.endsWith("/tea_room.html")) url.searchParams.set("lang",locale);
        link.href = url.href;
        const original = portal.querySelector("img");
        if (original) {
          const image = document.createElement("img");
          image.dataset.japaneseSrc = new URL(original.getAttribute("src"), response.url).href;
          const type = window.TeaMerryForestUI.key(portal);
          image.src = new URL(window.TeaMerryForestUI.image(type, image.dataset.japaneseSrc, locale), response.url).href;
          image.alt = "";
          link.append(image);
        }
        const label = document.createElement("span");
        link.dataset.portal = [...portal.classList].find(value => value.startsWith("forest-portal--")) || "";
        link.dataset.japanese = (portal.getAttribute("aria-label") || "森の入口").replace(/へ$/, "");
        label.textContent = window.TeaMerryForestUI.label(window.TeaMerryForestUI.key(portal), link.dataset.japanese, locale);
        link.append(label);
        fragment.append(link);
      }
      $("mapDestinations").replaceChildren(fragment);
      $("mapStatus").textContent = "";
      mapState = "";
    } catch {
      mapState = "error"; $("mapStatus").textContent = ui.mapError;
    }
  });
  $("closeMap").addEventListener("click", () => mapDialog.close());
  mapDialog.addEventListener("close", () => $("mapButton").focus({preventScroll:true}));
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); else resume(); });
  window.addEventListener("pagehide", pause); window.addEventListener("pageshow", resume);
  mobile.addEventListener("change", () => { if (!mobile.matches) hideFairy(); });
  document.querySelectorAll('a[href="./index.html"]').forEach(link => link.addEventListener("click", pause));
  window.TeaMerryOmikuji = Object.freeze({stop:pause});
  if (embedded) {
    const returnToForest = () => {
      pause();
      window.parent.postMessage({type:"teamerry:omikuji-close"}, location.origin);
    };
    document.querySelectorAll('a[href="./index.html"]').forEach(link => link.addEventListener("click", event => {
      event.preventDefault();
      returnToForest();
    }));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !mapDialog.open) { event.preventDefault(); returnToForest(); }
    });
    $("mapDestinations").addEventListener("click", event => {
      const link = event.target.closest("a");
      if (link) { pause(); link.target = "_top"; }
    });
  }
  load();
})();
