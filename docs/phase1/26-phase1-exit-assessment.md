# Phase 1 exit assessment — classified

| | |
|---|---|
| **Purpose** | Classify **every** Phase 1 completion condition and **every** Phase 2 entry gate as **PASS · FAIL · PARTIAL · BLOCKED · NOT VERIFIED** |
| **Relationship to `18`** | `18-phase2-readiness.md` holds the **gate-by-gate evidence and reasoning** and stays as written. **This document is the classification instrument** and supersedes `18`'s summary counts |
| **Rule applied** | **A gate does not pass because the research finished.** It passes when the evidence the gate asks for exists. Research completing and a gate passing are different events, and Phase 1 produced many of the first and few of the second |
| **Date** | 2026-12-04, incorporating the corrections from `22-independent-audit.md` |

**The five classifications, defined so they are not used loosely:**

| | Means |
|---|---|
| **PASS** | The evidence the condition asks for exists and supports it |
| **PARTIAL** | Some of the required evidence exists; the rest is named and absent |
| **FAIL** | The evidence exists **and does not support the condition.** A measured miss, not an absence |
| **BLOCKED** | The work cannot proceed without a decision or resource the programme does not control |
| **NOT VERIFIED** | Not attempted, or attempted and inconclusive. **Never a synonym for PASS** |

`[CONSTRAINT]` **FAIL and NOT VERIFIED are not interchangeable, and conflating them is the most
common way a readiness report flatters itself.** `NFR-102` **FAILS** — it was measured at 2,325 ms
against a 1.5 s target. `NFR-106` is **NOT VERIFIED** — there is no visualisation to measure. The
first is knowledge; the second is a gap.

---

## 1. Phase 1 completion conditions

| | Condition | Classification | Basis | Remaining limitation |
|---|---|---|---|---|
| **1.1** | All authorised spikes executed | ✅ **PASS** | `00` §1 — **11 of 11**: 7 complete, 3 partial, 1 blocked | `S8` blocked on the owner, not on research |
| **1.2** | No unauthorised spike executed | ✅ **PASS** | `00` §1, §3 — `S2`, `S5` reader trial, `S9`, `S10`, `S11`, `S12`, `S14`, `S15`: **exactly 8, none touched** | Two dependency deviations honoured **in substance**, both recorded in `00` §3 |
| **1.3** | Every spike has an evidence record of consistent structure | ✅ **PASS** | `01`–`11`, same seven-section shape | **Written by the executing agent.** `15` §6, `22` §4 |
| **1.4** | Falsification conditions tested | ✅ **PASS** | Each record §1 and its verdict | **`S5`'s could not be tested** and is recorded as untested, not as passed |
| **1.5** | Limitations and reproduction recorded | ✅ **PASS** | Each record + `15` §5.2–5.3a; **21 named scripts, all verified present** (`22` §1) | **Reproducibility is not validity.** A wrong number reproduces perfectly |
| **1.6** | Doc 14 updated with results, approved scope not replaced | ✅ **PASS** | Annexe A below an `[ADDED AFTER APPROVAL]` marker | — |
| **1.7** | Risk register re-scored on evidence | ✅ **PASS** | `12` §0 — **0 downgrades**, 1 raised, 1 worsened, 1 widened, 2 new (`R26`, `R27`) | No risk was downgraded, which is the check that matters |
| **1.8** | Repository integrity preserved | ✅ **PASS** | `00` §4 and re-verified today: **no non-`.md`/`.pdf` file anywhere in `docs/`**; all spike code outside the repository; Phase 0's 15 tracked files unmodified | **No off-machine backup exists.** `27` §1 |
| **1.9** | Owner decisions prepared, none taken | ✅ **PASS** | `17`, consolidated in `25` — **twelve open, zero resolved, zero assumed** | — |
| **1.10** | Stop rule evaluated | ⚠️ **PARTIAL** | `00` §5 — 4 of 5 triggers evaluable, **none fired** | **Trigger 5 has no valid input.** It watches cost, and `S5` showed machine authoring time measures nothing about human cost. The only cost-watching trigger is **unusable for machine work** |
| **1.11** | **The record audited against its evidence** | ✅ **PASS** | `22` — every figure recomputed, every count re-tallied; **no fabricated evidence, no conclusion overturned, 10 defects, 5 material, 7 corrected** | **Same-agent audit.** `H-12` is the unexecuted independent check |

**Phase 1's own conditions: 10 PASS, 1 PARTIAL, 0 FAIL.**

`[CONSTRAINT]` **This is the result that is easiest to misread.** Phase 1 did the work it was
authorised to do, honestly and reproducibly. **That is a statement about the research programme, not
about the product.** The gates below are the statement about the product.

## 2. Phase 2 entry gates

### Gate 1 — MVP-blocking questions closed with evidence · ❌ **FAIL**

| RQ | Classification | Basis |
|---|---|---|
| `RQ-01` engine | ⚠️ **PARTIAL** | Both candidates fully measured. **The question is answered; the trade is unmade.** Evidence complete, decision open (`D-1`) |
| `RQ-02` honest decomposition | ✅ **PASS** | `S4`: 22/25 stages reconcile, 3 refused, two causes isolated, rule has no false positives on the corpus |
| `RQ-04` parser | ⚠️ **PARTIAL** | 19/19 coverage on all three. **The choice is open** and collides with the health bar (`D-2`) |
| `RQ-07` authoring format and cost | ❌ **FAIL** | Format built, two units, CI 13/13 — **and the cost measurement is BLOCKED.** Half the question is unanswered, and the half that is unanswered is the half `R6` needs |
| `RQ-20` durability | ⚠️ **PARTIAL** | `persist()` denied silently, both stores die together, every reached loss mode detectable. **Safari NOT VERIFIED, quota exhaustion NOT VERIFIED** |
| `RQ-21` provenance enforcement | ✅ **PASS** | `S13`: 4 of 4 at build time, plus V5 lint-only and V6 undetectable recorded; the `mintReal` import rule catches 3/3 |
| `RQ-26` lazy loading | ✅ **PASS** | **Answered in both directions** — reading path flat at 0.2–0.6 s across 22× bandwidth; engine path 95,929 ms on 3G with brotli, so **no rescue** |

**Gate 1: ❌ FAIL** — on `RQ-07`, with three PARTIALs beside it. **3 of 7 PASS.**

### Gate 2 — every `[UNVALIDATED]` NFR confirmed or revised against measurement · ❌ **FAIL**

| NFR | Classification | Measured |
|---|---|---|
| `NFR-101` TTI ≤ 5 s | ⚠️ **PARTIAL** — **ambiguous as written** | 202 ms reading · 3,788 ms executing · **18,000 ms on Fast 4G.** Must be split; **"mid-range laptop" NOT VERIFIED** |
| `NFR-102` repeat visit ≤ 1.5 s | ❌ **FAIL** | **2,325 ms** executing, warm cache, 4 disk hits. **Fails by 825 ms, and the residual is boot, not transfer** |
| `NFR-103` engine ready ≤ 3 s | ❌ **FAIL** | **3,788 ms** first visit on the most favourable condition tested. **788 ms over** |
| `NFR-104` download ≤ 8 MB | ✅ **PASS** | **4.47 MiB** over the wire at brotli q5 |
| `NFR-105` query ≤ 200 ms | ✅ **PASS** | **72 ms** max on the ≤10k-row subset, on a dataset 5× the target scale |
| `NFR-106` visualisation ≤ 300 ms | ⬜ **NOT VERIFIED** | **No visualisation exists to measure.** Not a failure — an absence |

**Gate 2: ❌ FAIL** — 2 confirmed, 2 measured failures, 1 ambiguous, 1 unmeasurable. **The gate was
attempted in full and it does not pass.**

`[CONSTRAINT]` **No target was weakened to make this gate pass**, and `25` `D-12` recommends holding
`NFR-102` and `NFR-103` unrevised until the engine is chosen, precisely so they keep constraining it.

### Gate 3 — dependency register complete, with health and licence obligations · ✅ **PASS**

| | |
|---|---|
| **Basis** | `21-dependency-register.md`: 8 packages, health scored against a **pre-committed timestamped bar**, licence obligations enumerated |
| **Classification** | ✅ **PASS** — the gate asks for a complete register, and the register is complete |
| **What passing does not mean** | **The register's content is bad news.** 4 PASS, 1 CONDITIONAL, 1 FAIL — and **the FAIL is the parser `S3` recommended.** Two licence gaps remain open. `R26` was raised from this evidence |
| **Remaining limitation** | **Two licence gaps** (`09` §6). The gate passes on completeness; `D-2` and `D-7` act on the content |

### Gate 4 — content feasibility with a **measured** per-unit authoring cost · ❌ **FAIL**

| | |
|---|---|
| **Classification** | ❌ **FAIL**, and **BLOCKED on a resource rather than on research** |
| **Basis** | `04` §6. Machine authoring produced two units in **66 seconds**, and that figure is explicitly fenced as worthless for `R6`: it measures nothing about research, pedagogical judgement, rewriting or fatigue |
| **Why FAIL rather than NOT VERIFIED** | The gate names a **measured** cost. The measurement was attempted, produced a number, and **the number was correctly rejected as invalid.** That is a tested and failed condition |
| **What closes it** | **`H-1` — one person, about two hours.** The highest-value unexecuted hour in the programme and **the only hard gate failure that no machine work can touch** |

### Gate 5 — risk register re-scored · ✅ **PASS**

| | |
|---|---|
| **Basis** | `12` — `R5`, `R6`, `R14`, `R15`, `R16`, `R18`, `R3`, `R17`, `R25` re-scored on evidence; **`R26` and `R27` newly raised** |
| **Classification** | ✅ **PASS** |
| **The check that matters** | **Zero risks were downgraded.** One raised, one worsened, one widened. A register that only improves after its own research is a register being managed rather than measured |

### Gate 6 — `Q-10`'s standard reviewed against Phase 1's findings · ⚠️ **PARTIAL**

| | |
|---|---|
| **Basis** | `14` §3 — **4 of 10 criteria have evidence**: `Q-G2` supported, `Q-G5` **partially** (375/360/768 px measured; soft keyboard and real devices **NOT VERIFIED**), `Q-G6` baseline set, `Q-G9` prototype exists |
| **Classification** | ⚠️ **PARTIAL** |
| **Honest framing** | Doc 15 records that only **3 of 10 criteria are fully automatable** and `Q-G8` is not automatable at all — **so a research phase was never going to evidence ten.** Four is above that ceiling and still six short of the standard. **Understood as a requirement; unproven as an outcome** |
| **Correction applied** | This count read "3 of 10" in four documents until `22` `A7`; one of them also **denied that `Q-G5` had any evidence**, contradicting `05` §5.1 |

### Gate 7 — owner review and approval · ⬜ **NOT VERIFIED**

| | |
|---|---|
| **Classification** | ⬜ **NOT VERIFIED — and correctly so.** The owner has not reviewed Phase 1 |
| **Why not BLOCKED** | Nothing prevents it. The package is ready: `19` (the A–J report), `22` (the audit), `25` (twelve decisions), this document |
| **What it needs** | The owner to read and respond. **It is the last gate and it cannot be anticipated** |

### Gate summary

| Gate | Classification |
|---|---|
| 1 — MVP-blocking questions | ❌ **FAIL** (3 of 7 PASS, 3 PARTIAL, 1 FAIL) |
| 2 — `[UNVALIDATED]` NFRs | ❌ **FAIL** (2 PASS, 2 FAIL, 1 PARTIAL, 1 NOT VERIFIED) |
| 3 — dependency register | ✅ **PASS** |
| 4 — measured authoring cost | ❌ **FAIL** / **BLOCKED on one person's time** |
| 5 — risk register | ✅ **PASS** |
| 6 — `Q-10` standard | ⚠️ **PARTIAL** |
| 7 — owner review | ⬜ **NOT VERIFIED** |

**2 PASS · 3 FAIL · 1 PARTIAL · 1 NOT VERIFIED.**

## 3. The four conditions no gate names

Classified here because the brief requires nothing be passed by omission.

| | Condition | Classification | Basis |
|---|---|---|---|
| **3.1** | **The product premise is validated** | ⬜ **NOT VERIFIED** | `14` §1. **No learner has seen a lesson, a prediction lock or a refusal.** `S2` is held. Every Phase 1 result is about whether it can be built |
| **3.2** | **Educational correctness is controlled** | ⚠️ **PARTIAL** | Content CI caught a **real** educational defect — a lesson teaching something the learner could not observe. **And `04` §4 states its ceiling: CI cannot judge pedagogy.** `S15` is unauthorised, so the human control is **NOT VERIFIED** |
| **3.3** | **The record is independently verified** | ⬜ **NOT VERIFIED** | `22` was a same-agent audit and says so. **`H-12` is unexecuted** |
| **3.4** | **The research survives the machine it was produced on** | ❌ **FAIL** | **No commit since `a7bcada` (Phase 0 only). No remote. 64 untracked files, ~143,700 words, one disk.** `27` §1 |

`[CONSTRAINT]` **3.4 is the only FAIL on this entire page that can be fixed in ten minutes, and it is
the only one whose failure mode is total.**

## 4. The assessment in one paragraph

**Phase 1 met its own conditions and did not open Phase 2.** Eleven authorised spikes ran, eight
unauthorised ones did not, the evidence reproduces, no risk was downgraded and no NFR was weakened to
make a gate pass. **Two of seven entry gates pass.** Three fail — one on a half-answered research
question, one on two measured NFR misses, one on a measurement that needs a human being. **The product
premise remains unvalidated and the research remains unbacked-up.** Phase 1's honest result is that
**it established what can be built, found two hard limits in the process, and left the question of
whether it should be built exactly where it found it.**

## 5. Recommendation

**Do not open Phase 2.** Not because the research was insufficient — it was sufficient for what it was
authorised to cover — but because **three gates fail on evidence and the decisions that would close
them have not been made.** The ordered path is in `27-roadmap-to-phase2.md`; the first item on it
takes ten minutes and the second is `D-1`.
