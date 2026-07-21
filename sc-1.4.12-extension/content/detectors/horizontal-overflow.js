/**
 * Horizontal Overflow Detection
 * Checks whether spacing introduces a horizontal scrollbar at the page
 * level, and flags individual elements that now extend past the viewport.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class HorizontalOverflowDetector extends BaseDetector {
    constructor() {
      super('Overflow');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;
      const docWidth = document.documentElement.scrollWidth;
      const viewportWidth = window.innerWidth;

      if (docWidth - viewportWidth > 2) {
        issues.push({
          id: U.nextId(),
          tagName: 'html',
          elementId: '',
          className: '',
          xpath: '/html[1]',
          selector: 'html',
          accessibleName: '',
          visibleText: '',
          rect: U.rectToObj(document.documentElement.getBoundingClientRect()),
          location: { pageX: 0, pageY: 0 },
          severity: 'FAIL',
          category: 'Overflow',
          description: `Page introduces a horizontal scrollbar: document width ${docWidth}px exceeds viewport width ${viewportWidth}px.`,
          why: 'Text spacing should reflow vertically, not force horizontal scrolling, which many users cannot easily perform and which can hide content.',
          recommendation: 'Ensure fixed-width elements use max-width: 100% and that flex/grid containers allow wrapping.',
          wcag: global.WCAGDetectors.SC_REF,
          screenshot: null,
        });
      }

      context.overflowCandidates.forEach((el) => {
        if (!U.isVisible(el)) return;
        const rect = el.getBoundingClientRect();
        if (rect.right - viewportWidth > 4) {
          issues.push(
            this.makeIssue({
              severity: 'WARNING',
              el,
              description: `Element extends ${Math.round(rect.right - viewportWidth)}px past the right edge of the viewport.`,
              why: 'Increased word/letter spacing has widened this element beyond the viewport, which can force horizontal scrolling to read it.',
              recommendation: 'Apply max-width: 100% / word-wrap and confirm the element is inside a responsive flex/grid container.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new HorizontalOverflowDetector());
})(window);
