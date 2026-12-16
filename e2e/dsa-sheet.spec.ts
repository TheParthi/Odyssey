import { expect, test } from '@playwright/test';
import { activate, expandAll } from './actions.js';

/**
 * The Odyssey Sheet screen (`#/dsa/sheet`) and the lesson pages it opens, in a real browser.
 *
 * Expected values come from the frozen sheet file (495 positions, 20 steps, position 1 is the
 * lesson "Breaking The Myth" and position 13 is the problem "Pattern 1"), not from the page.
 */
test.describe('the Odyssey Sheet', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/dsa/sheet');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Odyssey Sheet', level: 2 })).toBeVisible({ timeout: 30_000 });
  });

  test('credits its source through the Credits page, and shows all 20 steps and all 495 positions', async ({ page }) => {
    // The credit used to be printed here with the source's name. The owner moved it to one Credits
    // page (2026-12-11), so this asserts the same credit at the same strength, one click away.
    await expect(page.locator('.bsheet__credit')).toContainText('taken from a published sheet');
    const toCredits = page.getByRole('link', { name: 'Sources and credits' });
    await expect(toCredits).toHaveAttribute('href', '#/credits/a2z-sheet');
    await expect(page.locator('.lpage')).not.toContainText('takeUforward');
    // 20 step headers; closed steps are not rendered, so Expand all brings every position in.
    await expect(page.locator('h3 .lrow--group')).toHaveCount(20);
    await expect(page.locator('.ltool__count')).toHaveText('495 positions');
    await expandAll(page);
    await expect(page.locator('.lrow--item')).toHaveCount(495);
  });

  test('the credit line opens the Credits page, which names the sheet and its author in full', async ({ page }) => {
    // The other half of the credit that used to be printed on the sheet screen. Same claim, same
    // strength, one page: the source's full name, what was taken, and the live link.
    await activate(page.getByRole('link', { name: 'Sources and credits' }), page);
    await expect(page.getByRole('heading', { level: 1, name: 'Credits' })).toBeVisible({ timeout: 30_000 });
    const section = page.locator('#a2z-sheet');
    await expect(section).toContainText("Striver's A2Z DSA Sheet by takeUforward");
    await expect(section).toContainText('495 positions in 20 steps');
    await expect(section.getByRole('link', { name: /The live sheet/ })).toHaveAttribute('href', /takeuforward\.org/);
  });

  test('a lesson position opens Odyssey’s lesson, without the problem status ladder', async ({ page }) => {
    await activate(page.getByRole('button', { name: /^1\. Breaking The Myth/ }), page);
    await expect(page).toHaveURL(/#\/dsa\/problem-a001$/);
    await expect(page.locator('.bprob__title')).toHaveText('Breaking The Myth');
    await expect(page.getByRole('heading', { name: "The lesson, in Odyssey's words" })).toBeVisible();
    await expect(page.locator('.blesson__example')).toBeVisible();
    // A lesson is not a problem, so the problem status ladder (which would say "Not written yet")
    // is not shown for it.
    await expect(page.locator('.bprob__status')).toHaveCount(0);
    await activate(page.getByRole('button', { name: 'Back to the sheet' }), page);
    await expect(page).toHaveURL(/#\/dsa\/sheet$/);
    await expect(page.getByRole('heading', { name: 'Odyssey Sheet', level: 2 })).toBeVisible();
  });

  test('a problem opened from the bank list has no way back to the sheet', async ({ page }) => {
    await page.goto('/#/dsa/problem-t0896');
    await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Back to the sheet' })).toHaveCount(0);
  });

  test('a problem position opens its workspace', async ({ page }) => {
    await page.getByLabel('Search titles').fill('Pattern 1');
    await expect(page.locator('.ltool__count')).toContainText('of 495 positions match');
    await activate(page.getByRole('button', { name: /^13\. Pattern 1/ }), page);
    await expect(page).toHaveURL(/#\/dsa\/problem-t0896$/);
    // The workspace opens on the problem; its solution is a deliberate reveal (UI standard §13).
    await activate(page.getByRole('tab', { name: 'Solution', exact: true }), page);
    await activate(page.getByRole('button', { name: 'Show the solution now' }), page);
    // The solution is there (its code and a line's note), and its one action opens the simulation.
    // A new learner's language is Java (2026-12-14), and this test starts from cleared storage,
    // so the code arrives as the Java listing; the line notes belong to the JavaScript listing
    // and the page says so. Both are held: the Java code is shown, then JavaScript is chosen and
    // exactly one line is the selected one, as this test has always asserted.
    const language = page.locator('.bsol').getByLabel('Language', { exact: true });
    await expect(language).toHaveValue('java', { timeout: 30_000 });
    const java = page.getByRole('list', { name: 'Solution listing, Java' });
    await expect(java).toBeVisible({ timeout: 30_000 });
    expect(await java.locator('.bsol__listing-line').count()).toBeGreaterThan(1);
    await expect(page.getByText(/The line-by-line explanations are written for the JavaScript listing/)).toBeVisible();
    await language.selectOption('javascript');
    await expect(page.locator('.bsol .bcode__line[data-active]')).toHaveCount(1, { timeout: 30_000 });
    await activate(page.getByRole('button', { name: 'Simulate optimal', exact: true }), page);
    const sim = page.getByRole('region', { name: /^Simulation of/ });
    await expect(sim.locator('canvas')).toBeVisible({ timeout: 100_000 });
    await expect(sim.locator('.simws__count')).toContainText('Step 1 of');
  });

  test('a search with no match says so', async ({ page }) => {
    await page.getByLabel('Search titles').fill('zzz no such title');
    await expect(page.locator('.lrow--item')).toHaveCount(0);
    await expect(page.getByText(/No position matches/)).toBeVisible();
  });
});
