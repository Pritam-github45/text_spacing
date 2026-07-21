/**
 * HTML export - a polished, self-contained standalone report (inline CSS,
 * embedded screenshots as data URLs) that opens in any browser.
 */
(function (global) {
  function severityColor(sev) {
    return { FAIL: '#e53935', WARNING: '#fb8c00', PASS: '#43a047', MANUAL: '#8e24aa' }[sev] || '#999';
  }

  function issueRow(issue, idx) {
    const esc = global.WCAGExportUtils.escapeHtml;
    return `
      <tr>
        <td>${idx + 1}</td>
        <td><span class="badge" style="background:${severityColor(issue.severity)}">${issue.severity}</span></td>
        <td>${esc(issue.category)}</td>
        <td><code>${esc(issue.tagName)}${issue.elementId ? '#' + esc(issue.elementId) : ''}</code></td>
        <td>${esc(issue.description)}</td>
        <td>${esc(issue.recommendation)}</td>
        <td><code>${esc(issue.selector)}</code></td>
        <td>${issue.screenshot ? `<img src="${issue.screenshot}" class="thumb" alt="Element screenshot"/>` : '\u2014'}</td>
      </tr>`;
  }

  function toHTML(state) {
    const payload = global.WCAGExport.buildReportPayload(state);
    const esc = global.WCAGExportUtils.escapeHtml;
    const { summary } = payload;

    const manualRows = payload.manualChecks
      .map(
        (i) => `<li><strong>${esc(i.category)}:</strong> ${esc(i.description)} \u2014 ${esc(i.recommendation)}</li>`
      )
      .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>WCAG 2.1 SC 1.4.12 Text Spacing Report</title>
<style>
  body { font-family: -apple-system, Segoe UI, Roboto, Arial, sans-serif; margin: 0; padding: 32px; color: #1f2430; background:#f7f8fa; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .meta { color: #666; font-size: 13px; margin-bottom: 24px; }
  .summary { display: flex; gap: 16px; margin-bottom: 28px; flex-wrap: wrap; }
  .card { background: #fff; border-radius: 10px; padding: 16px 20px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); min-width: 120px; }
  .card .num { font-size: 26px; font-weight: 700; }
  .card.score .num { color: #2e7d32; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
  th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 13px; vertical-align: top; }
  th { background: #1f2430; color: #fff; position: sticky; top: 0; }
  .badge { color: #fff; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
  code { background: #f1f1f4; padding: 1px 4px; border-radius: 3px; font-size: 12px; }
  .thumb { max-width: 140px; max-height: 90px; border-radius: 4px; border: 1px solid #ddd; }
  .manual { background: #fff; border-radius: 10px; padding: 16px 20px; margin-top: 24px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
  .manual li { margin-bottom: 6px; font-size: 13px; }
</style>
</head>
<body>
  <h1>WCAG 2.1 Success Criterion 1.4.12 \u2014 Text Spacing Report</h1>
  <div class="meta">
    ${esc(payload.pageUrl)} &middot; generated ${esc(payload.generatedAt)}<br/>
    Spacing applied: line-height 1.5, paragraph spacing 2em, letter-spacing 0.12em, word-spacing 0.16em
  </div>

  <div class="summary">
    <div class="card score"><div class="num">${summary.complianceScore}%</div><div>Compliance score</div></div>
    <div class="card"><div class="num">${summary.passed}</div><div>Passed</div></div>
    <div class="card"><div class="num">${summary.warnings}</div><div>Warnings</div></div>
    <div class="card"><div class="num">${summary.failed}</div><div>Failed</div></div>
    <div class="card"><div class="num">${summary.manual}</div><div>Manual checks</div></div>
  </div>

  <table>
    <thead><tr><th>#</th><th>Severity</th><th>Category</th><th>Element</th><th>Issue</th><th>Recommendation</th><th>Selector</th><th>Screenshot</th></tr></thead>
    <tbody>
      ${payload.issues.map(issueRow).join('')}
    </tbody>
  </table>

  <div class="manual">
    <h2>Manual Verification Required</h2>
    <p>These cases cannot be reliably automated and require a human reviewer:</p>
    <ul>${manualRows || '<li>None flagged for this page.</li>'}</ul>
  </div>
</body>
</html>`;
  }

  function downloadHTML(state) {
    const blob = new Blob([toHTML(state)], { type: 'text/html;charset=utf-8;' });
    global.WCAGExportUtils.triggerDownload(blob, `wcag-1.4.12-report-${global.WCAGExportUtils.timestamp()}.html`);
  }

  global.WCAGExport = global.WCAGExport || {};
  global.WCAGExport.toHTML = toHTML;
  global.WCAGExport.downloadHTML = downloadHTML;
})(window);
