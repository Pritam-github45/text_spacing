/**
 * CSS Height Restriction Audit
 * Finds elements using height/max-height, line-clamp/-webkit-line-clamp, or
 * text-overflow: ellipsis - all of which are potential risks for SC 1.4.12
 * even before checking whether they are clipping right now.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class HeightRestrictionAuditDetector extends BaseDetector {
    constructor() {
      super('Height Restriction Audit');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;
      const seen = new Set();

      context.heightRiskCandidates.forEach((el) => {
        if (!U.isVisible(el) || !U.hasMeaningfulText(el) || U.isScreenReaderOnlyOrDecorative(el)) return;
        const xp = U.getXPath(el);
        if (seen.has(xp)) return;
        const baseline = context.baselineClippingMap?.get(xp);
        if (baseline && (baseline.isClipped || baseline.isSR)) return;

        const style = getComputedStyle(el);
        const lineClamp = style.webkitLineClamp && style.webkitLineClamp !== 'none';
        const ellipsis = style.textOverflow === 'ellipsis';
        const fixedHeight = style.height !== 'auto' && style.height !== '';
        const maxHeight = style.maxHeight !== 'none' && style.maxHeight !== '';
        const overflowHidden = ['hidden', 'clip'].includes(style.overflow) || ['hidden', 'clip'].includes(style.overflowY);

        if (!lineClamp && !ellipsis && !fixedHeight && !maxHeight) return;

        const clipped = (el.scrollHeight - el.clientHeight > 4 || el.scrollWidth - el.clientWidth > 4) && overflowHidden;
        
        // Skip elements with fixed height that comfortably fit text without truncation/clipping
        if (!clipped && !lineClamp && !ellipsis) return;
        seen.add(xp);

        const risks = [];
        if (lineClamp) risks.push('-webkit-line-clamp');
        if (ellipsis) risks.push('text-overflow: ellipsis');
        if (fixedHeight) risks.push(`height: ${style.height}`);
        if (maxHeight) risks.push(`max-height: ${style.maxHeight}`);

        const severity = clipped ? 'FAIL' : 'MANUAL';

        issues.push(
          this.makeIssue({
            severity,
            el,
            description: `Uses ${risks.join(', ')}${clipped ? ' and is currently truncating/clipping content' : ' (requires visual verification)'}.`,
            why: 'Line-clamping, ellipsis truncation, and fixed/max-height cause text content loss when line-height and paragraph spacing increase.',
            recommendation: 'Remove fixed-height restrictions or line-clamp/ellipsis, or visually confirm all content remains reachable.',
            evidence: {
              scrollHeight: `${el.scrollHeight}px`,
              clientHeight: `${el.clientHeight}px`,
              computedOverflow: style.overflow,
            },
            extra: { manualVerification: !clipped },
          })
        );
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new HeightRestrictionAuditDetector());
})(window);
