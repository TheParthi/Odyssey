# Master execution register — first-release engineering programme

| | |
|---|---|
| **Opened** | 2026-12-06, under the master autonomous execution order |
| **Purpose** | The single authoritative list of what remains, its dependencies, its acceptance criteria and where its evidence lives. Updated as work completes; **not** a planning document to be read instead of the code |
| **Baseline verified** | Against the repository on 2026-12-06, not against earlier reports |

---

## 0. Baseline, verified against the repository

| Claim in the order | Verified? | Evidence |
|---|---|---|
| SQL Studio implemented | **Yes** | 7 lessons, PGlite 0.6.1, `e2e/` + answer keys |
| Data Structures Studio implemented | **Yes** | 7 lessons, `dsa-ref@1`, 72 browser tests |
| Programming Studio not started | **Yes** — registry `planned`, no files | `registry.ts` |
| System Design Studio not started | **Yes** | `registry.ts` |
| LLD Studio not started | **Yes** | `registry.ts` |
| Engineering Practice Studio not started | **Yes** | `registry.ts` |
| M10 project engineering not implemented | **Yes** — no project files of any kind | — |
| Platform integration incomplete | **Partly wrong.** Shell, routing, registry, progress, persistence, provenance, accessibility and the conformance suite already work across two studios | `learning/conformance.test.ts` |
| SQL + DSA human review outstanding | **Yes.** 14 lessons, all `reviewedBy: null` | `G-E-REVIEW-SESSION.md` |

### Module mapping, from `phase0.5/02-module-architecture.md`

| Studio id | Module | Approved first-release scope |
|---|---|---|
| `sql` | **M04** | Done |
| `dsa` | **M03 System A** | Done |
| `programming` | **M01** Programming Foundations | Fundamentals → OOP → errors → testing |
| `system-design` | **M07** System Design Simulation Lab | Simulation, **honestly labelled** |
| `lld` | **M05** LLD Academy | OOD, SOLID, patterns, diagram↔code |
| `engineering` | **M09** Engineering Practice | **Tranche 1** Git / testing / debugging · **Tranche 2** HTTP / auth / secure coding. **Tranche 3 stays research-required** |
| — | **M10** Project Engineering Lab | **Projects 1–3 only**; the gate before project 4 is not removable |

---

## 1. The register

Status values: **DONE** · **IN PROGRESS** · **TODO** · **BLOCKED-PERSON** · **BLOCKED-OWNER** · **OUT OF SCOPE**

| # | Deliverable | Phase | Depends on | Status | Acceptance | Evidence |
|---|---|---|---|---|---|---|
| R1 | SQL Studio | 6 | — | **DONE** | 7 lessons, real engine, tests green | `13-full-verification` |
| R2 | DSA Studio | 6 | ADR-0015 | **DONE** | 7 lessons, real counters, tests green | `12-dsa-studio-build` |
| R3 | **Programming engine** (`engine-prog`) | 5 | — | **DONE** — Ody interpreter, 41 tests | Real execution in a Worker, step+time budget, no `eval`, tests in Node | `packages/engine-prog` |
| R4 | **Programming Studio** | 6 | R3 | **DONE** — 8 lessons, 30 answer-key tests | Curriculum, editor, run, tests, debugger, provenance | `studios/prog` |
| R5 | **System Design engine** | 5 | — | **DONE** — 21 tests | A simulator whose every output is `modelled` with its assumptions stated | `packages/engine-sysdesign` |
| R6 | **System Design Studio** | 6 | R5 | **DONE** — 4 lessons, 18 answer-key tests | Component canvas, capacity estimation, trade-offs | `studios/sysdesign` |
| R7 | **LLD engine** (design model + critique) | 5 | — | **DONE** — 17 tests | A class model the learner edits; SOLID checks that are `derived`, not opinions | `packages/engine-lld` |
| R8 | **LLD Studio** | 6 | R7, R3 | **DONE** — 4 lessons, 15 answer-key tests | Class diagram, relationships, patterns, critique | `studios/lld` |
| R9 | **Git engine** (real DAG) | 5 | — | **DONE** — 28 tests, real three-way merge | Commits, branches, merges, real conflicts — executed, not described | `packages/engine-git` |
| R10 | **Engineering Practice Studio** | 6 | R9, R3 | **DONE** — 7 lessons, tranches 1–2 | M09 tranches 1 and 2 only | `studios/engineering` |
| R11 | **M10 project workspace** | 6 | R3 | **DONE** — twelve parts, journal, defect, change | Twelve-part structure, decision journal, mid-project change | `studios/projects` |
| R12 | M10 projects 1–3 | 7 | R11 | **DONE 2026-12-06** — all three, each on a real engine | CLI → data tool → REST API | `21-completion-sprint-2026-12-06.md` §2 |
| R13 | Cross-studio integration + dashboard | 7 | R4–R11 | **DONE 2026-12-06** — Phase 8, three learner journeys | Progress across studios, one navigation model | `e2e/integration.spec.ts`, `21-…` §3 |
| R14 | Settings, data controls, help | 7 | R13 | **DONE 2026-12-06** — and the export and delete were both found to be lying, and fixed | Export, retention disclosure, every control works | `app/learnerData.ts`, `docs/PRIVACY.md` |
| R15 | Security + dependency review | 9 | all | **DONE** — `15-security-and-production-readiness.md` | Documented audit, no secrets, no unsafe execution | — |
| R16 | Deployment / self-hosting docs | 9 | all | **DONE** — `docs/DEPLOYMENT.md` | Fresh-clone install verified | — |
| R17 | Full verification ×2 | 8 | all | **TODO** | Complete suite twice, exact results | — |
| R18 | `G-E` review of all lessons | — | content final | **BLOCKED-PERSON** | Independent reviewers | `G-E-REVIEW-SESSION`, [`18`](18-external-validation-register.md) |
| R19 | `H-6`, `Q-G8`, `Q-G6`, `AC-MVP-24` | — | — | **BLOCKED-PERSON** | Real participants / hardware | [`18-external-validation-register`](18-external-validation-register.md) |
| R20 | Licence, CLA, retention, i18n | — | — | **BLOCKED-OWNER** | Owner decision | `OWNER-DECISION-REGISTER` |
| R21 | M09 tranche 3, M02, M06, M08 | — | — | **OUT OF SCOPE** | Research-required or later version | `02-module-architecture` |

---

## 2. Execution order

Dependency order, parallelising where nothing blocks:

```
R3 engine-prog ──► R4 Programming Studio ──┐
R9 engine-git  ──► R10 Engineering Prac. ──┤
R7 engine-lld  ──► R8 LLD Studio ──────────┼──► R13 integration ──► R17 verification
R5 engine-sysd ──► R6 System Design ───────┤
                   R11 ──► R12 projects ───┘
```

Engines come before studios in every case, for the reason `ADR-0015` gave: a studio built on an
unverified engine cannot be verified afterwards. Each engine is testable in Node with no browser.

---

## 3. Standing rules for this programme

1. **No studio ships with a placeholder.** A `planned` registry entry is honest; a page with a
   dead button is not.
2. **Every engine is tested in Node before its studio exists.**
3. **Every printed figure is measured first and re-measured by a test.**
4. **A simulation is labelled `modelled` and states its assumptions.** This is the whole risk in
   M07 and M08, and `02-module-architecture.md` §M08 already says so.
5. **No lesson is marked reviewed.** `reviewedBy` stays `null` until a person reviews it.
6. **Nothing is committed or pushed** without explicit authorisation.
7. Tranche 3 of M09, and M02/M06/M08, are **not** silently promoted into scope.

---

## 4. Checkpoint — 2026-12-06

Durable record, so this programme can resume without re-deriving anything.

| Done this session | Evidence |
|---|---|
| **Programming Studio** (M01) — Ody interpreter in a worker, 8 lessons, debugger with real call stacks, marking by execution | `packages/engine-prog`, `e2e/prog.spec.ts` |
| **Engineering Practice Studio** (M09 tranches 1–2) — real Git object model with three-way merges, 7 lessons | `packages/engine-git`, `eng-answer-keys.test.ts` |
| Platform: `write-program` exercise kind, `[data-studio-workspace]` contract, one shared `showPane` | `packages/contracts`, `e2e/actions.ts` |

**Defects found and fixed by tests rather than by reading code**, all in work written this session:

| Defect | Found by |
|---|---|
| Dictionary keys stored JSON-quoted, so `for k in d` printed `"a"` | Interpreter test |
| A runtime fault lost its call stack, because `finally` popped the frame before the catch | Interpreter test |
| `add` was a label rather than a snapshot, contradicting the lesson it was written for | Answer-key test |
| A range control collapsed to **zero width** in the reference column, unusable | Browser test |
| Two controls shared the accessible name "Your program" | Browser test |

**Next:** R5/R6 System Design, R7/R8 LLD, R11/R12 projects, then integration and verification.

---

## 5. Checkpoint — 2026-12-06, second pass

| Done | Evidence |
|---|---|
| **System Design Studio** (M07) — a stated queueing model, every figure `modelled`, assumptions as a pane | `packages/engine-sysdesign`, `sysdesign-answer-keys.test.ts` |
| **Low-Level Design Studio** (M05) — class model, SOLID findings derived from counts, code generated from the diagram | `packages/engine-lld`, `lld-answer-keys.test.ts` |
| **Project Lab** (M10) — twelve-part structure, decision journal with deferred consequences, injected defect, change request | `studios/projects`, `e2e/projects.spec.ts` |
| Security review, deployment and self-hosting documentation | `15-…md`, `docs/DEPLOYMENT.md` |

**All six studios are `available`.** Initial JS is **73.7 KiB** gzip against a 180 KiB budget —
*lower* than the 101.5 KiB it was with one studio, because the studios are code-split.

### Defects this pass found, all in code written this session

| Defect | Found by |
|---|---|
| The Git index stored paths rather than content, so `add` was a label and not a snapshot | Answer-key test |
| A scrollable code listing was not keyboard-reachable (WCAG 2.1.1 / 2.1.3) | The axe audit |
| The Project Lab claimed a studio accent, duplicating Engineering Practice's | An existing rail test |
| Running an exercise navigated away from it on a narrow screen | The browser suite, on `mobile-375` |
| An empty state with no next action | **The compiler** — `StateMessage` makes that unrepresentable |

**Still open:** R13 (cross-studio dashboard), R14 (settings and data controls), R17 (final
double verification), and the human and owner dependencies R18–R20.

---

## 6. Checkpoint — 2026-12-06, third pass (R13, R14, R17 closed)

| Done | Evidence |
|---|---|
| **R13 — cross-studio dashboard** | `app/Dashboard.tsx`, `e2e/dashboard.spec.ts`. Settled and verified work are reported **separately**, because adding them would make the larger number look like evidence |
| **R14 — data controls** | Export and delete, on the same screen as the statement of where the data lives. `ProgressStore.clear()` also removes the crumb, so a deliberate deletion is not then reported back as *lost* |
| **R17 — final double verification** | [`17-full-verification-2026-12-06b.md`](17-full-verification-2026-12-06b.md) |
| **External-validation register** | [`18-external-validation-register.md`](18-external-validation-register.md) — the five person-dependent gates in one place, all `NOT STARTED` |
| **Snapshot store verified** | All ten archives intact. Six of their **checksum files** were unusable by `sha256sum -c`; fixed additively, originals untouched. `docs/BACKUP.md` §8 |
| **Phase table reconciled** | It had read *"Phase 1 — planned, not started"* for a day after `docs/phase1/` existed. Corrected in `DECISION-LOG.md`, with the correction stated rather than quietly applied |

### Defects this pass found

| Defect | Found by |
|---|---|
| **The progress dashboard was outside the accessibility audit entirely** — the one screen reachable from every studio | Reading the audit's scan list against the route list. Added in three states; all three were already clean, so the defect was in the *coverage*, not the dashboard (`D-039`) |
| **The browser suite exhausted the machine's memory**: free physical memory floor of **1 MB** of 15,773 MB, two failed runs out of four, both infrastructure-shaped | A 5-second memory sampler run alongside four full suites. `workers: 4` (`D-040`) |

**What remains, and none of it is engineering:** R18 (`G-E`, 37 human reviews), R19 (`H-6`,
`Q-G8`, `Q-G6`, `AC-MVP-24`), ~~R20 (the four owner decisions)~~ — **R20 closed 2026-12-06: all
four decided, `D-A` proprietary / `D-B` none / `D-C` local-only permanently / `D-D` English-only**
— and the owner's authorisation to
publish — which has not been given and has not been assumed.
