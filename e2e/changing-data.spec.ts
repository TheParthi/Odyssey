import { expect, test, type Page } from '@playwright/test';
import { activate, openResultsTab, showPane, setEditor, writeExerciseQuery } from './actions.js';

/**
 * `sql-08-insert` and `sql-09-update-delete`, driven end to end against the real engine.
 *
 * These are the first lessons in which a learner's statement changes data, so the assertions
 * here are about the two things that must hold in a real browser and not only in Node:
 *
 * 1. **The change is real and reported as a change** — PostgreSQL's own count of changed rows
 *    reaches the screen, separately from the rows returned, and a write exercise is marked on
 *    the table it leaves behind.
 * 2. **Nothing reaches the lesson tables.** A learner who empties the workspace and then opens
 *    lesson 1 in the same session still gets the 22,685 employees every answer key was
 *    measured against.
 *
 * Every number is read back out of the rendered interface after a real run. Nothing is mocked.
 */

async function open(page: Page, lessonId: string) {
  await page.goto(`/#/sql/${lessonId}`);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('odyssey:engine-optin', 'granted');
  });
  await page.reload();
}

async function run(page: Page, sql: string) {
  await showPane(page, 'Write');
  await setEditor(page, sql);
  await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
  await showPane(page, 'Result');
}

async function check(page: Page, exerciseNumber: number, sql: string) {
  await showPane(page, 'Read');
  const exercise = page.locator(`section[aria-label="Exercise ${String(exerciseNumber)}"]`);
  await writeExerciseQuery(page, exercise, sql);
  await activate(exercise.getByRole('button', { name: 'Run it and check' }), page);
  await expect(exercise.locator('.ex__outcome')).toBeVisible({ timeout: 120_000 });
  return exercise.locator('.ex__outcome');
}

test('lesson 8 opens on the workspace, not the lesson tables, and says it has not been reviewed', async ({
  page,
}) => {
  await open(page, 'sql-08-insert');
  await expect(page.getByRole('heading', { name: 'Adding rows' })).toBeVisible();
  await expect(page.locator('.lesson__prov')).toContainText('not reviewed yet');
  await showPane(page, 'Schema');
  const schema = page.locator('.schema');
  await expect(schema).toContainText('signups');
  await expect(schema).toContainText('mentor');
  await expect(schema).toContainText('the counts below are from when it was built');
  await expect(schema).not.toContainText('employees');
});

test('an INSERT reports what it changed, separately from what it returned', async ({ page }) => {
  await open(page, 'sql-08-insert');
  await run(page, "insert into signups (id, name, cohort, joined_on) values (9, 'Ida Iyer', '2026-C', date '2026-06-02')");
  const count = page.locator('.results__count');
  await expect(count).toContainText('1 row changed', { timeout: 120_000 });
  await expect(count).toContainText('Nothing was returned');

  // Executed once: no EXPLAIN ANALYZE ran it a second time behind the learner's back.
  await run(page, 'select count(*) as n from signups');
  await expect(page.locator('table tbody')).toContainText('9', { timeout: 120_000 });
});

test('a changing statement has no plan, and the Plan tab says why', async ({ page }) => {
  await open(page, 'sql-09-update-delete');
  await run(page, "update signups set mentor = 'Hari Rao' where id = 3");
  await expect(page.locator('.results__count')).toContainText('1 row changed', { timeout: 120_000 });
  await openResultsTab(page, 'Plan');
  await expect(page.locator('.plan__none')).toContainText('would have run it a second time');
});

test('the lesson tables do not exist from the workspace', async ({ page }) => {
  await open(page, 'sql-08-insert');
  await run(page, 'select count(*) from employees');
  await expect(page.locator('.smsg')).toContainText('relation "employees" does not exist', {
    timeout: 120_000,
  });
});

test('a schema-qualified name is refused before it reaches PostgreSQL', async ({ page }) => {
  await open(page, 'sql-09-update-delete');
  await run(page, 'delete from public.employees');
  await expect(page.locator('.smsg')).toContainText('names another schema', { timeout: 120_000 });
});

test('sql-08 exercise 3 is marked on the table: right rows pass, the text "null" does not', async ({
  page,
}) => {
  await open(page, 'sql-08-insert');
  const pass = await check(
    page,
    3,
    "insert into signups (id, name, cohort, joined_on, mentor) values (9, 'Ida Iyer', '2026-C', date '2026-06-02', 'Hari Rao'), (10, 'Jonas Jensen', '2026-C', date '2026-06-02', null)",
  );
  await expect(pass).toHaveAttribute('data-status', 'correct');

  const fail = await check(
    page,
    3,
    "insert into signups (id, name, cohort, joined_on, mentor) values (9, 'Ida Iyer', '2026-C', date '2026-06-02', 'Hari Rao'), (10, 'Jonas Jensen', '2026-C', date '2026-06-02', 'null')",
  );
  await expect(fail).not.toHaveAttribute('data-status', 'correct');
});

test('sql-09 exercise 4: the bare starter empties the table, and the check says so by the count', async ({
  page,
}) => {
  await open(page, 'sql-09-update-delete');
  const outcome = await check(page, 4, 'delete from signups');
  await expect(outcome).not.toHaveAttribute('data-status', 'correct');
  await expect(outcome).toContainText('it should hold 6');

  const right = await check(page, 4, "delete from signups where cohort = '2026-C'");
  await expect(right).toHaveAttribute('data-status', 'correct');
});

test('emptying the workspace leaves the lesson dataset exactly as measured, in the same session', async ({
  page,
}) => {
  await open(page, 'sql-09-update-delete');
  await run(page, 'delete from signups');
  await expect(page.locator('.results__count')).toContainText('8 rows changed', { timeout: 120_000 });

  // Same page, same engine, same session — a different lesson.
  await page.goto('/#/sql/sql-01-select');
  await run(page, 'select count(*) as n from employees');
  await expect(page.locator('table tbody')).toContainText('22685', { timeout: 120_000 });
});
