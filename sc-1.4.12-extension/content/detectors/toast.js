/**
 * Toast / Alert Detection
 * Inspects visible alerts, success messages, and notifications for hidden
 * or clipped text after spacing.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class ToastDetector extends BaseDetector {
    constructor() {
      super('Alerts');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.toasts.forEach((el) => {
        if (!U.isVisible(el)) return;
        const clipped = el.scrollHeight - el.clientHeight > 2 || el.scrollWidth - el.clientWidth > 2;
        const style = getComputedStyle(el);
        const hiddenOverflow = ['hidden', 'clip'].includes(style.overflow);

        if (clipped && hiddenOverflow) {
          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el,
              description: 'Alert/notification content is clipped after spacing is applied.',
              why: 'Toast/alert components are frequently given a fixed height for animation purposes, which can hide part of the message once spacing increases.',
              recommendation: 'Let the alert box grow to fit its content, or use overflow: auto for long messages.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new ToastDetector());
})(window);
