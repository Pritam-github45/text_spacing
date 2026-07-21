/**
 * Card Layout Detection
 * Heuristically identifies card/panel/widget containers (by common class
 * names and role usage) and checks for content clipping or hidden text.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class CardLayoutDetector extends BaseDetector {
    constructor() {
      super('Cards');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.cards.forEach((el) => {
        if (!U.isVisible(el)) return;
        const style = getComputedStyle(el);
        const hiddenOverflow = ['hidden', 'clip'].includes(style.overflow) || ['hidden', 'clip'].includes(style.overflowY);
        const clipped = el.scrollHeight - el.clientHeight > 2;

        if (hiddenOverflow && clipped) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Card/panel content is clipped after spacing is applied.',
              why: 'A fixed-height card with hidden overflow cannot accommodate the extra vertical space text spacing requires.',
              recommendation: 'Let the card grow with its content (min-height instead of height), or allow internal scrolling.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new CardLayoutDetector());
})(window);
