# Phase 1 — research execution

| | |
|---|---|
| **Status** | **Research complete to the limits of owner decision `Q-8`. Phase 2 entry gates NOT met — 2 of 7 pass.** |
| **Closure pass** | **The record was audited against its raw evidence** (`22`). No fabricated evidence, no conclusion overturned, **11 defects — 5 material**, 8 corrected. Then: technical blocker options (`23`), the human-validation plan (`24`), the twelve-decision package (`25`), the classified exit assessment (`26`), and repository protection plus the roadmap (`27`). |
| **Authority** | `Q-8`, 2026-12-04 — eleven authorised spikes. `../decisions/OWNER-DECISIONS-2026-12-04.md` §8 |
| **Plan as approved** | `../phase0.5/14-revised-phase1-plan.md` — **unchanged**, plus **Annexe A** (execution results) |
| **Executed** | 11 of 11 authorised spikes — 7 complete, 3 partial, 1 blocked on owner input — **plus 7 follow-on runs in a second pass** (`00` §5.1) |
| **Not touched** | `S2`, `S5` reader trial, `S11` (held) · `S9`, `S10`, `S14` (deferred) · `S12`, `S15` (not authorised) |
| **Research code** | **`E:\odyssey-phase1-spikes` — outside this repository by design.** Not production code. |

---

## Read in this order

| # | Document | What it is for |
|---|---|---|
| **1** | **`19-phase1-final-report.md`** | **Start here.** Sections A–J: summary, results, feasibility, risk, owner decisions, completion, readiness, integrity, next actions. |
| **2** | **`27-roadmap-to-phase2.md`** | **What to do next, in order — and §1.4's Git commands, which protect everything else. Ten minutes.** |
| **3** | **`25-owner-decision-package.md`** | **The decision instrument.** Twelve decisions × nine fields: statement, necessity, options, trade-offs, cost and risk, dependencies, latest responsible point, recommendation, cost of postponing. |
| **4** | **`26-phase1-exit-assessment.md`** | **PASS / FAIL / PARTIAL / BLOCKED / NOT VERIFIED** for every gate and completion condition, plus four conditions no gate names. |
| **5** | **`22-independent-audit.md`** | **The record re-verified against its evidence, adversarially.** Read it before trusting document 1. |
| **6** | **`23-technical-blockers.md`** | Why PGlite fails `NFR-102`/`NFR-103`, and **26 options across six blockers** on ten dimensions each. No technology selected. |
| **7** | **`24-human-validation-plan.md`** | **The twelve things only people and real devices can answer.** All unexecuted. |
| 8 | `17-owner-decision-sheet.md` | The Phase 1 **evidence trail** for the twelve decisions. `25` is what to decide from. |
| 9 | `18-phase2-readiness.md` | Gate-by-gate evidence and reasoning. **`26` holds the classifications.** |
| 10 | `00-research-execution-register.md` | What ran, what did not, dependency compliance, stop rule, **the audit record (§6.5)**, continuation point. |
| 11 | `12-risk-register-update.md` | Evidence-based risk movements. Zero downgrades. |
| 12 | `13-technical-feasibility.md` · `14-product-feasibility.md` | The two feasibility syntheses. |
| 13 | `20-nfr-validation.md` | **Gate 2**: all six `[UNVALIDATED]` NFR targets against measurement. **2 fail.** |
| 14 | `21-dependency-register.md` | **Gate 3**: 8 packages, health and licence obligations. **Passes.** |
| 15 | `15-research-limitations.md` | **What the evidence cannot support**, plus full reproduction instructions for both passes. |
| 16 | `16-traceability.md` | Research questions ↔ evidence ↔ decisions ↔ acceptance criteria ↔ gates. |
| 17 | `01`–`11` | Individual spike evidence records, one per spike, consistent structure. |

## The spike records

| | Spike | Status |
|---|---|---|
| `01` | `S1` engine benchmark + lazy load | COMPLETE |
| `02` | `S3` SQL parser evaluation | COMPLETE |
| `03` | `S4` intermediate-rows prototype | COMPLETE — **the most important spike in Phase 1** |
| `04` | `S5` core authoring format + cost | PARTIAL — cost **BLOCKED** |
| `05` | `S6` editor evaluation | PARTIAL — mobile layout measured; **no screen reader, no soft keyboard** |
| `06` | `S7` persistence + durability | PARTIAL — no Safari/iOS, quota not reached |
| `07` | `S8` technology stack | **BLOCKED ON OWNER INPUT** |
| `08` | `S13` provenance enforcement | COMPLETE |
| `09` | `S16` dependency health | COMPLETE |
| `10` | `S17` reproducibility envelope | COMPLETE |
| `11` | `S18` second-domain conformance | COMPLETE |

## Constraints that govern this directory

`[CONSTRAINT]` **Phase 2 is not authorised** (`Q-9`). Nothing here authorises design, implementation,
a studio, a schema, a service, a stack installation, UX work, or a change to Git state.

`[CONSTRAINT]` **The product premise was not validated.** `S2` is held by the owner's own decision and
**no learner has used anything built in Phase 1.**

`[CONSTRAINT]` **Nothing in Phase 1 validated educational correctness.** `S15` is unauthorised.
`S5`'s content CI is a machine control over mechanically checkable claims, explicitly not a substitute.

`[CONSTRAINT]` **`Q-11`'s curriculum boundary was not expanded** — ~12 units, terminating at
duplicate-row join behaviour, deferred content preserved rather than deleted.

`[CONSTRAINT]` **Two of Phase 0's performance targets are unachievable with PGlite** — `NFR-102` and
`NFR-103`, because the engine needs ~2.3 s to boot with every byte cached. `20-nfr-validation.md`.

`[CONSTRAINT]` **The research is not backed up.** The repository's only commit is `a7bcada`, Phase 0
only; there is **no remote**; **64 untracked files and ~143,700 words sit on one disk.** Git state is
the owner's to change — `27` §1.4 gives the exact commands. **Ten minutes, and the only loss on this
list that is irreversible.**

`[CONSTRAINT]` **Where these documents disagree with an earlier one, the owner-decision register
governs** — `../decisions/OWNER-DECISIONS-2026-12-04.md`.
