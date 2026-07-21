/**
 * CSS selector generation utility.
 * Builds a short, reasonably unique selector path for an element.
 */
(function (global) {
  function cssEscape(value) {
    return String(value).replace(/([^\w-])/g, '\\$1');
  }

  function getSelector(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return `#${cssEscape(el.id)}`;

    const path = [];
    let node = el;
    let depth = 0;
    while (node && node.nodeType === 1 && depth < 6) {
      let selector = node.tagName.toLowerCase();
      if (node.classList && node.classList.length) {
        const cls = Array.from(node.classList).slice(0, 2).map(cssEscape).join('.');
        if (cls) selector += `.${cls}`;
      }
      const parent = node.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(
          (c) => c.tagName === node.tagName
        );
        if (siblings.length > 1) {
          const idx = siblings.indexOf(node) + 1;
          selector += `:nth-of-type(${idx})`;
        }
      }
      path.unshift(selector);
      if (node.id) {
        path[0] = `#${cssEscape(node.id)}`;
        break;
      }
      node = parent;
      depth++;
    }
    return path.join(' > ');
  }

  global.WCAGUtils = global.WCAGUtils || {};
  global.WCAGUtils.getSelector = getSelector;
})(window);
