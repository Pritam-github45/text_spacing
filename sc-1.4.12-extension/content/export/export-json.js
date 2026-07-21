/**
 * JSON export - the canonical machine-readable report format that other
 * exporters (CSV/HTML) also derive their data shape from.
 */
(function (global) {
  function buildReportPayload(state) {
    const { issues, meta } = state;
    const summary = global.WCAGReportUtils.summarize(issues);
    return {
      tool: 'WCAG 1.4.12 Text Spacing Auditor',
      wcag: global.WCAGDetectors.SC_REF,
      generatedAt: new Date().toISOString(),
      pageUrl: location.href,
      pageTitle: document.title,
      browser: navigator.userAgent,
      spacingSettings: meta.spacingSettings,
      summary,
      manualChecks: issues.filter((i) => i.extra?.manualVerification || i.severity === 'MANUAL'),
      issues,
    };
  }

  function toJSON(state) {
    return JSON.stringify(buildReportPayload(state), null, 2);
  }

  function downloadJSON(state) {
    const blob = new Blob([toJSON(state)], { type: 'application/json' });
    global.WCAGExportUtils.triggerDownload(blob, `wcag-1.4.12-report-${global.WCAGExportUtils.timestamp()}.json`);
  }

  global.WCAGExport = global.WCAGExport || {};
  global.WCAGExport.buildReportPayload = buildReportPayload;
  global.WCAGExport.toJSON = toJSON;
  global.WCAGExport.downloadJSON = downloadJSON;
})(window);
