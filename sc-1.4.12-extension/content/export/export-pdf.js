/**
 * PDF export - built with the bundled jsPDF library (loaded locally, no
 * external requests). Produces a summary page plus a tabular issue list.
 */
(function (global) {
  function downloadPDF(state) {
    const jsPDFCtor = global.jspdf && global.jspdf.jsPDF;
    if (!jsPDFCtor) {
      console.warn('[SC1.4.12] jsPDF not available.');
      return;
    }
    const payload = global.WCAGExport.buildReportPayload(state);
    const doc = new jsPDFCtor({ unit: 'pt', format: 'a4' });
    const marginX = 40;
    let y = 50;

    doc.setFontSize(16);
    doc.text('WCAG 2.1 SC 1.4.12 \u2014 Text Spacing Report', marginX, y);
    y += 20;
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`${payload.pageUrl}`, marginX, y);
    y += 12;
    doc.text(`Generated: ${payload.generatedAt}`, marginX, y);
    y += 20;

    doc.setTextColor(0);
    doc.setFontSize(11);
    const s = payload.summary;
    doc.text(
      `Compliance score: ${s.complianceScore}%   Passed: ${s.passed}   Warnings: ${s.warnings}   Failed: ${s.failed}   Manual: ${s.manual}`,
      marginX,
      y
    );
    y += 24;

    doc.setFontSize(12);
    doc.text('Issues', marginX, y);
    y += 14;
    doc.setFontSize(8.5);

    payload.issues.forEach((issue, idx) => {
      if (y > 780) {
        doc.addPage();
        y = 50;
      }
      doc.setFont(undefined, 'bold');
      doc.text(`${idx + 1}. [${issue.severity}] ${issue.category}`, marginX, y);
      y += 11;
      doc.setFont(undefined, 'normal');
      const desc = doc.splitTextToSize(issue.description, 500);
      doc.text(desc, marginX, y);
      y += desc.length * 10;
      const rec = doc.splitTextToSize(`Fix: ${issue.recommendation}`, 500);
      doc.text(rec, marginX, y);
      y += rec.length * 10;
      doc.setTextColor(120);
      doc.text(`Selector: ${issue.selector}`, marginX, y);
      doc.setTextColor(0);
      y += 16;
    });

    if (payload.manualChecks.length) {
      doc.addPage();
      y = 50;
      doc.setFontSize(12);
      doc.text('Manual Verification Required', marginX, y);
      y += 14;
      doc.setFontSize(9);
      payload.manualChecks.forEach((issue) => {
        if (y > 780) {
          doc.addPage();
          y = 50;
        }
        const line = doc.splitTextToSize(`\u2022 ${issue.category}: ${issue.description}`, 500);
        doc.text(line, marginX, y);
        y += line.length * 11;
      });
    }

    doc.save(`wcag-1.4.12-report-${global.WCAGExportUtils.timestamp()}.pdf`);
  }

  global.WCAGExport = global.WCAGExport || {};
  global.WCAGExport.downloadPDF = downloadPDF;
})(window);
