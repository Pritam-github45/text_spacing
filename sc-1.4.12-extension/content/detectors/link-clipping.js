/**
 * Link Clipping Detection
 * Inspects <a> and role="link" elements for hidden or clipped text after
 * spacing is applied.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class LinkClippingDetector extends BaseDetector {
    constructor() {
      super('Text Clipping');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.links.forEach((el) => {
        if (!U.isVisible(el)) return;
        const style = getComputedStyle(el);
        const clipped = el.scrollWidth - el.clientWidth > 2 || el.scrollHeight - el.clientHeight > 2;
        const hiddenOverflow = ['hidden', 'clip'].includes(style.overflow);

        if (clipped && hiddenOverflow) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Link text is clipped by its container after spacing is applied.',
              why: 'Part of the link\u2019s accessible name/visible text is no longer visible, which is a loss of content under SC 1.4.12.',
              recommendation: 'Allow the link\u2019s container to expand (auto width/height) instead of clipping.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new LinkClippingDetector());
})(window);
