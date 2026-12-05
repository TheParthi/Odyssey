# Phase 0.5 — Strategy, Scope Validation & Architectural Completeness Review

Odyssey · 2026-12-03, **corrected and approved 2026-12-04** · **Status: `[OWNER-APPROVED]` as a
corrected baseline** — owner decision `Q-6`. Register: [`../decisions/OWNER-DECISIONS-2026-12-04.md`](../decisions/OWNER-DECISIONS-2026-12-04.md)

---

## Why this phase exists

Phase 0 was reviewed against the full product ambition and found **structurally sound but
incomplete**. It got the hard calls right — MVP-first, SQL as anchor, honest execution,
deferring research-grade work — and then under-served three things:

1. It had **no project-based learning at all.** Its arc ended at "can reason about distributed
   systems" and never reached "has built and shipped something." For the career-switcher
   persona, that was the actual goal.
2. It treated **engineering practice** (Git, testing, debugging, CI/CD, deployment,
   observability) as a grab-bag inside a theory module. Practice and theory are different
   disciplines pedagogically and were wrongly merged.
3. It **under-specified content authoring relative to its own risk analysis.** Phase 0 named
   content volume as a top-three critical risk, then specified the mitigation as a file-format
   question. That was an internal contradiction.

Phase 0.5 corrects these, adds two modules and one cross-cutting mode, builds the competency
model Phase 0 lacked, and re-runs the MVP decision against a formal matrix rather than
re-asserting it.

**Phase 0 files are unmodified.** Every change to a Phase 0 decision is recorded in
[Document 13](13-decision-and-change-log.md). No accepted ADR was edited.

---

## Documents

| # | Document | What it does |
|---|---|---|
| 01 | [Strategic Product Assessment](01-strategic-product-assessment.md) | What Odyssey is, is not, who it serves, how it differentiates, and its honest limitations |
| 02 | [Complete Product Module Architecture](02-module-architecture.md) | Full inventory: 10 modules + 3 cross-cutting subsystems, specified per module |
| 03 | [Learning & Competency Framework](03-competency-framework.md) | Six measurable competency levels, assessment types, mastery criteria, prerequisites |
| 04 | [Project Engineering Lab Specification](04-project-engineering-lab.md) | **New module.** Integrative project-based learning |
| 05 | [Software Engineering Practice Specification](05-engineering-practice.md) | **New module.** Git, testing, debugging, containers, CI/CD, operations |
| 06 | [Shared Platform & Engine Boundaries](06-platform-and-engine-boundaries.md) | Minimum shared contracts, domain-specific engines, reproducible execution |
| 07 | [Content Platform & Authoring Strategy](07-content-platform.md) | Content as a first-class subsystem, with measured authoring cost |
| 08 | [UX & Interaction Requirements](08-ux-and-interaction.md) | One coherent environment, not eight websites |
| 09 | [Product & Technical Risk Review](09-risk-review.md) | Phase 0 risks re-scored + 12 new risks, each with an owner |
| 10 | [MVP & Roadmap Reassessment](10-mvp-and-roadmap.md) | Formal 12-criterion matrix; recommendation; dependency-driven roadmap |
| 11 | [Updated Research Question Register](11-research-questions.md) | 13 new research questions, full template each |
| 12 | [Phase 0.5 Acceptance Criteria](12-acceptance-criteria.md) | Testable criteria and **verified** status |
| 13 | [Decision & Change Log](13-decision-and-change-log.md) | Every change to Phase 0, with the requirement or decision it changes |
| 14 | [Revised Phase 1 Plan](14-revised-phase1-plan.md) | Updated spike plan — **rewritten 2026-12-04** to owner decision `Q-8`: 11 authorised spikes with a hypothesis and falsification condition each, a stop rule, and the `S8`/`S13` circularity resolved |
| **15** | **[Professional First-Release Standard](15-professional-first-release-standard.md)** | **New, owner decision `Q-10`.** Nine quality gates, ten criteria `Q-G1`…`Q-G10`, the shared-platform vs studio split. **Dedicated studios are non-negotiable.** |
| **16** | **[Open Owner Choices and Unresolved Conflicts](16-open-owner-choices.md)** | **New.** Four owner choices no analysis can settle, plus the `S15` conflict between `Q-5` and `Q-8` and the `S12` measurability finding. **Nothing resolved.** |

**Also, outside this folder:**
[`../decisions/OWNER-DECISIONS-2026-12-04.md`](../decisions/OWNER-DECISIONS-2026-12-04.md) — the
`Q-1`…`Q-11` register · [`../decisions/CORRECTIONS-2026-12-04.md`](../decisions/CORRECTIONS-2026-12-04.md)
— the nine `G-*` corrections with verification evidence ·
[`../phase0.5-owner-review/`](../phase0.5-owner-review/) — the nine-document review package the
decisions were taken against.

**Read first:** `../decisions/OWNER-DECISIONS-2026-12-04.md` (what was decided), then Document 10
§5.1 (what v0.1 now is), then Document 15 (the quality bar it must meet), then Document 16 (what is
still open).

`[CONSTRAINT]` **Documents 01–13 describe what Phase 0.5 *proposed*.** Where a proposal was changed by
an owner decision, the document carries an `[OWNER-APPROVED Q-n]` marker at the point of change. Where
a document and the decision register disagree, **the register governs.**

---

## Headline outcomes

| Question | Answer |
|---|---|
| Does the MVP decision stand? | **Yes.** SQL Studio scores 54 vs 45/41/33 and ranks first or joint-first on 10 of 12 criteria; it wins under every weighting tried except raw-demand-only. **Corrected G-4:** the matrix double-counts tractability, so the real margin is ≈5% (de-correlated 32.2 vs 30.6/29.0/25.4), not 20%. The conclusion stands; the margin does not. See Document 10 §2. |
| Does MVP-first scoping stand? | **Yes**, reinforced. The vision grew; committed scope did not. |
| New modules? | **Two:** M09 Engineering Practice, M10 Project Engineering Lab. |
| New cross-cutting? | **One:** Interview & Career *mode* — deliberately **not** a module. |
| Decisions reversed? | **None.** Three refined, one narrowed (M08), zero reversed. |
| Most serious new finding | **No mechanism for educational correctness.** Phase 0 could prove a visualisation matched the engine, but not that the lesson taught the right thing. |
| Second most serious | **Silent total data loss.** Local-first + no account + browser storage eviction can erase a learner's entire progress with no warning and no recovery. |
| Honest scope impact | Full vision rises substantially — **at least an order of magnitude larger than the MVP (the multiple is not estimable with the data available — correction G-3)**. Committed delivery scope unchanged by Phase 0.5 itself; separately *reduced* by owner decision Q-11. |

---

## Classification tags

Phase 0's tags are retained, with two additions required by this phase's review discipline.

| Tag | Meaning |
|---|---|
| `[CONFIRMED]` | Existing decided requirement, carried forward unchanged |
| `[RECOMMENDED]` | Proposed addition with reasoning. Not owner-approved. |
| `[OPTIONAL]` | Genuine enhancement, deliberately uncommitted |
| `[OPEN]` | Unresolved; has an owning research question |
| `[CONSTRAINT]` | Limit imposed by technology, licensing, cost or physics |
| `[DEFERRED]` | **New.** In the vision, explicitly not in committed scope, with a named gate |
| `[REJECTED]` | **New.** Considered and declined, with the reason recorded |
| `[OUT OF SCOPE]` | Deliberately excluded |

**Ambition versus commitment.** `[RECOMMENDED]` and `[DEFERRED]` items expand the *vision*.
They do not expand what we have committed to build. Document 10's roadmap is the only
statement of committed scope.
