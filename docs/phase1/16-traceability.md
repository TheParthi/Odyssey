# Phase 1 traceability — research questions ↔ evidence ↔ decisions ↔ acceptance criteria

| | |
|---|---|
| **Purpose** | Make every Phase 1 conclusion checkable back to the thing that produced it, and make every gap visible as a gap |
| **Rule** | A cell reading **"none"** is a finding, not an omission |

---

## 1. Research questions

| RQ | Question | Spike | Executed? | Answer | Evidence |
|---|---|---|---|---|---|
| **`RQ-01`** | Which WASM SQL engine? | `S1` | ✅ | **A forced trade. No engine meets both plan detail and payload.** Owner-level call. | `01` §2, §3, §7 |
| **`RQ-02`** | Can decomposition be honest? | `S4` | ✅ | **Yes — GO, with a mandatory refusal rule.** 22/25 stages show, 3 refuse. | `03` §3–§6 |
| **`RQ-03`** | CodeMirror or Monaco? | `S6` | ✅ | **CodeMirror 6** — 7.4× smaller, no Tab trap, schema completion works. | `05` §2–§4, §7 |
| **`RQ-04`** | A parser with fidelity at acceptable size? | `S3` | ✅ | **Yes — all three cover v0.1 19/19.** Choice turns on error quality and health. | `02` §3, §6 |
| **`RQ-05`** | Storage capacity | `S7` | ✅ | 10 GB reported quota; **`estimate()` misreports usage by ~400×.** | `06` §2, §6 |
| **`RQ-07`** | An authoring format a non-programmer could use, and the real unit cost? | `S5` core | ⚠️ partial | **Format: yes. Non-programmer claim: probably needs two author roles. Cost: BLOCKED.** | `04` §2, §5, §6 |
| **`RQ-09`** | Measurement vs privacy | `S12` | ❌ **not authorised** | **UNANSWERED.** 6 of Phase 0 §8's 8 success criteria stay unmeasurable. | `17` item 4 |
| **`RQ-12`** | Which frontend stack? | `S8` | ⛔ **blocked** | **UNANSWERED — needs owner input.** All spike inputs are in place. | `07` §2, §4 |
| **`RQ-20`** | Storage **durability** | `S7` | ⚠️ partial | **`persist()` denied silently; IndexedDB and OPFS die together; every reached loss mode is detectable.** Safari untested. | `06` §3–§5 |
| **`RQ-21`** | Can provenance violations be caught mechanically? | `S13` | ✅ | **Yes — 4 of 4 at build time. Plus V5 (lint only) and V6 (undetectable).** | `08` §4, §5 |
| **`RQ-22`** | Can an execution be replayed? | `S17` | ✅ | **Yes — 11 queries, zero divergence across PostgreSQL 18.6 → 19.0. And the envelope detects a forced divergence.** | `10` §3–§5 |
| **`RQ-23`** | Are the dependencies healthy? | `S16` | ✅ | **4 PASS, 1 CONDITIONAL, 1 FAIL — and the FAIL is the parser `S3` recommended.** | `09` §3, §5 |
| **`RQ-24`** | Progressive disclosure density | `S5` reader trial | ❌ **held** | **UNANSWERED.** Needs 2 readers. | — |
| **`RQ-25`** | Does educational review catch planted errors? | `S15` | ❌ **not authorised** | **UNANSWERED.** `R14`'s human control is unmeasured. | `17` item 3 |
| **`RQ-26`** | Can engine loading be deferred? | `S1` | ✅ | **Yes for the reading path (0.2–0.6 s, flat). No rescue for the engine path (331 s on 3G).** | `01` §4 |

**The ✅ column above marks “executed”, not “answered”. Tallied by what the answer actually is:**

| | Count | Which |
|---|---|---|
| **Answered** | **7** | `RQ-02`, `RQ-03`, `RQ-05`, `RQ-21`, `RQ-22`, `RQ-23`, `RQ-26` |
| **Executed, but referred to the owner** | **2** | `RQ-01` (a forced trade, no engine meets both) · `RQ-04` (all three parsers cover v0.1; the choice turns on error quality and health) |
| **Partially answered** | **2** | `RQ-07` (format yes, cost blocked) · `RQ-20` (every reached loss mode detectable, Safari untested) |
| **Unanswered** | **4** | `RQ-09` and `RQ-25` unauthorised · `RQ-12` blocked on the owner · `RQ-24` held |

`[CONSTRAINT]` **Executing a spike is not answering its question.** `RQ-01` and `RQ-04` both have
complete evidence and no decision — counting them as answered would overstate Phase 1 by two.

## 2. Owner decisions ↔ Phase 1 evidence

| Decision | What Phase 1 did to it |
|---|---|
| **`Q-1`** ADR-0004 accepted with conditions | **Condition 5 discharged for the enumerated classes.** `S13` validated the enforcement mechanism: 4 of 4 catch at build time. **Two unenumerated classes found**, one lint-only, one undetectable. |
| **`Q-2`** provenance describes the **claim**, not the mechanism | **Empirically confirmed.** `S4` §4: the 22,740-row fan-out is `real` as the result of its own query and `derived` as a claim about the original — same number, two provenance values. |
| **`Q-3`** the five-item low-bandwidth floor | **Items 1, 2, 4 demonstrated satisfiable; item 5 done (`Q-G6` baseline); item 3 untested.** `01` §5. |
| **`Q-4.5`** `AC-05-25` restated | Untouched by Phase 1. |
| **`Q-5`** (review scheduling) vs **`Q-8`** (`S15` unauthorised) | **The conflict is live and unresolved.** `S15` did not run. `17` item 3. |
| **`Q-8`** the 11-spike authorisation | **Honoured exactly. 11 executed, 8 not touched.** `00` §1, §3. |
| **`Q-9`** repository hygiene | **Intact** — no non-`.md`/`.pdf` file added; all code lives outside the repo. `00` §4. |
| **`Q-10`** the ten quality criteria | **4 of 10 have evidence** (`Q-G2`, `Q-G6`, `Q-G9`, `Q-G5` partially). `14` §3. |
| **`Q-11`** ~12-unit curriculum | **Preserved, and it had two measurable effects:** removed the grammar that would have forced the expensive parser (`S3` §4), and reduced the cost of the sql.js branch (`S8` §8). |
| **`OD-04`** ADR-0005 deferred | **Not reopened.** `S18` tested a contract, not a product decision; 18/18 green **with 3 vacuous checks** is not a green light. `11` §8. |

## 3. Acceptance criteria ↔ evidence

| AC | Requirement | Evidence | Verdict |
|---|---|---|---|
| `AC-Q-C14-1` | Lesson renders without the engine | 2,608 B → first content in 202–621 ms | **SATISFIABLE** |
| `AC-Q-C14-2` | Engine fetch begins at the first executable step | `engineRequestedAtPageLoad = false` on all four profiles | **SATISFIABLE** |
| **`AC-Q-C14-3`** | **Real streamed byte progress** | Probe showed a **textual status, not bytes** | **UNTESTED** |
| `AC-Q-C14-4` | Stated limitation on engine failure, reading continues | Fetch blocked → status read `engine: FAILED …`; lesson still readable | **SATISFIABLE** |
| `AC-Q-C14-5` | First-content and engine-ready measured separately | `01` §4, §6 | **DONE** |
| `AC-MVP-22` | Keyboard-only operation **including execute** | **CodeMirror: clean. Monaco: traps plain Tab for 13 presses** | **FEASIBLE with CodeMirror; config-dependent with Monaco** |
| `AC-MVP-23` | WCAG AA | `role=textbox` on both; **no screen reader run** | **UNVERIFIED** |
| `AC-Q-G4` | Three observable behaviours on a clean profile | `S7` measured a clean profile: **IndexedDB empty, indistinguishable from a new learner** | **Partially evidenced** |
| **`AC-MVP-13`** vs **`Q-11`** | Curriculum breadth | **Neither resolved nor obscured** | **`[OPEN]` — `17` item 6** |
| `Q-G2` | Every state names a next action | `on_failure` is structural in `S5`'s format | **SUPPORTED** |
| `Q-G5` | Three breakpoints | **375 / 360 / 768 px measured** — no overflow, tap-to-type works. Soft keyboard and real devices unmeasured | **PARTIAL** |
| `Q-G6` | Performance baseline | 621 ms / 330,793 ms uncompressed (**95,929 ms brotli**) / 9,019 ms / 3.66 MiB compressed, **4.47 MiB transferred** | **BASELINE SET, `[UNVALIDATED]` as targets** |
| `Q-G8` | A stranger can author a unit | **Not started** — needs the fourth participant | **NO EVIDENCE** |
| `Q-G9` | Content CI green as a release gate | 13/13, with a real `R14`-class catch | **PROTOTYPE EXISTS** |
| `Q-G1`, `Q-G3`, `Q-G7`, `Q-G10` | Design and learner criteria | Untouched — require design or learners | **NO EVIDENCE** |
| `NFR-207` | Visualisation matches the engine | `S4`'s refusal rule is the mechanism; **`FR-315`'s boundary text is now drafted from measurement** | **MECHANISM PROVEN** |

## 4. Risks ↔ evidence ↔ movement

| Risk | Gating spike | Executed? | Movement |
|---|---|---|---|
| `R3` SQL honesty | `S4` | ✅ | **High, unchanged.** Mitigation now mechanical; rule is self-referential. |
| `R5` WASM payload | `S1` | ✅ | **High, unchanged.** Confirmed and arguably understated. |
| `R6` content volume | `S5` cost | ⛔ **blocked** | **Critical, unchanged. No valid measurement exists.** |
| `R14` incorrect explanations | `S15` | ❌ **unauthorised** | **Critical, unchanged.** CI catch is strong; pedagogy unexamined. |
| `R15` data loss | `S7` | ⚠️ partial | **High, unchanged. One mitigation struck as ineffective.** |
| `R16` modelled-as-real | `S13` | ✅ | **Residual RAISED** Low-medium → **Medium**. V6 is undetectable. |
| `R17` dependency abandonment | `S16` | ✅ | **High, unchanged.** PGlite healthier than feared; parser layer worse. |
| `R18` contributor onboarding | `Q-G8` | ❌ **not started** | **High, unchanged. Mitigation weakened** — authoring looks like a two-role job. |
| `R25` commitment inflation | — | n/a | **Critical, unchanged.** No scope added; **9 follow-ons named so they cannot drift in.** |
| **`R26`** parser trilemma | `S3` + `S16` | ✅ | **NEW — High.** |
| **`R27`** environment-induced false claims | `S17` run 3 | ✅ | **NEW — High.** |

**Downgrades: 0. Upgrades: 1. New: 2.**

## 4.1 `[UNVALIDATED]` NFR targets ↔ evidence

Added by the second research pass. Full detail: `20-nfr-validation.md`.

| NFR | Target | Evidence | Result |
|---|---|---|---|
| `NFR-101` | TTI first visit ≤ 5 s | 202 ms read · 3,788 ms execute · 18 s Fast 4G | ⚠️ **Ambiguous — must be split** |
| `NFR-102` | Repeat visit ≤ 1.5 s | **2,325 ms execute**, 29 ms read, warm cache, 4 disk-cache hits | ❌ **FAILS for execution** |
| `NFR-103` | Engine ready ≤ 3 s | **3,788 ms** first visit; 2,296 ms warm | ❌ **FAILS by 788 ms** |
| `NFR-104` | ≤ 8 MB compressed | **4.47 MiB** over the wire, brotli q5 | ✅ **CONFIRMED** |
| `NFR-105` | ≤ 200 ms for ≤ 10k rows | **72 ms max**, PGlite, 8 queries, 50k-row dataset | ✅ **CONFIRMED** |
| `NFR-106` | Visualisation ≤ 300 ms | none — no visualisation exists | ⬜ **Not measurable** |

## 4.2 Phase 2 gates ↔ the documents that assess them

| Gate | Assessed in | Result |
|---|---|---|
| 1 · MVP questions | `18` §1 | ❌ FAIL |
| **2 · `[UNVALIDATED]` NFRs** | **`20-nfr-validation.md`** | ❌ **FAIL** (was unverified) |
| **3 · Dependency register** | **`21-dependency-register.md`** | ✅ **PASS** (was partial) |
| 4 · Measured authoring cost | `18` §1, `04` §6 | ❌ FAIL |
| 5 · Risk register | `12` | ✅ PASS |
| 6 · `Q-10` standard | `18` §1, `14` §3 | ⚠️ PARTIAL |
| 7 · Owner approval | — | ⬜ Not sought |

## 5. Where traceability itself breaks

`[CONSTRAINT]` Four honest gaps in this matrix:

1. **`FR-*` requirement IDs are only partially traceable.** `FR-315` is named because `S4` drafted its
   text; the wider requirement set was not walked spike by spike. A full `FR-*` ↔ evidence pass was
   not done and is Phase 2 entry work.
2. **`AC-MVP-*` coverage is partial.** `AC-MVP-13`, `-18`, `-22`, `-23`, `-25` are traced; the rest were
   not in any authorised spike's scope.
3. **Phase 0's eight success criteria are not traceable at all**, because `RQ-09`/`S12` is
   unauthorised. **Six of the eight become unmeasurable**, including both competency measures in
   aggregate. That is a decision consequence, not a traceability defect — but it shows up here.
4. **No evidence traces to a learner.** Every row above is a machine measurement, a document, or a
   labelled design judgement. **The product's own success criteria are about learners.**
