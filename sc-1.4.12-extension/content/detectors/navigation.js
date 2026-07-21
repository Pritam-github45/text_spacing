/**
 * Navigation Detection
 * Inspects navbars, sidebars, footers, and breadcrumbs for overlapping or
 * hidden menu items after spacing is applied.
 */
(function (global) {
  const { BaseDetector } = global.WCAGDetectors;

  class NavigationDetector extends BaseDetector {
    constructor() {
      super('Navigation');
    }

    run(context) {
      const issues = [];
      const U = global.WCAGUtils;

      context.navs.forEach((nav) => {
        if (!U.isVisible(nav)) return;
        const items = Array.from(nav.querySelectorAll('a, button, [role="menuitem"]')).filter((el) => {
          if (!U.isVisible(el) || !U.hasMeaningfulText(el) || U.isScreenReaderOnlyOrDecorative(el)) return false;
          // Filter out items inside closed dropdown submenus
          if (el.closest('.sf-menu ul, .dropdown-menu:not(.show), [aria-expanded="false"] ul, .sub-menu:not(.show)')) return false;
          return true;
        });

        const rects = items.map((el) => ({ el, rect: el.getBoundingClientRect() }));

        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i];
            const b = rects[j];
            if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
            if (!U.rectsIntersect(a.rect, b.rect)) continue;
            const area = U.intersectionArea(a.rect, b.rect);
            const smaller = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
            if (smaller === 0) continue;

            const currentRatio = area / smaller;
            const key = [U.getXPath(a.el), U.getXPath(b.el)].sort().join('|');

            // Compare against pre-spacing baseline overlap
            const baselineRatio = context.baselineOverlapMap?.get(key) || 0;
            const newOverlapIncrease = currentRatio - baselineRatio;

            // Only flag an error if applying text spacing caused a NEW overlap (+15% increase)
            if (newOverlapIncrease < 0.15) continue;

            const overlapPct = Math.round(currentRatio * 100);
            const increasePct = Math.round(newOverlapIncrease * 100);

            issues.push(
              this.makeIssue({
                severity: 'FAIL',
                el: a.el,
                description: `Navigation item overlaps ${b.el.tagName.toLowerCase()}${b.el.id ? '#' + b.el.id : ''} by ~${overlapPct}% of area (${increasePct}% new overlap caused by text spacing).`,
                why: 'Overlapping nav items can make menu entries unreadable or unreliable to click.',
                recommendation: 'Use flex/grid with a gap for nav items, or wrap the menu instead of constraining it to one fixed-width row.',
                evidence: {
                  overlapPct: `${overlapPct}%`,
                  increasePct: `+${increasePct}%`,
                  overlappingElement: U.getSelector(b.el),
                },
              })
            );
          }
        }

        // Also check for items now hidden inside overflow:hidden nav bars.
        const style = getComputedStyle(nav);
        if (['hidden', 'clip'].includes(style.overflowX) && nav.scrollWidth - nav.clientWidth > 4) {
          issues.push(
            this.makeIssue({
              severity: 'WARNING',
              el: nav,
              description: 'Navigation container overflows horizontally and hides menu items beyond its visible width.',
              why: 'Items pushed outside a horizontally clipped nav bar become invisible and unreachable by pointer or (depending on markup) keyboard.',
              recommendation: 'Allow the nav to wrap onto multiple lines, or provide a scrollable/responsive menu pattern.',
            })
          );
        }
      });

      return issues;
    }
  }

  global.WCAGDetectors.register(new NavigationDetector());
})(window);
