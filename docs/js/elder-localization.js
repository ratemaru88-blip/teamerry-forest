(() => {
  "use strict";
  const messages = {
  "ui:cave:document.title": {
    "ja": "忘れ時の洞窟 | The Unforgotten Ledger",
    "en": "The Unforgotten Cave | The Unforgotten Ledger"
  },
  "ui:cave:cave-bg.alt": {
    "ja": "忘れ時の洞窟",
    "en": "The Unforgotten Cave"
  },
  "ui:cave:elder.alt": {
    "ja": "エルダー",
    "en": "Elder"
  },
  "ui:cave:ledgerButton.aria-label": {
    "ja": "記録書を開く",
    "en": "Open the ledger"
  },
  "ui:cave:ledgerImage.alt": {
    "ja": "The Unforgotten Ledger 忘れじの記録書",
    "en": "The Unforgotten Ledger"
  },
  "ui:cave:forest-go-button.aria-label": {
    "ja": "森に戻る",
    "en": "Back to the Forest"
  },
  "ui:cave:img.alt": {
    "ja": "森に戻る",
    "en": "Back to the Forest"
  },
  "ui:ledger:document.title": {
    "ja": "The Unforgotten Ledger | 忘れじの記録書",
    "en": "The Unforgotten Ledger"
  },
  "ui:ledger:ledgerContents.aria-label": {
    "ja": "記録書の目次",
    "en": "Ledger contents"
  },
  "ui:ledger:ledger-menu.aria-label": {
    "ja": "記録書の目次",
    "en": "Ledger contents"
  },
  "ui:ledger:ledgerCloseButton.aria-label": {
    "ja": "記録書を閉じる",
    "en": "Close the Ledger"
  },
  "ui:ledger:residentsProfile.aria-label": {
    "ja": "森の住民の記録書",
    "en": "Records of the forest residents"
  },
  "ui:ledger:ledger-nav.aria-label": {
    "ja": "記録書ページ操作",
    "en": "Ledger page navigation"
  },
  "ui:ledger:ledger-nav-hit ledger-nav-hit--prev.aria-label": {
    "ja": "前ページへ",
    "en": "Previous page"
  },
  "ui:ledger:ledger-nav-hit ledger-nav-hit--close.aria-label": {
    "ja": "目次へ戻る",
    "en": "Back to contents"
  },
  "ui:ledger:ledger-nav-hit ledger-nav-hit--next.aria-label": {
    "ja": "次ページへ",
    "en": "Next page"
  },
  "ui:ledger:heading": {
    "ja": "忘れじの記録書",
    "en": "The Unforgotten Ledger"
  },
  "ui:ledger:subtitle": {
    "ja": "CONTENTS / 目次",
    "en": "CONTENTS"
  },
  "ui:ledger:contents.line25": {
    "ja": "森のまろうど",
    "en": "Forest Visitors"
  },
  "ui:ledger:contents.line26": {
    "ja": "TeaMerryの仲間たち",
    "en": "The TeaMerry Friends"
  },
  "ui:ledger:contents.line33": {
    "ja": "森の住民",
    "en": "Forest Residents"
  },
  "ui:ledger:contents.line34": {
    "ja": "森に暮らす者たち",
    "en": "Those Who Call the Forest Home"
  },
  "ui:ledger:contents.line41": {
    "ja": "語り継がれしこと",
    "en": "Tales Passed Down"
  },
  "ui:ledger:contents.line42": {
    "ja": "古い出来事の記録",
    "en": "Records of Long-Ago Events"
  },
  "ui:ledger:profileCollections.maroudo.label": {
    "ja": "森のまろうどの記録書",
    "en": "Records of the Forest Visitors"
  },
  "ui:ledger:profileCollections.residents.label": {
    "ja": "森の住民の記録書",
    "en": "Records of the Forest Residents"
  },
  "ui:ledger:ledgerTalesMessage": {
    "ja": "話す時期が来たら　語ろうかのう…",
    "en": "When the time comes, I shall tell the tale."
  }
};
  const bindings = [
  [
    "ui:cave:document.title",
    "title",
    null
  ],
  [
    "ui:cave:cave-bg.alt",
    ".cave-bg",
    "alt"
  ],
  [
    "ui:cave:elder.alt",
    "#elder",
    "alt"
  ],
  [
    "ui:cave:ledgerButton.aria-label",
    "#ledgerButton",
    "aria-label"
  ],
  [
    "ui:cave:ledgerImage.alt",
    "#ledgerImage",
    "alt"
  ],
  [
    "ui:cave:forest-go-button.aria-label",
    ".forest-go-button",
    "aria-label"
  ],
  [
    "ui:cave:img.alt",
    ".forest-go-button img",
    "alt"
  ],
  [
    "ui:ledger:document.title",
    "title",
    null
  ],
  [
    "ui:ledger:ledgerContents.aria-label",
    "#ledgerContents",
    "aria-label"
  ],
  [
    "ui:ledger:ledger-menu.aria-label",
    ".ledger-menu",
    "aria-label"
  ],
  [
    "ui:ledger:ledgerCloseButton.aria-label",
    "#ledgerCloseButton",
    "aria-label"
  ],
  [
    "ui:ledger:residentsProfile.aria-label",
    "#residentsProfile",
    "aria-label"
  ],
  [
    "ui:ledger:ledger-nav.aria-label",
    ".ledger-nav",
    "aria-label"
  ],
  [
    "ui:ledger:ledger-nav-hit ledger-nav-hit--prev.aria-label",
    ".ledger-nav-hit--prev",
    "aria-label"
  ],
  [
    "ui:ledger:ledger-nav-hit ledger-nav-hit--close.aria-label",
    ".ledger-nav-hit--close",
    "aria-label"
  ],
  [
    "ui:ledger:ledger-nav-hit ledger-nav-hit--next.aria-label",
    ".ledger-nav-hit--next",
    "aria-label"
  ],
  [
    "ui:ledger:heading",
    ".ledger-contents-text h1",
    null
  ],
  [
    "ui:ledger:subtitle",
    ".ledger-subtitle",
    null
  ],
  [
    "ui:ledger:contents.line25",
    "[data-open=\"maroudo\"] strong",
    null
  ],
  [
    "ui:ledger:contents.line26",
    "[data-open=\"maroudo\"] small",
    null
  ],
  [
    "ui:ledger:contents.line33",
    "[data-open=\"residents\"] strong",
    null
  ],
  [
    "ui:ledger:contents.line34",
    "[data-open=\"residents\"] small",
    null
  ],
  [
    "ui:ledger:contents.line41",
    "[data-tales-message] strong",
    null
  ],
  [
    "ui:ledger:contents.line42",
    "[data-tales-message] small",
    null
  ]
];
  const locale = window.TeaMerryForestUI.readLocale();
  const text = (id, fallback) => messages[id]?.[locale] ?? fallback;
  const link = file => `${file}?lang=${locale}`;
  document.documentElement.lang = locale;
  for (const [id, selector, attribute] of bindings) {
    if (!id.startsWith(`ui:${document.getElementById("elderBubble") ? "cave" : "ledger"}:`)) continue;
    const node = document.querySelector(selector);
    if (!node) continue;
    if (attribute) node.setAttribute(attribute, text(id));
    else node.textContent = text(id);
  }
  const forestButtonImage = document.querySelector(".forest-go-button img");
  if (forestButtonImage && locale === "en") {
    forestButtonImage.src = "./assets/images/buttan/forest_go_buttan_eng.webp";
  }
  const elderBubble = document.getElementById("elderBubble");
  if (elderBubble) {
    elderBubble.lang = locale;
    elderBubble.setAttribute("translate", "no");
  }
  // English has one title; keep the existing Japanese decorative title unchanged.
  const smallTitle = document.querySelector(".ledger-small");
  if (smallTitle && locale === "en") smallTitle.hidden = true;
  const closeImage = document.querySelector("#ledgerCloseButton img");
  if (closeImage && locale === "en") {
    closeImage.src = "./assets/images/record/ledger-close-en-v1.png";
    // Fit the transparent export within the existing leather-button footprint.
    closeImage.style.aspectRatio = "4.3 / 1";
    closeImage.style.objectFit = "cover";
  }
  // Reuse the Forest locale reader and existing locale preference; no new language store.
  window.TeaMerryElderUI = Object.freeze({ locale, text, link });
})();
