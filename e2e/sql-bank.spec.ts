import { expect, test, type Page } from '@playwright/test';
import { activate, setEditor, showCodePane } from './actions.js';

/**
 * The SQL problem bank, driven in a real browser against the real PGlite engine.
 *
 * `status.ts` claims "Visualization verified in a browser" only for the problems in its
 * BROWSER_VERIFIED list, and `status.test.ts` checks that every one of them has a
 * `test.describe('problem: <id>')` block here. Remove a block and that unit test fails, so the
 * claim on screen cannot outlive the evidence for it.
 *
 * Expected values are worked out by hand from each problem's sample data, not read from the
 * page, so a page that showed its own output back would not pass.
 */

async function openProblem(page: Page, catalogueId: string) {
  await page.goto(`/#/sql/problem-${catalogueId}`);
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
}

/** The editor is the right half of the problem page; below 768 it is under Code. */
async function playground(page: Page) {
  await showCodePane(page);
  await expect(page.getByRole('textbox', { name: 'Your SQL query' })).toBeVisible();
}

async function run(page: Page, sql: string) {
  await setEditor(page, sql);
  await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
}

const results = (page: Page) => page.locator('.results').getByRole('group', { name: 'Query results' });
const step = (page: Page) => page.locator('.strace__step');

test.describe('the SQL bank', () => {
  test('lists all 377 records and filters to the problems with a workspace', async ({ page }) => {
    await page.goto('/#/sql/bank');
    await expect(page.locator('.ltool__count')).toHaveText('377 problems', { timeout: 30_000 });
    await activate(page.getByRole('button', { name: 'Filters' }), page);
    const builtBox = page.getByRole('checkbox', { name: 'Has a workspace' });
    await builtBox.check();
    await expect(page.locator('.ltool__count')).toContainText('of 377 problems match');
    const built = await page.locator('.lrow--item').count();
    expect(built).toBeGreaterThanOrEqual(15);
    await expect(page.locator('.lrow--item:not([data-built])')).toHaveCount(0);
    await builtBox.uncheck();
    await page.getByLabel('Search titles').fill('zzzz no such problem');
    await expect(page.locator('.ltool__count')).toContainText('0 of 377');
  });

  test('a catalogued-only problem says so and shows nothing invented', async ({ page }) => {
    // lc2097 (Valid Arrangement of Pairs) is not a database problem: it is built in the DSA bank,
    // so in the SQL bank it is catalogued only. (tuf6 and lc185, used here before, now have workspaces.)
    await page.goto('/#/sql/problem-lc2097');
    await expect(page.getByText('This problem is catalogued, and has no workspace yet.')).toBeVisible({ timeout: 30_000 });
    // No workspace: no editor anywhere on the page.
    await expect(page.locator('[aria-label="Your SQL query"]')).toHaveCount(0);
  });

  test('a problem whose source page was opened says so, links it, and names no brand', async ({ page }) => {
    // tuf6 was opened in the owner's browser on 2026-12-08 (tuf-facts.ts) and has its own workspace.
    // The date and the link are the same two facts the per-source line used to carry; since the
    // credit moved to #/credits (owner, 2026-12-11) the date is reported by the status ladder and
    // the page is reached from the one credit line, with no site name in it.
    await page.goto('/#/sql/problem-tuf6');
    // It has a workspace: the editor exists (below 768 it waits under Code).
    await expect(page.locator('[aria-label="Your SQL query"]')).toHaveCount(1, { timeout: 30_000 });
    // Provenance sits at the end of the Problem tab, under its own disclosure (13 Dec).
    await activate(page.getByText('Where this problem comes from'), page);
    await expect(page.getByText(/the page was opened on 8 December 2026/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'the source page for this problem' })).toHaveAttribute('href', /^https:\/\/takeuforward\.org\/practice\/sql\//);
    await expect(page.getByRole('link', { name: 'Sources and credits' }).first()).toHaveAttribute('href', '#/credits/sql-checklist');
    for (const brand of ['TakeUForward', 'TUF ', 'LC ']) {
      await expect(page.locator('main')).not.toContainText(brand);
    }
  });

  test('an unknown address is a lost state with a way back', async ({ page }) => {
    await page.goto('/#/sql/problem-nope');
    await expect(page.getByText('There is no SQL problem with that address.')).toBeVisible({ timeout: 30_000 });
    await activate(page.getByRole('button', { name: 'Open the SQL problem bank' }), page);
    await expect(page.locator('.ltool__count')).toBeVisible();
  });
});

test.describe('problem: low-bonus', () => {
  test('the LEFT JOIN trace shows the real candidate pairs, and a correct query passes every dataset', async ({ page }) => {
    await openProblem(page, 'lc577');
    await playground(page);
    await run(
      page,
      'select e.name, b.amount\nfrom employees e\nleft join bonuses b on b.employee_id = e.id\nwhere b.amount < 1000 or b.amount is null\norder by e.name;',
    );
    await expect(page.getByRole('status').filter({ hasText: 'Matches the expected output for this test.' })).toBeVisible({ timeout: 60_000 });
    // Arun 500, Bhavna none, Divya 999, Ehsan none — by hand from the sample.
    await expect(results(page).getByRole('row')).toHaveCount(5);

    // Step 1: the two input tables, 5 employees and 3 bonuses.
    await expect(step(page).getByRole('heading', { name: 'FROM — the input tables' })).toBeVisible();
    await expect(step(page)).toContainText('employees (as e): 5 rows; bonuses (as b): 3 rows');
    // Step 2: 5 × 3 = 15 pairs, 3 of them match; Bhavna and Ehsan are kept with NULL.
    await activate(page.getByRole('button', { name: 'Next step' }), page);
    await expect(step(page).getByRole('heading', { name: 'LEFT JOIN bonuses b' })).toBeVisible();
    await expect(step(page)).toContainText('15 candidate pairs: 3 true');
    await expect(step(page)).toContainText('The join produced 5 rows, 2 of them padded with NULL');
    // Step 3: WHERE keeps 4 of the 5 joined rows (Chetan's 2,500 fails).
    await activate(page.getByRole('button', { name: 'Next step' }), page);
    await expect(step(page).getByRole('heading', { name: 'WHERE — filter rows' })).toBeVisible();
    // And back again.
    await activate(page.getByRole('button', { name: 'Previous step' }), page);
    await expect(step(page).getByRole('heading', { name: 'LEFT JOIN bonuses b' })).toBeVisible();

    await activate(page.getByRole('button', { name: 'Submit', exact: true }), page);
    const every = page.getByRole('list', { name: 'Every test' });
    await expect(every.locator('li[data-verdict="pass"]')).toHaveCount(3, { timeout: 60_000 });
  });

  test('the WHERE that undoes the LEFT JOIN is caught, with the expected output shown', async ({ page }) => {
    await openProblem(page, 'lc577');
    await playground(page);
    await run(page, 'select e.name, b.amount\nfrom employees e\nleft join bonuses b on b.employee_id = e.id\nwhere b.amount < 1000\norder by e.name;');
    await expect(page.getByRole('status').filter({ hasText: 'Does not match the expected output for this test.' })).toBeVisible({ timeout: 60_000 });
    // Only Arun and Divya survive: a header row plus two.
    await expect(results(page).getByRole('row')).toHaveCount(3);
    await expect(page.getByText('Expected output for this test', { exact: true })).toBeVisible();
  });
});

test.describe('problem: large-classes', () => {
  test('the HAVING step shows each group and which one it kept', async ({ page }) => {
    await openProblem(page, 'tuf21');
    await playground(page);
    await run(page, 'select course\nfrom enrolments\ngroup by course\nhaving count(distinct student) >= 5\norder by course;');
    await expect(page.getByRole('status').filter({ hasText: 'Matches the expected output for this test.' })).toBeVisible({ timeout: 60_000 });
    await activate(page.getByRole('button', { name: 'Next step' }), page);
    await expect(step(page).getByRole('heading', { name: 'GROUP BY and HAVING' })).toBeVisible();
    // Italian, Pottery, Welding; only Pottery has five different students.
    await expect(step(page)).toContainText('3 groups');
    await expect(step(page)).toContainText('HAVING kept 1 of them');

    // COUNT(*) lets Welding's duplicate sign-up through.
    await run(page, 'select course\nfrom enrolments\ngroup by course\nhaving count(*) >= 5\norder by course;');
    await expect(page.getByRole('status').filter({ hasText: 'Does not match the expected output for this test.' })).toBeVisible({ timeout: 60_000 });
  });
});

test.describe('problem: top-travellers', () => {
  test('the editable copy takes a change, and Reset data puts the sample back', async ({ page }) => {
    await openProblem(page, 'lc1407');
    await playground(page);
    await page.getByLabel('Test data', { exact: true }).selectOption('lab');
    await run(page, 'insert into rides (id, user_id, distance) values (6, 5, 500)');
    await expect(page.getByText('The editable copy has been changed since it was last reset.')).toBeVisible({ timeout: 60_000 });

    await run(page, 'select coalesce(sum(distance), 0) as zoya from rides where user_id = 5');
    await expect(results(page).getByRole('cell', { name: '500', exact: true })).toBeVisible({ timeout: 30_000 });

    await activate(page.getByRole('button', { name: 'Reset data' }), page);
    await expect(page.getByText('The editable copy was rebuilt from the sample data.')).toBeVisible({ timeout: 30_000 });
    await run(page, 'select coalesce(sum(distance), 0) as zoya from rides where user_id = 5');
    await expect(results(page).getByRole('cell', { name: '0', exact: true })).toBeVisible({ timeout: 30_000 });
  });

  test('grouping by name merges the two Ravis and fails the check', async ({ page }) => {
    await openProblem(page, 'lc1407');
    await playground(page);
    await run(
      page,
      'select u.name, coalesce(sum(r.distance), 0) as travelled\nfrom users u\nleft join rides r on r.user_id = u.id\ngroup by u.name\norder by travelled desc, u.name;',
    );
    await expect(page.getByRole('status').filter({ hasText: 'Does not match the expected output for this test.' })).toBeVisible({ timeout: 60_000 });
    // Ravi 200 + Ravi 50 = 250 in one row.
    await expect(results(page).getByRole('cell', { name: '250', exact: true })).toBeVisible();
  });
});
