/**
 * Background service worker.
 * MV3 service workers are event-driven and non-persistent. The toolbar
 * icon opens popup/popup.html (see manifest), which sends the toggle
 * message to the active tab's content script directly - this worker just
 * handles install bookkeeping and relays messages if ever needed from
 * another extension surface.
 */
chrome.runtime.onInstalled.addListener(() => {
  console.log('[SC1.4.12] WCAG 1.4.12 Text Spacing Auditor installed.');
});
