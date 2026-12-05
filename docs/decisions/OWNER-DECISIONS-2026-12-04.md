# Owner Decisions — 2026-12-04

| | |
|---|---|
| **Date** | 2026-12-04 |
| **Decided by** | Project owner |
| **Decisions** | `Q-1` … `Q-11` |
| **Source of the questions** | The comprehensive owner-review report, recorded at `../phase0.5-owner-review/09-comprehensive-owner-review-record.md` §9 |
| **Covers** | `OD-01` … `OD-08` (owner-decision guide, `../phase0.5-owner-review/03-owner-decision-guide.md`), the nine `§G` corrections, and two owner-originated requirements |
| **Status** | **Normative.** Where a Phase 0.5 document and this register disagree, **this register governs** and the document is wrong. |
| **Does not authorise** | Phase 2, system architecture, design or implementation — see `Q-9`. |

---

## 0. How to read this

Each decision below carries ten fields. Three of them are the ones that matter later:

- **Source evidence** — where the question came from. A decision with no source is a decision nobody asked for.
- **Research dependencies** — what evidence the decision is still waiting on. A decision that depends on nothing is rare and worth noticing.
- **Status** — one of five classes defined in §13. **`APPLIED` and `APPROVED` are not the same thing.**

`[CONSTRAINT]` **Nothing in the Phase 0 baseline was modified to record any of these decisions.**
`docs/phase0/` and ADR-0001/0002/0003 remain byte-identical to commit `a7bcada`. Verified in §14.

---

## 1. `Q-1` — `OD-02`: how many projects does M10 commit to?

| Field | Content |
|---|---|
| **ID** | `Q-1` (resolves `OD-02`, and ambiguity `OD-02-a`) |
| **Original question** | Document 04 describes **ten** engineering projects and also states that only **2–3** ship at v1.0. Are the ten a committed catalogue or a candidate pool? At 28–56 h each, ten projects is **280–560 h** — comparable to the entire MVP. |
| **Owner-approved answer** | **The ten are candidates. Only 2–3 are committed.** Reading 1 of the two the review offered. |
| **Conditions** | 1. The **evaluation gate before project 4** is preserved and **may not be removed**. 2. The 280–560 h reading is **rejected** as a scope statement. 3. M10 remains vision-only — `[CONFIRMED]` as a concept, uncommitted as work. |
| **Source evidence** | `../phase0.5-owner-review/03-owner-decision-guide.md` `OD-02`; `../phase0.5-owner-review/04-scope-and-mvp-reality-check.md`; Doc 04 §§ project catalogue + v1.0 statement |
| **Affected documents** | `../phase0.5/04-project-engineering-lab.md` (applied), `../phase0.5/10-mvp-and-roadmap.md` (M10 at v1.0, unchanged) |
| **Acceptance criteria** | None new. The gate before project 4 is the control. |
| **Research dependencies** | None. This is a scope-reading decision. |
| **Implementation implications** | None at v0.1 — M10 is the most dependent module and is correctly last. Prevents ~280–560 h of phantom scope entering any later plan. |
| **Status** | ✅ **APPLIED** |

---

## 2. `Q-2` — the `real` / `derived` provenance boundary

| Field | Content |
|---|---|
| **ID** | `Q-2` (resolves ambiguity `OD-03-a`) |
| **Original question** | The provenance contract defines four categories but **never says where `real` ends and `derived` begins** at the one case it exists for: a SQL pipeline stage whose rows came from a real engine, decomposed by **our** model (`R3`). |
| **Owner-approved answer** | **Provenance describes the nature of the *claim being made*, not the mechanism that produced the value.** A decomposed pipeline stage is therefore **`derived`** — the rows are real, but the claim *"this is what the engine did at this stage"* is ours. |
| **Conditions** | 1. **All four categories preserved** — `real`, `derived`, `modelled`, `curated`. None collapsed. 2. A short **required reason** is added to every `modelled` value. 3. Contract rules 4 and 5 (automatic build failure on violation) are softened from *established properties* to **aims**, pending `RQ-21`/`S13`. |
| **Source evidence** | `../phase0.5-owner-review/03-owner-decision-guide.md` `OD-03`; `../phase0.5-owner-review/05-adr-0004-and-0005-review.md` W-D; Phase 0 risk `R3`; Doc 06 §4 |
| **Affected documents** | `../phase0.5/06-platform-and-engine-boundaries.md` §4 (applied — rule + six-case table), `ADR-0004-shared-contracts-and-provenance.md` (owner-decision addendum) |
| **Acceptance criteria** | Existing Doc 06 criteria. `Q-G9` (engines testable without UI) is the nearest new one. |
| **Research dependencies** | **`RQ-21` / spike `S13`** — whether the four violation classes are mechanically catchable. `S13` is authorised, **after `S8`**. |
| **Implementation implications** | Settles the contract's hardest case before any engine is written, which was the whole point of deciding it at Phase 0.5. The build-failure *mechanism* remains unvalidated; what v0.1 commits to is provenance as a **mandatory, non-defaulting field**. |
| **Status** | ✅ **APPLIED** · 🔬 mechanism pending `S13` |

---

## 3. `Q-3` — `C-14`: the low-bandwidth minimum scope

| Field | Content |
|---|---|
| **ID** | `Q-3` (resolves ambiguity `OD-05-a`) |
| **Original question** | Change `C-14` added low-bandwidth mode to v0.1, but **no document defined its floor**. "Low-bandwidth mode" could mean four behaviours or a service-worker caching architecture. |
| **Owner-approved answer** | **Accept the proposed five-item minimum, unexpanded.** Items **1–4** are v0.1 product requirements; **item 5** is measurement. |
| **Conditions** | 1. **Do not expand `C-14` beyond the five items** without new evidence **and** a separate owner decision. 2. Everything else — caching strategy, partial engines, service-worker design — is **Phase 2**. 3. The five items were to be **retrieved verbatim from the owner-review report, not reconstructed.** |
| **Source evidence** | `../phase0.5-owner-review/09-comprehensive-owner-review-record.md` **§5** (the five items, verbatim) — the source actually cited when applying this. Also `03-owner-decision-guide.md` `OD-05`; Phase 0 risk `R5`; Doc 08 §7 |
| **Affected documents** | `../phase0.5/08-ux-and-interaction.md` **§7.1 new** (applied), §7 table, §9 v0.1 table; `../phase0.5/09-risk-review.md` `R5` row; `../phase0.5/15-professional-first-release-standard.md` §3.3 |
| **Acceptance criteria** | **`AC-Q-C14-1` … `AC-Q-C14-5`** (new). `AC-Q-C14-5` is the same obligation as `Q-G6`. |
| **Research dependencies** | **`S1`** — instruments items 2, 3 and 5, and sets item 5's numbers. `S1` is authorised and first. |
| **Implementation implications** | Items 1–4 are **architectural**: "lesson text renders without the engine loaded" constrains how the page is composed, and retrofitting it is expensive. Items 2 and 3 are unverifiable without item 5's instrumentation, so item 5 is load-bearing despite being "only" measurement. |
| **Status** | ✅ **APPLIED** |

---

## 4. `Q-4` — `OD-06`: the six-level competency model

| Field | Content |
|---|---|
| **ID** | `Q-4` (resolves `OD-06`) |
| **Original question** | Adopt the six-level competency model (L1 Conceptual → L6 Transfer)? The review found that **L4's cause statement and L6's written justification cannot be verified**, which made `AC-05-25` — *"measurable stages per level"* — overstated. |
| **Owner-approved answer** | **Accept the six-level model with all seven conditions.** Explicitly: **correct `AC-05-25` as recommended rather than incorrectly declaring it false.** |
| **Conditions** | 1. **L6** awarded on L3-or-above performance on an item from a domain where the concept was never taught; labelled an **explicit proxy**; justification **optional, unscored, not award-gating**. 2. **L4** awarded on a **verified repair**; cause statement required of the learner but **recorded as self-report, not award-gating**. 3. `RQ-15` (automatic verification of a stated cause) **deferred to pre-v0.6**; conditions 1–2 are designed to work **without** its answer. 4. The **90-day decay default is withdrawn**; the horizon ships **unset** until `RQ-16` supplies a basis. 5. **`AC-05-25` restated**, not failed. 6. **Reconcile the model with Phase 0 §8's eight success criteria.** 7. **Retain §11's structural separation** of engagement and competency data. |
| **Source evidence** | `../phase0.5-owner-review/03-owner-decision-guide.md` `OD-06`; `09-comprehensive-owner-review-record.md` §1 (the withdrawn "unawardable" claim) and §3 (the seven conditions); Doc 03 §§2, 5, 10, 11 |
| **Affected documents** | `../phase0.5/03-competency-framework.md` §2 (L4/L6 rows), **§2.1 new**, §5.1, decay default, **§10.1 new** (reconciliation); `../phase0.5/11-research-questions.md` `RQ-15`; `../phase0.5/12-acceptance-criteria.md` `AC-05-25` **restated** |
| **Acceptance criteria** | `AC-05-25` **restated** — see `12-acceptance-criteria.md` §1, where both the original and restated wording are recorded. |
| **Research dependencies** | `RQ-15` (deferred, pre-v0.6) · `RQ-16` (decay horizon) · **`Q-G3`** makes L2 measurable; without prediction locking verified by test, L2 is not measurable at all. |
| **Implementation implications** | L2's measurement is the product's single most important learning measurement (Doc 03 §10) and is **enforced by UI behaviour**, not content. Condition 7's structural separation is a **storage-layer** constraint that must be respected from the first schema. |
| **Status** | ✅ **APPLIED** (conditions 1, 2, 4, 5, 6) · ✅ condition 3 applied via correction `G-6` · ✅ condition 7 **verified retained**, no change needed |

---

## 5. `Q-5` — `OD-07`: principles 11 and 12

| Field | Content |
|---|---|
| **ID** | `Q-5` (resolves `OD-07`) |
| **Original question** | Promote principle **11** (*educational correctness is verified, not assumed*) and principle **12** (*the learner keeps what they produce*) from `[RECOMMENDED]` to `[CONFIRMED]`? |
| **Owner-approved answer** | **Accept both, with all five conditions.** Explicitly: **do not claim independent educational review exists when it does not.** |
| **Conditions** | 1. Both principles promoted to **`[CONFIRMED]`**. 2. A **standing limitation** recorded, stating plainly that **independent educational review does not exist**. 3. A **new testable acceptance criterion** for principle 12's non-silence requirement. 4. A **data-retention statement** — *owner choice, not to be invented.* 5. **`RQ-25` / spike `S15` scheduled.** |
| **Source evidence** | `../phase0.5-owner-review/03-owner-decision-guide.md` `OD-07`; `09-comprehensive-owner-review-record.md` §4 (the five conditions); Doc 01 §principles; Doc 07 §5; risks `R14`, `R15` |
| **Affected documents** | `../phase0.5/01-strategic-product-assessment.md` principles 11–12 + standing limitation (applied); `../phase0.5/12-acceptance-criteria.md` **§2.1 new — `AC-Q-G4`**; `../phase0.5/16-open-owner-choices.md` §1.3 and §2 |
| **Acceptance criteria** | **`AC-Q-G4`** (new) — first-run disclosure, explicit persistent-storage request, proactive export prompt. Same obligation as `Q-G4`. |
| **Research dependencies** | `S7` (persistence + durability) informs condition 4 · **`S15` is condition 5's subject and is in conflict with `Q-8`** |
| **Implementation implications** | `AC-Q-G4` is **three observable behaviours on a clean profile**, which constrains first-run flow design. Condition 4's content cannot be written until the owner chooses a retention position. |
| **Status** | ✅ **APPLIED** (conditions 1, 2, 3) · ⬜ condition 4 **BLOCKED on owner choice** — `16-open-owner-choices.md` §1.3; **no retention period invented** · ⚠️ condition 5 **CONFLICTED with `Q-8`** — `16-open-owner-choices.md` §2 |

---

## 6. `Q-6` — approve the Phase 0.5 documents

| Field | Content |
|---|---|
| **ID** | `Q-6` (resolves `AC-05-54`, the only unmet Phase 0.5 criterion) |
| **Original question** | Approve the fourteen Phase 0.5 documents as the project baseline? |
| **Owner-approved answer** | **Approve as a *corrected* baseline.** All **nine §G corrections** to be applied. |
| **Conditions** | All nine applied, or — where owner-dependent — explicitly recorded as open rather than silently left. |
| **Source evidence** | `09-comprehensive-owner-review-record.md` **§2** (nine corrections, verbatim in substance); `../phase0.5-owner-review/06-consistency-and-gap-report.md` |
| **Affected documents** | Eight of the fourteen Phase 0.5 documents plus the README. Itemised in `CORRECTIONS-2026-12-04.md`. |
| **Acceptance criteria** | `AC-05-54` **now met.** |
| **Research dependencies** | None — corrections are factual or owner-decided. |
| **Implementation implications** | The baseline is now the **corrected** document set. The uncorrected version is in git history at `a7bcada` and must not be cited. |
| **Status** | ✅ **APPLIED** — 8 of 9 corrections applied, `G-7` **recorded as open by design** (its content is the four owner choices), `G-8` **delivered via `Q-10`** |

---

## 7. `Q-7` — accept the product-vision changes

| Field | Content |
|---|---|
| **ID** | `Q-7` (resolves `OD-01`) |
| **Original question** | Accept Phase 0.5's expansion of the product vision — two new modules (M09 Debugging, M10 Project Lab), one new mode, one subsystem? |
| **Owner-approved answer** | **Accept**, per `OD-01` and the `Q-4`/`Q-5` conditions. **M09 tranches T1 and T2 accepted; T3 is RESEARCH REQUIRED. M10 is concept only.** |
| **Conditions** | 1. M09 **T3 not accepted** — research required. 2. M10 **vision-only**, with `Q-1`'s 2–3-project commitment. 3. Each new module **names its gate**. 4. `[DEFERRED]` means uncommitted, per `R25`. |
| **Source evidence** | `../phase0.5-owner-review/03-owner-decision-guide.md` `OD-01`; `02-document-by-document-review.md` (the one **RESEARCH REQUIRED** verdict); Doc 02; Doc 05; Doc 10 |
| **Affected documents** | `../phase0.5/02-module-architecture.md` (M03 System B → **v0.7**, correction `G-2`); `../phase0.5/05-engineering-practice.md` §§65, 146 (M09 debugging from **stack traces and logs only**, correction `G-2`); `../phase0.5/04-project-engineering-lab.md` (`Q-1`) |
| **Acceptance criteria** | None new at v0.1 — none of this is in v0.1. |
| **Research dependencies** | `RQ-11` (System B go/no-go, v0.7) · `RQ-14` (execution infrastructure, **pre-v0.6**, correction `G-1`) · `R1` is research-grade and gates M09 T3 |
| **Implementation implications** | **None at v0.1.** The dependency inversion found by `G-2` — M09 depending on tracing infrastructure that arrives *later* — was removed by specifying debugging from stack traces and logs only. |
| **Status** | ✅ **APPLIED** |

---

## 8. `Q-8` — authorise Phase 1 research

| Field | Content |
|---|---|
| **ID** | `Q-8` (resolves `OD-08`) |
| **Original question** | Authorise the Phase 1 research programme? |
| **Owner-approved answer** | **READY — authorised:** `S1`, `S3`, `S4`, `S5` **core**, `S6`, `S7`, `S8`, `S13` *(after `S8`)*, `S16`, `S17` *(after `S1`/`S4`)*, **plus `S18`**. **HOLD:** `S2`, `S5`'s **reader trial**, `S11`. **DEFER:** `S9`, `S10`, `S14`. **`S12` and `S15` remain optional and NOT authorised.** |
| **Conditions** | 1. The **46–55 day** total stays an **estimate, never a schedule**. 2. Held, deferred and optional spikes kept **structurally separate** from authorised ones. 3. `S13` **after** `S8`; `S17` **after** `S1`/`S4`. 4. Doc 14 revised to match, with a **hypothesis and a falsification condition per spike** — neither plan had such a field. 5. A **stop rule** for multiple simultaneous negative results. 6. The **`S8`/`S13` circularity** addressed. |
| **Source evidence** | `09-comprehensive-owner-review-record.md` **§10** (the authorisation detail and the methodological gaps); `../phase0.5-owner-review/07-phase1-readiness-assessment.md` (**READY WITH CONDITIONS**, `P-1`…`P-4`) |
| **Affected documents** | `../phase0.5/14-revised-phase1-plan.md` — **rewritten** to this authorisation; `../phase0.5/12-acceptance-criteria.md` §3 (Phase 1 entry conditions now met) |
| **Acceptance criteria** | Per-spike **completion criteria** in Doc 14, which did not previously exist. |
| **Research dependencies** | This decision **is** the research programme. `S18` is **new and appears in no earlier document** — it arises from `OD-04` and asks whether a conformance stub can replace a real second domain at v0.2. |
| **Implementation implications** | **None — Phase 1 is research, not building.** Three spikes are **participant-blocked** (`S2`, `S5`'s reader trial, `S11`); `Q-G8` makes a **fourth** participant need, recorded in Doc 14 §7. |
| **Status** | ✅ **APPLIED** · ⚠️ `S15`'s exclusion **conflicts with `Q-5` condition 5** (§2 of `16-open-owner-choices.md`) · ⚠️ `S12`'s exclusion makes **6 of Phase 0 §8's 8 success criteria unmeasurable** (§3 of the same) |

---

## 9. `Q-9` — authorise Phase 2 / implementation

| Field | Content |
|---|---|
| **ID** | `Q-9` |
| **Original question** | Authorise Phase 2, the complete system architecture, or application code? |
| **Owner-approved answer** | **DO NOT AUTHORISE.** |
| **Conditions** | Absolute. Restated in the owner's own instruction: *"This is an execution task for approved documentation and planning changes. It is NOT authorization to start Phase 2, design the complete system architecture, or implement application code."* |
| **Source evidence** | Owner instruction, 2026-12-04; `09-comprehensive-owner-review-record.md` §9 `Q-9`; `../phase0.5-owner-review/07-phase1-readiness-assessment.md` |
| **Affected documents** | Recorded in `../phase0.5/12-acceptance-criteria.md` §3, `../phase0.5/15-professional-first-release-standard.md` §9, and here. |
| **Acceptance criteria** | **Negative criterion:** the repository contains **no non-`.md`/`.pdf` file**. Verified in §14. |
| **Research dependencies** | Phase 2 is gated on Phase 1's results, which do not exist. |
| **Implementation implications** | **No code. No architecture. No design.** `Q-10`'s standard states *requirements*; `Q-10` explicitly does not authorise acting on them. The owner-review report said so itself: *"what it does not justify: starting design or architecture now."* |
| **Status** | ✅ **APPLIED** — and it is the constraint every other decision was applied under |

---

## 10. `Q-10` — the professional first-release standard

| Field | Content |
|---|---|
| **ID** | `Q-10` — **owner-originated**, not a review question |
| **Original question** | *"The first build of Odyssey must already look and behave like a professional, production-quality software product. An MVP means a controlled and limited feature scope. It does not mean low product quality."* Adopt the nine quality gates and ten quality criteria as v0.1 acceptance criteria? |
| **Owner-approved answer** | **Adopt now, as v0.1 acceptance criteria.** Dedicated per-domain learning studios are **non-negotiable**. |
| **Conditions** | 1. Nine gates and ten criteria (`Q-G1`…`Q-G10`) become **v0.1 acceptance criteria**, traceable. 2. **Dedicated studios** — *"do not turn the platform into one generic screen where only the lesson text or content changes."* 3. The **shared-platform vs domain-specific split** recorded explicitly. 4. Paid for by `Q-11`, not added on top. |
| **Source evidence** | Owner instruction, 2026-12-04 (PART 2); `09-comprehensive-owner-review-record.md` **§6** (nine gates), **§7** (ten criteria), **§8** (cost) |
| **Affected documents** | **`../phase0.5/15-professional-first-release-standard.md` — new, normative**; `../phase0.5/12-acceptance-criteria.md` §2; `../phase0.5/10-mvp-and-roadmap.md` §5.1; `../phase0.5/09-risk-review.md` `R25`; `ADR-0004` addendum (the studio constraint) |
| **Acceptance criteria** | **`Q-G1` … `Q-G10` — ten new v0.1 criteria. None met; no code exists.** |
| **Research dependencies** | `S1` sets `Q-G6`'s numbers · `S15` would make gate **G-E** an efficacy gate rather than a process gate, **and `S15` is unauthorised** · `S11` participant for gate **G-F** · `Q-G8` needs a person who is not the maintainer |
| **Implementation implications** | `[UNVALIDATED]` **+20–35% on v0.1's engineering half.** **No feature scope added** — not one module, unit or engine. Adds a token system, state coverage on every surface, three breakpoints and a test baseline. **Raises `R25`**, which is owner-owned. The studio constraint is **architectural and must be honoured before Phase 2 begins.** |
| **Status** | ✅ **APPLIED** |

---

## 11. `Q-11` — the quality trade: reduce the v0.1 curriculum

| Field | Content |
|---|---|
| **ID** | `Q-11` — **owner-originated**, the other half of `Q-10` |
| **Original question** | Pay for `Q-10` by reducing the v0.1 SQL curriculum from **~30 units to ~12**, ending at the duplicate-row join? |
| **Owner-approved answer** | **Yes. ~30 → ~12 units, terminating at the duplicate-row join. Deferred content preserved, not deleted.** |
| **Conditions** | 1. End at the **duplicate-row join**. 2. **Preserve** the deferred content — window functions, transactions, indexes, normalisation — as a later release. 3. Engine, workspace and visualisation capability are **not** reduced; only the published curriculum is. |
| **Source evidence** | Owner instruction, 2026-12-04; `09-comprehensive-owner-review-record.md` **§8**; Doc 07 §6 authoring costs; Doc 03 §10's `≥70%` duplicate-join measurement |
| **Affected documents** | `../phase0.5/02-module-architecture.md` M04 (**v0.1 curriculum** + **deferred to v0.15** rows, new); `../phase0.5/07-content-platform.md` §6 (**~24–48 h**, MVP estimate **~55–135 h**); `../phase0.5/10-mvp-and-roadmap.md` §5, **§5.1**, §7; `../phase0.5/09-risk-review.md` `R6`, `R25`; `../phase0.5/12-acceptance-criteria.md` `AC-05-40` note |
| **Acceptance criteria** | No new criterion. **`AC-05-40`** (*vision not reduced merely because implementation is hard*) **annotated**: v0.1's curriculum was reduced as a **quality decision**, which is not a vision reduction. |
| **Research dependencies** | **`S5`** still measures real per-unit authoring cost. A smaller curriculum does **not** make the per-unit estimate more reliable. |
| **Implementation implications** | Removes **40–60 h** of authoring plus **9–27 h** of review. The **engine must still support everything the full module needs** — reducing the curriculum does not reduce engine scope, and building the engine to the 12-unit curriculum would be a false economy. **Deferred content becomes v0.15**, content-only. |
| **Status** | ✅ **APPLIED** |

---

## 12. Decisions at a glance

| # | Decision | Answer | Status |
|---|---|---|---|
| `Q-1` | M10 project count | Ten candidates, 2–3 committed | ✅ APPLIED |
| `Q-2` | `real` / `derived` boundary | The **claim**, not the mechanism → `derived` | ✅ APPLIED · 🔬 `S13` |
| `Q-3` | `C-14` minimum scope | Five items; 1–4 required, 5 measured | ✅ APPLIED |
| `Q-4` | Six-level competency model | Accept + 7 conditions; `AC-05-25` **restated** | ✅ APPLIED |
| `Q-5` | Principles 11 and 12 | Accept + 5 conditions | ✅ 3 of 5 · ⬜ 1 blocked · ⚠️ 1 conflicted |
| `Q-6` | Approve Phase 0.5 | Approve as **corrected** baseline | ✅ APPLIED |
| `Q-7` | Product-vision changes | Accept; M09 T3 research, M10 concept | ✅ APPLIED |
| `Q-8` | Phase 1 research | 11 READY · 3 HOLD · 3 DEFER · 2 not authorised | ✅ APPLIED · ⚠️ 2 findings |
| `Q-9` | Phase 2 / implementation | **DO NOT AUTHORISE** | ✅ APPLIED |
| `Q-10` | Professional first-release standard | Adopt as v0.1 criteria; studios non-negotiable | ✅ APPLIED |
| `Q-11` | The quality trade | ~30 → ~12 units | ✅ APPLIED |

**Plus four owner choices no analysis can settle, all still open:** content licence · contributor
position/CLA · data-retention statement · internationalisation position →
`../phase0.5/16-open-owner-choices.md`.

---

## 13. Status classes

| Class | Meaning |
|---|---|
| ✅ **APPLIED** | Approved **and** carried into every affected document, with the resulting text inspected. |
| 🔬 **APPLIED, EVIDENCE PENDING** | In the documents, but depends on research that has not run. Claimed as an **aim**, never as an established property. |
| ⬜ **BLOCKED ON OWNER CHOICE** | Approved, but cannot be completed until the owner makes one of the four §1 choices in `16-open-owner-choices.md`. **No value has been invented in the meantime.** |
| ⚠️ **CONFLICTED** | Two approvals disagree, or an approval has a consequence no document anticipated. **Recorded, not resolved.** |
| ❌ **NOT AUTHORISED** | Explicitly withheld (`Q-9`; spikes `S12` and `S15`). |

---

## 14. Baseline verification

Run at `E:\odyssey` on 2026-12-04, before and after applying these decisions.

| Check | Result |
|---|---|
| Branch / commit | `main` / `a7bcada` |
| Git remote | **none configured** — see the risk note below |
| `git diff --stat HEAD` on all Phase 0 paths | **empty** — Phase 0 unmodified |
| ADR-0001 / 0002 / 0003 SHA-256 vs `git show a7bcada:…` | **all three IDENTICAL** |
| Phase 0 files present | **9** |
| Non-`.md`/`.pdf` files in the repository | **none** — documentation only, `Q-9` honoured |
| Uncommitted work preserved | **yes** — nothing discarded, reset, cleaned or deleted |

`[CONSTRAINT]` **Backup risk, reported and not acted on.** The repository has **no configured Git
remote**. Roughly 48,000 words of Phase 0 and Phase 0.5 analysis exist **only on one laptop's E:
drive**, with no off-machine copy. A drive failure loses the entire programme. **No remote was
configured and nothing was uploaded**, per the owner's explicit instruction. This is the single
largest unmitigated risk to the work as it stands, and it is not on the risk register because it is
not a product risk.

`[CONSTRAINT]` **Nothing was committed or pushed.** All changes recorded here are **uncommitted
working-tree changes**, and committing them is the owner's to run.
