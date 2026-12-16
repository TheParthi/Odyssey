# Correction Tracking — Phase 0.5 Corrected Baseline

| | |
|---|---|
| **Date applied** | 2026-12-04 |
| **Authority** | Owner decision **`Q-6`** — *approve Phase 0.5 as a **corrected** baseline* — plus the document changes required by `Q-1`…`Q-5`, `Q-7`, `Q-10` and `Q-11` |
| **Register** | `OWNER-DECISIONS-2026-12-04.md` |
| **Source of the `G-*` corrections** | `../phase0.5-owner-review/09-comprehensive-owner-review-record.md` §2 |
| **Baseline before correction** | commit `a7bcada` |
| **Committed?** | **No.** Every change below is an **uncommitted working-tree change.** |

---

## 0. How the "Applied?" and "Verification evidence" columns were filled

**Applied** means the edit is in the file **and the resulting text was read back**. Every edit was made
by a script asserting the target string occurs **exactly once** before replacing it, so a silent
partial match was not possible; then the file was grepped for the new text. The evidence column quotes
what that grep returned, or names the section that now exists.

**It does not mean the correction is right.** It means it is present, in the place intended, once.
Correctness of the underlying analysis is not something this table can establish — see §4.

---

## 1. The nine `§G` corrections

| ID | Source document(s) | Original problem | Approved correction | Applied? | Verification evidence |
|---|---|---|---|---|---|
| **`G-1`** | `11-research-questions.md:28` | `RQ-14`'s phase given as **1** in the priority table, while its own body **and** `14-revised-phase1-plan.md:17` defer it out of Phase 1. Medium severity — *low in effect, high in signal*, because the table is what gets read as the plan. | Change the table's phase to **pre-v0.6**; note that `OD-01`'s tranche-3 condition depends on it. No owner approval needed — a factual fix. | ✅ **Yes** | `11-research-questions.md:28` now reads **`pre-v0.6`** with the inline note *"(corrected G-1; was '1'. The question's own body and Document 14 both defer it out of Phase 1. `OD-01`'s tranche-3 RESEARCH REQUIRED condition depends on this question.)"* |
| **`G-2`** | `05-engineering-practice.md:65`, `:146`; `02-module-architecture.md:30`; vs `10-mvp-and-roadmap.md:151`, `:153` | **A two-document contradiction plus a dependency inversion.** Doc 02 placed M03 System B at **v0.6**; Doc 10 at **v0.7**. And M09's debugging was said to share tracing infrastructure with M03 — i.e. tranche 1 depended on infrastructure arriving a *later* version, built on research-grade `R1`. Medium-High. | Option **(b)** of three: **specify debugging from stack traces and logs only, no tracing infrastructure** — cheapest, loses least, removes the `R1` dependency. **Plus** reconcile Doc 02 to Doc 10 on System B's version. Owner approval **needed** (a scope/sequencing choice) → given under `Q-7`. | ✅ **Yes** | `02-module-architecture.md:30` now reads **`B: v0.7`** with *"(corrected G-2; this table previously said v0.6, contradicting Document 10's roadmap. Document 10 is the sole statement of committed scope and is the authority.)"* · `05-engineering-practice.md` §65 and the M03 relationship row at §146 both rewritten: debugging taught from stack traces and logs only, **no M03 System B dependency** |
| **`G-3`** | `01:164`, `02:251`, `09:16`, `09:136`, `12:65`, `13:23`, `README:67` — **7 occurrences** | The **"35–55×" scope multiplier had no derivation anywhere** and contradicted the document set's own timeline. A fabricated-looking precision repeated seven times reads as a measurement. | Withdraw the figure. Replace every occurrence with *"at least an order of magnitude larger than the MVP (the multiple is not estimable with the data available)"*. | ✅ **Yes — all 7** | `grep -c "correction G-3"` returns matches in **`01`, `02`, `09` (×2), `12`, `13`, `README`** = 7. `12-acceptance-criteria.md:65` (`AC-05-40`) additionally restates the criterion and names the withdrawal explicitly. **No occurrence of "35–55×" remains.** |
| **`G-4`** | `10-mvp-and-roadmap.md` §2; `13` C-01, `13:91`; `README:60` | The decision matrix's **sensitivity check was unreproducible** — 3 of its 4 rows could not be re-derived — and the matrix **double-counts tractability across five of twelve criteria**, inflating SQL Studio's margin. "Won **decisively**" was not supported. | **Withdraw** the unreproducible sensitivity figures. Add a **de-correlated** matrix. Withdraw the word *"decisively"* everywhere. | ✅ **Yes** | Two new sections exist: `10-mvp-and-roadmap.md:71` **`### Sensitivity check [CORRECTED — G-4]`** and `:91` **`### The matrix double-counts, and the real margin is small [CORRECTED — G-4]`**, the latter carrying the de-correlated table (SQL **32.2** vs Integrated **30.6** — a **≈5%** margin, not 20%). *"Decisively"* withdrawn in `13` C-01, `13:91`, `README:60`, and in `ADR-0005`. **Verified separately: the column totals and the "10 of 12 criteria" claim ARE correct** — only the sensitivity rows were not. |
| **`G-5`** | `09-risk-review.md` §3 summary | The risk-summary **counts did not match the rows**: "High (8)" and "Medium (7)" against 9 and 8 actual entries. | Correct to **High (9)** and **Medium (8)**. | ✅ **Yes** | `09-risk-review.md:167` **`🟠 High (9)`** · `:168` **`🟡 Medium (8)`**, each listing exactly that many risk IDs |
| **`G-6`** | `11-research-questions.md` `RQ-15` | `RQ-15` had **no spike in Doc 14 and was not on its deferred list either — it fell through a gap**, while `Q-4`'s L4/L6 conditions were being written as if its answer might arrive. | Mark it **DEFERRED — pre-v0.6** with a named gate, and record that `Q-4` conditions 1–2 are **designed to work without its answer**. | ✅ **Yes** | `11-research-questions.md:26` now reads **`DEFERRED — pre-v0.6`** with the note that no spike for it is authorised under `Q-8`, that `Q-4` conditions 1–2 work without it, and that any future upgrade from *reflection* to *evidence* requires **a new ADR, never a silent change** |
| **`G-7`** | Across the set | **Four owner choices were being treated as absent rather than open** — content licence, contributor position/CLA, data retention, internationalisation. A document that is silent about an open choice reads as a document where the choice was made. | **Record the dependencies without resolving them.** | ✅ **Yes — as an open record, by design** | **`../phase0.5/16-open-owner-choices.md` §1** — four choices, each with the question, why it is unsettled, what depends on it, its latest responsible moment, and **"what has been assumed meanwhile: nothing"**. `12-acceptance-criteria.md` §2.1 and `15-professional-first-release-standard.md` §7 both point there rather than supplying a value. **No licence, CLA, retention period or i18n position was invented.** |
| **`G-8`** | Across the set | No document stated a **product-quality standard** for v0.1; thirteen product dimensions had **ten gaps with nothing testable**. | Deliver a quality standard — **superseded by owner decision `Q-10`**, which made it an owner requirement rather than a correction. | ✅ **Yes — via `Q-10`** | **`../phase0.5/15-professional-first-release-standard.md`** — nine gates, ten criteria `Q-G1`…`Q-G10`, the shared-platform/studio split, cost, verification methods per criterion, and §8's honest status |
| **`G-9`** | `10:138`; `06` §3; `09` R15 | **Three wrong cross-references.** `10:138` cited change `C-06` where `C-05` was meant (`C-06` is the M08 narrowing). `06` §3's provenance row listed only **three** of four categories, omitting **`curated`** — the category that guards Phase 0 rule 13. `09`'s R15 named gate `RQ-05` where `RQ-20` was meant. | Fix all three. | ✅ **Yes — all 3** | `10-mvp-and-roadmap.md:166` **`C-05`** *"(corrected G-9; this document previously cited C-06…)"* · `06-platform-and-engine-boundaries.md:70` now lists **`real · derived · modelled · curated`** with the note that omitting `curated` *"was the worst possible place for it"* · `09-risk-review.md:48` R15 gate **`RQ-20`** *"(corrected G-9; RQ-20 is the question that extends Phase 0's RQ-05 from capacity to durability)"* |

**Nine of nine applied.** `G-7` is applied *as an open record* — that is what the correction asked
for. `G-8` was delivered by `Q-10`, which supersedes it.

---

## 2. Document changes required by the owner decisions

Separate from the `G-*` corrections: these are changes the **decisions** required, not errors.

| Decision | Document | Change | Applied? | Verification evidence |
|---|---|---|---|---|
| `Q-1` | `04-project-engineering-lab.md` | `[OWNER-APPROVED Q-1]` block: ten as candidates, 2–3 committed, gate before project 4 non-removable, 280–560 h rejected; M10 `[CONFIRMED]` vision-only | ✅ | `grep "OWNER-APPROVED Q-1\]"` → 1 match |
| `Q-2` | `06-platform-and-engine-boundaries.md` | New **"The `real` / `derived` boundary"** section: the claim-not-mechanism rule + six-case table; all four categories preserved; required reason on `modelled`; rules 4–5 softened to aims | ✅ | §95 heading present; `OWNER-APPROVED Q-2` ×2; `OWNER-APPROVED OD-03` condition at §130 |
| `Q-3` | `08-ux-and-interaction.md` | **New §7.1** — the five-item floor with `AC-Q-C14-1`…`-5`; §7 table and §9 v0.1 table both point to it; Phase-2 exclusions named | ✅ | `:176` **`### 7.1 Low-bandwidth mode — the v0.1 minimum scope [OWNER-APPROVED Q-3]`** |
| `Q-3` | `09-risk-review.md` | `R5` row: mitigation now checkable; **residual stays High pending `S1`** | ✅ | `R5` row carries `[OWNER-APPROVED Q-3]` |
| `Q-4.1/.2` | `03-competency-framework.md` | L6 row → proxy, justification optional/unscored; L4 row → verified repair, cause not award-gating; **new §2.1** do/do-not table with the explicit withdrawal of the earlier "unawardable" claim | ✅ | `:40`, `:42` rows tagged; `:54` **`### 2.1 What L4 and L6 do and do not establish`** |
| `Q-4.4` | `03-competency-framework.md` | **90-day decay default withdrawn**; horizon ships **unset** pending `RQ-16` | ✅ | `:157` **"There is no default horizon"**; `:169` names the withdrawal |
| `Q-4.5` | `12-acceptance-criteria.md` | **`AC-05-25` restated** — original wording, the problem, the withdrawn overstatement, the restated wording, and why restate rather than fail | ✅ | `:50` **`⚠️ RESTATED — owner decision Q-4, condition 5`** + the six-row note below it |
| `Q-4.6` | `03-competency-framework.md` | **New §10.1** reconciling Phase 0 §8's eight success criteria to the six levels: **4 of 8 are engagement measures, only 2 are competency measures** | ✅ | `:236` **`## 10.1 Reconciliation with Phase 0's success criteria [OWNER-APPROVED Q-4.6]`** |
| `Q-4.7` | `03-competency-framework.md` | §11's structural separation of engagement and competency data **retained** | ✅ | **Verified present, unchanged — no edit required.** Recorded as a check, not a change. |
| `Q-5.1` | `01-strategic-product-assessment.md` | Principles **11 and 12** `[RECOMMENDED]` → **`[CONFIRMED]`** | ✅ | `:135`, `:136` both **`[CONFIRMED]` — owner decision Q-5** |
| `Q-5.2` | `01-strategic-product-assessment.md` | **Standing limitation** block: *"Odyssey must not claim that independent educational review exists. It does not."* | ✅ | `:142` **`[CONSTRAINT]` Standing limitation on principle 11 `[OWNER-APPROVED Q-5.2]`** |
| `Q-5.3` | `12-acceptance-criteria.md` | **New §2.1 — `AC-Q-G4`**: three observable behaviours on a clean profile, with what does *not* satisfy it | ✅ | `:133` **`### 2.1 AC-Q-G4 — principle 12 non-silence [OWNER-APPROVED Q-5.3]`** |
| `Q-7` | `02`, `05` | M03 System B → v0.7; M09 debugging from stack traces and logs only | ✅ | Same evidence as `G-2` |
| `Q-10` | **`15-professional-first-release-standard.md`** | **New document** — nine gates, ten criteria, studio non-negotiability, shared/per-studio split, cost, per-criterion verification method, honest status, what it does not authorise | ✅ | File created, 10 sections |
| `Q-10` | `10-mvp-and-roadmap.md` | **New §5.1** — the quality half of the trade; v0.1 row updated; §5's *"unchanged from Phase 0"* claim marked **`[SUPERSEDED]`** | ✅ | `:207` **`## 5.1 The owner's quality/scope trade [OWNER-APPROVED Q-10, Q-11]`** |
| `Q-10`/`Q-11` | `09-risk-review.md` | `R25` update table: Q-10 **raises** it, Q-11 **lowers** it, **net no change, residual stays High**; the mitigation *"v0.1 is byte-for-byte what Phase 0 specified"* **struck through as no longer true** | ✅ | `R25` section carries the update table and the "what was lost / what was gained" analysis |
| `Q-11` | `02-module-architecture.md` | M04: new **v0.1 curriculum** row (~12 units, ending at the duplicate-row join) and **deferred to v0.15** row; learning-outcomes row qualified | ✅ | `:59`, `:60` both `[OWNER-APPROVED Q-11]` |
| `Q-11` | `07-content-platform.md` | SQL-unit row → **~12 units → ~24–48 h**; MVP estimate **100–200 h → ~55–135 h**; note that **`R6` is not downgraded** | ✅ | `:172`, `:182`, `:193` |
| `Q-11` | `09-risk-review.md` | `R6`: exposure reduced, **severity unchanged**, with the reason | ✅ | `R6` row carries `[OWNER-APPROVED Q-11]` |
| `Q-11` | `10-mvp-and-roadmap.md` | §5.1 trade table; **v0.15** added to the timeline; §7 timeline **deliberately unchanged** with the reason stated | ✅ | §5.1 + §7 preamble |
| `Q-8` | `14-revised-phase1-plan.md` | Rewritten to the authorisation: per-spike hypothesis, falsification condition, completion criteria, dependencies, readiness class; stop rule; `S8`/`S13` circularity; participant plan | ✅ | See that document's §0 |
| `Q-8`/`Q-5.5` | `16-open-owner-choices.md` | **New document** — four owner choices + the `S15` conflict + the `S12` measurability finding | ✅ | File created, §§1–4 |
| `OD-03`/`OD-04` | `ADR-0004`, `ADR-0005` | **Status lines changed and owner-decision addenda appended.** Reasoning sections **not rewritten.** | ✅ | `ADR-0004` → **Accepted with conditions**; `ADR-0005` → **Deferred — not rejected**; both carry a `## Owner decision — 2026-12-04` section |

---

## 3. What was **not** changed, deliberately

| Not changed | Why |
|---|---|
| **`docs/phase0/` — all 9 files** | Must remain byte-identical to `a7bcada`. **Verified: `git diff --stat HEAD` on all Phase 0 paths is empty.** Phase 0 §8's success criteria were therefore **not** rewritten, even though `Q-4.6` and the `S12` finding show 6 of 8 are unmeasurable as stated — that is recorded in `16-open-owner-choices.md` §3 instead. |
| **ADR-0001, ADR-0002, ADR-0003** | **SHA-256 identical** to the committed baseline. |
| **ADR-0004 and ADR-0005's Context / Decision / Consequences** | ADR discipline: an ADR's reasoning is **never edited after the fact.** The decision is recorded in an appended section, and `ADR-0005`'s one inline change — withdrawing *"decisively"* — is marked in place as correction `G-4`. |
| **Doc 10 §7's timeline** | Q-11 removes 40–60 h and Q-10 adds an unmeasured amount; both `[UNVALIDATED]`. Adjusting it would be **inventing a saving**. |
| **`R6`'s severity** | v0.1's exposure fell; the ratio that makes `R6` critical is a property of the **full vision**. |
| **`R25`'s residual** | Q-10 raises it, Q-11 lowers it. **Net: no change.** |
| **The four owner choices** | `G-7`. Not resolved, not defaulted, not inferred. |
| **The `S15` conflict** | Two owner approvals disagree. **Recorded in `16-open-owner-choices.md` §2 with four options, resolved by neither.** |
| **Git state** | Nothing staged, committed, pushed, pulled, merged, rebased or reset. **No remote configured.** No branch changed. All 5 pre-existing untracked paths preserved. |

---

## 4. What this table cannot tell you

`[CONSTRAINT]` Three honest limits, stated so the ✅ column is not over-read:

1. **"Applied" is not "correct."** Every row proves a specific string is in a specific place. None of
   them proves the correction was the right correction. `G-2`'s choice of option (b) over (a) or (c),
   for instance, is a judgement that could be wrong.
2. **The corrections were found by one reviewer who also wrote the documents under review.** Nine
   errors were found in roughly 48,000 words. That is a plausible number for a self-review and a
   **low** one for an independent review. **The absence of a tenth finding is not evidence that there
   is no tenth error.**
3. **Three of the corrections were corrections of the review itself** — the withdrawn "L6 unawardable"
   claim, the wrong "none subtractive" count, and the wrong "four spikes blocked" count (recorded in
   `../phase0.5-owner-review/09-comprehensive-owner-review-record.md` §1). A review that got three
   things wrong about its own findings is not a review whose remaining findings should be taken on
   trust.

---

## Addendum, 2026-12-05 — `Q-G1`'s citation

| | |
|---|---|
| **ID** | `C-10` |
| **What was wrong** | `Q-G1`, in `../phase0.5/15-professional-first-release-standard.md` §3, required *"all ten of **Doc 08 §2.3's** steps"*. `../phase0.5/08-ux-and-interaction.md` has **no §2.3** — not in either committed revision (`05c95b2`, `08f76d8`), each of which returns **zero** occurrences of the string `2.3`. Its §2 is **eight principles**, not ten steps. **No ten-step list exists anywhere in the repository or in any commit of its history**, and no numbered list under `docs/` reaches item 10 |
| **Where it came from** | Transcribed verbatim from `../phase0.5-owner-review/09-comprehensive-owner-review-record.md:207` §F.3 and adopted by owner decision `Q-10`. The likeliest source of "ten" is the immediate neighbourhood: §F.3 is itself a list of **ten** criteria, and `Q-G7` in the same table counts **ten** core flows |
| **Correction applied** | The citation now reads **`J1` (8 steps) and `J2` (7 steps), `../phase0/02-personas-and-journeys.md` §2** — which is what the row's own coverage column, `AC-MVP-08/09`, already resolved to. Marked in place as `[AMENDED 2026-12-05, owner decision: option A]`, and the verification-method row in §5 is amended to match |
| **What was NOT changed** | The substantive clause: **≥ 3 concepts, end to end, not just a single filtering query.** It is unchanged, and the amendment makes `Q-G1` **harder** to pass, not easier — fifteen enumerated steps can be audited where "ten steps of a section that does not exist" could only ever pass by default |
| **Owner decision** | Option A, 2026-12-05. Logged as `D-023` in [`DECISION-LOG.md`](DECISION-LOG.md). Full analysis in [`Q-G1-OWNER-DECISION.md`](Q-G1-OWNER-DECISION.md); the investigation is in [`Q-G1-CITATION-CORRECTION.md`](Q-G1-CITATION-CORRECTION.md) |
| **The verbatim record** | `09-comprehensive-owner-review-record.md` is **not** edited. It is a verbatim record and stays one; the correction lives here and in the normative standard, exactly as `D-3` was handled |
| **Consequence** | `Q-G1` stays **PARTIAL**. The amendment did not close it — it made the gap nameable. `J1` scores 7 of 8 and `J2` 4 of 7 fully, so a JOIN lesson was authored (`sql-06-join`) and `J2` still has two partial steps and one that this dataset cannot demonstrate |

`[CONSTRAINT]` **No ten steps were invented.** The option that would have recovered the original
number required a list only the owner could supply, and it does not exist.
