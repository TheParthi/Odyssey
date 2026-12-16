import { expect, test, type Page } from '@playwright/test';
import { activate, expandAll } from './actions.js';

/**
 * The Low-Level Design problem bank (`#/lld/bank`, `#/lld/problem-<id>`), in a real browser.
 *
 * Expected values are worked out by hand from lld-01 (Vending Machine): stocking A1 "Chips" at 65
 * and inserting 25 three times gives balances 25, 50, 75, and buying A1 dispenses Chips with
 * change 75 − 65 = 10.
 */

/** The reference run is in the Solution tab, behind the deliberate reveal (UI standard §13). */
async function openRunPanel(page: Page) {
  await activate(page.getByRole('tab', { name: 'Solution', exact: true }), page);
  await activate(page.getByRole('button', { name: 'Show the solution now' }), page);
  await activate(page.getByText('Run it on a list of operations written as JSON'), page);
  return page.getByRole('region', { name: 'Run the design' });
}

test.describe('the LLD bank', () => {
  test('lists all 47 problems and narrows by search, with an empty state', async ({ page }) => {
    await page.goto('/#/lld/bank');
    await expect(page.getByRole('heading', { name: 'Low-Level Design problem bank', level: 2 })).toBeVisible({ timeout: 30_000 });
    await expandAll(page);
    await expect(page.locator('.lrow__open')).toHaveCount(47);
    await page.getByLabel('Search titles').fill('vending');
    await expect(page.locator('.lrow__open')).toHaveCount(2);
    await page.getByLabel('Search titles').fill('zzz no such design');
    await expect(page.locator('.lrow__open')).toHaveCount(0);
    await expect(page.getByText('No problem matches these filters.')).toBeVisible();
  });

  test('a problem page shows its credit and runs the opening script', async ({ page }) => {
    await page.goto('/#/lld/problem-lld-01');
    await expect(page.getByRole('heading', { name: 'Vending Machine', level: 2 })).toBeVisible({ timeout: 30_000 });
    // The credit paragraph moved to the Credits page (owner, 2026-12-11); the problem keeps one
    // neutral line that opens the section for the list this problem came from.
    await expect(page.getByRole('link', { name: 'Sources and credits' })).toHaveAttribute('href', '#/credits/awesome-lld');
    const run = await openRunPanel(page);
    await activate(run.getByRole('button', { name: 'Run', exact: true }), page);
    const output = page.getByText('"dispensed Chips, change 10"');
    await expect(output).toBeVisible();
    await expect(page.getByText('"balance 75"')).toBeVisible();
    await expect(page.locator('[role="alert"]')).toHaveCount(0);
  });

  test('broken JSON is refused with a message, not a blank result', async ({ page }) => {
    await page.goto('/#/lld/problem-lld-01');
    await expect(page.getByRole('heading', { name: 'Vending Machine', level: 2 })).toBeVisible({ timeout: 30_000 });
    const run = await openRunPanel(page);
    await page.getByLabel('Script (JSON)').fill('[ { "op": ');
    await activate(run.getByRole('button', { name: 'Run', exact: true }), page);
    await expect(page.locator('[role="alert"]').first()).toBeVisible();
  });

  test('an unknown problem says so and offers the way back', async ({ page }) => {
    await page.goto('/#/lld/problem-lld-99');
    await expect(page.getByText(/lld-99/).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Open the bank' })).toBeVisible();
  });

  // Opening the studio IS opening the bank now (the learning mandate §14): the studio's address
  // resolves to it, and Back from there leaves the studio rather than bouncing through a redirect.
  test('opening the LLD studio lands on the bank, and Back leaves the studio', async ({ page }) => {
    await page.goto('/#/');
    await page.goto('/#/lld');
    await expect(page).toHaveURL(/#\/lld\/bank$/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: /Low-Level Design/i }).first()).toBeVisible({ timeout: 30_000 });
    await page.goBack();
    await expect(page).toHaveURL(/#\/$/);
  });
});
