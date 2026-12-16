import { expect, test } from '@playwright/test';
import { activate, headingsAcrossTabs, openLeftTab, toLessons } from './actions.js';

/**
 * The System Design interview prompts (`#/system-design/interview`,
 * `#/system-design/interview-<id>`), in a real browser. Counts come from the data (18 prompts,
 * 18 §5 sections plus Experiments and Exercises = 20 section headings on each page); the
 * experiment verdict is the engine's own check against the expected bottleneck.
 */
test.describe('the System Design interview prompts', () => {
  test('lists all 18 prompts and narrows by search, with an empty state', async ({ page }) => {
    await page.goto('/#/system-design/interview');
    await expect(page.getByRole('heading', { name: 'System Design interview prompts', level: 2 })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.ilist__open')).toHaveCount(18);
    await page.getByLabel('Search titles').fill('zzz no such prompt');
    await expect(page.locator('.ilist__open')).toHaveCount(0);
  });

  test('a prompt page shows its credit, all sections, and runs an experiment', async ({ page }) => {
    await page.goto('/#/system-design/interview-sdi-01');
    await expect(page.locator('h2').first()).toBeVisible({ timeout: 30_000 });
    // The credit block moved to the Credits page (owner, 2026-12-11): one neutral line remains.
    await expect(page.getByRole('link', { name: 'Sources and credits' }).first()).toHaveAttribute('href', '#/credits/sd-interview');
    // The sections are filed under the six interview steps; all 20 headings are still there.
    const h3 = await headingsAcrossTabs(page, ['Requirements', 'Estimate', 'Design', 'Check targets', 'Break it', 'Rubric review']);
    expect(h3).toHaveLength(20);
    await openLeftTab(page, 'Break it');
    await activate(page.getByRole('button', { name: 'Run this experiment' }).first(), page);
    await expect(page.getByText('Matches the expected result.').first()).toBeVisible();
  });

  test('an unknown prompt says so and offers the way back', async ({ page }) => {
    await page.goto('/#/system-design/interview-sdi-99');
    await expect(page.getByRole('button', { name: 'Open the list of prompts' })).toBeVisible({ timeout: 30_000 });
  });

  test('the System Design lessons link to the prompts', async ({ page }) => {
    await page.goto('/#/system-design');
    // The studio opens at its bank (mandate §14); the lessons are one button away.
    await toLessons(page);
    await activate(page.getByRole('button', { name: 'Open the interview prompts' }), page);
    await expect(page).toHaveURL(/#\/system-design\/interview$/);
  });
});
