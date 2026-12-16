# Work queue and progress ledger — started 2026-12-07

The owner's briefs arrived one after another during the DSA work. They are a **sequential queue**:
each one starts only when the one before it is finished, validated and stable. Nothing here has
been committed, pushed or tagged; that needs separate explicit authorization.

## Queue

| # | Workstream | Brief received | Source material saved in the repo | Status |
|---|---|---|---|---|
| 1 | DSA Studio — full problem bank and real interactive algorithm visualization | 2026-12-06 | `apps/web/src/content/dsa-bank/source/a2z.raw.txt`, `tuf.raw.txt` (pdftotext of the two uploaded PDFs) | **first stage done 2026-12-07**: 21 running problems, 1,499 catalogued only, regression green; expansion and source research remain (see 27) |
| 2 | SQL Studio — curriculum, sourced problem bank, real execution, visualization, experiments, debugging | 2026-12-07 | `apps/web/src/content/sql-bank/source/combined-sql-checklist.transcribed.txt` — 377 rows, transcribed by hand from the PDF as shown in the conversation (no file on disk) | **first release built and machine-verified 2026-12-07**: 56 of 56 first-release workspaces, 12 lessons (areas 1–14 all have one), source cross-check of 415 references (305 index matches, 0 source-verified), `npm run check` green (1,676 unit tests), full Playwright 1,183 passed / 0 failed / 14 skipped; human educational review and source verification pending; next: the remaining 321 entries per the owner decision below (see 28, 29) |
| 3 | System Design Studio — 150 problems + 18 interview prompts, curriculum, designer, simulations | 2026-12-07 | `apps/web/src/content/sysdesign-bank/source/system-design-checklist.transcribed.txt` — 150 + 18 rows, transcribed by hand from the PDF as shown in the conversation | queued |
| 4 | Global IDE, compiler and execution platform (Java, Python, C, C++, JavaScript) — research first, then Programming Studio, then DSA/LLD/Projects | 2026-12-07 | — | queued; the brief says it must not interrupt 1 and 2, and must come before the final UI design pass |
| 5 | LLD Studio — curriculum A–F, problem bank (beginner / intermediate / advanced), interactive UML designer, design validation engine, code generation, real execution and tests, refactoring lab, requirement-change exercises | 2026-12-07 | — (no source file; the brief names the starting problem list itself) | queued; starts only after 4 is integrated and validated |

Also standing, from 2026-12-07: the **global line-by-line explanation standard** (what, why, how,
why this approach, alternatives and trade-offs, when to use) for every meaningful line of code in
every studio. Applied from the start in workstream 1; the older lessons in the other studios still
have to be brought up to it — listed as remaining work, not done.

### Counts checked on the transcriptions (against each PDF's own printed totals)

- SQL: 377 rows numbered 1–377 with no gaps; 91 rows carry a TUF id and 324 carry an LC id; 38 carry both. These match the PDF header (91 / 324 / 38 merged).
- System Design: 150 implementation rows, ids 1–150 with no gaps (the source's section order is not numeric); difficulty 18 / 105 / 27; 61 Premium; every section holds the number its heading declares; 18 interview prompts.

## Owner decision, 2026-12-07 — scope is every supplied problem

Given by the owner directly in the SQL session on 2026-12-07 (also relayed earlier by the
read-only helper session; the direct confirmation is the authority):

- Once the 56 first-release SQL problems are finished and verified, build **all** the problems
  the owner supplied, in this order: all 377 SQL, then all DSA (~1,481), then System Design
  (150 + 18), then LLD (34). Later SQL areas add the lessons they need (subqueries, CTEs, window
  functions and so on).
- Sources: the owner logs in to LeetCode and TakeUForward personally in their own Chrome; Odyssey
  opens each problem page there at a human pace (about 50 pages, then a 2–3 minute pause, one tab)
  and records facts only — title, URL, difficulty, premium flag, topic tags, and a short note in
  Odyssey's own words. Each entry is then marked "source-verified (opened in owner's browser, date)".
  The password is never typed, read, stored or asked for. A captcha, block, rate limit or logout
  stops the work and is reported.
- Locked problems: accepted from a free public source only when it is truly the same problem
  (same tables, columns, rules and expected output), marked "verified via alternate source (site,
  URL, date)" and still credited to the original; otherwise "locked – no verified free source",
  kept visible, and not built from the title.
- Every problem credits and links its original source; Odyssey writes its own statements,
  datasets, explanations and solutions and never copies a site's statement, examples or editorial.
- Unchanged: no commit, push, tag or deploy without separate explicit authorization.

## Ledger — workstream 1 (DSA)

| Step (brief §10) | State | Evidence |
|---|---|---|
| A. Audit | done | `dsa-ref@1` engine: operation-sequence runs over array / list / BST, Recorder, invariants, reversible timeline, worker protocol; 7 lessons |
| B. Catalogue extraction | done | `catalogue-source.ts`, `catalogue.generated.ts`, `catalogue.test.ts` (18 tests) — 1,476 TUF rows, 474 A2Z entries, 1,520 canonical records |
| C. Source research | not started | 0 of 1,520 source-verified; see blockers |
| D. Trace infrastructure | done | `packages/engine-dsa/src/algo/` — trace contract, frozen snapshots, step budget, conformance test |
| E–F. Visualizer families and representative problems | done for 21 representatives | `packages/engine-dsa/src/algo/registry.ts` — 21 algorithms, 17 viz kinds, every one with an independent oracle; one or more per suggested family except hashing and unassigned |
| G. Expansion to all 1,520 | partial: 21 running, 1,499 catalogued only | remaining work by topic in `27-dsa-problem-bank-coverage-2026-12-07.md` §5 |
| H. Tests | done for what is built | conformance 148, `npm run check` 895 green, `e2e/dsa-bank.spec.ts` 84/84 on 3 viewports, `status.test.ts` ties the verified list to the e2e file |
| I. Progress and persistence | done | `bankStore.ts`: done, bookmarks, revision queue, playground evidence, resume, local dates; survives reload (e2e) |
| J. Regression, all six studios | done | full Playwright run 2026-12-07: 991 passed, 0 failed, 14 skipped (viewport-only tests skipped on the other two viewports by design), 9.7 min; `npm run check` green, 895 tests |

## Workstream 5 (LLD) — what the brief requires, kept here so it survives between sessions

- Order: audit the existing LLD studio (lessons, checker, diagram editor, code generation, tests,
  assessment, persistence) and extend it — no duplicate editor or execution systems; research with
  recorded URL, title, relevance and verification status for every source; curriculum; catalogue
  with duplicates and provenance; structured problem content; UML designer; validation; code
  generation and sync; shared IDE; experiments and refactoring; assessment and progress; tests;
  shell integration; validation. No broad visual redesign before the foundations.
- Curriculum: A OOD foundations, B SOLID (problem, bad design, better design, why, when not to,
  trade-offs), C UML (class, object, sequence, activity, state, use-case, component), D all 23
  GoF patterns (intent, problem, structure, participants, UML, working code, line-by-line, alternatives,
  consequences, real uses, when harmful), E domain modelling, F advanced concerns; LLD vs HLD boundary.
- Problem bank: 8 beginner, 15 intermediate, 11 advanced named in the brief, as a starting list;
  each problem has requirements, clarifying questions, entities, responsibilities, relationships,
  UML, patterns and why, implementation, tests, edge cases, extensions, alternatives, trade-offs,
  hints, rubric, and requirement-change exercises (§12). Learners build their own design first.
- Designer: classes, attributes, methods, interfaces/abstract, all relationship kinds with
  multiplicities, rename/delete, layout, zoom/pan, undo/redo, save/restore, export; diagram-to-code
  and code-to-diagram only where reliable, with discrepancies shown; never claim two-way sync if
  only one way works.
- Validation engine: each finding gives finding, location, why, consequence, improvement,
  alternative, trade-offs; label automated structural checks vs rule-based suggestions vs human
  judgement; never reward patterns for their own sake; no invented numerical quality scores.
- Execution: only languages the shared runtime really runs; never simulate compile or test results.
- Status per problem: the 13 states in §13; Released needs human educational review.
- Product decisions unchanged: proprietary, local-only, no backend/telemetry/accounts, provenance
  contract, line-by-line standard; no commit, push, tag or deploy without authorization.

