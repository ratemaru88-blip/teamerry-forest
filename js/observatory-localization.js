(() => {
  "use strict";

  // Display adapter only. Locale persistence belongs to the existing Forest UI.
  const messages = window.TeaMerryLillTexts || {};
  const bindings = new Map();
  const readLocale = () => window.TeaMerryForestUI.readLocale();
  let locale = readLocale();
  const forestBack = document.querySelector(".forest-back");
  const forestBackImage = forestBack?.querySelector("img");
  const forestBackJapaneseImage = forestBackImage?.getAttribute("src");

  function text(id, japanese) {
    const entry = messages[id];
    return locale === "en" && entry && entry.ja === String(japanese).trim()
      ? entry.en : japanese;
  }

  function render(node, binding) {
    const value = text(binding.id, binding.japanese);
    if (binding.html) node.innerHTML = value;
    else node.textContent = value;
    if (binding.id) node.dataset.lillTextId = binding.id;
    else delete node.dataset.lillTextId;
  }

  function set(node, id, japanese, html = false) {
    if (!node) return;
    const binding = { id, japanese, html };
    bindings.set(node, binding);
    render(node, binding);
  }

  function capture(node) {
    return bindings.get(node) || { id: null, japanese: node.textContent, html: false };
  }

  function restore(node, binding) {
    set(node, binding.id, binding.japanese, binding.html);
  }

  function writerName(node, name) {
    if (!node) return;
    if (!["bottleWriterName", "wishWriterName"].includes(node.id)) { node.textContent = name; return; }
    node.dataset.writerName = name;
    const englishName = name === "おさんぽさん" || name === "さんぽさん" ? "Forest Friend" : name.replace(/さん$/u, "");
    node.textContent = locale === "en" ? (node.id === "bottleWriterName" ? `Dear ${englishName}` : englishName) : name;
  }

  function apply(next = readLocale()) {
    if (!["ja", "en"].includes(next)) return;
    locale = next;
    document.documentElement.lang = locale;
    const backButtons = document.querySelectorAll("[data-observatory-back]");
    backButtons.forEach(back => { back.textContent = locale === "en" ? "Back" : "戻る"; });
    for (const id of ["bottleWriterName", "wishWriterName"]) {
      const writer = document.getElementById(id);
      if (writer && (writer.dataset.writerName || writer.textContent)) writerName(writer, writer.dataset.writerName || writer.textContent);
    }
    document.title = locale === "en" ? "Starwind Terrace | TeaMerry Forest" : "星風のテラス | TeaMerry Forest";
    document.getElementById("wishMessageInput")?.setAttribute("aria-label", locale === "en" ? "Write a Wishing Star" : "願いごとを書く");
    document.getElementById("bottleMessageInput")?.setAttribute("aria-label", locale === "en" ? "Write a Bottle Mail" : "ボトルメールを書く");
    if (forestBackImage) {
      forestBackImage.src = locale === "en" ? "./assets/images/buttan/forest_go_buttan_eng.webp" : forestBackJapaneseImage;
      forestBackImage.alt = locale === "en" ? "Back to the Forest" : "森へ戻る";
      forestBack.setAttribute("aria-label", forestBackImage.alt);
    }
    for (const [node, binding] of bindings) {
      if (node.isConnected) render(node, binding);
      else bindings.delete(node);
    }
  }

  window.TeaMerryLillLocale = Object.freeze({ text, set, capture, restore, readLocale, writerName });
  document.querySelectorAll("[data-lill-text-id]").forEach(node => {
    set(node, node.dataset.lillTextId, node.textContent);
  });
  apply();
  window.addEventListener("teamerry:forest-locale", event => apply(event.detail));
  window.addEventListener("storage", event => {
    if (event.key === "teaMerryOmikujiLocale" || event.key === null) apply();
  });
  window.addEventListener("popstate", () => apply());
})();
