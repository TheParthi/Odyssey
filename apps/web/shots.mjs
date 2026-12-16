import { chromium } from 'playwright';

/*
 * Every page of the product, at the two widths and the two themes the handbook shows.
 *
 * The route list is written out rather than discovered, so a page that quietly stops rendering
 * shows up here as a FAIL line instead of silently dropping out of the set. Bare studio routes
 * redirect to their bank (mandate §14), so each studio appears twice on purpose: once as the
 * entry a learner actually lands on, and once at a real lesson.
 */
const routes = [
  ['home', '#/'],
  // Studio entries: these land on the bank for the four studios that have one.
  ['studio-sql', '#/sql'], ['studio-dsa', '#/dsa'], ['studio-programming', '#/programming'],
  ['studio-system-design', '#/system-design'], ['studio-lld', '#/lld'], ['studio-engineering', '#/engineering'],
  // A real lesson in each studio.
  ['lesson-sql', '#/sql/sql-01-select'], ['lesson-dsa', '#/dsa/dsa-01-array'],
  ['lesson-system-design', '#/system-design/sys-01-capacity'], ['lesson-lld', '#/lld/lld-01-responsibility'],
  // The banks by their own routes.
  ['bank-dsa', '#/dsa/bank'], ['bank-sql', '#/sql/bank'],
  ['bank-system-design', '#/system-design/bank'], ['bank-lld', '#/lld/bank'],
  // A problem page in the two studios whose rows open one.
  ['problem-dsa', '#/dsa/problem-t0002'],
  // Everything outside the studios.
  ['sheet', '#/dsa/sheet'], ['progress', '#/progress'], ['revision', '#/revision'],
  ['projects', '#/projects'], ['settings', '#/settings'], ['credits', '#/credits'],
];

const b = await chromium.launch();
let ok = 0;
let failed = 0;
for (const width of [1280, 375]) {
  for (const theme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width, height: width === 375 ? 800 : 900 }, colorScheme: theme });
    const p = await ctx.newPage();
    for (const [name, hash] of routes) {
      try {
        await p.goto('http://127.0.0.1:4173/' + hash, { waitUntil: 'networkidle', timeout: 25000 });
        await p.waitForTimeout(900);
        /*
         * Viewport, not fullPage. The app is a fixed-height shell whose panes scroll inside it,
         * so a full-page capture returns the viewport's content on a canvas several thousand
         * pixels tall and blank below the fold — bank-dsa-375 came out 5,408px tall with content
         * only in the first 600. What the handbook needs is the screen a learner sees.
         */
        await p.screenshot({ path: `E:/odyssey-status/final-report/img/${name}-${width}-${theme}.png` });
        ok += 1;
        console.log('ok', name, width, theme);
      } catch (e) {
        failed += 1;
        console.log('FAIL', name, width, theme, String(e).slice(0, 120));
      }
    }
    await ctx.close();
  }
}
await b.close();
console.log(`done: ${ok} written, ${failed} failed`);
