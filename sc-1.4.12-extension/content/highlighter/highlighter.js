/**
 * Highlighter
 * Draws colored outlines directly on the page for FAIL/WARNING/PASS
 * elements, without permanently modifying the page (uses a positioned
 * overlay layer, not inline styles on the target elements themselves).
 * All overlays live under one root node that can be cleared in one call.
 */
(function (global) {
  const COLORS = { FAIL: '#e53935', WARNING: '#fb8c00', PASS: '#43a047', MANUAL: '#8e24aa' };
  let rootLayer = null;
  let hoverTooltip = null;
  const boxByIssueId = new Map();

  function ensureLayer() {
    if (rootLayer && rootLayer.isConnected) return rootLayer;
    rootLayer = document.createElement('div');
    rootLayer.id = 'wcag-1412-highlight-layer';
    rootLayer.setAttribute('data-wcag-extension', 'true');
    Object.assign(rootLayer.style, {
      position: 'absolute',
      top: '0',
      left: '0',
      width: '0',
      height: '0',
      zIndex: '2147483000',
      pointerEvents: 'none',
    });
    document.documentElement.appendChild(rootLayer);
    return rootLayer;
  }

  function findElementByXPath(xpath) {
    try {
      return document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null)
        .singleNodeValue;
    } catch (e) {
      return null;
    }
  }

  function drawBox(issue) {
    const el = findElementByXPath(issue.xpath);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const layer = ensureLayer();

    const box = document.createElement('div');
    box.className = 'wcag-1412-box';
    box.dataset.issueId = issue.id;
    Object.assign(box.style, {
      position: 'absolute',
      top: `${rect.top + window.scrollY}px`,
      left: `${rect.left + window.scrollX}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      border: `2px solid ${COLORS[issue.severity] || COLORS.WARNING}`,
      borderRadius: '3px',
      boxShadow: `0 0 0 1px rgba(0,0,0,0.15)`,
      pointerEvents: 'none',
      transition: 'outline-color 0.2s ease',
    });
    layer.appendChild(box);
    boxByIssueId.set(issue.id, box);
  }

  function highlightAll(issues) {
    clearAll();
    issues.forEach(drawBox);
  }

  function clearAll() {
    if (rootLayer) rootLayer.innerHTML = '';
    boxByIssueId.clear();
    hideTooltip();
  }

  function showTooltip(issue, anchorRect) {
    hideTooltip();
    hoverTooltip = document.createElement('div');
    hoverTooltip.id = 'wcag-1412-tooltip';
    hoverTooltip.setAttribute('data-wcag-extension', 'true');

    let evidenceHtml = '';
    if (issue.evidence) {
      evidenceHtml = `
        <div style="margin-top: 6px; padding: 4px 6px; background: rgba(255,255,255,0.08); border-radius: 4px; font-size: 11px; color: #ffd54f;">
          <strong>Evidence:</strong> ${Object.entries(issue.evidence).map(([k, v]) => `${k}: ${v}`).join(' | ')}
        </div>
      `;
    }

    hoverTooltip.innerHTML = `
      <strong>${issue.severity} \u2014 ${issue.category}</strong>
      <p>${issue.description}</p>
      ${evidenceHtml}
      <p class="wcag-1412-tip-reco" style="margin-top: 6px;"><em>Fix:</em> ${issue.recommendation}</p>
    `;
    Object.assign(hoverTooltip.style, {
      position: 'absolute',
      top: `${anchorRect.top + window.scrollY - 10}px`,
      left: `${anchorRect.left + window.scrollX}px`,
      transform: 'translateY(-100%)',
      maxWidth: '350px',
      background: '#1f2430',
      color: '#fff',
      padding: '10px 12px',
      borderRadius: '6px',
      fontSize: '12px',
      lineHeight: '1.4',
      zIndex: '2147483001',
      boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
      border: '1px solid #363c53',
      pointerEvents: 'none',
    });
    ensureLayer().appendChild(hoverTooltip);
  }

  function hideTooltip() {
    if (hoverTooltip && hoverTooltip.isConnected) hoverTooltip.remove();
    hoverTooltip = null;
  }

  function scrollToAndPulse(issue) {
    const el = findElementByXPath(issue.xpath);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Draw highlight box on demand if it doesn't exist yet
    let box = boxByIssueId.get(issue.id);
    if (!box) {
      drawBox(issue);
      box = boxByIssueId.get(issue.id);
    }

    if (box) {
      box.style.outline = `4px solid ${COLORS[issue.severity] || COLORS.WARNING}`;
      box.style.outlineOffset = '2px';
      box.animate(
        [
          { boxShadow: `0 0 0 0 ${COLORS[issue.severity] || COLORS.WARNING}aa` },
          { boxShadow: `0 0 0 12px ${COLORS[issue.severity] || COLORS.WARNING}00` },
        ],
        { duration: 900, iterations: 2 }
      );
      setTimeout(() => {
        showTooltip(issue, el.getBoundingClientRect());
        setTimeout(hideTooltip, 4000);
      }, 400);
    }
  }

  global.WCAGHighlighter = {
    highlightAll,
    clearAll,
    scrollToAndPulse,
    showTooltip,
    hideTooltip,
    findElementByXPath,
  };
})(window);
