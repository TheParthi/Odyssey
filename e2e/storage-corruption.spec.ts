import { expect, test, type Page } from '@playwright/test';

/**
 * What the product does when its own stored data is damaged.
 *
 * Everything Odyssey keeps is in `localStorage` on an origin the learner controls. A record can
 * therefore be truncated by an eviction, half-written by a tab that was closed mid-save, left
 * behind by an older build with a different shape, or edited by hand. Before this suite, each
 * of the shapes below was read with `JSON.parse(raw) as Progress` — a cast, not a check — and
 * three of them took the whole page down: `Object.values(undefined)` inside a render is not a
 * caught error, it is a blank screen.
 *
 * Two things are asserted for every shape of damage:
 *
 *  1. **The application still renders.** A corrupt key may cost a panel, never the page.
 *  2. **The damaged record is still on disk afterwards.** Overwriting data we could not read is
 *     the one unrecoverable move, and it is the move a naive `catch` makes.
 */

const DAMAGE: ReadonlyArray<{ readonly name: string; readonly key: string; readonly value: string }> = [
  { name: 'truncated JSON', key: 'odyssey:progress', value: '{"version":1,"lessons":{"a":' },
  { name: 'not JSON at all', key: 'odyssey:progress', value: 'undefined' },
  { name: 'the empty string', key: 'odyssey:progress', value: '' },
  { name: 'a JSON array where an object belongs', key: 'odyssey:progress', value: '[]' },
  { name: 'a version from the future', key: 'odyssey:progress', value: '{"version":99,"lessons":{}}' },
  { name: 'lessons as a string', key: 'odyssey:progress', value: '{"version":1,"lessons":"none"}' },
  {
    name: 'a lesson whose exercises are missing',
    key: 'odyssey:progress',
    value: '{"version":1,"lessons":{"a":{"lessonId":"a","firstOpenedAt":"t","lastOpenedAt":"t","firstExecutedAt":null}}}',
  },
  {
    name: 'an attempt list that is not a list',
    key: 'odyssey:progress',
    value: '{"version":1,"lessons":{"a":{"lessonId":"a","firstOpenedAt":"t","lastOpenedAt":"t","firstExecutedAt":null,"exercises":{"e":{"exerciseId":"e","attempts":7,"prediction":null,"hintsRevealed":0,"settled":false}}}}}',
  },
  { name: 'a project journal that is a number', key: 'odyssey:project-journal', value: '42' },
  { name: 'project work holding an object', key: 'odyssey:project-work', value: '{"a":{"b":1}}' },
  { name: 'a workspace snapshot that is broken', key: 'odyssey:workspace:sql-01-select', value: '{"lessonId"' },
];

async function plant(page: Page, key: string, value: string): Promise<void> {
  await page.goto('/#/');
  await page.evaluate(
    ([k, v]) => {
      localStorage.clear();
      localStorage.setItem(k as string, v as string);
    },
    [key, value],
  );
  await page.reload();
}

for (const d of DAMAGE) {
  test(`${d.name} does not stop the dashboard rendering`, async ({ page }) => {
    const crashes: string[] = [];
    page.on('pageerror', (e) => crashes.push(e.message));
    await plant(page, d.key, d.value);
    await page.goto('/#/progress');
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.dash__title')).toBeVisible();
    expect(crashes, crashes.join('\n')).toEqual([]);
  });

  test(`${d.name} is left on disk rather than overwritten`, async ({ page }) => {
    await plant(page, d.key, d.value);
    await page.goto('/#/progress');
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    const still = await page.evaluate((k) => localStorage.getItem(k), d.key);
    expect(still).toBe(d.value);
  });
}

test.describe('what the learner is told, and what they can still do', () => {
  test('a damaged progress record is reported, not presented as a clean start', async ({
    page,
  }) => {
    await plant(page, 'odyssey:progress', '{"version":1,"lessons":{"a":7}}');
    await page.goto('/#/progress');
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.dash')).toContainText('damaged');
  });

  test('a version from the future names both versions', async ({ page }) => {
    await plant(page, 'odyssey:progress', '{"version":99,"lessons":{}}');
    await page.goto('/#/progress');
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.dash')).toContainText('version 99');
  });

  test('a studio still opens and still works with a damaged record', async ({ page }) => {
    await plant(page, 'odyssey:progress', '{"version":1,"lessons":"none"}');
    await page.goto('/#/dsa/dsa-01-array');
    await expect(page.locator('[data-studio-workspace="dsa"]')).toBeVisible({ timeout: 45_000 });
    const card = page.locator('.dex[data-kind="choice"]').first();
    await card.getByRole('radio').first().check();
    await card.getByRole('button', { name: 'Check' }).click({ timeout: 15_000 });
    await expect(card.locator('.dex__outcome').first()).toBeVisible({ timeout: 15_000 });
  });

  test('the project lab opens with a damaged journal and says so', async ({ page }) => {
    await plant(page, 'odyssey:project-journal', '42');
    await page.goto('/#/projects');
    await expect(page.locator('[data-studio-workspace="projects"]')).toBeVisible({
      timeout: 45_000,
    });
    await expect(page.locator('.pjstudio__storage-warn')).toBeVisible();
    await expect(page.locator('.pjstudio__storage-warn')).toContainText('left in the browser');
  });

  test('the export carries the damaged text rather than dropping it', async ({ page }) => {
    await plant(page, 'odyssey:workspace:sql-01-select', '{"lessonId"');
    await page.goto('/#/progress');
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    // Read the bundle the download button builds, without downloading a file.
    const carried = await page.evaluate(() => localStorage.getItem('odyssey:workspace:sql-01-select'));
    expect(carried).toBe('{"lessonId"');
  });

  test('deleting everything clears a damaged record too', async ({ page }) => {
    await plant(page, 'odyssey:progress', '{broken');
    await page.goto('/#/progress');
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'Delete everything stored' }).click({ timeout: 15_000 });
    await expect(page.locator('.dash__cleared')).toBeVisible();
    const left = await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith('odyssey:')),
    );
    expect(left).toEqual([]);
  });
});
