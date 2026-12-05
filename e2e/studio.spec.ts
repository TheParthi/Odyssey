import { expect, test } from '@playwright/test';

/** On the 375px layout the four panes are tabs, so reaching the editor means selecting one.
 *  On wider layouts the tablist is hidden and every pane is already on screen. */
async function openWritePane(page: import('@playwright/test').Page) {
  const tab = page.getByRole('tab', { name: 'Write' });
  if (await tab.isVisible()) await tab.click();
}

// ADR-0011 §4 — rendered verification. These run at 375, 768 and 1280 (playwright.config.ts),
// so every assertion below is made three times, once per breakpoint.

test('the page declares a viewport, so the mobile layout is the designed one', async ({ page }) => {
  await page.goto('/');
  const content = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(content).toContain('width=device-width');
});

test('nothing overflows horizontally', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('every interactive target is at least 44px tall', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, a, textarea, [role=tab]')]
      .map((e) => ({ t: (e.textContent ?? e.tagName).trim().slice(0, 30), h: e.getBoundingClientRect().height }))
      .filter((x) => x.h > 0 && x.h < 44),
  );
  expect(small).toEqual([]);
});

test('the query editor is at least 16px and does not trap Tab (WCAG 2.1.2)', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  await openWritePane(page);
  const editor = page.locator('textarea');
  expect(await editor.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);

  await editor.focus();
  await page.keyboard.press('Tab');
  const stillInEditor = await page.evaluate(() => document.activeElement?.tagName === 'TEXTAREA');
  expect(stillInEditor).toBe(false);
});

test('declining the engine invents nothing in its place', async ({ page }) => {
  // The engine exists now (ADR-0007), so the honest-absence case is the learner who has not
  // agreed to download it. What must not happen is unchanged: no rows, no spine, no numbers.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { effectiveType: '3g', downlink: 1.4, rtt: 300, saveData: false,
               addEventListener() {}, removeEventListener() {} },
    });
  });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  await openWritePane(page);
  await page.getByRole('button', { name: 'Run query' }).click();

  await expect(page.getByRole('region', { name: /Running a query means downloading/ })).toBeVisible();
  await page.getByRole('button', { name: 'Keep reading without it' }).click();

  // The negative pair: no row count and no execution spine appeared anywhere.
  await expect(page.locator('.spine')).toHaveCount(0);
  await expect(page.getByText(/\d+ rows\./)).toHaveCount(0);
});

test('the front page marks its example as hand-written, not as a live run', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/not a live run/)).toBeVisible();
  await expect(page.locator('.spine__row[data-refused="true"]')).toBeVisible();
  await expect(page.locator('.spine__word', { hasText: 'refused' })).toBeVisible();
});

test('first visit says where work lives; it never says "saved" unqualified', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  await openWritePane(page);
  const note = page.locator('.studio__storage');
  await expect(note).toContainText('this browser on this device');
  await expect(note).not.toContainText('saved');
});

const themeSelect = (page: import('@playwright/test').Page) => page.locator('.rail__foot select');

test('both themes render and the theme control round-trips', async ({ page }) => {
  await page.goto('/');
  await themeSelect(page).selectOption('dark');
  expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('dark');
  await themeSelect(page).selectOption('light');
  expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('light');
});

test('the theme choice survives a reload and is applied before first paint', async ({ page }) => {
  await page.goto('/');
  await themeSelect(page).selectOption('dark');
  await page.reload();
  // Read before React has had a chance to run: the inline script in index.html sets this.
  expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('dark');
  await expect(themeSelect(page)).toHaveValue('dark');
});

test('switching theme does not reset workspace state', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  await openWritePane(page);
  const editor = page.locator('textarea');
  await editor.fill('select 1 as kept');
  await themeSelect(page).selectOption('dark');
  await expect(editor).toHaveValue('select 1 as kept');
  await themeSelect(page).selectOption('light');
  await expect(editor).toHaveValue('select 1 as kept');
});

test('the studio accent is applied and the active studio is marked in the rail', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  const accent = await page.evaluate(() =>
    getComputedStyle(document.querySelector('.shell') as Element)
      .getPropertyValue('--c-accent')
      .trim(),
  );
  expect(accent).toBe('#7c3aed');
  await expect(page.locator('.rail__item[aria-current="page"]')).toHaveText(/SQL/);
});

test('every studio in the rail declares its own accent, and they are all different', async ({ page }) => {
  await page.goto('/');
  const accents = await page.evaluate(() =>
    [...document.querySelectorAll('.rail__list > li')].map((li) =>
      getComputedStyle(li).getPropertyValue('--c-accent').trim(),
    ),
  );
  expect(accents).toHaveLength(6);
  expect(new Set(accents).size).toBe(6);
});

test('the provenance key opens, names all five marks, and closes on Escape', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Provenance key/ }).click();
  const dialog = page.locator('dialog.dialog');
  await expect(dialog).toBeVisible();
  for (const word of ['Real', 'Derived', 'Modelled', 'Curated', 'Refused']) {
    await expect(dialog.getByText(word, { exact: true })).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('no element renders unreadable text on its own background', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  const invisible = await page.evaluate(() => {
    const bad: string[] = [];
    for (const el of document.querySelectorAll('*')) {
      const t = el.textContent ?? '';
      if (t.trim().length === 0 || el.children.length > 0) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      // A tooltip bubble is hidden until its trigger is hovered or focused; that is its job.
      if (el.getAttribute('role') === 'tooltip') continue;
      if (parseFloat(cs.opacity) === 0) bad.push(`${el.tagName}: zero opacity`);
      if (cs.color === cs.backgroundColor) bad.push(`${el.tagName}: colour equals background`);
    }
    return bad;
  });
  expect(invisible).toEqual([]);
});
