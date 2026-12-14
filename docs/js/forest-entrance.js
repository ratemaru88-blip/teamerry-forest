(() => {
  "use strict";
  const video = document.getElementById("entranceVideo");
  const stage = document.querySelector(".entrance-stage");
  const white = document.querySelector(".entrance-white");
  const mobile = matchMedia("(max-width: 768px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let entering = false, finishing = false, destination, watchdog, frame, lightStarted = 0;
  function prepare() {
    entering = finishing = false; lightStarted = 0;
    clearTimeout(watchdog); cancelAnimationFrame(frame);
    video.pause();
    stage.classList.remove("is-entering");
    white.style.opacity = "0";
    const device = mobile.matches ? "mobile" : "pc";
    stage.dataset.device = device;
    video.poster = `./assets/images/entrance/forest_entrance_${device}.webp`;
    video.src = `./assets/images/entrance/forest_entrance_${device}.webm`;
    video.load();
  }
  function beginLight() {
    if (lightStarted) return;
    lightStarted = performance.now(); white.style.opacity = "1";
  }
  function finish() {
    if (!entering || finishing) return;
    finishing = true; clearTimeout(watchdog); cancelAnimationFrame(frame);
    if (reducedMotion.matches) { location.assign(destination); return; }
    beginLight();
    // Retain the previous preview's 200ms light + 300ms white pause.
    setTimeout(() => location.assign(destination), Math.max(0, 200 - (performance.now() - lightStarted)) + 300);
  }
  function checkEnd() {
    if (!entering || finishing) return;
    if (Number.isFinite(video.duration) && video.currentTime > 0 && video.duration - video.currentTime <= .2) beginLight();
    frame = requestAnimationFrame(checkEnd);
  }
  document.querySelectorAll(".entrance-language").forEach(link => {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault(); if (entering) return;
      entering = true; stage.classList.add("is-entering");
      try { localStorage.setItem("teaMerryOmikujiLocale", link.lang); } catch {}
      destination = new URL(link.href);
      if (!reducedMotion.matches) destination.searchParams.set("entrance", "1");
      if (reducedMotion.matches) { finish(); return; }
      // Playback starts from the language button gesture, allowing the door SE.
      video.muted = false;
      video.defaultMuted = false;
      video.currentTime = 0;
      watchdog = setTimeout(finish, 12000);
      video.play().then(checkEnd).catch(finish);
    });
  });
  video.addEventListener("ended", finish);
  video.addEventListener("error", () => { if (entering) finish(); });
  mobile.addEventListener("change", () => { if (!entering) prepare(); });
  window.addEventListener("pageshow", event => { if (event.persisted) prepare(); });
  window.addEventListener("pagehide", () => { clearTimeout(watchdog); cancelAnimationFrame(frame); video.pause(); });
  prepare();
})();
