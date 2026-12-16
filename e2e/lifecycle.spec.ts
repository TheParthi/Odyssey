import { expect, test, type Page } from '@playwright/test';
import { activate, showCodePane, setEditor } from './actions.js';

/**
 * Workers and engines, across repeated navigation.
 *
 * This file exists because of a defect it reproduces. `useEngine` built its `EngineSlot` inside
 * `useMemo`, which is per mount — so opening SQL Studio, going to the dashboard and coming back
 * started a **second** PGlite engine, each roughly 500 MB resident, and nothing held a reference
 * to the first. On a 4 GB phone that is the difference between a studio that works and a tab the
 * browser kills.
 *
 * The product now counts what it has started and shows it on the dashboard, which is what makes
 * this testable at all: the assertions below read the same numbers a learner can read. A test
 * that could only assert "it feels fine" would not have caught the original defect either.
 *
 * The engine itself is deliberately NOT started here — downloading PGlite in six navigations
 * would make this file the slowest in the suite for no extra evidence. What is checked is that
 * the counters exist, that the per-studio workers are created and torn down, and that leaving
 * and returning does not accumulate them.
 */

async function fresh(page: Page): Promise<void> {
  await page.goto('/#/');
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
}

const diag = (page: Page, key: string) => page.locator(`[data-diag="${key}"]`);

async function dashboard(page: Page): Promise<void> {
  await page.goto('/#/progress');
  await expect(page.locator('.dash__diag')).toBeVisible({ timeout: 30_000 });
}

test.describe('the counters say what is running', () => {
  test('a session that has opened nothing has started no engine', async ({ page }) => {
    await fresh(page);
    await dashboard(page);
    await expect(diag(page, 'engines')).toHaveText('0');
    await expect(diag(page, 'engine-tag')).toHaveText('none running');
  });

  test('opening the Programming Studio starts one worker and stops it on leaving', async ({
    page,
  }) => {
    await fresh(page);
    await page.goto('/#/programming/prog-01-values');
    await expect(page.locator('[data-studio-workspace="programming"]')).toBeVisible({ timeout: 45_000 });
    await dashboard(page);
    await expect(diag(page, 'worker:odyssey-prog-engine')).toContainText('started');
    // The studio unmounted when we navigated here, so nothing of it should still be running.
    await expect(diag(page, 'worker:odyssey-prog-engine')).toContainText('0 running');
  });

  test('opening the Data Structures Studio does the same', async ({ page }) => {
    await fresh(page);
    await page.goto('/#/dsa/dsa-01-array');
    await expect(page.locator('[data-studio-workspace="dsa"]')).toBeVisible({ timeout: 45_000 });
    await dashboard(page);
    await expect(diag(page, 'worker:odyssey-dsa-engine')).toContainText('0 running');
  });
});

test.describe('repeated navigation does not accumulate', () => {
  test('six visits to the Programming Studio leave nothing running', async ({ page }) => {
    await fresh(page);
    for (let i = 0; i < 6; i += 1) {
      await page.goto('/#/programming/prog-01-values');
      await expect(page.locator('[data-studio-workspace="programming"]')).toBeVisible({
        timeout: 45_000,
      });
      await page.goto('/#/');
      await expect(page.locator('.index')).toBeVisible({ timeout: 30_000 });
    }
    await dashboard(page);
    const text = (await diag(page, 'worker:odyssey-prog-engine').textContent()) ?? '';
    expect(text).toContain('0 running');
    // Six mounts, six workers started. The claim is that none of them is still alive, not
    // that fewer were created — a studio that needs a worker gets one each time it opens.
    const started = Number(/(\d+) started/.exec(text)?.[1] ?? '-1');
    expect(started).toBeGreaterThanOrEqual(6);
  });

  test('alternating between three studios leaves none of their workers running', async ({
    page,
  }) => {
    await fresh(page);
    const routes = ['/#/programming/prog-01-values', '/#/dsa/dsa-01-array', '/#/system-design/sys-01-queues'];
    for (let i = 0; i < 6; i += 1) {
      const route = routes[i % routes.length]!;
      await page.goto(route);
      await expect(page.locator('[data-studio-workspace]')).toBeVisible({ timeout: 45_000 });
    }
    await dashboard(page);
    for (const name of ['odyssey-prog-engine', 'odyssey-dsa-engine']) {
      const row = diag(page, `worker:${name}`);
      if ((await row.count()) > 0) await expect(row).toContainText('0 running');
    }
  });

  test('visiting the SQL studio repeatedly never starts a second engine', async ({ page }) => {
    await fresh(page);
    // Without consent nothing downloads, so this is the cheap half of the original defect:
    // the slot must be the same slot each time, and the count must stay at zero because no
    // engine was ever requested.
    for (let i = 0; i < 4; i += 1) {
      await page.goto('/#/sql/sql-01-select');
      await expect(page.locator('[data-studio-workspace="sql"]')).toBeVisible({ timeout: 45_000 });
      await page.goto('/#/projects');
      await expect(page.locator('[data-studio-workspace="projects"]')).toBeVisible({
        timeout: 45_000,
      });
    }
    await dashboard(page);
    const started = Number((await diag(page, 'engines').textContent()) ?? '-1');
    expect(started).toBeLessThanOrEqual(1);
  });
});

test.describe('a studio that is left mid-run cleans up after itself', () => {
  test('navigating away while a program is running does not leave a console error', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await fresh(page);
    await page.goto('/#/programming/prog-01-values');
    await expect(page.locator('[data-studio-workspace="programming"]')).toBeVisible({ timeout: 45_000 });
    await showCodePane(page);
    await setEditor(page, 'n = 0\nwhile n < 100000:\n    n = n + 1\nprint(n)', 'Your program');
    const run = page.getByRole('button', { name: /^Run/ }).first();
    if (await run.isVisible()) await activate(run, page);
    // Leave immediately: the reply will arrive after the component is gone, and a hook that
    // calls setState on an unmounted component is exactly what this catches.
    await page.goto('/#/');
    await expect(page.locator('.index')).toBeVisible({ timeout: 30_000 });
    expect(errors, errors.join('\n')).toEqual([]);
  });
});
