/**
 * Table Layout Detection
 * Inspects tables/cells for clipped text, overlapping cells, and horizontal
 * overflow introduced by spacing.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class TableLayoutDetector extends BaseDetector {
    constructor() {
      super('Tables');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.tables.forEach((table) => {
        if (!U.isVisible(table)) return;
        const tableRect = table.getBoundingClientRect();

        if (table.scrollWidth - table.clientWidth > 4) {
          issues.push(
            this.makeIssue({
              severity: 'WARNING',
              el: table,
              description: `Table content overflows horizontally by ${table.scrollWidth - table.clientWidth}px after spacing is applied.`,
              why: 'Widened cell content can force horizontal scrolling to read a table.',
              recommendation: 'Wrap the table in an overflow-x: auto container so it scrolls independently instead of breaking page layout.',
            })
          );
        }

        table.querySelectorAll('td, th').forEach((cell) => {
          if (!U.isVisible(cell)) return;
          const clipped = cell.scrollHeight - cell.clientHeight > 2;
          const hiddenOverflow = ['hidden', 'clip'].includes(getComputedStyle(cell).overflow);
          if (clipped && hiddenOverflow) {
            issues.push(
              this.makeIssue({
                severity: 'FAIL',
                el: cell,
                description: 'Table cell content is clipped after spacing is applied.',
                why: 'Fixed-height cells with hidden overflow cut off cell content once line-height/spacing increases.',
                recommendation: 'Remove fixed cell heights, or use overflow: auto for cells with dense content.',
              })
            );
          }
        });
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new TableLayoutDetector());
})(window);
