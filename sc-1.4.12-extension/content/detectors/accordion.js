/**
 * Accordion Detection
 * Only inspects accordions that are already expanded (aria-expanded="true"
 * or <details open>) for hidden/clipped content after spacing.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class AccordionDetector extends BaseDetector {
    constructor() {
      super('Accordions');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.accordions.forEach((el) => {
        if (!U.isVisible(el)) return;
        const clipped = el.scrollHeight - el.clientHeight > 2;
        const style = getComputedStyle(el);
        const hiddenOverflow = ['hidden', 'clip'].includes(style.overflow) || ['hidden', 'clip'].includes(style.overflowY);

        if (clipped && hiddenOverflow) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Expanded accordion panel content is clipped after spacing is applied.',
              why: 'Accordion panels are often given transition-based max-height values that do not account for larger text spacing.',
              recommendation: 'Use max-height: none or auto-height transitions (e.g. grid-template-rows animation) instead of a fixed pixel max-height.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new AccordionDetector());
})(window);
