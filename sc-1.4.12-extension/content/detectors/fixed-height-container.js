/**
 * Fixed Height Container Detection
 * Finds containers styled with height/max-height/overflow:hidden|clip and
 * checks whether their content now exceeds the box after spacing.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class FixedHeightContainerDetector extends BaseDetector {
    constructor() {
      super('Overflow');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.containerCandidates.forEach((el) => {
        if (!U.isVisible(el) || !U.hasMeaningfulText(el) || U.isScreenReaderOnlyOrDecorative(el)) return;
        const xp = U.getXPath(el);
        const baseline = context.baselineClippingMap?.get(xp);
        if (baseline && (baseline.isClipped || baseline.isSR)) return;

        const style = getComputedStyle(el);
        const hasFixedHeight = style.height !== 'auto' && style.height !== '' || (style.maxHeight !== 'none' && style.maxHeight !== '');
        const clipsOverflow = ['hidden', 'clip'].includes(style.overflow) || ['hidden', 'clip'].includes(style.overflowY);
        if (!hasFixedHeight || !clipsOverflow) return;

        const exceeds = el.scrollHeight - el.clientHeight > 4;
        if (exceeds) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: `Fixed-height container (height: ${style.height}, max-height: ${style.maxHeight}) clips ${el.scrollHeight - el.clientHeight}px of content after spacing.`,
              why: 'A rigid height combined with hidden overflow prevents the container from accommodating the extra vertical space required by increased line-height and paragraph spacing.',
              recommendation: 'Replace a fixed height with min-height, or switch overflow to auto so a scrollbar appears instead of clipping content.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new FixedHeightContainerDetector());
})(window);
