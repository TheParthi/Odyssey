import { expect, test } from '@playwright/test';

/**
 * A part the page can do without is lost on the way. The page must stay. Found 2026-12-16: the front
 * page's moving picture was not guarded, so one dropped file replaced the whole site with "Odyssey
 * stopped unexpectedly"; the streak's window had the same gap.
 */
test('the front page stays when its moving picture does not arrive', async ({ page }) => {
  let lost = 0;
  await page.route(/assets\/HomeStage/, (r) => {
    lost += 1;
    return r.abort();
  });
  await page.goto('/#/');
  await expect.poll(() => lost, { timeout: 30_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  await expect(page.getByText('Odyssey stopped unexpectedly.')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the page stays when the streak’s window does not arrive', async ({ page }) => {
  let lost = 0;
  await page.route(/assets\/StreakParty/, (r) => {
    lost += 1;
    return r.abort();
  });
  await page.goto('/#/settings');
  await expect(page.getByRole('heading', { name: 'Settings' }).first()).toBeVisible();
  await page.locator('.fire').click();
  await expect.poll(() => lost, { timeout: 30_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  await expect(page.getByText('Odyssey stopped unexpectedly.')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Settings' }).first()).toBeVisible();
});
