# 10 — MVP & Roadmap Reassessment

Phase 0.5 · Odyssey · 2026-12-03

**This document is the only statement of committed scope.** Every other Phase 0.5 document
describes ambition. This one describes what we have agreed to build.

---

## 1. The question

ADR-0002 selected the SQL Mastery Studio as the MVP anchor. The brief required this be
re-evaluated against a consistent matrix rather than re-asserted — and explicitly warned
against choosing an MVP because it is technically convenient.

Candidates:

| | Candidate |
|---|---|
| **A** | M01 Programming Foundations |
| **B** | M03 DSA Mastery Studio |
| **C** | M04 SQL Mastery Studio *(incumbent)* |
| **D** | Integrated slice — a thin vertical across two domains (e.g. SQL + minimal Foundations) |

---

## 2. Decision matrix

Scored 1–5, where **5 is always the better outcome for the product.** For cost, effort,
uncertainty and complexity, 5 therefore means *low*. Scores are reasoned judgments from the
Phase 0 and Phase 0.5 analysis, not measurements.

| # | Criterion | A Foundations | B DSA | **C SQL** | D Integrated |
|---|---|---|---|---|---|
| 1 | User demand | **5** | **5** | 4 | **5** |
| 2 | Educational value | **5** | **5** | **5** | **5** |
| 3 | Demonstrates the product thesis | 4 | **5** | **5** | **5** |
| 4 | Technical feasibility | 3 | 2 | **5** | 3 |
| 5 | Low research uncertainty | 2 | 1 | **4** | 3 |
| 6 | Low implementation effort | 2 | 1 | **4** | 2 |
| 7 | Low content authoring cost | 1 | 1 | **3** | 2 |
| 8 | Low hosting cost | 4 | 2 | **5** | 4 |
| 9 | Low security complexity | 4 | 2 | **5** | 4 |
| 10 | Reusability for later modules | 4 | 3 | 4 | **5** |
| 11 | Time to first meaningful learner outcome | 2 | 2 | **5** | 3 |
| 12 | Validatable with real learners | **5** | 4 | **5** | 4 |
| | **Total** | **41** | **33** | **54** | **45** |

### Reading the matrix

**C (SQL) ranks first or joint-first on 10 of 12 criteria.** It loses outright on only two:

- **Criterion 1, user demand** (4 vs 5). More people arrive wanting "learn to code" or "crack
  DSA" than "learn SQL". This is a real and acknowledged weakness.
- **Criterion 10, reusability** (4 vs D's 5). An integrated slice would force the shared
  contracts to be genuinely shared rather than theoretically shared. **This is the matrix's
  most useful finding** — see §4.

**B (DSA) scores worst despite having the highest perceived value**, which is exactly why a
formal matrix was worth running. It is the flagship module and the worst possible first one:
critical research uncertainty (`R1`), `XXL` effort, `XXL` content cost, and it needs execution
infrastructure. Choosing it on enthusiasm would likely have ended the project.

**A (Foundations)** is respectable and fails on content cost and time-to-outcome. Zero-to-recursion
is an enormous curriculum before the learner gets anything, and its memory visualisation is a
reduced form of the System B problem.

**D (Integrated)** is the genuine runner-up and the only candidate that beats C anywhere
meaningful.

### Sensitivity check `[CORRECTED — G-4]`

**The previously published sensitivity figures are withdrawn.** Three of the four rows could not be
reproduced from this matrix under any consistent reading of "doubled" (for example, doubling criteria
1 and 2 gives C 63 / D 55 / A 51 / B 43, not the 69 / 65 / 56 / 48 previously stated). The
*conclusion* survived re-checking; the *numbers* did not, so they are replaced by the qualitative
finding they were meant to support.

| Weighting | Winner |
|---|---|
| Equal | **C**, by 9 on the raw totals |
| Demand and educational value weighted ×2 | **C** |
| Effort, cost and uncertainty weighted ×2 | **C** |
| Reusability and thesis-demonstration weighted ×2 | **C** |
| Demand alone decisive | A, B, D tie; C loses |

**C wins under every weighting tried except one that considers *only* raw demand** — which would be
an irrational way to choose a first module for a solo maintainer, since it ignores whether the thing
can actually be finished.

### The matrix double-counts, and the real margin is small `[CORRECTED — G-4]`

Criteria 4, 5, 6, 7 and 11 are five expressions of one underlying property — **tractability** — and
contribute 21 of C's 54 points (39%) from a single factor counted five times. Criteria 8 and 9 are
both consequences of "needs no execution server". Collapsing each cluster to its mean:

| | A Foundations | B DSA | **C SQL** | D Integrated |
|---|---|---|---|---|
| Independent criteria (1, 2, 3, 10, 12) | 23 | 22 | **23** | 24 |
| Tractability cluster (mean of 4, 5, 6, 7, 11) | 2.0 | 1.4 | **4.2** | 2.6 |
| Cost/security cluster (mean of 8, 9) | 4.0 | 2.0 | **5.0** | 4.0 |
| **De-correlated total** | 29.0 | 25.4 | **32.2** | 30.6 |

**The margin falls from 9 points (20%) to roughly 1.6 points (≈5%).** The column totals above
(41 / 33 / 54 / 45) and the "first or joint-first on 10 of 12 criteria" claim were both re-verified
cell by cell and are correct.

`[CONSTRAINT]` **The word "decisively" is withdrawn from every description of this result.** SQL
still wins under every weighting tried, by a margin smaller than the method's own precision. The
qualitative reasons for choosing it — no execution server, the browser as the sandbox, near-zero
hosting, no unsolved research, the thesis testable in one module — are stronger than the matrix and
are *not* double-counted. **Those four facts decide it; the matrix adds the appearance of rigour, not
the substance.** ADR-0005's Context section cites this margin and must be read with this correction.

---

## 3. Recommendation

`[CONFIRMED]` **ADR-0002 stands. The SQL Mastery Studio remains the MVP anchor.**

The decision survives a formal re-examination, and the reasons are stronger than ADR-0002
originally stated — the expanded architecture (10 modules, 5 engines) did not weaken the case,
because M04's defining property is unchanged: **it is still the only substantial module that
depends on nothing but the platform foundation.**

Restated against the matrix:

1. **It proves the thesis completely** — real engine, real execution, real plans — with no
   unsolved research (criteria 3, 4, 5).
2. **It needs no execution server**, which simultaneously solves cost, security and
   installation (criteria 8, 9) — the browser *is* the sandbox.
3. **It reaches a learner outcome fastest** — an understood filtering query in ten minutes
   (criterion 11).
4. **It is immediately validatable** — journey J1 can be tested with real beginners as soon as
   a prototype exists (criterion 12).
5. **Its content cost is the lowest of the candidates**, which matters most given `R6`
   (criterion 7).

No decision is reversed. ADR-0002 is **reaffirmed**, not amended.

---

## 4. The one change the matrix forces

Criterion 10 is a real finding and should not be waved away because C won overall.

Phase 0's roadmap had **v0.2 = deepen SQL** (more datasets, second engine, import/export). That
spends a whole version adding breadth to one module while leaving the shared contracts
(Document 06) validated by exactly one consumer. A contract with one implementation is not a
contract; it is that implementation's shape with a different name — and Document 06 §1 argues
the expensive mistake is discovering this late.

`[RECOMMENDED]` **Change v0.2 from "deepen SQL" to "second domain, deliberately thin."**

| | Phase 0 v0.2 | Phase 0.5 v0.2 |
|---|---|---|
| Content | More SQL datasets, second engine, import/export | **A thin slice of a second domain** + the most valuable SQL depth |
| Purpose | Breadth in one module | **Prove the shared contracts have two real consumers** |
| Validates | Nothing new | Provenance, timeline, playback, competency, content format across two engines |

The thin second domain should be **M01 Programming Foundations, minimally scoped** — one
browser-executable language, a handful of units, and the execution timeline. It is the cheapest
way to exercise a second engine against the same contracts, and it also addresses C's single
genuine weakness (demand), since "learn to code" is the larger front door.

Recorded as change `C-05` in Document 13 *(corrected G-9; this document previously cited `C-06`, which Document 13 uses for the M08 narrowing)*. **This was the only roadmap change made by Phase 0.5 itself**; the roadmap was separately changed by owner decision Q-11.

---

## 5. Committed roadmap

| Version | Content | Status | Gate |
|---|---|---|---|
| **v0.1** | Platform foundation + **M04 SQL Studio** (**~12 units**, fundamentals → joins → grouping, ending at the duplicate-row join — owner decision **Q-11**) + minimal competency engine + content platform (minimal) + low-bandwidth mode (five-item floor, Doc 08 §7.1) + **the professional first-release standard** (Doc 15, owner decision **Q-10**) | **Committed** | Phase 1 answers `RQ-01`, `RQ-02`, `RQ-04`, `RQ-07` |
| **v0.2** | **Thin M01 slice** (one language, few units) + highest-value SQL depth + shared contracts validated across two engines | `[RECOMMENDED]` | v0.1 shipped and validated with real learners |
| v0.3 | M01 completed | `[DEFERRED]` | v0.2 |
| v0.4 | **M03 System A** (curated animations) + DSA curriculum | `[DEFERRED]` | `RQ-19` template coverage proven |
| v0.5 | Execution infrastructure + 2–3 languages (M02 partial) | `[DEFERRED]` | `RQ-08` cost, licence, security acceptable |
| v0.6 | **M09 Engineering Practice**, tranche 1 (Git, testing, debugging) | `[DEFERRED]` | `RQ-14` + owner decision `OD-01` |
| v0.7 | **M03 System B** (1–2 languages) + M05 LLD + X2 Interview mode | `[DEFERRED]` | `RQ-11` go/no-go |
| v0.8 | M06 HLD + M08 CS Foundations | `[DEFERRED]` | — |
| v0.9 | M07 Simulation Lab | `[DEFERRED]` | — |
| **v1.0** | **M10 Project Lab** (2–3 projects) + full competency engine + M09 tranches 2–3 | `[DEFERRED]` | Owner decision `OD-02` |

### What is actually committed

**Only v0.1.** `[SUPERSEDED by owner decisions Q-10 and Q-11, 2026-12-04]` It is **no longer**
unchanged from Phase 0: it is the same *module* with a **narrower curriculum** and a **higher quality
bar**. The three Phase 0.5 additions below still stand; §5.1 records what the owner changed on top of
them.

| Addition to v0.1 | Why now |
|---|---|
| **Provenance contract** (Doc 06 §4) | Mandatory, non-defaulting, test-asserted. Retrofitting honesty into five engines later is the expensive mistake. |
| **Shared contract definitions** (Doc 06 §8) | Definition is nearly free; retrofitting means rewriting every module. |
| **Low-bandwidth mode** (Doc 08 §7) | `R5` raised to High; without it P1 may be unreachable. |

Plus two v0.1 requirements sharpened rather than added: engagement and competency stored
**structurally separately** (Doc 03 §11), and the **review-status field** with the educational
checklist actually used (Doc 07 §5).

Everything beyond v0.2 is `[DEFERRED]`: in the vision, gated, uncommitted. Per `R25`, reading
any of it as planned work is the specific failure this roadmap exists to prevent.

---

## 5.1 The owner's quality/scope trade `[OWNER-APPROVED Q-10, Q-11]`

Two owner decisions were taken together, and they are two halves of one trade. Recording only one of
them would misrepresent v0.1.

### Q-10 — quality is raised

v0.1 must ship as a **professional, production-quality software product** at a controlled feature
scope. Nine quality gates and ten quality criteria (`Q-G1`…`Q-G10`) become **v0.1 acceptance
criteria**, specified in `15-professional-first-release-standard.md`. Dedicated per-domain learning
studios are **non-negotiable**; a single generic screen with swapped lesson text is explicitly
rejected.

`[UNVALIDATED]` Cost: **+20–35% on v0.1's engineering half**. It adds **no feature scope** — not one
module, unit or engine — and **no content scope**. It does raise `R25`, which is owner-owned, and this
is an owner-originated expansion.

### Q-11 — content is reduced to pay for it

| | Before | After `[OWNER-APPROVED Q-11]` |
|---|---|---|
| v0.1 SQL curriculum | **~30 units** | **~12 units** |
| Coverage | fundamentals → window functions, transactions, indexes, normalisation | fundamentals → joins → grouping, **ending at the duplicate-row join** |
| Content authoring | 60–120 h | **~24–48 h** |
| Educational review | — | ~9–27 h saved |

**Why that terminal concept and not another.** The duplicate-row `LEFT JOIN` is the single
highest-value misconception in beginner SQL, and it is the one measurement Doc 03 §10 calls *"the
product's single most important learning measurement"* (`≥70%` correct prediction at **L2**). A
12-unit curriculum that ends there still tests the entire product thesis — predict, execute, see the
real intermediate rows, repair the belief. It is the shortest curriculum that does not weaken the
thesis.

`[OPEN]` **This contradicts Phase 0's `AC-MVP-13`**, which requires the published MVP curriculum to
reach window functions, transactions, indexes and normalisation. Phase 0 cannot be edited, and the
defensible reading is that `AC-MVP-13`'s subject moved from v0.1 to **v0.15**. **It is recorded as an
unresolved documentation conflict, not as a satisfied criterion** — Doc 12 §2.0.

**Removed content is deferred, not deleted.** Window functions, transactions, indexes and
normalisation move to **v0.15** — a content-only release requiring no new engine work, no new UI and
no new research. Their units' outlines, where already drafted, are retained.

### The trade, stated honestly

> **Twelve units at a professional standard is a better first release than thirty at a rough one.**

The content reduction removes **40–60 h** of authoring plus **9–27 h** of review — more than paying
for Q-10's engineering work on `[UNVALIDATED]` figures. Neither side of the trade is measured, so the
net effect on the timeline is **unknown and must not be reported as a saving**. The §7 timeline is
therefore **left unchanged**.

`[CONSTRAINT]` **Neither half may be taken without the other.** Accepting Q-10's quality bar while
restoring the 30-unit curriculum reinstates the overload the trade exists to prevent; taking Q-11's
reduction without Q-10's gates produces a smaller product at the same rough quality, which is the
worse outcome of the two.

---

## 6. Sequencing logic

| Principle | Consequence |
|---|---|
| Prove the thesis before widening | M04 first |
| Prove the *platform* at the second step | Thin second domain at v0.2, not more SQL |
| Research-grade work is spiked, never scheduled | System B at v0.7, after `RQ-11` |
| Infrastructure cost deferred until earned | Execution server at v0.5 |
| Most-dependent module last | M10 at v1.0 |
| Content-bound, low-risk modules are flexible | M06/M08 can move to absorb low-energy periods |
| Shared engines generalised on the **second** consumer | Full competency engine at v1.0 |

---

## 7. Honest timeline

`[UNVALIDATED]` No measured velocity exists.

`[OWNER-APPROVED Q-10, Q-11]` **This table is deliberately unchanged** by the quality/scope trade.
Q-11 removes 40–60 h of content and Q-10 adds an unmeasured amount of engineering; both figures are
`[UNVALIDATED]`, so the net is unknown. Reporting a shortened timeline would be inventing a saving.

| Milestone | Realistic solo, part-time |
|---|---|
| Phase 1 research | 2–3 months |
| Phase 2–3 architecture + design | 2–3 months |
| **v0.1 shipped** | **8–14 months from today** |
| v0.15 (deferred SQL content: window functions, transactions, indexes, normalisation) | +1–2 months, content-only |
| v0.2 | +3–5 months |
| v1.0 (full vision) | **Years. Plausibly 4–7, or never without contributors.** |

Stated plainly because an optimistic figure here becomes a deadline later, and because `R25`
is best resisted by keeping the real distance visible. **The honest framing: v0.1 is a
year-scale project that is worth finishing, and v1.0 is a decade-scale ambition that is worth
having.** Both statements are true and must be held at once.
