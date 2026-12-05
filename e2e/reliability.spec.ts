import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';

/**
 * `Q-G7` — NO UNHANDLED REJECTION AND NO CONSOLE ERROR ON THE TEN CORE FLOWS.
 *
 * Reliability had no criterion anywhere before `Q-10` added this one, and nothing checked it
 * until this file. Every other spec asserts what the product DOES; this one asserts what it
 * never does, across the ten flows a learner actually performs.
 *
 * The ten flows are named in `FLOWS` below so the criterion's "ten" is checkable rather than
 * asserted. Each runs in its own page with its own recorder.
 */

/** A console message or a page error that would count against `Q-G7`. */
interface Complaint {
  readonly where: string;
  readonly text: string;
}

function record(page: Page, into: Complaint[]): void {
  page.on('console', (m: ConsoleMessage) => {
    if (m.type() === 'error') into.push({ where: 'console.error', text: m.text() });
  });
  // An unhandled rejection in the page surfaces here, which is exactly what Q-G7 forbids.
  page.on('pageerror', (e) => into.push({ where: 'pageerror', text: e.message }));
}

const LESSON = '/#/sql/sql-02-where';

async function grantEngine(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
}

async function showPane(page: Page, name: 'Read' | 'Write' | 'Result' | 'Schema'): Promise<void> {
  const tab = page.getByRole('tab', { name, exact: true });
  if (await tab.isVisible()) {
    await tab.click();
    return;
  }
  if (name === 'Schema') {
    const drawer = page.getByRole('button', { name: /^Schema: / });
    if (await drawer.isVisible()) await drawer.click();
  }
}

async function run(page: Page, sql: string): Promise<void> {
  await showPane(page, 'Write');
  await page.getByRole('textbox', { name: 'Your SQL query' }).fill(sql);
  await page.getByRole('button', { name: 'Run query' }).click();
}

const FLOWS: ReadonlyArray<{ name: string; go: (page: Page) => Promise<void> }> = [
  {
    name: '1 · open the studio index and enter a studio',
    go: async (page) => {
      await page.goto('/');
      await page.getByRole('button', { name: /Open the SQL studio/ }).click();
      await expect(page.locator('.lesson__title').first()).toBeVisible();
    },
  },
  {
    name: '2 · deep-link straight into a lesson',
    go: async (page) => {
      await page.goto(LESSON);
      await expect(page.getByRole('heading', { name: 'Filtering rows' })).toBeVisible();
    },
  },
  {
    name: '3 · move between lessons',
    go: async (page) => {
      await page.goto(LESSON);
      await showPane(page, 'Read');
      await page.getByRole('button', { name: 'Curriculum' }).click();
      await page.locator('.outline__item', { hasText: 'Grouping' }).first().click();
      await expect(page.locator('.lesson__title').first()).toContainText('Grouping');
    },
  },
  {
    name: '4 · read the schema explorer',
    go: async (page) => {
      await page.goto(LESSON);
      await showPane(page, 'Schema');
      await expect(page.locator('.schema').first()).toBeVisible();
    },
  },
  {
    name: '5 · decline the engine and keep reading',
    go: async (page) => {
      await page.goto(LESSON);
      await run(page, 'select 1 as a');
      await showPane(page, 'Result');
      const keepReading = page.getByRole('button', { name: /Keep reading/ });
      if (await keepReading.isVisible()) await keepReading.click();
      await showPane(page, 'Read');
      await expect(page.locator('.lesson__title').first()).toBeVisible();
    },
  },
  {
    name: '6 · start the engine and run real SQL',
    go: async (page) => {
      await grantEngine(page);
      await page.goto(LESSON);
      await run(page, 'select count(*) from employees');
      await showPane(page, 'Result');
      await expect(page.locator('.results__count')).toContainText('1 row', { timeout: 120_000 });
    },
  },
  {
    name: '7 · send the database invalid SQL',
    go: async (page) => {
      await grantEngine(page);
      await page.goto(LESSON);
      await run(page, 'selct 1');
      await showPane(page, 'Result');
      await expect(page.getByText('The database rejected that query.')).toBeVisible({ timeout: 120_000 });
    },
  },
  {
    name: '8 · read an execution plan',
    go: async (page) => {
      await grantEngine(page);
      await page.goto(LESSON);
      await run(page, 'select name from employees where salary > 90000');
      await showPane(page, 'Result');
      await page.getByRole('tab', { name: 'Plan' }).click({ timeout: 120_000 });
      await expect(page.locator('.plan').first()).toBeVisible();
    },
  },
  {
    name: '9 · answer an exercise and reload to recover progress',
    go: async (page) => {
      await page.goto('/#/sql/sql-01-select');
      await showPane(page, 'Read');
      const first = page.locator('section[aria-label="Exercise 1"]');
      await first.locator('input[value="a"]').check();
      await first.getByRole('button', { name: 'Check my answer' }).click();
      await expect(first).toContainText('1 attempt');
      await page.reload();
      await showPane(page, 'Read');
      await expect(page.locator('section[aria-label="Exercise 1"]')).toContainText('1 attempt');
    },
  },
  {
    name: '10 · switch theme and open the provenance key',
    go: async (page) => {
      await page.goto(LESSON);
      await page.getByRole('button', { name: /provenance/i }).first().click();
      await page.keyboard.press('Escape');
      const theme = page.getByLabel(/Theme/);
      if (await theme.isVisible()) await theme.selectOption('dark');
      await expect(page.locator('.lesson__title').first()).toBeVisible();
    },
  },
];

test.describe('Q-G7 — the ten core flows log nothing', () => {
  test('all ten flows are covered', () => {
    expect(FLOWS).toHaveLength(10);
  });

  for (const flow of FLOWS) {
    test(flow.name, async ({ page }) => {
      const complaints: Complaint[] = [];
      record(page, complaints);
      await flow.go(page);
      // Give a late rejection a moment to arrive before the page is torn down.
      await page.waitForTimeout(250);
      expect(
        complaints,
        `Q-G7 forbids console errors and unhandled rejections. Got:\n${complaints
          .map((c) => `  ${c.where}: ${c.text}`)
          .join('\n')}`,
      ).toEqual([]);
    });
  }
});
