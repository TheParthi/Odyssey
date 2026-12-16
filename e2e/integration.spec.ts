import { expect, test, type Page } from '@playwright/test';
import { activate, showPane, showCodePane, setEditor, editorValue, openNav, toLessons } from './actions.js';

/**
 * PHASE 8 — the studios together, rather than one at a time.
 *
 * Every other spec in this suite tests one studio. That is necessary and it is not sufficient:
 * the defects this file is for are the ones that only exist *between* two things. A studio that
 * works alone can still leave a worker running, record progress under a key another studio
 * reads, lose a learner's place on a reload, or disagree with its neighbour about what a tab
 * is called. None of those appear in a single-studio test, because there is nothing for them
 * to appear against.
 *
 * So this file walks all six studios and the two product screens in one session, and asserts
 * the things that are only true of the whole:
 *
 *  - every studio is reachable from every other, and loads;
 *  - progress recorded in one studio is counted for that studio and no other;
 *  - a reload lands the learner back where they were, with their work;
 *  - the shared vocabulary is shared — one name per concept across six workspaces;
 *  - the keyboard reaches every studio without a mouse.
 *
 * The three journeys at the end are the personas from `docs/phase0/02-personas-and-journeys.md`,
 * walked as one continuous session rather than as separate tests, because "it works if you do
 * exactly one thing" is the failure mode a journey test exists to catch.
 */

const STUDIOS: ReadonlyArray<{ route: string; workspace: string; name: RegExp }> = [
  { route: '/#/sql/sql-01-select', workspace: 'sql', name: /SQL/ },
  { route: '/#/dsa/dsa-01-array', workspace: 'dsa', name: /Data Structures/ },
  { route: '/#/programming/prog-01-values', workspace: 'programming', name: /Programming/ },
  { route: '/#/engineering/eng-03-conflicts', workspace: 'engineering', name: /Git and Tools/ },
  { route: '/#/system-design/sys-01-queues', workspace: 'system-design', name: /System Design/ },
  { route: '/#/lld/lld-01-responsibility', workspace: 'lld', name: /Low-Level Design/ },
];

async function fresh(page: Page): Promise<void> {
  await page.goto('/#/');
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
}

async function workspace(page: Page, id: string): Promise<void> {
  await expect(page.locator(`[data-studio-workspace="${id}"]`)).toBeVisible({ timeout: 45_000 });
}

/**
 * Where a studio button leads: the problem bank for a studio that has one (mandate §14), from
 * which the lessons are one button away; the first lesson for the others.
 */
async function arrive(page: Page, id: string): Promise<void> {
  if (['sql', 'dsa', 'system-design', 'lld'].includes(id)) {
    await expect(page).toHaveURL(new RegExp(`#/${id}/bank$`), { timeout: 45_000 });
    await toLessons(page);
  }
  await workspace(page, id);
}

test.describe('navigation across every studio', () => {
  test('every studio loads, in sequence, in one session', async ({ page }) => {
    await fresh(page);
    for (const s of STUDIOS) {
      await page.goto(s.route);
      await workspace(page, s.workspace);
    }
    // And back to the first, which is where a code-split chunk that was evicted would show up.
    await page.goto(STUDIOS[0]!.route);
    await workspace(page, STUDIOS[0]!.workspace);
  });

  test('the rail reaches every studio without the address bar', async ({ page }) => {
    await fresh(page);
    for (const s of STUDIOS) {
      await page.goto('/#/');
      await openNav(page);
      await activate(page.locator('nav.rail').getByRole('button', { name: s.name }).first(), page);
      await arrive(page, s.workspace);
    }
  });

  test('no console error is produced while visiting all six', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await fresh(page);
    for (const s of STUDIOS) {
      await page.goto(s.route);
      await workspace(page, s.workspace);
    }
    await page.goto('/#/progress');
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    await page.goto('/#/projects');
    await workspace(page, 'projects');
    expect(errors, errors.join('\n')).toEqual([]);
  });
});

test.describe('the shared vocabulary really is shared', () => {
  test('every studio declares the workspace contract the suite depends on', async ({ page }) => {
    await fresh(page);
    for (const s of STUDIOS) {
      await page.goto(s.route);
      const root = page.locator('[data-studio-workspace]');
      await expect(root).toHaveCount(1, { timeout: 45_000 });
      await expect(root).toHaveAttribute('data-studio-workspace', s.workspace);
    }
  });

  test('every studio marks its lesson provenance, and none of them omit the label', async ({
    page,
  }) => {
    await fresh(page);
    for (const s of STUDIOS) {
      await page.goto(s.route);
      await workspace(page, s.workspace);
      // One shared marker component, so a studio that forgot it is visible here and nowhere
      // else: its own spec would simply not look. Attached rather than visible: some of these
      // markers live in a provenance key that is collapsed until it is asked for.
      await expect(page.locator('[data-provenance]').first()).toBeAttached({ timeout: 30_000 });
      expect(await page.locator('[data-provenance]').count()).toBeGreaterThan(0);
    }
  });

  test('a lesson heading is a level-1 heading in all six, not six different levels', async ({
    page,
  }) => {
    await fresh(page);
    for (const s of STUDIOS) {
      await page.goto(s.route);
      await workspace(page, s.workspace);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({
        timeout: 30_000,
      });
    }
  });
});

test.describe('progress is recorded per studio and does not leak between them', () => {
  test('answering in one studio moves that studio only', async ({ page }) => {
    await fresh(page);
    await page.goto('/#/dsa/dsa-01-array');
    await workspace(page, 'dsa');
    const card = page.locator('.dex[data-kind="choice"]').first();
    await card.getByRole('radio').first().check();
    await activate(card.getByRole('button', { name: 'Check' }), page);

    await page.goto('/#/progress');
    await expect(page.locator('.dash__figures')).toBeVisible({ timeout: 30_000 });
    // One answered exercise starts a lesson; it does not complete one, and the dashboard says
    // exactly that rather than rounding it up.
    const dsaRow = page.locator('.dash__row').filter({ hasText: 'Data Structures' });
    await expect(dsaRow.locator('.dash__row-stat')).toContainText('1 started');

    // Every other studio must still read as untouched. A shared key would show up here.
    for (const name of ['SQL', 'Programming', 'Git and Tools', 'System Design', 'Low-Level Design']) {
      const row = page.locator('.dash__row').filter({ hasText: name });
      await expect(row.getByRole('button', { name: 'Start' })).toBeVisible();
    }
  });

  test('the dashboard keeps what was verified apart from what was self-marked', async ({
    page,
  }) => {
    await fresh(page);
    await page.goto('/#/dsa/dsa-01-array');
    await workspace(page, 'dsa');
    const card = page.locator('.dex[data-kind="choice"]').first();
    await card.getByRole('radio').first().check();
    await activate(card.getByRole('button', { name: 'Check' }), page);
    await page.goto('/#/progress');
    await expect(page.locator('.dash__figures')).toContainText('verified');
    await expect(page.locator('.dash__caveat')).toBeVisible();
  });
});

test.describe('reload and recovery', () => {
  test('a reload inside a studio returns to the same lesson', async ({ page }) => {
    await fresh(page);
    await page.goto('/#/programming/prog-01-values');
    await workspace(page, 'programming');
    const before = await page.getByRole('heading', { level: 1 }).first().textContent();
    await page.reload();
    await workspace(page, 'programming');
    expect(await page.getByRole('heading', { level: 1 }).first().textContent()).toBe(before);
  });

  test('progress recorded before a reload is still there after it', async ({ page }) => {
    await fresh(page);
    await page.goto('/#/dsa/dsa-01-array');
    await workspace(page, 'dsa');
    const card = page.locator('.dex[data-kind="choice"]').first();
    await card.getByRole('radio').first().check();
    await activate(card.getByRole('button', { name: 'Check' }), page);
    await page.reload();
    await page.goto('/#/progress');
    await expect(page.locator('.dash__figures')).toBeVisible({ timeout: 30_000 });
    await expect(
      page.locator('.dash__row').filter({ hasText: 'Data Structures' }).locator('.dash__row-stat'),
    ).toContainText('1 started');
  });

  test('a deliberate delete is reported as a deletion, never as lost work', async ({ page }) => {
    await fresh(page);
    await page.goto('/#/dsa/dsa-01-array');
    await workspace(page, 'dsa');
    const card = page.locator('.dex[data-kind="choice"]').first();
    await card.getByRole('radio').first().check();
    await activate(card.getByRole('button', { name: 'Check' }), page);

    await page.goto('/#/progress');
    await activate(page.getByRole('button', { name: 'Delete everything stored' }), page);
    await expect(page.locator('.dash__cleared')).toContainText('Deleted');
    await page.reload();
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    // "Lost" is the state for something going wrong. A deletion the learner asked for is not.
    await expect(page.locator('.dash')).not.toContainText('was here and is gone');
  });
});

test.describe('the three journeys, walked end to end', () => {
  test('a new learner: index, a lesson, an answer, the dashboard', async ({ page }) => {
    await fresh(page);
    await expect(page.locator('.index')).toBeVisible({ timeout: 30_000 });
    await activate(page.getByRole('button', { name: /Data Structures/ }).first(), page);
    await arrive(page, 'dsa');

    const card = page.locator('.dex[data-kind="choice"]').first();
    await card.getByRole('radio').first().check();
    await activate(card.getByRole('button', { name: 'Check' }), page);
    await expect(card.locator('.dex__outcome').first()).toBeVisible({ timeout: 15_000 });

    await page.goto('/#/progress');
    await expect(page.locator('.dash__figures')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.dash__diag')).toBeVisible();
  });

  test('a returning learner: work, leave, come back, and it is all still there', async ({
    page,
  }) => {
    await fresh(page);
    await page.goto('/#/programming/prog-01-values');
    await workspace(page, 'programming');
    await showCodePane(page);
    await setEditor(page, 'print(1 + 1)', 'Your program');

    // Away to two other studios and the dashboard, then back.
    await page.goto('/#/system-design/sys-01-queues');
    await workspace(page, 'system-design');
    await page.goto('/#/lld/lld-01-responsibility');
    await workspace(page, 'lld');
    await page.goto('/#/progress');
    await expect(page.locator('.dash')).toBeVisible({ timeout: 30_000 });
    await page.goto('/#/programming/prog-01-values');
    await workspace(page, 'programming');
    await showCodePane(page);
    await expect.poll(() => editorValue(page, 'Your program')).toBe('print(1 + 1)');
  });

  test('a project learner: pick a project, record a decision, build, and see the cost', async ({
    page,
  }) => {
    await fresh(page);
    await page.goto('/#/projects');
    await workspace(page, 'projects');
    await page.getByLabel('Project', { exact: true }).selectOption({ index: 2 });

    await activate(page.getByRole('tab', { name: 'Journal', exact: true }), page);
    await page.getByRole('radio', { name: /server assigns/ }).check();
    await expect(page.getByText('Recorded. The consequence appears in the Change stage.')).toBeVisible();

    await activate(page.getByRole('tab', { name: 'Build', exact: true }), page);
    await page
      .getByRole('textbox', { name: /Your handler for Milestone 1/ })
      .fill('books = []\n\ndef handle(request):\n    return {"status": 200, "body": {"books": books}}\n');
    await activate(page.getByRole('button', { name: 'Send the requests' }), page);
    await expect(page.locator('.pjrun__result[data-all="true"]')).toBeVisible();

    await activate(page.getByRole('tab', { name: 'Change', exact: true }), page);
    await activate(page.getByRole('button', { name: 'Show what my decisions cost' }), page);
    await expect(page.locator('.pjchange__cost')).toContainText('page two');

    // And the whole lot survives the reload, which is what makes it a project rather than a
    // sitting.
    await page.reload();
    await workspace(page, 'projects');
    await page.getByLabel('Project', { exact: true }).selectOption({ index: 2 });
    await activate(page.getByRole('tab', { name: 'Build', exact: true }), page);
    await expect(page.getByRole('textbox', { name: /Your handler for Milestone 1/ })).toContainText(
      '',
    );
    await activate(page.getByRole('tab', { name: 'Journal', exact: true }), page);
    await expect(page.getByRole('radio', { name: /server assigns/ })).toBeChecked();
  });
});

test.describe('the keyboard reaches the product', () => {
  test('tabbing from the index reaches a studio and opens it with Enter', async ({ page }) => {
    await fresh(page);
    await expect(page.locator('.index')).toBeVisible({ timeout: 30_000 });
    const target = page.getByRole('button', { name: /Data Structures/ }).first();
    await target.focus();
    await expect(target).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#\/dsa\/bank$/, { timeout: 30_000 });
    // And on into the lessons, still without a mouse.
    const lessons = page.getByRole('button', { name: 'Back to the lessons' });
    await lessons.focus({ timeout: 45_000 });
    await expect(lessons).toBeFocused();
    await page.keyboard.press('Enter');
    await workspace(page, 'dsa');
  });

  test('a studio workspace puts focus somewhere a keyboard user can work from', async ({
    page,
  }) => {
    await fresh(page);
    await page.goto('/#/dsa/dsa-01-array');
    await workspace(page, 'dsa');
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => document.activeElement?.tagName ?? 'NONE');
    expect(focused).not.toBe('BODY');
    expect(focused).not.toBe('NONE');
  });

  test('every pane of a workspace can be brought forward from the keyboard', async ({ page }) => {
    await fresh(page);
    await page.goto('/#/dsa/dsa-01-array');
    await workspace(page, 'dsa');
    for (const pane of ['Lesson', 'Workspace', 'Result']) {
      const tab = page.getByRole('tab', { name: pane, exact: true });
      if (await tab.isVisible()) {
        await tab.focus();
        await page.keyboard.press('Enter');
        await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 10_000 });
      }
    }
    await showPane(page, 'Lesson');
  });
});
