# `G-F` / `AC-MVP-23` — the WCAG 2.1 AA automated audit

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Criterion** | `AC-MVP-23` — *"WCAG 2.1 AA on non-visualisation UI, verified by audit"*, gate `G-F` |
| **Status** | **`AC-MVP-23` PASS for the automated requirement.** The audit exists, runs in the suite, covers the surfaces below, and is green. **This is not a claim of full WCAG 2.1 AA conformance** — see §6 |
| **`AC-MVP-24`** | **UNCHANGED. Still open.** Nothing here touches it. It needs a screen-reader participant (`S11`) or the documented limitation the criterion permits — an owner decision either way |
| **Committed?** | **No.** Nothing in this work has been committed or pushed |

## 1. Tool and implementation

| | |
|---|---|
| **Engine** | `axe-core` **4.14.1** |
| **Binding** | `@axe-core/playwright` **4.14.1**, added as a `devDependency` |
| **Harness** | `e2e/accessibility.spec.ts`, inside the existing Playwright suite — so `npx playwright test` runs it, and **so does CI**, with no workflow change |
| **Target** | The **production preview build**, not the dev server: `npm run build && vite preview`, as `playwright.config.ts` already defines |
| **Conformance tags** | `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`. **Nothing is disabled and no rule is excluded** |
| **Reporting** | A violation is reported with its rule id, **impact**, the **WCAG criteria** it maps to, the failing selector and axe's own failure summary. A count alone is a number nobody can act on |

### 1.1 One deliberate choice in the harness

Scans wait for entrance animations to finish (`document.getAnimations()`) before measuring.

This is a **correction** of the measurement, not a loosening of it. The execution spine fades each
row in from `opacity: 0` over 320 ms with a per-row stagger, so a scan firing mid-fade measures a
blend of text against background rather than the colour a reader sees. It produced two "failures"
at **4.21:1** and **4.18:1** whose settled values are **5.18:1** and **5.22:1**. The transient is
recorded in §6 as a manual consideration; `prefers-reduced-motion` removes it entirely.

## 2. What was audited

**Viewports — every scan runs three times**, at `375 × 667`, `768 × 1024` and `1280 × 800`, because
`playwright.config.ts` defines them as projects. The two defects that mattered most were **only
present below 768 px**.

| Surface | Covered |
|---|---|
| Studio index | ✅ |
| Application shell, studio rail and navigation | ✅ including the **disabled `planned` studios** |
| Breadcrumb, provenance-key **dialog while open** | ✅ |
| **Both themes** | ✅ light by default, dark scanned explicitly — contrast is theme-dependent |
| **All seven SQL lessons** | ✅ `sql-01-select`, `sql-02-where`, `sql-03-order-limit`, `sql-04-group`, `sql-05-plan`, `sql-06-join`, `sql-07-join-fix` — each scanned in its **read**, **write** and **schema** panes, in **both themes**. `sql-06-join` was added on 2026-12-05 and `sql-07-join-fix` later the same day; both were clean on their first scan |
| SQL editor | ✅ |
| Exercise interface | ✅ |
| **Hints** | ✅ a revealed hint, after the interaction that reveals it |
| **Exercise shapes** | ✅ `choice` **and** `predict` — a radio group and a numeric prediction are different components, so both are scanned |
| **Feedback states** | ✅ a deliberately wrong answer and its outcome, **a correct answer with its explanation**, a **locked** prediction before checking, and a **correct** prediction's outcome |
| **Empty state** | ✅ the result pane before anything has been run |
| **In-flight state** | ✅ scanned deliberately *mid-run*, while the engine starts — on a first visit this state can last tens of seconds, so for some learners it is the one they look at longest |
| Engine opt-in notice | ✅ on an emulated 2g connection |
| **Execution results** | ✅ rows, the **execution spine including a live refusal**, the **real plan**, and history — after a real query against real PGlite |
| Fault states | ✅ invalid SQL, **including the error-position block added for `J1` step 7** — the caret row is `aria-hidden` with an equivalent sentence beside it, and the fault scan was clean on its first run with the block present |
| Keyboard navigation | ✅ §4 |
| Focus visibility | ✅ §4 |
| Accessible names, roles, labels, semantic structure | ✅ §4 |

## 3. Violations found, root causes, and fixes

**Five findings. Four were real defects in the application; one was a defect in my own test.**

### 3.1 `button-name` — **critical** — WCAG 4.1.2 Name, Role, Value

**Found:** below 768 px, **every button in the studio rail had no accessible name**, and so did the
Odyssey brand button. To a screen reader or voice control, the collapsed rail was six unnamed
buttons.

**Root cause:** `Shell.css` hid the labels with `display: none` at that breakpoint.
`display: none` removes an element from the **accessibility tree** as well as from the screen, and
the only other content was an `aria-hidden` icon. `Tooltip.tsx`'s own doc-comment claimed *"the
trigger always carries an accessible name"* — the comment was aspirational; nothing enforced it.

**Fix:** `apps/web/src/app/Shell.css` — the labels are now **visually hidden** (absolutely
positioned, 1 px, `clip-path: inset(50%)`) instead of `display: none`, so they stay in the
accessibility tree. `.rail__section` keeps `display: none` because it is a decorative group
heading.

**Why not `aria-label`:** I tried that first and it introduced §3.2. Keeping the real text in the
tree means each button's accessible name *is* its own visible text, which satisfies 4.1.2 and
2.5.3 at every width with nothing duplicated.

### 3.2 `label-content-name-mismatch` — **serious** — WCAG 2.5.3 Label in Name

**Found:** after the `aria-label` attempt above, `aria-label="Programming — not built yet"` did not
contain the visible "Soon" badge text.

**Root cause:** **my own fix.** An `aria-label` overrides the accessible name entirely, so any
visible word left out of it breaks Label in Name.

**Fix:** removed both `aria-label`s from `Shell.tsx` and solved §3.1 in CSS instead. The lesson is
general: *prefer making the real text available to assistive technology over describing it again.*

### 3.3 `scrollable-region-focusable` — **serious** — WCAG 2.1.1 / 2.1.3

**Found:** the schema panel's scrolling body was scrollable by mouse and **not reachable by
keyboard** — on the narrow layouts a keyboard-only user could not scroll it at all.

**Root cause:** `packages/ui/src/Panel.css` sets `overflow: auto` on `.panel__body--scroll`, and
nothing inside it is focusable, so the container was never a tab stop.

**Fix:** `packages/ui/src/Panel.tsx` — when `scroll` is set, the body is now
`tabIndex={0} role="region" aria-labelledby={titleId}`, labelled by the panel's own `h2`. It is a
tab stop, the arrow keys work, and landing there announces *"Schema — Staffing"* rather than
*"group"*. The non-scrolling branch is untouched.

### 3.4 `color-contrast` — **serious** — WCAG 1.4.3 Contrast (Minimum)

**Found:** the summary text on the **planned** studio cards measured **3.39:1** against a 4.5:1
floor, at 16 px — real content a reader is meant to read, not an inactive control's label, so the
1.4.3 exemption does not apply.

**Root cause:** `.index__item[data-status='planned'] .index__item-text { opacity: 0.75 }`.
**Opacity on a text container silently composites the colour against the background** and defeats
any token that passes on its own. `--c-text-secondary` (#625e75, passing) rendered as an effective
~3.4:1 grey.

**Fix:** `apps/web/src/app/StudioIndex.css` — the dimming is now a **colour**, not an opacity:
`--c-text-muted`, an existing token, measured **4.93:1 light** and **6.46:1 dark**. A planned card
still reads visibly quieter. No new value was introduced, so `lint:tokens` stays green.

**This is the finding `check-contrast.mjs` could never have made.** That script checks *token
pairs*; axe checks *rendered pixels at the real font size with the real opacity*. The two are
complementary, and only the second catches an `opacity` rule.

### 3.5 A missing `h1`, and two defects in my own tests

| Finding | Root cause | Fix |
|---|---|---|
| **A studio page had no `h1` at all.** Visible hierarchy started at the lesson title, an `h2`; the index has its own visible `h1` but a studio page had none | Never added | `Shell.tsx` renders a visually-hidden `h1` — *"SQL studio"* — inside `<main>`, **only when a studio is open**, so each page has exactly one. Hidden rather than drawn because the studio name is already in the breadcrumb; this adds the semantics, not a second copy of the words |
| **My focus-visibility test was wrong**, reporting the theme `<select>` as having no indicator | It inspected only `document.activeElement`. `Select.css` legitimately removes the outline from the `<select>` and draws a 2 px ring on `.select__field` with `:focus-within` | The test now walks the focused element and up to two ancestors. Probed live: the ring is `solid 2px rgb(124, 58, 237)` — **5.70:1 light, 7.91–9.19:1 dark**, well past 1.4.11's 3:1 |
| **My accessible-name test gave a false pass** on §3.1 — the exact defect axe caught | It read `textContent`, which a `display: none` element still has | It now reads `innerText`, which is what a reader sees, plus an explicit regression test asserting the rail labels are **never** `display: none` |
| **Five accessibility tests failed under machine load** and passed when idle | `{ timeout: 120_000 }` on an assertion inside Playwright's **30 s default test timeout** is unreachable — the test dies at 30 s first | **Superseded — see §3.6.** The first fix was `test.describe.configure({ timeout: 180_000 })` on the two engine-dependent blocks. That was too narrow: the same defect affected five files |

### 3.6 The timeout defect was wider than first reported, and is now fixed properly

The `[NOTE]` an earlier revision of this document left here — *"the same latent pattern exists in
`e2e/execution.spec.ts` … I did not change it, it is outside this task"* — understated the problem.
Counted on 2026-12-05: **twenty-six assertions across five spec files** (`acceptance`,
`accessibility`, `reliability`, `studio`, `execution`, `learning`) ask for **60–120 s**, while only
three places had ever raised the test-level budget. Every one of those assertion budgets was
unreachable under Playwright's 30 s default.

**Root cause, stated exactly.** Playwright has two independent timeouts. The *test* timeout kills the
test; an *assertion* timeout only governs how long that one assertion polls. An assertion asking for
120 s inside a 30 s test can never reach 120 s. The suite therefore passed on an idle machine and
failed under load — and the failure read like a product defect rather than a misconfigured budget.

**Fix.** One global `timeout: 150_000` in `playwright.config.ts` — the largest assertion budget
(120 s) plus headroom for navigation and setup — and the two now-redundant
`test.describe.configure` blocks removed from `e2e/accessibility.spec.ts`. The `timeout: 180_000`
that remains at `playwright.config.ts:30` is the **webServer** timeout, a different thing, and
correct.

**Regression coverage.** `scripts/lint-test-timeouts.mjs` reads the test timeout out of
`playwright.config.ts` and **fails** if any assertion in `e2e/` asks for more than its test allows,
accounting for `describe.configure` and `setTimeout` overrides. It is wired into `npm run check`,
which CI runs, so this defect class cannot return silently.

The lint was **negative-tested**, not merely run green. A temporary assertion asking for 900 s
produced:

    FAIL e2e\studio.spec.ts:221  asks 900000ms inside a 150000ms test
    lint:timeouts - 1 unreachable assertion budget(s).
    exit=1

and the file was restored unchanged afterwards.


### 3.7 Four states were added to the audit afterwards, and found nothing

The first pass audited the loud states — a wrong answer, a fault, a refusal. Re-read against the
required surface list, it was missing four quieter ones: a **correct** answer's feedback, the
`predict` exercise shape (a numeric input and a lock step, not radios), the result pane's **empty**
state, and the **in-flight** state while the engine starts. An audit that only ever sees failure
states has not seen the interface most learners will use.

All four were added and all four are **clean** — **114 tests, zero violations** at the current count (2026-12-06, after the Data Structures studio). No new defect was
found. That is recorded here because a coverage gap closed with no finding is still worth stating:
the gap was real, and the result is that the audit now covers the surface list rather than most of
it. One existing test had to be corrected in the process — my first `predict` attempt clicked a
button matching `/Check|Lock/` and hit Playwright's strict-mode violation, because that exercise
deliberately has **two** buttons: the prediction is locked before it can be checked, which is `Q-G3`.

## 4. Beyond axe: what the hand-written checks add

axe cannot judge any of these, so they are asserted directly:

| Check | What it asserts |
|---|---|
| **Tab reachability** | Every element the browser considers focusable and on screen is actually reached by Tab. A focus trap fails this rather than hanging it |
| **Focus visibility** | 40 consecutive Tab stops; each must show an outline or box-shadow on itself or within two ancestors |
| **Keyboard execute** | A real query runs via `Ctrl+Enter` with **no pointer event at all**, in the **dark theme**, at three viewports. `AC-MVP-22` names execute specifically |
| **Heading structure** | Exactly one `h1`, and **no skipped heading rank** |
| **Accessible names** | Every button, link, input, select and textarea has a name, computed from what is actually exposed |
| **Rail-label regression** | The rail labels are never `display: none` |
| **Language** | `<html lang="en">` |

## 5. Results and reproducible commands

    npx playwright test e2e/accessibility.spec.ts
    # 84 passed  (28 tests x 3 viewports)

    npm run check
    # typecheck exit 0
    # lint:tokens     - no hard-coded visual values outside tokens.css
    # lint:provenance - mintReal confined; 2 permitted use(s)
    # lint:timeouts   - every assertion budget fits inside its 150000ms test
    # lint:contrast   - 165 distinct pairs pass across 2 themes x 6 studios
    # 27 test files, 551 tests, all passed

    npm run build
    # built; initial JS 74.6 KiB gzip (budget 180); on demand 450.0 KiB

    npx playwright test
    # 673 passed, 14 skipped, exit 0

**Before this work the suite was 205 tests; it is now 687 (673 run, 14 deliberately skipped)** — the last jumps being `sql-06-join`'s own 21 tests, then `sql-07-join-fix`'s 33, then the Data Structures studio's 72 plus its 27 audit scans. Zero axe violations remain across every
surface in §2, at all three viewports, in both themes.

### 5.1 Are these results reproducible in CI? Yes, and no workflow change was needed

Checked rather than assumed, because "it runs locally" is not the claim:

| Link in the chain | Verified how |
|---|---|
| CI runs the browser suite at all | `.github/workflows/check.yml`, step **End-to-end**: `npx playwright test` |
| That command picks up the new spec | `playwright.config.ts` sets `testDir: './e2e'` with no file filter, so `e2e/accessibility.spec.ts` is collected automatically. No workflow edit required |
| CI runs it against the production build, not a dev server | `reuseExistingServer: process.env.CI === undefined` — under CI Playwright starts its own server, so a stale local preview cannot mask a result |
| CI runs all three viewports | The three projects are config-level, not command-level |
| `axe-core` is installed in CI | `@axe-core/playwright` **4.14.1** is a pinned `devDependency` and `npm ci` installs it; `package-lock.json` carries it |
| The timeout lint runs in CI | Wired into `npm run check`, which is the workflow's **Check** step |
| The workflow's own description is honest | Its header comment still read *"this workflow has never run"*, which became false the moment run 47510299814 executed. **Corrected** — it now cites the run and points at what a green badge does and does not mean |

The one thing that is *not* reproducible by machine is the judgment in §4 and §6: which hand-written
checks are the right ones, and what axe cannot see.

## 6. What remains outside automated verification

`[CONSTRAINT]` **A green axe run is not WCAG 2.1 AA conformance.** axe detects roughly a third to a
half of WCAG issues by count, and nothing it reports can establish the rest. These need a person:

| Needs a human | Why no tool can decide it |
|---|---|
| Whether alternative text and labels are **meaningful** | axe checks that a name exists, never that it is the right name |
| Whether the heading structure matches the document's **actual logic** | Rank-skipping is mechanical; "is this really a subsection of that?" is not |
| Whether the **focus order** is sensible rather than merely complete | §4 proves everything is reachable, not that the order makes sense |
| Whether error messages are **understandable** | 3.3.1 and 3.3.3 are about comprehension |
| **Screen-reader comprehension** of the execution spine, the refusal notice and the plan | This is `AC-MVP-24`, and it is **open** |
| The **transient contrast** of the spine's 320 ms fade-in | Settled values pass (5.18:1, 5.22:1) and `prefers-reduced-motion` removes the fade. Whether a sub-threshold transient is acceptable is a judgment call, recorded rather than resolved |
| **Zoom and reflow** (1.4.10), **text spacing** (1.4.12), **motion actuation** (2.5.4) | Not covered by any check here, and not claimed |

**So:** `AC-MVP-23`'s **automated** requirement is satisfied and the audit is real. A statement that
Odyssey *is* WCAG 2.1 AA conformant would need a manual audit against the full success-criteria list,
and that has not been done and is not claimed here.

## 7. Gate `G-F` after this work

| Criterion | Before | Now |
|---|---|---|
| `AC-MVP-22` keyboard-only operation **including execute** | Implemented, **untested** | **PASS** — Tab reachability, focus visibility and a pointer-free `Ctrl+Enter` execution, at three viewports, in both themes |
| `AC-MVP-23` WCAG 2.1 AA **verified by audit** | **NOT VERIFIED** — no audit existed | **PASS for the automated requirement**, with §6 recorded |
| `AC-MVP-24` accessible equivalent for the visualisation | **BLOCKED** | **BLOCKED — unchanged.** A screen-reader participant, or the documented limitation. Owner's call |
| `AC-MVP-25` `prefers-reduced-motion` | PASS | **PASS** — honoured in four places with designed reduced states |

**`G-F` remains OPEN, on `AC-MVP-24` alone.** The engineering half is done.
