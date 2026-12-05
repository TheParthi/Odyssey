# Phase 1 exit assessment and Phase 2 readiness

| | |
|---|---|
| **Verdict** | **PHASE 2 IS NOT READY. 2 of 7 gates pass · 3 fail · 1 partial · 1 not sought.** Gates 2 and 3 were closed by a second research pass; **gate 2 now fails rather than being unverified.** |
| **Basis** | Doc 14 §8's seven gates, plus the explicit items in §11 of the Phase 1 brief |
| **Rule applied** | **No gate is passed on the strength of the authorised spikes being finished.** Completing authorised research is not the same as having the evidence a gate asks for. |

---

`[CONSTRAINT]` **This document holds the gate-by-gate evidence and reasoning.** The authoritative
classification — **PASS / FAIL / PARTIAL / BLOCKED / NOT VERIFIED** for every gate and every Phase 1
completion condition, plus four conditions no gate names — is **`26-phase1-exit-assessment.md`**,
which supersedes this document's summary counts and incorporates the corrections from
`22-independent-audit.md`.

## 0. The headline, stated before any detail

**Eleven of eleven authorised spikes were executed.** Seven complete, three partial, one blocked.
**And Phase 2 still does not open**, for three reasons that no amount of further authorised research
would fix:

1. **The engine trade is unresolved** and it is the owner's to make (`RQ-01` → `S8`).
2. **Content feasibility has no measurement at all**, because the only available author was a machine.
3. **The premise is unvalidated**, because `S2` is held by the owner's own decision.

`[CONSTRAINT]` **Gate 4 was known to be unmeetable before Phase 1 began** (Doc 14 §8 records it). It
is therefore not a surprise failure — but it is still a failure, and Phase 1 did not dissolve it.

---

## 1. The seven Phase 2 entry gates

### Gate 1 — MVP-blocking questions closed **with evidence** · ❌ **FAIL**

Required: `RQ-01`, `RQ-02`, `RQ-04`, `RQ-07`, `RQ-20`, `RQ-21`, `RQ-26`.

| RQ | Requirement | Evidence | Result |
|---|---|---|---|
| `RQ-01` engine | Closed with evidence | `S1` measured both candidates fully | ⚠️ **Evidence complete, decision open.** The measurement closed the *question*; the **owner's trade is unmade.** |
| `RQ-02` honest decomposition | Closed | `S4`: 22/25 stages reconcile, 3 refused, two causes isolated | ✅ **PASS** |
| `RQ-04` parser | Closed | `S3`: 19/19 on all three candidates | ✅ **PASS** on coverage; the *choice* is open (item 2 of the decision sheet) |
| `RQ-07` authoring format and cost | Closed | Format built, 2 units, CI 13/13. **Cost BLOCKED.** | ❌ **FAIL** — half the question is unanswered |
| `RQ-20` durability | Closed | `S7`: `persist()` denied, both stores die together, loss detectable. **Safari untested, quota untested.** | ⚠️ **PARTIAL** |
| `RQ-21` provenance enforcement | Closed | `S13`: 4 of 4 at build time | ✅ **PASS**, with V5/V6 recorded |
| `RQ-26` lazy loading | Closed | `S1`: reading path flat 0.2–0.6 s; engine path 331 s on 3G | ✅ **PASS** — answered in both directions |

**Gate 1 fails on `RQ-07`, and is incomplete on `RQ-01` and `RQ-20`.**

### Gate 2 — every `[UNVALIDATED]` NFR target confirmed or revised against measurement · ❌ **FAIL**

**Previously UNVERIFIED because it had not been attempted. It has now been attempted in full**
(`20-nfr-validation.md`), including **two new runs executed to close the two targets that had no
evidence at all.**

| NFR | Target | Measured | Result |
|---|---|---|---|
| `NFR-101` | TTI first visit ≤ 5 s | 202 ms read · 3,788 ms execute · **18 s on Fast 4G** | ⚠️ **Ambiguous — must be split** |
| `NFR-102` | Repeat visit, cached ≤ 1.5 s | **29 ms read · 2,325 ms execute (warm)** | ❌ **FAILS for execution** |
| `NFR-103` | Engine ready ≤ 3 s | **3,788 ms first visit** · 2,296 ms warm | ❌ **FAILS by 788 ms** |
| `NFR-104` | Download ≤ 8 MB compressed | **4.47 MiB over the wire** | ✅ **CONFIRMED** |
| `NFR-105` | Query ≤ 10k rows ≤ 200 ms | **72 ms max (PGlite)** | ✅ **CONFIRMED** |
| `NFR-106` | Visualisation ≤ 300 ms | none — no visualisation exists | ⬜ **Not measurable in Phase 1** |

**Result: the gate is assessed and it does not pass.** Two targets fail against measurement, one is
ambiguous as written, one cannot be measured until Phase 2 builds the thing it measures.

`[CONSTRAINT]` **No target was weakened to make it pass.** `NFR-102` and `NFR-103` are recorded as
**failing**, with the measurements that fail them and the revision each would need. Doc 14 §8 requires
targets *"confirmed or revised against measurement, with conditions recorded"* — **the conditions are
recorded; the revisions are the owner's to approve** (`17-owner-decision-sheet.md`, new item 12).

**The finding that matters most in this gate:** both failures have the same cause. **With every byte
cached, PGlite needs ~2.3 s before a learner can run a query.** That is engine instantiation, not
transfer, and **no cache, CDN or compression removes it.** Two of Phase 0's six performance targets
are therefore **unachievable with PGlite at any network speed** — which makes them an input to the
engine trade rather than performance work.

### Gate 3 — dependency register complete, with health and licence obligations · ✅ **PASS**

**Previously PARTIAL. The two gaps have been closed by execution** (`21-dependency-register.md`).

| | |
|---|---|
| **Register document** | **Now exists** — 8 load-bearing packages, scored against the `S16` bar committed and timestamped **before any scoring** |
| **Health** | **4 PASS · 2 CONDITIONAL · 2 FAIL.** The previously unscored editors are now scored |
| **Licence obligations** | Documented per package: MIT and Apache-2.0 only. **No copyleft, no attribution-in-UI, nothing constraining the content licence.** Two packages ship **no licence text**, so their licence rests on a metadata field — recorded as weaker evidence |
| **Result** | ✅ **PASS**, with the actions in §6 of the register carried into Phase 2 |

**The gate passes, and closing it produced the second pass's most surprising finding.** Scoring
CodeMirror from GitHub showed **every CodeMirror repository archived on 2026-04-15** — which, taken at
face value, is a FAIL on the two fatal dimensions for the editor `S6` recommends. **It would have been
the wrong answer:** CodeMirror **migrated off GitHub** to `code.haverbeke.berlin`, and
`@codemirror/view` 6.44.2 was published **2026-11-26** with 263 versions behind it.

`[CONSTRAINT]` **The bar's defect has now fired twice** — once for `libpg-query`, once for CodeMirror.
Its scoring rule makes bus factor fatal regardless of dimension 6 (upstream size), so a
single-maintainer project that is a global standard, with the best issue triage in the register and a
release eight days old, scores the same as an abandoned one. **The bar was not rewritten after the
fact**; both readings are reported and rewriting it is listed as a Phase 2 action.

**A sharper concern surfaced inside the pass:** `@codemirror/lang-sql` — the package supplying the
schema completion that won `S6` its recommendation — **has not been published since 2026-04-13**, and
its repository is archived with no self-hosted replacement. It is small and MIT, so vendoring or
forking is viable, but it must be watched.

### Gate 4 — content feasibility established with a **measured** per-unit authoring cost · ❌ **FAIL**

| | |
|---|---|
| Measured | **Nothing valid.** Two units in **66 seconds of wall clock** — by this model. |
| Why that is not the measurement | `R6` exists because *human* content estimates are optimistic. A machine emitting YAML measures none of the research, pedagogical judgement, rewriting or fatigue the estimate is about. |
| Result | ❌ **FAIL.** The hypothesis *"real cost exceeds 4–8 h"* is **untested** — neither supported nor falsified. |
| Cost to close | **One hour of a person's time with a timer.** The highest-value unexecuted hour in the programme. |
| The `S15` half of this gate | **Cannot be met** — `S15` is unauthorised. Doc 14 requires it to be **formally dropped or authorised**, and neither has happened. Decision sheet item 3. |

### Gate 5 — risk register re-scored · ✅ **PASS**

`12-risk-register-update.md`: every one of the six named risks addressed with cited evidence, **zero
downgrades**, one evidence-based **upgrade** (`R16` residual Low-medium → Medium), two new risks
(`R26` parser trilemma, `R27` environment-induced false teaching claims), and nine follow-on work
items named so they cannot drift into v0.1 unnoticed.

**This gate passes on its own terms.** It does not make the risks smaller.

### Gate 6 — `Q-10`'s standard reviewed against Phase 1's findings · ⚠️ **PARTIAL**

| Required | Status |
|---|---|
| `Q-G6`'s numbers set by `S1` | ✅ **Done** (`01` §6) |
| `Q-G9`'s engine testability confirmed by `S13`/`S18` | ⚠️ **Partially.** `S13` confirms build-time enforcement; **`S18`'s C6 — the honesty reconciliation — passed vacuously** on the non-SQL engine, so testability across engines is **not** confirmed |
| Any criterion Phase 1 shows infeasible **raised with the owner** | ✅ **Done, and raised rather than weakened:** `Q-G5` (three breakpoints) moved from no evidence to **partial** — CodeMirror lays out at 375 / 360 / 768 px with no overflow and working tap-to-type, but **the soft keyboard and real devices are unmeasured**; `Q-G8` (stranger authoring) **not started**; **4 of 10 criteria now have evidence** (`14` §3) |
| Result | **PARTIAL.** No criterion was weakened; seven remain unevidenced. |

### Gate 7 — owner review and approval · ⬜ **NOT APPLICABLE YET**

**Not sought, and it would be premature to seek it.** Gates 1 and 4 fail and gates 2, 3 and 6 are
partial. **This document exists to make that reviewable, not to request approval.**

### Gate summary

| Gate | First pass | **After the second research pass** |
|---|---|---|
| 1 · MVP questions closed with evidence | ❌ FAIL | ❌ **FAIL** |
| 2 · `[UNVALIDATED]` NFR targets | ⚠️ UNVERIFIED | ❌ **FAIL** — now assessed; 2 of 6 targets fail against measurement |
| 3 · Dependency register | ⚠️ PARTIAL | ✅ **PASS** — register written, editors scored |
| 4 · Measured authoring cost | ❌ FAIL | ❌ **FAIL** — needs a person, not research |
| 5 · Risk register re-scored | ✅ PASS | ✅ **PASS** |
| 6 · `Q-10` standard reviewed | ⚠️ PARTIAL | ⚠️ **PARTIAL** — `Q-G5` improved from no evidence to partial |
| 7 · Owner approval | ⬜ Not sought | ⬜ Not sought |

**2 pass · 3 fail · 1 partial · 1 pending.**

`[CONSTRAINT]` **The second pass moved gate 3 to a pass and gate 2 from unverified to a fail.** That
is the intended direction: an unverified gate is a gap in the assessment, whereas a failing gate is a
finding. **Assessing gate 2 made the overall position worse and more honest at the same time.**

---

## 2. The specific items §11 of the brief requires addressing

### 2.1 The unresolved `S2` premise limitation

| | |
|---|---|
| **State** | **`S2` is held. No participant was contacted. Nothing in Phase 1 validated the product premise.** |
| **What this blocks** | Whether learners want to see what the engine really did; whether a refusal reads as rigour or as a bug; whether prediction locking measures anything |
| **What Phase 1 added** | **A testable artefact.** `S4`'s refusal rule exists and was measured — 22 stages shown, 3 refused. The question can now be put to a learner with a working prototype instead of a description. |
| **Honest statement** | **The product premise was NOT validated while `S2` remains held**, and this document asserts nothing to the contrary. |

### 2.2 The `S15` / `Q-5` / `Q-8` conflict

**Unresolved.** `Q-5` condition 5 required review-efficacy to be scheduled; `Q-8` did not authorise
`S15`. Doc 14 requires it to be **formally dropped or authorised**; **neither has happened**, and
"leave it open" is the only one of four options with no argument for it.

**Consequence if unresolved:** gate `G-E` remains a **process** gate, not an efficacy gate — v0.1 can
prove the checklist was run and **not** that running it helps. **`R14` stays 🔴 Critical with an
unmeasured human mitigation.**

`[CONSTRAINT]` **`S15` did not run and nothing claims it did. Nothing in Phase 1 validated educational
correctness.** `S5`'s content CI catch is a *machine* control over mechanically checkable claims, and
it is explicitly not a substitute.

### 2.3 The `S12` decision

**Open.** `RQ-09` unanswered; **6 of Phase 0 §8's 8 success criteria remain unmeasurable**, including
both competency measures in aggregate. **No authorised spike depended on `S12`, so Phase 1 was not
blocked by it** — but Phase 2 cannot define success criteria it has no way to measure. Decision sheet
item 4.

### 2.4 The fourth participant need from `Q-G8`

**Not started.** `Q-G8` requires a stranger to author a unit against the guide. **`S5` §5 raises the
bar on what that test must cover:** the format appears to need **two author roles** — a prose/pedagogy
author and a SQL-correct technical author — and the authoring guide does not distinguish them. So
`Q-G8`'s stranger test is now **more informative and harder to design** than when it was written.

### 2.5 The `AC-MVP-13` / `Q-11` conflict

**Visible and unresolved.** Recorded `[OPEN]` in `../phase0.5/12-acceptance-criteria.md` §2.0 and in
decision sheet item 6. **Phase 1 did not expand the curriculum** — ~12 units, terminating at
duplicate-row join behaviour, deferred content preserved rather than deleted. **And `Q-11` paid off
twice technically**: it removed the grammar that would have forced the expensive WASM parser (`S3`
§4), and it cheapens the sql.js branch of the engine trade (`S8` §8).

### 2.6 The remaining owner choices

**Eleven open, zero resolved, zero assumed** — `17-owner-decision-sheet.md`. Four are new from Phase 1
(engine trade, parser position, and Phase 1's evidence materially changed the data-retention and
contributor items).

### 2.7 Are the professional first-release requirements sufficiently understood?

**Understood: yes. Demonstrated: no.**

| | |
|---|---|
| Doc 15's nine gates and ten criteria | Written, traceable, with per-criterion verification methods |
| Criteria with Phase 1 evidence | **4 of 10** — `Q-G2`, `Q-G6`, `Q-G9`, and `Q-G5` now **partially** (375 / 360 / 768 px layout measured; soft keyboard and real devices not) |
| Criteria with **no** evidence | **6 of 10**, including `Q-G8` (stranger authoring — not started) |
| Studio architecture constraint | **Preserved and unthreatened.** `S18` tested a *contract*, which Doc 15 explicitly permits as shared platform. **Nothing in Phase 1 proposes a generic studio**, and nothing progresses studio design either — correctly, per §12 of the brief. |

`[CONSTRAINT]` Doc 15 itself records that only 3 of 10 criteria are fully automatable and `Q-G8` is
not automatable at all. **So 3 of 10 is the expected shape of a research phase — and it is still not
a demonstration that the quality standard is reachable.**

### 2.8 Is technical feasibility supported by actual evidence?

**Yes — this is the strongest part of the assessment.**

Nine capabilities are proven by executed measurement, not argument: a real SQL engine in the browser
with per-node actual rows; honest decomposition with a measured refusal rule; build-time provenance
enforcement for all four enumerated classes; replay across a PostgreSQL major version; **divergence
detection, proven by forcing one**; v0.1 grammar coverage without a WASM parser; a 0.121 MB
keyboard-accessible editor with working schema completion; machine-checkable content correctness with
a real catch; and contracts that admit a non-SQL engine unchanged.

**One capability failed outright:** durability. **Two are unevaluated:** screen-reader and mobile
behaviour.

`13-technical-feasibility.md` §6 states the verdict: *the product is technically feasible, its
differentiator is technically feasible, and the price is paid by the weakest-connected learner.*

---

## 3. Phase 1 completion conditions

| Condition | Evidence | Result | Remaining limitation |
|---|---|---|---|
| All authorised spikes executed | `00` §1 — 11 of 11 | ✅ **PASS** | 3 partial, 1 blocked |
| No unauthorised spike executed | `00` §1, §3 | ✅ **PASS** | — |
| Every spike has an evidence record with a consistent structure | `01`–`11` | ✅ **PASS** | Written by the executing agent (`15` §6) |
| Falsification conditions tested | Each record §1 and its verdict section | ✅ **PASS** | `S5`'s could not be tested; recorded as untested |
| Limitations and reproduction recorded | Each record + `15` | ✅ **PASS** | Reproducibility ≠ validity (`15` §5.5) |
| Doc 14 updated with results, scope not replaced | `00` §6 + Doc 14's execution annexe | ✅ **PASS** | — |
| Risk register re-scored on evidence | `12` | ✅ **PASS** | — |
| Repository integrity preserved | `00` §4 | ✅ **PASS** | **No off-machine backup** (decision sheet 11) |
| **Owner decisions prepared, none taken** | `17`, consolidated in `25` | ✅ **PASS** | **Twelve open** |
| **Stop rule evaluated** | `00` §5 | ⚠️ **4 of 5 triggers evaluable, none fired. Trigger 5 has no valid input** (`15` §3) | The only cost-watching trigger is unusable for machine work |

**Phase 1's own conditions: met. Phase 2's entry gates: not met.** Those are different questions and
this document keeps them apart deliberately.

---

## 4. What would actually open Phase 2

In order of leverage, with honest costs:

| # | Action | Who | Cost | Opens |
|---|---|---|---|---|
| 1 | **Decide the engine trade** | **Owner** | A decision | `S8`, the framework, gate 1's `RQ-01`, Phase 2 architecture |
| 2 | **One hour of human authoring with a timer** | **Owner or an author** | ~1 h | **Gate 4** — the only hard failure that a single hour closes |
| 3 | **Resolve the `S15` conflict** — drop `Q-5` condition 5 or authorise `S15` | **Owner** | A decision | Gate 4's second half |
| 4 | **Approve the NFR revisions forced by measurement** — split `NFR-101`; revise `NFR-102`/`NFR-103` or accept them as engine-selection criteria | **Owner** | A decision | **Gate 2** — the only thing now standing between it and a pass |
| 5 | ~~Walk the `[UNVALIDATED]` NFR set~~ | — | — | ✅ **DONE** — `20-nfr-validation.md`; the gate is assessed and fails |
| 6 | ~~Health-score the editors; write the dependency register~~ | — | — | ✅ **DONE** — `21-dependency-register.md`; **gate 3 passes** |
| 7 | Re-run `S13` and `S18` in the chosen stack | Research | ~2 h, after #1 | Clears both `[DEVIATION]` notes |
| 8 | Start `S2` participant recruitment | **Owner** | Weeks of calendar | **The premise** — and nothing else can |
| 9 | **Commit, then configure a Git remote and a local mirror** | **Owner** | ~10 min | Protects everything above |

`[CONSTRAINT]` **Six of these nine are the owner's, not research's, and the two that were research's
have been done.** Phase 1 has reached the point where further machine research has sharply diminishing
returns: the cheapest remaining evidence is a person with a timer, and the most valuable is a person
learning SQL.

---

## 5. Recommendation on Phase 2

> **Do not begin Phase 2.**

Not because the research is incomplete — it is as complete as the authorisation allowed — but because
**two of the three things Phase 2 would build on are unsettled**: the engine, and whether anyone wants
the product.

**A narrower recommendation, offered as the realistic path:** the owner settles items 1, 3, 11 and the
new item 12 of the decision sheet (four decisions, no research), someone spends one hour authoring a
unit with a timer, and `S2` recruitment starts in parallel. **That closes gates 2 and 4, completes
gate 1, protects the repository, and begins the only evidence that can validate the premise** — and it
costs one afternoon plus a recruitment effort, not another research phase.

`[CONSTRAINT]` **The second pass changed the engine trade's price.** When item 1 of the decision sheet
was written, PGlite's cost was a 3.66 MiB payload and a 9 s cold boot. It is now also **two Phase 0
performance targets that cannot be met at any network speed**, and a 3G first query measured at **95.9
s rather than the derived ≈80 s.** The recommendation in that item does not change — option B still
builds a different product — but **the owner should decide it knowing the price went up.**

`[CONSTRAINT]` **Phase 2 is not authorised** (`Q-9`), and nothing in this document authorises it.
**This assessment does not pass a gate whose evidence is missing, and it does not declare Phase 2
ready on the strength of the authorised spikes being finished.**
