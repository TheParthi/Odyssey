# `S6` · Editor evaluation — evidence record

| | |
|---|---|
| **Research question** | `RQ-03` — CodeMirror 6 or Monaco? |
| **Status** | **PARTIALLY COMPLETE** — size, keyboard, completion and **mobile viewport** measured; **no screen-reader test, no real device** |
| **Result** | **Hypothesis FALSIFIED in part.** CodeMirror wins on size **and** on out-of-the-box schema completion, and Monaco fails the keyboard requirement in its default configuration. |
| **Executed** | 2026-12-04 · esbuild 0.28.2 · Chromium via Playwright |
| **Scripts** | `s6-bundle.mjs`, `s6b-keyboard.mjs`, `s6c-cm-keyboard.mjs`, **`s6d-mobile-meta.mjs`** |
| **Raw evidence** | `evidence/s6-bundles.json`, **`s6d-mobile.json`**, **`s6d-mobile-meta.json`** |

---

## 1. Hypothesis, as stated in Doc 14

> CodeMirror 6 wins on bundle size and mobile behaviour; Monaco wins on out-of-the-box completion.
> Given `R5`, size is likely decisive.

**Falsification condition:** false if either editor fails the keyboard or screen-reader requirement
outright — then it is not a trade, and the accessibility criteria decide.

## 2. Bundle size — real, built with esbuild and minified

| Target | Minified | gzip | **brotli** |
|---|---|---|---|
| **CodeMirror 6** + `@codemirror/lang-sql` (PostgreSQL dialect **with schema**) | 0.429 MB | 0.141 MB | **0.121 MB** |
| **Monaco Editor** (`sql` language) | 4.441 MB | 1.155 MB | **0.894 MB** |

**Monaco is 7.4× CodeMirror compressed**, and 10.4× minified. Against `S1`'s payload problem,
Monaco's 0.894 MB is roughly a quarter of PGlite's entire brotli payload for an editor.

Licences, verified from the installed packages: `codemirror` **MIT** · `@codemirror/lang-sql` **MIT** ·
`monaco-editor` **MIT**.

## 3. Keyboard — real, Chromium, keyboard-only

`AC-MVP-22` requires **keyboard-only operation of every function including execute**. Both editors
were mounted between two buttons and tabbed through from the first.

### CodeMirror 6 — passes

```
1. DIV role=textbox [in CodeMirror] contenteditable=true
2. BUTTON#after
3. BODY
4. BUTTON#before
```

**One Tab enters the editor; one Tab leaves it.** The cycle is clean and the next control is reachable.

### Monaco — **keyboard trap in the default configuration**

```
 1. BUTTON#runCm
 2. DIV role=textbox [in Monaco] aria-label="Editor content"
 3. DIV role=textbox [in Monaco] aria-label="Editor content"
 ... 13 consecutive presses, focus never leaves the editor
```

**Thirteen Tab presses, and focus never left.** Monaco binds Tab to indentation by default, so Tab
does not move focus. Escape **then** Tab does escape (focus landed on `#runMn`), so it is not an
absolute trap — but a learner who does not know to press Escape first cannot reach the Run button
with the keyboard.

`[CONSTRAINT]` This is a **WCAG 2.1.2 (No Keyboard Trap)** concern, and it sits directly on the
interaction the product cannot do without: reaching **execute**. Monaco exposes `tabFocusMode` to fix
it, so this is a **configuration requirement, not a disqualification** — but it is a requirement that
must be written down, tested, and not rediscovered in Phase 3.

## 4. Schema-aware completion — real

In CodeMirror, typing `dep` and pressing `Ctrl+Space` produced:

```
departments, depends, depth, dlnewcopy, descriptor,
dlpreviouscopy, datetime_interval_precision, stddev_pop
```

**`departments` — the actual schema table name — ranked first**, from `@codemirror/lang-sql`'s
`schema:` option alone. No custom completion provider, no language-server plumbing.

Monaco's bundled `sql` language provides **keyword** completion with **no schema knowledge**;
schema-aware completion needs a `CompletionItemProvider` written by hand.

**So the hypothesis is falsified on its second clause.** The claimed Monaco advantage —
out-of-the-box completion — does not exist for the kind of completion this product needs.

## 5. Accessibility naming

| | Role | Accessible name |
|---|---|---|
| CodeMirror 6 | `textbox`, `contenteditable=true` | **none observed** |
| Monaco | `textbox` | **`aria-label="Editor content"`** |

Monaco is better here, and CodeMirror's gap is one `aria-label` away from closed. Both expose
`role=textbox`, so neither is opaque to assistive technology at the container level.

**Console errors: 0** for both.

## 5.1 Mobile viewports — measured

The hypothesis claimed CodeMirror wins on mobile behaviour. It was untested; it is now partly tested.

| Profile | Viewport | Editor width | Overflows viewport? | Horizontal page scroll? | Tap focuses editor? | Typing works? | Console errors |
|---|---|---|---|---|---|---|---|
| iPhone SE | **375 × 667** | 357 px | **No** | **No** | **Yes** | **Yes** | 0 |
| Small Android | **360 × 740** | 342 px | **No** | **No** | **Yes** | **Yes** | 0 |
| Tablet | **768 × 1024** | 750 px | **No** | **No** | **Yes** | **Yes** | 0 |

**CodeMirror lays out correctly at 375 px, is tap-focusable, and accepts typed text at every size.**
No overflow and no horizontal page scroll at any profile.

### The finding from the first attempt

The first run reported a viewport of **981 × 1744** on an "iPhone SE" profile. The cause was the test
page: **it had no `<meta name="viewport">`**, so mobile Chromium applied its default 980 px layout
viewport and scaled the result down.

`[CONSTRAINT]` **A missing viewport meta tag silently defeats every responsive decision underneath
it** — the editor was fine, the page was not, and nothing errored. Worth recording for `Q-G5`, because
the failure is invisible rather than broken. A second page, `web/cm-mobile.html`, was created with the
tag so earlier evidence still reproduces.

### Two measured concerns

| Observation | Why it matters |
|---|---|
| Content **font size 13 px**, line height 18.2 px | Below the 16 px convention for mobile text input, and small for a beginner reading SQL. A Phase 2 styling decision, but it is CodeMirror's default. |
| **Test-harness buttons were 21 px tall** — `before: 54×21`, `after: 43×21` | **Not a CodeMirror defect** — they are the probe's own buttons. Recorded because it demonstrates that default unstyled buttons fail the 44 px tap-target floor, which `Q-G5` and the global UI floor both require. |

## 5.2 Dependency health — and it inverts this spike's recommendation

`S6` was scored for behaviour only. The editors were later put through the `S16` bar
(`21-dependency-register.md` §3):

| | CodeMirror | Monaco |
|---|---|---|
| GitHub repositories | **All archived 2026-04-15** | Active, pushed 2026-12-04 |
| Actually maintained? | **Yes** — migrated to `code.haverbeke.berlin`; `@codemirror/view` **6.44.2 published 2026-11-26**, 263 versions | Yes — Microsoft, 266 commits, 16 people |
| Bus factor | **1** (marijnh) | **16** |
| Issue triage | **19 of 20 answered** — best in the register | **0 of 6 answered**, 912 open |
| `S16` verdict | ❌ **FAIL on the rule** (dim 3), disputed | ⚠️ **CONDITIONAL** (dim 4) |
| **`@codemirror/lang-sql`** | **Last published 2026-04-13 — ~8 months**, repo archived, no self-hosted replacement | n/a |

`[CONSTRAINT]` **The editor this spike recommends scores worse on supply-chain health than the one it
beat**, and the specific package carrying the winning feature — `@codemirror/lang-sql`, which supplies
the schema completion — **is the stalest thing in the register.**

**The recommendation in §7 does not change**, because it rests on measured behaviour: a 7.4× size
difference, a keyboard trap, and working schema completion are facts about the product a learner would
use. **The mitigation changes:** the editor must sit behind an interface, and `@codemirror/lang-sql`
must be watched — it is small and MIT, so vendoring or forking is viable if it stays unpublished.

## 6. Limitations — two of them material

1. **No screen-reader test.** NVDA and VoiceOver are not scriptable on this machine. An
   accessibility-tree role is **not** a screen-reader experience: whether the editor announces line
   numbers, diagnostics, completion items and selection changes usefully is **unknown**. Playwright's
   `page.accessibility` API is **removed in this version**, so even a tree snapshot was unavailable.
2. **No mobile test.** The hypothesis claimed CodeMirror wins on mobile behaviour. **Untested** — no
   touch device, no soft-keyboard interaction, no 375 px viewport check of either editor.
3. **Monaco was loaded via its AMD loader**, not the esbuild bundle, in the keyboard probe. Its
   keyboard behaviour should not differ, but the configurations are not byte-identical.
4. One editor per page, no split workspace. The real product mounts the editor inside a panel system,
   where focus management is harder.

## 7. Answer to `RQ-03`

**CodeMirror 6, on the measured evidence.**

| Criterion | CodeMirror 6 | Monaco |
|---|---|---|
| Brotli bundle | **0.121 MB** | 0.894 MB |
| Keyboard: Tab in / Tab out | **Clean** | **Trap by default** |
| Reaching `execute` by keyboard | **Yes** | Only after Escape |
| Schema-aware completion out of the box | **Yes** | **No** |
| Accessible name on the text box | No (fixable) | **Yes** |
| Licence | MIT | MIT |
| Screen reader | **untested** | **untested** |
| Mobile | **untested** | **untested** |

**What the recommendation gives up:** Monaco's richer editing surface — multi-file tabs, a mature
diagnostics UI, and the familiarity of being VS Code's editor. For a single-query SQL workspace at
v0.1, none of that is load-bearing. If M01/M03 later need multi-file program editing, this decision
should be **revisited, not inherited**.

## 8. What the evidence supports

| Decision | Support |
|---|---|
| `RQ-03` | **Answered: CodeMirror 6**, subject to the screen-reader and mobile gaps. |
| `S8`'s bundle budget | An editor need cost only **0.121 MB**, which matters when PGlite costs 3.66 MB. |
| `AC-MVP-22` (keyboard-only incl. execute) | **Feasible with CodeMirror. Requires explicit configuration with Monaco.** |
| `AC-MVP-23` (WCAG AA) | Partially supported. CodeMirror needs an `aria-label`; neither is screen-reader verified. |
| `S11` (held) | **This spike sharpens what `S11` must test** — not the visualisation only, but the editor's announcement behaviour. |
| `Q-G5` (three breakpoints) | **Partially supported** — CodeMirror lays out correctly at 375 / 360 / 768 px with no overflow (§5.1). Soft keyboard and real devices still unmeasured, and the 13 px default font needs a Phase 2 decision. |
| **Supply-chain risk** | **Newly raised.** `21-dependency-register.md` §3, §5 — and `@codemirror/lang-sql` is stale by ~8 months. |
