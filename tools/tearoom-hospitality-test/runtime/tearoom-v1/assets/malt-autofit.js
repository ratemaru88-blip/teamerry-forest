/* Existing Auto Fit estimator copied without alteration; TEST-only profile adapter. */
(()=>{const renderer={clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};let profile;function getSpeechBubbleLayoutConfig(){return {...profile,maxTextWidth:profile.maxWidth-profile.paddingX*2,tailWidth:20,tailHeight:12};}
  function estimateSpeechBubbleMetrics(textValue, viewportId = "desktop", manualScale = 1) {
    const config = getSpeechBubbleLayoutConfig(viewportId);
    const scale = renderer.clamp(Number(manualScale) || 1, 0.35, 3);
    Object.assign(config, {
      fontSize: config.fontSize * scale,
      paddingX: config.paddingX * scale,
      paddingY: config.paddingY * scale,
      minWidth: config.minWidth * scale,
      maxWidth: config.maxWidth * scale,
      maxTextWidth: config.maxTextWidth * scale,
      minHeight: config.minHeight * scale,
      tailWidth: config.tailWidth * scale,
      tailHeight: config.tailHeight * scale,
    });
    const text = String(textValue || "こんにちは").replace(/\r\n?/g, "\n");
    const maxTextWidth = Math.max(120, Math.min(config.maxWidth - config.paddingX * 2, config.maxTextWidth || config.maxWidth));
    const fullWidthChar = config.fontSize * 0.94;
    const halfWidthChar = config.fontSize * 0.56;
    const estimateSegmentWidth = (segment) => Array.from(segment || "").reduce((sum, ch) => {
      return sum + (/[\u0000-\u00ff]/.test(ch) ? halfWidthChar : fullWidthChar);
    }, 0);
    let lineCount = 0;
    let widest = 0;
    text.split("\n").forEach((rawLine) => {
      const line = rawLine || " ";
      const width = Math.max(fullWidthChar, estimateSegmentWidth(line));
      const wrappedLines = Math.max(1, Math.ceil(width / maxTextWidth));
      lineCount += wrappedLines;
      widest = Math.max(widest, Math.min(width, maxTextWidth));
    });
    const width = Math.round(Math.min(config.maxWidth, Math.max(config.minWidth, widest + config.paddingX * 2)));
    const textHeight = lineCount * config.fontSize * config.lineHeight;
    const height = Math.round(Math.max(config.minHeight, textHeight + config.paddingY * 2));
    return Object.assign({}, config, { width, height, lineCount });
  }


window.MaltAutoFit=(text,p)=>{profile=p;return estimateSpeechBubbleMetrics(text,'desktop',1);};})();