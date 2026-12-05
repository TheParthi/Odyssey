import { expect, test, type BrowserContext, type Page } from '@playwright/test';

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
 * Bring a pane into view.
 *
 * The workspace has three layouts: tabs at 375, columns with the schema in a drawer at 768,
 * and three open columns at 1280. A test that only knew about one of them would pass by
 * accident on the others.
 */
async function showPane(page: Page, name: 'Read' | 'Write' | 'Result' | 'Schema') {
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
  await editor.fill(sql);
  await page.getByRole('button', { name: 'Run query' }).click();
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
    await page.getByRole('tab', { name: /^Execution/ }).click();
    await expect(page.getByText(/never existed as a separate step/)).toBeVisible();
    await expect(page.locator('.spine__row[data-provenance="derived"]')).toBeVisible();
    await expect(page.locator('.spine__row[data-provenance="real"]')).toBeVisible();

    // 11-12. PostgreSQL's own plan, with its own numbers.
    await page.getByRole('tab', { name: 'Plan' }).click();
    await expect(page.getByText('Seq Scan on employees')).toBeVisible();
    await expect(page.getByText('Removed by filter')).toBeVisible();

    // 13. A measured duration.
    await page.getByRole('tab', { name: /^Execution/ }).click();
    await expect(page.getByText(/measured around the call/)).toBeVisible();

    // 14. An experiment: change the query and see the numbers move.
    await runQuery(page, 'select name, salary from employees where salary > 120000');
    await showPane(page, 'Result');
    await expect(page.getByText('18,382 rows')).toHaveCount(0);

    // 15. History remembers both runs and can put one back.
    await page.getByRole('tab', { name: /^History/ }).click();
    await expect(page.getByRole('button', { name: 'Put this back in the editor' }).first()).toBeVisible();

    // 16. The reproducibility envelope travels with the result.
    await expect(page.getByText(/dataset staffing-v2/)).toBeVisible();
  });

  test('a query-writing exercise is marked by running it, not by matching text', async ({ page }) => {
    await page.goto(LESSON);
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 2"]');
    await exercise.getByRole('textbox').fill('select name, salary from employees where salary > 90000');
    await exercise.getByRole('button', { name: 'Run it and check' }).click();
    await expect(exercise.getByText(/Verified/)).toBeVisible({ timeout: 90_000 });
    await expect(exercise.getByText('10,562 rows')).toBeVisible();
  });

  test('a different query that reaches the same rows also passes', async ({ page }) => {
    await page.goto(LESSON);
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 2"]');
    await exercise
      .getByRole('textbox')
      .fill('select name, salary from employees where not (salary <= 90000)');
    await exercise.getByRole('button', { name: 'Run it and check' }).click();
    await expect(exercise.getByText(/Verified/)).toBeVisible({ timeout: 90_000 });
  });

  test('a wrong query is told what is wrong with it, specifically', async ({ page }) => {
    await page.goto(LESSON);
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 2"]');
    await exercise.getByRole('textbox').fill('select name, salary from employees where salary > 9000');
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
    await expect(page.getByText('1 row')).toBeVisible();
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

  test('at 768 with the schema open, no result row hides behind the schema panel', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'tablet-768', 'this is the tablet layout');
    await page.goto(LESSON);
    await page.getByRole('button', { name: /^Schema: / }).click();
    await runQuery(page, 'select name, salary from employees where salary > 50000');
    await expect(page.getByText('18,382 rows')).toBeVisible({ timeout: 90_000 });
    const overlap = await page.evaluate(() => {
      const r = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const work = r('.studio__col--work');
      const results = r('.studio__col--work > *:last-child');
      const reference = r('.studio__col--reference');
      return {
        resultsEscapesWork: Math.round(results.bottom - work.bottom),
        referenceStartsBeforeWorkEnds: Math.round(work.bottom - reference.top),
      };
    });
    expect(overlap.resultsEscapesWork).toBeLessThanOrEqual(0);
    expect(overlap.referenceStartsBeforeWorkEnds).toBeLessThanOrEqual(0);
  });

  test('the page stays responsive while the engine works', async ({ page }) => {
    await page.goto(LESSON);
    await runQuery(page, 'select count(*) as n from employees');
    // The main thread is still answering clicks while the engine starts and runs: the
    // provenance dialog opens immediately, which it could not if the thread were blocked.
    await page.getByRole('button', { name: 'Provenance key' }).click({ timeout: 5_000 });
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await showPane(page, 'Result');
    await expect(page.getByText('1 row')).toBeVisible({ timeout: 90_000 });
    await expect(page.getByText(/ran on the background thread/)).toBeVisible();
  });
});

test.describe('when the download goes wrong', () => {
  test('a failed download says so, and never claims the engine is ready', async ({
    page,
    context,
  }) => {
    await reportConnection(page, { effectiveType: '4g', downlink: 30 });
    await page.goto(LESSON);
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
    await expect(page.getByRole('textbox', { name: 'Your SQL query' })).toHaveValue('select 1 as a');
  });

  test('a reload during initialisation loses nothing', async ({ page }) => {
    await reportConnection(page, { effectiveType: '4g', downlink: 30 });
    await page.goto(LESSON);
    await runQuery(page, 'select name from employees limit 3');
    await page.reload();
    await showPane(page, 'Write');
    await expect(page.getByRole('textbox', { name: 'Your SQL query' })).toHaveValue(
      'select name from employees limit 3',
    );
  });
});
