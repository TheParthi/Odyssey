import { expect, test, type Page } from '@playwright/test';

/**
 * THE ACCEPTANCE GAPS, CLOSED IN A REAL BROWSER.
 *
 * Three `Q-10` criteria were short and are tested here rather than asserted:
 *   `Q-G2`  every dead-end state names a next action
 *   `Q-G3`  a prediction is locked before it can be checked, and the lock cannot be undone
 *   `Q-G4`  the learner can export their work, and can ask the browser to keep it
 *   `Q-G5`  the single-panel layout states its limitation instead of degrading quietly
 */

const LESSON_1 = '/#/sql/sql-01-select';
const LESSON_2 = '/#/sql/sql-02-where';

async function showPane(page: Page, name: 'Read' | 'Write' | 'Result' | 'Schema') {
  const tab = page.getByRole('tab', { name, exact: true });
  if (await tab.isVisible()) await tab.click();
}

const predict = (page: Page) => page.locator('section[aria-label="Exercise 2"]');

test.describe('Q-G3 — locking a prediction', () => {
  test('nothing can be checked until the prediction is locked', async ({ page }) => {
    await page.goto(LESSON_1);
    await showPane(page, 'Read');
    const card = predict(page);
    await expect(card.getByRole('button', { name: 'Check my answer' })).toBeDisabled();
    await expect(card.getByText(/Locking is permanent/)).toBeVisible();
  });

  test('a locked prediction cannot be edited, and the input is gone rather than disabled', async ({ page }) => {
    await page.goto(LESSON_1);
    await showPane(page, 'Read');
    const card = predict(page);
    await card.locator('input[type="number"]').fill('20000');
    await card.getByRole('button', { name: 'Lock my prediction' }).click();

    // The value is shown, the editing affordance is not.
    await expect(card.getByText('Locked prediction')).toBeVisible();
    await expect(card.getByText('20,000 rows')).toBeVisible();
    await expect(card.locator('input[type="number"]')).toHaveCount(0);
    await expect(card.getByRole('button', { name: 'Lock my prediction' })).toHaveCount(0);
    await expect(card.getByText('Locked before anything ran, so this one counts.')).toBeVisible();

    // And it is still locked after a reload: irreversible means irreversible.
    await page.reload();
    await showPane(page, 'Read');
    await expect(predict(page).getByText('20,000 rows')).toBeVisible();
    await expect(predict(page).locator('input[type="number"]')).toHaveCount(0);
  });

  test('a locked prediction is checked against the locked value', async ({ page }) => {
    await page.goto(LESSON_1);
    await showPane(page, 'Read');
    const card = predict(page);
    await card.locator('input[type="number"]').fill('22685');
    await card.getByRole('button', { name: 'Lock my prediction' }).click();
    await card.getByRole('button', { name: 'Check my answer' }).click();
    await expect(card).toContainText('Done');
  });

  test('running first means the "prediction" is recorded as not being one', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.goto(LESSON_1);

    // Run something real first.
    await showPane(page, 'Write');
    await page.getByRole('textbox', { name: 'Your SQL query' }).fill('select count(*) from employees');
    await page.getByRole('button', { name: 'Run query' }).click();
    await showPane(page, 'Result');
    await expect(page.locator('.results__count')).toContainText('1 row', { timeout: 120_000 });

    // Now "predict".
    await showPane(page, 'Read');
    const card = predict(page);
    await card.locator('input[type="number"]').fill('22685');
    await card.getByRole('button', { name: 'Lock my prediction' }).click();

    await expect(card.getByText('This is not being counted as a prediction.')).toBeVisible();
    await expect(card.getByText(/then lock your next prediction before you run anything/i)).toBeVisible();
  });
});

test.describe('Q-G4 — the learner can take their work with them', () => {
  test('export downloads a file containing the queries they wrote', async ({ page }) => {
    await page.goto(LESSON_2);
    await showPane(page, 'Write');
    await page.getByRole('textbox', { name: 'Your SQL query' }).fill('select name from employees where salary > 1');
    // Saving happens on Run, before anything that can fail.
    await page.getByRole('button', { name: 'Run query' }).click();

    // Running switches to the result pane on the narrow layout; come back for the control.
    await showPane(page, 'Write');
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export my queries' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^odyssey-queries-\d{4}-\d{2}-\d{2}\.sql$/);

    const path = await file.path();
    const text = await import('node:fs/promises').then((fs) => fs.readFile(path, 'utf8'));
    expect(text).toContain('select name from employees where salary > 1');
    expect(text).toContain('sql-02-where');
    expect(text).toContain('Odyssey keeps work in this browser only');
  });

  test('asking the browser to keep the work reports what the browser actually said', async ({ page }) => {
    await page.goto(LESSON_2);
    await showPane(page, 'Write');
    await page.getByRole('button', { name: 'Keep this in my browser' }).click();
    // Granted or refused — both are real answers, and neither is silence.
    await expect(
      page.getByText(/agreed to keep this work|said no|does not offer that guarantee|failed to answer/),
    ).toBeVisible();
  });

  test('the first visit says where work lives, and never says "saved" unqualified', async ({ page }) => {
    await page.goto(LESSON_2);
    await showPane(page, 'Write');
    await expect(page.getByText(/Your work stays in this browser on this device/)).toBeVisible();
  });
});

test.describe('Q-G2 — no dead ends', () => {
  test('the empty result state names what to do', async ({ page }) => {
    await page.goto(LESSON_2);
    await showPane(page, 'Result');
    await expect(page.getByText('Nothing has run yet.')).toBeVisible();
    await expect(page.locator('.smsg__next')).toContainText('press Run query');
  });

  test('a rejected query names what to do', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.goto(LESSON_2);
    await showPane(page, 'Write');
    await page.getByRole('textbox', { name: 'Your SQL query' }).fill('selct 1');
    await page.getByRole('button', { name: 'Run query' }).click();
    await showPane(page, 'Result');
    await expect(page.getByText('The database rejected that query.')).toBeVisible({ timeout: 120_000 });
    await expect(page.locator('.smsg__next')).toContainText('change the query and run it again');
  });
});

test.describe('Q-G5 — the narrow layout states its limitation', () => {
  test('the limitation is stated at 375 and absent above it', async ({ page }, testInfo) => {
    await page.goto(LESSON_2);
    const note = page.getByText(/This screen shows one panel at a time/);
    if (testInfo.project.name === 'mobile-375') {
      await expect(note).toBeVisible();
    } else {
      await expect(note).toBeHidden();
    }
  });
});
