import { expect, test, type Page } from '@playwright/test';
import { editorValue, openSqlLesson, showPane, writeExerciseQuery } from './actions.js';

/**
 * The learning workflow, driven the way a learner drives it. These assert FUNCTION, not
 * appearance: that a wrong answer is explained, that a hint can be asked for, that progress
 * is recorded and survives a reload, and that Odyssey refuses to mark what it cannot check.
 */
async function openStudio(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await openSqlLesson(page);
  await showPane(page, 'Read');
}

const ex = (page: Page, n: number) => page.locator(`section[aria-label="Exercise ${String(n)}"]`);

/**
 * The lesson's own count of settled exercises. The bar above the task that used to show it was
 * removed (mandate §14); the curriculum outline shows it beside the lesson.
 */
async function expectLessonCount(page: Page, count: string) {
  await page.getByRole('button', { name: 'Curriculum' }).click();
  await expect(page.locator('.outline__item[aria-current="true"] .outline__count')).toHaveText(count);
  await page.keyboard.press('Escape');
  await expect(page.locator('.outline__item').first()).toBeHidden();
}

test('a wrong answer is explained specifically, not just rejected', async ({ page }) => {
  await openStudio(page);
  await ex(page, 1).locator('input[value="a"]').check();
  await ex(page, 1).getByRole('button', { name: 'Check my answer' }).click();

  await expect(ex(page, 1).getByText('Not quite.')).toBeVisible();
  await expect(ex(page, 1).getByText(/Without a WHERE clause nothing is excluded/)).toBeVisible();
  await expect(ex(page, 1)).toContainText('1 attempt');
});

test('hints are revealed one at a time, only when asked for', async ({ page }) => {
  await openStudio(page);
  await expect(ex(page, 2).locator('.ex__hint')).toHaveCount(0);
  await ex(page, 2).getByRole('button', { name: 'Give me a hint' }).click();
  await expect(ex(page, 2).locator('.ex__hint')).toHaveCount(1);
  await ex(page, 2).getByRole('button', { name: 'Another hint' }).click();
  await expect(ex(page, 2).locator('.ex__hint')).toHaveCount(2);
  // Two hints is all this exercise has, so the control goes away rather than lying.
  await expect(ex(page, 2).getByRole('button', { name: /hint/ })).toHaveCount(0);
});

test('a right answer settles the exercise and advances the lesson progress', async ({ page }) => {
  await openStudio(page);
  await expectLessonCount(page, '0/2');

  await ex(page, 1).locator('input[value="b"]').check();
  await ex(page, 1).getByRole('button', { name: 'Check my answer' }).click();
  await expect(ex(page, 1).getByText('That is right.')).toBeVisible();
  await expect(ex(page, 1).getByText(/SELECT chooses columns/)).toBeVisible();
  await expect(ex(page, 1)).toContainText('Done');
  await expectLessonCount(page, '1/2');
});

test('a prediction is checked against evidence, and the evidence is named', async ({ page }) => {
  await openStudio(page);
  await ex(page, 2).locator('input[type="number"]').fill('22685');
  await ex(page, 2).getByRole('button', { name: 'Lock my prediction' }).click();
  await ex(page, 2).getByRole('button', { name: 'Check my answer' }).click();
  await expect(ex(page, 2).getByText(/staffing-v2 manifest/)).toBeVisible();
  await expect(ex(page, 2)).toContainText('Done');
});

test('a wrong prediction is explained, and cannot be quietly replaced with the right one', async ({ page }) => {
  await openStudio(page);
  await ex(page, 2).locator('input[type="number"]').fill('500');
  await ex(page, 2).getByRole('button', { name: 'Lock my prediction' }).click();
  await ex(page, 2).getByRole('button', { name: 'Check my answer' }).click();
  await expect(ex(page, 2).getByText(/your estimate is low/)).toBeVisible();

  // Q-G3: there is no second guess. The locked number is the learner's answer, and the
  // input that produced it is gone — not disabled, gone.
  await expect(ex(page, 2).locator('input[type="number"]')).toHaveCount(0);
  await expect(ex(page, 2).getByText('500 rows')).toBeVisible();
});

test('the open lesson is in the URL, so a reload keeps the learner in place', async ({ page }) => {
  await openStudio(page);
  // The problem bar's "next lesson" (the Task tab also ends with the same button).
  await page.getByRole('button', { name: /Next: Filtering rows/ }).first().click();
  expect(page.url()).toContain('#/sql/sql-02-where');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Filtering rows' })).toBeVisible();
});

test('progress survives a reload', async ({ page }) => {
  await openStudio(page);
  await ex(page, 1).locator('input[value="b"]').check();
  await ex(page, 1).getByRole('button', { name: 'Check my answer' }).click();
  await expectLessonCount(page, '1/2');

  await page.reload();
  await showPane(page, 'Read');
  await expectLessonCount(page, '1/2');
  await expect(ex(page, 1)).toContainText('Done');
});

test('a written query is marked by running it, not by matching text', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Curriculum' }).click();
  await page.locator('.outline__item', { hasText: 'Filtering rows' }).click();

  await writeExerciseQuery(page, ex(page, 2), 'select name, salary from employees where salary > 90000');
  await ex(page, 2).getByRole('button', { name: 'Run it and check' }).click();

  // It is verified against a real execution, and says so in those terms.
  await expect(ex(page, 2).getByText(/Verified/)).toBeVisible({ timeout: 90_000 });
  await expect(ex(page, 2).getByText('10,562 rows')).toBeVisible();
  await expect(ex(page, 2)).toContainText('Done');
});

test('a written query that does not run is a fault, not a wrong answer', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Curriculum' }).click();
  await page.locator('.outline__item', { hasText: 'Filtering rows' }).click();

  await writeExerciseQuery(page, ex(page, 2), 'select nope from employees');
  await ex(page, 2).getByRole('button', { name: 'Run it and check' }).click();

  await expect(ex(page, 2).getByText('That query did not run.')).toBeVisible({ timeout: 90_000 });
  await expect(ex(page, 2).getByText(/column "nope" does not exist/)).toBeVisible();
  // The negative pair: a fault must NOT count as settled.
  await expect(ex(page, 2)).not.toContainText('Done');
});

test('free text is not graded; the learner marks their own against a model answer', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Curriculum' }).click();
  await page.locator('.outline__item', { hasText: 'Grouping rows' }).click();

  await ex(page, 2).locator('textarea').fill('there are no employee rows to group');
  await ex(page, 2).getByRole('button', { name: 'Compare with the model answer' }).click();
  await expect(ex(page, 2).getByText(/does not grade writing/)).toBeVisible();
  await expect(ex(page, 2).getByText(/What a good answer covers/)).toBeVisible();

  await expect(ex(page, 2)).not.toContainText('Done');
  await ex(page, 2).getByRole('button', { name: /mark it done/ }).click();
  await expect(ex(page, 2)).toContainText('Done');
});

test('the curriculum outline shows real position and completion', async ({ page }) => {
  await openStudio(page);
  await ex(page, 1).locator('input[value="b"]').check();
  await ex(page, 1).getByRole('button', { name: 'Check my answer' }).click();

  await page.getByRole('button', { name: 'Curriculum' }).click();
  const outline = page.locator('dialog.dialog');
  // Twelve: the five v0.1 lessons, sql-06-join (Q-G1 option A), sql-07-join-fix, the two
  // "Changing data" lessons added 2026-12-06 (see validation record 25), and the three
  // "Foundations" lessons added 2026-12-07 (validation record 28). This number is deliberately
  // literal rather than derived from the curriculum - if someone adds a lesson, this test should
  // make them look at the outline and confirm it still reads well. Looked at, at 1280 and 375,
  // when it went from 9 to 12: no horizontal overflow, every item 44 px or taller.
  // Foundations now comes first in the outline, but the studio still opens on Choosing columns,
  // so the lesson in progress is the current one rather than the first in the list.
  await expect(outline.locator('.outline__item')).toHaveCount(12);
  const current = outline.locator('.outline__item[aria-current="true"]');
  await expect(current).toContainText('Choosing columns');
  await expect(current).toContainText('1/2');
  await expect(current).toHaveAttribute('data-status', 'in-progress');
});

test('moving to the next lesson swaps the content and the starter query', async ({ page }) => {
  await openStudio(page);
  await expect(page.getByRole('heading', { name: 'Choosing columns' })).toBeVisible();

  // The problem bar's "next lesson" (the Task tab also ends with the same button).
  await page.getByRole('button', { name: /Next: Filtering rows/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Filtering rows' })).toBeVisible();

  await showPane(page, 'Write');
  await expect.poll(() => editorValue(page)).toMatch(/where salary > 50000/);
});

test('every lesson in the curriculum renders with its exercises', async ({ page }) => {
  await openStudio(page);
  const titles = [
    'Choosing columns',
    'Filtering rows',
    'Ordering and limiting',
    'Grouping rows',
    'Reading an execution plan',
  ];
  for (const title of titles) {
    await page.getByRole('button', { name: 'Curriculum' }).click();
    await page.locator('.outline__item', { hasText: title }).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    const expected = title === 'Ordering and limiting' || title === 'Grouping rows' ? 3 : 2;
    await expect(page.locator('section[aria-label^="Exercise "]')).toHaveCount(expected);
  }
});

test('an answer option is a 44px target, even though the radio itself is small', async ({ page }) => {
  await openStudio(page);
  // The radio input is a 16px dot by platform default. What the learner taps is the whole
  // label, so that is what has to meet the floor.
  const labels = ex(page, 1).locator('.ex__choice');
  const count = await labels.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const box = await labels.nth(i).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});

test('the whole lesson column scrolls without the page overflowing sideways', async ({ page }) => {
  await openStudio(page);
  await page.evaluate(() => document.querySelector('.lesson__exercises')?.scrollIntoView());
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
