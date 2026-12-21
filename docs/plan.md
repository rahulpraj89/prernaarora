# Prerna Arora website — implementation plan

**Goal:** One-page professional site with a variant escape tree, per `docs/design.md`.
**Architecture:** Static HTML/CSS/vanilla JS. All content in `js/data.js` (`window.SITE`). Renderers read it.
No build step; host anywhere static (GitHub Pages).
**Spec:** `docs/design.md`

## Global constraints
- Papers come only from the Oct 2026 publication list: 38 total = 1 corresponding + 22 first + 15 co-author.
- Tree finding categories derive from paper titles only; no invented numbers.
- No home address, personal phone or personal email anywhere in the site.

## Review focus
- Narrow screens: tree must scroll horizontally, not squash. Check at 375px.
- Filters with zero matches show an empty-state message.
- Keyboard users can open tree nodes (focusable, Enter/Space).
- Page works with JS-rendered sections if fonts fail to load (system fallbacks).
- Every tree node references an existing paper id.

## Files
- `index.html` — page skeleton and static copy (hero, themes, contact).
- `css/style.css` — all styles.
- `js/data.js` — profile, metrics, papers, variants, career, awards.
- `js/tree.js` — `renderTree(svgHost, variants, papers)`: SVG time-lane tree + detail panel.
- `js/main.js` — numbers, publications list + filters, timeline, awards, gallery.
- `assets/portrait.jpg`, `assets/cv.pdf`.
- `tests/data.test.mjs` — data integrity (node --test).

## Tasks
1. **Data + integrity test.** Test asserts: 38 papers; role counts {corresponding:1, first:22, coauthor:15};
   unique ids; every variant.paper exists; every variant.parent exists or is null; no string in the data
   matches the private phone/address/gmail. Then write `data.js` until it passes.
2. **Layout + styles.** `index.html` + `style.css` with all nine sections; portrait and CV assets.
3. **Escape tree.** `tree.js`: x = date, y = lane; curved parent→child links; nodes coloured by
   category (strong / partial / none / profiled); legend; click or Enter opens detail panel with finding
   and paper link. Wrapped in a horizontally scrollable container (min-width 900px).
4. **Publications, timeline, awards.** Filters: role, topic, year (select). Empty state. Highlights = 6
   most cited. Timeline items from `career` with awards attached by year.
5. **Verify** in browser at desktop and 375px; check console clean.
