import { expect, test, type Page } from '@playwright/test';
import { activate, openNav, setEditor, showCodePane, toLastStep, writeInEditor } from './actions.js';

/**
 * The Programming Studio, driven end to end against the real Ody interpreter.
 *
 * Nothing is asserted from lesson text. Every result is read back out of the rendered
 * interface after a real execution in a real browser.
 */

const EIGHT = [
  'prog-01-values',
  'prog-02-conditions',
  'prog-03-loops',
  'prog-04-functions',
  'prog-05-collections',
  'prog-06-objects',
  'prog-07-errors',
  'prog-08-testing',
];

async function openLesson(page: Page, id: string) {
  await page.goto(`/#/programming/${id}`);
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await expect(page.locator('.pbar__title')).toBeVisible({ timeout: 30_000 });
}

/**
 * Open one of the bottom panel's views (Output / Input / Debugger / Tests). The panel sits under
 * the editor (the Code half below 768) and stays closed until there is something in it.
 */
async function openPanel(page: Page, name: string) {
  await showCodePane(page);
  const toggle = page.locator('.ptest__toggle');
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await activate(toggle, page);
  await activate(page.getByRole('tablist', { name: 'Test results' }).getByRole('tab', { name, exact: true }), page);
}

async function runProgram(page: Page, source: string, stdin = '') {
  await showCodePane(page);
  await setEditor(page, source, 'Your program');
  if (stdin !== '') {
    // Input is a view of the bottom panel, beside Output.
    await openPanel(page, 'Input');
    await page.getByRole('textbox', { name: /^Input — one line/ }).fill(stdin);
  }
  await activate(page.getByRole('button', { name: 'Run', exact: true }), page);
  await expect(page.locator('.pout')).toBeVisible({ timeout: 60_000 });
}

const lines = (...l: ReadonlyArray<string>) => l.join('\n');

test.describe('the studio exists and is its own thing', () => {
  test('is available in the rail', async ({ page }) => {
    await page.goto('/#/');
    await openNav(page);
    const rail = page.locator('.rail__list');
    await expect(rail.getByRole('button', { name: /Programming/ })).not.toContainText('Soon');
  });

  test('has its own views, not another studio’s, and shows a view only when it has content', async ({ page }) => {
    await openLesson(page, 'prog-01-values');
    // Left: Task, Lesson, Notes. The question is first: step 1, the Task tab, open.
    const left = page.getByRole('tablist', { name: 'Problem sections' });
    for (const name of ['Task', 'Lesson', 'Notes']) await expect(left.getByRole('tab', { name, exact: true })).toHaveCount(1);
    await expect(left.getByRole('tab', { name: 'Task', exact: true })).toHaveAttribute('aria-selected', 'true');
    for (const foreign of ['Schema', 'Structure']) await expect(page.getByRole('tab', { name: foreign })).toHaveCount(0);
    // Bottom panel before anything ran: no Output, no Debugger, no Tests cards.
    await showCodePane(page);
    const panel = page.getByRole('tablist', { name: 'Test results' });
    for (const name of ['Output', 'Debugger', 'Tests']) await expect(panel.getByRole('tab', { name, exact: true })).toHaveCount(0);
    // After a real run: Output and Debugger exist (Tests only after an exercise is checked).
    await runProgram(page, lines('x = 1', 'print(x)'));
    for (const name of ['Output', 'Input', 'Debugger']) await expect(panel.getByRole('tab', { name, exact: true })).toHaveCount(1);
    await expect(panel.getByRole('tab', { name: 'Tests', exact: true })).toHaveCount(0);
  });

  test('carries eight lessons, each saying it has not been reviewed', async ({ page }) => {
    for (const id of EIGHT) {
      await openLesson(page, id);
      await expect(page.locator('.plesson__prov')).toContainText('not reviewed yet');
    }
  });

  test('names the language, and never calls it Python', async ({ page }) => {
    await openLesson(page, 'prog-01-values');
    // Below 768px only the active pane is laid out, so the Code pane has to be brought
    // forward before its title can be seen.
    await showCodePane(page);
    await expect(page.locator('.pcode__lang')).toHaveText('Ody 1 (teaching language)');
    await expect(page.locator('.pstudio')).not.toContainText('Python');
  });
});

test.describe('real execution', () => {
  test('runs the starter and prints what the engine produced', async ({ page }) => {
    await openLesson(page, 'prog-01-values');
    await runProgram(page, 'price = 3\nquantity = 7\nprint(price * quantity)');
    await expect(page.locator('.pout__lines')).toHaveText('21');
    await expect(page.locator('.pout__envelope')).toContainText('Ody 1 executed');
  });

  test('reads input from the box beside the editor', async ({ page }) => {
    await openLesson(page, 'prog-01-values');
    await runProgram(page, 'print("hi " + input())', 'Ada');
    await expect(page.locator('.pout__lines')).toHaveText('hi Ada');
  });

  test('counts the statements it executed, rather than estimating', async ({ page }) => {
    await openLesson(page, 'prog-03-loops');
    await runProgram(page, 'for i in range(10):\n    pass');
    await expect(page.locator('.pout__envelope')).toContainText('21 statement(s)');
  });

  test('stops an endless loop and says so instead of freezing', async ({ page }) => {
    await openLesson(page, 'prog-03-loops');
    await runProgram(page, 'while True:\n    pass');
    await expect(page.getByText(/without finishing/)).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText(/something inside the loop changes/)).toBeVisible();
  });
});

test.describe('errors are the lesson, not a dead end', () => {
  test('reports a syntax fault with a caret, and says nothing ran', async ({ page }) => {
    await openLesson(page, 'prog-07-errors');
    await runProgram(page, 'print("unclosed)');
    await expect(page.getByText(/missing its closing quote/)).toBeVisible();
    await expect(page.locator('.pout__at-line')).toBeVisible();
    await expect(page.getByText(/Nothing ran\./)).toBeVisible();
  });

  test('reports a runtime fault with its line, its stack, and the output before it', async ({
    page,
  }) => {
    await openLesson(page, 'prog-07-errors');
    await runProgram(page, lines('print("before")', 'def f(a):', '    return a / 0', 'f(1)'));
    await expect(page.locator('.pout__lines')).toHaveText('before');
    await expect(page.getByText('Line 3: Division by zero.')).toBeVisible();
    await expect(page.locator('.pout__stack')).toContainText('<program> → f');
  });

  test('every fault names a next action', async ({ page }) => {
    await openLesson(page, 'prog-07-errors');
    await runProgram(page, 'x = [1]\nprint(x[9])');
    const next = page.locator('.smsg__next');
    await expect(next.first()).toBeVisible();
    await expect(next.first()).not.toHaveText('');
  });
});

test.describe('the debugger, which is this studio’s reason to exist', () => {
  test('steps through, showing the current line and the variables', async ({ page }) => {
    await openLesson(page, 'prog-03-loops');
    await runProgram(page, 'total = 0\nfor p in [3, 10]:\n    total = total + p\nprint(total)');
    await openPanel(page, 'Debugger');
    await expect(page.locator('.dbg__count')).toContainText('step 1 /');
    await expect(page.locator('.dbg__code-line[data-current="true"]')).toHaveCount(1);
    await toLastStep(page, '.dbg__range');
    await expect(page.locator('.dbg__vars')).toContainText('total');
  });

  test('REGRESSION: quick Forward clicks advance more than one step', async ({ page }) => {
    await openLesson(page, 'prog-03-loops');
    await runProgram(page, 'a = 1\nb = 2\nc = 3\nd = 4');
    await openPanel(page, 'Debugger');
    const forward = page.getByRole('button', { name: 'Forward' });
    await forward.click();
    await forward.click();
    await forward.click();
    await expect(page.locator('.dbg__count')).toContainText('step 4 /');
  });

  test('shows a recursive function more than once on the stack', async ({ page }) => {
    await openLesson(page, 'prog-04-functions');
    await runProgram(
      page,
      lines('def f(n):', '    if n <= 0:', '        return 0', '    return f(n - 1)', 'f(3)'),
    );
    await openPanel(page, 'Debugger');
    await toLastStep(page, '.dbg__range');
    const frames = page.locator('.dbg__frame');
    expect(await frames.count()).toBeGreaterThan(2);
  });
});

test.describe('exercises are marked by running them', () => {
  test('a correct program passes every case', async ({ page }) => {
    await openLesson(page, 'prog-04-functions');
    const card = page.locator('.pex[data-kind="write-program"]').first();
    await writeInEditor(page, card, 'def double(n):\n    return n * 2', 'Your program');
    await activate(card.getByRole('button', { name: 'Run and check' }), page);
    await expect(card.locator('[data-status="correct"]')).toBeVisible({ timeout: 30_000 });
    await expect(card).toContainText('All 3 cases pass');
  });

  test('a hard-coded answer fails the cases it did not anticipate', async ({ page }) => {
    await openLesson(page, 'prog-04-functions');
    const card = page.locator('.pex[data-kind="write-program"]').first();
    await writeInEditor(page, card, 'def double(n):\n    return 4', 'Your program');
    await activate(card.getByRole('button', { name: 'Run and check' }), page);
    await expect(card.locator('[data-status="incorrect"]')).toBeVisible({ timeout: 30_000 });
    // The breakdown is in the Tests pane, which the learner goes to deliberately.
    await openPanel(page, 'Tests');
    await expect(page.locator('.ptests__case[data-passed="false"]').first()).toBeVisible();
  });

  test('a different correct route also passes', async ({ page }) => {
    await openLesson(page, 'prog-04-functions');
    const card = page.locator('.pex[data-kind="write-program"]').first();
    await writeInEditor(page, card, 'def double(n):\n    return n + n', 'Your program');
    await activate(card.getByRole('button', { name: 'Run and check' }), page);
    await expect(card.locator('[data-status="correct"]')).toBeVisible({ timeout: 30_000 });
  });

  test('a faulting program is reported as a fault, not as a wrong answer', async ({ page }) => {
    await openLesson(page, 'prog-04-functions');
    const card = page.locator('.pex[data-kind="write-program"]').first();
    await writeInEditor(page, card, 'def double(n):\n    return n / 0', 'Your program');
    await activate(card.getByRole('button', { name: 'Run and check' }), page);
    await openPanel(page, 'Tests');
    await expect(page.locator('.ptests__fault').first()).toContainText('Division by zero');
  });
});

test.describe('the narrow layout', () => {
  test('shows one pane at a time and states that it is doing so', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile-375', 'about the narrow layout');
    await openLesson(page, 'prog-01-values');
    await expect(page.locator('.pstudio__narrow-note')).toBeVisible();
    // One half at a time: switching to Code hides the task, and back.
    await expect(page.getByRole('region', { name: 'Problem' })).toBeVisible();
    await activate(page.getByRole('tab', { name: 'Code', exact: true }), page);
    await expect(page.getByRole('region', { name: 'Code' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Problem' })).toBeHidden();
  });

  test('nothing overflows horizontally', async ({ page }) => {
    await openLesson(page, 'prog-03-loops');
    await runProgram(page, 'print("x" * 60)');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
