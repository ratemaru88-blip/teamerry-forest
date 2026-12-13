(function () {
  "use strict";

  function frameSize(page, viewport) {
    const size = page[viewport] || page.viewports?.[viewport] || {};
    return {
      width: Number(size.width) || (viewport === "mobile" ? 1080 : 1920),
      height: Number(size.screenHeight) || Number(size.height) || (viewport === "mobile" ? 1920 : 1080),
      count: Number(size.screenCount) || 1,
    };
  }

  function configure(page, viewport, width, height, count) {
    if (![width, height, count].every(Number.isInteger) || width < 1 || width > 12000
      || height < 1 || height > 12000 || count < 1 || count > 20 || height * count > 60000) {
      throw new Error("invalid-scroll-size");
    }
    const size = Object.assign({}, page[viewport], {
      width, height: height * count, screenHeight: height, screenCount: count,
    });
    page[viewport] = size;
    page.viewports = Object.assign({}, page.viewports, { [viewport]: Object.assign({}, size) });
    return size;
  }

  function nextIndex(page, viewport, selectedId, sceneId) {
    let next = 0;
    for (const layer of page.layers || []) {
      if (layer.id === selectedId || layer.type !== "image" || layer.visible === false || layer.visibilityMode === "hidden"
        || (layer.visibilityMode === "mobile" && viewport !== "mobile")
        || (layer.visibilityMode === "desktop" && viewport !== "desktop")) continue;
      const index = layer.scrollFrames?.[viewport];
      if (Number.isInteger(index)) {
        const layout = window.TBalanceNativeScenes.resolveLayerState(layer, viewport, sceneId);
        next = Math.max(next, index + 1, Math.ceil(((layout.y || 0) + (layout.height || 0)) / frameSize(page, viewport).height));
      }
      else if (layer.role === "background") {
        const layout = window.TBalanceNativeScenes.resolveLayerState(layer, viewport, sceneId);
        next = Math.max(next, Math.floor((layout.y || 0) / frameSize(page, viewport).height) + 1);
      }
    }
    return next;
  }

  function fit(frame, natural, index, mode = "contain") {
    const scale = mode === "width" ? frame.width / natural.width
      : Math.min(frame.width / natural.width, frame.height / natural.height);
    const width = Math.round(natural.width * scale);
    const height = Math.round(natural.height * scale);
    return { x: Math.round((frame.width - width) / 2), y: index * frame.height
      + (mode === "width" ? 0 : Math.round((frame.height - height) / 2)), width, height, rotation: 0 };
  }

  function targetY(page, viewport, action) {
    const frame = frameSize(page, viewport);
    const target = action?.scrollTargets?.[viewport] || { screen: 1, offset: 0 };
    const screen = Math.min(frame.count, Math.max(1, Math.round(Number(target.screen) || 1)));
    const offset = Math.min(frame.height - 1, Math.max(0, Number(target.offset) || 0));
    return (screen - 1) * frame.height + offset;
  }

  // Native frame dimensions stay unchanged. Only an opted-in Mobile page has
  // a wider content plane; all its layers share that plane (no stitched pages).
  function horizontal(page, viewport) {
    if (!page || viewport !== "mobile") return null;
    const frame = frameSize(page, viewport);
    const value = (page.mobile || page.viewports?.mobile)?.horizontalScroll;
    if (!value || !Number.isInteger(value.contentWidth) || value.contentWidth <= frame.width
      || value.contentWidth > 12000 || frame.count !== 1) return null;
    return { contentWidth: value.contentWidth,
      initialX: Math.min(value.contentWidth - frame.width, Math.max(0, Number(value.initialX) || 0)) };
  }

  function configureHorizontal(page, contentWidth, initialX = 0) {
    const frame = frameSize(page, "mobile");
    if (!Number.isInteger(contentWidth) || contentWidth < frame.width || contentWidth > 12000
      || !Number.isFinite(initialX) || initialX < 0 || initialX > contentWidth - frame.width
      || (contentWidth > frame.width && frame.count !== 1)) throw new Error("invalid-horizontal-size");
    const size = Object.assign({}, page.mobile || page.viewports?.mobile);
    if (contentWidth === frame.width) delete size.horizontalScroll;
    else size.horizontalScroll = { contentWidth, initialX };
    page.mobile = size;
    page.viewports = Object.assign({}, page.viewports, { mobile: Object.assign({}, size) });
  }

  function contentSize(page, viewport, size) {
    const config = horizontal(page, viewport);
    return config ? Object.assign({}, size, { width: config.contentWidth }) : size;
  }

  // Shared by TEST and the standalone export. Touch uses browser-native pan;
  // mouse dragging is provided for desktop testing. A swipe never activates a tap.
  function bindHorizontalPan(device) {
    if (device.dataset.horizontalPanBound) return;
    device.dataset.horizontalPanBound = "true";
    let start = null, suppressClick = false;
    device.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      if (device.scrollWidth <= device.clientWidth) { start = null; suppressClick = false; return; }
      start = { x: event.clientX, y: event.clientY, left: device.scrollLeft, id: event.pointerId };
      suppressClick = false;
    }, true);
    device.addEventListener("pointermove", (event) => {
      if (!start || start.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) suppressClick = true;
      if (suppressClick && event.pointerType === "mouse") {
        device.setPointerCapture(event.pointerId);
        device.scrollLeft = start.left - (event.clientX - start.x);
        event.preventDefault();
      }
    }, true);
    const end = () => { start = null; };
    device.addEventListener("pointerup", end, true);
    device.addEventListener("pointercancel", end, true);
    device.addEventListener("lostpointercapture", end, true);
    device.addEventListener("click", (event) => {
      if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); suppressClick = false; }
    }, true);
  }

  window.TBalanceScrollLayout = { frameSize, configure, nextIndex, fit, targetY,
    horizontal, configureHorizontal, contentSize, bindHorizontalPan };
})();
