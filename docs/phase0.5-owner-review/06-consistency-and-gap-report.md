# 06 — Cross-Document Consistency and Gap Report

Owner review · Odyssey · 2026-12-04

All findings below were located by reading the documents and by `grep` over
`E:\odyssey\docs\`, not from recollection. Line numbers are as at the time of review.
**Corrections are proposed only. No Phase 0 or Phase 0.5 file has been modified.**

---

## 1. Contradictions

### C-1 — `RQ-14` is in Phase 1 and deferred out of Phase 1 [VERIFIED]

| | |
|---|---|
| **Where** | `11-research-questions.md` line 28 (priority table) vs the same document's `RQ-14` body vs `14-revised-phase1-plan.md` line 17 |
| **What** | The priority table assigns `RQ-14` to **Phase 1**. The body of `RQ-14` says it is **"deferred to pre-v0.6, not Phase 1"**. Doc 14 lists it among questions **deferred out of Phase 1**. Two of three agree; the table is the outlier. |
| **Severity** | Low in effect, high in signal. The table is the artefact most likely to be read as the plan, so the one wrong entry is the one most likely to be acted on. |
| **Why it happened** | The question was moved to a later phase during drafting and the summary table was not updated. |
| **Proposed correction** | In `11-research-questions.md` line 28, change `RQ-14`'s phase from Phase 1 to **pre-v0.6**. Add a one-line note that `OD-01`'s tranche-3 condition depends on it, so the deferral is visible as a consequence rather than an oversight. |

### C-2 — M09 depends on infrastructure scheduled after it [VERIFIED]

| | |
|---|---|
| **Where** | `05-engineering-practice.md` lines 65 and 146 vs `10-mvp-and-roadmap.md` lines 151–152 |
| **What** | Doc 05 states that M09's debugging topic **reuses M03's System B code-tracing infrastructure**. Doc 10's roadmap places **M09 tranche 1 at v0.6** and **M03 System B at v0.7**. The module is scheduled a version before the thing it is specified to reuse. |
| **Severity** | Medium. This is a real sequencing defect, not a wording slip, and if left in place it would surface as a blocked version. |
| **Why it happened** | The tranching of M09 (Doc 05) and the roadmap ordering (Doc 10) were derived independently from the dependency analysis and never cross-checked. |
| **Proposed correction** | Pick one of three, explicitly: **(a)** move M09's debugging topic to tranche 2 at v0.7+, after System B; **(b)** specify debugging to use stack traces and logs only, with no tracing infrastructure, which is honest and sufficient for the topic; or **(c)** move M09 tranche 1 to v0.7. **(b) is cheapest and loses least** — debugging from a stack trace is the realistic skill anyway, and System B is research-grade (`R1`), so depending on it is a poor idea regardless of ordering. |

### C-3 — the 35–55× figure contradicts the stated timeline, and has no derivation [VERIFIED]

| | |
|---|---|
| **Where** | The figure appears in **7 places**: `01-strategic-product-assessment.md:164`, `02-module-architecture.md:251`, `09-risk-review.md:16` and `:136`, `12-acceptance-criteria.md:65`, `13-decision-and-change-log.md:23`, `phase0.5/README.md:67`. The conflicting timeline is `10-mvp-and-roadmap.md` §7. |
| **What** | The full vision is stated to be 35–55× the MVP. The MVP is stated at 8–14 months. 35–55 × (8–14 months) is **23–64 years**. Doc 10 §7 says v1.0 is "plausibly 4–7 years, or never without contributors". Both cannot be true. Separately, **the multiple is never computed anywhere** — it is asserted, then cited six more times, which makes it look corroborated when it is one unsupported claim repeated. |
| **Severity** | High. It is the headline number for the project's total size, it appears in the acceptance criteria as evidence of a criterion being met (`AC-05-40`), and it is wrong by roughly an order of magnitude against the project's own other number. |
| **Why it happened** | Phase 0's "25–40×" was raised proportionally when two modules were added, rather than re-derived. The timeline was estimated separately and never reconciled. |
| **Proposed correction** | Replace all seven occurrences with: **"at least an order of magnitude larger than the MVP; the multiple is not estimable with the data available."** That is the honest statement, and it is no less discouraging about attempting Scope A alone. Keep Doc 10 §7's 4–7 years as the only timeline figure, flagged `[UNVALIDATED]`. Restate `AC-05-40` so it is not evidenced by a withdrawn number. |

### C-4 — L6 of the competency model is unawardable by construction [VERIFIED]

| | |
|---|---|
| **Where** | `03-competency-framework.md` §2 (L6 definition) vs §5 (explanation grading and self-report rules). Affects `12-acceptance-criteria.md` `AC-05-25`, marked ✅. |
| **What** | Three statements in one document cannot all hold. §2: L6 requires the learner to apply a concept in an untaught context **and justify the choice**. §5: justification cannot be auto-graded without an LLM, mandatory LLM grading is rejected, so justification contributes **only as self-report**. §5 also: a mastery claim may **never rest on self-report alone**. Therefore the apex level can never be awarded — while being described as the only level that distinguishes understanding from pattern-matching, and the level `OD-02`'s module exists to force. |
| **Severity** | **High and structural.** It is not a wording problem; the level has no reachable state. `AC-05-25` ("competency model defines measurable stages per level") is marked verified and is false for one of six levels. |
| **Why it happened** | The level definitions (§2) and the grading constraints (§5) were written as separate analyses. Each is individually defensible. Nobody traced a learner through L6 to see whether it could be awarded. |
| **Proposed correction** | Define L6 operationally: **"L3-or-above performance on an item from a domain in which the learner was never taught the concept."** Auto-gradable — the tests pass or they do not. Label it explicitly a **proxy** for transfer, and drop any claim to measure the *quality* of reasoning. Keep written justification as optional, unscored, learner-visible reflection. Then restate `AC-05-25` to say the model defines measurable stages for L1–L5 and a labelled proxy for L6. |

### C-5 — the acceptance record overstates what was verified [VERIFIED]

| | |
|---|---|
| **Where** | `12-acceptance-criteria.md` §2 ("54 verified complete, 0 failed") vs §4's own constraint note vs the individual rows |
| **What** | Reading all 55 rows: **5 are mechanically verified** (the §4 commands — Phase 0 unmodified, ADRs byte-identical, file counts, no code), **14 are file-existence checks** (AC-05-10…24, "the document exists"), and **~36 are my own self-assessment of my own work** — of which roughly 20 are unfalsifiable as written, e.g. `AC-05-07` "existing decisions challenged, not endorsed by default" and `AC-05-08` "proposals supported by reasoning, not added to impress". Judging whether one added something "to impress" is not a yes/no check. The headline "54 verified / 0 failed" reads as independent verification of the analysis. |
| **Mitigating** | §4 already says so plainly: *"These are self-checks… A self-verified document set is not a validated one, and treating the ✅ column as more than it is would be exactly the kind of overclaiming this product exists to avoid."* That paragraph is correct and was written before this review. But it sits at the bottom of the document, after the headline table, and does not change the counts. |
| **Severity** | Medium. The honesty exists; the presentation undercuts it. And at least one row is now known to be factually wrong (`AC-05-25`, see C-4), so "0 failed" is false. |
| **Proposed correction** | Split §2's table into three counts — **mechanically verified: 5 · deliverable present: 14 · self-assessed: 36** — and move §4's constraint paragraph above the table. Change `AC-05-25` to ❌ pending the L6 fix, making the real count 53/1/1. Rewrite the ~20 unfalsifiable criteria as checkable ones or mark them `[JUDGEMENT]` rather than ✅. |

---

## 2. Gaps — verified by absence

Each was checked with `grep -ri` across `docs/phase0` and `docs/phase0.5`. Hit counts are what
the search returned.

| ID | Gap | Hits | Why it matters |
|---|---|---|---|
| **G-1** | **No content licence.** "content licence" | **0** | The product's real asset is its content, not its code. Phase 0 commits to open source and self-hosting; with no content licence, nobody knows whether lessons may be reused, translated or forked, and `R18` (contributor onboarding) cannot be mitigated without an answer. |
| **G-2** | **No contributor licence or CLA.** "contributor licence", "CLA" | **0** | Doc 10 concedes v1.0 is "never without contributors". Accepting contributions with no licensing position creates a problem that is hard to unwind once contributions exist. |
| **G-3** | **No recruitment plan for Phase 1 participants.** "recruit" | **1**, inside a consequence clause | Phase 1 needs ~5 beginners and ~3 experienced developers (S2), a screen-reader user (S11) and a domain reviewer (S15). **Four spikes — including S2, the only one that can falsify the premise — cannot start.** This is the single largest practical gap in the plan. |
| **G-4** | **Internationalisation absent.** "i18n", "internationalis", "localis" | **0** | Not a defect for v0.1 — but a content format chosen without it is a format that cannot be translated later, and `RQ-24` picks that format in Phase 1. A one-paragraph position is enough; its total absence means the constraint will not be weighed. |
| **G-5** | **Data retention barely addressed.** "retention" | **1** | Principle 12 (`OD-07`) commits to the learner keeping their work, and no document says for how long local data is kept, when it is pruned, or what the learner is told. Partially covered by `RQ-20`; not covered as a requirement. |
| **G-6** | **Two unreconciled measurement systems.** cross-references between Phase 0 Doc 01 §8 success metrics and Phase 0.5 Doc 03 competency model | **0 in either direction** | Phase 0 defines eight measurable success criteria for the product. Phase 0.5 defines a six-level competency model for learners. Neither references the other. The product therefore has two ways of deciding whether it is working, with no stated relationship — and the success criteria are what `OD-08` would be judged against later. |
| **G-7** | **Expertise assumed, not held.** — | — | Phase 1 requires accessibility auditing (S11) and educational correctness review (S15). Neither skill is claimed anywhere, and `R14`'s mitigation is self-review by a single maintainer. Doc 09 rates this medium-high residual, which is honest, but no acquisition path is named. |
| **G-8** | **No learner-failure path.** — | — | M10's projects, and the MVP's harder units, will defeat some learners. What happens then — hints, a reduced path, an honest "come back later" — is undesigned. For the beginner persona this is the most likely outcome, not an edge case. |

---

## 3. What is consistent — checked and clean

Stated because a consistency report that lists only faults misrepresents the set.

- **Module ids** — M01…M10, X1…X3 used consistently across Docs 02, 05, 04, 10 and 13. No collisions, no renumbering (renumbering was explicitly rejected).
- **Risk ids** — `R1`…`R25` consistent; the 13 Phase 0 risks keep their ids; the 12 new ones continue the sequence without reuse.
- **Research question ids** — `RQ-01`…`RQ-26` consistent; no id reused with a changed meaning.
- **Decision ids** — `D-001`…`D-018` from Phase 0 referenced correctly; `OD-01`…`OD-08` and `C-01`…`C-28` internally consistent.
- **Phase 0 integrity** — `git diff HEAD` on all Phase 0 paths is empty; ADR-0001/0002/0003 are byte-identical to commit `a7bcada` by SHA-256; all 9 Phase 0 documents present. [VERIFIED by re-running the checks for this review, not by trusting Doc 12.]
- **ADR discipline** — ADR-0004 and ADR-0005 are new files, `Proposed`, superseding nothing, refining `D-013` by reference rather than by edit. No accepted ADR was touched.
- **No code** — no non-`.md`/`.pdf` file exists in the repository.
- **The MVP conclusion** — holds under every weighting tried, including my own de-correlated rescoring in Document 04. Only the margin is overstated, not the outcome.

---

## 4. Proposed correction set, in order of cost

| # | Correction | Files touched | Effort | Blocks anything? |
|---|---|---|---|---|
| 1 | `RQ-14` phase in the priority table (C-1) | 1 | minutes | `OD-01`'s tranche-3 condition reads wrong until fixed |
| 2 | 35–55× replaced in 7 places (C-3) | 7 | ~30 min | Appears in the acceptance criteria as evidence |
| 3 | Acceptance counts split and `AC-05-25` failed (C-5) | 1 | ~30 min | — |
| 4 | M09 debugging decoupled from System B (C-2) | 2 | ~1 h | Would block v0.6 if left |
| 5 | L6 redefined operationally (C-4) | 1–2 | ~2 h | **Blocks `OD-06`** |
| 6 | MVP matrix language and totals (Doc 04 §4) | 2 | ~1 h | ADR-0005 cites the margin |
| 7 | A recorded scope reduction for `R25` (Doc 04 §6) | 2 | ~1 h | `R25` has no real mitigation until then |

All seven are edits to documents that already exist. **None requires new analysis, and together
they are well under a day's work.** That is the basis for the judgment in Document 01 that
Phase 0.5 should be accepted as a *corrected* baseline rather than rejected: the direction is
sound, and the defects are in three numbers, one definition and one sequencing line.
