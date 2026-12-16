# SQL Studio — the missing DDL/DML step, found and built

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Why this exists** | The owner asked for the product to be finished before publication. Checking what "finished" meant against the module scope turned up something the lessons had never taught, and no record mentioned |
| **Outcome** | Two lessons, a writable workspace, state-based marking, 43 new unit tests, one new browser spec. SQL now teaches writing data as well as reading it. **Whether that was v0.1 scope is a documentation conflict, recorded in §1, not resolved** |

---

## 1. The finding — and a correction to how it was first stated

Writing data — INSERT, UPDATE, DELETE, CREATE TABLE — is in `M04`'s module scope
(`docs/phase0.5/02-module-architecture.md` §3, *Functional scope*: *fundamentals → DDL/DML →
joins → …*). **The seven SQL lessons taught none of it**, and the engine actively prevented it:
`assertReadOnly` in `pglite-engine.ts` refused any statement starting with INSERT, UPDATE, DELETE
or CREATE. No record said so — `16` §4.2 lists every deliberately untaken scope item and this was
not among them, and no validation record contained the string `DDL`.

**Whether it was v0.1 scope is a conflict between two documents, not a settled fact.** This record
first said the step was owner-approved for v0.1 and missing. Checking the source showed that is
not what the owner approved:

| Document | What it says v0.1 SQL covers |
|---|---|
| `02-module-architecture.md` §3, M04, *v0.1 curriculum* row | `[OWNER-APPROVED Q-11]` ~12 units only: fundamentals → **DDL/DML (minimal)** → joins → aggregation/grouping |
| `10-mvp-and-roadmap.md` §5.1 — the document that records `Q-11` itself, and is named elsewhere as *the sole statement of committed scope* | fundamentals → joins → grouping, ending at the duplicate-row join. **No DDL/DML** |

Document 02 added *DDL/DML (minimal)* when transcribing `Q-11`; document 10 does not have it.
So these two lessons are **a scope addition within `M04`'s module scope, made under the owner's
instruction of 2026-12-06 to complete the product before publishing** — not the closing of an
approved v0.1 gap. The conflict between 02 and 10 is recorded here and **not resolved**: which one
is right is the owner's to say, and neither document has been edited to agree with the other.

## 2. Why the refusal was right, and what was built instead of removing it

The refusal's own comment gives the reason: `staffing-v2` is generated deterministically and
every answer key in lessons 1–7 is measured against it, so **one stray UPDATE would silently
invalidate every later exercise in the session.** That reason still holds. So the rule stays and
a second dataset is added beside it.

| Piece | What it does | File |
|---|---|---|
| **`scratch-v1`** | One table, `signups`, eight rows written out literally. Three cohorts of uneven size, two mentors, three NULL mentors — because the first UPDATE exercise has to be able to say *only the ones with none* | `packages/engine-sql/src/scratch.ts` |
| **Writes confined by construction** | Writes are permitted only when the active dataset is `scratch-v1`. Its `search_path` is `scratch` — **`public` is not on it**, so `employees` does not resolve. A schema-qualified name is refused before PostgreSQL sees it. Transaction control, `SET`, `COPY`, `GRANT` and `DROP SCHEMA` are refused with a reason each | `scratch.ts`, `pglite-engine.ts` |
| **Changed-row count** | PostgreSQL's `affectedRows`, carried across the worker boundary into `metrics.affectedRows` and onto the screen as *N rows changed*, separately from rows returned. **Decided by the statement, not the driver** — PGlite reports `0` for a SELECT too, and *0 rows changed* under every read would be false. A test caught that on its first run | `pglite-engine.ts`, `pglite.worker.ts`, `ResultsPanel.tsx` |
| **Executed once** | No plan is requested for a changing statement, because `EXPLAIN ANALYZE` would execute it a second time. The timeline and the Plan tab both state that, instead of an empty panel | `pglite-engine.ts`, `PlanView.tsx` |
| **The envelope stays honest** | After the first change, the envelope's dataset hash reads `scratch-v1+scratch-v1.seed.1+modified-since-seed` rather than naming a seed the rows no longer match | `pglite-engine.ts` |
| **`resetScratch()`** | Drops and rebuilds the schema — not `delete from` — so a table the learner created does not survive into the next check | `pglite-engine.ts` |
| **State-based marking** | A write exercise carries `probeSql`. Checking it: reset → reference statement → read the table; reset → learner's statement → read the table; compare the two readings. Marked on what the statement *did*, not on what it returned, and both were executed. One statement per check — a second after a semicolon is a stated fail, not a silent drop | `verify.ts`, `contracts/curriculum.ts` |
| **The schema pane** | Shows the workspace while a write lesson is open, and says the counts are from when it was built — after the learner's own statements, `select count(*)` is what describes it | `SchemaExplorer.tsx` |

## 3. The lessons

| Lesson | Exercises | What it teaches that the reads could not |
|---|---|---|
| `sql-08-insert` · *Adding rows* | 5 — choice, predict, write (two-row INSERT), choice, explain | That a table is also a set of rules; that a refused statement changes **nothing**, including the good rows in a multi-row INSERT; that an omitted nullable column is NULL, not `''`; that `'null'` in quotes is text |
| `sql-09-update-delete` · *Changing and removing rows* | 5 — predict, write (targeted UPDATE), choice, write (DELETE), explain | That a missing WHERE changes every row **without a warning**; that `= null` changes **none** without an error; that the changed-row count is the first thing to read |

Both close the way every other SQL lesson closes: *a database checks that a statement is legal,
not that it is what you meant* — from the write side, where the cost of the gap is the data.

**Placement, recorded rather than silent.** Document 02 lists DDL/DML second; these are lessons 8 and
9. Moving them would renumber lessons 3–7 for every learner with saved progress, and nothing in
them depends on a join. Unit `sql-u4`, *Changing data*.

**Every number is re-measured on every test run** — engine facts by
`scratch.integration.test.ts` (27 tests), the lessons' own sentences by a new block in
`answer-keys.test.ts`, including every wrong route an explanation names being executed and
shown to fail.

## 4. Verification

| Command | Result |
|---|---|
| `npx vitest run packages/engine-sql/src/scratch.integration.test.ts` | **27 passed** against real PGlite. First run: 26/27 — the `affectedRows` defect in §2, fixed |
| `npx vitest run apps/web/src/content/answer-keys.test.ts` | **70 passed** |
| `npm run check` | **exit 0** — 2 typechecks, 5 lints, **722 tests in 37 files** (was 679 in 36) |
| `npm run build` | **exit 0** — initial JS **74.6 KiB** (unchanged); on demand **457.0 KiB** (was 450.1) |
| `npx playwright test` new + affected specs | **87 passed** — `changing-data.spec.ts` (8 tests × 3 viewports), `dashboard`, `learning` |
| Full `npx playwright test` | **exit 0 — 907 passed, 14 skipped, 0 failed, 6.6 min** (921 slots: 891 + 24 new + 6 new axe scans), against the production build, retries unset |
| Looked at | Lesson 8 at 1280 after a real INSERT (*1 row changed. Nothing was returned*, workspace schema note, *8 of 9*); the curriculum outline at 375 with the fourth unit. **Found and fixed:** `*italics*` render as literal asterisks in lesson prose and `**bold**` in exercise text — both removed from the new lessons. No console errors; no horizontal overflow at 375 |

## 5. What this does not do

- **Transactions are not taught**, and BEGIN/COMMIT/ROLLBACK are refused in the workspace with
  that reason given. They are in `M04`'s v0.15 scope.
- **Constraints stop at primary keys and NOT NULL.** No foreign keys, CHECK, UNIQUE or defaults
  are taught, though `CREATE TABLE` with them runs.
- **No human has reviewed either lesson.** `G-E` is now 39 lessons; both have attack notes in
  `G-E-REVIEW-SESSION.md` §4.1 and are assigned to block B1 in `20` §2.1.
- **`H-6` is unaffected.** Its sealed instrument covers the lessons it was built on; nothing in it
  was opened or changed.

## 6. What changes for publication

The working tree grew by these changes, so `22-publication-plan.md` §3's path lists were
regenerated after this record was written, and the 2026-12-06d snapshot no longer matches the
tree. Neither was committed, pushed or tagged.
