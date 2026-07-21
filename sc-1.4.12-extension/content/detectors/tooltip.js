/**
 * Tooltip Detection
 * Only inspects tooltips that are already visible on the page.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class TooltipDetector extends BaseDetector {
    constructor() {
      super('Tooltips');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.tooltips.forEach((el) => {
        if (!U.isVisible(el)) return;
        const clipped = el.scrollHeight - el.clientHeight > 2 || el.scrollWidth - el.clientWidth > 2;
        const style = getComputedStyle(el);
        const hiddenOverflow = ['hidden', 'clip'].includes(style.overflow);

        if (clipped && hiddenOverflow) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Visible tooltip content is clipped after spacing is applied.',
              why: 'Tooltips are commonly sized to a fixed box; extra text spacing can push part of the message out of view.',
              recommendation: 'Size tooltips to content (auto width/height with a max-width) rather than a fixed box.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new TooltipDetector());
})(window);
