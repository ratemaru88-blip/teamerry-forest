(() => {
  if (!document.documentElement.hasAttribute("data-forest-arrival")) return;
  const url = new URL(location.href); url.searchParams.delete("entrance");
  history.replaceState(history.state, "", url);
  const overlay = document.createElement("div"); overlay.className = "forest-arrival-mist"; overlay.setAttribute("aria-hidden", "true");
  for (const name of ["veil", "near", "far"]) { const node = document.createElement("span"); node.className = "forest-arrival-" + name; overlay.append(node); }
  document.body.append(overlay);
  function reveal() {
    document.documentElement.removeAttribute("data-forest-arrival");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { overlay.remove(); return; }
    const options = { duration: 1200, easing: "linear", fill: "forwards" };
    const veil = overlay.children[0].animate([{opacity:1},{opacity:.84,offset:.2},{opacity:.45,offset:.55},{opacity:.12,offset:.85},{opacity:0}],options);
    const near = overlay.children[1].animate([{opacity:.95,transform:"translate(-.7%,.4%)"},{opacity:.88,offset:.3},{opacity:.34,offset:.65},{opacity:0,transform:"translate(.9%,-.4%)"}],options);
    const far = overlay.children[2].animate([{opacity:.85,transform:"translate(.6%,-.3%)"},{opacity:.5,offset:.2},{opacity:.42,offset:.5},{opacity:.16,offset:.8},{opacity:0,transform:"translate(-.8%,.4%)"}],options);
    Promise.all([veil.finished,near.finished,far.finished]).catch(()=>{}).finally(()=>overlay.remove());
  }
  requestAnimationFrame(() => requestAnimationFrame(reveal));
  // Never leave a blocking white screen if animation setup fails.
  setTimeout(() => { document.documentElement.removeAttribute("data-forest-arrival"); overlay.remove(); }, 5000);
})();
