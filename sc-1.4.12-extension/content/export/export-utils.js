/**
 * Shared helpers used by every exporter: compliance summary calculation,
 * and a generic "trigger a local file download" helper (no external
 * servers involved - everything is generated and saved locally).
 */
(function (global) {
  function summarize(issues) {
    const counts = { PASS: 0, WARNING: 0, FAIL: 0, MANUAL: 0 };
    issues.forEach((i) => {
      counts[i.severity] = (counts[i.severity] || 0) + 1;
    });
    const scored = counts.PASS + counts.WARNING + counts.FAIL; // MANUAL excluded from score
    const complianceScore = scored === 0 ? 100 : Math.round((counts.PASS / scored) * 100);
    return {
      total: issues.length,
      passed: counts.PASS,
      warnings: counts.WARNING,
      failed: counts.FAIL,
      manual: counts.MANUAL,
      complianceScore,
    };
  }

  function timestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-');
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function escapeCsv(value) {
    const str = String(value ?? '').replace(/"/g, '""');
    return `"${str}"`;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  global.WCAGReportUtils = { summarize };
  global.WCAGExportUtils = { timestamp, triggerDownload, escapeCsv, escapeHtml };
})(window);
