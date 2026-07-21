/**
 * BaseDetector - shared contract for every WCAG 1.4.12 check category.
 * Each concrete detector implements run() and returns an array of issues.
 * All issues follow the same shape so the sidebar/report can render them
 * generically regardless of which detector produced them.
 */
(function (global) {
  const SC_REF = {
    guideline: 'WCAG 2.1',
    criterion: '1.4.12',
    name: 'Text Spacing',
  };

  class BaseDetector {
    constructor(category) {
      this.category = category; // e.g. 'Text Clipping', 'Overlap', ...
      this.issues = [];
    }

    // Convenience factory for a single issue entry.
    makeIssue({
      severity, // 'FAIL' | 'WARNING' | 'PASS' | 'MANUAL'
      el,
      description,
      why,
      recommendation,
      evidence = null,
      extra = {},
    }) {
      const info = global.WCAGUtils.buildElementInfo(el, extra);
      const style = getComputedStyle(el);
      const defaultEvidence = {
        scrollHeight: `${el.scrollHeight}px`,
        clientHeight: `${el.clientHeight}px`,
        computedOverflow: style.overflow !== 'visible' ? style.overflow : `${style.overflowX}/${style.overflowY}`,
      };

      return {
        ...info,
        severity,
        category: this.category,
        description,
        why,
        recommendation,
        evidence: evidence || defaultEvidence,
        wcag: SC_REF,
        screenshot: null, // filled in later once full-page capture exists
      };
    }

    // Concrete detectors override this.
    run(context) {
      return [];
    }
  }

  global.WCAGDetectors = global.WCAGDetectors || { registry: [] };
  global.WCAGDetectors.BaseDetector = BaseDetector;
  global.WCAGDetectors.SC_REF = SC_REF;
  global.WCAGDetectors.register = function register(detectorInstance) {
    global.WCAGDetectors.registry.push(detectorInstance);
  };
})(window);
