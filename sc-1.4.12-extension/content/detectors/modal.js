/**
 * Modal Detection
 * Only inspects dialogs/modals that are already open/visible - the
 * extension never opens hidden modals itself, to avoid side effects on the
 * page.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class ModalDetector extends BaseDetector {
    constructor() {
      super('Dialogs');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.modals.forEach((el) => {
        if (!U.isVisible(el)) return;
        const clippedV = el.scrollHeight - el.clientHeight > 2;
        const clippedH = el.scrollWidth - el.clientWidth > 2;
        const style = getComputedStyle(el);
        const hiddenOverflow = ['hidden', 'clip'].includes(style.overflow) || ['hidden', 'clip'].includes(style.overflowY);

        if ((clippedV || clippedH) && hiddenOverflow) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Open modal/dialog content is clipped after spacing is applied.',
              why: 'Modals are frequently given a fixed max-height; increased spacing can push content past that limit and hide it.',
              recommendation: 'Make the modal body scrollable (overflow-y: auto) or size it to content (max-height with auto growth).',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new ModalDetector());
})(window);
