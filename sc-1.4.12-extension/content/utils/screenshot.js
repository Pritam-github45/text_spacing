/**
 * Screenshot capture using the bundled html2canvas library.
 * Captures are local/in-memory only (data URLs) - nothing leaves the browser.
 */
(function (global) {
  let fullPageCache = null;

  async function captureFullPage() {
    if (!global.html2canvas) return null;
    try {
      const canvas = await global.html2canvas(document.documentElement, {
        useCORS: true,
        logging: false,
        scale: Math.min(1, window.devicePixelRatio || 1),
        windowWidth: document.documentElement.scrollWidth,
        windowHeight: document.documentElement.scrollHeight,
      });
      fullPageCache = canvas;
      return canvas.toDataURL('image/png');
    } catch (e) {
      console.warn('[SC1.4.12] Full page screenshot failed:', e);
      return null;
    }
  }

  // Crops an element's region out of the cached full-page canvas, drawing a
  // colored outline around it so the report thumbnail shows context.
  function captureElementFromCache(rect, color = '#e53935', padding = 24) {
    if (!fullPageCache) return null;
    try {
      const scale = fullPageCache.width / document.documentElement.scrollWidth;
      const sx = Math.max(0, (rect.left + window.scrollX - padding) * scale);
      const sy = Math.max(0, (rect.top + window.scrollY - padding) * scale);
      const sw = Math.min(fullPageCache.width - sx, (rect.width + padding * 2) * scale);
      const sh = Math.min(fullPageCache.height - sy, (rect.height + padding * 2) * scale);
      if (sw <= 0 || sh <= 0) return null;

      const out = document.createElement('canvas');
      out.width = sw;
      out.height = sh;
      const ctx = out.getContext('2d');
      ctx.drawImage(fullPageCache, sx, sy, sw, sh, 0, 0, sw, sh);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(padding * scale, padding * scale, rect.width * scale, rect.height * scale);
      return out.toDataURL('image/png');
    } catch (e) {
      return null;
    }
  }

  function clearCache() {
    fullPageCache = null;
  }

  global.WCAGUtils = global.WCAGUtils || {};
  Object.assign(global.WCAGUtils, {
    captureFullPage,
    captureElementFromCache,
    clearScreenshotCache: clearCache,
  });
})(window);
