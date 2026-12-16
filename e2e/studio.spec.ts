import { expect, test } from '@playwright/test';
import { editorValue, showPane, themeSelect, setEditor, openSqlLesson } from './actions.js';

/** On the 375px layout the panes are tabs, so reaching the editor means selecting one.
 *  On wider layouts the tablist is hidden and every pane is already on screen. */
async function openWritePane(page: import('@playwright/test').Page) {
  await showPane(page, 'Write');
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
  await openSqlLesson(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('every interactive target is at least 44px tall', async ({ page }) => {
  await page.goto('/');
  await openSqlLesson(page);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, a, textarea, [role=tab]')]
      .map((e) => ({ t: (e.textContent ?? e.tagName).trim().slice(0, 30), h: e.getBoundingClientRect().height }))
      .filter((x) => x.h > 0 && x.h < 44),
  );
  expect(small).toEqual([]);
});

test('the query editor is at least 16px and does not trap Tab (WCAG 2.1.2)', async ({ page }) => {
  await page.goto('/');
  await openSqlLesson(page);
  await openWritePane(page);
  // The editor is CodeMirror now; found by its accessible name, not by tag.
  const editor = page.getByRole('textbox', { name: 'Your SQL query' });
  expect(await editor.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);

  await editor.focus();
  await expect(editor).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(editor).not.toBeFocused();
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
  await openSqlLesson(page);
  await openWritePane(page);
  await page.getByRole('button', { name: 'Run', exact: true }).click();

  await expect(page.getByRole('region', { name: /Running a query means downloading/ })).toBeVisible();
  await page.getByRole('button', { name: 'Keep reading without it' }).click();

  // The negative pair: no row count and no execution spine appeared anywhere.
  await expect(page.locator('.spine')).toHaveCount(0);
  await expect(page.getByText(/\d+ rows\./)).toHaveCount(0);
});

/*
 * Was "the front page marks its example as hand-written, not as a live run". That front page
 * showed a written-out SQL example and had to say it was not live. The front page now shows a
 * simulation instead (`HomeStage`), so the same promise — the front page never passes one kind of
 * example off as the other — is held from the other side:
 *   1. what plays is a real run: recorded in this browser from the named problem's own code, with
 *      its steps counted, the running line marked, and a link to the problem that has the same run;
 *   2. where no run can be recorded, the page says so in words and draws nothing in its place.
 */
test('the front page example is a real recorded run, and says so when it could not be recorded', async ({ page }) => {
  await page.goto('/');
  const stage = page.locator('section.stage');
  await expect(stage).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  await expect(stage.locator('.stage__tag')).toHaveText(/^(Running|Paused)$/);
  // The step readout is counted from the recorded run: "03 / 41", never the "--" of no run.
  const steps = (await stage.locator('.stage__read dd').first().innerText()).replace(/\s+/g, ' ');
  const counted = /^(\d+) \/ (\d+)$/.exec(steps);
  expect(counted, `the step readout, got "${steps}"`).not.toBeNull();
  expect(Number(counted?.[2])).toBeGreaterThan(1);
  // The code shown is the code being run: it is named for the problem and one line is the step.
  const title = (await stage.locator('.stage__title').innerText()).trim();
  expect(title).not.toBe('');
  const code = stage.getByRole('list', { name: `${title}, the code that is running` });
  expect(await code.locator('.stage__line').count()).toBeGreaterThan(1);
  await expect(code.locator('.stage__line[aria-current="step"]')).toHaveCount(1);
  await expect(stage.locator('a.stage__open')).toHaveAttribute('href', /^#\/dsa\/problem-\w+$/);

  // No worker, no run: the page must say that, and must not draw a run it did not record.
  await page.addInitScript(() => {
    (window as unknown as { Worker: unknown }).Worker = class {
      constructor() {
        throw new Error('no workers in this test');
      }
    };
  });
  await page.reload();
  await expect(stage).toHaveAttribute('data-state', 'failed', { timeout: 60_000 });
  await expect(stage.locator('.stage__tag')).toHaveText('Not running');
  await expect(stage.getByText('The run could not be recorded in this browser. The problem page has the same simulation.')).toBeVisible();
  await expect(stage.locator('canvas')).toHaveCount(0);
  await expect(stage.locator('.stage__line[aria-current="step"]')).toHaveCount(0);
  expect((await stage.locator('.stage__read dd').first().innerText()).replace(/\s+/g, ' ')).toBe('-- / --');
});

test('first visit says where work lives; it never says "saved" unqualified', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  // Where work lives is said in Settings, with the controls for it (mandate §14).
  await page.goto('/#/settings');
  const note = page.locator('.settings');
  await expect(note).toContainText('this browser, on this device');
  await expect(note).not.toContainText('saved');
});


test('both themes render and the theme control round-trips', async ({ page }) => {
  await page.goto('/');
  await (await themeSelect(page)).selectOption('dark');
  expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('dark');
  await (await themeSelect(page)).selectOption('light');
  expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('light');
});

test('the theme choice survives a reload and is applied before first paint', async ({ page }) => {
  await page.goto('/');
  await (await themeSelect(page)).selectOption('dark');
  await page.reload();
  // Read before React has had a chance to run: the inline script in index.html sets this.
  expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('dark');
  await expect(await themeSelect(page)).toHaveValue('dark');
});

test('switching theme does not reset workspace state', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await openSqlLesson(page);
  await openWritePane(page);
  const editor = page.getByRole('textbox', { name: 'Your SQL query' });
  await setEditor(page, 'select 1 as kept');
  await (await themeSelect(page)).selectOption('dark');
  await expect.poll(() => editorValue(page)).toBe('select 1 as kept');
  await (await themeSelect(page)).selectOption('light');
  await expect.poll(() => editorValue(page)).toBe('select 1 as kept');
});

test('the studio accent is applied and the active studio is marked in the rail', async ({ page }) => {
  await page.goto('/');
  await openSqlLesson(page);
  const accent = await page.evaluate(() =>
    getComputedStyle(document.querySelector('.shell') as Element)
      .getPropertyValue('--c-accent')
      .trim(),
  );
  // The accent a studio declares, read from the shell that applies it. Since the 2026-12-14
  // palette (soft grey + warm yellow) this is the dark gold of the light theme; before that it
  // was the SQL violet #7c3aed. The assertion is the same one: the token reaches the shell.
  expect(accent).toBe('#7f5a00');
  await expect(page.locator('.rail__item[aria-current="page"]')).toHaveText(/SQL/);
});

/*
 * Was "every studio in the rail declares its own accent, and they are all different". The
 * 2026-12-14 palette gives all six studios one accent, so colour no longer tells them apart and
 * the old assertion describes a promise the product has withdrawn. What tells them apart now is
 * what this test holds the rail to: every studio has its own name, every one still declares an
 * accent (the shared one, the same value the shell applies), and opening a studio marks that
 * studio — and no other — as the current page.
 */
test('every studio in the rail has its own name, they share one accent, and only the open one is marked', async ({ page }) => {
  await page.goto('/');
  // `li[data-studio]`, not every rail item: the rail also carries the Project Lab, which is
  // not a studio and deliberately declares no accent of its own.
  const read = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.rail__list > li[data-studio]')].map((li) => ({
        id: li.getAttribute('data-studio') ?? '',
        name: (li.querySelector('.rail__item')?.textContent ?? '').trim(),
        accent: getComputedStyle(li).getPropertyValue('--c-accent').trim(),
        current: li.querySelector('.rail__item[aria-current="page"]') !== null,
      })),
    );
  const studios = await read();
  expect(studios).toHaveLength(6);
  for (const s of studios) expect(s.name, `the rail name of ${s.id}`).not.toBe('');
  expect(new Set(studios.map((s) => s.name)).size).toBe(6);
  expect(new Set(studios.map((s) => s.id)).size).toBe(6);

  const shell = await page.evaluate(() =>
    getComputedStyle(document.querySelector('.shell') as Element).getPropertyValue('--c-accent').trim(),
  );
  expect(shell).not.toBe('');
  expect(studios.map((s) => s.accent)).toEqual(studios.map(() => shell));

  // On the front page no studio is open, so none is marked.
  expect(studios.filter((s) => s.current)).toEqual([]);
  for (const s of studios) {
    await page.goto(`/#/${s.id}`);
    await expect(page.locator(`.rail__list > li[data-studio="${s.id}"] .rail__item`)).toHaveAttribute('aria-current', 'page');
    expect((await read()).filter((x) => x.current).map((x) => x.id)).toEqual([s.id]);
  }
});

test('the provenance key opens, names all five marks, and closes on Escape', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /How we know/ }).click();
  const dialog = page.locator('dialog.dialog');
  await expect(dialog).toBeVisible();
  // Plain labels (art direction §3.5); the five marks and their shapes are unchanged.
  for (const word of ['From the engine', 'Worked out from the engine', 'Our model', 'Written by a person', 'Not shown: the engine skipped this step']) {
    await expect(dialog.getByText(word, { exact: true })).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('no element renders unreadable text on its own background', async ({ page }) => {
  await page.goto('/');
  await openSqlLesson(page);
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

/**
 * AC-MVP-22 — "keyboard-only operation of every function INCLUDING EXECUTE."
 *
 * The editor prints "Press Ctrl+Enter, or Cmd+Enter, to run" on screen, so this is a promise
 * the product makes to a keyboard user in visible text. It was implemented in SqlEditor.tsx and
 * nothing tested it, which is how a promise like that rots. Gate G-F.
 *
 * This runs the real engine: no mouse click lands on Run query anywhere below.
 */
test('a query can be run from the keyboard alone, with no pointer at all (AC-MVP-22)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { effectiveType: '4g', downlink: 30, rtt: 50, addEventListener() {}, removeEventListener() {} },
    });
  });
  await page.goto('/#/sql/sql-02-where');
  await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
  await page.reload();
  await openWritePane(page);

  // By accessible name, not by tag: lesson 2 has a second textarea for its write-query
  // exercise, and a keyboard user distinguishes them by their labels, so the test should too.
  const editor = page.getByRole('textbox', { name: 'Your SQL query' });
  await editor.focus();
  await expect(editor).toBeFocused();

  await setEditor(page, 'select count(*) as n from employees');
  await page.keyboard.press('Control+Enter');

  // The engine has to download and start, so this is the slow assertion in the suite.
  await expect(page.locator('.results__count')).toContainText(/row/, { timeout: 120_000 });
  await expect(page.locator('.results__count')).toContainText('1 row');
});
