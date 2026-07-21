# WCAG 2.1 SC 1.4.12 Text Spacing Auditor

A Manifest V3 Chrome extension, in the spirit of WAVE / axe DevTools / IBM
Equal Access, focused exclusively on **WCAG 2.1 Success Criterion 1.4.12
(Text Spacing)**. It injects the four required spacing values, audits the
page for content/functionality loss, highlights problem elements live on
the page, and exports professional reports in HTML, PDF, Excel, JSON, and
CSV. Everything runs locally in the browser — no external servers, no data
leaves the machine.

## Install (unpacked)

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder (`sc-1.4.12-extension/`).
4. Pin the extension, then click its icon on any page and press **Open
   Sidebar**.

## Using it

1. **Analyze Current Page** — runs all 17 automated check categories against
   the page in its current state.
2. **Apply Text Spacing** — injects the four required CSS properties via a
   single removable `<style>` tag, then re-runs analysis so you can compare
   before/after. **Remove Text Spacing** deletes that tag — nothing on the
   page is permanently changed.
3. **Highlight Issues** / **Clear Highlights** — draws colored outlines
   (red = FAIL, orange = WARNING) on an overlay layer above the page,
   without touching the page's own styles.
4. Click any card in the sidebar list to scroll to and pulse-highlight that
   element with a tooltip explaining the issue and the fix.
5. Use the search box, severity chips, and category dropdown to filter the
   list.
6. Export buttons at the bottom generate HTML / PDF / Excel / JSON / CSV
   reports and save them via the browser's normal download flow.

Injected spacing values (per the SC 1.4.12 test procedure):

| Property         | Value   |
|-------------------|---------|
| line-height        | 1.5     |
| paragraph spacing (margin-bottom) | 2em |
| letter-spacing      | 0.12em  |
| word-spacing        | 0.16em  |

## What's automated vs. manual

The 17 check categories (hidden/clipped text, overlap, fixed-height
containers, horizontal overflow, buttons, links, forms, tables, cards,
modals, accordions, navigation, tooltips, toasts/alerts, reading order,
an overflow-hidden audit, and a height-restriction audit) all inspect real
DOM geometry (`scrollHeight`/`clientHeight`, `getBoundingClientRect`,
computed `overflow`) rather than guessing, so FAIL/WARNING results reflect
things that are actually happening in the rendered page.

Some things genuinely can't be automated and are always logged under
**Manual Verification Required** instead of being called a FAIL:
whether the *meaning* of content changed, whether a workflow is still
usable after user interaction, reading-comprehension effects, and large
reading-order shifts (flagged as WARNING with a manual-review note, since
a changed order isn't automatically a violation).

## Architecture

```
manifest.json
background/service-worker.js      install bookkeeping
popup/                            toolbar popup (opens/closes the sidebar)
content/
  spacing.js                      inject/remove the 4 CSS properties
  content.js                      orchestrator: context building, run loop,
                                   messaging, mutation-aware re-analysis prompt
  utils/                          xpath.js, selector.js, dom-utils.js,
                                   screenshot.js (html2canvas wrapper)
  detectors/                      one file per check category, all extending
                                   BaseDetector and self-registering
  highlighter/                    overlay-based highlighting (never mutates
                                   the page's own elements)
  sidebar/                        dockable panel that resizes the page like
                                   DevTools (margin-right on <html>)
  export/                         export-utils, export-json/csv/html/pdf/xlsx
  lib/                            bundled html2canvas, jsPDF, SheetJS (local
                                   copies — MV3 CSP blocks remote scripts
                                   anyway, and the brief asks for no external
                                   servers)
```

Every issue object is built by `BaseDetector.makeIssue()` and always
carries: id, tag/id/class, XPath, CSS selector, accessible name, visible
text, bounding rect, page location, severity, category, description, why
it violates SC 1.4.12, a recommended fix, and (once captured) a cropped
screenshot.

## Performance

- Detectors run once per explicit "Analyze" action, not on every DOM tick.
- A `MutationObserver` (debounced, `requestIdleCallback`-scheduled) only
  shows a *"page changed, re-run"* prompt — it never triggers a full
  re-scan by itself, to avoid blocking the main thread on dynamic pages.
- The Reading Order and Overlap detectors cap candidate counts on very
  large pages to keep the O(n²) overlap comparison bounded.

## Known limitations

- The sidebar is a page-injected panel (not `chrome.sidePanel`), so it
  resizes the *page*, matching the brief's "similar to Chrome DevTools"
  request; it will not appear on Chrome's internal pages (`chrome://...`)
  where content scripts cannot run.
- Screenshot capture depends on `html2canvas`, which — like any DOM-to-canvas
  tool — can miss some cross-origin iframe or canvas content; the report
  still includes full selector/XPath data in those cases.
- Detectors flag current, observable clipping/overlap; they do not attempt
  to infer *intent*, which is why anything requiring judgment is routed to
  the Manual Verification list instead of FAIL.
