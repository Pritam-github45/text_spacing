/**
 * Sidebar
 * A dockable panel injected into the page (not a browser side panel), which
 * resizes the page similar to Chrome DevTools by shrinking <html>'s width
 * rather than overlaying content. Owns no analysis logic itself - it only
 * renders state handed to it and forwards user actions via callbacks.
 */
(function (global) {
  let DEFAULT_WIDTH = parseInt(localStorage.getItem('wcag-1412-sidebar-width'), 10) || 450;
  let currentWidth = Math.max(360, Math.min(DEFAULT_WIDTH, window.innerWidth - 100));
  let root = null;
  let handlers = {};
  let currentIssues = [];
  let currentFilter = { severity: 'ALL', category: 'ALL', search: '' };
  let isDragging = false;

  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    });
    children.forEach((c) => c && node.appendChild(c));
    return node;
  }

  function mount(initialHandlers) {
    handlers = initialHandlers;
    if (root) return;

    document.documentElement.classList.add('wcag-1412-page-shifted');
    setSidebarWidth(currentWidth);

    root = el('div', { id: 'wcag-1412-sidebar', 'data-wcag-extension': 'true' });
    root.innerHTML = template();
    document.documentElement.appendChild(root);

    bindResizerEvents();
    bindStaticEvents();
    renderSummary({ total: 0, passed: 0, warnings: 0, failed: 0, manual: 0, complianceScore: 100 });
    renderIssueList([]);
  }

  function unmount() {
    if (root) root.remove();
    root = null;
    document.documentElement.classList.remove('wcag-1412-page-shifted');
  }

  function setSidebarWidth(width) {
    currentWidth = Math.max(360, Math.min(width, Math.round(window.innerWidth * 0.85)));
    document.documentElement.style.setProperty('--wcag-1412-sidebar-width', `${currentWidth}px`);
  }

  function bindResizerEvents() {
    const resizer = root.querySelector('#wcag-1412-resizer');
    if (!resizer) return;

    const onMouseMove = (e) => {
      if (!isDragging) return;
      const newWidth = window.innerWidth - e.clientX;
      setSidebarWidth(newWidth);
    };

    const onMouseUp = () => {
      if (!isDragging) return;
      isDragging = false;
      resizer.classList.remove('dragging');
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      localStorage.setItem('wcag-1412-sidebar-width', currentWidth.toString());
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    resizer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      isDragging = true;
      resizer.classList.add('dragging');
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'ew-resize';
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    });
  }

  function template() {
    return `
      <div class="wcag-1412-resizer" id="wcag-1412-resizer" title="Drag to resize sidebar width"></div>

      <div class="wcag-1412-header">
        <div class="wcag-1412-title">
          <span class="wcag-1412-logo">\u25C9</span>
          <div>
            <div class="wcag-1412-h1">Text Spacing Auditor</div>
            <div class="wcag-1412-h2">WCAG 2.1 \u00b7 SC 1.4.12</div>
          </div>
        </div>
        <button class="wcag-1412-close" id="wcag-1412-close" title="Close sidebar">\u2715</button>
      </div>

      <div class="wcag-1412-toolbar">
        <button id="wcag-1412-analyze" class="wcag-1412-btn primary">Analyze Current Page</button>
        <div class="wcag-1412-toolbar-row">
          <button id="wcag-1412-apply-spacing" class="wcag-1412-btn">Apply Spacing</button>
          <button id="wcag-1412-remove-spacing" class="wcag-1412-btn ghost">Remove</button>
          <button id="wcag-1412-highlight" class="wcag-1412-btn ghost">Highlight</button>
          <button id="wcag-1412-clear-highlight" class="wcag-1412-btn ghost">Clear</button>
        </div>
      </div>

      <div class="wcag-1412-summary">
        <div class="wcag-1412-score-badge" id="wcag-1412-score-badge">100%</div>
        <div class="wcag-1412-stat-grid">
          <div class="wcag-1412-stat pass"><span id="wcag-1412-count-pass">0</span><label>Pass</label></div>
          <div class="wcag-1412-stat warn"><span id="wcag-1412-count-warn">0</span><label>Warn</label></div>
          <div class="wcag-1412-stat fail"><span id="wcag-1412-count-fail">0</span><label>Fail</label></div>
          <div class="wcag-1412-stat manual"><span id="wcag-1412-count-manual">0</span><label>Manual</label></div>
        </div>
      </div>

      <div class="wcag-1412-controls-wrapper">
        <div class="wcag-1412-search-row">
          <input type="text" id="wcag-1412-search-input" placeholder="Search issues\u2026" />
          <div class="wcag-1412-category-select">
            <select id="wcag-1412-category-select">
              <option value="ALL">All categories</option>
            </select>
          </div>
        </div>
        <div class="wcag-1412-filters" id="wcag-1412-filters">
          <button class="wcag-1412-chip active" data-severity="ALL">All</button>
          <button class="wcag-1412-chip fail" data-severity="FAIL">Fail</button>
          <button class="wcag-1412-chip warn" data-severity="WARNING">Warning</button>
          <button class="wcag-1412-chip pass" data-severity="PASS">Pass</button>
          <button class="wcag-1412-chip manual" data-severity="MANUAL">Manual</button>
        </div>
      </div>

      <div class="wcag-1412-list" id="wcag-1412-list"></div>

      <div class="wcag-1412-export">
        <span class="wcag-1412-export-label">Export:</span>
        <div class="wcag-1412-export-btns">
          <button id="wcag-1412-export-html" class="wcag-1412-btn small">HTML</button>
          <button id="wcag-1412-export-pdf" class="wcag-1412-btn small">PDF</button>
          <button id="wcag-1412-export-xlsx" class="wcag-1412-btn small">Excel</button>
          <button id="wcag-1412-export-json" class="wcag-1412-btn small">JSON</button>
          <button id="wcag-1412-export-csv" class="wcag-1412-btn small">CSV</button>
        </div>
      </div>
    `;
  }

  function bindStaticEvents() {
    root.querySelector('#wcag-1412-close').addEventListener('click', () => handlers.onClose?.());
    root.querySelector('#wcag-1412-analyze').addEventListener('click', () => handlers.onAnalyze?.());
    root.querySelector('#wcag-1412-apply-spacing').addEventListener('click', () => handlers.onApplySpacing?.());
    root.querySelector('#wcag-1412-remove-spacing').addEventListener('click', () => handlers.onRemoveSpacing?.());
    root.querySelector('#wcag-1412-highlight').addEventListener('click', () => handlers.onHighlight?.());
    root.querySelector('#wcag-1412-clear-highlight').addEventListener('click', () => handlers.onClearHighlight?.());

    root.querySelector('#wcag-1412-export-html').addEventListener('click', () => handlers.onExport?.('html'));
    root.querySelector('#wcag-1412-export-pdf').addEventListener('click', () => handlers.onExport?.('pdf'));
    root.querySelector('#wcag-1412-export-xlsx').addEventListener('click', () => handlers.onExport?.('xlsx'));
    root.querySelector('#wcag-1412-export-json').addEventListener('click', () => handlers.onExport?.('json'));
    root.querySelector('#wcag-1412-export-csv').addEventListener('click', () => handlers.onExport?.('csv'));

    root.querySelector('#wcag-1412-search-input').addEventListener(
      'input',
      global.WCAGUtils.debounce((e) => {
        currentFilter.search = e.target.value.toLowerCase();
        renderIssueList(currentIssues);
      }, 150)
    );

    root.querySelector('#wcag-1412-filters').addEventListener('click', (e) => {
      const btn = e.target.closest('.wcag-1412-chip');
      if (!btn) return;
      root.querySelectorAll('.wcag-1412-chip').forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
      currentFilter.severity = btn.dataset.severity;
      renderIssueList(currentIssues);
    });

    root.querySelector('#wcag-1412-category-select').addEventListener('change', (e) => {
      currentFilter.category = e.target.value;
      renderIssueList(currentIssues);
    });
  }

  function renderSummary(summary) {
    if (!root) return;
    root.querySelector('#wcag-1412-count-pass').textContent = summary.passed;
    root.querySelector('#wcag-1412-count-warn').textContent = summary.warnings;
    root.querySelector('#wcag-1412-count-fail').textContent = summary.failed;
    root.querySelector('#wcag-1412-count-manual').textContent = summary.manual;

    const badge = root.querySelector('#wcag-1412-score-badge');
    badge.textContent = `${summary.complianceScore}%`;
    const color = summary.complianceScore >= 90 ? '#43a047' : summary.complianceScore >= 60 ? '#fb8c00' : '#e53935';
    badge.style.borderColor = color;
    badge.style.color = color;
  }

  function populateCategories(issues) {
    const select = root.querySelector('#wcag-1412-category-select');
    const cats = Array.from(new Set(issues.map((i) => i.category))).sort();
    const current = select.value;
    select.innerHTML =
      '<option value="ALL">All categories</option>' +
      cats.map((c) => `<option value="${c}">${c}</option>`).join('');
    select.value = cats.includes(current) ? current : 'ALL';
  }

  function issueCard(issue, idx) {
    const card = el('div', { class: `wcag-1412-card ${issue.severity.toLowerCase()}`, 'data-issue-id': issue.id });
    
    let evidenceBadge = '';
    if (issue.evidence) {
      const metricsText = Object.entries(issue.evidence).map(([k, v]) => `${k}: ${v}`).join(' | ');
      evidenceBadge = `<div class="wcag-1412-card-evidence" style="margin-top:4px; font-size:10px; color:#ffd54f; font-weight:600; word-break:break-all;">Evidence: ${metricsText}</div>`;
    }

    card.innerHTML = `
      <div class="wcag-1412-card-top">
        <span class="wcag-1412-sev-badge ${issue.severity.toLowerCase()}">${issue.severity}</span>
        <span class="wcag-1412-card-cat">${issue.category}</span>
      </div>
      <div class="wcag-1412-card-desc">${issue.description}</div>
      ${evidenceBadge}
      <div class="wcag-1412-card-selector" style="margin-top:4px;"><code>${issue.selector}</code></div>
    `;
    card.addEventListener('click', () => handlers.onIssueClick?.(issue));
    card.addEventListener('mouseenter', () => handlers.onIssueHover?.(issue));
    return card;
  }

  function renderIssueList(issues) {
    currentIssues = issues;
    if (!root) return;
    populateCategories(issues);

    const filtered = issues.filter((i) => {
      if (currentFilter.severity !== 'ALL' && i.severity !== currentFilter.severity) return false;
      if (currentFilter.category !== 'ALL' && i.category !== currentFilter.category) return false;
      if (currentFilter.search) {
        const hay = `${i.description} ${i.category} ${i.selector} ${i.tagName}`.toLowerCase();
        if (!hay.includes(currentFilter.search)) return false;
      }
      return true;
    });

    const list = root.querySelector('#wcag-1412-list');
    list.innerHTML = '';
    if (!filtered.length) {
      list.appendChild(el('div', { class: 'wcag-1412-empty', html: 'No issues match the current filters.' }));
      return;
    }
    filtered.forEach((issue, idx) => list.appendChild(issueCard(issue, idx)));
  }

  global.WCAGSidebar = {
    mount,
    unmount,
    renderSummary,
    renderIssueList,
    isMounted: () => !!root,
  };
})(window);

