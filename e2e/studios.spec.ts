import { expect, test, type Page } from '@playwright/test';
import { activate, editorValue, setEditor, showPane } from './actions.js';

/**
 * The Git and Tools, System Design and Low-Level Design studios, end to end.
 *
 * Each is driven through its own workspace, and the assertions are about what the engines
 * actually produced — a conflict the merge algorithm found, a utilisation the model computed,
 * a finding derived from a count — rather than about text on a page.
 */

async function open(page: Page, studio: string, lesson: string, root: string) {
  await page.goto(`/#/${studio}/${lesson}`);
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await expect(page.locator(root)).toBeVisible({ timeout: 30_000 });
}

test.describe('every studio is reachable and declares itself', () => {
  test('all six are available, and none says Soon any more', async ({ page }) => {
    await page.goto('/#/');
    // Scoped to the studios list: the rail has a second list for the Project Lab, which is
    // not a studio.
    const studios = page.locator('.rail__list').first();
    await expect(studios.locator('li')).toHaveCount(6);
    await expect(page.locator('.rail').getByText('Soon')).toHaveCount(0);
  });

  // A studio whose address now resolves to its problem bank (the learning mandate §14) is opened
  // at one of its own lessons, which is where its workspace lives. The assertion is unchanged:
  // every studio mounts a workspace carrying its own name from the shared contract.
  test('each studio mounts its own workspace, named by the shared contract', async ({ page }) => {
    const expected: ReadonlyArray<readonly [string, string]> = [
      ['sql/sql-01-select', 'sql'],
      ['dsa/dsa-01-array', 'dsa'],
      ['programming', 'programming'],
      ['engineering', 'engineering'],
      ['system-design/sys-01-capacity', 'system-design'],
      ['lld/lld-01-responsibility', 'lld'],
    ];
    for (const [route, marker] of expected) {
      await page.goto(`/#/${route}`);
      await expect(page.locator(`[data-studio-workspace="${marker}"]`)).toBeAttached({
        timeout: 30_000,
      });
    }
  });

  // And the four studios that have a bank do open at it, with nothing in between.
  test('a studio with a problem bank opens at the bank', async ({ page }) => {
    for (const studio of ['sql', 'dsa', 'lld', 'system-design']) {
      await page.goto('/#/');
      await page.goto(`/#/${studio}`);
      await expect(page).toHaveURL(new RegExp(`#/${studio}/bank$`), { timeout: 30_000 });
    }
  });

  test('no studio shows another studio’s panes', async ({ page }) => {
    await open(page, 'lld', 'lld-01-responsibility', '.lsn__task');
    for (const foreign of ['Schema', 'Structure', 'Console', 'Debugger']) {
      await expect(page.getByRole('tab', { name: foreign, includeHidden: true })).toHaveCount(0);
    }
  });
});

test.describe('Git and Tools: Git that really merges', () => {
  test('runs the lesson script and builds a repository', async ({ page }) => {
    await open(page, 'engineering', 'eng-02-branches', '.lsn__task');
    await showPane(page, 'Console');
    await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
    await expect(page.locator('.econ__log')).toBeVisible();
    await expect(page.locator('.econ__out').last()).toContainText('add the feature');
    await showPane(page, 'Repository');
    await expect(page.locator('.erepo__commit')).toHaveCount(2);
  });

  test('fast-forwards without making a merge commit', async ({ page }) => {
    await open(page, 'engineering', 'eng-02-branches', '.lsn__task');
    await showPane(page, 'Console');
    await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
    await expect(page.getByText('No merge commit was needed.')).toBeVisible();
    await showPane(page, 'Repository');
    await expect(page.locator('.erepo__commit[data-merge="true"]')).toHaveCount(0);
  });

  test('produces a real conflict, with the merge base shown', async ({ page }) => {
    await open(page, 'engineering', 'eng-03-conflicts', '.lsn__task');
    await showPane(page, 'Console');
    await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
    // Scoped to the transcript: the lesson prose quotes the same line.
    await expect(page.locator('.econ__out').filter({ hasText: 'CONFLICT: 1 file(s)' })).toHaveCount(1);
    await expect(page.locator('.econ__out').last()).toContainText('<<<<<<< main');
    await showPane(page, 'Repository');
    await expect(page.locator('.erepo__conflict')).toContainText('timeout = 30');
  });

  test('refuses a commit while the conflict stands, and names the next action', async ({ page }) => {
    await open(page, 'engineering', 'eng-03-conflicts', '.lsn__task');
    await showPane(page, 'Console');
    const script = await editorValue(page, 'Commands, one per line');
    await setEditor(page, `${script.trim()}\nadd .\ncommit "merge"`, 'Commands, one per line');
    await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
    await expect(page.getByText(/unresolved conflicts/).first()).toBeVisible();
    await expect(page.locator('.smsg__next').first()).not.toHaveText('');
  });

  test('states what it does not implement rather than implying coverage', async ({ page }) => {
    await open(page, 'engineering', 'eng-01-commits', '.lsn__task');
    await showPane(page, 'Scope');
    await expect(page.getByText('Not implemented, and not claimed')).toBeVisible();
    await expect(page.locator('.escope__why').first()).toContainText('Not built yet');
  });

  test('says it is Git’s model and not Git', async ({ page }) => {
    await open(page, 'engineering', 'eng-01-commits', '.lsn__task');
    await showPane(page, 'Lesson');
    await expect(page.locator('.elesson')).toContainText('not Git');
  });
});

test.describe('System Design: every figure is modelled, and says so', () => {
  test('analyses the lesson design and reports the bottleneck', async ({ page }) => {
    await open(page, 'system-design', 'sys-01-capacity', '.lsn__task');
    await showPane(page, 'Analysis');
    await expect(page.locator('.sres__banner')).toContainText('modelled');
    await expect(page.locator('.sres__head')).toContainText('200 req/s');
  });

  test('tags every computed figure modelled, never real', async ({ page }) => {
    await open(page, 'system-design', 'sys-01-capacity', '.lsn__task');
    await showPane(page, 'Analysis');
    await expect(page.locator('[data-provenance="modelled"]').first()).toBeVisible();
    await expect(page.locator('.sres [data-provenance="real"]')).toHaveCount(0);
  });

  test('recomputes when the design changes, which is the point of an editor', async ({ page }) => {
    await open(page, 'system-design', 'sys-01-capacity', '.lsn__task');
    await showPane(page, 'Analysis');
    await expect(page.locator('.sres__head')).toContainText('200 req/s');
    await showPane(page, 'Design');
    await page.locator('#ms-db').fill('10');
    await showPane(page, 'Analysis');
    // Halving the database's speed halves the breaking point.
    await expect(page.locator('.sres__head')).toContainText('100 req/s');
  });

  test('refuses a latency at capacity instead of inventing one', async ({ page }) => {
    await open(page, 'system-design', 'sys-02-queueing', '.lsn__task');
    await showPane(page, 'Design');
    await page.locator('#sys-arrival').fill('400');
    await showPane(page, 'Analysis');
    await expect(page.getByText('unbounded — something is at capacity')).toBeVisible();
  });

  test('keeps the assumptions one click away, listed in full', async ({ page }) => {
    await open(page, 'system-design', 'sys-01-capacity', '.lsn__task');
    await showPane(page, 'Assumptions');
    await expect(page.locator('.sassume__list li')).toHaveCount(6);
    await expect(page.locator('.sassume')).toContainText('M/M/1');
    await expect(page.locator('.sassume__note')).toContainText('can still be the wrong one');
  });
});

test.describe('Low-Level Design: findings, never a score', () => {
  test('reports the concerns it counted, and the counts behind them', async ({ page }) => {
    await open(page, 'lld', 'lld-01-responsibility', '.lsn__task');
    await showPane(page, 'Findings');
    await expect(page.locator('.lfind__principle').first()).toHaveText('Single responsibility');
    await expect(page.locator('.lfind__observed').first()).toContainText('4 different concerns');
    await expect(page.locator('.lfind__table')).toContainText('Concerns');
  });

  test('never shows a score', async ({ page }) => {
    await open(page, 'lld', 'lld-01-responsibility', '.lsn__task');
    await showPane(page, 'Findings');
    await expect(page.locator('.lfind')).toContainText('that part is yours');
    // No per-finding or overall score anywhere. The envelope line says "no score", which is
    // the claim rather than a violation of it, so the check is scoped to the findings.
    await expect(page.locator('.lfind__list')).not.toContainText('score');
    await expect(page.locator('.lfind')).not.toContainText('out of 10');
  });

  test('generates the code from the model, so they cannot disagree', async ({ page }) => {
    await open(page, 'lld', 'lld-02-abstractions', '.lsn__task');
    await showPane(page, 'Code');
    await expect(page.locator('.lcode__text')).toContainText('class OrderService {');
    await expect(page.locator('.lcode__text')).toContainText('store: PostgresOrders');
  });

  test('the finding disappears when the model is fixed', async ({ page }) => {
    await open(page, 'lld', 'lld-02-abstractions', '.lsn__task');
    await showPane(page, 'Findings');
    await expect(page.locator('.lfind__principle').first()).toHaveText('Dependency inversion');
    await showPane(page, 'Model');
    await page.locator('#kind-pg').selectOption('interface');
    await showPane(page, 'Findings');
    await expect(page.getByText('Nothing to report.')).toBeVisible();
  });

  test('the generated code follows the model immediately', async ({ page }) => {
    await open(page, 'lld', 'lld-02-abstractions', '.lsn__task');
    await showPane(page, 'Model');
    await page.locator('#kind-pg').selectOption('interface');
    await showPane(page, 'Code');
    await expect(page.locator('.lcode__text')).toContainText('interface PostgresOrders {');
  });

  test('finds the cycle and loses it when a field is removed', async ({ page }) => {
    await open(page, 'lld', 'lld-04-coupling', '.lsn__task');
    await showPane(page, 'Findings');
    // Scoped to the finding: the lesson prose quotes the same path.
    const cycle = page.locator('.lfind__observed').filter({ hasText: 'dependency cycle' });
    await expect(cycle).toHaveCount(1);
    await expect(cycle).toContainText('Order → Customer → Order');
    await showPane(page, 'Model');
    await activate(page.getByRole('button', { name: 'Remove' }).last(), page);
    await showPane(page, 'Findings');
    await expect(page.locator('.lfind__observed').filter({ hasText: 'dependency cycle' })).toHaveCount(0);
  });
});

test.describe('the narrow layout holds in every new studio', () => {
  for (const [studio, lesson, root, tab] of [
    ['engineering', 'eng-01-commits', '.lsn__task', 'Scope'],
    ['system-design', 'sys-01-capacity', '.lsn__task', 'Assumptions'],
    ['lld', 'lld-01-responsibility', '.lsn__task', 'Findings'],
  ] as const) {
    test(`${studio} shows one pane at a time and does not overflow`, async ({ page }) => {
      test.skip(test.info().project.name !== 'mobile-375', 'about the narrow layout');
      await open(page, studio, lesson, root);
      // Shared lesson page: the view is a results tab in the Code half, and the lesson half leaves.
      await showPane(page, tab);
      await expect(page.locator('.plyt__left')).toBeHidden();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }
});
