/**
 * XPath generation utility.
 * Produces a reasonably stable, human-readable XPath for any element,
 * used for report entries and re-locating elements between analysis runs.
 */
(function (global) {
  function getXPath(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) {
      return `//*[@id="${el.id}"]`;
    }
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      let index = 1;
      let sibling = node.previousElementSibling;
      while (sibling) {
        if (sibling.tagName === node.tagName) index++;
        sibling = sibling.previousElementSibling;
      }
      const tag = node.tagName.toLowerCase();
      parts.unshift(`${tag}[${index}]`);
      node = node.parentElement;
    }
    parts.unshift('html[1]');
    return '/' + parts.join('/');
  }

  global.WCAGUtils = global.WCAGUtils || {};
  global.WCAGUtils.getXPath = getXPath;
})(window);
