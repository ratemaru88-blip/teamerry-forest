(() => {
  const current = TeaMerryForestUI.readLocale(); document.documentElement.lang = current;
  try { localStorage.setItem("teaMerryOmikujiLocale", current); } catch {}
  const nav = document.createElement("nav"); nav.className = "forest-language"; nav.setAttribute("aria-label","Language");
  for (const [locale,label] of [["ja","日本語"],["en","English"]]) {
    const button = document.createElement("button"); button.type = "button"; button.lang = locale; button.textContent = label;
    button.setAttribute("aria-pressed",String(locale === current));
    button.addEventListener("click", () => {
      const url = new URL(location.href); url.searchParams.set("lang",locale);
      try { localStorage.setItem("teaMerryOmikujiLocale",locale); } catch {}
      if (!document.getElementById("observatory") && !document.getElementById("stage")) { history.replaceState(history.state,"",url); location.reload(); return; }
      history.replaceState(history.state,"",url); document.documentElement.lang = locale;
      for (const b of nav.querySelectorAll("button")) b.setAttribute("aria-pressed",String(b.lang === locale));
      window.dispatchEvent(new PopStateEvent("popstate"));
      if (!document.getElementById("stage")) window.dispatchEvent(new CustomEvent("teamerry:forest-locale",{detail:locale}));
      localLinks();
    });nav.append(button);
  }
  if (document.getElementById("stage")) nav.classList.add("forest-language--forest");
  document.body.append(nav);
  function localLinks() {
    const locale = TeaMerryForestUI.readLocale();
    for (const link of document.querySelectorAll("a[href]")) {
      const url = new URL(link.href,location.href);
      if (url.origin !== location.origin || /\/tea_room\.html$/.test(url.pathname)) continue;
      if (/\/(forest|index|observatory|cave|ledger|yunokaori|omikuji)\.html$/.test(url.pathname) || /\/kids-fortune-cookie\/(index\.html)?$/.test(url.pathname)) { url.searchParams.set("lang",locale); link.href = url; }
    }
  }
  localLinks();
})();
