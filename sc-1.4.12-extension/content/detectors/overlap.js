/**
 * Text Overlap Detection
 * Compares bounding rectangles of text-bearing elements (paragraphs,
 * headings, labels, buttons, links, inputs) and reports pairs whose boxes
 * intersect by a meaningful area - a strong signal that increased spacing
 * has pushed one element on top of another.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  function isHiddenContainerItem(el) {
    if (!el || !el.closest) return false;
    // Closed dropdown submenus, collapsed trees
    if (el.closest('.sf-menu ul, .dropdown-menu:not(.show), [aria-expanded="false"] ul, .sub-menu:not(.show)')) return true;
    // Inactive carousel slides or cloned slider items
    if (el.closest('.owl-item:not(.active), .slick-slide:not(.slick-active), .carousel-item:not(.active), .cloned')) return true;
    return false;
  }

  class OverlapDetector extends BaseDetector {
    constructor() {
      super('Overlap');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;
      const els = Array.from(context.overlapCandidates).filter((el) => U.isVisible(el) && !isHiddenContainerItem(el));

      // Cache rects once; O(n^2) but n is bounded
      const rects = els.map((el) => ({ el, rect: el.getBoundingClientRect() }));
      const seen = new Set();

      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i];
          const b = rects[j];
          // Skip ancestor/descendant pairs - containment isn't overlap.
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;

          // Skip fixed/sticky positioned overlays (headers, floating action buttons, sticky navs)
          const styleA = getComputedStyle(a.el);
          const styleB = getComputedStyle(b.el);
          if (['fixed', 'sticky'].includes(styleA.position) || ['fixed', 'sticky'].includes(styleB.position)) continue;

          // Ensure both elements carry meaningful text or are interactive controls
          const textA = U.hasMeaningfulText(a.el);
          const textB = U.hasMeaningfulText(b.el);
          if (!textA && !textB) continue;

          if (!U.rectsIntersect(a.rect, b.rect)) continue;

          const area = U.intersectionArea(a.rect, b.rect);
          const smaller = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
          if (smaller === 0) continue;

          const currentRatio = area / smaller;
          const key = [U.getXPath(a.el), U.getXPath(b.el)].sort().join('|');

          // Compare against pre-spacing baseline overlap
          const baselineRatio = context.baselineOverlapMap?.get(key) || 0;
          const newOverlapIncrease = currentRatio - baselineRatio;

          // Only flag an error if applying text spacing caused a NEW overlap (> 15% new overlap increase)
          if (newOverlapIncrease < 0.15) continue;

          if (seen.has(key)) continue;
          seen.add(key);

          const overlapPct = Math.round(currentRatio * 100);
          const baselinePct = Math.round(baselineRatio * 100);
          const increasePct = Math.round(newOverlapIncrease * 100);

          issues.push(
            this.makeIssue({
              severity: 'FAIL',
              el: a.el,
              description: `Overlaps with ${b.el.tagName.toLowerCase()}${b.el.id ? '#' + b.el.id : ''} by ~${overlapPct}% of area (${increasePct}% new overlap caused by text spacing).`,
              why: 'Increased text spacing has pushed elements on top of each other, making text unreadable or controls unusable.',
              recommendation: 'Use flexible layout (flex/grid with gap, or min-height) so elements reflow instead of overlapping.',
              evidence: {
                baselinePct: `${baselinePct}%`,
                afterPct: `${overlapPct}%`,
                increasePct: `+${increasePct}%`,
                overlappingElement: U.getSelector(b.el),
              },
              extra: { overlapsWith: U.getSelector(b.el) },
            })
          );
        }
      }

      return issues;
    }
  }

  global.WCAGDetectors.register(new OverlapDetector());
})(window);
