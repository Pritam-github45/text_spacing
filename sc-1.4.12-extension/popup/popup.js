document.getElementById('toggle-btn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'WCAG_1412_TOGGLE_SIDEBAR' });
    window.close();
  } catch (e) {
    document.getElementById('status').textContent =
      "Couldn't reach this page (try a regular http/https tab, then reopen the extension).";
  }
});

(async function initStatus() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'WCAG_1412_GET_STATUS' });
    if (res) {
      document.getElementById('status').textContent = res.sidebarOpen
        ? `Sidebar is open \u2014 ${res.issueCount} issue(s) logged.`
        : `Sidebar is closed. ${res.issueCount} issue(s) from the last run.`;
    }
  } catch (e) {
    // Content script not present on this page yet - default message stays.
  }
})();
