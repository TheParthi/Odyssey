# 09 — Comprehensive Owner Review: Normative Record

Owner review · Odyssey · 2026-12-04

**Why this document exists.** The comprehensive owner-review report covering OD-05…OD-08, the
professional first-release standard, the Phase 1 readiness matrix and the eleven-item decision sheet
was delivered to the owner in session on 2026-12-04 and was **not written to disk at the time**.
Documents 01–08 in this directory are the earlier package and contain a *seven*-row correction table
(Doc 06 §4), not the nine issues the comprehensive report raised.

This document records, exactly, the parts of that report that later changes cite as their source: the
nine corrections, the OD-06 and OD-07 conditions, the C-14 minimum scope, the quality gates and
criteria, and the decision sheet. **It is a record, not a new analysis.** Narrative sections of the
report that nothing depends on are not reproduced.

Status: **source record.** The owner's approvals against it are in
`docs/decisions/OWNER-DECISIONS-2026-12-04.md`.

---

## 1. Self-corrections the report made to the earlier package

Recorded because downstream documents must not reinstate the superseded claims.

| Earlier claim (Docs 01, 06) | Corrected position |
|---|---|
| "L6 is **unawardable by construction**; `AC-05-25` is false" | **Overstated.** L6's evidence has two parts — *apply in an untaught context* (auto-gradable) and *justify the choice* (not gradable). Because application is gradable, a mastery claim does not rest on self-report alone, so **L6 is awardable**. The real defect is narrower: one *required* component of its evidence standard is unverifiable — and the same defect affects **L4**. `AC-05-25` is **overstated, not false**. |
| "28 changes, **none subtractive**" | **Wrong.** `C-06` narrows M08, `C-09` rejects a separate interview module, `C-11` rejects bidirectional diagram↔code. **Three subtractions exist.** The accurate claim: **no subtraction from *committed* scope**; the only committed version gained three items. |
| "**Four** spikes blocked on recruitment" | **Wrong count. Three:** `S2`, `S5`'s reader trial, `S11`. `S15` is solo-executable as written; its weakness is that it measures the maintainer's *own* detection rate. |

---

## 2. §G — the nine corrections, verbatim in substance

### G-1 · `RQ-14` assigned to two different phases
**Sources:** `11-research-questions.md:28` (priority table, Phase = **1**) vs the same document's
`RQ-14` body (*"deferred to pre-v0.6, not Phase 1"*) vs `14-revised-phase1-plan.md:17` (deferred out
of Phase 1). **Severity:** Medium (low in effect, high in signal — the table is read as the plan).
**Correction:** change the table's phase to **pre-v0.6**; note that `OD-01`'s tranche-3 condition
depends on it. **Owner approval:** not needed — a factual fix.

### G-2 · M09 depends on infrastructure whose version the documents dispute
**Sources:** `05-engineering-practice.md:146` (*"M03 — Shares tracing infrastructure with debugging —
real reuse, not coincidence"*) and `:65`; `10-mvp-and-roadmap.md:151` (M09 T1 at **v0.6**) vs `:153`
(M03 System B at **v0.7**); **and `02-module-architecture.md:28`, which places System B at *v0.6***.
**Severity:** Medium-High — a two-document contradiction plus a dependency inversion.
**Correction, three options:** (a) move M09 debugging to tranche 2 at v0.7+; (b) **specify debugging
from stack traces and logs only, no tracing infrastructure** — cheapest, loses least, avoids
depending on research-grade `R1`; (c) move M09 tranche 1 to v0.7. **Plus** reconcile Doc 02 and
Doc 10 on System B's version. **Owner approval: needed** — a scope/sequencing choice.

### G-3 · The 35–55× scope multiplier has no derivation and contradicts the timeline
**Sources:** 7 occurrences — `01:164`, `02:251`, `09:16`, `09:136`, `12:65`, `13:23`,
`phase0.5/README.md:67`. Timeline: `10` §7. 35–55 × (8–14 months) = **23–64 years** against Doc 10's
*"plausibly 4–7, or never without contributors"*. The multiple is **computed nowhere**.
**Severity:** High — it is the headline size figure and `AC-05-40` cites it as evidence.
**Correction:** replace all seven with *"at least an order of magnitude larger than the MVP; the
multiple is not estimable with the data available."* Keep 4–7 years as the single timeline figure,
`[UNVALIDATED]`. Restate `AC-05-40`. **Owner approval:** not needed.

### G-4 · The MVP sensitivity check does not reproduce
**Source:** `10-mvp-and-roadmap.md` §2, "Sensitivity check". Column totals (A 41, B 33, C 54, D 45)
are **correct**, and *"first or joint-first on 10 of 12"* is **correct** (criteria 2,3,4,5,6,7,8,9,11,12).
**But three of four sensitivity rows cannot be reproduced under any consistent reading:**

| Row as published | What the matrix gives |
|---|---|
| "Demand and educational value doubled → **C** (69 vs D 65, A 56, B 48)" | Doubling criteria 1+2: C **63**, D **55**, A **51**, B **43**. A/B/C each off by +15, D by +20 — not internally consistent. |
| "Effort, cost and uncertainty doubled → **C**, decisively (70 vs D 53)" | Doubling 5+6+7: C **65**, D **52**. Doubling 4+5+6+7 gives C 70 ✓ but D 55 ✗. No reading fits both. |
| "Reusability and thesis-demonstration doubled → **C** (62 vs D 55)" | Doubling 3+10: C **63**, D **55**. D matches; C off by 1. |
| "Demand alone decisive → A, B, D tie; C loses" | ✓ Correct. |

**Also: the matrix double-counts.** Criteria 4, 5, 6, 7, 11 are five expressions of **tractability**
(21 of C's 54 points, 39%, one factor counted five times); criteria 8 and 9 are two consequences of
"needs no execution server". Collapsing each cluster to its mean:

| | A Foundations | B DSA | **C SQL** | D Integrated |
|---|---|---|---|---|
| Independent criteria (1,2,3,10,12) | 23 | 22 | **23** | 24 |
| Tractability cluster (mean of 4,5,6,7,11) | 2.0 | 1.4 | **4.2** | 2.6 |
| Cost/security cluster (mean of 8,9) | 4.0 | 2.0 | **5.0** | 4.0 |
| **De-correlated total** | 29.0 | 25.4 | **32.2** | 30.6 |

Margin falls from 9 points (20%) to **~1.6 (≈5%)**. **SQL still wins — the conclusion is safe.** But
*"decisively"* is not supportable. **Correction:** recompute and republish the four rows or delete
the table and state the qualitative finding — *C wins under every weighting except raw-demand-only* —
which does hold. Publish the de-correlated scores beside the totals.

### G-5 · Risk band counts disagree with the risks listed
**Source:** `09-risk-review.md` §3 — says High (8) and Medium (7); lists **9** High
(`R3 R4 R5 R10 R15 R16 R17 R18 R19`) and **8** Medium (`R7 R8 R9 R11 R20 R21 R23 R24`). Total 25 is
right. **Correction:** High (9), Medium (8). **Owner approval:** not needed.

### G-6 · `RQ-15` is neither scheduled nor deferred
**Sources:** `11-research-questions.md` priority table (Medium, phase **1–2**) vs
`14-revised-phase1-plan.md` — `grep -o "RQ-[0-9]*"` returns RQ-01, 02, 04, 07, 14, 16, 17, 18, 19,
20, 21, 22, 23, 24, 25, 26. **No RQ-15**, and it is not on the deferred list (RQ-14, 16, 17, 18).
**Severity:** Medium-High — it is the evidence gap behind OD-06's L4 and L6 conditions.
**Correction:** add a spike or defer explicitly. **Owner approval: needed** (Phase 1 scope item).

### G-7 · Licensing, retention and internationalisation absent
`grep -ri` across all 24 documents: **"content licence" 0 · "contributor licence" 0 · "CLA" 0 ·
"i18n"/"internationalis"/"localis" 0 · "retention" 1.** **Severity:** Medium now, High once a first
contribution arrives. **Correction:** a content licence, a contributor position, a retention
paragraph, an i18n paragraph. **Owner approval: needed — all four are owner choices, not analysis.**

### G-8 · Professional quality requirements absent from every acceptance criterion
**Sources:** `phase0/08-acceptance-criteria.md` (30 MVP criteria) and
`phase0.5/12-acceptance-criteria.md` (55 criteria). Zero criteria address visual quality,
design-system consistency, responsive layout, empty/loading/error/recovery state coverage, or test
coverage. **Severity:** High. **Correction:** adopt the §F.5 gates and the ten §F.3 criteria.
**Owner approval: needed.**

### G-9 · Minor citation and vocabulary defects
- `10-mvp-and-roadmap.md:138` records the v0.2 roadmap change as *"change `C-06`"*; `13` records it
  as **`C-05`** and uses `C-06` for the M08 narrowing. Doc 13 is the register and should win.
- `06-platform-and-engine-boundaries.md` §3 lists provenance as *"`real` · `derived` · `modelled`"* —
  **three values** — while §4 and ADR-0004 define **four** (`curated` omitted). `curated` guards
  Phase 0 rule 13, so its omission from the shared-contract table is the worst place for it.
- `09-risk-review.md` gives `R15`'s gate as `RQ-05`; `11` presents `RQ-20` as extending `RQ-05`.

**Severity:** Low each. **Correction:** align to Doc 13 and the four-value contract. **Owner
approval:** not needed.

---

## 3. OD-06 — the seven conditions, verbatim

> **ACCEPT WITH CONDITIONS.** The model is a genuine improvement on FR-503/504 and four of six
> levels are credibly assessable today. Do not adopt it as *"measurable stages per level"* until L4
> and L6 are restated honestly.

1. **Restate L6 operationally:** *"L3-or-above performance on an item from a domain in which the
   learner was never taught the concept."* Auto-gradable. **Label it a proxy for transfer**, and drop
   any claim to measure reasoning *quality*. Keep written justification as **optional, unscored,
   learner-visible reflection** — Doc 03 §5 already says the act of writing and comparing *"produces
   most of the learning"*, a pedagogical benefit that needs no measurement claim.
2. **Restate L4 the same way:** award on a verified repair; the cause statement is required for the
   *learner's* benefit and recorded as self-report, not as award-gating evidence.
3. **Schedule or explicitly defer `RQ-15`.** Currently neither. It gates conditions 1 and 2.
4. **Remove the 90-day number** or derive it. Keep decay, keep "needs refresh", keep showing the
   reasoning (*"last demonstrated 94 days ago"*).
5. **Restate `AC-05-25`** as: *measurable stages defined for L1–L5; L4 and L6 defined with a labelled
   proxy and an unverifiable self-report component.* Currently ✅ and overstated.
6. **Add a one-table reconciliation** between Phase 0 §8's eight success criteria and the six levels.
7. **Keep §11's structural separation** (engagement and competency as separate stores) as a v0.1
   requirement — the one piece that must be right from day one.

---

## 4. OD-07 — the five conditions, verbatim

> **ACCEPT.** Lowest-cost, highest-certainty decision of the eight.

1. Promote both from `[RECOMMENDED]` to `[CONFIRMED]` on acceptance, so they sit alongside
   principles 1–10.
2. **Record P11's limitation as standing**, not solved: while `R18` residual is High, educational
   review is self-review, and `S15` measures the maintainer's own detection rate, not an independent
   reviewer's.
3. **Make P12's acceptance criterion testable.** Phase 0's AC-MVP-18 covers export and delete; add
   one criterion for the *non-silence* requirement — honest first-run disclosure, a persistent-storage
   request where offered, and a proactive export prompt once meaningful progress exists.
4. **Add a one-paragraph data-retention statement** (G-7).
5. Schedule `RQ-25`/`S15` as planned — P11's checklist is unvalidated, and `AC-05-36` correctly flags
   this.

---

## 5. C-14 minimum scope — the five items, verbatim

> **AMBIGUITY OD-05-a — C-14 minimum scope.** No document defines the floor. **My proposed minimum**
> (`[RECOMMENDED]`, not source):
>
> 1. Lesson text, objectives and prerequisites render **without** the engine loaded.
> 2. Engine fetch begins at the **first executable step**, not page load.
> 3. Engine load shows **real** progress — measured bytes, not an indeterminate spinner.
> 4. If the engine fails to load, the learner gets a **stated** limitation and can keep reading —
>    never a dead page.
> 5. `time-to-first-content` and `time-to-engine-ready` measured and reported **separately** (already
>    in `S1`'s extension).
>
> Items 1–4 are product requirements decidable now; item 5 is measurement. **Everything else —
> caching strategy, partial engines, service-worker design — is Phase 2.**

---

## 6. §F.5 — the nine quality gates, verbatim

| Gate | Proposed standard | Measured by | Status |
|---|---|---|---|
| **Product design** | Token set defined and used on every v0.1 surface; zero ad-hoc values | Review + lint | 📋 |
| **UX completeness** | Every interaction in Doc 08 §8's twelve groups that v0.1 claims is implemented, keyboard-reachable, and has defined loading/empty/error/success states | Enumeration against Doc 08 §8 | 📋 |
| **Functional completeness** | No non-functional control ships. No empty buttons or decorative features | Enumeration | 📋 |
| **Execution correctness** | AC-MVP-01/02/03/06/07 | Already specified | ✅ exists |
| **Educational correctness** | `educationally-reviewed` required to publish; nine-point checklist | Doc 07 §5; efficacy via `S15` | ✅ exists, 🔬 unvalidated |
| **Accessibility** | WCAG 2.1 AA non-visualisation; keyboard-complete; accessible data equivalent **or** documented limitation | AC-MVP-22/23/24/25 | ✅ exists, 🔬 needs `S11` participant |
| **Performance** | NFR budgets as **CI assertions**, measured on real mid-range hardware — `R24`'s own mitigation | Phase 1 `S1` sets the numbers | 📋 + 🔬 |
| **Testing** | Engines testable without UI; content CI green; core flows free of unhandled errors | CI | 📋 |
| **Documentation** | Self-host ≤15 min (exists) **+** authoring guide sufficient for a stranger | AC-MVP-12 + new | 📋 |

---

## 7. §F.3 — the ten first-studio quality criteria, verbatim

| Item | Phase 0/0.5 coverage | Proposed addition |
|---|---|---|
| End-to-end learning workflow | AC-MVP-08/09 (two journeys) | **Q-G1:** all ten §2.3 steps demonstrably work for ≥3 concepts end to end, not just a filtering query |
| Real execution where promised | **AC-MVP-01/02/03/06** — strong | None needed |
| Error handling | AC-MVP-19 + Doc 08 §2 principle 5 | **Q-G2:** every error, empty and failure state names a next action — **verified by enumeration**, not assertion |
| Debugging | — | Out of v0.1 scope (M09); inspection only |
| Assessment | AC-MVP-17 | **Q-G3:** prediction locking verified by test (L2 is unmeasurable without it) |
| Persistence | AC-MVP-18 | **Q-G4:** P12 non-silence — first-run disclosure, persistent-storage request, proactive export prompt |
| Responsive layouts | **Doc 08 §7 only, `[RECOMMENDED]`; zero acceptance criteria** | **Q-G5:** three breakpoints behave as Doc 08 §7 specifies; <768 px states its limitation rather than silently degrading |
| Accessibility | **AC-MVP-22/23/24/25** — strong | None needed (`S11` participant is the gap) |
| Performance | AC-MVP-20 | **Q-G6:** `time-to-first-content` and `time-to-engine-ready` measured **separately**, on real mid-range hardware |
| Reliability | — | **Q-G7:** no unhandled rejection or console error on the ten core flows |
| Empty/loading/error/recovery | **AC-MVP-29 only (WASM unavailable)** | Covered by Q-G2 + Q-G5 |
| Documentation | AC-MVP-12 | **Q-G8:** one authoring guide sufficient for a stranger to add a unit (also `R18`'s measurement) |
| Testing | **Nothing anywhere** | **Q-G9:** engines independently testable without the UI (Doc 06 AC-4, currently `[RECOMMENDED]` with no criterion); content CI green |
| **Design-system consistency** | **Nothing anywhere** | **Q-G10:** a token set (type scale, spacing, colour, radius, state) exists and **every** v0.1 surface uses it — no ad-hoc values |

---

## 8. §F.6 — the cost of the quality requirement, verbatim

> **It does not add feature scope.** Not one module, unit or engine.
> **It does add engineering scope to v0.1.** A real token system, state coverage across every surface,
> three breakpoints, and a test baseline. **`[UNVALIDATED]` estimate: +20–35% on v0.1's engineering
> half.** Content is unaffected — and content is 100–200 h of the work.
> **It raises `R25`.** Ten new acceptance criteria against a version that already gained three items.
> `R25` is **owner-owned** and this is an owner-originated expansion.
> **It has a clean, available trade.** **Reduce the v0.1 curriculum from ~30 units to ~12** (fundamentals
> → joins → grouping, ending at the duplicate-row join). That removes **40–60 h** of content authoring
> plus 9–27 h of educational review — more than paying for the quality work. **Twelve units at a
> professional standard is a better first release than thirty at a rough one.**
> **What it does not justify:** starting design or architecture now.

---

## 9. §J — the eleven-item decision sheet, as presented

| # | Decision | Recommendation given |
|---|---|---|
| Q-1 | OD-02 ambiguity — project count | (a) Reading 1: ten as candidates, 2–3 committed |
| Q-2 | `real` vs `derived` boundary | (a) Tag describes the **claim**, so a decomposed stage is `derived` |
| Q-3 | C-14 minimum scope | (a) The five-item floor; items 1–4 now, item 5 as measurement |
| Q-4 | OD-06 competency model | (a) Accept with conditions 1–7 |
| Q-5 | OD-07 principles 11 and 12 | (a) Accept both with conditions 1–5 |
| Q-6 | Approve the Phase 0.5 documents | (a) Approve as a **corrected** baseline (§G, nine items) |
| Q-7 | Accept the product-vision changes | (a) Accept per OD-01/02 + Q-4/Q-5 |
| Q-8 | Authorise Phase 1 research | (a) 10 READY spikes + `S18`; hold 3; defer 3 |
| Q-9 | Authorise Phase 2 / implementation | (a) **Do not authorise** |
| Q-10 | Studio quality standard | (a) Adopt now as v0.1 acceptance criteria |
| Q-11 | The quality trade | (a) Accept — reduce v0.1 to ~12 units |

Plus four owner choices no analysis can settle: **content licence · contributor position/CLA ·
data-retention statement · internationalisation position.**

---

## 10. Phase 1 authorisation detail, as presented

**READY — authorise now (10):** `S1` engine benchmark + lazy load · `S3` parser · `S4` intermediate
rows · `S5` core format + cost measurement · `S6` editor · `S7` persistence + durability · `S8`
stack · `S13` provenance enforcement *(after S8)* · `S16` dependency health · `S17` reproducibility
envelope *(after S1/S4)*.

**NEW — `S18` (proposed, in no document):** conformance-stub feasibility. Can a deliberately fake
second engine implementing the Doc 06 §3 contracts validate domain-neutrality sufficiently to replace
a real second domain at v0.2? ~2 days, solo, no participants. Arises from `OD-04`.

**READY, non-blocking — at the owner's discretion (2):** `S15` review efficacy · `S12` measurement
vs privacy.

**BLOCKED on participants (3):** `S2` (~5 beginners + ~3 experienced) · `S5`'s reader trial
(2 readers) · `S11` (screen-reader user + auditing expertise).

**SHOULD BE DEFERRED (3):** `S9` execution infrastructure (v0.5+) · `S10` System B Python (v0.7;
research-grade `R1`) · `S14` DSA templates (v0.4/v0.7).

**Methodological gaps named:** no spike in either plan states a **hypothesis** (neither plan has such
a field); there is **no stop rule** for several simultaneous negative results; the `S8`/`S13`
circularity is acknowledged but unresolved; the **46–55 day total is an estimate, not a schedule** —
every input is an invented timebox with no velocity data.
