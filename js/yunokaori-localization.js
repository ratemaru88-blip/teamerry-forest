(() => {
  const english = TeaMerryForestUI.readLocale() === "en";
  const openingDone = new URLSearchParams(location.search).get("opening") === "done";
  const base = "./assets/images/yunokaori/yunokaori_eng/Webp/";
  const files = {"yunokaori_backgraound_pc.webm":openingDone ? "yunokaori_backgraound_pc_eng.webm" : "yunokaori_opening_pc_eng.webm", "yunokaori_backgraound_mobile.webp":"yunokaori_backgraound_mobile_eng.webp", "kakugen.webp":"kakugen_eng.webp", "kyounoikku.webp":"younoikku_eng.webp", "koremadeno.webp":"koremadeno_eng.webp"};
  const labels = {"kakugen.webp":"Words of Wisdom", "kyounoikku.webp":"Today's Haiku", "koremadeno.webp":"Previous Haiku"};
  let buttons = [];
  let opening = false;
  document.documentElement.lang = english ? "en" : "ja";
  if (english) {
    document.title = "Yunokaori Hot Spring Village | TeaMerry Forest";
    document.querySelector("main")?.setAttribute("aria-label", "Yunokaori Hot Spring Village");
    document.querySelector('meta[name="description"]')?.setAttribute("content", "TeaMerry Forest Yunokaori Hot Spring Village");
  }
  window.TeaMerryYunokaoriLocale = { english,
    begin(viewport) { buttons = []; opening = english && viewport === "desktop" && !openingDone; },
    adjust(node, layer, viewport, source = "") {
      if (layer.menuKey) {
        node.setAttribute("aria-label", english ? ({tubuyaki:"Chachajii's Musings",zatugaku:"Onsen Facts & Trivia",onsen_meguri:"Onsen Journey",chabanasi:"Japanese Tea Stories"})[layer.menuKey] : layer.name);
        buttons.push(node);
        if (opening) node.style.visibility = "hidden";
      }
      if (!english) return;
      const filename = source.split("/").pop();
      const original = Object.keys(labels).find(key => files[key] === filename);
      if (original) {
        node.setAttribute("aria-label", labels[original]);
        buttons.push(node);
        if (opening) node.style.visibility = "hidden";
      }
      if (layer.role === "hit-area") {
        node.setAttribute("aria-label", "Back to Forest");
        if (viewport === "mobile") Object.assign(node.style,{left:"810px",top:"1580px",width:"260px",height:"190px"});
      }
    },
    asset(source) { if (/\/(zatugaku|onsen_meguri)_jp\.webp$/.test(source)) { const menuSource = english ? source.replace("/menu/jp/", "/menu/en/").replace("_jp.webp", "_en.webp") : source; return menuSource + "?v=20261217"; } if (english && source.includes("/menu/jp/")) return source.replace("/menu/jp/", "/menu/en/").replace("_jp.webp", "_en.webp"); return english && files[source.split("/").pop()] ? base + files[source.split("/").pop()] : source; },
    finish(video) {
      if (!english || !video.src.endsWith("yunokaori_opening_pc_eng.webm")) return;
      video.loop = false;
      video.poster = base + "yunokaori_backgraound_pc_eng.webp";
      const reveal = () => { opening = false; buttons.forEach(node => { node.style.visibility = ""; }); };
      const settle = () => {
        if (!video.isConnected) return;
        video.loop = true;
        video.addEventListener("playing", reveal, {once:true});
        video.addEventListener("error", () => {
          const image = document.createElement("img");
          image.src = base + "yunokaori_backgraound_pc_eng.webp";
          image.alt = "";
          video.replaceWith(image);
          reveal();
        }, {once:true});
        video.src = base + "yunokaori_backgraound_pc_eng.webm";
        video.load();
        video.play().catch(() => reveal());
      };
      video.addEventListener("ended",settle,{once:true});
      video.addEventListener("error",settle,{once:true});
    }
  };
})();
