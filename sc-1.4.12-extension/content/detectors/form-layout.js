/**
 * Form Layout Detection
 * Inspects labels, inputs, textareas, selects, checkboxes and radios for
 * overlapping labels, inputs pushed out of view, or clipped validation
 * messages after spacing is applied.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class FormLayoutDetector extends BaseDetector {
    constructor() {
      super('Forms');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.formFields.forEach((el) => {
        if (!U.isVisible(el)) return;

        // Locate an associated label, if any.
        let label = null;
        if (el.id) label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (!label) label = el.closest('label');

        if (label && U.isVisible(label)) {
          const labelRect = label.getBoundingClientRect();
          const fieldRect = el.getBoundingClientRect();
          if (U.rectsIntersect(labelRect, fieldRect) && !label.contains(el)) {
            issues.push(
              this.makeIssue({
                severity: 'FAIL',
                el,
                description: 'Field overlaps with its associated label after spacing is applied.',
                why: 'Overlapping labels and fields can make it impossible to tell which label describes which field.',
                recommendation: 'Use a flex/grid layout with a gap so labels and fields stack or space out instead of overlapping.',
              })
            );
          }
        }

        // Validation / helper message often immediately follows the field.
        const helper = el.nextElementSibling;
        if (
          helper &&
          U.isVisible(helper) &&
          /error|invalid|help|hint|message/i.test(helper.className || '')
        ) {
          const clipped = helper.scrollHeight - helper.clientHeight > 2 || helper.scrollWidth - helper.clientWidth > 2;
          const hiddenOverflow = ['hidden', 'clip'].includes(getComputedStyle(helper).overflow);
          if (clipped && hiddenOverflow) {
            issues.push(
              this.makeIssue({
                severity: 'FAIL',
                el: helper,
                description: 'Validation/helper message text is clipped after spacing is applied.',
                why: 'Clipped validation messages hide guidance the user needs to complete the form correctly.',
                recommendation: 'Let helper/error text wrap onto additional lines rather than clipping it.',
              })
            );
          }
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new FormLayoutDetector());
})(window);
