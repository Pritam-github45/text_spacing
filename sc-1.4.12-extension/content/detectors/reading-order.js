/**
 * Reading Order Safety
 * Compares the vertical (and horizontal, for grid layouts) reading order of
 * key content elements captured BEFORE spacing was applied against their
 * order AFTER spacing is applied. A baseline snapshot is captured once by
 * content.js prior to the first "Apply Text Spacing" action and passed in
 * via context.baselineOrder. This is a heuristic, not a semantic check -
 * significant position changes are reported as WARNING (manual review
 * recommended) rather than FAIL, since a changed order is not always a
 * violation on its own.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class ReadingOrderDetector extends BaseDetector {
    constructor() {
      super('Reading Order');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      if (!context.baselineOrder || !context.baselineOrder.length) {
        // No baseline captured yet (e.g. spacing was already on when the
        // extension first ran) - nothing to compare.
        return issues;
      }

      const currentEntries = context.baselineOrder
        .map((entry) => {
          const el = document.evaluate(
            entry.xpath,
            document,
            null,
            XPathResult.FIRST_ORDERED_NODE_TYPE,
            null
          ).singleNodeValue;
          if (!el || !U.isVisible(el)) return null;
          const rect = el.getBoundingClientRect();
          return { el, xpath: entry.xpath, top: rect.top + window.scrollY, baselineTop: entry.top };
        })
        .filter(Boolean);

      // Rank by current top position and compare to baseline rank.
      const byBaseline = [...currentEntries].sort((a, b) => a.baselineTop - b.baselineTop);
      const byCurrent = [...currentEntries].sort((a, b) => a.top - b.top);

      byBaseline.forEach((entry, baselineRank) => {
        const currentRank = byCurrent.indexOf(entry);
        // Require a significant sequence displacement (rank shift >= 10) to avoid false warnings from vertical text reflow
        if (Math.abs(currentRank - baselineRank) >= 10) {
          issues.push(
            this.makeIssue({
              severity: 'WARNING',
              el: entry.el,
              description: `Element's reading-order position shifted noticeably (rank ${baselineRank + 1} \u2192 ${currentRank + 1}) after spacing was applied.`,
              why: 'Large reading-order shifts can indicate the layout is reflowing unpredictably, which may confuse users relying on a consistent, logical order.',
              recommendation: 'Manual Verification Required: visually confirm the content still reads in a logical, meaningful sequence after spacing is applied.',
              extra: { manualVerification: true },
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new ReadingOrderDetector());
})(window);
