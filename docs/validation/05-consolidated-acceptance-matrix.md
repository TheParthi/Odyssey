# SQL Studio — consolidated acceptance matrix

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Supersedes** | Nothing. `02-sql-studio-acceptance-matrix.md` stays as the working record; this is the single consolidated view the closure brief asked for, with the seven required fields per row |
| **Scope** | The ten criteria `Q-G1`…`Q-G10` adopted by owner decision **`Q-10`**, and the quality gates `G-A`…`G-I` |
| **Status words** | **PASS** · **PARTIAL** · **FAIL** · **BLOCKED** (waiting on a named person or decision) · **NOT VERIFIED** (no evidence either way) |
| **Snapshot** | `C:\odyssey-snapshots\2026-12-05e-final-acceptance`, archive hash `47c0e8d2…0744b`, 384 files, verified by `sha256sum -c` and by extraction |
| **Git state** | Branch `main`, HEAD `571ae82`. **178 paths** uncommitted. Nothing staged, committed or pushed |

## The one-line verdict

**SQL Studio's engineering is complete. Its acceptance is not, and the remainder is not code.**
Six criteria PASS, three are PARTIAL — two of them on things only a person can close, one on a
citation only you can resolve — and one is NOT VERIFIED for want of a device. Four gates are closed, three are open. Every open item below names exactly who
or what closes it.

---

## 1. Engineering work — finished, and verifiable by anyone with the repository

These rows need no person, no device and no push. Each command below was run on 2026-12-05 and its
real result is quoted.

### `Q-G2` — every error, empty and failure state names a next action

| Field | |
|---|---|
| **Original requirement** | Every error, empty and failure state names a next action; verified by **enumeration**, not by sampling |
| **Current implementation** | `packages/ui/src/StateMessage.tsx`: the props are a discriminated union. `next` — prose naming what to do — is **required** for the four kinds that strand a learner (`empty`, `fault`, `blocked`, `lost`) and optional for the two that do not (`loading`, `refusal`) |
| **Verification performed** | The compiler is the enumeration: `tsc --build --force` cannot succeed while any such state lacks `next`. Making it required **found nine real dead ends**, all now fixed. Two are additionally spot-checked in a browser |
| **Evidence / commands** | `npm run check` (exit 0) · `e2e/acceptance.spec.ts` Q-G2 tests · a live read of the rendered `.smsg__next` on lesson 1: *"Write a query in the editor and press Run query."* |
| **Status** | **PASS** |
| **Remaining action** | None |
| **Needs** | Nobody |

### `Q-G3` — prediction locking, verified by test

| Field | |
|---|---|
| **Original requirement** | A learner's prediction is locked before they can see the answer, and this is verified by test |
| **Current implementation** | Irreversibility lives in the **pure reducer** (`packages/progress/src/reduce.ts`): a second `prediction-locked` event is ignored, so the rule holds without the UI. The UI removes the input once locked and disables **Check my answer** until it is. `LessonProgress.firstExecutedAt` records when the engine first produced a result, so a prediction locked *after* a run is kept but labelled **"This is not being counted as a prediction."** |
| **Verification performed** | 5 reducer unit tests · 4 browser tests × 3 viewports · 2 rewritten tests in `e2e/learning.spec.ts` asserting a wrong locked prediction cannot be replaced and the input is **gone**, not merely disabled · confirmed by hand in the running app on `sql-03-order-limit` |
| **Evidence / commands** | `npx vitest run packages/progress` · `npx playwright test e2e/acceptance.spec.ts` (30 passed) · live: `Locked prediction / 7 rows / Locked before anything ran, so this one counts.` |
| **Status** | **PASS** |
| **Remaining action** | None |
| **Needs** | Nobody |

### `Q-G4` — P12 non-silence: disclosure, persistence request, export

| Field | |
|---|---|
| **Original requirement** | Three things: a first-run storage disclosure, an explicit persistent-storage request, and a **proactive export prompt** |
| **Current implementation** | `packages/persistence/src/export.ts` builds a plain `.sql` file with one commented block per lesson — it opens in any database tool, and an **empty export explains itself** rather than downloading zero bytes. `WorkspaceActions.tsx` offers **Export my queries** and **Keep this in my browser**, the latter calling `navigator.storage.persist()` and reporting **what the browser actually answered**, refusal included. `estimate()` is never consulted, because `S7` measured it under-reporting by ~400× |
| **Verification performed** | 11 unit tests · 3 browser tests × 3 viewports, including a **real download whose file contents are read and asserted** · both controls confirmed rendered in the live app |
| **Evidence / commands** | `npx vitest run packages/persistence` · `npx playwright test e2e/acceptance.spec.ts` |
| **Status** | **PASS — 3 of 3** |
| **Remaining action** | None |
| **Needs** | Nobody |

### `Q-G5` — three breakpoints, and < 768 px states its limitation

| Field | |
|---|---|
| **Original requirement** | The three breakpoints behave as specified, and the narrow layout **says** what it is not showing |
| **Current implementation** | Single-panel tabbed layout below 768 px, with a note: *"This screen shows one panel at a time… a wider screen shows all three at once — nothing here is missing, but you will be switching tabs."* |
| **Verification performed** | The **entire** e2e suite runs at 375 / 768 / 1280; that is how the two real 768-px layout defects were found and fixed. The note is asserted **present at 375 and absent above it**. Confirmed by computed style in the live app: `display: none` at 1280 |
| **Evidence / commands** | `npx playwright test` — 202 passed, 2 skipped |
| **Status** | **PASS** |
| **Remaining action** | None |
| **Needs** | Nobody |

### `Q-G7` — no unhandled rejection, no console error, on the ten core flows

| Field | |
|---|---|
| **Original requirement** | Zero unhandled rejections and zero console errors across the ten core flows |
| **Current implementation** | `e2e/reliability.spec.ts` names the ten flows in a `FLOWS` array, **asserts the array has exactly ten entries** (so the criterion cannot be quietly shrunk), and runs each in its own page with a `console` + `pageerror` recorder that must end empty |
| **Verification performed** | **33 tests pass** — eleven × three viewports. Flows: studio entry, deep link, lesson navigation, schema explorer, declining the engine, real execution, invalid SQL, plan reading, answering an exercise, reload recovery, theme and provenance key. Independently: a live session running real queries and switching every results tab produced **0 console errors and 0 warnings** |
| **Evidence / commands** | `npx playwright test e2e/reliability.spec.ts` · `browser_console_messages` → `Total messages: 0 (Errors: 0, Warnings: 0)` |
| **Status** | **PASS** |
| **Remaining action** | None |
| **Needs** | Nobody |

### `Q-G10` — a token set exists and every v0.1 surface uses it

| Field | |
|---|---|
| **Original requirement** | A design token set exists, and **every** v0.1 surface uses it — no ad-hoc values |
| **Current implementation** | Slate + Violet token set; three lint scripts enforce it mechanically on every `npm run check` |
| **Verification performed** | `lint-tokens.mjs` passes · `check-contrast.mjs` reports **165 distinct pairs passing across 2 themes × 6 studios** · `lint-provenance.mjs` confines `mintReal` to its **2 permitted uses**. One undefined token (`--c-surface-sunken`) was found this way and fixed |
| **Evidence / commands** | `npm run lint:tokens` · `npm run lint:contrast` · `npm run lint:provenance` |
| **Status** | **PASS** |
| **Remaining action** | None |
| **Needs** | Nobody |

### `Q-G9`, first half — engines independently testable without the UI

| Field | |
|---|---|
| **Original requirement** | The engines are testable **without the UI** |
| **Current implementation** | `packages/engine-sql` runs under Node with no browser and no React. `pglite-engine.integration.test.ts` starts real PGlite and runs real SQL. `apps/web/src/content/answer-keys.test.ts` **re-measures every figure printed in the curriculum** against the live engine. `S18`'s domain-neutral engine contract is conformance-tested |
| **Verification performed** | The integration subset alone: **45 tests pass**. Whole unit suite: **144 tests in 15 files** |
| **Evidence / commands** | `npx vitest run packages/engine-sql/src/pglite-engine.integration.test.ts apps/web/src/content/answer-keys.test.ts` |
| **Status** | **PASS** (this half) |
| **Remaining action** | None |
| **Needs** | Nobody |

### Also verified, outside the numbered criteria

| What | Result | Command |
|---|---|---|
| Typecheck, strict, composite | exit 0 | `npx tsc --build --force` |
| Production build | exit 0, `dist` 21 MB | `npx vite build` |
| Bundle budget | **initial JS 95.3 KiB gzip against a 180 KiB budget** | `node scripts/check-budget.mjs` |
| The application itself, in a browser | `S4` refusal live: *"No plan node produced 22,685 rows, so the FROM stage never existed as a separate step."* alongside `WHERE 18,382 derived` and `RESULT 18,382 real`; plan tab `real`; schema `curated` manifest vs `real` counted, *"agrees with the manifest"*; envelope `pglite@0.6.1 · PostgreSQL 19.0 · dataset staffing-v2 · content sql-v0.2.0 · ran on the background thread` | manual inspection against `vite preview` |
| Snapshot integrity | all **four** earlier archives match their recorded SHA-256; a fifth taken, verified, nothing deleted | `sha256sum` |

---

## 2. Human validation — cannot be closed by engineering, and has not been faked

### `G-E` — educational correctness (gate, mandatory)

| Field | |
|---|---|
| **Original requirement** | Each lesson is reviewed by a human for pedagogical soundness before it counts as reviewed. Reaffirmed, not relaxed, by the owner's **`D-3`** decision of 2026-12-05 |
| **Current implementation** | `docs/content/G-E-REVIEW-SESSION.md`: the reviewer criteria, what reviewers are given, the five lessons with **the claim in each most worth attacking**, a seven-question observation form, and the rule that `reviewedBy` moves off `null` **only** on a completed form. Every lesson still renders `not reviewed yet`, driven by data rather than by prose |
| **Verification performed** | **None, and none is claimed.** No lesson has been reviewed by any human |
| **Evidence / commands** | The observation log in `docs/content/sql-review-pack.md` §7 is **deliberately empty**. §7.2 lists the four defects found by machine and inspection, which are not a substitute |
| **Status** | **BLOCKED** |
| **Remaining action** | Run the session in `G-E-REVIEW-SESSION.md` with 1–2 reviewers. **Order matters: `H-6` must run first**, or the planted-error study burns the same people |
| **Needs** | **An independent reviewer** (the lesson author may not review their own) |

### `H-6` / `S15` — is the review checklist actually effective?

| Field | |
|---|---|
| **Original requirement** | `RQ-25`: validate that the educational review process catches real defects. `Q-5` condition 5 |
| **Current implementation** | Prepared and sealed. `sql-review-pack.md` §§8–9: reviewer criteria, a **blind** recruitment brief, the session and debrief scripts, data handling, the 1 class-A / 3 class-B / 1 class-C design, **pre-registered thresholds dated 2026-12-05**, and the reporting rule. The five planted defects live in `docs/content/H-6-SEALED-planted-errors.md`, which is **`.gitignore`d because the repository is PUBLIC** |
| **Verification performed** | **None. The experiment has not run.** Per `D-3`, review-process effectiveness is recorded as **`UNVALIDATED`, not passed** |
| **Evidence / commands** | `git add -A --dry-run \| grep -c SEALED` → **0**, re-confirmed today: the sealed file cannot reach GitHub |
| **Status** | **BLOCKED** — conditionally deferred by owner decision, with no expiry |
| **Remaining action** | Recruit **2–3 SQL-competent reviewers independent of authoring**, then execute and report the real findings. Do not weaken independence; do not reveal the planted errors |
| **Needs** | **Independent reviewers** |

### `Q-G8` — one authoring guide sufficient for a stranger

| Field | |
|---|---|
| **Original requirement** | A stranger can add a unit using the guide alone |
| **Current implementation** | `docs/content/AUTHORING-GUIDE.md` — opening with the **verified** warning that `git clone` currently yields documentation and no application; the commands; recorded cold-run timings; content layout; the four exercise kinds and when each is honest; the provenance rule; how the answer-key test re-measures your figures against the real engine; a pre-PR checklist; troubleshooting; and a section naming where the guide is most likely to fail a newcomer. **§11 is the test package**: who counts as a newcomer, what they receive, 90 minutes, **six claims under test with explicit pass conditions**, what is recorded, and the reporting rule |
| **Verification performed** | The guide's own commands were run cold and the results recorded. **No stranger has used it**, so the criterion itself is untested |
| **Evidence / commands** | §1.2 of the guide holds the recorded cold-run table |
| **Status** | **PARTIAL** — and it cannot be otherwise; a document existing is not a stranger succeeding |
| **Remaining action** | Run §11 with one newcomer. **It is blocked behind the push**: today a clone gives docs and no app, which would fail the test on step one |
| **Needs** | **A newcomer, and a GitHub push first** |

---

## 3. Blocked on a push, a device, or a decision

### `Q-G9`, second half — content CI green

| Field | |
|---|---|
| **Original requirement** | Content CI is **green** |
| **Current implementation** | `.github/workflows/check.yml`: checkout, Node 24 with npm cache, `npm ci`, `npm run check`, build, budget, `playwright install --with-deps`, the e2e suite, failure artefacts. `permissions: contents: read`, `timeout-minutes: 20`. Its header comment states it has never run |
| **Verification performed** | Every workflow step was **run locally** and passed. Linux compatibility audited: **160 relative imports, 0 case mismatches**. `reuseExistingServer` now returns `false` under CI, after a stale preview server silently served an old bundle to a passing suite during development |
| **Evidence / commands** | `docs/validation/03-ci-change-set.md` §2–3 · the change set is §4, **178 paths**, recounted today |
| **Status** | **PARTIAL.** CI is **not green**; it has never run, and will not be called green until GitHub reports a successful run |
| **Remaining action** | Commit and push the change set, **including `package-lock.json`, which is untracked today and which `npm ci` requires**. Exact commands are in §6 of the change-set document, including the guard `git diff --staged --name-only \| grep SEALED  # must print NOTHING` |
| **Needs** | **A GitHub push — yours to run.** Two things PGlite-on-Linux and `playwright install --with-deps` remain genuinely unverified until the first run |

### `Q-G6` — first content and engine ready, measured on real mid-range hardware

| Field | |
|---|---|
| **Original requirement** | `time-to-first-content` and `time-to-engine-ready` measured **separately**, on **real mid-range hardware** |
| **Current implementation** | The two are now measured and reported separately, never summed |
| **Verification performed** | Cold on LAN: **148 ms** to first content, **1,907 ms** from Run to first result. Throttled cold: **2,591 ms / 117,606 ms**. Warm-cache proof: visit 3 at 400 kbps took **1,901 ms** against visit 4 cold at **117,606 ms** — the engine bytes are evidenced by **timing, not byte counts**, because page-level CDP cannot see a Web Worker's requests |
| **Evidence / commands** | `node scripts/measure-warm-cache.mjs` · `docs/validation/01-sql-studio-technical-validation.md` §1 |
| **Status** | **NOT VERIFIED** — this is a developer laptop. A 4× CPU-throttle proxy moved engine start by only 5%, most likely because Chrome's CPU throttling never reached the worker, so **it is not offered as a substitute** |
| **Remaining action** | Follow `docs/validation/04-mid-range-device-procedure.md`: nine measurements, device/browser/OS/network recorded, results into `05-mid-range-device-results.md` |
| **Needs** | **A real device.** ₹12,000–20,000 / $150–250 class, 2–4 years old, **4 GB RAM**, Snapdragon 6-series or Dimensity 700-class, Chrome for Android, Android 12+. An emulator and a flagship are both explicitly unacceptable |

### `Q-G1` — the full workflow works end to end for ≥ 3 concepts

| Field | |
|---|---|
| **Original requirement** | As written: the full workflow works end to end for **≥ 3 concepts**, across **"all ten of Doc 08 §2.3's steps"** |
| **Current implementation** | The substantive clause is met. Three distinct concepts have engine-verified `write-query` exercises — filtering (`sql-02-x2`), ordering and limiting (`sql-03-x3`), grouping and aggregation (`sql-04-x3`) — each with a `referenceSql` executed by the real engine; `e2e/learning.spec.ts` drives two of them end to end |
| **Verification performed** | **The citation was traced and it resolves to nothing.** Origin: `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md:207`. Four negative checks, including `git show 05c95b2:…` and `git show 08f76d8:…`, prove `docs/phase0.5/08-ux-and-interaction.md` **never had a §2.3** in any committed version; its §2 is eight *principles*, not ten steps. The real step lists are in `docs/phase0/02-personas-and-journeys.md` §2 — **J1 = 8 steps, J2 = 7 steps**. "Ten" most likely leaked from §F.3's ten criteria or `Q-G7`'s ten core flows |
| **Evidence / commands** | `docs/decisions/Q-G1-CITATION-CORRECTION.md` — §2 the negative checks, §3 the real lists, §6 the honest score under the recommended reading |
| **Status** | **PARTIAL — on a documentation defect, not on missing work.** The criterion cannot pass as written because what it cites does not exist. Nothing was invented to fill it and the criterion was not weakened |
| **Remaining action** | **Owner decides** between: **(A)** re-cite `J1`/`J2` — recommended, and *stricter*: honest score **J1 7/8** (step 5 "opens the pipeline view" is PARTIAL **by approved design**, per `S4`/`ADR-0008` §5) and **J2 3/7**, because **no join lesson exists**, so reaching PASS requires authoring a join unit; **(B)** drop the step count and keep the ≥ 3 concepts clause; **(C)** supply the ten steps you meant |
| **Needs** | **You** — one decision. Nothing else is blocked behind it |

---

## 4. The gates

| Gate | Status | What closes it | Needs |
|---|---|---|---|
| **G-A · Product design** | **CLOSED** | `Q-G10` PASS · `Q-G5` PASS | — |
| **G-B · Interaction** | **OPEN on a documentation question only** | `Q-G2` `Q-G3` `Q-G4` `Q-G5` all PASS; `Q-G1` PARTIAL on the dangling citation | **You** — the `Q-G1` decision |
| **G-E · Educational correctness** | **OPEN — mandatory** | A human review of each of the five lessons. `D-3` is settled **in the direction that keeps this binding**: review stays mandatory and efficacy is `UNVALIDATED`, not passed. `G-E` is a **process** gate today and becomes an **efficacy** gate the moment `S15` reports | **Independent reviewers**, after `H-6` |
| **G-G · Performance** | **OPEN** | `Q-G6` on mid-range hardware | **A real device** |
| **G-H · Reliability and testing** | **OPEN** | `Q-G7` PASS; `Q-G9` PARTIAL — engines are independently testable, CI exists and **has never run** | **A GitHub push** |
| **G-I · Documentation** | **OPEN** | `Q-G8` — the guide exists; a stranger must succeed with it | **A newcomer, after the push** |

**Counts across the ten criteria: 6 PASS · 3 PARTIAL · 0 FAIL · 1 NOT VERIFIED · 0 BLOCKED.**
`Q-G9` appears in two places above because its two halves have different statuses — the engine half
passes, the CI half does not — but it counts once, as PARTIAL. `G-E` and `H-6` are gate-level and
BLOCKED on people, not criteria. No status here was reached by lowering a bar.

---

## 5. What one action unblocks the most

**The push.** It is the only item that unblocks two things at once: `Q-G9` cannot be green without a
CI run, and `Q-G8` cannot even begin, because today a clone of the public repository gives
documentation and no application — the newcomer test would fail on step one, for a reason that has
nothing to do with the guide.

Order, if you want the shortest path to a closed studio:

1. **Push** — unblocks `Q-G9` (then wait for GitHub to report green) and makes `Q-G8` possible.
2. **Decide `Q-G1`** — one choice between three options, no work behind it unless you pick (A), which asks for a join unit.
3. **`H-6`, then `G-E`** — in that order, with reviewers who did not write the lessons.
4. **`Q-G6`** — whenever a mid-range Android phone is to hand.

## 6. What this document does not claim

- **No lesson has been reviewed by a human.** The 144 unit tests and 202 browser tests verify the **numbers**; nothing yet verifies the **teaching**.
- **CI is not green.** It has never executed. Every check above was run by hand on one Windows laptop.
- **The review checklist is not known to be effective.** `UNVALIDATED`, per `D-3`, and it stays that way until `S15` reports real findings.
- **Nothing has been committed or pushed**, and no planted error has been revealed.

---

## 7. Data Structures Studio — deliberately not started

The brief's condition is that DSA Studio stays unstarted until the mandatory gates are satisfied.
**They are not.** `G-E` is mandatory and open; `G-H` and `G-I` are open on a push and a newcomer.
So no DSA work was begun, and **no implementation handoff was written** — writing one now would be
planning work the gates have not authorised.

Verified state today: `dsa` exists in `apps/web/src/studios/registry.ts` as
`status: 'planned'` — one row in the pre-existing six-studio home grid, which was there before this
brief. There is **no DSA route, no page, no content directory, no engine package and no placeholder**.
`ls apps/web/src/studios/` returns `registry.ts` and `sql`, nothing else.

The handoff becomes due when `G-E`, `G-H` and `G-I` close. It is not due now.
