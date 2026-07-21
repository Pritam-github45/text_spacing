/**
 * Button Content Clipping
 * Inspects buttons and button-like controls for text clipping, overflow,
 * ellipsis truncation, hidden text, or overlap with sibling content.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class ButtonClippingDetector extends BaseDetector {
    constructor() {
      super('Buttons');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.buttons.forEach((el) => {
        if (!U.isVisible(el)) return;
        const style = getComputedStyle(el);
        const clipped = el.scrollWidth - el.clientWidth > 2 || el.scrollHeight - el.clientHeight > 2;
        const usesEllipsis = style.textOverflow === 'ellipsis' && style.overflow !== 'visible';

        if (clipped && usesEllipsis) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Button label is truncated with an ellipsis after spacing is applied.',
              why: 'Truncated button text can hide part of the accessible name/label, violating the no-loss-of-content requirement of SC 1.4.12.',
              recommendation: 'Let the button grow (min-width/auto height, white-space: normal) instead of truncating its label.',
            })
          );
        } else if (clipped) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Button content is clipped and no longer fully visible after spacing is applied.',
              why: 'A fixed-size button cannot accommodate the additional line-height/word-spacing required by SC 1.4.12.',
              recommendation: 'Use padding + auto sizing rather than a fixed width/height for button controls.',
            })
          );
        } else if (['hidden', 'clip'].includes(style.overflow)) {
          issues.push(
            this.makeIssue({
              severity: 'WARNING',
              el,
              description: 'Button has overflow: hidden; currently not clipping content, but should be re-checked as content changes.',
              why: 'Hidden overflow on interactive controls is a latent risk for future content or longer translations.',
              recommendation: 'Prefer overflow: visible or auto-sizing controls for buttons.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new ButtonClippingDetector());
})(window);
