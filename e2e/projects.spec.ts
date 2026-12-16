import { expect, test, type Page } from '@playwright/test';
import { activate, openNav } from './actions.js';

/**
 * The Project Engineering Lab (M10), end to end.
 *
 * The assertions that matter are about the **ordering** of the decision journal — a choice
 * recorded before the change request, and its consequence revealed only afterwards. That
 * sequence is the module's core mechanic, and a workspace that revealed the consequence
 * immediately would be a quiz rather than a trade-off.
 */

async function open(page: Page, stage?: string) {
  await page.goto('/#/projects');
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await expect(page.locator('[data-studio-workspace="projects"]')).toBeVisible({
    timeout: 30_000,
  });
  if (stage !== undefined) {
    await activate(page.getByRole('tab', { name: stage, exact: true }), page);
  }
}

test.describe('the lab exists and is honest about its scope', () => {
  test('is reachable from the rail', async ({ page }) => {
    await page.goto('/#/');
    await openNav(page);
    await activate(page.getByRole('button', { name: /Project Lab/ }), page);
    await expect(page.locator('[data-studio-workspace="projects"]')).toBeVisible({
      timeout: 30_000,
    });
  });

  test('shows all twelve parts, and marks the one it cannot deliver', async ({ page }) => {
    await open(page);
    await expect(page.locator('.pjbrief__part')).toHaveCount(12);
    const absent = page.locator('.pjbrief__part[data-status="not-implementable"]');
    await expect(absent).toHaveCount(1);
    await expect(absent).toContainText('Deployment');
    await expect(absent).toContainText('not implemented');
    await expect(absent).toContainText('absent rather than faked');
  });

  test('lists the seven projects it has not built, with reasons', async ({ page }) => {
    await open(page);
    await expect(page.locator('.pjbrief__planned li')).toHaveCount(7);
    await expect(page.locator('.pjbrief')).toContainText('The evaluation gate, before project four');
  });

  test('keeps the evaluation gate visible, with the evidence each question needs', async ({
    page,
  }) => {
    await open(page);
    const gate = page.locator('.pjbrief__gate li');
    await expect(gate).toHaveCount(3);
    await expect(gate.first()).toContainText('Needs:');
    await expect(page.locator('.pjbrief')).toContainText('needs a learner who has finished');
  });

  test('offers three projects, and says which engine marks each', async ({ page }) => {
    await open(page);
    const picker = page.getByLabel('Project', { exact: true });
    await expect(picker.locator('option')).toHaveCount(3);
    await expect(page.locator('.pjstudio__engine')).toContainText('Ody 1');
    await picker.selectOption({ index: 1 });
    await expect(page.locator('.pjstudio__engine')).toContainText('Real PostgreSQL');
    await picker.selectOption({ index: 2 });
    await expect(page.locator('.pjstudio__engine')).toContainText('HTTP');
  });
});

test.describe('milestones are marked by running the code', () => {
  test('a correct implementation passes every case', async ({ page }) => {
    await open(page, 'Build');
    await page
      .getByRole('textbox', { name: /Your code for Milestone 1/ })
      .fill(
        [
          'def add(tasks, description):',
          '    tasks.append({"description": description, "done": False})',
          '    return tasks',
        ].join('\n'),
      );
    await activate(page.getByRole('button', { name: 'Run the tests' }), page);
    await expect(page.locator('.pjrun__result[data-all="true"]')).toBeVisible();
    await expect(page.locator('.pjrun__score')).toContainText('3 of 3');
  });

  test('an incomplete implementation fails, and says which case', async ({ page }) => {
    await open(page, 'Build');
    await page
      .getByRole('textbox', { name: /Your code for Milestone 1/ })
      .fill('def add(tasks, description):\n    return tasks');
    await activate(page.getByRole('button', { name: 'Run the tests' }), page);
    await expect(page.locator('.pjrun__result[data-all="false"]')).toBeVisible();
    await expect(page.locator('.pjrun__cases li[data-passed="false"]').first()).toBeVisible();
  });

  test('moves between milestones', async ({ page }) => {
    await open(page, 'Build');
    await activate(page.getByRole('button', { name: /Complete a task/ }), page);
    await expect(page.getByRole('heading', { name: /Milestone 3/ })).toBeVisible();
  });
});

test.describe('the debugging scenario is a real bug with a real symptom', () => {
  test('the supplied code fails its reproduction', async ({ page }) => {
    await open(page, 'Debug');
    await activate(page.getByRole('button', { name: 'Run the tests' }), page);
    await expect(page.locator('.pjrun__result[data-all="false"]')).toBeVisible();
  });

  test('indexing the original list fixes it', async ({ page }) => {
    await open(page, 'Debug');
    const box = page.getByRole('textbox', { name: /Your code for Find and fix it/ });
    const fixed = (await box.inputValue()).replace(
      ['    pending = outstanding(tasks)', '    if index < len(pending):', '        pending[index]["done"] = True'].join(
        '\n',
      ),
      ['    if index < len(tasks):', '        tasks[index]["done"] = True'].join('\n'),
    );
    await box.fill(fixed);
    await activate(page.getByRole('button', { name: 'Run the tests' }), page);
    await expect(page.locator('.pjrun__result[data-all="true"]')).toBeVisible();
  });
});

test.describe('the decision journal reveals consequences only afterwards', () => {
  test('the Change stage will not reveal anything before a decision is recorded', async ({
    page,
  }) => {
    await open(page, 'Change');
    await expect(page.getByText('No decisions recorded yet.')).toBeVisible();
    await expect(page.locator('.smsg__next').first()).toContainText('Journal');
    await expect(page.locator('.pjchange__consequences')).toHaveCount(0);
  });

  test('a recorded decision shows no consequence in the Journal itself', async ({ page }) => {
    await open(page, 'Journal');
    await page.getByRole('radio', { name: /parallel lists/ }).check();
    await expect(page.getByText('Recorded. The consequence appears in the Change stage.')).toBeVisible();
    await expect(page.locator('.pjjournal__consequence')).toHaveCount(0);
  });

  test('the consequence appears in the Change stage, on request, and matches the choice', async ({
    page,
  }) => {
    await open(page, 'Journal');
    await page.getByRole('radio', { name: /parallel lists/ }).check();
    await activate(page.getByRole('tab', { name: 'Change', exact: true }), page);
    await expect(page.locator('.pjchange__consequences')).toHaveCount(0);
    await activate(page.getByRole('button', { name: 'Show what my decisions cost' }), page);
    await expect(page.locator('.pjchange__cost')).toContainText('third list');
  });

  test('a different choice gets a different consequence', async ({ page }) => {
    await open(page, 'Journal');
    await page.getByRole('radio', { name: /One dictionary per task/ }).check();
    await activate(page.getByRole('tab', { name: 'Change', exact: true }), page);
    await activate(page.getByRole('button', { name: 'Show what my decisions cost' }), page);
    await expect(page.locator('.pjchange__cost')).toContainText('one more key');
    await expect(page.locator('.pjchange__cost')).not.toContainText('third list');
  });

  test('the journal survives a reload, because it is the learner’s own record', async ({
    page,
  }) => {
    await open(page, 'Journal');
    await page.getByRole('radio', { name: /parallel lists/ }).check();
    await page.reload();
    await activate(page.getByRole('tab', { name: 'Journal', exact: true }), page);
    await expect(page.getByRole('radio', { name: /parallel lists/ })).toBeChecked();
  });
});

test.describe('the change request is runnable', () => {
  test('a correct priority implementation passes', async ({ page }) => {
    await open(page, 'Change');
    await page
      .getByRole('textbox', { name: /Your code for Make the change/ })
      .fill(
        [
          'def add(tasks, description):',
          '    tasks.append({"description": description, "done": False})',
          '    return tasks',
          '',
          'def outstanding(tasks):',
          '    high = []',
          '    normal = []',
          '    for t in tasks:',
          '        if t["done"] == False:',
          '            if t.get("priority", "normal") == "high":',
          '                high.append(t)',
          '            else:',
          '                normal.append(t)',
          '    return high + normal',
        ].join('\n'),
      );
    await activate(page.getByRole('button', { name: 'Run the tests' }), page);
    await expect(page.locator('.pjrun__result[data-all="true"]')).toBeVisible();
  });
});

/*
 * Project 3 — the API. The reason this is worth an end-to-end test rather than a unit test is
 * that the claim being checked is a claim the *interface* makes: that a status line and its
 * headers appear, that the headers are marked derived, and that the workspace says there is no
 * server. A unit test cannot catch a page that quietly drops the word "derived".
 */
test.describe('the HTTP project runs a real handler and says what is not real', () => {
  async function openApi(page: Page, stage: string) {
    await open(page);
    await page.getByLabel('Project', { exact: true }).selectOption({ index: 2 });
    await activate(page.getByRole('tab', { name: stage, exact: true }), page);
  }

  test('a correct handler answers the request, and the exchange is shown with its status', async ({
    page,
  }) => {
    await openApi(page, 'Build');
    await page
      .getByRole('textbox', { name: /Your handler for Milestone 1/ })
      .fill('books = []\n\ndef handle(request):\n    return {"status": 200, "body": {"books": books}}\n');
    await activate(page.getByRole('button', { name: 'Send the requests' }), page);
    await expect(page.locator('.pjrun__result[data-all="true"]')).toBeVisible();
    await expect(page.locator('.pjexch__req').first()).toContainText('GET /books');
    await expect(page.locator('.pjexch__status').first()).toContainText('200 OK');
  });

  test('the headers it shows are marked derived, because the handler did not write them', async ({
    page,
  }) => {
    await openApi(page, 'Build');
    await page
      .getByRole('textbox', { name: /Your handler for Milestone 1/ })
      .fill('books = []\n\ndef handle(request):\n    return {"status": 200, "body": {"books": books}}\n');
    await activate(page.getByRole('button', { name: 'Send the requests' }), page);
    await expect(page.locator('.pjexch__headers').first()).toContainText('content-type: application/json');
    await expect(page.locator('.pjexch__derived').first()).toContainText('derived');
  });

  test('says plainly that there is no socket, no port and no server', async ({ page }) => {
    await openApi(page, 'Build');
    await expect(page.locator('.pjrun__transport')).toContainText('no socket, no port');
  });

  test('refuses a 204 that carries a body, and explains the contradiction', async ({ page }) => {
    await openApi(page, 'Build');
    await page
      .getByRole('textbox', { name: /Your handler for Milestone 1/ })
      .fill('def handle(request):\n    return {"status": 204, "body": {"books": []}}\n');
    await activate(page.getByRole('button', { name: 'Send the requests' }), page);
    await expect(page.locator('.pjexch__fault').first()).toContainText('no content');
  });

  test('the injected defect lies with a 200, and the fix answers 404', async ({ page }) => {
    await openApi(page, 'Debug');
    await activate(page.getByRole('button', { name: 'Send the requests' }), page);
    await expect(page.locator('.pjrun__result[data-all="false"]')).toBeVisible();

    const box = page.getByRole('textbox', { name: /Your handler for Find and fix it/ });
    const fixed = (await box.inputValue()).replace(
      '    book = find(int(parts[2]))\n    return {"status": 200, "body": {"book": book}}',
      [
        '    book = find(int(parts[2]))',
        '    if book == None:',
        '        return {"status": 404, "body": {"error": "not found"}}',
        '    return {"status": 200, "body": {"book": book}}',
      ].join('\n'),
    );
    await box.fill(fixed);
    await activate(page.getByRole('button', { name: 'Send the requests' }), page);
    await expect(page.locator('.pjrun__result[data-all="true"]')).toBeVisible();
  });

  test('its decisions are its own, and do not borrow project one’s', async ({ page }) => {
    await openApi(page, 'Journal');
    await expect(page.getByText('Who decides a book’s id?')).toBeVisible();
    await expect(page.getByText('Where does the behaviour live?')).toHaveCount(0);
  });
});

/*
 * Project 2 — the SQL project. This stops short of starting PGlite: that path is covered by
 * `execution.spec.ts` against the lessons, and the claim worth checking here is the one this
 * workspace makes on its own — that with no engine it says so and offers to start one, and
 * that it does not show rows in the meantime.
 */
test.describe('the SQL project asks for an engine rather than inventing rows', () => {
  test('names the dataset and offers to start the database', async ({ page }) => {
    await open(page);
    await page.getByLabel('Project', { exact: true }).selectOption({ index: 1 });
    await activate(page.getByRole('tab', { name: 'Build', exact: true }), page);
    const gate = page.locator('.pjrun__gate');
    await expect(gate).toBeVisible();
    await expect(gate).toContainText('library-v1');
    await expect(gate).toContainText('1,200 books');
  });

  test('shows no result and no row count while there is no engine', async ({ page }) => {
    await open(page);
    await page.getByLabel('Project', { exact: true }).selectOption({ index: 1 });
    await activate(page.getByRole('tab', { name: 'Build', exact: true }), page);
    await expect(page.locator('.pjrun__result')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Run against the database' })).toHaveCount(0);
  });

  test('keeps what you type between visits, because a project is hours of work', async ({
    page,
  }) => {
    await open(page);
    await page.getByLabel('Project', { exact: true }).selectOption({ index: 1 });
    await activate(page.getByRole('tab', { name: 'Build', exact: true }), page);
    await page
      .getByRole('textbox', { name: /Your SQL for Milestone 1/ })
      .fill('select count(*) as outstanding from loans where returned_on is null');
    await page.reload();
    await page.getByLabel('Project', { exact: true }).selectOption({ index: 1 });
    await activate(page.getByRole('tab', { name: 'Build', exact: true }), page);
    await expect(page.getByRole('textbox', { name: /Your SQL for Milestone 1/ })).toHaveValue(
      'select count(*) as outstanding from loans where returned_on is null',
    );
  });
});
