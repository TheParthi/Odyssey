import { expect, test, type Page } from '@playwright/test';
import { activate, showPane, setEditor, writeExerciseQuery } from './actions.js';

/**
 * `sql-07-join-fix`, driven end to end against the real engine.
 *
 * This is the lesson that carries `J2` **step 6** of `docs/phase0/02-personas-and-journeys.md`
 * §2 — *she fixes the join condition and the fan-out disappears from the visualisation.* Step 6
 * was previously not demonstrable: over `departments` and `employees` the fan-out is intrinsic
 * to the data, so no corrected predicate can remove it. The `budgets` table was added to the
 * dataset for exactly that step, with three rows per department and nothing else.
 *
 * Every number below is the engine's own answer, read back out of the rendered interface after
 * a real run in a real browser. Nothing is asserted from the lesson's text, and nothing is
 * mocked: the broken query and the repaired query are both executed, and the difference between
 * them is what the assertions are about.
 */

const BROKEN =
  'select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id';
const REPAIRED =
  "select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'";

async function openLesson(page: Page) {
  await page.goto('/#/sql/sql-07-join-fix');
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
  await expect(page.locator('.results__count')).toContainText(/row/, { timeout: 120_000 });
}

test('the lesson is reachable, is the seventh lesson, and says it has not been reviewed', async ({
  page,
}) => {
  await openLesson(page);
  await expect(page.getByRole('heading', { name: 'Fixing a join that lies' })).toBeVisible();
  // G-E is open for this lesson too, and the page says so from `reviewedBy: null` in the data.
  await expect(page.locator('.lesson__prov')).toContainText('not reviewed yet');
});

test('the schema panel shows the budgets table with the count the engine measured', async ({
  page,
}) => {
  await openLesson(page);
  // The lesson's first instruction is "open the Schema tab and look at it". The learner cannot
  // diagnose a grain problem without seeing the grain, so `period` has to be there.
  await run(page, 'select count(*) as n from budgets');
  await showPane(page, 'Schema');
  const schema = page.locator('.schema');
  await expect(schema).toContainText('budgets');
  await expect(schema).toContainText('period');
  await expect(schema).toContainText('13,611 rows');
});

test('J2 steps 1-2 — the broken query runs, and returns 13,611 rows instead of 4,537', async ({
  page,
}) => {
  await openLesson(page);
  await run(page, BROKEN);
  // It ran. There is no error to read, which is the entire premise of J2.
  await expect(page.locator('.results__count')).toContainText('13,611');
  await expect(page.locator('.results__count')).not.toContainText('4,537');
  await expect(page.locator('table thead')).toContainText('department');
  await expect(page.locator('table thead')).toContainText('amount');
});

test('J2 steps 3-4 — the fan-out is drawn, and the plan corroborates it', async ({ page }) => {
  await openLesson(page);
  await run(page, BROKEN);

  await activate(page.getByRole('tab', { name: /^Plan/ }), page);
  const spine = page.locator('.spine');
  // Shown, not refused: a Hash Join reports Actual Rows, so the derived stage reconciles with
  // a real node and S4's rule is satisfied rather than fired.
  await expect(spine.locator('.spine__row[data-refused="true"]')).toHaveCount(0);
  await expect(spine).toContainText('13,611');

  // "Drawn" now means drawn. Until 2026-12-06 this test asserted only that the number 13,611
  // appeared, which is why `Q-G1`'s `J2` step 3 was scored PARTIAL: two numbers in a column are
  // a fan-out only to someone who already knows to divide them. The stage that grew carries an
  // inlet — the preceding stage's cardinality, drawn to the same scale — and says in words
  // what happened between the two.
  const grew = spine.locator('.spine__row[data-change="grew"]');
  await expect(grew).toHaveCount(1);
  await expect(grew.locator('.spine__inlet')).toBeAttached();
  await expect(grew.locator('.spine__change')).toContainText('3.00x');
  await expect(grew.locator('.spine__change')).toContainText('4,537 rows that reached it');
  await expect(grew.locator('.spine__change')).toContainText('9,074 more came out than went in');
  // And the comparison is marked as arithmetic, beside two figures that are measurements.
  await expect(grew.locator('.spine__change')).toContainText('(derived)');

  await activate(page.getByRole('tab', { name: 'Plan' }), page);
  await expect(page.locator('.plan')).toContainText('Hash Join');
  await expect(page.locator('.plan')).toContainText('13,611');
});

test('J2 step 5 — DISTINCT does not fix it, and the lesson is right about why', async ({
  page,
}) => {
  await openLesson(page);
  // The three amounts for a department differ, so the rows were never duplicates and there is
  // nothing for DISTINCT to remove. The count does not budge.
  await run(
    page,
    'select distinct d.name, b.amount from departments d join budgets b on b.dept_id = d.id',
  );
  await expect(page.locator('.results__count')).toContainText('13,611');

  // Dropping the amount does collapse it to 4,537 — and that is the trap, because the number
  // the question asked for is the one that was thrown away.
  await run(page, 'select distinct d.name from departments d join budgets b on b.dept_id = d.id');
  await expect(page.locator('.results__count')).toContainText('4,537');
});

test('J2 step 6 — repairing the ON condition removes the fan-out entirely', async ({ page }) => {
  await openLesson(page);

  // The broken predicate first, so the change is measured and not merely stated.
  await run(page, BROKEN);
  await expect(page.locator('.results__count')).toContainText('13,611');

  // The same join, the same tables, the same join type. One condition added.
  await run(page, REPAIRED);
  await expect(page.locator('.results__count')).toContainText('4,537');
  await expect(page.locator('.results__count')).not.toContainText('13,611');

  // And the fan-out is gone from the visualisation, which is what step 6 actually asks for:
  // the engine's own Hash Join now reports one row per department.
  await activate(page.getByRole('tab', { name: 'Plan' }), page);
  await expect(page.locator('.plan')).toContainText('Hash Join');
  await expect(page.locator('.plan')).toContainText('4,537');
  await activate(page.getByRole('tab', { name: /^Plan/ }), page);
  await expect(page.locator('.spine')).toContainText('4,537');
  await expect(page.locator('.spine')).not.toContainText('13,611');
  // Step 6's own wording: *the fan-out disappears from the visualisation*. With the inlet drawn,
  // that is now checkable as the absence of a drawing rather than the absence of a number.
  await expect(page.locator('.spine .spine__row[data-change="grew"]')).toHaveCount(0);
});

test('the inflated total and the real one are both the engine’s, and they differ', async ({
  page,
}) => {
  await openLesson(page);
  await run(page, 'select sum(b.amount) as total from departments d join budgets b on b.dept_id = d.id');
  await expect(page.locator('table tbody')).toContainText('7912981164');

  await run(
    page,
    "select sum(b.amount) as total from departments d join budgets b on b.dept_id = d.id and b.period = '2026-Q1'",
  );
  await expect(page.locator('table tbody')).toContainText('2536213307');
});

test('the repair exercise is marked by running it, and the WHERE route passes too', async ({
  page,
}) => {
  await openLesson(page);
  await showPane(page, 'Read');
  // Exercise 3 is the repair. Answered with the period in a WHERE clause rather than in the ON
  // condition — a different query reaching the same rows, which for an inner join it does.
  const exercise = page.locator('section[aria-label="Exercise 3"]');
  await writeExerciseQuery(page, exercise, 
      "select d.name as department, b.amount from departments d join budgets b on b.dept_id = d.id where b.period = '2026-Q1'",
    );
  await activate(exercise.getByRole('button', { name: 'Run it and check' }), page);
  await expect(exercise.locator('.ex__outcome')).toBeVisible({ timeout: 120_000 });
  await expect(exercise.locator('.ex__outcome')).toHaveAttribute('data-status', 'correct');
});

test('the unrepaired query is marked wrong, which is the exercise working', async ({ page }) => {
  await openLesson(page);
  await showPane(page, 'Read');
  const exercise = page.locator('section[aria-label="Exercise 3"]');
  await writeExerciseQuery(page, exercise, BROKEN);
  await activate(exercise.getByRole('button', { name: 'Run it and check' }), page);
  await expect(exercise.locator('.ex__outcome')).toBeVisible({ timeout: 120_000 });
  await expect(exercise.locator('.ex__outcome')).not.toHaveAttribute('data-status', 'correct');
});

test('a period that does not exist returns nothing, and invents no rows', async ({ page }) => {
  await openLesson(page);
  await run(
    page,
    "select d.name, b.amount from departments d join budgets b on b.dept_id = d.id and b.period = '2027-Q9'",
  );
  await expect(page.locator('.results__count')).toContainText('0');
  await expect(page.locator('.results__count')).not.toContainText('4,537');
});

test('an unsupported operation on budgets is reported with PostgreSQL’s own words', async ({
  page,
}) => {
  await openLesson(page);
  await showPane(page, 'Write');
  await setEditor(page, 'select d.name from departments d join budgets b on b.quarter = d.id');
  await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
  await showPane(page, 'Result');
  // `quarter` is not a column of budgets. The learner sees what the engine said, and the
  // message names the real column so the fix is findable.
  await expect(page.locator('.smsg')).toContainText(/does not exist/i, { timeout: 120_000 });
});
