import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Activate a control, and if the click cannot be delivered, do it from the keyboard.
 *
 * `locator.click()` waits for the element to be *visible, enabled and stable* — stable meaning
 * the same bounding box across two consecutive animation frames. Two things in this suite can
 * make that wait outlive the whole test, and neither reports a bounded error of its own:
 *
 * 1. **A pane that is not in the layout.** Below 768 px `SqlStudio.css` sets
 *    `.studio [data-pane] { display: none }` and shows only the active pane, so every control
 *    inside the results panel resolves in the DOM while having no bounding box at all. The wait
 *    for *visible* then cannot finish, and nothing times out before the test does.
 * 2. **A renderer that is not producing frames**, which stalls the wait for *stable*.
 *
 * Both were seen on `mobile-375` and nowhere else. On 2026-12-05 `execution.spec.ts:247` and
 * then `:161` each sat inside `locator.click` for the full 150 s there — the element resolved,
 * the log stopped at *visible, enabled and stable*, and the same test passed in 10.3 s in the
 * next full run. In the run where `:161` failed, **every other `mobile-375` test finished inside
 * its normal 9–18 s band**, so generalised worker starvation does not explain that failure;
 * oversubscription is real but second-order (identical tests take 9–11 s inside the full suite
 * against 7–8 s with two specs).
 *
 * So: bound the click, then fall back to focus + Enter. That is deliberately **not**
 * `dispatchEvent` or `force: true`, both of which skip actionability altogether and would hide a
 * control that is genuinely covered, disabled or absent. Focus and Enter is a path a real
 * keyboard user takes, it still requires the element to be attached, visible and enabled, and
 * `focus()` does not depend on frame production.
 *
 * Callers assert the resulting state change, so a swallowed activation fails at the control
 * rather than surfacing as an unrelated timeout three assertions later.
 */
export async function activate(locator: Locator, page: Page): Promise<void> {
  try {
    await locator.click({ timeout: 15_000 });
    return;
  } catch {
    // Fall through to the keyboard path.
  }
  try {
    // Bounded, because an unbounded fallback is the same defect one level down: on 2026-12-06
    // a click timed out at 15s and `focus()` then waited out the remaining 135s of the test
    // budget, so the report blamed `focus` and said nothing about why the control was
    // unreachable.
    await locator.focus({ timeout: 10_000 });
    await page.keyboard.press('Enter');
  } catch {
    throw new Error(
      `activate: ${await describe(locator)} could not be clicked within 15s or focused within ` +
        `10s. It is attached, or the locator would have failed differently — so it is almost ` +
        `certainly inside a pane that \`display: none\` has removed from the layout.`,
    );
  }
}

async function describe(locator: Locator): Promise<string> {
  try {
    const text = (await locator.textContent({ timeout: 1_000 })) ?? '';
    return text.trim().length > 0 ? `the control "${text.trim().slice(0, 40)}"` : 'the control';
  } catch {
    return 'the control';
  }
}

/**
 * Bring a workspace pane into view at whichever of the three layouts is current.
 *
 * `name` is a plain string rather than a union of SQL Studio's pane names: two studios now use
 * this helper and their pane sets are deliberately different (`ADR-0006`), so a union here
 * would have to list one studio's vocabulary in a file shared by both.
 */
export async function showPane(page: Page, name: string): Promise<void> {
  /*
   * Wait for a workspace to exist before deciding whether this layout has pane tabs.
   *
   * Studios are code-split (one chunk each, `App.tsx`), so after a navigation the shell paints
   * first and the workspace arrives a moment later. Asking `isVisible()` in that gap finds no
   * tab, returns false, and this function silently does nothing — which is harmless above
   * 768px, where every pane is laid out at once, and fatal below it, where the caller is then
   * left interacting with a pane that `display: none` has removed from the layout and waits out
   * the whole test budget. 46 mobile-375 tests failed exactly that way on 2026-12-06, the first
   * full run after the studios were split.
   *
   * `[data-studio-workspace]` is a contract every studio root declares, not a list of class
   * names kept in step by hand — the first version listed `.studio, .dstudio` and silently
   * stopped working the moment a third studio arrived.
   */
  await page
    .locator('[data-studio-workspace]')
    .first()
    .waitFor({ state: 'attached', timeout: 30_000 });
  // SQL Studio is on the shared problem layout (art direction Part 3): the lesson is the left
  // half (Problem), the editor and results are the right half (Code), and the schema is a
  // drawer over the right half. Below 768 one half shows at a time behind a Problem | Code
  // switch. The old pane names map onto that.
  if (await page.locator('[data-studio-workspace="sql"]').count()) {
    const half = name === 'Read' ? 'Problem' : 'Code';
    const sw = page.getByRole('tab', { name: half, exact: true });
    if (await sw.isVisible()) {
      await activate(sw, page);
      await expect(sw).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
    }
    if (name === 'Schema') {
      const drawer = page.getByRole('button', { name: /^Schema: / });
      if (await drawer.isVisible()) await activate(drawer, page);
    }
    return;
  }
  // The shared lesson page (DSA, System Design, LLD, Engineering): the reading is the Lesson tab
  // of the left half; the instrument is the right half, with its views as tabs of the results panel.
  if (await page.locator('.lsn').count()) {
    const reading = name === 'Lesson' || name === 'Task';
    // Phones only: the switch's two buttons (the right one is named for the studio's instrument).
    const half = page.locator('.plyt__switch-btn').nth(reading ? 0 : 1);
    if (await half.isVisible()) await activate(half, page);
    const inEditor = ['Operations', 'Console', 'Design', 'Model'].includes(name);
    if (inEditor) return;
    const view = page.getByRole('tab', { name: name === 'Code' ? 'Generated code' : name, exact: true });
    if (!reading) {
      const toggle = page.locator('.ptest__toggle');
      if ((await toggle.getAttribute('aria-expanded')) === 'false') await activate(toggle, page);
    }
    await activate(view, page);
    await expect(view).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
    return;
  }
  const tab = page.getByRole('tab', { name, exact: true });
  if (await tab.isVisible()) {
    await activate(tab, page);
    await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
    return;
  }
  if (name === 'Schema') {
    const drawer = page.getByRole('button', { name: /^Schema: / });
    if (await drawer.isVisible()) await activate(drawer, page);
  }
}

/**
 * The SQL editor's document, read from the editor the learner sees (found by its accessible
 * name). The editor is CodeMirror, a contenteditable box rather than a <textarea>, so it has no
 * `value`; its lines are its text. The grey placeholder shown in an empty editor is not text.
 */
export async function editorValue(page: Page, name = 'Your SQL query'): Promise<string> {
  return page.getByRole('textbox', { name }).evaluate((el) =>
    [...el.querySelectorAll('.cm-line')]
      .map((line) => {
        const copy = line.cloneNode(true) as HTMLElement;
        copy.querySelectorAll('.cm-placeholder').forEach((p) => p.remove());
        return copy.textContent ?? '';
      })
      .join(String.fromCharCode(10)),
  );
}

/**
 * Open one of the results panel's own tabs (Results / Expected / Plan / Console).
 *
 * Every one of them lives inside the `result` workspace pane, which below 768 px is
 * `display: none` unless it is the active pane. Clicking such a tab directly is what produced
 * the only two 150 s hangs this suite has had, so this helper **makes the precondition true**
 * rather than hoping it is: it brings the result pane forward, asserts that it really is the
 * pane in the layout, and bounds every wait so a genuine failure names its own cause within
 * seconds instead of consuming the test's whole budget.
 */
export async function openResultsTab(page: Page, name: string | RegExp): Promise<void> {
  await showPane(page, 'Result');
  const tab = page.getByRole('tab', { name });
  await expect(tab).toBeVisible({ timeout: 15_000 });
  await activate(tab, page);
  await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
}

/**
 * Move a step slider to its last step.
 *
 * `fill()` on an `input[type=range]` hung indefinitely against the Programming Studio's
 * debugger on 2026-12-06 — the element was visible and the slider stayed at 0 — so this uses
 * the keyboard instead. `End` is what a real learner pressing their way to the end of a
 * timeline does, it exercises the keyboard path `AC-MVP-22` cares about, and it cannot be
 * affected by whatever `fill` was waiting for.
 */
export async function toLastStep(page: Page, selector: string): Promise<void> {
  const range = page.locator(selector);
  await expect(range).toBeVisible({ timeout: 15_000 });
  await range.focus();
  await page.keyboard.press('End');
}

/**
 * Make the sidebar reachable at the current width.
 *
 * Below 768 px the sidebar is a drawer behind the "Open the menu" button (art direction §1.8),
 * so a test that means "use the sidebar" opens it first, exactly as a learner on a phone would.
 * At 768 and above the sidebar is always on screen and this does nothing.
 */
export async function openNav(page: Page): Promise<void> {
  const menu = page.getByRole('button', { name: 'Open the menu' });
  if (await menu.isVisible()) {
    if ((await menu.getAttribute('aria-expanded')) !== 'true') await activate(menu, page);
    await expect(page.locator('nav.rail')).toBeVisible({ timeout: 10_000 });
  }
}

/** The theme control in the sidebar's foot, with the sidebar made reachable first. */
export async function themeSelect(page: Page): Promise<Locator> {
  await openNav(page);
  return page.locator('.rail__foot select');
}

/**
 * Open every group of a categorised list. Below 768 px the toolbar's own button moves into the
 * More menu (art direction §1.8), so this takes whichever path the current width offers.
 */
export async function expandAll(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Expand all', exact: true });
  if (await button.isVisible()) {
    await activate(button, page);
    return;
  }
  await activate(page.getByRole('button', { name: 'More actions' }), page);
  await activate(page.getByRole('menuitem', { name: 'Expand all' }), page);
}

/** Below 768 a problem page shows one half at a time; this brings its right half (Code) forward. */
export async function showCodePane(page: Page): Promise<void> {
  // The System Design prompts call it Build.
  const code = page.getByRole('tab', { name: /^(Code|Build)$/ });
  if (await code.isVisible()) await activate(code, page);
}

/**
 * Every distinct level-3 heading across a problem page's left tabs. The page files its sections
 * under step tabs and mounts only the open one, so a count of the whole page walks the tabs.
 */
export async function headingsAcrossTabs(page: Page, tabs: ReadonlyArray<string>): Promise<string[]> {
  const seen: string[] = [];
  for (const t of tabs) {
    await openLeftTab(page, t);
    for (const h of await page.locator('.plyt__left h3').allTextContents()) if (!seen.includes(h)) seen.push(h);
  }
  return seen;
}

/** Open a problem page's left tab; at 768 the later tabs are folded under "More". */
export async function openLeftTab(page: Page, name: string): Promise<void> {
  const tab = page.getByRole('tab', { name, exact: true });
  if (!(await tab.isVisible())) {
    await activate(page.locator('.ptabs__more > button'), page);
    await activate(page.getByRole('menuitem', { name, exact: true }), page);
  } else await activate(tab, page);
  await expect(page.getByRole('tab', { name, exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
}

/**
 * Replace the SQL editor's text the way a person does: focus it, select everything, type.
 *
 * `locator.fill()` on CodeMirror's contenteditable leaves an extra empty line behind (the DOM
 * mutation it makes is read back as a trailing newline), so the document would not be exactly
 * what the test typed. `insertText` is real keyboard input and gives the exact text.
 */
export async function setEditor(page: Page, text: string, name = 'Your SQL query'): Promise<void> {
  const box = page.getByRole('textbox', { name });
  await box.focus({ timeout: 15_000 });
  await page.keyboard.press('ControlOrMeta+A');
  // Delete first: inserting straight over a multi-line selection left the last line break behind.
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(text);
}

/**
 * A code exercise is written in the page's one editor; its card has no box of its own. This
 * opens the exercise in the editor and types the answer, leaving the card back in view.
 */
export async function writeInEditor(page: Page, exercise: Locator, text: string, editor: string): Promise<void> {
  const half = async (name: 'Problem' | 'Code') => {
    const sw = page.getByRole('tab', { name, exact: true });
    if (await sw.isVisible()) await activate(sw, page);
  };
  await half('Problem');
  await expect(exercise.getByRole('button', { name: /^(Write it in the editor|Run it and check|Run and check|Run and compare)$/ })).toBeVisible({ timeout: 30_000 });
  const open = exercise.getByRole('button', { name: 'Write it in the editor' });
  if (await open.isVisible()) await activate(open, page);
  await half('Code');
  await setEditor(page, text, editor);
  await half('Problem');
}

export const writeExerciseQuery = (page: Page, exercise: Locator, sql: string): Promise<void> =>
  writeInEditor(page, exercise, sql, 'Your SQL query');

/**
 * From a bank to the studio's lessons, the way a learner goes: a studio opens at its problem
 * bank (mandate §14) and the lessons are one button away on it. A first-time learner gets the
 * studio's first lesson.
 */
export async function toLessons(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Back to the lessons' });
  await expect(button).toBeVisible({ timeout: 45_000 });
  await activate(button, page);
  await expect(page.locator('[data-studio-workspace]')).toBeAttached({ timeout: 45_000 });
}

/** The studio index's SQL button, then the bank's way to the lessons. */
export async function openSqlLesson(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Open the SQL studio/ }).click();
  await expect(page).toHaveURL(/#\/sql\/bank$/, { timeout: 30_000 });
  await toLessons(page);
}
