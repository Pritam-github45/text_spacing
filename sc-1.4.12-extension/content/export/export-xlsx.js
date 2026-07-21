/**
 * Excel export - built with the bundled SheetJS (xlsx) library. Produces a
 * Summary sheet and an Issues sheet.
 */
(function (global) {
  function downloadXLSX(state) {
    if (!global.XLSX) {
      console.warn('[SC1.4.12] SheetJS (XLSX) not available.');
      return;
    }
    const payload = global.WCAGExport.buildReportPayload(state);
    const wb = global.XLSX.utils.book_new();

    const summarySheet = global.XLSX.utils.aoa_to_sheet([
      ['WCAG 2.1 SC 1.4.12 \u2014 Text Spacing Report'],
      ['Page URL', payload.pageUrl],
      ['Generated', payload.generatedAt],
      ['Browser', payload.browser],
      [],
      ['Compliance Score (%)', payload.summary.complianceScore],
      ['Passed', payload.summary.passed],
      ['Warnings', payload.summary.warnings],
      ['Failed', payload.summary.failed],
      ['Manual Checks', payload.summary.manual],
      ['Total Issues Logged', payload.summary.total],
    ]);
    global.XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

    const header = [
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
    ];
    const rows = payload.issues.map((issue, idx) => [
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
    ]);
    const issuesSheet = global.XLSX.utils.aoa_to_sheet([header, ...rows]);
    global.XLSX.utils.book_append_sheet(wb, issuesSheet, 'Issues');

    global.XLSX.writeFile(wb, `wcag-1.4.12-report-${global.WCAGExportUtils.timestamp()}.xlsx`);
  }

  global.WCAGExport = global.WCAGExport || {};
  global.WCAGExport.downloadXLSX = downloadXLSX;
})(window);
