# The completion sprint — what was built, what was found, what is still blocked

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Scope** | The final completion sprint: `M10`'s initial projects, cross-studio integration (Phase 8), the four named gaps, production readiness (Phase 9), curriculum review instruments, the remaining engineering acceptance criteria, the external-validation pack and the owner-decision appendix |
| **Repository** | `E:\odyssey`, branch `main`, HEAD `6645708`, **identical to `origin/main`** |
| **Published state** | **Nothing was committed and nothing was pushed.** The work is in the working tree. §8 is the commit grouping, prepared and waiting for authorisation |
| **What this document is not** | It is not a claim that the product is validated. Five external dependencies are open and need people or hardware; §7 names them and nothing here closes one |

---

## 1. Resumed state, verified rather than assumed

Checked at the start of the sprint, because a report is not evidence:

| Claim in the previous report | How it was checked | Result |
|---|---|---|
| Branch `main`, HEAD `6645708`, clean against `origin` | `git rev-parse`, `git status` | Confirmed |
| Six studios implemented | Each curriculum module loaded and counted from source | Confirmed: **37 lessons, 100 exercises** across six studios |
| Unit suite green | `npx vitest run` | Confirmed, and then grew: 551 → **673** |
| Production build inside budget | `npm run build` | Confirmed: **74.4 KiB** gzip initial JS against a 180 KiB budget |
| The published commit is buildable by a stranger | **Fresh clone** of `https://github.com/TheParthi/Odyssey.git`, `npm ci`, `npm run check`, `npm run build` | Confirmed on commit `6645708`: install 13.8 s, 0 vulnerabilities, **144 tests pass**, build green at 95.2 KiB |

Two claims in the previous report did **not** survive checking, and both were configuration
defects rather than reporting errors — see §4.

---

## 2. `M10` — the Project Engineering Lab

Three projects are implemented to the full twelve-part workflow; seven remain planned behind the
evaluation gate, which is unchanged and still gates project four.

| # | Project | Engine | What the learner actually runs |
|---|---|---|---|
| 1 | Task tracker | `ody@1` | Their own program, against cases |
| 2 | Library reporting tool | `odyssey-sql@1` + PGlite | Real SQL against a **second** PostgreSQL dataset, `library-v1` |
| 3 | A small HTTP API | `odyssey-http@1` | Their own `handle(request)`, held to HTTP's rules over a request sequence |

**Two engine capabilities were built rather than designed around**, because projects 2 and 3 were
not honestly implementable without them:

- **Auxiliary datasets** (`packages/engine-sql`). A second dataset seeded into its own PostgreSQL
  schema beside the primary one and selected per query with `search_path`, with its own id and
  hash in the reproducibility envelope. The primary dataset still cannot be swapped.
- **An HTTP semantics engine** (`packages/engine-http`, new). The learner's `handle(request)` runs
  in the Ody interpreter and is judged against HTTP's rules — status ranges, 204 carrying no body,
  a body that is data — with state persisting across a request sequence because the whole
  sequence runs in one interpreter run. **There is no socket, no port and no transport**, and the
  request line and headers are labelled `derived` accordingly.

Every figure these projects quote was measured against the real engine before it was written into
content, and `apps/web/src/content/project-answer-keys.test.ts` re-measures all of it on every
run — including that each injected defect **runs and is wrong** by exactly the amount its symptom
describes, and that each change request genuinely breaks the milestone it is supposed to break.
The library dataset's seed was rewritten three times because the first two produced degenerate
loan distributions; the arithmetic and the reason are in `packages/engine-sql/src/library.ts`.

Learner work is persistent and exportable: project code and the decision journal are stored per
project and milestone, restored on return, and included in the dashboard's export.

---

## 3. Cross-studio integration, and the engineering criteria

`e2e/integration.spec.ts` is Phase 8: the six studios driven **together** in one session — a new
learner's journey, a returning learner's, and a learner completing a project — covering
navigation, curriculum loading, execution, provenance, progress, reload and recovery, export and
deletion, dashboard accuracy, refusal behaviour, shared UI, keyboard, offline, worker lifecycle
and cross-studio isolation.

**`Q-G1`'s last engineering gap is closed.** `J2` step 3 asked the product to *show* a join
fanning out, and until now the spine showed each stage's size but never the relationship between
two of them — `Hash 4,537` then `Hash Join 13,611` is a fan-out only to a reader who already
knows to divide.

| | |
|---|---|
| **What changed** | The stage ladder emits one stage per **join prefix** (`FROM departments d`, then `JOIN budgets`), each prefix countable; the spine draws the preceding stage's cardinality as a dashed inlet behind the bar, so the bar visibly overruns it; and the row says *"3.00x the 4,537 rows that reached it — 9,074 more came out than went in (derived)"* |
| **What did not change** | S4's rule. A stage is still shown **only** if a plan node reports exactly its row count, so no invented stage can appear; one that cannot be corroborated is drawn as a lacuna, as before |
| **Where it refuses to split** | Comma joins, `cross`/`natural`/`using` joins, and any FROM clause containing parentheses. A wrong split could reconcile with some plan node by coincidence and would then be shown as evidence |
| **Verified** | In a real browser on both queries: broken → `FROM 4,537` then `JOIN budgets 13,611` marked as grown; repaired → **no stage marked as grown at all**, which is step 6's own wording, *the fan-out disappears from the visualisation* |
| **Still partial** | `J2` step 2, deliberately. For a freely typed query the product holds no expectation, and manufacturing one to score a criterion is the one thing this codebase refuses to do. `Q-G1` is recorded at **6 of 7**, PARTIAL, not reclassified |

---

## 4. The four named gaps, and the defects found closing them

### 4.1 Unvalidated local storage

`packages/persistence/src/local.ts` is new: every read of `localStorage` now goes through a
decoder that returns `absent`, `ok`, `malformed` or `unavailable`, and the progress record is
validated field by field with a migration path for an older version and a refusal for a newer
one. `e2e/storage-corruption.spec.ts` drives the product with truncated JSON, wrong types, a
future version, a quota failure and storage disabled entirely. **Nothing crashes, and every bad
state says which one it is** rather than silently starting over.

### 4.2 Dependency and supply-chain integrity

`scripts/check-deps.mjs` is new and runs in the gate: pinned versions, a lockfile that agrees
with `package.json`, an integrity hash on every package, no install scripts, and advisories.
`docs/DEPENDENCIES.md` records the update policy. One real finding: `@electric-sql/pglite` was
carried as `^0.6.1` while the reproducibility envelope prints `pglite@0.6.1` as a statement about
what executed. It is now pinned, because the envelope is a claim.

### 4.3 Worker lifecycle

`e2e/lifecycle.spec.ts` drives repeated navigation, engine creation and destruction, cancellation
and cleanup. The dashboard gained a **"What is running"** panel — workers and engines counted in
memory — because the defect below could not have been seen from outside.

### 4.4 Per-lesson review notes, and the coverage matrix

Both are **generated from the curriculum** by `scripts/review-notes.mjs`, so neither can drift
from what a learner reads:

- `docs/content/review-notes.md` — per lesson: objective, prose blocks, the numbers the prose
  claims, every exercise and **how it is marked** (executed by an engine, machine-compared, or
  self-marked), and four questions with an empty verdict column.
- `docs/validation/19-curriculum-coverage-matrix.md` — every objective mapped to its lesson,
  exercises, marking and evidence, with four checks run at generation time.

**No lesson is marked reviewed.** Every `reviewedBy` is `null`, every lesson says *not reviewed
yet* on the page, and both documents say in their first lines that author review is not
independent validation.

### 4.5 The defects found while closing the gaps — none of them named in the brief

| Defect | Why it mattered | Found by |
|---|---|---|
| A new PGlite engine started on **every** return to a studio | A second real PostgreSQL per visit, invisible from outside | Instrumenting the worker lifecycle |
| "Delete everything stored" deleted **only** the progress record | The product claimed to delete everything and did not. The export was short by the same things | Writing a test that put a key from every part of the product into storage |
| The Programming Studio silently discarded learner code | Only visible by walking two studios in one session, which is what Phase 8 is for | `integration.spec.ts` |
| `snap`'s depth cap flattened nested data to `…` | Made HTTP responses look like a handler had returned a function | Building the HTTP engine against real cases |
| `verifyWriteQuery` hard-coded `datasetId = 'staffing-v2'` | Would have verified library answers against staffing data | Reading the code before reusing it |
| `environmentMatchGlobs` is **ignored by Vitest 5** | **No app test had ever had a DOM.** A dead config line that looked like it worked | The first test to touch `localStorage` |
| `check-budget.mjs` could not see a sub-path build | Reported "no entry scripts — the check would be vacuous"; it was right that it was vacuous and wrong about why | Building with `ODYSSEY_BASE` set |

---

## 5. Production readiness

| Item | State |
|---|---|
| **Production build tested locally** | The **entire** Playwright suite already runs against `npm run build` output served by `vite preview` — there is no dev-server-only test path. §7 has the runs |
| **The boot fallback** | New. `index.html` carries an inline fallback and a `<noscript>`, revealed by a watchdog if the bundle never loads or throws before React mounts. Previously that case was a white page. `e2e/boot.spec.ts` blocks the entry module and asserts the message, the reassurance and the action |
| **Root error boundary** | New. `AppBoundary` catches a tree that throws *while rendering*, which React answers by unmounting everything. It says the saved work is intact, offers exactly one action, and offers nothing destructive |
| **Sub-path hosting** | Now one build-time variable, `ODYSSEY_BASE`, instead of an instruction to edit `vite.config.ts`. **Verified** by building with `/Odyssey/` and loading it from that path in Chromium: index renders, a lesson opens, console clean |
| **Deployment configuration** | `.github/workflows/pages.yml`, **manual-dispatch only**. A push never triggers it and it does nothing until the owner enables Pages. **No deployment of Odyssey exists anywhere** |
| **Fresh-clone installation** | Done twice: the published commit from GitHub (§1), and the **release candidate** — the working tree copied into a clean directory, `npm ci` from the lockfile in 12.1 s, 0 vulnerabilities, `npm run check` and `npm run build` green |
| **Self-hosting from a clean environment** | The documented commands were run in the clean copy. What has **not** happened is a stranger following them: that is `Q-G8` |
| **Privacy and data handling** | `docs/PRIVACY.md`, new: every key stored, what is not stored, how to export and delete, what a host does and does not receive, and the evidence for each claim. Every `http(s)` URL in the built output was extracted: four XML namespaces and one link to React's error docs inside a string. No analytics, no CDN, no font host |
| **Observability** | Deliberately none in production, and now written down rather than implied. The diagnostics panel counts in memory and resets on reload |
| **Upgrade and migration** | Replacing static files; progress survives because it is keyed by origin, and an unreadable or future-versioned record is now a named state with a migration path |
| **Release packaging** | `apps/web/dist/` and nothing else. No container, by the reasoning in `DEPLOYMENT.md` §6 |

---

## 6. The instruments prepared for people

| Document | What it is |
|---|---|
| `docs/validation/20-external-validation-execution-pack.md` | The five external validations as **one coordinated release exercise**: five roles with headcounts, the one ordering constraint, all 37 lessons assigned into six blocks, the session protocol minute by minute, every form, pass/fail per gate taken from the existing instruments rather than invented, and the privacy, payment and safety rules |
| `docs/content/review-notes.md` | The per-lesson reviewer pack, generated |
| `docs/decisions/OWNER-DECISION-REGISTER.md` (appendix) | For each of the four owner decisions, the exact file-by-file change its recommended answer implies. The register already held the recommendations; what was missing was what carrying one out costs |

**`docs/content/H-6-SEALED-planted-errors.md` remains untracked and gitignored** (`.gitignore:14`)
and is in no public repository.

---

## 7. Verification — the commands, and what they actually returned

Every row is a command run on 2026-12-06 on this machine, with its real output. Nothing was
retried to make it pass, no timeout was raised, and no test was skipped to get a green line.

| Command | Result |
|---|---|
| `npm run typecheck` | exit 0 |
| `npm run typecheck:e2e` | exit 0 |
| `npm run lint:tokens` | `no hard-coded visual values outside tokens.css` |
| `npm run lint:provenance` | `mintReal confined; 4 permitted use(s)` |
| `npm run lint:timeouts` | `every assertion budget fits inside its 150000ms test` |
| `npm run lint:contrast` | `165 distinct pairs pass across 2 themes x 6 studios` |
| `npm run lint:deps` (online) | 16 direct dependencies pinned · 149 locked packages carry an integrity hash · no install or postinstall script · `npm audit: 0 info, 0 low, 0 moderate, 0 high, 0 critical` |
| `npm run check` | **exit 0** — the whole gate, including **673 unit tests in 35 files** |
| `npm run build` | exit 0 · **initial JS 74.4 KiB gzip** against a 180 KiB budget · 449.6 KiB on demand, disclosed before opt-in |
| `ODYSSEY_BASE=/Odyssey/ npm run build` | exit 0, and the built output loads correctly when served from that sub-path |
| `npm audit` / `npm audit --omit=dev` | `found 0 vulnerabilities`, both |
| **Full Playwright suite, run 1** | **877 passed, 14 skipped, 0 failed** — 6.1 min |
| **Full Playwright suite, run 2** | **877 passed, 14 skipped, 0 failed** — 7.6 min |

**The suite runs against the production build**, not a dev server: `playwright.config.ts` builds
and serves `apps/web/dist` with `vite preview` before the first test. So "production-mode browser
tests" and "the full suite" are the same 877 tests, at 375 / 768 / 1280, with `retries` unset so
nothing passes on a second attempt. The 14 skips are layout-specific tests, each skipped on the
viewports it does not apply to.

Accessibility: **43 axe-core scans** — 42 in `e2e/accessibility.spec.ts` plus one in
`e2e/boot.spec.ts` — across six studios, the studio index, the rail, the
provenance dialog, the progress dashboard in three states, the project lab in four, and — new
this sprint — **the boot fallback**, which is inline HTML outside the design system and outside
the token lint, and is therefore exactly the screen that could have failed contrast unnoticed.
Nothing disabled; conformance target `wcag2a + wcag2aa + wcag21a + wcag21aa`.

### 7.1 A discarded run, and why it is named here rather than omitted

A full run earlier the same day reported **865 passed, 6 failed** and took **2.0 hours** instead
of six minutes. It was run **concurrently with builds, a second preview server, vitest and node
scripts** on the same machine, and all six failures are 150 s test timeouts, an `axe.analyze`
that never returned, and `page.reload: net::ERR_ABORTED` — the memory-and-load shape
`playwright.config.ts` documents at length, in which a browser is killed or stops answering.

It is recorded because a discarded run that nobody mentions is indistinguishable from a run that
never happened. **It was not counted, not retried into a pass, and not used as evidence**; the
two runs in the table above were run with the machine otherwise idle, which is the only condition
under which this suite's result means anything.

### 7.2 What the green runs do not establish

- That any lesson teaches well. That is `G-E`, and it is open for all 37.
- That the product is fast on a mid-range device. `Q-G6` needs the device.
- That a stranger can author a unit. `Q-G8` needs the stranger.
- That the accessible equivalent conveys what the diagram conveys. `AC-MVP-24` (i) needs a
  screen-reader user.
- That review *finds* planted defects. `H-6` needs blinded reviewers.

---

## 8. Git state, and the proposed commits

| | |
|---|---|
| **Branch / HEAD** | `main` / `6645708`, **0 ahead, 0 behind `origin/main`** |
| **Index** | **Empty.** Nothing staged |
| **Commits made this sprint** | **None** |
| **Pushes** | **None** |
| **History** | Unchanged. No amend, no rebase, no force-push, no branch deleted, no snapshot removed |
| **Working tree** | **225 changed paths** — 64 modified, 161 new, 0 deleted. Tracked diff `64 files changed, 2796 insertions(+), 333 deletions(-)`. **As of the release finalisation later the same day: 237 paths** — 66 modified, 171 new, 0 deleted; the current lists are in [`22-publication-plan.md`](22-publication-plan.md) §3 |
| **The seal** | `docs/content/H-6-SEALED-planted-errors.md` is untracked and ignored. `git check-ignore -v` names `.gitignore:14`; `git ls-files --error-unmatch` on it **fails**, as it must |

**The seven proposed commits, path by path, are in
[`08-uncommitted-change-set.md`](08-uncommitted-change-set.md) Group J**, generated from
`git status` rather than typed out:

| # | Commit | Paths |
|---|---|---|
| 1 | Engines and contracts | 19 |
| 2 | Local storage: validation at every read boundary | 9 |
| 3 | Curriculum and project content | 18 |
| 4 | The six studios and the app shell | 36 |
| 5 | Build, tooling and CI | 16 |
| 6 | Browser tests | 20 |
| 7 | Documentation, decisions and validation records | 38 |

(Counts are paths as `git status --porcelain` reports them, which lists an untracked directory as
one path; counted file by file the total was 225 at this point in the day.)

**Superseded by [`22-publication-plan.md`](22-publication-plan.md)**, written after the
documentation audit: same seven groups, same order, regenerated file by file — 61 / 13 / 18 / 62 /
13 / 20 / 50, totalling **237** — with the exact commands and the pre-commit checks.

**Nothing will be committed or pushed without explicit authorisation.** Two of the seven touch
the public repository's visible surface in ways that interact with an open owner decision: commit
5 adds `.github/workflows/pages.yml`, and commit 7 adds documents that describe the licence
question as open. Neither acts on its own.

**Updated later the same day:** `D-A` was decided — Odyssey is **proprietary, all rights reserved,
both repositories private** ([`../decisions/ADR-0016-proprietary-all-rights-reserved.md`](../decisions/ADR-0016-proprietary-all-rights-reserved.md)),
and `D-B`, `D-C` and `D-D` were closed with and after it. Commit 7 now also carries
`COPYRIGHT.md`, `ADR-0016` and the corrections that decision required; commit 5's `pages.yml` is
unlikely to be the deployment route, because Pages from a private repository needs a paid plan.
The current lists are in [`22-publication-plan.md`](22-publication-plan.md) §3.
