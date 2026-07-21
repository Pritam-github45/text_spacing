/**
 * Hidden Text Detection
 * Flags text that becomes clipped/hidden once spacing is applied - via
 * overflow:hidden/clip, clip-path, or fixed/max height containers whose
 * content now exceeds the visible box (scrollHeight > clientHeight, or
 * scrollWidth > clientWidth).
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class HiddenTextDetector extends BaseDetector {
    constructor() {
      super('Text Clipping');
    }

    run(context) {
      const issues = [];
      const candidates = context.textElements;
      const U = global.WCAGUtils;

      candidates.forEach((el) => {
        if (!U.isVisible(el) || !U.hasMeaningfulText(el) || U.isScreenReaderOnlyOrDecorative(el)) return;

        const xp = U.getXPath(el);
        const baseline = context.baselineClippingMap?.get(xp);
        if (baseline && (baseline.isClipped || baseline.isSR)) return; // Was already clipped/hidden before spacing was applied

        const style = getComputedStyle(el);
        const hasClipPath = style.clipPath && style.clipPath !== 'none';
        const overflowHidden = ['hidden', 'clip'].includes(style.overflow) ||
          ['hidden', 'clip'].includes(style.overflowY) ||
          ['hidden', 'clip'].includes(style.overflowX);

        const vClipped = el.scrollHeight - el.clientHeight > 4;
        const hClipped = el.scrollWidth - el.clientWidth > 4;

        if (hasClipPath && (vClipped || hClipped)) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Text is clipped by a CSS clip-path after text spacing is applied.',
              why: 'SC 1.4.12 requires no loss of content when text spacing properties are increased; clip-path is hiding part of the text.',
              recommendation: 'Remove or relax the clip-path, or ensure the clipped region grows with content (e.g. use overflow: visible / auto instead).',
            })
          );
          return;
        }

        if (overflowHidden && (vClipped || hClipped)) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: `Text overflows its container (scrollHeight ${el.scrollHeight}px vs clientHeight ${el.clientHeight}px${hClipped ? `, scrollWidth ${el.scrollWidth}px vs clientWidth ${el.clientWidth}px` : ''}) and is hidden by overflow: ${style.overflow}.`,
              why: 'Increased line-height, letter-spacing, word-spacing, or paragraph spacing has caused text to exceed a fixed-size container that hides overflow, resulting in loss of content.',
              recommendation: 'Allow the container to grow (height: auto / min-height) or switch to overflow: auto so the content remains reachable.',
              extra: { computedOverflow: style.overflow },
            })
          );
        } else if (overflowHidden) {
          // Overflow hidden present but not currently causing clipping - flagged
          // at WARNING level by the dedicated Overflow Audit detector instead,
          // to avoid double-counting FAIL here.
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new HiddenTextDetector());
})(window);
