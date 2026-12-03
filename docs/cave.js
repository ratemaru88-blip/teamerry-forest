const elder = document.getElementById("elder");
const elderBubble = document.getElementById("elderBubble");
const ledgerButton = document.getElementById("ledgerButton");
const ledgerImage = document.getElementById("ledgerImage");

const elderIdle = "assets/images/cave/elder_idle.webp";
const elderBlink = "assets/images/cave/elder_blink.webp";

const ledgerIdle = "assets/images/cave/ledger_cave_idle.webp";
const ledgerGlow = "assets/images/cave/ledger_cave_glow.webp";

const elderMessages = {
  ja: {
    first: ["よう、客人。", "この書には、森の者たちと", "忘れられぬ出来事が記されておる。"],
    return: ["この書に記されたことだけが、森のすべてではないぞ。", "森にはまだ、たくさんの物語が息づいておる。"],
    revisit: ["おお、また会えたのう。", "森は今日も、静かに物語を紡いでおるぞ。"]
  },
  en: {
    first: ["Ah, a visitor.", "This book holds the tales of the forest folk", "and the events that must never be forgotten."],
    return: ["There is more to this forest than what is written in this book.", "So many stories are still unfolding among the trees."],
    revisit: ["Ah, we meet again.", "Even today, the forest is quietly weaving new stories."]
  }
};
const visitKey = `teaMerryElder:${new URL(".", location.href).pathname}`;
const store = (storage, key, value) => { try { window[storage].setItem(key, value); } catch {} };
const read = (storage, key) => { try { return window[storage].getItem(key); } catch { return null; } };
const remove = key => { try { sessionStorage.removeItem(key); } catch {} };
let elderLines;
let typingRun = 0;
function chooseElderMessage(restored = false) {
  const navigation = performance.getEntriesByType("navigation")[0]?.type;
  const reloading = !restored && navigation === "reload";
  const fromLedger = document.referrer && new URL(document.referrer).pathname === new URL("ledger.html", location.href).pathname;
  const bookReturn = read("sessionStorage", `${visitKey}:return`) === "1" ||
    (!reloading && read("sessionStorage", `${visitKey}:book`) === "1" && (restored || fromLedger || navigation === "back_forward"));
  const previous = history.state?.teaMerryElderPattern;
  let pattern;
  // Explicit ledger return wins. Reload retains this history entry's current greeting.
  if (bookReturn) pattern = "return";
  else if (reloading && elderMessages.ja[previous]) pattern = previous;
  else pattern = read("localStorage", `${visitKey}:visited`) === "1" ? "revisit" : "first";
  remove(`${visitKey}:return`);
  remove(`${visitKey}:book`);
  store("localStorage", `${visitKey}:visited`, "1");
  try { history.replaceState({ ...history.state, teaMerryElderPattern: pattern }, ""); } catch {}
  elderLines = elderMessages[TeaMerryElderUI.locale][pattern];
  if (elderBubble) elderBubble.dataset.elderPattern = pattern;
}
chooseElderMessage();
const forestLink = document.querySelector(".forest-go-button");
if (forestLink) forestLink.href = TeaMerryElderUI.link("index.html");

function typeElderMessage() {
  if (!elderBubble) return;
  const run = ++typingRun;

  elderBubble.textContent = "";
  elderBubble.classList.add("is-typing");
  const cursor = document.createElement("span");
  cursor.className = "typing-cursor";
  elderBubble.append(cursor);

  let lineIndex = 0;
  let characterIndex = 0;

  const typeNextCharacter = () => {
    if (run !== typingRun) return;
    const currentLine = elderLines[lineIndex];

    if (characterIndex < currentLine.length) {
      cursor.remove();
      elderBubble.append(currentLine[characterIndex]);
      elderBubble.append(cursor);
      characterIndex += 1;
      setTimeout(typeNextCharacter, 70);
      return;
    }

    lineIndex += 1;
    characterIndex = 0;

    if (lineIndex < elderLines.length) {
      cursor.remove();
      elderBubble.append(document.createElement("br"));
      elderBubble.append(cursor);
      setTimeout(typeNextCharacter, 180);
      return;
    }

    cursor.remove();
    elderBubble.classList.remove("is-typing");
  };

  setTimeout(typeNextCharacter, 450);
}

function blinkElder() {
  if (!elder) return;

  elder.src = elderBlink;

  setTimeout(() => {
    elder.src = elderIdle;
  }, 320);
}

setInterval(blinkElder, 6500);

typeElderMessage();

if (ledgerButton && ledgerImage) {
  ledgerButton.addEventListener("click", () => {
    ledgerButton.disabled = true;
    ledgerButton.classList.add("is-opening");
    ledgerImage.src = ledgerGlow;

    setTimeout(() => {
      document.body.classList.add("is-ledger-transition");
    }, 650);

    setTimeout(() => {
      store("sessionStorage", `${visitKey}:book`, "1");
      window.location.href = TeaMerryElderUI.link("ledger.html");
    }, 1250);
  });
}

// A history restore may reuse the DOM; reset the opening animation and re-evaluate the source.
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  chooseElderMessage(true);
  if (ledgerButton) { ledgerButton.disabled = false; ledgerButton.classList.remove("is-opening"); }
  if (ledgerImage) ledgerImage.src = ledgerIdle;
  document.body.classList.remove("is-ledger-transition");
  typeElderMessage();
});
