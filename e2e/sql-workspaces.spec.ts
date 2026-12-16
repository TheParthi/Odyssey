import { expect, test } from '@playwright/test';
import { SQL_PROBLEMS } from '../packages/engine-sql/src/problems/registry.js';
import { activate, setEditor, showCodePane } from './actions.js';

/**
 * Every SQL problem workspace, opened in a real browser against the real PGlite engine.
 *
 * For each of the problems in the registry this runs the problem's own reference query in the
 * Playground and requires:
 *
 * - the page's verdict on the default dataset to be a match;
 * - "Check on every dataset" to report a match on every dataset the problem defines;
 * - for a data-changing problem, the change view to show the affected-row count PostgreSQL
 *   reported, equal to the measured count in the problem's definition;
 * - for a problem whose definition says the trace refuses it (`traceRefused`), the page to show
 *   that refusal with the stated reason;
 * - for every other problem, the logical trace to render (not refuse), and to step forward
 *   to its last step and back to its first.
 *
 * What this proves and what it does not. The expected outputs come from the problem
 * definitions, which `problems.integration.test.ts` re-measures on PostgreSQL every run — so
 * this is the browser half of that check: the page wires the real engine, the real datasets
 * and the real comparison together for all of them. It does not hand-work any answer; the
 * three blocks in `sql-bank.spec.ts` do that for their problems. It also says nothing about
 * whether a workspace teaches well, which is the educational review.
 */

for (const p of SQL_PROBLEMS) {
  const catalogueId = p.catalogueIds[0] ?? `extra-${p.id}`;
  test(`workspace ${p.id} (${catalogueId}): the reference matches every dataset and its ${p.change === undefined ? 'trace steps' : 'change view shows'}`, async ({ page }) => {
    await page.goto(`/#/sql/problem-${catalogueId}`);
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
    await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });

    // The editor is the right half of the problem page; below 768 it is under Code.
    await showCodePane(page);
    const editor = page.getByRole('textbox', { name: 'Your SQL query' });
    await expect(editor).toBeVisible();
    await setEditor(page, p.reference);
    await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
    await expect(page.getByRole('status').filter({ hasText: 'Matches the expected output for this test.' })).toBeVisible({ timeout: 90_000 });

    if (p.change !== undefined) {
      const affected = p.change.affected[p.cases[0]?.id ?? ''];
      const view = page.locator('[data-change]');
      await expect(view).toBeVisible();
      await expect(view).toContainText(`${String(affected)} row${affected === 1 ? '' : 's'} affected; the reference statement affects ${String(affected)}`);
    } else if (p.traceRefused !== undefined) {
      // The trace cannot draw this reference and must say so, with the definition's reason.
      await expect(page.locator('[data-trace="refused"]')).toContainText(p.traceRefused);
    } else {
      await expect(page.locator('[data-trace="ok"]')).toBeVisible();
      const step = page.locator('.strace__step');
      const label = (await step.getAttribute('aria-label')) ?? '';
      const total = Number(/of (\d+)$/.exec(label)?.[1] ?? '0');
      expect(total, label).toBeGreaterThanOrEqual(2);
      for (let i = 2; i <= total; i += 1) {
        await activate(page.getByRole('button', { name: 'Next step' }), page);
        await expect(step).toHaveAttribute('aria-label', `Step ${String(i)} of ${String(total)}`);
      }
      for (let i = total - 1; i >= 1; i -= 1) {
        await activate(page.getByRole('button', { name: 'Previous step' }), page);
        await expect(step).toHaveAttribute('aria-label', `Step ${String(i)} of ${String(total)}`);
      }
    }

    // Submit runs the query on every dataset (it was "Check on every dataset").
    await activate(page.getByRole('button', { name: 'Submit', exact: true }), page);
    const every = page.getByRole('list', { name: 'Every test' });
    await expect(every.locator('li[data-verdict="pass"]')).toHaveCount(p.cases.length, { timeout: 90_000 });
    await expect(every.locator('li[data-verdict="fail"]')).toHaveCount(0);
  });
}
