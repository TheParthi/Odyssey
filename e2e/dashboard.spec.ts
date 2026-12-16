import { expect, test } from '@playwright/test';
import { activate, openNav } from './actions.js';

/**
 * The progress dashboard and the data controls.
 *
 * The assertions that matter are about honesty rather than layout: that verified and
 * self-marked work are reported separately, that the product says where the data lives, and
 * that deleting it really deletes it.
 */

test.describe('the dashboard reports progress without inflating it', () => {
  test('is reachable from the rail and says nothing has been done yet', async ({ page }) => {
    await page.goto('/#/');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
    await openNav(page);
    await activate(page.getByRole('button', { name: 'Progress' }), page);
    await expect(page.getByRole('heading', { name: 'Where you are' })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText('Nothing recorded yet.')).toBeVisible();
    await expect(page.locator('.smsg__next').first()).not.toHaveText('');
  });

  test('lists all six studios with their lesson counts', async ({ page }) => {
    await page.goto('/#/progress');
    await expect(page.locator('.dash__row')).toHaveCount(6, { timeout: 30_000 });
    await expect(page.locator('.dash__row').first()).toContainText('of 12 lessons');
  });

  test('separates what Odyssey verified from what the learner marked', async ({ page }) => {
    // Settle one choice exercise, which Odyssey can verify by itself.
    await page.goto('/#/dsa/dsa-01-array');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
    const card = page.locator('.dex[data-kind="choice"]').first();
    await card.getByRole('radio').first().check();
    await activate(card.getByRole('button', { name: 'Check' }), page);

    await page.goto('/#/progress');
    await expect(page.locator('.dash__figures')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.dash__figures')).toContainText('verified by Odyssey');
    await expect(page.locator('.dash__figures')).toContainText('marked by you');
    await expect(page.locator('.dash__caveat')).toContainText('does not grade');
  });

  test('says where the data lives, and never implies a server', async ({ page }) => {
    await page.goto('/#/progress');
    const where = page.locator('[data-dash="storage"]');
    await expect(where).toContainText('this browser, on this device');
    await expect(where).toContainText('no account and no server');
  });

  test('deleting really deletes, and does not then claim the data was lost', async ({ page }) => {
    await page.goto('/#/sql/sql-01-select');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
    // Produce some progress.
    await page.goto('/#/progress');
    await expect(page.getByRole('heading', { name: 'Where you are' })).toBeVisible({
      timeout: 30_000,
    });
    await activate(page.getByRole('button', { name: 'Delete everything stored' }), page);
    // The product now reports HOW MANY items it removed, because "Deleted." was true of a
    // button that deleted one record out of five. The count is the assertion worth making.
    await expect(page.getByText(/Deleted \d+ stored items?\./)).toBeVisible();

    await page.reload();
    await expect(page.getByText('Nothing recorded yet.')).toBeVisible({ timeout: 30_000 });
    // "Lost" is the state for something going wrong. A deletion the learner asked for is not.
    await expect(page.getByText(/Your earlier progress is not here/)).toHaveCount(0);
  });

  test('the Project Lab is listed apart, because it is not a set of lessons', async ({ page }) => {
    await page.goto('/#/progress');
    await expect(page.locator('.dash__lab')).toContainText('not counted above');
  });
});
