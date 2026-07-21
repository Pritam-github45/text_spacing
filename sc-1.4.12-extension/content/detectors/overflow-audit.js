/**
 * Overflow Hidden Audit
 * Reports every element using overflow:hidden / overflow:clip /
 * overflow-x:hidden / overflow-y:hidden. Only marked FAIL when content is
 * actually being clipped right now; otherwise WARNING, since hidden
 * overflow is a latent risk even when nothing is currently cut off.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class OverflowAuditDetector extends BaseDetector {
    constructor() {
      super('Overflow Audit');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;
      const seen = new Set();

      context.overflowHiddenCandidates.forEach((el) => {
        if (!U.isVisible(el) || !U.hasMeaningfulText(el) || U.isScreenReaderOnlyOrDecorative(el)) return;
        const xp = U.getXPath(el);
        if (seen.has(xp)) return;
        const baseline = context.baselineClippingMap?.get(xp);
        if (baseline && (baseline.isClipped || baseline.isSR)) return;
        seen.add(xp);

        const style = getComputedStyle(el);
        const usesHidden =
          style.overflow === 'hidden' ||
          style.overflow === 'clip' ||
          style.overflowX === 'hidden' ||
          style.overflowY === 'hidden';
        if (!usesHidden) return;

        const clipped = el.scrollHeight - el.clientHeight > 4 || el.scrollWidth - el.clientWidth > 4;
        if (!clipped) return; // Ignore non-clipping containers to avoid false positive warnings

        issues.push(
          this.makeIssue({
            severity: 'FAIL',
            el,
            description: `Element uses overflow: ${style.overflow !== 'visible' ? style.overflow : `${style.overflowX}/${style.overflowY}`} and is currently clipping text content.`,
            why: 'Hidden overflow on text containers prevents content from being accessed when line-height and paragraph spacing increase.',
            recommendation: 'Allow the container height to adjust automatically (min-height) or set overflow: auto to enable scrolling.',
          })
        );
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new OverflowAuditDetector());
})(window);
