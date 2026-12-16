import { expect, test, type Page } from '@playwright/test';
import { activate, openNav, setEditor, showPane, writeInEditor } from './actions.js';

/**
 * The Data Structures Studio, driven end to end against the real engine.
 *
 * Nothing here is asserted from the lesson text. Every figure is read back out of the rendered
 * interface after a real execution in a real browser, which is the only way to tell a studio
 * that works from a studio that renders.
 *
 * Two of these tests are regressions for defects that **only a rendered page revealed**, both
 * found on 2026-12-06 while the unit suite was entirely green:
 *   · the step buttons closed over a stale index, so rapid clicks advanced one step in total;
 *   · the Cost panel took its natural height and squeezed the Inspector to zero, hiding the
 *     broken-invariant report that lesson 7 exists for.
 */

const SEVEN = [
  'dsa-01-array',
  'dsa-02-front-vs-back',
  'dsa-03-list',
  'dsa-04-binary-search',
  'dsa-05-bst',
  'dsa-06-shape',
  'dsa-07-silent-wrong',
];

async function openLesson(page: Page, id: string) {
  await page.goto(`/#/dsa/${id}`);
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await expect(page.locator('.dstudio .lsn__task, [data-studio-workspace="dsa"] .lsn__task').first()).toBeAttached({ timeout: 30_000 });
}

async function runOps(page: Page, source: string) {
  await showPane(page, 'Operations');
  await setEditor(page, source, 'Your operations');
  await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
  await showPane(page, 'Structure');
  await expect(page.locator('.scrub__label')).toBeVisible({ timeout: 60_000 });
}

async function toLastStep(page: Page) {
  const range = page.locator('.scrub__range');
  const max = await range.getAttribute('max');
  await range.fill(max ?? '0');
}

function counter(page: Page, name: string) {
  return page
    .locator('.cost__row')
    .filter({ has: page.getByText(name, { exact: true }) })
    .first()
    .locator('.tval__value');
}

test.describe('the studio exists and is reachable', () => {
  test('is listed as available, not as Soon', async ({ page }) => {
    await page.goto('/#/');
    // Scoped to the rail: the studio index lists it too, and both are legitimate.
    await openNav(page);
    const rail = page.locator('.rail__list').getByRole('button', { name: /Data Structures/ });
    await expect(rail).toBeVisible();
    await expect(rail).not.toContainText('Soon');

  });

  test('opens its own workspace, with its own five panes', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    // Shared lesson page: the lesson's tabs on the left, the operations editor and the views of a
    // run on the right.
    for (const name of ['Task', 'Lesson', 'Commands', 'Structure', 'Inspector', 'Cost']) {
      await expect(page.getByRole('tab', { name, exact: true, includeHidden: true })).toHaveCount(1);
    }
    await expect(page.getByRole('textbox', { name: 'Your operations', includeHidden: true })).toHaveCount(1);
    // And not SQL Studio's panes, which would be the reskin the brief forbids.
    await expect(page.getByRole('tab', { name: 'Schema', includeHidden: true })).toHaveCount(0);
  });

  test('carries all seven lessons, each saying it has not been reviewed', async ({ page }) => {
    for (const id of SEVEN) {
      await openLesson(page, id);
      await expect(page.locator('.dlesson__prov')).toContainText('not reviewed yet');
    }
  });

  test('renders emphasis in prose rather than printing asterisks', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    await showPane(page, 'Lesson');
    await expect(page.locator('.dlesson__block strong').first()).toBeVisible();
    await expect(page.locator('.plyt__left')).not.toContainText('**');
  });

  /*
   * The single-asterisk form, found by the owner on 2026-12-11: lesson 1 says "that is what
   * *amortised* means" and the panel printed the asterisks, because the renderer only knew
   * `**bold**`. Asserted on the rendered element AND on the absence of the literal string, so
   * neither a renderer that drops the word nor one that prints it raw can pass.
   */
  test('renders *single asterisk* emphasis as an em, not as asterisks', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    await showPane(page, 'Lesson');
    await expect(page.locator('.dlesson__block em', { hasText: 'amortised' })).toBeVisible();
    await expect(page.locator('.plyt__left')).not.toContainText('*amortised*');
  });
});

test.describe('real execution, with counters the engine incremented', () => {
  test('appending 32 values costs 30 moves and 5 allocations', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    const ops = Array.from({ length: 32 }, (_, i) => `append ${String(i + 1)}`).join('\n');
    await runOps(page, ops);
    await showPane(page, 'Cost');
    await expect(counter(page, 'moves')).toHaveText('30');
    await expect(counter(page, 'allocations')).toHaveText('5');
  });

  test('marks every counter real and names the engine that witnessed it', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    await runOps(page, 'append 1\nappend 2');
    await showPane(page, 'Cost');
    const row = page.locator('.cost__row').first();
    await expect(row.locator('[data-provenance="real"]')).toHaveCount(1);
    await expect(page.locator('.dstudio__envelope')).toContainText('dsa-ref@1');
  });

  test('draws the spare capacity as allocated and empty, not as absent', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    await runOps(page, 'append 1\nappend 2\nappend 3');
    await toLastStep(page);
    await expect(page.locator('.struct__slot[data-used="false"]')).toHaveCount(1);
    await expect(page.locator('.struct__legend')).toContainText('capacity 4');
  });
});

test.describe('the step control, which SQL Studio has no equivalent of', () => {
  test('steps forward and back through retained frames', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    await runOps(page, 'append 1\nappend 2\nappend 3');
    await expect(page.locator('.scrub__count')).toContainText('step 1 /');
    await activate(page.getByRole('button', { name: 'Forward' }), page);
    await expect(page.locator('.scrub__count')).toContainText('step 2 /');
    await activate(page.getByRole('button', { name: 'Back', exact: true }), page);
    await expect(page.locator('.scrub__count')).toContainText('step 1 /');
  });

  test('REGRESSION: three quick Forward clicks advance three steps, not one', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    await runOps(page, 'append 1\nappend 2\nappend 3\nappend 4');
    const forward = page.getByRole('button', { name: 'Forward' });
    await forward.click();
    await forward.click();
    await forward.click();
    await expect(page.locator('.scrub__count')).toContainText('step 4 /');
  });

  test('disables Back at the start and Forward at the end', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    await runOps(page, 'append 1\nappend 2');
    await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
    await toLastStep(page);
    await expect(page.getByRole('button', { name: 'Forward' })).toBeDisabled();
  });
});

test.describe('dsa-04: a measurement and a bound, kept apart', () => {
  const SORTED = Array.from({ length: 31 }, (_, i) => `append ${String((i + 1) * 2)}`).join('\n');

  test('finds the last element in 5 comparisons by halving', async ({ page }) => {
    await openLesson(page, 'dsa-04-binary-search');
    await runOps(page, `${SORTED}\nbsearch 62`);
    await showPane(page, 'Cost');
    await expect(counter(page, 'comparisons')).toHaveText('5');
  });

  test('takes 31 comparisons to walk to the same element', async ({ page }) => {
    await openLesson(page, 'dsa-04-binary-search');
    await runOps(page, `${SORTED}\nfind 62`);
    await showPane(page, 'Cost');
    await expect(counter(page, 'comparisons')).toHaveText('31');
  });

  test('shows the asymptotic bound as curated and unreviewed, never as real', async ({ page }) => {
    await openLesson(page, 'dsa-04-binary-search');
    await runOps(page, `${SORTED}\nbsearch 62`);
    await showPane(page, 'Cost');
    const claim = page
      .locator('.cost__row')
      .filter({ hasText: 'binary search' })
      .first();
    await expect(claim.locator('[data-provenance="curated"]')).toHaveCount(1);
    await expect(claim).toContainText('O(log n)');
    await expect(claim).toContainText('not reviewed yet');
  });

  test('REFUSES binary search on unsorted data instead of answering', async ({ page }) => {
    await openLesson(page, 'dsa-04-binary-search');
    await runOps(page, 'append 5\nappend 2\nappend 9\nbsearch 2');
    await showPane(page, 'Structure');
    await expect(page.locator('.dstudio__refusals')).toContainText('not sorted');
    await showPane(page, 'Cost');
    // And it really did not run: no comparison was charged for the refused operation.
    await expect(counter(page, 'comparisons')).toHaveText('0');
  });
});

test.describe('dsa-07: the silent wrong', () => {
  const BUILD = [50, 30, 70, 20, 40, 60, 80].map((v) => `insert ${String(v)}`).join('\n');

  test('accepts the naive delete, refuses nothing, and breaks exactly one invariant', async ({
    page,
  }) => {
    await openLesson(page, 'dsa-07-silent-wrong');
    await runOps(page, `${BUILD}\ndelete_naive 50`);
    await toLastStep(page);
    await expect(page.locator('.dstudio__refusals')).toHaveCount(0);
    await showPane(page, 'Inspector');
    await expect(page.locator('.insp__alarm')).toContainText('One rule is broken');
    await expect(page.locator('.insp__inv-row[data-holds="false"]')).toHaveCount(1);
    await expect(page.locator('.insp__inv-row[data-holds="false"]')).toContainText(
      'an in-order walk comes out sorted',
    );
  });

  test('names what is wrong, in order, rather than only that something is', async ({ page }) => {
    await openLesson(page, 'dsa-07-silent-wrong');
    await runOps(page, `${BUILD}\ndelete_naive 50`);
    await toLastStep(page);
    await showPane(page, 'Inspector');
    await expect(page.locator('.insp__inv-row[data-holds="false"]')).toContainText(
      '40 appears before 20',
    );
    await expect(page.locator('.insp__facts')).toContainText('30, 40, 20, 60, 70, 80');
  });

  test('the tree is still a tree: cycle and reachability both hold', async ({ page }) => {
    await openLesson(page, 'dsa-07-silent-wrong');
    await runOps(page, `${BUILD}\ndelete_naive 50`);
    await toLastStep(page);
    await showPane(page, 'Inspector');
    await expect(page.locator('.insp__inv-row[data-holds="true"]')).toHaveCount(2);
  });

  test('the correct delete repairs it, and costs exactly the same', async ({ page }) => {
    await openLesson(page, 'dsa-07-silent-wrong');
    await runOps(page, `${BUILD}\ndelete_naive 50`);
    await showPane(page, 'Cost');
    const naive = await counter(page, 'comparisons').textContent();

    await runOps(page, `${BUILD}\ndelete 50`);
    await toLastStep(page);
    await showPane(page, 'Inspector');
    await expect(page.locator('.insp__alarm')).toHaveCount(0);
    await expect(page.locator('.insp__inv-row[data-holds="false"]')).toHaveCount(0);
    await expect(page.locator('.insp__facts')).toContainText('20, 30, 40, 60, 70, 80');

    await showPane(page, 'Cost');
    await expect(counter(page, 'comparisons')).toHaveText(naive ?? '');
  });

  test('REGRESSION: the Inspector is actually visible beside the Cost panel', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop-1280', 'about the wide layout');
    await openLesson(page, 'dsa-07-silent-wrong');
    await runOps(page, `${BUILD}\ndelete_naive 50`);
    await toLastStep(page);
    await showPane(page, 'Inspector');
    const box = await page.locator('.ptest__content').boundingBox();
    expect(box?.height ?? 0).toBeGreaterThan(100);
    await expect(page.locator('.insp__alarm')).toBeInViewport();
  });
});

test.describe('faults and marking', () => {
  test('reports an unknown operation at its real position, with a caret', async ({ page }) => {
    await openLesson(page, 'dsa-05-bst');
    await showPane(page, 'Operations');
    await setEditor(page, 'insert 5\npush_front 3', 'Your operations');
    await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
    await expect(page.locator('.ops__at')).toContainText('character 10');
    await expect(page.locator('.ops__at')).toContainText('line 2, column 1');
    await expect(page.getByText('is not an operation on this structure')).toBeVisible();
  });

  test('marks a write-operations exercise by executing a different route', async ({ page }) => {
    await openLesson(page, 'dsa-05-bst');
    const card = page.locator('.dex[data-kind="write-operations"]').first();
    await writeInEditor(page, card, 'insert 2\ninsert 3\ninsert 1', 'Your operations');
    await activate(card.getByRole('button', { name: 'Run and compare' }), page);
    await expect(card.locator('[data-status="correct"]')).toBeVisible({ timeout: 30_000 });
  });

  test('fails an answer that reaches the same values in the wrong shape', async ({ page }) => {
    await openLesson(page, 'dsa-05-bst');
    const card = page.locator('.dex[data-kind="write-operations"]').first();
    await writeInEditor(page, card, 'insert 1\ninsert 2\ninsert 3', 'Your operations');
    await activate(card.getByRole('button', { name: 'Run and compare' }), page);
    await expect(card.locator('[data-status="incorrect"]')).toBeVisible({ timeout: 30_000 });
    await expect(card).toContainText('h2');
  });
});

test.describe('the narrow layout', () => {
  test('shows one pane at a time and states that it is doing so', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile-375', 'about the narrow layout');
    await openLesson(page, 'dsa-01-array');
    await expect(page.locator('.dstudio__narrow-note')).toBeVisible();
    await showPane(page, 'Cost');
    await expect(page.locator('.cost__row').first()).toBeVisible();
    await expect(page.locator('.plyt__left')).toBeHidden();
  });

  test('nothing overflows horizontally', async ({ page }) => {
    await openLesson(page, 'dsa-01-array');
    await runOps(page, 'append 1\nappend 2\nappend 3');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
