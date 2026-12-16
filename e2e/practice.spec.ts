import { expect, test, type Page } from '@playwright/test';
import { activate, openNav } from './actions.js';

/**
 * Cross-studio practice: the studio-home practice bar, the first-run tour, revision and the
 * practice record. Attempts are seeded straight into storage in the stored format, because the
 * judges that write them belong to the problem pages and are tested there.
 */

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString();

async function seed(page: Page, attempts: unknown[]) {
  await page.goto('/#/');
  await page.evaluate((a) => {
    localStorage.clear();
    localStorage.setItem('odyssey:attempts', JSON.stringify({ version: 1, attempts: a }));
  }, attempts);
}

const attempt = (p: Record<string, unknown>) => ({
  studio: 'lld', problemId: 'lld-01', language: 'java', at: day(-2), timeMs: 600_000, hintsUsed: 0, verdict: 'failed', mode: 'untimed', ...p,
});

test.describe('practice across studios', () => {
  test('a studio home says where you left off and what is next, from the real list order', async ({ page }) => {
    await seed(page, [attempt({})]);
    await page.goto('/#/lld');
    const card = page.getByRole('region', { name: 'Continue learning' });
    await expect(card).toBeVisible({ timeout: 30_000 });
    await expect(card.getByRole('heading', { name: 'Vending Machine' })).toBeVisible();
    await expect(card.getByText(/did not pass/)).toBeVisible();
    // lld-01 failed, so it is still the first problem without a pass: "Next" is not repeated.
    await expect(card.getByText('Next recommended')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Timed practice' })).toBeEnabled();
  });

  // The tour was removed at the owner's request (2026-12-12). The dialog's own open, Escape and
  // stays-dismissed behaviour is covered by FirstRunWalkthrough.test.tsx; here, that a first
  // visit reaches the problems with nothing offered or opened in the way, before and after reload.
  test('no tour stands between a first-time learner and the problems', async ({ page }) => {
    await seed(page, []);
    await page.goto('/#/dsa');
    for (let visit = 0; visit < 2; visit += 1) {
      await expect(page.getByRole('region', { name: 'Continue learning' })).toBeVisible({ timeout: 30_000 });
      await expect(page.getByRole('button', { name: 'Take the tour' })).toHaveCount(0);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.reload();
    }
  });

  test('revision lists a failed attempt as due, with the schedule stated', async ({ page }) => {
    await seed(page, [attempt({})]);
    await page.goto('/#/');
    await openNav(page);
    await activate(page.getByRole('button', { name: /Revision/ }), page);
    await expect(page.getByRole('heading', { name: 'Revision', level: 1 })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('again in 7 days, then 21').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Review .* now/ })).toHaveCount(1);
  });

  test('the progress page carries the practice record, and an unreadable history is reported, not overwritten', async ({ page }) => {
    await page.goto('/#/');
    await page.evaluate(() => localStorage.setItem('odyssey:attempts', '{"version":1,"attempts":"x"}'));
    await page.goto('/#/progress');
    await expect(page.getByRole('heading', { name: 'Practice record' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Your attempt history could not be read')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('odyssey:attempts'))).toBe('{"version":1,"attempts":"x"}');
  });
});
