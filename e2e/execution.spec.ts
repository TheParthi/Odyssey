import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { activate, editorValue, openResultsTab, showPane, setEditor, writeExerciseQuery, toLessons } from './actions.js';

/**
 * THE ENGINE, IN A REAL BROWSER.
 *
 * Every test in this file downloads and starts real PGlite in the page, seeds the real
 * 22,685-row dataset and runs real SQL. Nothing is stubbed except `navigator.connection`,
 * which is a browser API describing the network and not the engine — stubbing it is how a
 * slow connection is simulated on a machine that has a fast one.
 */

const LESSON = '/#/sql/sql-02-where';

/** Make the browser report a connection, before the page's first render reads it. */
async function reportConnection(
  page: Page,
  connection: { effectiveType?: string; downlink?: number; saveData?: boolean } | null,
) {
  await page.addInitScript((c) => {
    if (c === null) {
      Object.defineProperty(navigator, 'connection', { configurable: true, value: undefined });
      return;
    }
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { ...c, rtt: 300, addEventListener() {}, removeEventListener() {} },
    });
  }, connection);
}

/**
 * Throttle the whole network stack through CDP.
 *
 * `page.route` cannot be used for this: it does not intercept requests made from a Web
 * Worker, and the engine's assets are fetched inside one. CDP throttling applies at the
 * network stack, so it reaches the worker — and it is also a real slow connection rather
 * than a simulated response, which is what the brief asks these tests to exercise.
 */
async function throttle(context: BrowserContext, page: Page, kbps: number) {
  const client = await context.newCDPSession(page);
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 300,
    downloadThroughput: (kbps * 1024) / 8,
    uploadThroughput: (kbps * 1024) / 8,
  });
  return client;
}

async function runQuery(page: Page, sql: string) {
  await showPane(page, 'Write');
  const editor = page.getByRole('textbox', { name: 'Your SQL query' });
  await setEditor(page, sql);
  await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
}

test.describe('the slow-connection opt-in', () => {
  test('a 3G learner is asked first, with measured costs and a way to keep reading', async ({ page }) => {
    await reportConnection(page, { effectiveType: '3g', downlink: 1.4 });
    await page.goto(LESSON);

    // The lesson is readable before anything is downloaded.
    await expect(page.getByRole('heading', { name: 'Filtering rows' })).toBeVisible();

    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');

    const gate = page.getByRole('region', { name: /Running a query means downloading/ });
    await expect(gate).toBeVisible();
    // The cost is stated, and stated as measured.
    await expect(gate.getByText('3.8 MB')).toBeVisible();
    await expect(gate.getByText('measured', { exact: true }).first()).toBeVisible();
    // The browser's own reason for asking.
    await expect(gate.getByText(/reports a 3g connection/)).toBeVisible();
    // A time estimate, labelled as an estimate and never as a measurement.
    await expect(gate.getByText('estimate', { exact: true })).toBeVisible();
    // And the way out.
    await expect(gate.getByRole('button', { name: 'Keep reading without it' })).toBeVisible();
  });

  test('declining leaves the lesson intact and downloads nothing', async ({ page }) => {
    await reportConnection(page, { effectiveType: '2g', downlink: 0.4 });
    const engineRequests: string[] = [];
    page.on('request', (r) => {
      if (/pglite|\.wasm|\.data/.test(r.url())) engineRequests.push(r.url());
    });

    await page.goto(LESSON);
    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');
    await page.getByRole('button', { name: 'Keep reading without it' }).click();

    await showPane(page, 'Read');
    await expect(page.getByRole('heading', { name: 'Filtering rows' })).toBeVisible();
    expect(engineRequests, 'nothing was downloaded').toEqual([]);
  });

  test('a browser that reports nothing is asked, not assumed about', async ({ page }) => {
    await reportConnection(page, null);
    await page.goto(LESSON);
    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');
    await expect(page.getByText(/does not tell pages anything about the connection/)).toBeVisible();
    // With no downlink there is no estimate, and none is invented.
    await expect(page.getByText('no estimate')).toBeVisible();
    await expect(page.getByText('Not known')).toBeVisible();
  });

  test('saveData is respected even on a fast connection', async ({ page }) => {
    await reportConnection(page, { effectiveType: '4g', downlink: 20, saveData: true });
    await page.goto(LESSON);
    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');
    await expect(page.getByText(/set to use less data/)).toBeVisible();
  });

  test('a learner who has agreed once is never asked again', async ({ page }) => {
    await reportConnection(page, { effectiveType: '3g', downlink: 1.4 });
    await page.goto(LESSON);
    await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.reload();
    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');
    await expect(
      page.getByRole('region', { name: /Running a query means downloading/ }),
    ).toHaveCount(0);
  });
});

test.describe('real execution', () => {
  test.beforeEach(async ({ page }) => {
    await reportConnection(page, { effectiveType: '4g', downlink: 30 });
  });

  test('the sixteen-step workflow, end to end', async ({ page }) => {
    await page.goto('/#/sql');
    await toLessons(page);

    // 1-2. Read a lesson without an engine, and see the schema it describes.
    await expect(page.getByRole('heading', { name: 'Choosing columns' })).toBeVisible();
    await showPane(page, 'Schema');
    await expect(page.getByText('22,685')).toBeVisible();

    // 3-5. Move to a lesson, edit its starter query, run it.
    await page.goto(LESSON);
    await runQuery(page, 'select name, salary from employees where salary > 50000');
    await showPane(page, 'Result');

    // 6. Real rows, from a real engine, in the count the research measured.
    await expect(page.getByText('18,382 rows')).toBeVisible({ timeout: 90_000 });
    // The schema panel now carries this attribution too, so scope it to the results header.
    await expect(page.locator('.results__prov')).toHaveText('pglite@0.6.1 reported this');

    // 7. The rows themselves, with the columns asked for.
    await expect(page.getByRole('columnheader', { name: 'name' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'salary' })).toBeVisible();

    // 8-10. The execution timeline: a refusal where the engine gives no evidence, a derived
    // stage that reconciles with a plan node, and a real result.
    await openResultsTab(page, /^Plan/);
    await expect(page.getByText(/never existed as a separate step/)).toBeVisible();
    await expect(page.locator('.spine__row[data-provenance="derived"]')).toBeVisible();
    await expect(page.locator('.spine__row[data-provenance="real"]')).toBeVisible();

    // 11-12. PostgreSQL's own plan, with its own numbers.
    await openResultsTab(page, 'Plan');
    await expect(page.getByText('Seq Scan on employees')).toBeVisible();
    await expect(page.getByText('Removed by filter')).toBeVisible();

    // 13. A measured duration.
    await openResultsTab(page, /^Plan/);
    await expect(page.getByText(/measured around the call/)).toBeVisible();

    // 14. An experiment: change the query and see the numbers move.
    await runQuery(page, 'select name, salary from employees where salary > 120000');
    await showPane(page, 'Result');
    await expect(page.getByText('18,382 rows')).toHaveCount(0);

    // 15. History remembers both runs and can put one back.
    await openResultsTab(page, /^Console/);
    await expect(page.getByRole('button', { name: 'Put this back in the editor' }).first()).toBeVisible();

    // 16. The reproducibility envelope travels with the result.
    await expect(page.getByText(/dataset staffing-v2/)).toBeVisible();
  });

  test('a query-writing exercise is marked by running it, not by matching text', async ({ page }) => {
    await page.goto(LESSON);
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 2"]');
    await writeExerciseQuery(page, exercise, 'select name, salary from employees where salary > 90000');
    await exercise.getByRole('button', { name: 'Run it and check' }).click();
    await expect(exercise.getByText(/Verified/)).toBeVisible({ timeout: 90_000 });
    await expect(exercise.getByText('10,562 rows')).toBeVisible();
  });

  test('a different query that reaches the same rows also passes', async ({ page }) => {
    await page.goto(LESSON);
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 2"]');
    await writeExerciseQuery(page, exercise, 'select name, salary from employees where not (salary <= 90000)');
    await exercise.getByRole('button', { name: 'Run it and check' }).click();
    await expect(exercise.getByText(/Verified/)).toBeVisible({ timeout: 90_000 });
  });

  test('a wrong query is told what is wrong with it, specifically', async ({ page }) => {
    await page.goto(LESSON);
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 2"]');
    await writeExerciseQuery(page, exercise, 'select name, salary from employees where salary > 9000');
    await exercise.getByRole('button', { name: 'Run it and check' }).click();
    await expect(exercise.getByText(/the answer has 10,562/)).toBeVisible({ timeout: 90_000 });
  });

  test('a broken query is reported as a fault, with PostgreSQL’s own words', async ({ page }) => {
    await page.goto(LESSON);
    await runQuery(page, 'select nope from employees');
    await showPane(page, 'Result');
    await expect(page.getByText(/column "nope" does not exist/)).toBeVisible({ timeout: 90_000 });
    // And the session survives it.
    await runQuery(page, 'select count(*) as n from employees');
    await showPane(page, 'Result');
    // Scoped to the result panel, not the page. `getByText('1 row')` is a SUBSTRING match, and
    // the schema panel now reads "13,611 rows" for the `budgets` table — which contains
    // "11 row". A page-wide text match for a row count was always going to collide with a
    // count somewhere else on screen; it took a third table to prove it.
    await expect(page.locator('.results__count')).toContainText('1 row');
  });

  test('J1 step 7 — the fault names the position, and points at the character', async ({
    page,
  }) => {
    // J1 step 7: *a plain-English error above the raw engine error, pointing at the position.*
    // The heading and the raw message were already there; the position was captured on
    // `SqlFault` and dropped before it reached the interface. This asserts all three.
    await page.goto(LESSON);
    await runQuery(page, 'select nope from employees');
    await showPane(page, 'Result');
    await expect(page.getByText('The database rejected that query.')).toBeVisible({
      timeout: 90_000,
    });
    await expect(page.getByText(/column "nope" does not exist/)).toBeVisible();

    // PostgreSQL reports `position: 8` for `select nope from employees` — the first character
    // of the offending token, 1-based. Verified directly against PGlite, not assumed. It is
    // asserted as the exact number because `SqlFault.offset` is stored ZERO-based, and an
    // off-by-one would be invisible to a loose digit match. One was found exactly this way.
    const at = page.locator('.results__at');
    await expect(at).toBeVisible();
    await expect(at).toContainText('PostgreSQL stopped at character 8 of your query');
    await expect(at).toContainText('column 8');

    // The caret row is decorative and must be hidden from assistive technology, with the same
    // information available as a sentence — the rule the execution spine follows.
    const caret = page.locator('.results__at-line');
    await expect(caret).toHaveAttribute('aria-hidden', 'true');
    await expect(caret).toContainText('^');
    const spoken = await at.locator('.u-visually-hidden').innerText();
    expect(spoken).toMatch(/column \d+/);
  });

  test('a fault with no reported position shows no caret rather than guessing one', async ({
    page,
  }) => {
    await page.goto(LESSON);
    // A write is refused by Odyssey itself, before PostgreSQL sees it, so there is no engine
    // position to show. The panel must then show none — inventing one would be a fabricated
    // claim about what the engine said.
    await runQuery(page, 'update employees set salary = 1');
    await showPane(page, 'Result');
    // Odyssey's refusal is said to be Odyssey's, never presented as the database's (13 Dec).
    await expect(page.getByText('That query was not completed.')).toBeVisible({
      timeout: 90_000,
    });
    await expect(page.getByText('This message comes from Odyssey, not from PostgreSQL.')).toBeVisible();
    await expect(page.locator('.results__at')).toHaveCount(0);
  });

  test('the schema panel shows the engine’s own count beside the manifest’s', async ({ page }) => {
    // Lesson 1 tells the learner their engine's count will appear beside the curated one.
    // That promise has to be kept by the interface, not just made by the prose.
    await page.goto('/#/sql/sql-01-select');
    await runQuery(page, 'select count(*) as n from employees');
    await showPane(page, 'Result');
    await expect(page.locator('.results__count')).toContainText('1 row', { timeout: 90_000 });
    await showPane(page, 'Schema');
    const counted = page.locator('.schema__counted').first();
    await expect(counted).toBeVisible();
    await expect(counted).toContainText('22,685 rows');
    await expect(counted).toContainText('agrees with the manifest');
    await expect(counted.locator('.tval[data-provenance="real"]')).toBeVisible();
  });

  test('the envelope names the engine without its whole build banner', async ({ page }) => {
    await page.goto(LESSON);
    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');
    const envelope = page.locator('.results__envelope');
    await expect(envelope).toContainText('PostgreSQL 19.0 (PGlite 0.6.1)', { timeout: 90_000 });
    await expect(envelope).not.toContainText('emcc');
    await expect(envelope).not.toContainText('emscripten');
  });

  test('at 768 the schema drawer sits over the bench, inside it, and closing it gives the results back', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'tablet-768', 'this is the tablet layout');
    await page.goto(LESSON);
    // The schema is a drawer over the editor and results (art direction §3.4), not a third
    // column; the defect this guards against was result rows painting over the schema and
    // swallowing its clicks. So: the drawer stays inside the bench, is on top while open, and
    // closing it leaves the results unobstructed.
    await page.getByRole('button', { name: /^Schema: / }).click();
    await runQuery(page, 'select name, salary from employees where salary > 50000');
    await expect(page.getByText('18,382 rows')).toBeAttached({ timeout: 90_000 });
    const open = await page.evaluate(() => {
      const r = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const bench = r('.sqlp__bench');
      const drawer = r('.sqlp__schema');
      const mid = document.elementFromPoint(drawer.left + drawer.width / 2, drawer.top + drawer.height / 2);
      return {
        drawerEscapesBench: Math.round(Math.max(drawer.right - bench.right, bench.left - drawer.left, drawer.bottom - bench.bottom)),
        drawerOnTop: mid !== null && mid.closest('.sqlp__schema') !== null,
      };
    });
    expect(open.drawerEscapesBench).toBeLessThanOrEqual(0);
    expect(open.drawerOnTop).toBe(true);
    await page.getByRole('complementary', { name: /^Schema: / }).getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('.sqlp__schema')).toHaveCount(0);
    const count = page.locator('.results__count');
    await count.scrollIntoViewIfNeeded();
    const clear = await count.evaluate((el) => {
      const b = el.getBoundingClientRect();
      const hit = document.elementFromPoint(b.left + 4, b.top + b.height / 2);
      return hit !== null && el.contains(hit);
    });
    expect(clear).toBe(true);
  });

  test('the page stays responsive while the engine works', async ({ page }) => {
    await page.goto(LESSON);
    await runQuery(page, 'select count(*) as n from employees');
    // The main thread is still answering clicks while the engine starts and runs: the
    // provenance dialog opens immediately, which it could not if the thread were blocked.
    await page.getByRole('button', { name: 'How we know' }).click({ timeout: 5_000 });
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await showPane(page, 'Result');
    await expect(page.locator('.results__count')).toContainText('1 row', { timeout: 90_000 });
    await expect(page.getByText(/ran on the background thread/)).toBeVisible();
  });
});

test.describe('when the studio itself cannot be downloaded', () => {
  /**
   * The failure code-splitting introduced. Before the studios were split the workspace was in
   * the entry chunk and there was no second request to fail; now there is, and a learner who
   * is offline when they open a studio would otherwise sit in front of a `Suspense` fallback
   * that never resolves. `Q-G2` forbids a state with no next action, so there is a boundary.
   */
  test('a studio that cannot be downloaded says so, and offers a way out', async ({
    page,
    context,
  }) => {
    await page.goto('/#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await context.setOffline(true);
    await page.goto(LESSON);
    await expect(page.getByText(/workspace could not be downloaded/)).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByRole('button', { name: 'Back to the studios' })).toBeVisible();
    // It never claims the learner's work is gone, because it is not.
    await expect(page.getByText(/has not been lost/)).toBeVisible();
    await context.setOffline(false);
  });
});

test.describe('when the download goes wrong', () => {
  test('a failed download says so, and never claims the engine is ready', async ({
    page,
    context,
  }) => {
    await reportConnection(page, { effectiveType: '4g', downlink: 30 });
    await page.goto(LESSON);
    // Wait for the workspace before cutting the network. Studios are code-split, so going
    // offline first stops the studio's own chunk arriving and this test would be measuring the
    // wrong failure — that one is covered by `a studio that cannot be downloaded says so`.
    await expect(page.locator('.studio')).toBeAttached({ timeout: 30_000 });
    // The engine's assets are fetched inside the worker, where `page.route` cannot reach.
    // Cutting the network at the stack is both simpler and closer to what actually happens.
    await context.setOffline(true);
    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');
    await expect(page.getByText(/no results were invented/)).toBeVisible({ timeout: 90_000 });
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    // Nothing anywhere claims a result came back.
    await expect(page.locator('.results__prov')).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Plan' })).toHaveCount(0);
    await context.setOffline(false);
  });

  test('offline is a failure the learner can read, and the lesson survives it', async ({ page, context }) => {
    await reportConnection(page, { effectiveType: '4g', downlink: 30 });
    await page.goto(LESSON);
    await expect(page.locator('.studio')).toBeAttached({ timeout: 30_000 });
    await context.setOffline(true);
    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');
    await expect(page.getByText(/did not start|no results were invented/)).toBeVisible({ timeout: 90_000 });
    await showPane(page, 'Read');
    await expect(page.getByRole('heading', { name: 'Filtering rows' })).toBeVisible();
    await context.setOffline(false);
  });

  test('a slow download shows real progress and can be cancelled', async ({ page, context }) => {
    test.setTimeout(120_000);
    await reportConnection(page, { effectiveType: '3g', downlink: 0.4 });
    await page.goto(LESSON);
    await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.reload();
    await throttle(context, page, 120);

    await runQuery(page, 'select 1 as a');
    await showPane(page, 'Result');

    await expect(page.getByText(/Downloading the database engine/)).toBeVisible({ timeout: 60_000 });
    // Real bytes, and no percentage invented for a compressed response.
    await expect(page.getByText(/MB so far|MB of /)).toBeVisible();

    const cancel = page.getByRole('button', { name: 'Cancel the download' });
    await expect(cancel).toBeVisible();
    await cancel.click();
    await expect(page.getByText('Download cancelled.')).toBeVisible({ timeout: 60_000 });

    // Cancelling costs the learner nothing: the lesson and their query are untouched.
    await showPane(page, 'Read');
    await expect(page.getByRole('heading', { name: 'Filtering rows' })).toBeVisible();
    await showPane(page, 'Write');
    await expect.poll(() => editorValue(page)).toBe('select 1 as a');
  });

  test('a reload during initialisation loses nothing', async ({ page }) => {
    await reportConnection(page, { effectiveType: '4g', downlink: 30 });
    await page.goto(LESSON);
    await runQuery(page, 'select name from employees limit 3');
    await page.reload();
    await showPane(page, 'Write');
    await expect.poll(() => editorValue(page), { timeout: 30_000 }).toBe('select name from employees limit 3');
  });
});
