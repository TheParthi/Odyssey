import { expect, test, type Page } from '@playwright/test';
import { activate, showPane, setEditor, writeExerciseQuery } from './actions.js';

/**
 * `sql-06-join`, driven end to end against the real engine.
 *
 * This lesson exists to satisfy `Q-G1` under option A, whose revised wording cites `J2` of
 * `docs/phase0/02-personas-and-journeys.md` §2 — and `J2`'s seventh step is *the learner can
 * explain why a join multiplies rows*. A lesson that merely renders does not demonstrate that
 * step, so this file executes the lesson's own queries in a real browser against real PGlite
 * and asserts the numbers the lesson prints, the provenance it claims, and the one thing it
 * claims that no other lesson can: that the FROM stage is **shown** rather than refused.
 *
 * Nothing here is mocked and nothing is asserted from the lesson text. Every figure is the
 * engine's own answer, read out of the rendered interface.
 */

/** Opt in once, in storage, so the engine starts without the connection notice. */
async function openJoinLesson(page: Page) {
  await page.goto('/#/sql/sql-06-join');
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

test('the lesson is reachable, is the sixth lesson, and says it has not been reviewed', async ({
  page,
}) => {
  await openJoinLesson(page);
  await expect(page.getByRole('heading', { name: 'Joining two tables' })).toBeVisible();
  // The whole curriculum is unreviewed, and the interface says so from DATA (reviewedBy: null
  // on the lesson's curated tag), not from prose someone remembered to write. G-E is open and
  // must stay visibly open on the page.
  await expect(page.locator('.lesson__prov')).toContainText('not reviewed yet');
});

test('the inner join really returns 22,578 rows, and the engine is what says so', async ({
  page,
}) => {
  await openJoinLesson(page);
  await run(
    page,
    'select d.name as department, e.name as employee from departments d join employees e on e.dept_id = d.id',
  );

  // The figure the lesson prints, read back out of a real run rather than trusted.
  await expect(page.locator('.results__count')).toContainText('22,578');

  // Real rows, with both tables' data in them. Aliases matter here: both tables have `name`.
  const rows = page.locator('table tbody tr');
  expect(await rows.count()).toBeGreaterThan(0);
  await expect(page.locator('table thead')).toContainText('department');
  await expect(page.locator('table thead')).toContainText('employee');
});

test('the FROM stage is SHOWN for a join, not refused — the first lesson where it is', async ({
  page,
}) => {
  await openJoinLesson(page);
  await run(
    page,
    'select d.name as department, e.name as employee from departments d join employees e on e.dept_id = d.id',
  );

  await activate(page.getByRole('tab', { name: /^Plan/ }), page);
  const spine = page.locator('.spine');

  // Every earlier lesson's FROM stage is refused under the S4 rule, because no plan node
  // reports the pre-filter cardinality. A Hash Join does report it, so here the derived stage
  // reconciles with a real node and is drawn. This assertion is the lesson's central claim.
  await expect(spine.locator('.spine__row[data-refused="true"]')).toHaveCount(0);
  await expect(spine).toContainText('22,578');
  await expect(spine.locator('.spine__row[data-provenance="derived"]').first()).toBeVisible();
  await expect(spine.locator('.spine__row[data-provenance="real"]').first()).toBeVisible();

  // And the plan tab carries the node the derived stage was reconciled against.
  await activate(page.getByRole('tab', { name: 'Plan' }), page);
  await expect(page.locator('.plan')).toContainText('Hash Join');
  await expect(page.locator('.plan')).toContainText('22,578');
});

test('the LEFT JOIN exercise finds the 1,678 departments the inner join hides', async ({
  page,
}) => {
  await openJoinLesson(page);
  await run(
    page,
    'select d.name from departments d left join employees e on e.dept_id = d.id where e.id is null',
  );
  await expect(page.locator('.results__count')).toContainText('1,678');
});

test('a write-query answer is marked by running it, and a different route still passes', async ({
  page,
}) => {
  await openJoinLesson(page);
  await showPane(page, 'Read');

  // Exercise 3 is the join itself. Answered the other way round — employees joined to
  // departments — which is a different query reaching the same pairs. Marking happens by
  // execution and set comparison, so it must pass. AC-MVP-06.
  const exercise = page.locator('section[aria-label="Exercise 3"]');
  await writeExerciseQuery(page, exercise, 
      'select d.name as department, e.name as employee from employees e join departments d on d.id = e.dept_id',
    );
  // The button says "Run it and check" for a write-query, and it means it: the answer is
  // marked by executing it, never by comparing its text.
  await activate(exercise.getByRole('button', { name: 'Run it and check' }), page);
  await expect(exercise.locator('.ex__outcome')).toBeVisible({ timeout: 120_000 });
  await expect(exercise.locator('.ex__outcome')).toHaveAttribute('data-status', 'correct');
});

test('a join that returns nothing says so honestly, and invents no rows', async ({ page }) => {
  await openJoinLesson(page);
  // A valid join whose ON condition can never match. The honest answer is an empty result
  // with a next action, not a blank panel and not a fabricated row.
  await run(page, 'select d.name from departments d join employees e on e.dept_id = d.id * -1');
  await expect(page.locator('.results__count')).toContainText('0');
  await expect(page.locator('.results__count')).not.toContainText('22,578');
});

test('an invalid join is reported as a fault, with the engine’s own message kept', async ({
  page,
}) => {
  await openJoinLesson(page);
  await showPane(page, 'Write');
  // `nope` is not a table. The learner must see what PostgreSQL said, not a paraphrase of it.
  await setEditor(page, 'select d.name from departments d join nope n on n.id = d.id');
  await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
  await showPane(page, 'Result');
  // Polled, not asserted once: on a cold visit `.smsg` first holds the engine-download
  // notice, and the fault text only replaces it after the engine is up. Asserting
  // immediately would be a test that only passes on a warm machine.
  await expect(page.locator('.smsg')).toContainText(/does not exist/i, { timeout: 120_000 });
});
