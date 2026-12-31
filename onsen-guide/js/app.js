"use strict";
/* 湯の香り温泉郷「温泉雑学・温泉巡り」独立TEST
   データは data/trivia.json / data/onsen.json を fetch で読む（埋め込みなし）。
   file:// では fetch が失敗するため、ローカルサーバ経由で開くこと（README参照）。 */

const I18N = {
  ja: {
    skip: "本文へ移動", return: "湯の香り温泉郷へ戻る", kicker: "TeaMerry Forest",
    heroTitle: "湯の香り温泉郷",
    welcome: "ようこそ、おさんぽさん。湯気の向こうで、のんびり寄り道していってね。",
    cornerTrivia: "温泉雑学", cornerTriviaDesc: "湯けむりの向こうの、小さな「へえ」。",
    cornerOnsen: "温泉巡り", cornerOnsenDesc: "絵はがきをめくるように、日本の湯めぐり。",
    triviaLead: "気になる木札を選んでみてね。",
    onsenLead: "地図のピンか、絵はがきから旅先を選んでね。絵はがきはイメージイラストです。",
    mapTitle: "温泉地の地図（模式図）",
    mapNote: "※ 地図は簡略化した模式図です。ピンの位置は地方の目安です。",
    footer: "湯の香り温泉郷 — 温泉雑学と茶々爺のぶらり温泉巡り。",
    loading: "湯を沸かしています…（データを読み込み中）",
    loadErrorTitle: "データを読み込めませんでした",
    loadErrorBody: "データを読み込めませんでした。しばらくしてからページを再読み込みしてください。",
    fact: "ひとこと豆知識", sources: "出典", checked: "確認日",
    prev: "← 前の雑学", next: "次の雑学 →", close: "一覧に戻る",
    official: "公式観光サイト", stamp: "湯の香り\n温泉手形",
    sections: { intro: "紹介", history: "歴史", features: "泉質・特徴", scenery: "風景", seasons: "季節", specialty: "名物", story: "小話" },
    openArticle: "の記事を開く", openPlace: "の絵はがきを開く", pinLabel: "の詳細を開く",
    empty: "まだ記事が届いていないみたい。もう少し待ってね。",
    areaMapTitle: "茶々爺のぶらり温泉巡り",
    areaMapLead: "地方を選んで、絵本の地図をぶらり。茶々爺が案内するよ。",
    areaComingSoon: "準備中",
    guideDefault: "おさんぽさん、関東の湯をぶらりと巡ろうか。気になる温泉地を押してみなされ。",
    guideNational: "おさんぽさん、どの地方から巡ろうか。いま歩けるのは北海道・東北・関東・中部・関西じゃ。他の地方は、湯を沸かして待っとる。",
    guideComingSoon: "その地方はまだ準備中じゃ。湯けむりの向こうで、支度をしとるよ。",
    guideOpen: "絵はがきを開く",
    mapBack: "← 全国MAPへ",
    nationalNote: "※ 地図は観光用の模式図です。地方の位置関係は実際の目安で、距離や地形は正確ではありません。背景はイメージイラストです。",
    postcardNote: "AI生成の絵はがき風イメージイラスト（実在地の写真ではありません）",
    regions: { hokkaido:"北海道", tohoku:"東北", kanto:"関東", chubu:"中部", kansai:"関西", chugoku:"中国", shikoku:"四国", kyushu:"九州・沖縄" },
    postcardsAll: "全国の絵はがき", postcardsOf: "の絵はがき", postcardsCount: "か所"
  },
  en: {
    skip: "Skip to content", return: "Back to Yunokaori Onsen", kicker: "TeaMerry Forest",
    heroTitle: "Yunokaori Onsen",
    welcome: "Welcome, Roamy. Come rest a while beyond the steam, and take the slow way around.",
    cornerTrivia: "Onsen Trivia", cornerTriviaDesc: "Little \"oh, really?\" moments beyond the steam.",
    cornerOnsen: "Onsen Journey", cornerOnsenDesc: "Tour Japan's hot springs, one postcard at a time.",
    triviaLead: "Pick a wooden tag that catches your eye.",
    onsenLead: "Choose a pin on the map or a postcard below. Postcards are illustrative images, not photographs.",
    mapTitle: "Map of onsen towns (schematic)",
    mapNote: "* Simplified schematic map. Pins show the rough region only.",
    footer: "Yunokaori Onsen — Onsen Trivia & A Leisurely Onsen Stroll with Chachajii.",
    loading: "Warming the bath… (loading data)",
    loadErrorTitle: "Could not load the data",
    loadErrorBody: "Please try reloading the page in a moment.",
    fact: "A little extra", sources: "Sources", checked: "checked",
    prev: "← Previous", next: "Next →", close: "Back to list",
    official: "Official tourism site", stamp: "Yunokaori\nOnsen Pass",
    sections: { intro: "Introduction", history: "History", features: "Waters & features", scenery: "Scenery", seasons: "Seasons", specialty: "Local specialties", story: "A little story" },
    openArticle: ": open article", openPlace: ": open postcard", pinLabel: ": open details",
    empty: "Nothing here yet — please check back soon.",
    areaMapTitle: "A Leisurely Onsen Stroll with Chachajii",
    areaMapLead: "Pick a region and wander the picture-book map. Chachajii will guide you.",
    areaComingSoon: "coming soon",
    guideDefault: "Roamy, shall we stroll the springs of Kanto? Tap a hot-spring town that catches your eye.",
    guideNational: "Roamy, which region shall we wander first? Hokkaido, Tohoku, Kanto, Chubu and Kansai are open for strolling; the others are still warming their baths.",
    guideComingSoon: "That region is still being prepared, beyond the steam.",
    guideOpen: "Open the postcard",
    mapBack: "← Back to Japan map",
    nationalNote: "* Schematic map for sightseeing. Regional positions are approximate; distances and terrain are not exact. The background is an illustrative image.",
    postcardNote: "AI-generated postcard-style illustration (not a photograph of the real place)",
    regions: { hokkaido:"Hokkaido", tohoku:"Tohoku", kanto:"Kanto", chubu:"Chubu", kansai:"Kansai", chugoku:"Chugoku", shikoku:"Shikoku", kyushu:"Kyushu & Okinawa" },
    postcardsAll: "Postcards from all over Japan", postcardsOf: " postcards", postcardsCount: " places"
  }
};

/* 地方 → 地図ピン座標（viewBox 640x560、模式図） */
const REGION_POS = [
  { keys: ["北海道", "hokkaido"], x: 525, y: 88 },
  { keys: ["東北", "tohoku"], x: 478, y: 232 },
  { keys: ["関東", "kanto"], x: 438, y: 300 },
  { keys: ["中部", "甲信越", "北陸", "東海", "chubu", "koshinetsu", "hokuriku", "tokai"], x: 362, y: 298 },
  { keys: ["関西", "近畿", "kansai", "kinki"], x: 262, y: 305 },
  { keys: ["中国", "chugoku"], x: 150, y: 312 },
  { keys: ["四国", "shikoku"], x: 212, y: 378 },
  { keys: ["九州", "kyushu"], x: 118, y: 418 },
  { keys: ["沖縄", "okinawa"], x: 64, y: 516 }
];

/* 全国模式図の個別配置（viewBox 640x560）。関東・中部の密集地は
   ピン位置とラベル位置を分け、引き出し線で結んで重なりを避ける。 */
const PLACE_MAP_POS = {
  noboribetsu: { x: 525, y: 88,  labelX: 510, labelY: 93,  anchor: "end" },
  ginzan:      { x: 478, y: 232, labelX: 495, labelY: 237, anchor: "start" },
  nasu:        { x: 475, y: 282, labelX: 492, labelY: 270, anchor: "start" },
  kusatsu:     { x: 425, y: 290, labelX: 410, labelY: 270, anchor: "end" },
  ikaho:       { x: 445, y: 310, labelX: 462, labelY: 304, anchor: "start" },
  hakone:      { x: 455, y: 340, labelX: 472, labelY: 352, anchor: "start" },
  gero:        { x: 370, y: 318, labelX: 352, labelY: 328, anchor: "end" },
  arima:       { x: 285, y: 325, labelX: 285, labelY: 362, anchor: "middle" },
  dogo:        { x: 205, y: 386, labelX: 222, labelY: 392, anchor: "start" },
  beppu:       { x: 118, y: 420, labelX: 135, labelY: 426, anchor: "start" }
};

let lang = "ja";
let trivia = [], places = [], areas = [];
let mapView = "national"; /* "national" | 地方ID */
let selectedAreaId = "kanto", selectedMapPlaceId = null, comingSoonRegion = null;
let openTriviaId = null, openPlaceId = null;

const $ = (s) => document.querySelector(s);
const t = () => I18N[lang];
/* ja/en オブジェクトでも文字列でも読めるようにする */
function loc(v) {
  if (v == null) return "";
  if (typeof v === "string") return v;
  return v[lang] || v.ja || v.en || "";
}
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
/* 空行区切りを段落に */
function paras(s) {
  return String(s || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>").join("");
}
function sourcesHtml(sources) {
  if (!Array.isArray(sources) || !sources.length) return "";
  const items = sources.map((s) => {
    const name = esc(s.name || s.url || "");
    const link = s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + name + "</a>" : name;
    const checked = s.checked ? "（" + esc(t().checked) + ": " + esc(s.checked) + "）" : "";
    return "<li>" + link + checked + "</li>";
  }).join("");
  return '<div class="sources"><h4>' + esc(t().sources) + "</h4><ul>" + items + "</ul></div>";
}

/* ---------- 言語 ---------- */
function detectLang() {
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "en" || q === "ja") return q;
  try {
    const saved = localStorage.getItem("teaMerryOmikujiLocale") || localStorage.getItem("yunokaori-lang");
    if (saved === "en" || saved === "ja") return saved;
  } catch (e) { /* localStorage不可環境でも動かす */ }
  return "ja";
}
function applyLang(next) {
  lang = next;
  document.documentElement.lang = lang;
  document.title = lang === "en"
    ? "Yunokaori Onsen — Onsen Trivia & Journey"
    : "湯の香り温泉郷 Yunokaori Onsen — 温泉雑学・温泉巡り";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const v = t()[el.dataset.i18n];
    if (typeof v === "string") el.textContent = v;
  });
  $("#lang-ja").setAttribute("aria-pressed", String(lang === "ja"));
  $("#lang-en").setAttribute("aria-pressed", String(lang === "en"));
  $("#return-link").setAttribute("aria-label", t().return);
  const returnUrl = new URL($("#return-link").dataset.returnUrl, location.href);
  returnUrl.searchParams.set("lang", lang);
  returnUrl.searchParams.set("opening", "done");
  $("#return-link").href = returnUrl.href;
  const pageUrl = new URL(location.href);
  pageUrl.searchParams.set("lang", lang);
  history.replaceState(null, "", pageUrl);
  try { localStorage.setItem("teaMerryOmikujiLocale", lang); localStorage.setItem("yunokaori-lang", lang); } catch (e) { /* noop */ }
  renderAll();
}

/* ---------- 温泉雑学 ---------- */
function renderTrivia() {
  const list = $("#trivia-list");
  if (!trivia.length) { list.innerHTML = "<li>" + esc(t().empty) + "</li>"; }
  else {
    list.innerHTML = trivia.map((a) =>
      '<li><button type="button" class="trivia-card" data-trivia="' + esc(a.id) + '" aria-label="' +
      esc(loc(a.title) + t().openArticle) + '">' +
      '<span class="trivia-icon" aria-hidden="true">' + esc(a.icon || "♨") + "</span>" +
      "<h3>" + esc(loc(a.title)) + "</h3><p>" + esc(loc(a.lead)) + "</p></button></li>"
    ).join("");
    list.querySelectorAll("[data-trivia]").forEach((b) =>
      b.addEventListener("click", () => openTrivia(b.dataset.trivia, true)));
  }
  renderTriviaArticle(false);
}
function renderTriviaArticle(focus) {
  const box = $("#trivia-article");
  const idx = trivia.findIndex((a) => a.id === openTriviaId);
  if (idx < 0) { box.hidden = true; box.innerHTML = ""; return; }
  const a = trivia[idx];
  box.hidden = false;
  box.innerHTML =
    '<span class="trivia-icon" aria-hidden="true">' + esc(a.icon || "♨") + "</span>" +
    '<h3 id="trivia-article-title">' + esc(loc(a.title)) + "</h3>" +
    (loc(a.lead) ? '<p class="lead">' + esc(loc(a.lead)) + "</p>" : "") +
    '<div class="body">' + paras(loc(a.body)) + "</div>" +
    (loc(a.fact) ? '<div class="fact-box"><strong>' + esc(t().fact) + ":</strong> " + esc(loc(a.fact)) + "</div>" : "") +
    sourcesHtml(a.sources) +
    '<div class="article-nav">' +
    '<button type="button" class="btn secondary" data-nav="prev"' + (idx === 0 ? " disabled" : "") + ">" + esc(t().prev) + "</button>" +
    '<button type="button" class="btn secondary" data-nav="close">' + esc(t().close) + "</button>" +
    '<button type="button" class="btn" data-nav="next"' + (idx === trivia.length - 1 ? " disabled" : "") + ">" + esc(t().next) + "</button>" +
    "</div>";
  box.querySelector('[data-nav="prev"]').addEventListener("click", () => openTrivia(trivia[idx - 1].id, true));
  box.querySelector('[data-nav="next"]').addEventListener("click", () => openTrivia(trivia[idx + 1].id, true));
  box.querySelector('[data-nav="close"]').addEventListener("click", () => {
    openTriviaId = null; renderTriviaArticle(false);
    const card = document.querySelector('[data-trivia="' + CSS.escape(a.id) + '"]');
    if (card) card.focus();
  });
  if (focus) { box.focus({ preventScroll: true }); box.scrollIntoView({ behavior: "smooth", block: "start" }); }
}
function openTrivia(id, focus) { openTriviaId = id; renderTriviaArticle(focus); }

/* ---------- 温泉巡り ---------- */
function regionPos(place, seen) {
  if (PLACE_MAP_POS[place.id]) return PLACE_MAP_POS[place.id];
  const hay = (loc(place.region) + " " + ((place.region && place.region.en) || "") + " " + ((place.region && place.region.ja) || "")).toLowerCase();
  const hit = REGION_POS.find((r) => r.keys.some((k) => hay.includes(k.toLowerCase())));
  const base = hit || { x: 320, y: 300 };
  const n = seen[base.x + "," + base.y] || 0;
  seen[base.x + "," + base.y] = n + 1;
  /* 未登録地は同地方のピンを少しずらして重なりを避ける */
  const dx = (n % 3 - 1) * 34, dy = Math.floor(n / 3) * 30 - (n ? 6 : 0);
  const x = base.x + dx, y = base.y + dy;
  return { x, y, labelX: x + 16, labelY: y + 5, anchor: "start" };
}
/* 全国模式図では「温泉 / Onsen」を省いた短いラベルを使う（正式名は aria-label・詳細に保持） */
function shortMapName(place) {
  return loc(place.name).replace(/温泉$/, "").replace(/\s+Onsen$/i, "");
}
function renderMap() {
  const g = $("#map-pins");
  const seen = {};
  g.innerHTML = places.map((p) => {
    const pos = regionPos(p, seen);
    return '<g class="map-pin" tabindex="0" role="button" data-place="' + esc(p.id) + '" aria-label="' +
      esc(loc(p.name) + t().pinLabel) + '">' +
      '<line class="map-leader" x1="' + pos.x + '" y1="' + pos.y +
      '" x2="' + pos.labelX + '" y2="' + (pos.labelY - 5) + '"></line>' +
      '<circle cx="' + pos.x + '" cy="' + pos.y + '" r="11"></circle>' +
      '<text x="' + pos.labelX + '" y="' + pos.labelY + '" text-anchor="' + pos.anchor + '">' +
      esc(shortMapName(p)) + "</text></g>";
  }).join("");
  g.querySelectorAll(".map-pin").forEach((pin) => {
    const go = () => openPlace(pin.dataset.place, true);
    pin.addEventListener("click", go);
    pin.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
    });
  });
}
function visiblePlaces() {
  const region = mapView !== "national" ? mapView : comingSoonRegion;
  return region ? places.filter((p) => p.area === region) : places;
}
function renderPlaces() {
  const list = $("#onsen-list");
  const shown = visiblePlaces();
  const region = mapView !== "national" ? mapView : comingSoonRegion;
  const title = $("#onsen-list-title");
  if (title) title.textContent = (region
    ? (lang === "en" ? t().regions[region] + t().postcardsOf : t().regions[region] + t().postcardsOf)
    : t().postcardsAll) + "（" + shown.length + t().postcardsCount + "）";
  if (!shown.length) { list.innerHTML = "<li>" + esc(t().empty) + "</li>"; }
  else {
    list.innerHTML = shown.map((p) =>
      '<li><button type="button" class="postcard" data-place="' + esc(p.id) + '" aria-label="' +
      esc(loc(p.name) + t().openPlace) + '">' +
      (hasMovie(p.id) ? '<span class="movie-thumb"><img loading="lazy" alt="" src="movies/'+esc(p.id)+'/assets/'+esc(p.id)+'_film_thumb.jpg"><span>▶ 0:'+MOVIE_PLACES[p.id]+'</span></span>' : '') +
      '<span class="region">' + esc(loc(p.region)) + "</span>" +
      "<h3>" + esc(loc(p.name)) + "</h3>" +
      '<p class="location">' + esc(loc(p.location)) + "</p>" +
      '<p class="intro">' + esc(loc(p.intro)) + "</p>" +
      '<span class="stamp" aria-hidden="true">' + esc(t().stamp).replace(/\n/g, "<br>") + "</span>" +
      "</button></li>"
    ).join("");
    list.querySelectorAll("[data-place]").forEach((b) =>
      b.addEventListener("click", () => openPlace(b.dataset.place, true)));
  }
  renderPlaceDetail(false);
}
function renderPlaceDetail(focus) {
  const box = $("#onsen-detail");
  const p = places.find((x) => x.id === openPlaceId);
  if (!p) { box.hidden = true; box.innerHTML = ""; return; }
  const order = ["intro", "history", "features", "scenery", "seasons", "specialty", "story"];
  const sections = order.filter((k) => loc(p[k])).map((k) =>
    '<div class="detail-section"><h4>' + esc(t().sections[k]) + "</h4>" + paras(loc(p[k])) + "</div>"
  ).join("");
  const official = p.official && p.official.url
    ? '<div class="official-box"><strong>' + esc(t().official) + ':</strong> ' +
      '<a class="official-link" href="' + esc(p.official.url) + '" target="_blank" rel="noopener noreferrer">' +
      esc(p.official.name || p.official.url) + "</a>" +
      (p.official.checked ? "（" + esc(t().checked) + ": " + esc(p.official.checked) + "）" : "") + "</div>"
    : "";
  box.hidden = false;
  const postcard = p.postcard
    ? '<figure class="detail-postcard"><img src="' + esc(p.postcard) + '" alt="" loading="lazy">' +
      "<figcaption>" + esc(t().postcardNote) + "</figcaption></figure>"
    : "";
  const guideQuote = loc(p.guide)
    ? '<div class="guide-quote"><span class="guide-quote-name">' + esc(lang === "en" ? "Chachajii" : "茶々爺") +
      "</span><p>" + esc(loc(p.guide)) + "</p></div>"
    : "";
  box.innerHTML =
    '<span class="stamp" aria-hidden="true">' + esc(t().stamp).replace(/\n/g, "<br>") + "</span>" +
    '<h3 id="onsen-detail-title">' + esc(loc(p.name)) + "</h3>" + postcard +
    '<p class="detail-meta">' + esc(loc(p.region)) + (loc(p.location) ? " ／ " + esc(loc(p.location)) : "") + "</p>" +
    sections + guideQuote + official + sourcesHtml(p.sources) +
    '<div class="article-nav"><button type="button" class="btn secondary" data-nav="close">' + esc(t().close) + "</button></div>";
  box.querySelector('[data-nav="close"]').addEventListener("click", () => {
    openPlaceId = null; renderPlaceDetail(false);
    const card = (selectedMapPlaceId === p.id && document.querySelector('[data-map-place="' + CSS.escape(p.id) + '"]')) || document.querySelector('#onsen-list [data-place="' + CSS.escape(p.id) + '"]');
    if (card) card.focus();
  });
  if (focus) { box.focus({ preventScroll: true }); box.scrollIntoView({ behavior: "smooth", block: "start" }); }
}
const MOVIE_PLACES = { kusatsu: 25, ginzan: 25, noboribetsu: 30 };
function hasMovie(id) { return Object.prototype.hasOwnProperty.call(MOVIE_PLACES,id); }
function movieUrl(id) { return "movies/"+id+"/index.html?view=detail&place="+id+"&lang="+lang; }
function openPlace(id, focus) {
  if (hasMovie(id)) { location.href=movieUrl(id); return; }
  openPlaceId = id; renderPlaceDetail(focus);
}

/* ---------- 茶々爺のぶらり温泉巡り（地方別・絵本風MAP） ---------- */
const REGION_ORDER = ["hokkaido","tohoku","kanto","chubu","kansai","chugoku","shikoku","kyushu"];
/* 全国MAP上の地方ボタン位置（%）。背景画像 map_japan_bg.webp の列島配置に合わせる。
   中国・四国は英語ラベル（"Chugoku/Shikoku coming soon"）でも関西・九州と
   重ならないよう、中国を西北へ、四国を西（四国の陸地の上）へ寄せて上下にずらす。 */
const REGION_MAP_POS = {
  hokkaido:{x:74,y:20}, tohoku:{x:67,y:38}, kanto:{x:66,y:54}, chubu:{x:49,y:53},
  kansai:{x:46,y:69}, chugoku:{x:25,y:51}, shikoku:{x:31,y:84}, kyushu:{x:17,y:70}
};
const NATIONAL_BG = "assets/map_japan_bg_v2.webp";
function selectRegion(id) {
  comingSoonRegion = null; selectedMapPlaceId = null; openPlaceId = null;
  if (areas.some((a) => a.id === id)) { selectedAreaId = id; mapView = id; }
  else { comingSoonRegion = id; mapView = "national"; }
  renderAreaMap();
}
function renderAreaMap() {
  const tabs = $("#region-tabs");
  if (!tabs) return;
  const available = new Set(areas.map((a) => a.id));
  tabs.innerHTML = REGION_ORDER.map((id) => {
    const ok = available.has(id);
    const active = mapView === id || comingSoonRegion === id;
    return '<button type="button" class="region-tab' + (active ? " active" : "") +
      '" data-region="' + id + '" aria-pressed="' + String(active) + '">' + esc(t().regions[id]) +
      (ok ? "" : ' <span class="soon">' + esc(t().areaComingSoon) + "</span>") + "</button>";
  }).join("");
  tabs.querySelectorAll("[data-region]").forEach((b) =>
    b.addEventListener("click", () => selectRegion(b.dataset.region)));

  const stage = $("#map-stage"), bg = $("#map-bg"), icons = $("#map-icons"), back = $("#map-back");
  stage.dataset.view = mapView;
  back.hidden = mapView === "national";
  back.textContent = t().mapBack;
  back.onclick = () => { mapView = "national"; comingSoonRegion = null; selectedMapPlaceId = null; openPlaceId = null; renderAreaMap(); };

  if (mapView === "national") {
    if (bg && !bg.src.endsWith(NATIONAL_BG)) bg.src = NATIONAL_BG; /* 選択地方の素材のみ読み込む */
    $("#area-map-note").textContent = t().nationalNote;
    icons.innerHTML = REGION_ORDER.map((id) => {
      const pos = REGION_MAP_POS[id], ok = available.has(id);
      return '<button type="button" class="map-icon region-icon' + (ok ? "" : " coming-soon") +
        '" data-region="' + id + '" style="left:' + pos.x + "%;top:" + pos.y + '%" aria-label="' +
        esc(t().regions[id] + (ok ? "" : " (" + t().areaComingSoon + ")")) + '">' +
        '<span class="map-icon-pin" aria-hidden="true"><span class="map-icon-glyph">♨</span></span>' +
        '<span class="map-icon-label">' + esc(t().regions[id]) +
        (ok ? "" : ' <span class="soon">' + esc(t().areaComingSoon) + "</span>") + "</span></button>";
    }).join("");
    icons.querySelectorAll("[data-region]").forEach((b) =>
      b.addEventListener("click", () => selectRegion(b.dataset.region)));
  } else {
    const area = areas.find((a) => a.id === mapView);
    /* 選択地方の背景だけ読み込む。mapBg がなければ全国MAP背景のままにしない */
    if (bg) {
      const wantBg = (area && area.mapBg) || NATIONAL_BG;
      if (!bg.src.endsWith(wantBg)) bg.src = wantBg;
    }
    $("#area-map-note").textContent = (area && loc(area.note)) || t().nationalNote;
    const inArea = places.filter((p) => p.area === mapView && p.map);
    icons.innerHTML = inArea.map((p) =>
      '<button type="button" class="map-icon' + (p.id === selectedMapPlaceId ? " selected" : "") +
      '" data-map-place="' + esc(p.id) + '" style="left:' + p.map.x + "%;top:" + p.map.y + '%" aria-label="' +
      esc(loc(p.name) + t().pinLabel) + '">' +
      '<span class="map-icon-pin" aria-hidden="true"><span class="map-icon-glyph">' + (hasMovie(p.id) ? "▶" : "♨") + '</span></span>' +
      '<span class="map-icon-label">' + esc(loc(p.name)) + "</span></button>"
    ).join("");
    icons.querySelectorAll("[data-map-place]").forEach((b) =>
      b.addEventListener("click", () => selectMapPlace(b.dataset.mapPlace)));
  }
  renderGuideBubble();
  renderPlaces(); /* 絵はがき一覧を地方選択に連動 */
}
function renderGuideBubble() {
  const bubble = $("#guide-bubble");
  if (!bubble) return;
  const p = places.find((x) => x.id === selectedMapPlaceId);
  if (p) {
    bubble.innerHTML =
      '<p class="guide-name">' + esc(loc(p.name)) + "</p>" +
      "<p>" + esc(loc(p.guide) || loc(p.intro)) + "</p>" +
      '<button type="button" class="btn guide-open" data-guide-open="' + esc(p.id) + '">' + esc(t().guideOpen) + "</button>";
    bubble.querySelector("[data-guide-open]").addEventListener("click", () => openPlace(p.id, true));
    return;
  }
  if (comingSoonRegion) {
    bubble.innerHTML = '<p class="guide-name">' + esc(t().regions[comingSoonRegion]) + "</p><p>" + esc(t().guideComingSoon) + "</p>";
    return;
  }
  if (mapView === "national") {
    bubble.innerHTML = "<p>" + esc(t().guideNational) + "</p>";
    return;
  }
  /* 地方MAP: areas の guide{ja,en} があれば優先し、なければ guideDefault */
  const area = areas.find((a) => a.id === mapView);
  bubble.innerHTML = "<p>" + esc(loc(area && area.guide) || t().guideDefault) + "</p>";
}
function selectMapPlace(id) { if (hasMovie(id)) { openPlace(id,true); return; } selectedMapPlaceId = id; renderAreaMap(); }

function renderAll() { renderTrivia(); renderPlaces(); renderAreaMap(); }

/* スマホでは茶々爺＋吹き出しを地図の下へ移し、地図とピンを隠さない。
   PCでは茶々爺は地図内右下。「← 全国MAPへ」はPC・Mobileとも地図の外（ツールバー）に置き、
   温泉地ピン（関東MAPでは草津温泉ピン）と重ねない。 */
function setupGuidePlacement() {
  const guide = document.querySelector(".guide-layer");
  const stage = $("#map-stage");
  const note = $("#area-map-note");
  const back = $("#map-back");
  if (!guide || !stage || !note) return;
  const place = () => {
    stage.after(guide);
    const toolbar = document.querySelector(".map-toolbar");
    if (back && toolbar && back.parentElement !== toolbar) toolbar.appendChild(back);
  };
  place();
}

/* ---------- 起動 ---------- */
async function loadJson(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(path + " : HTTP " + res.status);
  return res.json();
}
async function init() {
  /* 戻り先: data-return-url を正とする（Codex移植時に差し替え） */
  const ret = $("#return-link");
  if (ret.dataset.returnUrl) ret.href = ret.dataset.returnUrl;

  $("#lang-ja").addEventListener("click", () => applyLang("ja"));
  $("#lang-en").addEventListener("click", () => applyLang("en"));
  setupGuidePlacement();

  lang = detectLang();
  document.documentElement.lang = lang;
  $("#status").textContent = t().loading;
  try {
    const [triviaData, onsenData] = await Promise.all([
      loadJson("data/trivia.json"), loadJson("data/onsen.json")
    ]);
    trivia = Array.isArray(triviaData.articles) ? triviaData.articles : [];
    places = Array.isArray(onsenData.places) ? onsenData.places : [];
    areas = Array.isArray(onsenData.areas) ? onsenData.areas : [];
    $("#status").textContent = "";
    /* 深いリンク: ?view=kanto&place=kusatsu で地方MAP・温泉地選択状態を開ける。
       地方IDは汎用（areas にあれば地方MAP、REGION_ORDER のみなら準備中表示）。
       place は表示中の地方に属するものだけ選択する。 */
    const q = new URLSearchParams(location.search);
    if (q.get("view") && areas.some((a) => a.id === q.get("view"))) {
      mapView = q.get("view"); selectedAreaId = mapView;
      if (q.get("place") && places.some((p) => p.id === q.get("place") && p.area === mapView)) {
        selectedMapPlaceId = q.get("place"); if (q.get("detail")==="1") openPlaceId=selectedMapPlaceId;
      }
    } else if (q.get("view") && REGION_ORDER.includes(q.get("view"))) {
      comingSoonRegion = q.get("view");
    }
    applyLang(lang);
    const anchor = location.hash === "#trivia" ? "#trivia" : location.hash === "#onsen" ? "#onsen" : null;
    if (anchor) requestAnimationFrame(() => $(anchor).scrollIntoView({block:"start"}));
  } catch (err) {
    $("#status").textContent = "";
    const box = $("#load-error");
    box.hidden = false;
    box.innerHTML = "<strong>" + esc(t().loadErrorTitle) + "</strong><p>" + esc(t().loadErrorBody) +
      "</p><p><code>" + esc(err && err.message ? err.message : String(err)) + "</code></p>";
    applyLang(lang); /* 静的文言だけでも言語を合わせる */
    box.hidden = false;
  }
}
document.addEventListener("DOMContentLoaded", init);
