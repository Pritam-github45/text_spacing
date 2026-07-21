/**
 * content.js - orchestrator
 * Wires together spacing.js, the detector registry, the highlighter,
 * the sidebar UI, and the exporters. This is the only file that owns
 * mutable state; everything else is a pure-ish module operating on data
 * passed in.
 */
(function (global) {
  const U = global.WCAGUtils;
  let baselineOrder = null;
  let lastIssues = [];
  let running = false;
  let mutationBanner = null;

  let baselineClippingMap = new Map();
  let baselineOverlapMap = new Map();

  function captureBaselineState() {
    captureBaselineOrder();
    const els = document.querySelectorAll(
      'p, h1, h2, h3, h4, h5, h6, span, li, label, button, a, div, section, article, td, th'
    );
    const map = new Map();
    els.forEach((el) => {
      if (!el.isConnected) return;
      const xp = U.getXPath(el);
      const isClipped = el.scrollHeight - el.clientHeight > 4 || el.scrollWidth - el.clientWidth > 4;
      const isSR = U.isScreenReaderOnlyOrDecorative(el);
      map.set(xp, { isClipped, isSR });
    });
    baselineClippingMap = map;

    // Snapshot pre-spacing overlaps
    try {
      const overlapEls = Array.from(
        document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, label, button, a, input, textarea, select, [role="button"], [role="link"]')
      ).filter(U.isVisible);
      const rects = overlapEls.map((el) => ({ el, rect: el.getBoundingClientRect() }));
      const oMap = new Map();
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i];
          const b = rects[j];
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          if (!U.rectsIntersect(a.rect, b.rect)) continue;
          const area = U.intersectionArea(a.rect, b.rect);
          const smaller = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
          if (smaller > 0) {
            const key = [U.getXPath(a.el), U.getXPath(b.el)].sort().join('|');
            oMap.set(key, area / smaller);
          }
        }
      }
      baselineOverlapMap = oMap;
    } catch (e) {
      console.warn('[SC1.4.12] Baseline overlap capture warning:', e);
    }
  }

  // ---- Candidate selector sets, computed fresh on every run ----
  function buildContext() {
    const textElements = document.querySelectorAll(
      'p, h1, h2, h3, h4, h5, h6, span, li, label, td, th, dd, dt, blockquote, figcaption, small, a, button'
    );
    const overlapCandidates = document.querySelectorAll(
      'p, h1, h2, h3, h4, h5, h6, label, button, a, input, textarea, select, [role="button"], [role="link"]'
    );
    const containerCandidates = document.querySelectorAll(
      'div, section, article, aside, li, td, th, main, [class*="panel"], [class*="box"], [class*="container"]'
    );
    const overflowCandidates = document.querySelectorAll('div, section, article, p, span, table, ul, ol, nav');
    const buttons = document.querySelectorAll(
      'button, input[type="button"], input[type="submit"], input[type="reset"], [role="button"]'
    );
    const links = document.querySelectorAll('a[href], [role="link"]');
    const formFields = document.querySelectorAll(
      'input:not([type="hidden"]), textarea, select, [role="checkbox"], [role="radio"]'
    );
    const tables = document.querySelectorAll('table');
    const cards = document.querySelectorAll(
      '[class*="card" i], [class*="panel" i], [class*="widget" i], [class*="tile" i]'
    );
    const modals = document.querySelectorAll(
      '[role="dialog"], dialog[open], [aria-modal="true"], [class*="modal" i], [class*="dialog" i]'
    );
    const accordions = document.querySelectorAll('[aria-expanded="true"], details[open]');
    const navs = document.querySelectorAll(
      'nav, [role="navigation"], header, footer, [class*="navbar" i], [class*="sidebar" i], [class*="breadcrumb" i], [aria-label*="breadcrumb" i]'
    );
    const tooltips = document.querySelectorAll('[role="tooltip"], [class*="tooltip" i]');
    const toasts = document.querySelectorAll(
      '[role="alert"], [role="status"], [class*="toast" i], [class*="notification" i], [class*="alert" i]'
    );
    const overflowHiddenCandidates = document.querySelectorAll('div, section, article, p, span, li, td, th, nav, aside, main');
    const heightRiskCandidates = document.querySelectorAll('div, p, span, li, td, article, section');

    return {
      textElements,
      overlapCandidates,
      containerCandidates,
      overflowCandidates,
      buttons,
      links,
      formFields,
      tables,
      cards,
      modals,
      accordions,
      navs,
      tooltips,
      toasts,
      overflowHiddenCandidates,
      heightRiskCandidates,
      baselineOrder,
      baselineClippingMap,
      baselineOverlapMap,
    };
  }

  function captureBaselineOrder() {
    const key = document.querySelectorAll('h1, h2, h3, p, a, button, li');
    const list = [];
    key.forEach((el) => {
      if (!U.isVisible(el)) return;
      if (list.length > 400) return; // cap for performance on very large pages
      const rect = el.getBoundingClientRect();
      list.push({ xpath: U.getXPath(el), top: rect.top + window.scrollY });
    });
    baselineOrder = list;
  }

  function deduplicateIssues(rawIssues) {
    const map = new Map();
    const severityRank = { FAIL: 4, WARNING: 3, MANUAL: 2, PASS: 1 };

    rawIssues.forEach((issue) => {
      // Key by element XPath + category to avoid duplicate reports for the same element
      const key = `${issue.xpath}|${issue.category}`;
      if (!map.has(key)) {
        map.set(key, issue);
      } else {
        const existing = map.get(key);
        if ((severityRank[issue.severity] || 0) > (severityRank[existing.severity] || 0)) {
          map.set(key, issue);
        }
      }
    });

    return Array.from(map.values());
  }

  async function runAnalysis() {
    if (running) return lastIssues;
    running = true;
    try {
      U.clearScreenshotCache();
      const context = buildContext();
      let issues = [];
      global.WCAGDetectors.registry.forEach((detector) => {
        try {
          issues = issues.concat(detector.run(context));
        } catch (e) {
          console.warn(`[SC1.4.12] Detector "${detector.category}" failed:`, e);
        }
      });

      issues = deduplicateIssues(issues);

      // Full-page screenshot + per-issue crops (best effort; failures are
      // non-fatal, the report still works without images).
      await U.captureFullPage();
      issues.forEach((issue) => {
        const color = { FAIL: '#e53935', WARNING: '#fb8c00', PASS: '#43a047', MANUAL: '#8e24aa' }[issue.severity];
        issue.screenshot = U.captureElementFromCache(issue.rect, color);
      });

      lastIssues = issues;
      updateUI();
      return issues;
    } finally {
      running = false;
    }
  }

  function updateUI() {
    if (!global.WCAGSidebar.isMounted()) return;
    const summary = global.WCAGReportUtils.summarize(lastIssues);
    global.WCAGSidebar.renderSummary(summary);
    global.WCAGSidebar.renderIssueList(lastIssues);
  }

  function getState() {
    return {
      issues: lastIssues,
      meta: {
        spacingSettings: global.WCAGSpacing.SETTINGS,
        spacingApplied: global.WCAGSpacing.isApplied(),
      },
    };
  }

  function showMutationBanner() {
    if (!global.WCAGSidebar.isMounted() || mutationBanner) return;
    const list = document.getElementById('wcag-1412-sidebar')?.querySelector('#wcag-1412-list');
    if (!list) return;
    mutationBanner = document.createElement('div');
    mutationBanner.textContent = 'Page content changed \u2013 click "Analyze Current Page" to refresh results.';
    Object.assign(mutationBanner.style, {
      background: '#2a2f42',
      color: '#ffd54f',
      fontSize: '11px',
      padding: '8px 10px',
      borderRadius: '6px',
      marginBottom: '8px',
    });
    list.parentElement.insertBefore(mutationBanner, list);
  }

  function clearMutationBanner() {
    mutationBanner?.remove();
    mutationBanner = null;
  }

  const observer = new MutationObserver(
    U.debounce(() => {
      if (global.WCAGSidebar.isMounted()) U.idle(showMutationBanner);
    }, 800)
  );

  function handleExport(format) {
    const state = getState();
    const map = {
      html: global.WCAGExport.downloadHTML,
      pdf: global.WCAGExport.downloadPDF,
      xlsx: global.WCAGExport.downloadXLSX,
      json: global.WCAGExport.downloadJSON,
      csv: global.WCAGExport.downloadCSV,
    };
    map[format]?.(state);
  }

  function openSidebar() {
    if (global.WCAGSidebar.isMounted()) return;
    global.WCAGSidebar.mount({
      onClose: closeSidebar,
      onAnalyze: () => {
        clearMutationBanner();
        runAnalysis();
      },
      onApplySpacing: () => {
        if (!global.WCAGSpacing.isApplied() && baselineClippingMap.size === 0) captureBaselineState();
        global.WCAGSpacing.apply();
        runAnalysis();
      },
      onRemoveSpacing: () => {
        global.WCAGSpacing.remove();
        global.WCAGHighlighter.clearAll();
      },
      onHighlight: () => global.WCAGHighlighter.highlightAll(lastIssues),
      onClearHighlight: () => global.WCAGHighlighter.clearAll(),
      onIssueClick: (issue) => global.WCAGHighlighter.scrollToAndPulse(issue),
      onIssueHover: (issue) => {
        const target = global.WCAGHighlighter.findElementByXPath(issue.xpath);
        if (target) global.WCAGHighlighter.showTooltip(issue, target.getBoundingClientRect());
      },
      onExport: handleExport,
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: false });
  }

  function closeSidebar() {
    global.WCAGSidebar.unmount();
    global.WCAGHighlighter.clearAll();
    observer.disconnect();
  }

  function toggleSidebar() {
    if (global.WCAGSidebar.isMounted()) closeSidebar();
    else openSidebar();
  }

  // Capture a pristine baseline the first time the page is quiet, so
  // Reading Order & Clipping comparisons have something to compare against even if
  // the user applies spacing before ever opening the sidebar.
  U.idle(() => {
    if (!global.WCAGSpacing.isApplied()) captureBaselineState();
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === 'WCAG_1412_TOGGLE_SIDEBAR') {
      toggleSidebar();
      sendResponse({ ok: true });
    }
    if (message?.type === 'WCAG_1412_GET_STATUS') {
      sendResponse({ sidebarOpen: global.WCAGSidebar.isMounted(), issueCount: lastIssues.length });
    }
    return true;
  });

  global.WCAGContent = { toggleSidebar, runAnalysis };
})(window);
