/**
 * Shared DOM helpers used by every detector: visibility checks, accessible
 * name approximation, element info serialization, id generation, debounce.
 */
(function (global) {
  let counter = 0;
  function nextId(prefix = 'issue') {
    counter += 1;
    return `${prefix}-${Date.now().toString(36)}-${counter}`;
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') {
      return false;
    }
    if (parseFloat(style.opacity) === 0) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  // Simplified accessible-name computation: aria-label > aria-labelledby >
  // <label for>/wrapping label > alt > title > visible text content.
  function getAccessibleName(el) {
    if (!el) return '';
    const ariaLabel = el.getAttribute && el.getAttribute('aria-label');
    if (ariaLabel) return ariaLabel.trim();

    const labelledBy = el.getAttribute && el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const text = labelledBy
        .split(/\s+/)
        .map((id) => {
          const ref = document.getElementById(id);
          return ref ? ref.textContent.trim() : '';
        })
        .filter(Boolean)
        .join(' ');
      if (text) return text;
    }

    if (el.id) {
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (label && label.textContent.trim()) return label.textContent.trim();
    }
    const parentLabel = el.closest && el.closest('label');
    if (parentLabel && parentLabel.textContent.trim()) return parentLabel.textContent.trim();

    if (el.getAttribute && el.getAttribute('alt')) return el.getAttribute('alt').trim();
    if (el.getAttribute && el.getAttribute('title')) return el.getAttribute('title').trim();
    if (el.value && typeof el.value === 'string') return el.value.trim();

    return (el.textContent || '').trim().slice(0, 120);
  }

  function getVisibleText(el) {
    return (el.innerText !== undefined ? el.innerText : el.textContent || '').trim().slice(0, 200);
  }

  function hasMeaningfulText(el) {
    if (!el) return false;
    const txt = (el.innerText !== undefined ? el.innerText : el.textContent || '').trim();
    return txt.length > 0;
  }

  function isScreenReaderOnlyOrDecorative(el) {
    if (!el || !el.isConnected) return true;

    // Check aria-hidden
    if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return true;

    // Check class names and IDs for sr-only, visually-hidden, dropdown carets, slideshow pagers, carousel dots
    const className = typeof el.className === 'string' ? el.className.toLowerCase() : '';
    const elId = typeof el.id === 'string' ? el.id.toLowerCase() : '';
    const srPatterns = [
      'sr-only',
      'visually-hidden',
      'element-invisible',
      'screen-reader-text',
      'sf-sub-indicator',
      'sub-indicator',
      'caret',
      'dropdown-icon',
      'pager',
      'slideshow_pager',
      'slider-block',
      'bullet',
      'owl-dot',
      'slick-dot',
      'carousel-indicators',
      'fa-',
      'icon-',
      'material-icons',
      'bi-',
      'dashicons',
    ];
    if (srPatterns.some((pattern) => className.includes(pattern) || elId.includes(pattern))) return true;

    // Check parent tree for sr-only, sub-indicator, or slideshow pager wrapper
    if (el.closest && el.closest('.sr-only, .visually-hidden, .element-invisible, .sf-sub-indicator, [class*="pager"], [class*="bullet"], [class*="slider-block"]')) return true;

    // Check 1px x 1px utility boxes & small pagination control shapes (e.g. 12px x 12px slideshow pager dots)
    const rect = el.getBoundingClientRect();
    if (rect.width <= 2 || rect.height <= 2) return true;
    if (rect.width <= 18 && rect.height <= 18) return true;

    const style = getComputedStyle(el);
    if (parseFloat(style.opacity) === 0) return true;
    if (style.clip === 'rect(0px, 0px, 0px, 0px)' || style.clip === 'rect(1px, 1px, 1px, 1px)') return true;
    if (style.clipPath && (style.clipPath.includes('inset(50%)') || style.clipPath.includes('inset(100%)'))) return true;

    return false;
  }

  function rectToObj(rect) {
    return {
      top: Math.round(rect.top),
      left: Math.round(rect.left),
      right: Math.round(rect.right),
      bottom: Math.round(rect.bottom),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  }

  function rectsIntersect(a, b, tolerance = 1) {
    return !(
      a.right - tolerance <= b.left ||
      a.left + tolerance >= b.right ||
      a.bottom - tolerance <= b.top ||
      a.top + tolerance >= b.bottom
    );
  }

  function intersectionArea(a, b) {
    const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return x * y;
  }

  // Builds the standard "element info" payload attached to every issue.
  function buildElementInfo(el, meta = {}) {
    const rect = el.getBoundingClientRect();
    return {
      id: nextId(),
      tagName: el.tagName ? el.tagName.toLowerCase() : '',
      elementId: el.id || '',
      className: el.className && typeof el.className === 'string' ? el.className : '',
      xpath: global.WCAGUtils.getXPath(el),
      selector: global.WCAGUtils.getSelector(el),
      accessibleName: getAccessibleName(el),
      visibleText: getVisibleText(el),
      rect: rectToObj(rect),
      location: { pageX: Math.round(rect.left + window.scrollX), pageY: Math.round(rect.top + window.scrollY) },
      ...meta,
    };
  }

  function debounce(fn, wait = 200) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function idle(fn) {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(fn, { timeout: 1000 });
    } else {
      setTimeout(fn, 50);
    }
  }

  global.WCAGUtils = global.WCAGUtils || {};
  Object.assign(global.WCAGUtils, {
    nextId,
    isVisible,
    getAccessibleName,
    getVisibleText,
    hasMeaningfulText,
    isScreenReaderOnlyOrDecorative,
    rectToObj,
    rectsIntersect,
    intersectionArea,
    buildElementInfo,
    debounce,
    idle,
  });
})(window);
