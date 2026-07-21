/**
 * CSV export - one row per issue, flattened for spreadsheet use.
 */
(function (global) {
  const COLUMNS = [
    'Issue #',
    'Severity',
    'Category',
    'Tag',
    'Element ID',
    'Class',
    'Accessible Name',
    'Visible Text',
    'XPath',
    'CSS Selector',
    'Description',
    'Why it violates WCAG',
    'Recommendation',
    'WCAG Criterion',
  ];

  function toCSV(state) {
    const { issues } = state;
    const esc = global.WCAGExportUtils.escapeCsv;
    const rows = [COLUMNS.map(esc).join(',')];
    issues.forEach((issue, idx) => {
      rows.push(
        [
          idx + 1,
          issue.severity,
          issue.category,
          issue.tagName,
          issue.elementId,
          issue.className,
          issue.accessibleName,
          issue.visibleText,
          issue.xpath,
          issue.selector,
          issue.description,
          issue.why,
          issue.recommendation,
          `${issue.wcag.guideline} SC ${issue.wcag.criterion} (${issue.wcag.name})`,
        ]
          .map(esc)
          .join(',')
      );
    });
    return rows.join('\r\n');
  }

  function downloadCSV(state) {
    const blob = new Blob([toCSV(state)], { type: 'text/csv;charset=utf-8;' });
    global.WCAGExportUtils.triggerDownload(blob, `wcag-1.4.12-report-${global.WCAGExportUtils.timestamp()}.csv`);
  }

  global.WCAGExport = global.WCAGExport || {};
  global.WCAGExport.toCSV = toCSV;
  global.WCAGExport.downloadCSV = downloadCSV;
})(window);
