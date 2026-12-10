(() => {
  "use strict";
  const entries = {
    game: [null, "Forest Dew Game", "620 / 600"],
    fortune: ["fortune-cookie", "Kids’ Fortune Cookie", "300 / 371"],
    shrine: ["forest-fortune", "Forest Fortune", "600 / 599"],
    onsen: ["yukemuri-onsen", "Yukemuri Onsen", "150 / 500"],
    blog: ["unforgotten-cave", "The Unforgotten Cave", "500 / 227"],
    contact: ["marrows-tea-room", "Marrow’s Tea Room", "700 / 568"],
    observatory: [null, "Starwind Terrace", "638 / 1318"]
  };
  const key = portal => [...portal.classList].find(name => name.startsWith("forest-portal--"))?.replace("forest-portal--", "");
  const image = (type, original, locale) => locale === "en" && entries[type]?.[0] ? `./assets/images/ui/en/${entries[type][0]}.webp` : original;
  const label = (type, original, locale) => locale === "en" ? entries[type]?.[1] || original : original;
  function readLocale() {
    const requested = new URLSearchParams(location.search).get("lang");
    if (["ja", "en"].includes(requested)) return requested;
    try { return localStorage.getItem("teaMerryOmikujiLocale") === "en" ? "en" : "ja"; } catch { return "ja"; }
  }
  window.TeaMerryForestUI = Object.freeze({ key, image, label, readLocale });
  if (!document.getElementById("stage")) return;
  const portals = [...document.querySelectorAll(".forest-portal")].map(portal => ({
    portal, type:key(portal), img:portal.querySelector("img"), src:portal.querySelector("img").getAttribute("src"),
    aria:portal.getAttribute("aria-label"), alt:portal.querySelector("img").alt
  }));
  function apply(locale) {
    document.documentElement.lang = locale;
    for (const {portal,type,img,src,aria,alt} of portals) {
      if (type === "contact") portal.href = `./tea_room.html?lang=${locale}`;
      if (type === "fortune") portal.href = `./kids-fortune-cookie/?entrance=1&lang=${locale}`;
      img.src = image(type,src,locale);
      img.alt = locale === "en" ? label(type,aria,locale) : alt;
      portal.dataset.japaneseLabel = aria;
      portal.setAttribute("aria-label", label(type,aria,locale));
      portal.toggleAttribute("data-english-ui", locale === "en" && Boolean(entries[type]?.[0]));
      portal.style.setProperty("--ui-aspect", entries[type]?.[2] || "auto");
      const caption = portal.querySelector(".portal-caption");
      if (caption) caption.textContent = locale === "en" ? "Kids’ Fortune Cookie" : "キッズおみくじ";
    }
    window.dispatchEvent(new CustomEvent("teamerry:forest-locale", {detail:locale}));
  }
  apply(readLocale());
  window.addEventListener("message", event => {
    const frame = document.querySelector(".forest-omikuji-frame");
    if (event.origin === location.origin && event.source === frame?.contentWindow
      && event.data?.type === "teamerry:omikuji-locale" && ["ja","en"].includes(event.data.locale)) apply(event.data.locale);
  });
  window.addEventListener("storage", event => { if (event.key === "teaMerryOmikujiLocale") apply(readLocale()); });
  window.addEventListener("popstate", () => apply(readLocale()));
})();
