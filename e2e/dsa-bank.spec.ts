import { expect, test, type Locator, type Page } from '@playwright/test';
import { activate } from './actions.js';

/**
 * The DSA problem bank, driven in a real browser.
 *
 * `status.ts` claims "Visualization verified" and "Playground verified" only for the algorithms
 * in its BROWSER_VERIFIED list, and `status.test.ts` checks that every one of them has a
 * `test.describe(\`problem: <id>\`)` block here. Remove one of these blocks and that unit test
 * fails, so the claim on screen cannot outlive the evidence for it.
 *
 * Every expected value typed into a test below is worked out by hand from the input, not read
 * from the page, so a page that shows its own output back would not pass. The one value that is
 * read from the page (the DRIVEN table) compares two independent computations: the brute-force
 * answer the Problem tab prints, and what the reference returns when the simulation runs it.
 */

/** Opens a problem with fresh storage. `language` is the remembered IDE language; null leaves it unset (a new learner: Java). */
async function openProblem(page: Page, catalogueId: string, language: string | null = 'javascript') {
  await page.goto(`/#/dsa/problem-${catalogueId}`);
  await page.evaluate((lang) => {
    localStorage.clear();
    if (lang !== null) localStorage.setItem('odyssey:ide:v1:language', lang);
  }, language);
  await page.reload();
  await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
}

/*
 * The problem page (shared ProblemLayout, 2026-12-08): the question and the solution are tabs on
 * the left; the editor and the test panel are on the right; Run / Simulate / Submit sit in the
 * problem bar (a dock at the bottom on a phone). Below 768px the two halves are a Problem | Code
 * switch and test results open in a bottom sheet; at 768 the left tabs fold into "More". These
 * helpers do what a learner does at each width; the assertions are unchanged.
 */
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768;

/** The visible one of a control the bar and the phone dock both carry. */
function action(page: Page, name: 'Run' | 'Simulate' | 'Submit') {
  return page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
}

/**
 * The verdict line. Matched whether or not it is on screen: at 375 the test panel is a sheet, and
 * what this test is about is the words the panel reports, not where the viewport puts them.
 */
function verdictLine(page: Page) {
  return page.locator('.pverdict').first();
}

async function closeSheet(page: Page) {
  if (await page.locator('dialog.psheet[open]').count()) await page.keyboard.press('Escape');
}

async function showPane(page: Page, pane: 'Problem' | 'Code') {
  if (!isPhone(page)) return;
  await closeSheet(page);
  await activate(page.getByRole('tab', { name: pane, exact: true }).first(), page);
}

/** Opens a left tab, through "More" when it is folded (768). */
async function leftTab(page: Page, name: string) {
  await showPane(page, 'Problem');
  // On a phone the tab under the Problem | Code switch is called Statement.
  if (name === 'Problem' && isPhone(page)) name = 'Statement';
  // Scoped to the left pane's tab row: on a phone the Problem | Code switch is a tablist too.
  const tab = page.getByRole('tablist', { name: 'Problem sections' }).getByRole('tab', { name, exact: true });
  if ((await tab.count()) === 0) {
    await activate(page.getByRole('button', { name: 'More' }), page);
    await activate(page.getByRole('menuitem', { name }), page);
  } else await activate(tab, page);
}

/** The solution is closed until the learner has attempted; the tests open it deliberately. */
async function openSolution(page: Page) {
  await leftTab(page, 'Solution');
  const reveal = page.getByRole('button', { name: 'Show the solution now' });
  if (await reveal.count()) await activate(reveal, page);
}

/**
 * The Solution tab's one action: the full-screen simulation of the reference solution. (Until
 * 2026-12-14 the tab ran the reference inline, in a flat step player; that player is gone, and
 * the simulation is what runs the reference on an input and steps through it now.)
 */
async function simulateSolution(page: Page, approach: 'optimal' | 'brute force' | 'better' = 'optimal') {
  await openSolution(page);
  await activate(page.getByRole('button', { name: `Simulate ${approach}`, exact: true }), page);
  const sim = page.getByRole('region', { name: /^Simulation of/ });
  await expect(sim.locator('canvas')).toBeVisible({ timeout: 100_000 });
  // It opens explained in plain words (checked in simulation.spec.ts). These tests read the code.
  await activate(sim.getByRole('button', { name: 'Show the code', exact: true }), page);
  await expect(sim.locator('.simws__line').first()).toBeVisible();
  await expect(sim.locator('.simws__count')).toContainText('Step 1 of', { timeout: 100_000 });
  return sim;
}

/** Types an input into the simulation's own fields and runs the reference on it. */
async function runInput(page: Page, sim: Locator, values: Readonly<Record<string, string>>) {
  for (const [label, value] of Object.entries(values)) {
    await sim.getByLabel(label, { exact: true }).fill(value);
  }
  await activate(sim.getByRole('button', { name: 'Run this input' }), page);
}

/** "Step 7 of 12" as [7, 12]. */
async function stepOf(count: Locator): Promise<[number, number]> {
  const [, at, of] = /Step (\d+) of (\d+)/.exec((await count.textContent()) ?? '') ?? [];
  return [Number(at), Number(of)];
}

async function editor(page: Page) {
  await showPane(page, 'Code');
  return page.getByRole('textbox', { name: 'Your solution' });
}

async function press(page: Page, name: 'Run' | 'Simulate' | 'Submit') {
  await closeSheet(page);
  await activate(action(page, name), page);
}

/** Opens one tab of the test panel (on a phone, inside the sheet). */
async function testTab(page: Page, name: string) {
  if (isPhone(page) && (await page.locator('dialog.psheet[open]').count()) === 0) await showPane(page, 'Code');
  if (isPhone(page) && (await page.locator('dialog.psheet[open]').count()) === 0) await activate(page.getByRole('button', { name: /^Tests/ }), page);
  await activate(page.getByRole('tab', { name, exact: true }), page);
}

/** "Load the reference" lives in the editor's "?" panel since the slim toolbar (2026-12-09). */
async function loadReference(page: Page) {
  await showPane(page, 'Code');
  await activate(page.getByRole('button', { name: 'Editor notes and shortcuts' }), page);
  await activate(page.getByRole('button', { name: 'Load the reference' }), page);
}

async function playground(page: Page, code: string) {
  await (await editor(page)).fill(code);
  await press(page, 'Run');
}

test.describe('the bank', () => {
  /*
   * Timed practice is an owner-decided feature whose only entry point was the studio practice
   * bar, and that bar stopped rendering when a studio route began redirecting to this bank. It
   * now sits in the bank's toolbar, so this test exists to catch it disappearing again.
   */
  test('timed practice is reachable from the bank toolbar', async ({ page }) => {
    await page.goto('/#/dsa/bank');
    const timed = page.getByRole('button', { name: 'Timed practice' });
    await expect(timed).toBeVisible({ timeout: 30_000 });
    await expect(timed).toBeEnabled();
    await activate(timed, page);
    await expect(page).toHaveURL(/#\/timed\/dsa:/);
    await expect(page.getByRole('region', { name: 'Timed practice' })).toBeVisible({ timeout: 30_000 });
  });

  /*
   * The first screen of a phone. It once held only the Continue card and the progress card, with
   * the search box two screens down; and every progress bar was 52px tall, because the problem
   * page's title bar and the shared bar had the same class name.
   */
  test('on a phone the search box and the first problem row are on the first screen', async ({ page }) => {
    test.skip(!isPhone(page), 'the requirement is about phones');
    for (const studio of ['dsa', 'sql', 'lld', 'system-design']) {
      await page.goto(`/#/${studio}/bank`);
      await expect(page.getByLabel('Search titles'), studio).toBeInViewport({ ratio: 1, timeout: 30_000 });
      await expect(page.locator('.lrow--item').first(), studio).toBeInViewport();
      const bar = await page.getByRole('progressbar', { name: 'Marked done', exact: true }).boundingBox();
      expect(bar?.height, studio).toBeLessThanOrEqual(10);
    }
  });

  test('lists every record and filters by search, topic and workspace', async ({ page }) => {
    await page.goto('/#/dsa/bank');
    await expect(page.locator('.ltool__count')).toHaveText('1,594 problems', { timeout: 30_000 });

    await page.getByLabel('Search titles').fill('two sum');
    await expect(page.locator('.lrow--item').first()).toContainText('Two Sum');

    await page.getByLabel('Search titles').fill('');
    await activate(page.getByRole('button', { name: 'Filters' }), page);
    await page.getByRole('checkbox', { name: 'Has a workspace' }).check();
    await expect(page.locator('.ltool__count')).toContainText('of 1,594 problems match');
    const builtCount = await page.locator('.lrow--item').count();
    expect(builtCount).toBeGreaterThan(1);
    await expect(page.locator('.lrow--item:not([data-built])')).toHaveCount(0);

    await page.getByLabel('Search titles').fill('zzzz no such problem');
    await expect(page.getByText('No problem matches these filters.')).toBeVisible();
  });

  test('a problem without a workspace says so, and shows nothing invented', async ({ page }) => {
    await page.goto('/#/dsa/bank');
    await page.getByLabel('Search titles').fill('POTD');
    // The row is named: the list re-filters a moment after typing, and the first row before that is
    // whatever heads the bank (since 2026-12-14 a problem that has a workspace).
    await activate(page.locator('.lrow__open', { hasText: 'POTD' }).first(), page);
    await expect(page.getByText('This problem is catalogued, and has no workspace yet.')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('tab', { name: 'Solution', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Simulate/ })).toHaveCount(0);
  });

  test('a row added from the source check says where it came from, and names no brand', async ({ page }) => {
    // x003 "Product of Array Except Self": in neither checklist, row x003 of dsa-sources.jsonl.
    // Same two facts as before the credit moved (2026-12-11) — the flag and the exact page — plus
    // the one credit line that replaced the per-problem source list, and no brand name anywhere.
    await page.goto('/#/dsa/problem-x003');
    await expect(page.locator('.pbar__title')).toHaveText('Product of Array Except Self', { timeout: 30_000 });
    // Provenance sits behind its own disclosure on a problem page; open it before reading it.
    const where = page.locator('.pprov__sum');
    if (await where.count()) await where.first().click();
    await expect(page.getByText(/^This problem is in neither checklist/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'the page it was found on' })).toHaveAttribute('href', 'https://takeuforward.org/blogs/data-structure-and-algorithm/product-of-array-except-self');
    await expect(page.getByRole('link', { name: 'Sources and credits' }).first()).toHaveAttribute('href', '#/credits/dsa-site-check');
    for (const brand of ['TakeUForward', 'Striver', 'A2Z checklist']) {
      await expect(page.locator('main')).not.toContainText(brand);
    }
  });

  test('an unknown problem id is a lost state with a way back', async ({ page }) => {
    await page.goto('/#/dsa/problem-nope');
    await expect(page.getByText('There is no problem "nope" in the bank.')).toBeVisible({ timeout: 30_000 });
    await activate(page.getByRole('button', { name: 'Open the bank' }), page);
    await expect(page.locator('.ltool__count')).toBeVisible();
  });

  test('done and bookmark marks survive a reload', async ({ page }) => {
    await openProblem(page, 't0002');
    await leftTab(page, 'Notes & revision');
    await activate(page.getByRole('button', { name: 'Mark done' }), page);
    await activate(page.getByRole('button', { name: 'Bookmark' }), page);
    await page.reload();
    await leftTab(page, 'Notes & revision');
    await expect(page.getByRole('button', { name: 'Marked done' })).toHaveAttribute('aria-pressed', 'true', { timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Bookmarked' })).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('problem: two-sum', () => {
  test('runs on custom input and steps forwards and backwards through the real run', async ({ page }) => {
    await openProblem(page, 't0002');
    const sim = await simulateSolution(page);
    // 2 + 4 = 6 at positions 1 and 2; position 0 cannot pair with itself.
    await runInput(page, sim, { Numbers: '3, 2, 4', Target: '6' });
    // The run is on the typed input, not on the example the simulation opened with.
    await expect(sim.getByLabel('Variables after this line')).toContainText('[3, 2, 4]');

    const count = sim.locator('.simws__count');
    await expect(count).toContainText('Step 1 of');
    await activate(sim.getByRole('button', { name: 'Next step' }), page);
    await expect(count).toContainText('Step 2 of');
    await sim.getByRole('slider', { name: 'Step' }).press('End');
    const [at, of] = await stepOf(count);
    expect(at).toBe(of);
    await expect(sim.locator('.simws__answer')).toHaveText('The code returns [1, 2].');
    // The highlighted line follows the step: the final step is the `return` that found the pair.
    await expect(sim.locator('.simws__line[data-active]')).toContainText('return [seen.get(need), j]');

    await activate(sim.getByRole('button', { name: 'Previous step' }), page);
    await expect(count).toContainText(`Step ${String(of - 1)} of`);
  });

  test('refuses input it cannot run, saying what is wrong with it', async ({ page }) => {
    await openProblem(page, 't0002');
    const sim = await simulateSolution(page);
    await runInput(page, sim, { Numbers: '3, x', Target: '6' });
    await expect(sim.getByRole('alert')).toHaveText('"x" is not a whole number.');
    await expect(sim.getByLabel('Numbers', { exact: true })).toHaveAttribute('aria-invalid', 'true');
    // Refused means not run: the steps on screen are still the first example's.
    await expect(sim.getByLabel('Variables after this line')).toContainText('[6, 13, 3, 8]');
  });

  test('the Solution tab: one approach at a time, its cost and its code with notes, and one way into its simulation', async ({ page }) => {
    await openProblem(page, 't0002');
    await openSolution(page);
    // Optimal first: its name, its cost, the listing with the first explained line's note open.
    const chosen = page.getByRole('region', { name: 'Optimal approach' });
    await expect(chosen.getByRole('heading', { name: 'One pass with a value-to-index map' })).toBeVisible();
    await expect(chosen.getByLabel('Cost')).toContainText('O(n)');
    await expect(page.locator('.bcode__line')).toHaveCount(13);
    await expect(page.getByRole('region', { name: 'Explanation of the selected line' })).toContainText('Declares the function and unpacks the two inputs.');
    await expect(chosen.getByRole('button', { name: /^Simulate/ })).toHaveCount(1);

    // Choosing a line opens that line's note.
    await activate(page.getByRole('button', { name: /^Line 4:/ }), page);
    await expect(page.getByRole('region', { name: 'Explanation of the selected line' })).toContainText('Line 4');
    await expect(page.locator('.bcode__line[data-active]')).toContainText('const need = target - nums[j];');

    // Brute force: its own name, cost and code, and the one action now simulates brute force.
    await page.getByRole('radio', { name: 'Brute force' }).check();
    const brute = page.getByRole('region', { name: 'Brute force approach' });
    await expect(brute.getByRole('heading', { name: 'Check every pair' })).toBeVisible();
    await expect(brute.getByLabel('Cost')).toContainText('O(n²)');
    await expect(brute.getByRole('button', { name: /^Simulate/ })).toHaveCount(1);
    await activate(page.getByRole('button', { name: 'Simulate brute force', exact: true }), page);
    const sim = page.getByRole('region', { name: /^Simulation of/ });
    await expect(sim.locator('canvas')).toBeVisible({ timeout: 100_000 });
    await expect(sim.getByRole('group', { name: 'Approach' }).getByRole('button', { name: 'Brute force' })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(sim).toHaveCount(0);

    // Nothing of the old inline player is left to confuse it with.
    await expect(page.getByRole('button', { name: 'Run on this input' })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test('simulating wrong code says what went wrong and where, in place of an answer', async ({ page }) => {
    await openProblem(page, 't0002');
    const sim = page.getByRole('region', { name: /^Simulation of/ });
    const back = async () => {
      await sim.getByRole('button', { name: /Back to the problem/ }).click();
      await expect(sim).toHaveCount(0);
    };

    // A syntax error: nothing runs, the line is named and marked.
    await (await editor(page)).fill('function solve({ nums, target }) {\n  const x = ;\n  return [];\n}');
    await press(page, 'Simulate');
    await expect(sim.getByText('The code has a syntax error on line 2.')).toBeVisible({ timeout: 60_000 });
    await expect(sim.locator('.simws__line[data-error]')).toHaveCount(1);
    await expect(sim.locator('.simws__line[data-error] .simws__no')).toHaveText('2');
    await expect(sim.locator('.simws__stat--state dd')).toHaveText('Did not run');
    await back();

    // An error part-way: the steps up to it are shown, and the last one is the line that threw.
    await (await editor(page)).fill('function solve({ nums, target }) {\n  const a = null;\n  return [a.length, 0];\n}');
    await press(page, 'Simulate');
    await expect(sim.locator('canvas')).toBeVisible({ timeout: 60_000 });
    await sim.getByRole('slider', { name: 'Step' }).press('End');
    await expect(sim.getByText('The code stopped on line 3 with an error.')).toBeVisible();
    await expect(sim.locator('.simws__end')).toContainText('TypeError');
    await expect(sim.locator('.simws__stat--state dd')).toHaveText('Stopped: error');
    await expect(sim.locator('.simws__line[data-error] .simws__no')).toHaveText('3');
    await expect(sim.getByText(/^Your code returns/)).toHaveCount(0);
    await back();

    // A loop that never ends: the run is cut, and it is not called finished.
    await (await editor(page)).fill('function solve({ nums, target }) {\n  let i = 0;\n  while (true) {\n    i++;\n  }\n}');
    await press(page, 'Simulate');
    await expect(sim.locator('canvas')).toBeVisible({ timeout: 60_000 });
    await sim.getByRole('slider', { name: 'Step' }).press('End');
    await expect(sim.locator('.simws__stat--state dd')).toHaveText('Stopped: too long');
    await expect(sim.locator('.simws__end')).toContainText('look for a loop that never ends');
    await expect(sim.getByText(/^Finished/)).toHaveCount(0);
    await back();

    // A wrong answer: the run finishes, and both answers are given.
    await (await editor(page)).fill('function solve({ nums, target }) {\n  return [0, 0];\n}');
    await press(page, 'Simulate');
    await expect(sim.locator('canvas')).toBeVisible({ timeout: 60_000 });
    await sim.getByRole('slider', { name: 'Step' }).press('End');
    await expect(sim.locator('.simws__answer[data-verdict="wrong"]')).toHaveText('Your code returns [0, 0]. The right answer is [0, 2].');
  });

  test('playground: the reference passes, a wrong answer fails, an endless loop is stopped', async ({ page }) => {
    await openProblem(page, 't0002');
    await loadReference(page);
    await press(page, 'Run');
    await expect(page.locator('.pcases__chip').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.pcases__chip:not([data-status="pass"])')).toHaveCount(0);
    await leftTab(page, 'Problem');
    await expect(page.locator('.bprob__evidence')).toContainText('passed every example');

    await playground(page, 'function solve(input) {\n  return [0, 0];\n}');
    await expect(page.locator('.pcases__chip[data-status="wrong"]').first()).toBeVisible({ timeout: 30_000 });

    await playground(page, 'function solve(input) {\n  while (true) {}\n}');
    await expect(page.getByText('Stopped after 3 seconds.')).toBeVisible({ timeout: 30_000 });
  });

  /*
   * An untouched starter returns an empty answer, and an empty answer really does pass every
   * hidden test whose correct answer is also empty — 11 of 45 on this problem after the judge was
   * rebalanced, and more than half on the problems with very few possible inputs. Real tests, but
   * not progress, so the verdict says what happened instead of counting them.
   */
  test('submit on the untouched starter says so instead of showing a score', async ({ page }) => {
    await openProblem(page, 't0002');
    await press(page, 'Submit');
    // On a phone the panel is a sheet: the verdict is only on screen once it is open.
    const verdict = verdictLine(page);
    await expect(verdict).toContainText("You haven't changed the starter yet");
    // It once opened inside the hidden Code half: nothing on screen, and every tap blocked.
    if (isPhone(page)) await expect(page.locator('dialog.psheet[open]')).toBeVisible();
    await expect(verdict).not.toContainText(/of \d+ tests passed/);
    await expect(page.locator('.bjudge__report')).toHaveCount(0);

    // One typed character is a change: the judge runs and the real count comes back.
    await loadReference(page);
    await press(page, 'Submit');
    await expect(page.locator('.bjudge__report[data-passed="true"]')).toContainText(/Passed all \d+ tests\./, { timeout: 60_000 });
    await expect(verdictLine(page)).toContainText(/of \d+ tests passed/);
  });

  test('submit: hidden tests pass the reference, wrong code gets its smallest failing input, growth and own trace run', async ({ page }) => {
    // Today's streak celebration (StreakParty, a modal) counts as already shown, so it cannot cover this flow; same format as claimTodaysFire.
    await page.addInitScript(() => { const d = new Date(), p = (n: number) => String(n).padStart(2, '0'); localStorage.setItem('odyssey:fire:here', JSON.stringify(`${String(d.getFullYear())}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)); });
    await openProblem(page, 't0002');
    await loadReference(page);
    await press(page, 'Submit');
    await expect(page.locator('.bjudge__report[data-passed="true"]')).toContainText(/Passed all \d+ tests\./, { timeout: 60_000 });
    // Submitting is recorded in the bank's submissions.
    await closeSheet(page);
    await leftTab(page, 'Submissions');
    await expect(page.locator('.psubs__verdict[data-verdict="accepted"]').first()).toContainText('Accepted');

    await testTab(page, 'Growth');
    await activate(page.getByRole('button', { name: 'Measure growth' }), page);
    await expect(page.getByText(/The measured points|No growth rate is given for this problem\./).first()).toBeVisible({ timeout: 60_000 });

    // Simulate traces the learner's own code on the Test case input (the first example).
    await press(page, 'Simulate');
    const sim = page.getByRole('region', { name: /^Simulation of/ });
    await expect(sim.locator('canvas')).toBeVisible({ timeout: 60_000 });
    await sim.getByRole('slider', { name: 'Step' }).press('End');
    await expect(sim.getByText(/^Your code returns .+ (That is the right answer\.|The right answer is .+)$/)).toBeVisible();
    await sim.getByRole('button', { name: /Back to the problem/ }).click();
    await expect(sim).toHaveCount(0);

    // Indices 0 and 0 are never a valid answer: the pair must be two different positions.
    await (await editor(page)).fill('function solve(input) {\n  return [0, 0];\n}');
    await press(page, 'Submit');
    const report = page.locator('.bjudge__report[data-passed="false"]');
    // The failed test is open with its input and both outputs; the smallest failing input is one click away.
    await expect(report.locator('.pcases__chip[data-status="wrong"]').first()).toBeVisible({ timeout: 60_000 });
    await expect(report).toContainText('Your output');
    await expect(report).toContainText('Expected output');
    await report.getByRole('tab', { name: /^Smallest failing/ }).click();
    await expect(report).toContainText('Smallest failing input found');
    await expect(report).toContainText('Expected output');
    await closeSheet(page);
    await expect(action(page, 'Simulate')).toBeEnabled();
  });

  test('C++: a correct solution passes Submit with the real in-browser compiler; a compile error is marked on its line', async ({ page }) => {
    test.setTimeout(150_000);
    await openProblem(page, 't0002');
    await showPane(page, 'Code');
    await page.getByLabel('Language', { exact: true }).selectOption('cpp');
    await expect(page.getByRole('textbox', { name: 'Your solution' })).toContainText('vector<int> solve(vector<int>& nums, int target)');
    await (await editor(page)).fill(
      [
        'vector<int> solve(vector<int>& nums, int target) {',
        '    unordered_map<int, int> seen;',
        '    for (int j = 0; j < (int)nums.size(); j++) {',
        '        auto it = seen.find(target - nums[j]);',
        '        if (it != seen.end()) return {it->second, j};',
        '        if (!seen.count(nums[j])) seen[nums[j]] = j;',
        '    }',
        '    return {};',
        '}',
      ].join('\n'),
    );
    await press(page, 'Submit');
    await expect(page.locator('.bjudge__report[data-passed="true"]')).toContainText(/Passed all \d+ tests\./, { timeout: 120_000 });
    await expect(page.locator('.bjudge__report')).toContainText('Compiled in this browser');

    // Line 2 is missing its semicolon: the compiler's message is listed and names that line.
    await (await editor(page)).fill('vector<int> solve(vector<int>& nums, int target) {\n    int x = 1\n    return {};\n}');
    await press(page, 'Run');
    await expect(page.getByText('Your code did not compile.')).toBeVisible({ timeout: 120_000 });
    await closeSheet(page);
    await expect(page.getByRole('region', { name: 'Compiler messages' })).toContainText('solution.cpp:2');
  });

  test('C++: the compiler arrives in checked parts (no file over the host limit), and the second visit needs none of them', async ({ page }) => {
    test.setTimeout(150_000);
    const asked: string[] = [];
    page.on('request', (r) => {
      const path = new URL(r.url()).pathname;
      if (path.includes('llvm')) asked.push(path.replace(/^.*\//, ''));
    });
    const compileError = async () => {
      await openProblem(page, 't0002');
      await showPane(page, 'Code');
      await page.getByLabel('Language', { exact: true }).selectOption('cpp');
      await (await editor(page)).fill('vector<int> solve(vector<int>& nums, int target) {\n    int x = 1\n    return {};\n}');
      await press(page, 'Run');
      await expect(page.getByText('Your code did not compile.')).toBeVisible({ timeout: 120_000 });
    };
    await compileError();
    // The two big files: their parts lists and every part, and never the whole file.
    expect(asked.filter((n) => n.endsWith('.parts.json')).sort()).toEqual([expect.stringMatching(/^llvm-resources-[\w-]+\.tar\.parts\.json$/), expect.stringMatching(/^llvm\.core-[\w-]+\.wasm\.parts\.json$/)]);
    expect(asked.filter((n) => /^llvm\.core-[\w-]+\.part\d\.wasm$/.test(n))).toHaveLength(4);
    expect(asked.filter((n) => /^llvm-resources-[\w-]+\.part\d\.tar$/.test(n))).toHaveLength(2);
    expect(asked.filter((n) => /^llvm\.core-[\w-]+\.wasm$|^llvm-resources-[\w-]+\.tar$/.test(n))).toEqual([]);

    // Kept whole in Cache Storage: a reload compiles with no part downloaded again.
    await expect.poll(() => page.evaluate(async () => (await (await caches.open('odyssey-toolchains-v1')).keys()).map((r) => new URL(r.url).pathname.replace(/^.*\//, '')).sort()), { timeout: 30_000 }).toEqual(
      expect.arrayContaining([expect.stringMatching(/^llvm\.core-[\w-]+\.wasm$/), expect.stringMatching(/^llvm-resources-[\w-]+\.tar$/)]),
    );
    asked.length = 0;
    await page.reload();
    await compileError();
    expect(asked.filter((n) => /\.part\d\.|parts\.json/.test(n))).toEqual([]);
  });
});

test.describe('problem: two-sum in Java (the default language)', () => {
  test('Java: opens first for a new learner; a correct solution passes Submit with TeaVM javac; a compile error is marked on its line', async ({ page }) => {
    test.setTimeout(150_000);
    await openProblem(page, 't0002', null);
    await showPane(page, 'Code');
    await expect(page.getByLabel('Language', { exact: true })).toHaveValue('java');
    await expect(page.getByRole('textbox', { name: 'Your solution' })).toContainText('public int[] solve(int[] nums, int target)');
    await (await editor(page)).fill(
      [
        'import java.util.*;',
        '',
        'class Solution {',
        '    public int[] solve(int[] nums, int target) {',
        '        Map<Integer, Integer> seen = new HashMap<>();',
        '        for (int j = 0; j < nums.length; j++) {',
        '            Integer i = seen.get(target - nums[j]);',
        '            if (i != null) return new int[] { i, j };',
        '            seen.putIfAbsent(nums[j], j);',
        '        }',
        '        return new int[0];',
        '    }',
        '}',
      ].join('\n'),
    );
    await press(page, 'Submit');
    await expect(page.locator('.bjudge__report[data-passed="true"]')).toContainText(/Passed all \d+ tests\./, { timeout: 120_000 });
    await expect(page.locator('.bjudge__report')).toContainText('Compiled in this browser');

    // Line 3 is missing its semicolon: javac's message is listed and names that line.
    await (await editor(page)).fill('class Solution {\n    public int[] solve(int[] nums, int target) {\n        int x = 1\n        return new int[0];\n    }\n}');
    await press(page, 'Run');
    await expect(page.getByText('Your code did not compile.')).toBeVisible({ timeout: 120_000 });
    await closeSheet(page);
    await expect(page.getByRole('region', { name: 'Compiler messages' })).toContainText('Solution.java:3');
  });
});

test.describe('problem: binary-search', () => {
  test('finds a value in custom input and refuses unsorted input', async ({ page }) => {
    await openProblem(page, 't0003');
    const sim = await simulateSolution(page);
    // 9 is at index 4 of -1, 0, 3, 5, 9, 12.
    await runInput(page, sim, { 'Sorted numbers': '-1, 0, 3, 5, 9, 12', Find: '9' });
    await expect(sim.getByLabel('Variables after this line')).toContainText('[-1, 0, 3, 5, 9, 12]');

    await sim.getByRole('slider', { name: 'Step' }).press('End');
    await expect(sim.locator('.simws__answer')).toHaveText('The code returns 4.');
    await activate(sim.getByRole('button', { name: 'Reset to the first step' }), page);
    await expect(sim.locator('.simws__count')).toContainText('Step 1 of');

    await runInput(page, sim, { 'Sorted numbers': '5, 1, 3', Find: '3' });
    await expect(sim.getByRole('alert')).toBeVisible();
    await expect(sim.getByLabel('Sorted numbers', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  });

  test('playground: a value-not-index answer is marked wrong', async ({ page }) => {
    await openProblem(page, 't0003');
    await playground(page, 'function solve({ nums, target }) {\n  return nums.includes(target) ? target : -1;\n}');
    await expect(page.locator('.pcases__chip[data-status="wrong"]').first()).toBeVisible({ timeout: 30_000 });
  });
});

/**
 * Every other algorithm, driven the same way: the Solution tab shows its code with a line's note,
 * the simulation of the reference runs its first example and returns exactly what the brute-force
 * answer gives (the Output the Problem tab computes for that example), the step controls move both
 * ways through the recorded run, and the reference solution passes every example in the
 * playground's worker.
 *
 * `status.test.ts` reads this table, so an algorithm is shown as browser-verified only while
 * its row is here.
 */
const DRIVEN: ReadonlyArray<readonly [string, string]> = [
  ['t0012', 'kadane'],
  ['t1013', 'insertion-sort'],
  ['t0261', 'max-ones-k-flips'],
  ['t0004', 'reverse-list'],
  ['t0102', 'next-greater'],
  ['t0005', 'level-order'],
  ['t0140', 'min-heap'],
  ['t0109', 'dijkstra'],
  ['t0006', 'islands-8dir'],
  ['t0133', 'meetings'],
  ['t0008', 'climbing-stairs'],
  ['t0025', 'lcs'],
  ['t0063', 'single-number'],
  ['t0007', 'subsets'],
  ['t0011', 'trie'],
  ['t0810', 'dsu'],
  ['t0836', 'sieve'],
  ['t0172', 'kmp-lps'],
  ['t1150', 'hotel-queries'],
];

for (const [catalogueId, algorithmId] of DRIVEN) {
  test.describe(`driven: ${algorithmId}`, () => {
    test('runs, steps both ways, and its reference passes the playground', async ({ page }) => {
      await openProblem(page, catalogueId);
      // The first example's Output on the Problem tab is computed by the brute-force answer.
      await leftTab(page, 'Problem');
      const expected = ((await page.locator('.pex__row[data-out] dd').first().textContent()) ?? '').trim();
      expect(expected).not.toBe('');

      await openSolution(page);
      await expect(page.locator('.bsol .bcode__line[data-active]')).toHaveCount(1);
      await expect(page.getByRole('region', { name: 'Explanation of the selected line' })).toContainText(/Line \d+/);

      const sim = await simulateSolution(page);
      const count = sim.locator('.simws__count');
      await expect(count).toContainText('Step 1 of');
      await activate(sim.getByRole('button', { name: 'Next step' }), page);
      await expect(count).toContainText('Step 2 of');
      await sim.getByRole('slider', { name: 'Step' }).press('End');
      const [at, of] = await stepOf(count);
      expect(at).toBe(of);
      // The reference, run in the browser on that example, agrees with brute force.
      await expect(sim.locator('.simws__answer')).toHaveText(`The code returns ${expected}.`);
      await activate(sim.getByRole('button', { name: 'Previous step' }), page);
      await expect(count).toContainText(`Step ${String(of - 1)} of`);
      expect(await sim.locator('.simws__line[data-active]').count()).toBeGreaterThan(0);
      await page.keyboard.press('Escape');
      await expect(sim).toHaveCount(0);

      await loadReference(page);
      await press(page, 'Run');
      await expect(page.locator('.pcases__chip').first()).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('.pcases__chip:not([data-status="pass"])')).toHaveCount(0);
    });
  });
}
