# 13 — Decision & Change Log

Phase 0.5 · Odyssey · 2026-12-03

Every change Phase 0.5 makes to Phase 0, with the specific requirement or decision it affects.

**Integrity statement, verified:**

- **No Phase 0 file was modified.** `git diff HEAD -- docs/phase0 docs/decisions README.md` returns empty.
- **No accepted ADR was edited.** ADR-0001, 0002, 0003 are byte-identical to commit `a7bcada`.
- **No Phase 0 file was deleted.** All 15 tracked files remain.
- Two genuine decision changes are recorded as **new** ADRs (ADR-0004, ADR-0005), not as edits.

---

## 1. Changes

### Reaffirmed without change

| ID | Decision | Evidence |
|---|---|---|
| `C-01` | **ADR-0002 — SQL Studio as MVP anchor: REAFFIRMED.** | Re-run against a formal 12-criterion matrix (Doc 10 §2). Scores 54 vs 45/41/33; ranks first or joint-first on 10 of 12; wins under every weighting tried except raw-demand-only. *Corrected G-4: the matrix double-counts tractability five times; the de-correlated margin is ≈5% (32.2 vs 30.6/29.0/25.4), not 20%. The conclusion is unchanged and was independently re-verified; the margin and the word "decisively" are withdrawn.* The expanded 10-module architecture did not weaken it — M04 still depends on nothing but the platform foundation. |
| `C-02` | **ADR-0001 — MVP-first scoping: REAFFIRMED and reinforced.** | The vision grew substantially (at least an order of magnitude larger than the MVP (the multiple is not estimable with the data available — correction G-3)), which strengthens rather than weakens the case for finishing one module first. |
| `C-03` | **ADR-0003 — free, open, self-hostable: REAFFIRMED.** | Unchanged. New modules (M09/M10) increase future infrastructure need, already covered by the per-phase cost disclosure. |

### Decisions refined — new ADRs raised

| ID | Change | Affects | Reasoning |
|---|---|---|---|
| `C-04` | **Minimum shared contracts defined at v0.1; provenance contract made mandatory.** → **ADR-0004** | Phase 0 `D-013` (learning engine minimal, generalise on second consumer) | `D-013` conflated *implementing* a shared engine (expensive early) with *defining* a shared contract (nearly free early, very expensive late). `R12` stands — no engine is built early — but the vocabulary is written down now. **Not a reversal; a refinement.** Doc 06 §1. |
| `C-05` | **v0.2 changed from "deepen SQL" to "thin second domain".** → **ADR-0005** | Phase 0 doc 05 §2 recommended build sequence | The MVP matrix's one genuine loss was reusability: a contract with one implementation is not a contract. A thin M01 slice at v0.2 gives the shared contracts a second real consumer and addresses SQL's weakest criterion (demand). Doc 10 §4. |

### Scope changes

| ID | Change | Affects | Reasoning |
|---|---|---|---|
| `C-06` | **M08 narrowed** from "CS Fundamentals" to "CS Foundations" (theory only). Git, testing, CI/CD, Docker, HTTP, secure coding moved out. | Phase 0 doc 05 §1 M08 | Phase 0 made M08 a grab-bag. Theory (unobservable, honestly modelled) and practice (observable, learnable only by doing) share no pedagogy. Doc 02 §1. |
| `C-07` | **M09 Engineering Practice added** `[RECOMMENDED]`, not committed. | New module | Distributed topics get taught by nobody; this is the largest gap in self-taught engineers. Doc 05. Owner decision `OD-01`. |
| `C-08` | **M10 Project Engineering Lab added** `[RECOMMENDED]`, not committed. | New module | **Phase 0's largest omission.** Its arc ended at understanding and never reached building; and no other module forces competency level L6. Doc 04. Owner decision `OD-02`. |
| `C-09` | **X2 Interview & Career added as a cross-cutting *mode*; a separate interview *module* REJECTED.** | Phase 0 had "mock interviews" as an undesigned engine feature | A separate interview curriculum would duplicate content against our top content risk, invert the product's purpose, and fragment mastery claims. Doc 02 §4. **A considered disagreement with the obvious reading of the brief.** |
| `C-10` | **X3 Content Platform elevated** from a requirement (FR-410) to a first-class subsystem. | Phase 0 FR-410, `RQ-07` | Phase 0 named content volume a *critical* risk and specified its mitigation as a file-format question. An internal contradiction. Doc 07 §1. |
| `C-11` | **M05 bidirectional diagram↔code consistency explicitly REJECTED.** One-directional generation and visualisation only; divergence reported, never silently reconciled. | Phase 0 doc 05 M05 | Unsolved in commercial CASE tooling with far greater resources. Promising it would be dishonest. Doc 02 §3. |

### Additions to v0.1 committed scope

Three additions, each cheap now and expensive to retrofit. **No module scope was added to v0.1.**

| ID | Change | Affects | Reasoning |
|---|---|---|---|
| `C-12` | **Provenance contract** (`real`/`derived`/`modelled`/`curated`) mandatory, non-defaulting, non-downgradable, test-asserted. | New; implements NFR-201–208 structurally | Phase 0 stated honesty as prose across nine documents. Prose erodes; a failing build does not. Retrofitting into five engines later is the expensive mistake. Doc 06 §4. |
| `C-13` | **Shared contract definitions** written at v0.1 (timeline, navigation, error/refusal, concept ids, assessment result, reproducibility envelope fields). Implementation only as M04 needs. | Refines `D-013` via `C-04` | Doc 06 §8. |
| `C-14` | **Low-bandwidth mode** added to v0.1. | New; mitigates `R5` | `R5` raised to High: P1 — mid-range laptop, weak connection — is both the least able to absorb the WASM payload and the one we most need to reach. Doc 08 §7. |

### Requirements sharpened

| ID | Change | Affects |
|---|---|---|
| `C-15` | **Engagement and competency data stored structurally separately**, not one store with a flag. | Strengthens FR-503. Every product that conflated them did so because the separation was a label that eroded. Doc 03 §11. |
| `C-16` | **`educationally-reviewed` status required to publish**; nine-point checklist used even when self-review. | New; mitigates `R14`. Doc 07 §5. |
| `C-17` | **Prediction must be locked before execution is permitted.** | New; without it competency level L2 is unmeasurable. Doc 03 §2, Doc 08 §8. |
| `C-18` | **Repeated learner failure on one item treated as evidence about the item**, not only about learners. | Phase 0 tracked failure only as a learner signal. Doc 07 §7. |
| `C-19` | **A language is not listed as supported until its execution *and* instrumentation are demonstrated.** | Hardens Phase 0 `D-008`. Doc 02 §3. |

### Framework and persona additions

| ID | Change | Affects |
|---|---|---|
| `C-20` | **Six-level competency model added** (conceptual → predictive → applicative → diagnostic → independent → transfer). | Fills a real gap: Phase 0 asserted mastery requires assessment (FR-503/504) with no model of what was measured. Doc 03. |
| `C-21` | **Brief's 8-stage progression rejected as stated**: "exposure" is an activity, not a competency; "demonstrated mastery" is the evidence standard applied at every level, not a terminal stage. | Doc 03 §1. A considered disagreement. |
| `C-22` | **Principles 11 and 12 added** — educational correctness is verified, not assumed; the learner keeps what they produce. | Doc 01 §6. |
| `C-23` | **Persona P7 (CS student) added.** | Phase 0 omitted a large, motivated audience that is the natural fit for the narrowed M08. No new module required. Doc 01 §4. |

### Risk changes

| ID | Change |
|---|---|
| `C-24` | **`R5` raised Medium → High** (WASM payload is a UX reachability problem, not only engineering). |
| `C-25` | **`R12` reduced Medium → Low** (`C-04` removes most of the pressure that created it). |
| `C-26` | **`R2` noted as worsened** by Phase 0.5's own vision expansion. |
| `C-27` | **12 new risks added** (`R14`–`R25`), each with owner, mitigation and residual. Doc 09 §2. |
| `C-28` | **13 new research questions added** (`RQ-14`–`RQ-26`), each with all eight required fields. Doc 11. |

---

## 2. What was considered and rejected

Recorded so that these are not silently revisited later.

| Rejected | Why |
|---|---|
| Reversing the SQL MVP decision | Loses the matrix under every weighting tried (Doc 10 §2). *Corrected G-4: "decisively" withdrawn — the de-correlated margin is ≈5%, not 20%. The conclusion stands; the margin was overstated.* |
| A separate Interview Preparation module | Content duplication, inverts product purpose, fragments mastery (`C-09`) |
| Bidirectional diagram↔code sync | Technically dishonest to promise (`C-11`) |
| Mandatory LLM grading of explanations or projects | Violates principle 9 |
| Certification or accredited credentials | We cannot confer accreditation |
| Company-specific interview question banks | Ages instantly; pure memorisation; no understanding value |
| Scores or rankings against other learners | Measures the cohort, not capability |
| A bespoke DSL or visual editor as the *primary* authoring path | Raises the contributor barrier exactly where `R6` needs it lowest |
| Gamification (streaks, badges, leaderboards) in v0.1 | Measures attendance; Phase 0 position unchanged |
| Building the full knowledge graph or competency engine now | `R12`; generalise on the second consumer |
| Renumbering modules so SQL becomes M05 | Would invalidate every Phase 0 and ADR-0002 reference for cosmetic tidiness |

---

## 3. Phase 0 decisions unchanged

`D-001` name · `D-002` location · `D-003` MVP-first · `D-004` SQL anchor · `D-005` free/open/self-hostable ·
`D-006` System B excluded from MVP · `D-007` System A before System B · `D-008` M02 starts at 2–3 languages
*(hardened by `C-19`)* · `D-009` dual pipeline + plan display · `D-010` drop the feature rather than fake it ·
`D-011` content as data · `D-012` no gating, deep-linkable, no account required · `D-014` modular monolith ·
`D-015` stack decision deferred · `D-016` deliverable consolidation · `D-017` no code in Phase 0/1 ·
`D-018` learner validation added to Phase 1.

`D-013` is **refined** by `C-04`, not reversed.

---

## 4. Outstanding owner decisions

| ID | Decision | Default if undecided |
|---|---|---|
| `OD-01` | Adopt **M09 Engineering Practice** into the product vision? | Not adopted; Phase 0's 8-module vision stands |
| `OD-02` | Adopt **M10 Project Engineering Lab** into the product vision? | Not adopted |
| `OD-03` | Accept **ADR-0004** (shared contracts + provenance at v0.1)? | Not accepted; `D-013` stands unrefined |
| `OD-04` | Accept **ADR-0005** (v0.2 = thin second domain)? | Not accepted; Phase 0's v0.2 stands |
| `OD-05` | Accept the three v0.1 additions (`C-12`, `C-13`, `C-14`)? | Not accepted; v0.1 exactly as Phase 0 specified |
| `OD-06` | Accept the six-level competency model? | Not accepted; FR-503/504 stand alone |
| `OD-07` | Accept principles 11 and 12? | Not accepted |
| `OD-08` | Approve Phase 0.5 and authorise Phase 1? | Phase 1 does not begin |

**Every default is "no change".** Phase 0.5 proposes; it does not adopt. Nothing in this review
alters committed scope until `OD-01`–`OD-08` are answered.

---

## 5. Owner decisions — 2026-12-04 `[OWNER-APPROVED]`

**`OD-01`–`OD-08` have been answered.** The section above is retained as the record of what was
*proposed*; this section records what was *decided*. The full register, with ten fields per decision,
is `../decisions/OWNER-DECISIONS-2026-12-04.md`.

| `OD` | Answered by | Owner's decision |
|---|---|---|
| `OD-01` | **`Q-7`** | **Accepted** — M09 adopted (T1/T2; **T3 research required**), M10 adopted as **concept only** |
| `OD-02` | **`Q-1`** | **Accepted** — the ten projects are **candidates**; **2–3 committed**; the gate before project 4 may not be removed |
| `OD-03` | **`Q-2`** | **Accepted with conditions** — ADR-0004 accepted; the `real`/`derived` boundary settled (*provenance describes the **claim**, not the mechanism*); enforcement is an **aim** pending `S13` |
| `OD-04` | — | **Deferred — not rejected.** ADR-0005's requirement survives; **spike `S18`** will test whether a conformance stub can replace a real second domain |
| `OD-05` | **`Q-3`** | **Accepted** — all three v0.1 additions; **`C-14` fixed at a five-item floor** (Doc 08 §7.1), unexpandable without a new owner decision |
| `OD-06` | **`Q-4`** | **Accepted with all seven conditions** — L4/L6 award standards corrected, L6 labelled a **proxy**, 90-day decay **withdrawn**, `AC-05-25` **restated** |
| `OD-07` | **`Q-5`** | **Accepted with all five conditions** — principles 11 and 12 **`[CONFIRMED]`**; a **standing limitation** records that independent educational review does not exist; new criterion **`AC-Q-G4`** |
| `OD-08` | **`Q-8`** | **Phase 1 authorised for 11 READY spikes.** 3 held on participants · 3 deferred · **`S12` and `S15` not authorised** |

### Changes the owner added, which no `OD` had asked about

| ID | Change | Nature |
|---|---|---|
| **`Q-10`** | **The professional first-release standard** — nine quality gates, ten criteria `Q-G1`…`Q-G10`, **dedicated studios non-negotiable**. New Doc 15. | **Owner-originated requirement.** Adds **no feature scope**; `[UNVALIDATED]` **+20–35%** on v0.1's engineering half. **Raises `R25`.** |
| **`Q-11`** | **v0.1's SQL curriculum reduced ~30 → ~12 units**, ending at the duplicate-row join. Deferred content → **v0.15**. | **The first subtraction from committed scope in the programme.** Pays for `Q-10`. |
| **`Q-9`** | **Phase 2, architecture and implementation NOT authorised.** | A constraint, not a change. |

`[CONSTRAINT]` **`Q-10` and `Q-11` together break this document's standing claim that v0.1 is
unchanged from Phase 0.** It is now Phase 0's module at a **narrower curriculum** and a **higher
quality bar**. Doc 10 §5.1 is the authority on what v0.1 now is; Doc 09 `R25` records what that cost
in mitigation strength.

### Corrections

Owner decision **`Q-6`** approved Phase 0.5 as a **corrected** baseline. **Nine corrections `G-1`…`G-9`**
were applied, with per-correction verification evidence, in
`../decisions/CORRECTIONS-2026-12-04.md`. Three of them — **`G-3`** (the withdrawn "35–55×"
multiplier), **`G-4`** (the withdrawn sensitivity figures and the word *"decisively"*) and **`G-9`**
(three wrong cross-references) — corrected claims made by **this document**.

### Still open

**Four owner choices and two unresolved findings** — content licence · contributor position/CLA ·
data-retention statement · internationalisation position · the **`Q-5`/`Q-8` conflict over `S15`** ·
the **`S12` → 6-of-8-success-criteria** consequence. All six in `16-open-owner-choices.md`.
**None has been resolved, defaulted or inferred.**
