# SQL Studio — acceptance matrix against the `Q-10` quality criteria

> **See also `05-consolidated-acceptance-matrix.md`** — the same ground, restructured to give
> the original requirement, implementation, verification, evidence, status, remaining action and
> who or what closes it, for each criterion and gate, with engineering separated from human
> validation. This file remains the working record; that one is the consolidated view.

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Criteria** | The ten criteria `Q-G1`…`Q-G10` adopted by owner decision **`Q-10`**, verbatim from `docs/phase0.5/15-professional-first-release-standard.md` §3 |
| **Classification** | **PASS** · **PARTIAL** · **FAIL** · **BLOCKED** (waiting on an owner decision or a person) · **NOT VERIFIED** (no evidence either way) |
| **Evidence base** | `npm run check` — typecheck, three lints, **144 unit tests in 15 files, all passing** · `npx playwright test` — **202 passing, 2 skipped**, across 375 / 768 / 1280 · `docs/validation/01-sql-studio-technical-validation.md` for the measurements · direct code inspection where no test exists |
| **Verdict** | **SQL Studio is NOT complete**, and what remains is no longer code. **Six criteria pass, three are partial, none fails**, one is not verifiable on this hardware. What remains needs people, not commits: **a human review of each lesson** (gate `G-E`, mandatory by the `D-3` decision of 2026-12-05), **a stranger** to test the authoring guide (`Q-G8`), **one green CI run**, which needs a push (`Q-G9`), **a mid-range device** (`Q-G6`), and **the owner to say what `Q-G1`'s "ten steps" were**, since that citation resolves to nothing in the repository |

---

## 1. The matrix

| ID | Criterion, in short | Class | Evidence, and what is missing |
|---|---|---|---|
| **`Q-G1`** | The full workflow works end to end for **≥ 3 concepts** | **PARTIAL** | **The substantive clause is met.** Three distinct concepts have engine-verified `write-query` exercises: filtering (`sql-02-x2`), ordering and limiting (`sql-03-x3`), grouping and aggregation (`sql-04-x3`), each with a `referenceSql` run by the real engine — `e2e/learning.spec.ts` drives two of these end to end. **What cannot be checked:** the criterion says "all ten of Doc 08 §2.3's steps", and **no such step list exists** anywhere in the repository. `docs/phase0.5/08-ux-and-interaction.md` §2 is eight *principles*, not ten steps, and there is no §2.3. The citation is dangling, inherited from `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md:207`. **Recorded as a documentation defect**; the criterion cannot pass as written until the owner says what the ten steps are |
| **`Q-G2`** | Every error, empty and failure state **names a next action** — verified by **enumeration** | **PASS** | **Closed in this session, by the compiler rather than by a test.** `StateMessage`'s props are now a discriminated union: `next` — prose naming what to do — is **required** for the four kinds that strand a learner (`empty`, `fault`, `blocked`, `lost`) and optional for the two that do not (`loading`, `refusal`, where the next action is to wait and where nothing has failed). The change **immediately found nine dead ends** the old optional prop allowed, every one of which now names its next action. The enumeration is the type, which covers states not yet written; `e2e/acceptance.spec.ts` spot-checks two of them in the browser |
| **`Q-G3`** | **Prediction locking verified by test** | **PASS** | **Implemented in this session.** A `predict` exercise now shows an estimate field and a **Lock my prediction** control; **Check my answer is disabled until it is locked**, the input is *removed* rather than disabled once it is, and the check runs against the locked value, never against the field. Irreversibility is enforced in the **pure reducer** — a second `prediction-locked` event is ignored — so it holds without the UI. The honest half: `LessonProgress.firstExecutedAt` records when the engine first produced a result in that lesson and **survives a reload**, so a prediction locked after a run is kept but marked *"This is not being counted as a prediction"*. Tests: 5 reducer tests in `packages/progress/src/reduce.test.ts`, 4 browser tests in `e2e/acceptance.spec.ts` × 3 viewports, plus two rewritten tests in `e2e/learning.spec.ts` |
| **`Q-G4`** | **P12 non-silence**: first-run storage disclosure · explicit persistent-storage request · **proactive export prompt** | **PASS — 3 of 3** | First-run disclosure was already there. **Added in this session:** `packages/persistence/src/export.ts` and `apps/web/src/studios/sql/WorkspaceActions.tsx` give the learner **Export my queries** — a plain `.sql` file with one commented block per lesson, so it opens in any database tool, and an empty export explains itself rather than being a zero-byte download — and **Ask the browser to keep this**, which calls `navigator.storage.persist()` and reports **what the browser actually answered**, refusal included. `estimate()` is never consulted (`S7` measured it under-reporting ~400×). The loss message's promise is now true. Tests: 11 unit tests, 3 browser tests × 3 viewports, including a real file download whose contents are read and asserted |
| **`Q-G5`** | Three breakpoints behave as specified; **< 768 px states its limitation** | **PASS** | The three breakpoints are verified by the whole e2e suite running at 375 / 768 / 1280 — the two real 768-px layout defects were found and fixed that way. **Added in this session:** the single-panel layout now says so — *"This screen shows one panel at a time… a wider screen shows all three at once — nothing here is missing, but you will be switching tabs."* — rendered only below 768 px, and asserted both present at 375 and absent above it |
| **`Q-G6`** | `time-to-first-content` and `time-to-engine-ready` measured **separately**, on **real mid-range hardware** | **NOT VERIFIED** | The two numbers are now measured separately — that half is done: **148 ms** to first content, **1,907 ms** from Run to first result, cold on LAN; and on a throttled cold link **2,591 ms / 117,606 ms** (§1 of the validation doc). **But the criterion says "real mid-range hardware", and this is a developer laptop.** A 4× CPU-throttle proxy moved engine start by only 5%, and the most likely reason is that Chrome's CPU throttling did not reach the Web Worker PGlite runs in — so the proxy gives no confidence and is not offered as a substitute |
| **`Q-G7`** | **No unhandled rejection and no console error** on the ten core flows | **PASS** | **Closed in this session.** `e2e/reliability.spec.ts` names the ten flows in a `FLOWS` array, asserts the array has ten entries, and runs each in its own page with a `console` + `pageerror` recorder that must end empty. **33 tests pass** (eleven × three viewports), covering studio entry, deep link, lesson navigation, schema explorer, declining the engine, real execution, invalid SQL, plan reading, exercise answer plus reload recovery, and theme plus provenance key |
| **`Q-G8`** | **One authoring guide sufficient for a stranger to add a unit** | **PARTIAL** | **Written in this session:** `docs/content/AUTHORING-GUIDE.md` — five commands to a running app, where content lives, the four exercise kinds and when each is honest, the provenance rule, how the answer-key test re-measures your numbers against the real engine (with the advice *not* to work them out by hand), the pre-PR checklist, a troubleshooting table, and a closing section naming the five places it is most likely to fail a newcomer. **Still PARTIAL, and it cannot be otherwise:** the criterion is a *stranger succeeding*, not a document existing, and no stranger has used it. Its own status line says so |
| **`Q-G9`** | **Engines independently testable without the UI**; content CI green | **PARTIAL** | **First half: PASS, strongly.** `packages/engine-sql` is tested with no browser and no React — `pglite-engine.integration.test.ts` starts real PGlite in Node and runs real SQL, and `apps/web/src/content/answer-keys.test.ts` re-measures **every figure printed in the curriculum** against the live engine. `S18`'s domain-neutral engine contract is conformance-tested. **Second half: a pipeline now exists and has never run.** `.github/workflows/check.yml` was added in this session — typecheck, three lints, 144 unit tests, 202 browser tests on Linux, and the budget check. It cannot execute until the owner commits and pushes, **including `package-lock.json`, which is currently untracked and which `npm ci` requires.** "Content CI green" therefore remains **unproven**, and this row stays PARTIAL until a run exists to point at |
| **`Q-G10`** | A token set exists and **every** v0.1 surface uses it — no ad-hoc values | **PASS** | `scripts/lint-tokens.mjs` passes; `scripts/check-contrast.mjs` reports **165 distinct pairs passing across 2 themes × 6 studios**; `scripts/lint-provenance.mjs` confines `mintReal` to 2 permitted uses. Enforced mechanically on every `npm run check`, not asserted |

**Counts: 6 PASS · 3 PARTIAL · 0 FAIL · 1 NOT VERIFIED · 0 BLOCKED.** No criterion now fails.

## 2. The gates

| Gate | Position |
|---|---|
| **G-A · Product design** | `Q-G10` **PASS** · `Q-G5` **PASS** → **closed** |
| **G-B** | `Q-G2` **PASS** · `Q-G3` **PASS** · `Q-G4` **PASS** · `Q-G5` **PASS** · `Q-G1` **PARTIAL** on a dangling citation → **open only on a documentation question** |
| **G-E · Educational correctness** | **OPEN — and `D-3` is now settled, so it is open for a different and better-defined reason.** The owner's decision of 2026-12-05 (`docs/decisions/OWNER-DECISIONS-2026-12-05.md`) **retained** `Q-5` condition 5 and principle 11, kept human educational review **mandatory**, and **deferred `S15`/`H-6` on reviewer availability**. So: (1) **no lesson has been reviewed**, and every lesson keeps its `not reviewed yet` line; (2) review-process efficacy is recorded as **`UNVALIDATED`, not passed**, and no claim that the checklist works may be made; (3) `G-E` stays a **process** gate for now, and becomes an **efficacy** gate the moment `S15` reports. **The only thing `H-6` now waits on is two or three SQL-competent reviewers independent of authoring** — its protocol, planted-error methodology and pre-registered thresholds are prepared (`docs/content/sql-review-pack.md` §§7–9, `docs/content/H-6-SEALED-planted-errors.md`) |
| **G-G · Performance** | **Open on `Q-G6`** — the two numbers are measured separately, but not on mid-range hardware |
| **G-H · Reliability and testing** | `Q-G7` **PASS** · `Q-G9` **PARTIAL** — engines are independently testable, and a CI workflow now exists but **has never run**, so "content CI green" is still a claim without a run behind it |
| **G-I · Documentation** | **Open on `Q-G8`** — the authoring guide now exists; the criterion needs **a stranger** to use it successfully, and that is the part no amount of writing closes |

## 3. Why SQL Studio is still not complete

Three reasons, and none of them is now a missing feature:

1. **`G-E` is open: no lesson has been reviewed by a human for pedagogy.** `D-3` is settled, and it was settled in the direction that *keeps* this gate binding — human review stays mandatory, and the owner's decision says in terms that educational validation is **not** complete merely because the automated tests pass. The 144 unit tests and 202 browser tests verify that the **numbers** are right; they say nothing about whether the **teaching** is right. The brief's rule stands: no mandatory release gate may be open when the studio is called complete.
2. **`Q-G8` needs a stranger.** The guide is written; the criterion is someone who did not write Odyssey following it to a merged unit, and reporting where it failed them.
3. **`Q-G6` needs a mid-range device**, and `Q-G9` needs **one green CI run**, which needs a push — and pushing is yours, not mine.

`Q-G1`'s PARTIAL is a different kind of thing: the work is done for three concepts, and what is missing is a resolvable **citation** in the owner-review record.

## 4. What was closed in this session, with evidence

| Gap | Before | Now |
|---|---|---|
| `Q-G2` no dead ends | `action` was optional and **nine states had no next action** | **PASS** — compiler-enforced `next`, nine dead ends fixed |
| `Q-G3` prediction locking | Absent entirely | **PASS** — irreversible in the reducer, enforced in the UI, 9 new tests |
| `Q-G4` export and persistence | Disclosure only, and the copy promised an export that did not exist | **PASS** — real `.sql` export, real `persist()` request reporting the real answer |
| `Q-G5` narrow-layout limitation | Silent degradation | **PASS** — stated below 768 px, asserted present and absent |
| `Q-G7` reliability | No criterion checked anywhere | **PASS** — `e2e/reliability.spec.ts`, 33 passing tests |
| `P-2` warm-cache transfer | Assumed | **Measured** — 1.9 s warm on a 400 kbps link against 117.6 s cold |
| Slow cold start | Never measured | **117,606 ms at 400 kbps**, emulated and labelled as emulation |
| Self-hosting sizes | Three columns, no guidance | Disk 17,151,809 B · measured wire gzip 5.58 MB · **brotli not served by the shipped preview server**, and `Cache-Control: no-cache` on immutable assets |
| Cancellation limitation | Unstated | **Stated and bounded**: cancelling discards every byte; retry pays the full download |
| Database regeneration | Unexamined | **There is no stored database.** In-memory, re-seeded every visit, ~1.9 s, which removes `S7`'s eviction risk for the engine entirely |

## 5. The honest ledger of what is still unverified

- **No human has reviewed a single lesson for pedagogy.** `answer-keys.test.ts` verifies that the **numbers** are right; nothing verifies that the **teaching** is right. That is `D-3`.
- **No WAN measurement and no mid-range device measurement.** Both need hardware this machine does not have, and the CPU-throttle proxy is reported as having probably not reached the worker at all.
- **CI exists on disk and has never executed.** Every check is still, today, run by hand.
- **The authoring guide has never been tested on a stranger**, so `R18` remains unmeasured — the guide is the instrument, not the measurement.
- The initial JS bundle is **95.3 KiB gzip** against a 180 KiB budget; the on-demand engine chunks total **289.9 KiB gzip** and are disclosed before the opt-in rather than budgeted.
