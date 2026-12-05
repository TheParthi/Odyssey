# 12 — Phase 0.5 Acceptance Criteria

Phase 0.5 · Odyssey · 2026-12-03

Criteria are yes/no. "Mostly" is no. Status reflects **verified** checks, not assertions — the
verification commands and their output are in §4.

---

## 1. Phase 0.5 exit criteria

### Review completeness

| ID | Criterion | Status |
|---|---|---|
| AC-05-01 | Existing Phase 0 documentation read and critically assessed, not accepted because marked complete | ✅ All 15 files reviewed; three structural defects found (Doc 00 README §"Why this phase exists") |
| AC-05-02 | Repository structure and actual current state inspected | ✅ Verified at commit `a7bcada`; Phase 0 intact, no code present |
| AC-05-03 | Module inventory re-evaluated rather than retained by default | ✅ Doc 02 — M08 narrowed, two modules added, one mode added, one subsystem elevated |
| AC-05-04 | Every area named in the brief (A–J) evaluated | ✅ A→M08 · B→M01/M02 · C→M03 · D→M04 · E→M05 · F→M06 · G→M07 · H→**M09 new** · I→**M10 new** · J→**X2 mode, module rejected** |
| AC-05-05 | Omissions identified | ✅ 3 structural (no projects; practice as grab-bag; content under-specified) + 2 critical gaps (`R14`, `R15`) |
| AC-05-06 | Contradictions identified | ✅ Phase 0 named content volume critical then specified its mitigation as a file format (Doc 07 §1); `D-013` conflated defining with implementing (Doc 06 §1) |
| AC-05-07 | Existing decisions challenged, not endorsed by default | ✅ MVP re-run on a formal matrix (Doc 10); `D-013` refined; M08 scope changed |
| AC-05-08 | Proposals supported by reasoning, not added to impress | ✅ Each new module carries purpose, justification, feasibility, dependencies, risks and a gate; four candidate capabilities `[REJECTED]` with reasons (Doc 13 §2) |
| AC-05-09 | Claims distinguished by status throughout | ✅ 8-tag scheme, with `[DEFERRED]` and `[REJECTED]` added for this phase |

### Deliverables

| ID | Criterion | Status |
|---|---|---|
| AC-05-10 | Doc 01 Strategic Product Assessment | ✅ |
| AC-05-11 | Doc 02 Complete Module Architecture, per-module spec, new modules flagged | ✅ |
| AC-05-12 | Doc 03 Learning & Competency Framework | ✅ |
| AC-05-13 | Doc 04 Project Engineering Lab Specification | ✅ |
| AC-05-14 | Doc 05 Software Engineering Practice Specification | ✅ |
| AC-05-15 | Doc 06 Shared Platform & Engine Boundaries | ✅ |
| AC-05-16 | Doc 07 Content Platform & Authoring Strategy | ✅ |
| AC-05-17 | Doc 08 UX & Interaction Requirements | ✅ |
| AC-05-18 | Doc 09 Product & Technical Risk Review | ✅ |
| AC-05-19 | Doc 10 MVP & Roadmap Reassessment | ✅ |
| AC-05-20 | Doc 11 Updated Research Question Register | ✅ |
| AC-05-21 | Doc 12 Acceptance Criteria (this document) | ✅ |
| AC-05-22 | Doc 13 Decision & Change Log | ✅ |
| AC-05-23 | Doc 14 Revised Phase 1 Plan | ✅ |
| AC-05-24 | Dedicated Phase 0.5 directory, indexed | ✅ `docs/phase0.5/`, 15 files |

### Substantive requirements

| ID | Criterion | Status |
|---|---|---|
| AC-05-25 | Competency model defines measurable stages per level | **⚠️ RESTATED — owner decision Q-4, condition 5.** See the note below. |

`[OWNER-APPROVED Q-4.5]` **`AC-05-25` restated, 2026-12-04.**

| | |
|---|---|
| **Original wording** | *"Competency model defines measurable stages per level"*, marked ✅ with the evidence *"Doc 03 §2 — six levels, each with required evidence and how it can be faked"*. |
| **The problem** | **Overstated, not false.** Four of the six levels (L1, L2, L3, L5) have fully measurable evidence standards. **L4 and L6 each required a component that cannot be verified** — L4's cause statement and L6's written justification. A criterion claiming *measurable* stages for *every* level was therefore not met as written. |
| **What was corrected first** | An earlier draft of this review declared `AC-05-25` **false** and L6 **unawardable by construction**. That was **wrong and is withdrawn** — L6's application component is auto-gradable, so a mastery claim never rested on self-report alone. The defect was narrower than claimed and affected L4 too. Recorded in `../phase0.5-owner-review/09-comprehensive-owner-review-record.md` §1. |
| **Restated wording** | **"The competency model defines, for each of its six levels, an evidence standard whose award-gating component is machine-verifiable. Where a level's evidence also includes a learner statement that cannot be verified (L4's cause, L6's justification), that statement is recorded as self-report and is explicitly not award-gating. L6 is labelled a proxy for transfer, not a measurement of it."** |
| **Status against the restated wording** | ✅ **Met** — by the Q-4 corrections applied to Doc 03 §2, §2.1 and §5.1, not by the original text. |
| **Why restate rather than fail** | The model's substance was sound; its *claim* was too strong. Failing the criterion would have implied the six-level model needed replacing, which owner decision Q-4 explicitly rejected. **The correction is to the claim, not to the model.** |

`[CONSTRAINT]` The restated criterion is **weaker** than the original, and deliberately so. It no
longer promises that every level is fully measurable — because two are not. Anything downstream that
relied on the original phrasing (*"measurable stages per level"*) must be read against this wording
instead.
| AC-05-26 | Brief's 8-stage progression critically assessed, not adopted wholesale | ✅ Doc 03 §1 — two stages rejected with reasoning |
| AC-05-27 | Shared contracts specified **without** a universal execution engine | ✅ Doc 06 §2–3 — shared platform + 5 domain engines; shared only where identical across ≥3 domains |
| AC-05-28 | Reproducible execution addressed | ✅ Doc 06 §5 — envelope defined; absent from Phase 0 entirely |
| AC-05-29 | Content treated as a major subsystem with estimated authoring cost | ✅ Doc 07 — model, workflow, validation, review, templates, **100–200 h MVP estimate** |
| AC-05-30 | Educational quality review process defined | ✅ Doc 07 §5 — review statuses + 9-point checklist; mitigates `R14` |
| AC-05-31 | MVP re-evaluated against a consistent matrix across all 12 required criteria | ✅ Doc 10 §2, plus a sensitivity check under 5 weightings |
| AC-05-32 | Dependency-driven roadmap produced | ✅ Doc 10 §5 — v0.1→v1.0, each with status and gate |
| AC-05-33 | UX requirements produced **without** designing the interface | ✅ Doc 08 — principles, IA, patterns, 12-group interaction inventory; no interface designed |
| AC-05-34 | Shared vs domain-specific interaction patterns determined | ✅ Doc 08 §1 |
| AC-05-35 | Risk register extended; every risk has mitigation, residual and owner | ✅ Doc 09 — 13 re-scored, 12 new; 2 severities changed with reasons |
| AC-05-36 | No risk marked mitigated without evidence | ✅ `R14`'s only mitigation flagged **unvalidated** and assigned spike S15 |
| AC-05-37 | New research questions carry all 8 required fields | ✅ Doc 11 — 13 questions, each with question, why, evidence, method, timebox, criteria, dependents, consequences-per-outcome |
| AC-05-38 | Open-source strategy: no assumed licences or maintenance status | ✅ Doc 11 `RQ-23` + spike S16; free-to-learn vs free-to-operate kept distinct (Doc 01 §8) |
| AC-05-39 | Product ambition distinguished from committed scope | ✅ Doc 10 is the sole statement of commitment; `[DEFERRED]` tag exists for this; risk `R25` names the hazard |
| AC-05-40 | Vision not reduced merely because implementation is hard | ✅ Vision expanded substantially (at least an order of magnitude larger than the MVP (the multiple is not estimable with the data available — correction G-3)); nothing removed from the vision. **Restated under correction G-3** — the former "~35–55×" figure had no derivation and is withdrawn. Note: v0.1's committed curriculum *was* reduced under owner decision Q-11, which is a quality decision, not a vision reduction. |
| AC-05-41 | Implementation not promised merely because a feature is desirable | ✅ Only v0.1 committed; M09/M10 `[RECOMMENDED]` and un-adopted pending `OD-01`/`OD-02` |
| AC-05-42 | Every major decision states what, why, alternatives, why stronger, residual risk, evidence still needed | ✅ ADR-0004, ADR-0005, and Doc 13 |

### Execution restrictions — verified

| ID | Criterion | Status |
|---|---|---|
| AC-05-43 | No production code written | ✅ **Verified** — zero non-`.md`/`.pdf` files in the repository |
| AC-05-44 | Application not initialised; no dependencies installed; no stack chosen | ✅ No manifest, config or lockfile exists |
| AC-05-45 | No module implemented (SQL studio, DSA visualiser, engine, database, UI) | ✅ Nothing implemented |
| AC-05-46 | Phase 1 not started | ✅ No spike executed |
| AC-05-47 | **No Phase 0 documentation deleted or overwritten** | ✅ **Verified** — `git diff HEAD` on all Phase 0 paths returns empty; all 9 Phase 0 files present |
| AC-05-48 | **No accepted ADR silently changed** | ✅ **Verified** — ADR-0001/0002/0003 byte-identical to `a7bcada` by SHA-256 |
| AC-05-49 | Decision changes recorded as **new** ADRs | ✅ ADR-0004, ADR-0005 created as `Proposed`, superseding nothing |
| AC-05-50 | Unverified technical claims not assumed true | ✅ All engine, licence, tooling and NFR claims carry `[OPEN]`/`[UNVALIDATED]` with an owning question |
| AC-05-51 | Every proposed change references the requirement or decision it changes | ✅ Doc 13 — 28 changes, each referencing its Phase 0 target |

### Owner approval

| ID | Criterion | Status |
|---|---|---|
| AC-05-52 | Executive summary with all 12 required elements delivered | ✅ Delivered in the session report |
| AC-05-53 | Outstanding owner decisions listed with defaults | ✅ Doc 13 §4 — `OD-01`…`OD-08`, **every default "no change"** |
| AC-05-54 | **Owner has reviewed and approved Phase 0.5** | ⬜ **PENDING** |
| AC-05-55 | **Phase 1 not begun before approval** | ✅ Holding |

---

## 2. Acceptance status

| | |
|---|---|
| Phase 0.5 criteria defined (`AC-05-*`) | **55** — one of which (`AC-05-25`) is **restated** under owner decision Q-4 |
| ✅ Verified complete | **54** |
| ⬜ Pending owner action | **1** (`AC-05-54`) |
| ❌ Failed | **0** |
| **v0.1 criteria added by owner decision** | **16 — none met, no code exists** |
| ↳ `Q-G1`…`Q-G10` (owner decision **Q-10**) | `15-professional-first-release-standard.md` §3 |
| ↳ `AC-Q-C14-1`…`AC-Q-C14-5` (owner decision **Q-3**) | `08-ux-and-interaction.md` §7.1 |
| ↳ `AC-Q-G4` (owner decision **Q-5**, condition 3) | §2.1 below |

### 2.0 `AC-MVP-13` is now contradicted by `Q-11` — unresolved

**Found while applying the decisions; it is not something any decision anticipated.**

Phase 0's `AC-MVP-13` (`../phase0/08-acceptance-criteria.md:94`) reads:

> *"Full MVP curriculum published: fundamentals → window functions, transactions, indexes,
> normalisation."*

**Owner decision `Q-11` makes that unachievable at v0.1 by design.** Window functions, transactions,
indexes and normalisation were all deferred to **v0.15**. `AC-MVP-13` describes a curriculum the owner
has deliberately decided v0.1 will not ship.

| | |
|---|---|
| **Why it was not fixed** | **`AC-MVP-13` lives in Phase 0, which must remain byte-identical to its committed baseline.** Editing it is not available, and would be the wrong instrument anyway — Phase 0 recorded what was true when it was written. |
| **What `Q-11` actually did** | It did **not** relax `AC-MVP-13`. It **moved the criterion's subject from v0.1 to v0.15.** `AC-MVP-13` remains the acceptance criterion for the **full MVP curriculum**; v0.1 is now a **smaller release than Phase 0's MVP**, and v0.15 is where `AC-MVP-13` comes due. |
| **Why that reading is not a dodge** | It is the only reading consistent with `Q-11`'s own condition that the deferred content be **preserved, not deleted**. If the content were deleted, `AC-MVP-13` would be failed. Deferred, it is **not yet due**. |
| **What is still wrong** | **Phase 0 has no "v0.15".** The version did not exist when `AC-MVP-13` was written, so no Phase 0 document can say the criterion applies to it. **The mapping lives only here and in Doc 10 §5.1** — in exactly the position correction `G-9` flagged as dangerous: a claim held in two places and authoritative in neither. |
| **Status** | ⚠️ **`[OPEN]` — a documentation conflict with a defensible reading, not a resolved one.** It needs an owner decision at the v0.1 release gate: either restate `AC-MVP-13`'s scope in a Phase 1 or Phase 2 document that *can* be edited, or accept that v0.1 ships against a criterion it does not meet and say so plainly in the release notes. |

`[CONSTRAINT]` **No Phase 0 file was touched to make this go away**, and `AC-MVP-13` is **not** marked
met, waived or restated here. This section records the conflict; it does not resolve it.

---

`[CONSTRAINT]` **Two different kinds of criterion now live in this document and must never be
conflated.** `AC-05-*` are **Phase 0.5 process criteria** — did we write the documents, did we
preserve Phase 0 — and 54 of 55 are met. `Q-G*`, `AC-Q-C14-*` and `AC-Q-G4` are **v0.1 product
criteria**, and **not one of them is met, because there is no product.** Reporting a combined
percentage would be meaningless.

> **Phase 0.5 is NOT complete.** `AC-05-54` is unmet, and the brief is explicit: *"Do not mark
> Phase 0.5 complete merely because the documents have been written."* The documents are
> written and self-verified. **Acceptance requires the owner.**

### 2.1 `AC-Q-G4` — principle 12 non-silence `[OWNER-APPROVED Q-5.3]`

Owner decision **Q-5** confirmed principle 12 — *"the learner keeps what they produce"* — and
condition 3 required **a new testable acceptance criterion**, because the principle as written was
satisfied by merely *having* storage. The risk it addresses (`R15`, data loss) is caused not by
missing persistence but by **silence**: a learner who does not know their work lives in a browser
profile cannot protect it.

| | |
|---|---|
| **ID** | `AC-Q-G4`. **The same obligation as quality criterion `Q-G4` in Doc 15 §3** — one requirement recorded in two registers, because it arose from two separate owner decisions (Q-5 condition 3 and Q-10). Satisfying one satisfies both. |
| **Criterion** | **v0.1 does not store learner work silently.** Three behaviours are observable on a clean browser profile: **(a)** a first-run disclosure stating where work is stored and what can delete it; **(b)** an explicit persistent-storage request, with the outcome surfaced to the learner; **(c)** a proactive export prompt, triggered by accumulated work rather than only available on demand. |
| **Falsifiable how** | Load v0.1 on a clean profile and complete one unit. If any of (a), (b) or (c) does not occur, the criterion fails. Each is independently testable. |
| **Not satisfied by** | A settings page containing an export button. An entry in the documentation. A disclosure shown only after work exists. |
| **Status** | ⬜ **Not met — no code exists.** |
| **Carries** | Doc 01 principle 12 · Doc 09 `R15` · Doc 15 §3 `Q-G4` |

`[OPEN]` Condition (c)'s trigger threshold is **not specified** — "accumulated work" is not a number.
Setting it needs real usage data; a figure invented now would be arbitrary. **The obligation to have
a trigger is fixed; its value is Phase 3.**

`[OPEN]` **Condition (a) depends on an unresolved owner choice.** A first-run disclosure of where
work is stored and what may delete it is, in substance, a **data-retention statement** — and the
retention position is one of the four choices the owner has not made (Doc 16). `AC-Q-G4` cannot be
*fully* specified until it is. **No retention period has been invented here.**

---

### Classification of this phase's output

| Classification | Items |
|---|---|
| **Completed** | 14 documents + 2 new ADRs + index; Phase 0 integrity verified; 55 criteria defined and 54 verified. **Plus, under the owner's decisions of 2026-12-04:** Doc 15 (professional first-release standard), Doc 16 (open owner choices), the decision register and correction table in `../decisions/`, and 16 new v0.1 criteria — **none met**. |
| **Recommended** | M09, M10, X2 mode, X3 elevation, competency model, principles 11–12, persona P7, ADR-0004, ADR-0005, three v0.1 additions |
| **Awaiting evidence** | 13 new research questions; `R14`'s mitigation (S15); all `[UNVALIDATED]` NFR targets; `RQ-19` template coverage; persona validity |
| **Awaiting owner approval** | `OD-01`…`OD-08` |
| **Rejected** | Separate interview module; bidirectional diagram↔code sync; mandatory LLM grading; certification; company question banks; learner rankings; bespoke DSL as primary authoring path; "exposure" and "demonstrated mastery" as competency levels; module renumbering |

---

## 3. Phase 1 entry conditions

Phase 1 may begin only when **all** hold:

1. `AC-05-54` — owner has reviewed Phase 0.5.
2. `OD-08` — Phase 1 explicitly authorised.
3. `OD-01`–`OD-07` answered, or consciously deferred with the "no change" defaults accepted.
4. The revised plan (Doc 14) is accepted, or amended by the owner.

`[OWNER-APPROVED 2026-12-04]` **Conditions 1, 2 and 3 are now met.** The owner reviewed Phase 0.5
(`AC-05-54`), authorised Phase 1 (`OD-08`, owner decision **Q-8**) and answered `OD-01`–`OD-07` via
decisions **Q-1**…**Q-7**. Condition 4 is met for the spikes Q-8 names **READY**; Doc 14 was revised
to match that authorisation.

**Phase 1 is authorised for the READY spikes only.** `S2`, `S5`'s reader trial and `S11` are **HELD**
on participants; `S9`, `S10` and `S14` are **DEFERRED**; `S12` and `S15` remain **optional and not
authorised**. Register: `../decisions/OWNER-DECISIONS-2026-12-04.md`.

`[CONSTRAINT]` **Phase 2, architecture and implementation remain unauthorised** — owner decision
**Q-9**. Authorising research is not authorising building.

---

## 4. Verification record

Run at `E:\odyssey`, 2026-12-03, against commit `a7bcada`.

| Check | Command | Result |
|---|---|---|
| Phase 0 unmodified | `git diff --stat HEAD -- docs/phase0 docs/decisions/ADR-000{1,2,3}* docs/decisions/DECISION-LOG.md docs/README.md README.md` | **empty** — no modifications |
| ADRs byte-identical | SHA-256 of working copy vs `git show a7bcada:…` for ADR-0001/0002/0003 | **all three IDENTICAL** |
| Phase 0 files present | `ls docs/phase0/*.md \| wc -l` | **9** — all present |
| Phase 0.5 complete | `ls -1 docs/phase0.5/` | **15 files** (14 documents + index) at 2026-12-03. **Now 17** — Doc 15 and Doc 16 were added on 2026-12-04 under owner decisions Q-10 and Q-5/G-7. |
| No code written | `find . -type f ! -name '*.md' ! -name '*.pdf'` (excluding `.git`) | **none** — documentation only |

`[CONSTRAINT]` **These are self-checks.** They verify process compliance — that Phase 0 was
preserved, that no code was written, that every required deliverable exists. They **cannot**
verify that the analysis is correct, that the competency model works, that the personas are
real, or that any proposal is a good idea. Those require the owner's review (`AC-05-54`) and
the Phase 1 evidence. **A self-verified document set is not a validated one**, and treating
the ✅ column as more than it is would be exactly the kind of overclaiming this product exists
to avoid.
