/**
 * WCAG 2.1 AA — THE AUTOMATED HALF.
 *
 * `AC-MVP-23` asks for "WCAG 2.1 AA on non-visualisation UI, verified by audit", and gate `G-F`
 * was open because no audit existed. This file is that audit: axe-core 4.14.1 driven through
 * @axe-core/playwright 4.14.1, run against the production preview build at the three viewports
 * playwright.config.ts defines (375 / 768 / 1280).
 *
 * WHAT THIS FILE CANNOT DO, stated here so no one reads a green run as more than it is:
 * axe-core detects roughly a third to a half of WCAG issues. It cannot judge whether alternative
 * text is *meaningful*, whether a heading structure matches the document's actual logic, whether
 * a focus order is *sensible* rather than merely present, or whether an error message is
 * *understandable*. Those need a person. `AC-MVP-24` — an accessible equivalent for the
 * visualisation, validated with a screen-reader user or documented as a limitation — is NOT
 * touched by anything here and remains open.
 *
 * Conformance target: wcag2a + wcag2aa + wcag21a + wcag21aa. Nothing is disabled.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { activate, openNav, openResultsTab, showPane, themeSelect, setEditor } from './actions.js';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const LESSONS = [
  'sql-01-select',
  'sql-02-where',
  'sql-03-order-limit',
  'sql-04-group',
  'sql-05-plan',
  'sql-06-join',
  'sql-07-join-fix',
  'sql-08-insert',
  'sql-09-update-delete',
] as const;

/** Make the browser report a fast connection so the engine opt-in does not gate a scan. */
async function fastConnection(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: {
        effectiveType: '4g',
        downlink: 30,
        rtt: 50,
        addEventListener() {},
        removeEventListener() {},
      },
    });
  });
}

/**
 * Scan, and report failures by WCAG criterion and severity rather than as a bare count.
 * A violation message that does not say which criterion broke is a message nobody acts on.
 */
/**
 * Wait for entrance animations to finish before measuring anything.
 *
 * Not a loosening of the audit — a correction of it. The execution spine fades each row in from
 * `opacity: 0` over 320ms with a per-row stagger, so a scan that fires mid-fade measures a blend
 * of the text against the background rather than the colour a reader sees. That produced two
 * contrast "failures" at 4.21:1 and 4.18:1 whose settled values are 5.18:1 and 5.22:1.
 *
 * The transient itself is recorded as a manual consideration in the accessibility evidence; it is
 * not a property of the settled interface, and `prefers-reduced-motion` removes it entirely.
 *
 * Scroll-driven animations (2026-12-14). The front page uncovers its blocks with
 * `animation-timeline: view()`. Such an animation is driven by scroll position, not by the clock:
 * it reports `running` for as long as the page is open and its `finished` promise never settles
 * unless someone scrolls, so waiting on it hung this helper until the 150s test budget ran out,
 * at all three widths, before axe was ever started. The settled state of those blocks is the one a
 * reader has after scrolling them into view — fully uncovered — which is also the element's own
 * style with the animation removed. So those are cancelled, which leaves every block uncovered
 * and in front of axe; nothing is hidden from the scan and no rule is switched off. Animations on
 * the document's clock are still waited for exactly as before.
 */
async function settle(page: Page) {
  await page.evaluate(async () => {
    const running = document.getAnimations().filter((a) => a.playState === 'running');
    const onTheClock = running.filter((a) => a.timeline === null || a.timeline instanceof DocumentTimeline);
    for (const a of running) if (!onTheClock.includes(a)) a.cancel();
    await Promise.all(onTheClock.map((a) => a.finished.catch(() => undefined)));
  });
}

async function scan(page: Page, label: string) {
  await settle(page);
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    criteria: v.tags.filter((t) => t.startsWith('wcag')).join(' '),
    help: v.help,
    nodes: v.nodes.slice(0, 4).map((n) => ({
      target: n.target.join(' '),
      failure: n.failureSummary?.replace(/\s+/g, ' ').slice(0, 300),
    })),
  }));
  expect(report, `axe violations in ${label}`).toEqual([]);
  return results;
}

test.beforeEach(async ({ page }) => {
  await fastConnection(page);
});

test.describe('the application shell and navigation', () => {
  test('the studio index is clean', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Open the SQL studio/ })).toBeVisible();
    await scan(page, 'studio index');
  });

  test('the studio rail, including the disabled planned studios, is clean', async ({ page }) => {
    await page.goto('/#/sql');
    await openNav(page);
    await expect(page.locator('.rail__item').first()).toBeVisible();
    await scan(page, 'studio rail');
  });

  test('the provenance key dialog is clean while open', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /How we know/ }).click();
    await expect(page.locator('dialog.dialog')).toBeVisible();
    await scan(page, 'provenance key dialog');
  });

  test('the dark theme is clean — contrast is theme-dependent', async ({ page }) => {
    await page.goto('/#/sql');
    await (await themeSelect(page)).selectOption('dark');
    expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('dark');
    await scan(page, 'dark theme, sql studio');
  });
});

test.describe('every lesson, in both themes', () => {
  for (const id of LESSONS) {
    test(`${id} is clean`, async ({ page }) => {
      await page.goto(`/#/sql/${id}`);
      await expect(page.locator('.pbar__title')).toBeVisible();
      // The exercise interface and its hints live in the lesson pane.
      await scan(page, `${id} · read`);

      await showPane(page, 'Write');
      await expect(page.getByRole('textbox', { name: 'Your SQL query' })).toBeVisible();
      await scan(page, `${id} · write`);

      await showPane(page, 'Schema');
      await scan(page, `${id} · schema`);
    });
  }
});

test.describe('the Data Structures studio, which has its own workspace', () => {
  const DSA_LESSONS = [
    'dsa-01-array',
    'dsa-02-front-vs-back',
    'dsa-03-list',
    'dsa-04-binary-search',
    'dsa-05-bst',
    'dsa-06-shape',
    'dsa-07-silent-wrong',
  ] as const;

  for (const id of DSA_LESSONS) {
    test(`${id} is clean`, async ({ page }) => {
      await page.goto(`/#/dsa/${id}`);
      await expect(page.locator('.lsn__task')).toBeVisible({ timeout: 30_000 });
      await scan(page, `${id} · lesson`);

      await showPane(page, 'Operations');
      await expect(page.getByRole('textbox', { name: 'Your operations' })).toBeVisible();
      await scan(page, `${id} · operations`);
    });
  }

  /**
   * The states that only exist after an execution, scanned together because they are where this
   * studio's own components live: the step control, the drawn structure, the invariant list and
   * the three-provenance cost panel have no counterpart in SQL Studio and are therefore covered
   * by nothing else in this file.
   */
  test('the executed workspace — structure, scrubber, inspector and cost — is clean', async ({
    page,
  }) => {
    await page.goto('/#/dsa/dsa-07-silent-wrong');
    await expect(page.locator('.lsn__task')).toBeVisible({ timeout: 30_000 });
    await showPane(page, 'Operations');
    await page.getByRole('button', { name: 'Run', exact: true }).click();

    // Below 768px only the active pane is in the layout, so the step control cannot be waited
    // for until the Structure pane is the one on screen.
    await showPane(page, 'Structure');
    await expect(page.locator('.scrub__label')).toBeVisible({ timeout: 60_000 });
    await scan(page, 'dsa · structure and step control');

    // The invariant only breaks at the last step, so the alarm state has to be scrubbed to.
    const range = page.locator('.scrub__range');
    await range.fill((await range.getAttribute('max')) ?? '0');

    await showPane(page, 'Inspector');
    await expect(page.locator('.insp__alarm')).toBeVisible();
    await scan(page, 'dsa · inspector with a broken invariant');

    await showPane(page, 'Cost');
    await scan(page, 'dsa · cost, with real, derived and curated side by side');
  });

  test('an engine fault and its caret are clean', async ({ page }) => {
    await page.goto('/#/dsa/dsa-05-bst');
    await expect(page.locator('.lsn__task')).toBeVisible({ timeout: 30_000 });
    await showPane(page, 'Operations');
    await setEditor(page, ['insert 5', 'push_front 3'].join('\n'), 'Your operations');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.locator('.ops__at')).toBeVisible({ timeout: 30_000 });
    await scan(page, 'dsa · fault with a position caret');
  });
});

test.describe('the four studios added on 2026-12-06, and the project lab', () => {
  /**
   * Each studio's own surfaces, which nothing else in this file covers: a debugger with a
   * stepped code listing, a command transcript, a utilisation chart whose bars must not carry
   * meaning by colour alone, a findings list, and a project workspace.
   *
   * The Programming rows wait on `.plesson__task-h`, not `.plesson__title`. Programming lessons
   * now render inside the shared problem workspace, whose folding tabs mount only the open tab —
   * and `.plesson__title` is in the *Lesson* tab, which is not the one open on arrival. The Task
   * tab's heading is the equivalent landmark: present on arrival, absent if the lesson failed to
   * render, so the guard is the same strength it was.
   */
  const LESSONS: ReadonlyArray<readonly [string, string, string]> = [
    ['programming', 'prog-01-values', '.plesson__task-h'],
    ['programming', 'prog-07-errors', '.plesson__task-h'],
    ['engineering', 'eng-01-commits', '.lsn__task'],
    ['engineering', 'eng-03-conflicts', '.lsn__task'],
    ['system-design', 'sys-01-capacity', '.lsn__task'],
    ['system-design', 'sys-02-queueing', '.lsn__task'],
    ['lld', 'lld-01-responsibility', '.lsn__task'],
    ['lld', 'lld-04-coupling', '.lsn__task'],
  ];

  for (const [studio, id, root] of LESSONS) {
    test(`${id} is clean`, async ({ page }) => {
      await page.goto(`/#/${studio}/${id}`);
      await expect(page.locator(root)).toBeVisible({ timeout: 30_000 });
      await scan(page, `${id} · lesson`);
    });
  }

  test('the Programming debugger, mid-step, is clean', async ({ page }) => {
    await page.goto('/#/programming/prog-03-loops');
    await expect(page.locator('.plesson__task-h')).toBeVisible({ timeout: 30_000 });
    await showPane(page, 'Code');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    // The tab exists only once the run has produced a trace; asking for it sooner does nothing.
    await expect(page.getByRole('tab', { name: 'Debugger', exact: true })).toBeVisible({ timeout: 60_000 });
    await showPane(page, 'Debugger');
    await expect(page.locator('.dbg__code')).toBeVisible({ timeout: 60_000 });
    await scan(page, 'prog · debugger with a current line and a call stack');
  });

  test('the Git console and the repository it produced are clean', async ({ page }) => {
    await page.goto('/#/engineering/eng-03-conflicts');
    await expect(page.locator('.lsn__task')).toBeVisible({ timeout: 30_000 });
    await showPane(page, 'Console');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.locator('.econ__log')).toBeVisible({ timeout: 30_000 });
    await scan(page, 'eng · command transcript with a conflict');
    await showPane(page, 'Repository');
    await expect(page.locator('.erepo__conflict')).toBeVisible();
    await scan(page, 'eng · repository with an unresolved conflict');
  });

  test('the System Design analysis, including a saturated component, is clean', async ({
    page,
  }) => {
    await page.goto('/#/system-design/sys-02-queueing');
    await expect(page.locator('.lsn__task')).toBeVisible({ timeout: 30_000 });
    await showPane(page, 'Design');
    await page.locator('#sys-arrival').fill('400');
    await showPane(page, 'Analysis');
    await expect(page.locator('.sres__loads')).toBeVisible();
    await scan(page, 'sys · analysis with a saturated component');
    await showPane(page, 'Assumptions');
    await scan(page, 'sys · assumptions');
  });

  test('the LLD findings and generated code are clean', async ({ page }) => {
    await page.goto('/#/lld/lld-01-responsibility');
    await expect(page.locator('.lsn__task')).toBeVisible({ timeout: 30_000 });
    await showPane(page, 'Findings');
    await expect(page.locator('.lfind__table')).toBeVisible();
    await scan(page, 'lld · findings and the counts behind them');
    await showPane(page, 'Code');
    await scan(page, 'lld · generated code');
  });

  test('the project lab, including a failing milestone, is clean', async ({ page }) => {
    await page.goto('/#/projects');
    await expect(page.locator('[data-studio-workspace="projects"]')).toBeVisible({
      timeout: 30_000,
    });
    await scan(page, 'projects · brief with twelve parts');
    await page.getByRole('tab', { name: 'Build', exact: true }).click();
    await page.getByRole('button', { name: 'Run the tests' }).click();
    await expect(page.locator('.pjrun__result')).toBeVisible();
    await scan(page, 'projects · a milestone with failing cases');
  });

  /*
   * The parts of the lab a second and third project added: a picker, a pane that waits for the
   * database engine, and the evaluation gate's locked projects. Each is markup the first project
   * never produced — a <select>, a StateMessage with an opt-in, and a list of disabled entries
   * with an explanation — so scanning project 1 alone covered none of them.
   */
  test('the project picker, the engine gate and the locked projects are clean', async ({
    page,
  }) => {
    await page.goto('/#/projects');
    await expect(page.locator('[data-studio-workspace="projects"]')).toBeVisible({
      timeout: 30_000,
    });
    await scan(page, 'projects · the picker and the evaluation gate');
    // Project 2 runs real SQL, so its Build pane is the one that has to ask for the engine
    // before it can run anything. That ask is a state with its own markup.
    await page.getByLabel('Project', { exact: true }).selectOption('proj-02-library');
    await page.getByRole('tab', { name: 'Build', exact: true }).click();
    await expect(page.locator('.pjrun')).toBeVisible();
    await scan(page, 'projects · a SQL milestone before the engine is granted');
  });

  /*
   * The progress dashboard, in both of its states.
   *
   * It was absent from this audit until 2026-12-06, which is worth recording rather than
   * quietly fixing: it is the one screen a learner reaches from every studio, it is the only
   * screen that renders a figure as a bar, and the empty and populated states share almost no
   * markup — the populated one adds a <dl> of figures and a decorative bar, the empty one a
   * StateMessage. Scanning only the state that happens to load first would have covered half
   * of it.
   */
  test('the progress dashboard is clean, empty and populated', async ({ page }) => {
    await page.goto('/#/progress');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
    await expect(page.getByText('Nothing recorded yet.')).toBeVisible({ timeout: 30_000 });
    await scan(page, 'dashboard · nothing recorded yet');

    // Settle one exercise so the figures, the caveat and the progress bars all render.
    await page.goto('/#/dsa/dsa-01-array');
    const card = page.locator('.dex[data-kind="choice"]').first();
    await card.getByRole('radio').first().check();
    await activate(card.getByRole('button', { name: 'Check' }), page);
    await page.goto('/#/progress');
    await expect(page.locator('.dash__figures')).toBeVisible({ timeout: 30_000 });
    await scan(page, 'dashboard · with progress recorded');

    // The confirmation after a deletion is a role="status" that exists in no other state.
    await activate(page.getByRole('button', { name: 'Delete everything stored' }), page);
    await expect(page.locator('.dash__cleared')).toBeVisible();
    await scan(page, 'dashboard · after deleting everything');
  });
});

test.describe('states that only exist after an interaction', () => {

  test('a revealed hint is clean', async ({ page }) => {
    await page.goto('/#/sql/sql-01-select');
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 1"]');
    await exercise.getByRole('button', { name: 'Give me a hint' }).click();
    await expect(exercise.locator('.ex__hint')).toHaveCount(1);
    await scan(page, 'revealed hint');
  });

  test('a wrong answer and its feedback are clean', async ({ page }) => {
    await page.goto('/#/sql/sql-01-select');
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 1"]');
    // Pick a wrong option deliberately: the feedback state is the one being audited.
    await exercise.getByRole('radio').last().check();
    await exercise.getByRole('button', { name: 'Check my answer' }).click();
    await expect(exercise.locator('.ex__outcome')).toBeVisible();
    await scan(page, 'wrong-answer feedback');
  });

  test('a CORRECT answer and its explanation are clean', async ({ page }) => {
    // The wrong-answer path was audited first because it is the loud one. A correct answer
    // renders a different outcome block with the explanation expanded, and an audit that only
    // ever sees failure states has not seen the interface most learners will use.
    await page.goto('/#/sql/sql-01-select');
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 1"]');
    await exercise.getByRole('radio', { name: 'Every row in employees' }).check();
    await exercise.getByRole('button', { name: 'Check my answer' }).click();
    await expect(exercise.locator('.ex__outcome')).toBeVisible();
    await scan(page, 'correct-answer feedback and explanation');
  });

  test('a correct prediction, which is a different exercise shape, is clean', async ({ page }) => {
    // `predict` exercises render a number input and a tolerance, not radios. Same lesson,
    // different component: the choice exercise passing says nothing about this one.
    await page.goto('/#/sql/sql-01-select');
    await showPane(page, 'Read');
    const exercise = page.locator('section[aria-label="Exercise 2"]');
    await exercise.getByRole('spinbutton').fill('22685');
    // Two steps by design, and the design is the point: the prediction is LOCKED first, so the
    // learner cannot revise it once they see the answer. `Q-G3` is that rule. Auditing this
    // shape means passing through the locked state as well as the outcome.
    await exercise.getByRole('button', { name: 'Lock my prediction' }).click();
    await scan(page, 'locked prediction, before checking');
    await exercise.getByRole('button', { name: 'Check my answer' }).click();
    await expect(exercise.locator('.ex__outcome')).toBeVisible();
    await scan(page, 'correct prediction feedback');
  });

  test('the result pane before anything has been run is clean', async ({ page }) => {
    // The empty state. Every panel where data appears has one, and it is the first thing a
    // learner meets in the workspace — before the engine, before a query, before an error.
    await page.goto('/#/sql/sql-02-where');
    await showPane(page, 'Result');
    await scan(page, 'result pane, empty state');
  });

  test('the engine-starting state, which only exists while a query is in flight, is clean', async ({
    page,
  }) => {
    // Audited deliberately mid-flight. This state can last tens of seconds on a first visit
    // — WASM download, compile, initdb, 27,222 rows seeded — so for some learners on some
    // connections it is the state they spend the longest looking at.
    await page.goto('/#/sql/sql-02-where');
    await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.reload();
    await showPane(page, 'Write');
    await setEditor(page, 'select 1 as a');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await showPane(page, 'Result');
    // Scanned WITHOUT waiting for the result: the in-flight state is the subject. If the
    // engine is already warm and the run completes first, the completed state is scanned
    // instead and the test is still meaningful — it just audits a state audited elsewhere.
    await scan(page, 'engine starting / query in flight');
  });

  test('the engine opt-in notice is clean', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', {
        configurable: true,
        value: {
          effectiveType: '2g',
          downlink: 0.3,
          rtt: 900,
          addEventListener() {},
          removeEventListener() {},
        },
      });
    });
    await page.goto('/#/sql/sql-02-where');
    await showPane(page, 'Write');
    await setEditor(page, 'select 1 as a');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.getByRole('region', { name: /Running a query means downloading/ })).toBeVisible();
    await scan(page, 'engine opt-in notice');
  });

  test('real execution results, the plan and the execution spine are clean', async ({ page }) => {
    await page.goto('/#/sql/sql-05-plan');
    await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.reload();
    await showPane(page, 'Write');
    await setEditor(page, 'select name, salary from employees where salary > 50000');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await showPane(page, 'Result');
    await expect(page.locator('.results__count')).toContainText(/row/, { timeout: 120_000 });

    await scan(page, 'results · rows tab');

    await openResultsTab(page, /^Plan/);
    await scan(page, 'results · execution spine, including a refusal');

    await openResultsTab(page, 'Plan');
    await scan(page, 'results · real execution plan');

    await openResultsTab(page, /^Console/);
    await scan(page, 'results · history');
  });

  test('an invalid query fault state is clean', async ({ page }) => {
    await page.goto('/#/sql/sql-02-where');
    await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.reload();
    await showPane(page, 'Write');
    await setEditor(page, 'select nope from nowhere');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await showPane(page, 'Result');
    await expect(page.locator('.smsg')).toBeVisible({ timeout: 120_000 });
    await scan(page, 'invalid SQL fault state');
  });
});

test.describe('AC-MVP-24: the visualisation has a text equivalent, and says it is unvalidated', () => {
  /**
   * The owner chose the documented-limitation route on 2026-12-05, which the criterion permits
   * in terms. These tests pin the two things that route actually promises, so neither can
   * silently stop being true:
   *
   *   1. the equivalent is COMPLETE - every number and every judgment the diagram shows is
   *      also text, in the same reading order, with the bars contributing nothing extra;
   *   2. the limitation is STATED on the surface it is about.
   *
   * What they do NOT do is validate accessibility. No test can. A screen-reader session is
   * outstanding work and is recorded as such.
   */
  test('every figure in the spine is also plain text, and the bars add nothing', async ({
    page,
  }) => {
    await page.goto('/#/sql/sql-06-join');
    await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.reload();
    await showPane(page, 'Write');
    await setEditor(page, 
        'select d.name as department, e.name as employee from departments d join employees e on e.dept_id = d.id',
      );
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await showPane(page, 'Result');
    await expect(page.locator('.results__count')).toContainText(/row/, { timeout: 120_000 });
    await openResultsTab(page, /^Plan/);

    const rows = page.locator('.spine__row');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      // The label, the provenance word and the attribution are text, not a tooltip and not a
      // colour. `innerText` is used throughout, because that is what a reader is given.
      await expect(row.locator('.spine__label')).not.toBeEmpty();
      await expect(row.locator('.spine__word')).not.toBeEmpty();
      await expect(row.locator('.spine__reason')).not.toBeEmpty();

      // The bar carries no text of its own, which is the point: it is scaled FROM the count
      // beside it. If a bar ever gained its own number, this would catch it, because the
      // number would then exist in a channel the text equivalent does not cover.
      const barText = await row.locator('.spine__track').innerText();
      expect(barText.trim()).toBe('');

      // And a shown stage's count is a real figure in the text, not only a bar width.
      const refused = await row.getAttribute('data-refused');
      if (refused === null) {
        await expect(row.locator('.spine__count')).toContainText(/[0-9]/);
      }
    }

    // The provenance marks are decorative duplicates of the words, and must stay hidden from
    // the accessibility tree - otherwise a reader hears an unnamed graphic per row.
    const marks = page.locator('.spine .pmark');
    for (let i = 0; i < (await marks.count()); i++) {
      await expect(marks.nth(i)).toHaveAttribute('aria-hidden', 'true');
    }
  });

  test('the limitation is stated on the page, not only in a document', async ({ page }) => {
    await page.goto('/#/sql/sql-02-where');
    await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.reload();
    await showPane(page, 'Write');
    await setEditor(page, 'select 1 as a');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await showPane(page, 'Result');
    await expect(page.locator('.results__count')).toContainText(/row/, { timeout: 120_000 });
    await openResultsTab(page, /^Plan/);

    const note = page.locator('.results__a11y');
    await expect(note).toBeVisible();
    // The exact claim, and the exact disclaimer. Both are load-bearing: the first is what
    // clause (ii) asserts, the second is what stops it becoming a claim of accessibility.
    await expect(note).toContainText(/also written out as text/i);
    await expect(note).toContainText(/not yet been checked with anyone who uses a screen reader/i);
    // Never the unqualified word.
    await expect(note).not.toContainText(/fully accessible|screen.reader tested|validated with/i);
  });
});

test.describe('keyboard navigation and focus visibility', () => {

  test('every interactive element in the studio is reachable by Tab', async ({ page }) => {
    await page.goto('/#/sql/sql-01-select');
    await expect(page.locator('.pbar__title')).toBeVisible();

    // Walk the document with Tab and record what receives focus. 120 is a ceiling, not an
    // expectation: it exists so a focus trap fails this test rather than hanging it.
    const reached = new Set<string>();
    for (let i = 0; i < 120; i += 1) {
      await page.keyboard.press('Tab');
      const id = await page.evaluate(() => {
        const a = document.activeElement;
        if (a === null || a === document.body) return null;
        const el = a as HTMLElement;
        return `${el.tagName.toLowerCase()}:${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}`;
      });
      if (id !== null) reached.add(id);
    }

    // Everything the browser considers focusable and on screen must have been reached.
    const focusable = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')]
        .filter((e) => !e.hasAttribute('disabled') && e.getAttribute('tabindex') !== '-1')
        .filter((e) => e.getBoundingClientRect().height > 0)
        .map((e) => `${e.tagName.toLowerCase()}:${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)}`),
    );
    const missed = focusable.filter((f) => !reached.has(f));
    expect(missed, 'focusable but never reached by Tab').toEqual([]);
  });

  test('focus is always visible, never removed without a replacement', async ({ page }) => {
    await page.goto('/#/sql/sql-01-select');
    await expect(page.locator('.pbar__title')).toBeVisible();

    const invisible: string[] = [];
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press('Tab');
      const bad = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        if (a === null || a === document.body) return null;

        // The indicator may legitimately sit on a wrapper rather than on the focused control
        // itself: Select.css removes the outline from the <select> and draws a 2px ring on
        // .select__field with :focus-within, which is a real ring a real user sees. So look at
        // the focused element and up to two ancestors. An element whose whole chain has no
        // outline and no box-shadow has genuinely lost its focus indicator.
        let el: HTMLElement | null = a;
        for (let depth = 0; depth < 3 && el !== null; depth += 1) {
          const s = getComputedStyle(el);
          const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
          const ring = s.boxShadow !== 'none' && s.boxShadow !== '';
          if (outline || ring) return null;
          el = el.parentElement;
        }
        return `${a.tagName.toLowerCase()}:${(a.getAttribute('aria-label') ?? a.textContent ?? '').trim().slice(0, 40)}`;
      });
      if (bad !== null) invisible.push(bad);
    }
    expect([...new Set(invisible)], 'focused with no visible indicator').toEqual([]);
  });

  test('the editor is reachable and runnable by keyboard alone, in the dark theme too', async ({
    page,
  }) => {
    await page.goto('/#/sql/sql-02-where');
    await (await themeSelect(page)).selectOption('dark');
    await page.evaluate(() => localStorage.setItem('odyssey:engine-optin', 'granted'));
    await page.reload();
    await (await themeSelect(page)).selectOption('dark');
    await showPane(page, 'Write');
    const editor = page.getByRole('textbox', { name: 'Your SQL query' });
    await editor.focus();
    await expect(editor).toBeFocused();
    await setEditor(page, 'select count(*) as n from employees');
    await page.keyboard.press('Control+Enter');
    await expect(page.locator('.results__count')).toContainText('1 row', { timeout: 120_000 });
  });
});

test.describe('semantic structure and accessible names', () => {
  test('there is exactly one h1, and heading levels never skip', async ({ page }) => {
    await page.goto('/#/sql/sql-01-select');
    await expect(page.locator('.pbar__title')).toBeVisible();
    const levels = await page.evaluate(() =>
      [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
        .filter((h) => (h as HTMLElement).getBoundingClientRect().height > 0)
        .map((h) => ({ level: Number(h.tagName[1]), text: (h.textContent ?? '').trim().slice(0, 40) })),
    );
    expect(levels.filter((l) => l.level === 1)).toHaveLength(1);
    const skips = levels
      .map((l, i) => ({ from: levels[i - 1]?.level, to: l.level, text: l.text }))
      .filter((p) => p.from !== undefined && p.to > p.from + 1);
    expect(skips, 'heading levels that skip a rank').toEqual([]);
  });

  /**
   * The collapsed rail's accessible names. This is a REGRESSION TEST for a real defect: below
   * 768px Shell.css used to `display: none` the rail labels, which takes them out of the
   * accessibility tree as well as off the screen, leaving six unnamed buttons. axe reported it
   * as critical 4.1.2; an earlier version of this very test did NOT, because it read
   * `textContent`, which a hidden element still has. `innerText` is what a reader sees, so this
   * test now fails the way axe does.
   */
  test('every control has an accessible name, at every width (4.1.2)', async ({ page }) => {
    await page.goto('/#/sql/sql-02-where');
    await showPane(page, 'Write');
    const nameless = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea')]
        .filter((e) => e.getBoundingClientRect().height > 0)
        .filter((e) => {
          const aria = e.getAttribute('aria-label');
          if (aria !== null && aria.trim() !== '') return false;
          const labelled = e.getAttribute('aria-labelledby');
          if (labelled !== null && document.getElementById(labelled) !== null) return false;
          if (e.id !== '' && document.querySelector(`label[for="${e.id}"]`) !== null) return false;
          if (e.closest('label') !== null) return false;
          // innerText, not textContent: a `display: none` label has textContent and no name.
          // Visually-hidden text (clipped, 1px) still has innerText, which is the point of it.
          const own = (e.innerText ?? '').trim();
          if (own !== '') return false;
          // A clipped label is in the tree but innerText can report empty in some engines, so
          // fall back to any descendant that is clipped rather than display:none.
          const clipped = [...e.querySelectorAll<HTMLElement>('*')].some((d) => {
            const st = getComputedStyle(d);
            return st.display !== 'none' && (d.textContent ?? '').trim() !== '';
          });
          return !clipped;
        })
        .map((e) => `${e.tagName.toLowerCase()}.${e.className}`),
    );
    expect(nameless, 'controls with no accessible name').toEqual([]);
  });

  /** The specific regression: the rail's labels must stay in the accessibility tree. */
  test('the studio rail labels are never display:none (regression)', async ({ page }) => {
    await page.goto('/#/sql');
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.rail__name, .rail__brand-name, .rail__soon')]
        .filter((e) => getComputedStyle(e).display === 'none')
        .map((e) => `${e.className}:${(e.textContent ?? '').trim().slice(0, 24)}`),
    );
    expect(hidden, 'rail labels removed from the accessibility tree').toEqual([]);
  });

  test('the page declares a language', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('html').getAttribute('lang')).toBe('en');
  });
});
