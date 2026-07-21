/**
 * Spacing
 * Applies exactly the four CSS properties required for the WCAG 2.1 SC
 * 1.4.12 test, via a single <style> element so it can be fully and cleanly
 * removed - the extension never permanently modifies the page or writes
 * inline styles on page elements.
 */
(function (global) {
  const STYLE_ID = 'wcag-1412-spacing-style';

  const CSS = `
    html, html *:not(#wcag-1412-sidebar):not(#wcag-1412-sidebar *) {
      line-height: 1.5 !important;
    }
    html p:not(#wcag-1412-sidebar *),
    html *:not(#wcag-1412-sidebar):not(#wcag-1412-sidebar *) {
      margin-bottom: 2em !important;
    }
    html *:not(#wcag-1412-sidebar):not(#wcag-1412-sidebar *) {
      letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important;
    }
  `;

  function isApplied() {
    return !!document.getElementById(STYLE_ID);
  }

  function apply() {
    if (isApplied()) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.setAttribute('data-wcag-extension', 'true');
    style.textContent = CSS;
    document.documentElement.appendChild(style);
  }

  function remove() {
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
  }

  global.WCAGSpacing = { apply, remove, isApplied, SETTINGS: {
    lineHeight: '1.5',
    paragraphSpacing: '2em (margin-bottom)',
    letterSpacing: '0.12em',
    wordSpacing: '0.16em',
  } };
})(window);
