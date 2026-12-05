# 14 — Revised Phase 1 Plan

| | |
|---|---|
| **Phase** | 0.5 → 1 |
| **Revised** | 2026-12-04 |
| **Status** | **`[OWNER-APPROVED]`** — owner decision **`Q-8`** (resolves `OD-08`). Supersedes the 2026-12-03 `[Proposed]` version of this document. |
| **Register** | `../decisions/OWNER-DECISIONS-2026-12-04.md` §8 |
| **Relationship to Phase 0** | Phase 0's plan (`../phase0/09-phase1-research-plan.md`) **remains valid and unmodified.** This revises it. Every original spike is retained; none was invalidated. |
| **Does not authorise** | Phase 2, architecture, design or implementation — owner decision **`Q-9`**. |

---

## 0. What owner decision `Q-8` changed

| | |
|---|---|
| **Authorised (11)** | `S1` · `S3` · `S4` · `S5` **core** · `S6` · `S7` · `S8` · `S13` *(after `S8`)* · `S16` · `S17` *(after `S1`/`S4`)* · **`S18` (new)** |
| **HELD on participants (3)** | `S2` · `S5`'s **reader trial** · `S11` |
| **DEFERRED (3)** | `S9` (v0.5+) · `S10` (v0.7) · `S14` (v0.4/v0.7) |
| **NOT AUTHORISED (2)** | `S12` · `S15` — *optional, at the owner's discretion, and not authorised* |
| **New field required per spike** | A **hypothesis** and a **falsification condition**. *Neither Phase 0's plan nor the 2026-12-03 revision had such a field* — every spike stated a method and a deliverable but never what it expected to find, which makes a negative result indistinguishable from a badly run spike. |
| **New rule** | A **stop rule** for multiple simultaneous negative results — §6.2. |
| **Resolved** | The **`S8`/`S13` circularity**, acknowledged but unresolved in the previous version — §5.1. |
| **Effort** | **46–55 days remains an estimate, never a schedule** — §6. |

`[CONSTRAINT]` **§2's authorised spikes and §3's held, deferred and unauthorised spikes are
structurally separate sections, by requirement.** A held spike listed beside an authorised one is read
as planned work, which is `R25` arriving through formatting.

### 0.1 Rules, unchanged from Phase 0

No production code · throwaway spikes · **measure, don't estimate** · **a negative result is a
successful spike** · timebox everything.

**Plus, from the 2026-12-03 revision:** a spike that produces a number **must record the hardware,
browser and network conditions it was measured under.** Phase 0's `[UNVALIDATED]` targets become
commitments in Phase 2, and an unqualified number is not a measurement.

**Plus, new under `Q-8`:** every spike states a **hypothesis** before it runs, and a **falsification
condition** — the specific observation that would make the hypothesis false. A spike whose
falsification condition cannot be stated is not a spike; it is exploration, and should be labelled as
such.

---

## 1. Authorised spikes — summary

| ID | Spike | Answers | Effort | Depends on | Class |
|---|---|---|---|---|---|
| `S1` | Engine benchmark + lazy load | `RQ-01`, `RQ-26`, `R5` | 3–4 d + 1 d | — | ✅ READY |
| `S3` | SQL parser evaluation | `RQ-04` | 2–3 d | — | ✅ READY |
| `S4` | Intermediate-rows prototype | `RQ-02`, `R3` | 5–7 d | `S1`, `S3` | ✅ READY |
| `S5` core | Authoring format + cost measurement | `RQ-07`, `R6` | 3–4 d | — | ✅ READY (core only) |
| `S6` | Editor evaluation | `RQ-03` | 2 d | — | ✅ READY |
| `S7` | Persistence + durability | `RQ-05`, `RQ-20`, `R15` | 2 d + 1 d | — | ✅ READY |
| `S8` | Frontend stack decision | `RQ-12` | 2 d | `S1`, `S4`, `S6` | ✅ READY |
| `S13` | Provenance enforcement prototype | `RQ-21`, `R16` | 2 d | **`S8`** | ✅ READY, sequenced |
| `S16` | Dependency health assessment | `RQ-23`, `R17` | 2 d | — | ✅ READY |
| `S17` | Reproducibility envelope | `RQ-22` | 2 d | **`S1`, `S4`** | ✅ READY, sequenced |
| **`S18`** | **Conformance-stub feasibility** | `OD-04`, ADR-0005 | **2 d** | `S8`, `S13` | ✅ READY, **new** |

**Total authorised: 28–34 days.**

---

## 2. Authorised spikes — in full

### `S1` · Engine benchmark + lazy load

| Field | Content |
|---|---|
| **Research question** | `RQ-01` — which WASM SQL engine meets the curriculum's needs within the payload budget? **Plus `RQ-26`** — can engine loading be deferred without breaking the lesson experience? |
| **Hypothesis** | **PGlite meets the `EXPLAIN (ANALYZE, FORMAT JSON)` requirement but exceeds a defensible payload budget on a mid-range laptop; sql.js/SQLite-WASM fits the budget but cannot produce the plan detail the curriculum teaches.** If true, the product faces a real trade rather than a choice. Secondarily: **lazy loading makes the payload survivable**, because the reading path does not need the engine. |
| **Rationale** | `R5` is the risk that decides whether persona P1 is reachable at all, and it was raised to **High** in Phase 0.5. Every NFR target in Phase 0 is `[UNVALIDATED]`; this spike replaces all of them with measurements. |
| **Method** | Boot PGlite, sql.js and SQLite-WASM. Load a ~50k-row schema. Run the curriculum's hardest queries — now the **12-unit** curriculum's hardest, per owner decision `Q-11`, which may lower the bar. Capture `EXPLAIN (ANALYZE, FORMAT JSON)`. Measure compressed payload, cold boot, query latency. Test on the owner's laptop, **throttled**, on **real Safari**, and on a **real phone**. Then implement deferred loading and measure `time-to-first-content` and `time-to-engine-ready` **separately**. |
| **Dependencies** | None. **Runs first.** |
| **Effort** | 3–4 days + **1 day** for the lazy-load extension |
| **Expected evidence** | A benchmark table of measured numbers, each annotated with hardware, browser and network conditions; an engine recommendation; two separately reported timing metrics. |
| **Falsification condition** | **The hypothesis is false if any engine meets both the plan-detail requirement and the payload budget** on the throttled mid-range target. That would be the best available outcome and would remove the trade entirely. |
| **Completion criteria** | All three engines measured on all four targets · both timing metrics reported separately · a written recommendation naming what the choice gives up · **`Q-G6`'s numbers set** · every `[UNVALIDATED]` NFR in Phase 0 doc 04 either confirmed or revised with the measurement beside it |
| **Decision informed** | `RQ-01` engine choice · `Q-G6` / `AC-Q-C14-5` · `AC-Q-C14-2` and `-3` (items 2–3 of the `C-14` floor become checkable) · `S4`'s and `S8`'s starting assumptions · `R5`'s residual |
| **Status** | ✅ **READY — authorised** |

### `S3` · SQL parser evaluation

| Field | Content |
|---|---|
| **Research question** | `RQ-04` — is there a parser with sufficient dialect fidelity at an acceptable bundle size? |
| **Hypothesis** | **`libpg_query` (WASM) has the fidelity but not the size; the JavaScript parsers have the size but fail on recursive CTEs and window functions.** |
| **Rationale** | `S4` cannot decompose what it cannot parse. The parser is the hidden dependency of the product's entire differentiator. |
| **Method** | Test `libpg_query` (WASM), `pgsql-ast-parser` and `node-sql-parser` on dialect fidelity, CTE/recursive/window/subquery coverage, error positions and bundle size. **Verify licences; assume nothing.** |
| **Dependencies** | None. Parallel with `S1`. |
| **Effort** | 2–3 days |
| **Expected evidence** | A coverage matrix and a recommendation. |
| **Falsification condition** | **False if a JavaScript parser covers the 12-unit curriculum's full grammar** — which `Q-11` makes materially more likely, since window functions moved to v0.15. This is one place where the curriculum reduction may genuinely reduce technical risk. |
| **Completion criteria** | All three parsers scored on all five dimensions · licences **verified, not assumed** · coverage assessed against the **12-unit** grammar **and** the full-module grammar separately, so v0.15 is not accidentally designed out |
| **Decision informed** | `RQ-04` · `S4`'s feasibility · `S8`'s bundle budget |
| **Status** | ✅ **READY — authorised** |

### `S4` · Intermediate-rows prototype — **the most important spike**

| Field | Content |
|---|---|
| **Research question** | `RQ-02` — can query decomposition be made **honest**? |
| **Hypothesis** | **Decomposition diverges from the real plan on a minority of queries, the divergences are systematic rather than random, and a refusal boundary can be drawn such that we decompose only where the derived stage is defensible.** The product's differentiator depends on this being true. |
| **Rationale** | `R3` — the engine may not have executed the query the way our teaching model says it did. This is the one risk that could make the product **dishonest** rather than merely incomplete, and honesty is the thesis. |
| **Method** | Implement decomposition (approach A) over ~20 queries of rising complexity against the `S1` engine. Compare **every** derived stage to the real `EXPLAIN ANALYZE` plan. Record **every divergence and every outright failure.** Define the refusal boundary for FR-315. |
| **Dependencies** | `S1` (engine), `S3` (parser) |
| **Effort** | 5–7 days |
| **Expected evidence** | A divergence report; a **go/no-go on the derived pipeline**; the honest-labelling design. |
| **Falsification condition** | **False in either direction, and both matter.** If divergence is *rare and unsystematic*, the refusal boundary is unnecessary and the feature is simpler than planned. If divergence is *pervasive or unpredictable*, **the derived pipeline cannot ship** and the product falls back to showing the real plan only — which revises the differentiator claim itself. |
| **Completion criteria** | ~20 queries attempted · every divergence recorded with its cause · a refusal boundary **written as a rule, not a judgement** · a go/no-go stated plainly · the provenance tag each stage carries confirmed as **`derived`** per owner decision `Q-2` |
| **Decision informed** | `RQ-02` · `R3`'s residual · whether `C-12`'s premise holds · `S17`'s envelope fields · the honesty of the whole product |
| **Status** | ✅ **READY — authorised** |

### `S5` **core** · Authoring format + cost measurement

| Field | Content |
|---|---|
| **Research question** | `RQ-07` — is there an authoring format a non-programmer could use, and what does a unit really cost to write? |
| **Hypothesis** | **The real per-unit cost exceeds the 4–8 h first-of-its-kind estimate**, because `R6` exists precisely because content estimates are habitually optimistic — *"including, probably, these"* (Doc 07 §6). |
| **Rationale** | Content is the **larger half** of the work (~55–135 h for v0.1 after `Q-11`). Phase 1 as originally planned measured every technical unknown and left the project's largest cost unmeasured. |
| **Method** | Draft the format, then **write two real units in it** — one beginner `SELECT`, one from the joins/grouping range now terminating the v0.1 curriculum — including exercises, expected results and hints. **Measure actual authoring time.** Assess whether a non-programmer could do it. |
| **Dependencies** | None. |
| **Effort** | 3–4 days |
| **Expected evidence** | A format spec, two real units, and a **measured** per-unit cost. |
| **Falsification condition** | **False if two units are authored within the estimated 4–8 h each** including exercises and validation. One unit is not evidence; the second is where the template's value shows. |
| **Completion criteria** | Two units authored and runnable · time recorded **per unit**, not in aggregate · the format spec written down · an extrapolation to ~12 units stated with its assumptions · **note for owner choice 1.4**: whether the format forecloses internationalisation, recorded as a finding, **not as a decision** |
| **Decision informed** | `RQ-07` · `R6`'s mitigation · Doc 07 §6's estimates · `Q-G8`'s authoring guide · indirectly, owner choice 1.4 (`16-open-owner-choices.md`) |
| **Status** | ✅ **READY — core authorised.** The **reader trial** extension (`RQ-24`, two readers at two densities) is **HELD** — see §3.1. |

### `S6` · Editor evaluation

| Field | Content |
|---|---|
| **Research question** | `RQ-03` — CodeMirror 6 or Monaco? |
| **Hypothesis** | **CodeMirror 6 wins on bundle size and mobile behaviour; Monaco wins on out-of-the-box completion.** Given `R5`, size is likely decisive. |
| **Rationale** | The editor is the learner's primary input surface, and `AC-MVP-22` requires **keyboard-only operation of every function including execute**. An editor that fights the keyboard requirement is disqualifying regardless of its other merits. |
| **Method** | Compare bundle size, schema-aware completion, **keyboard and screen-reader behaviour**, mobile behaviour and licence. |
| **Dependencies** | None. |
| **Effort** | 2 days |
| **Expected evidence** | A recommendation with the trade named. |
| **Falsification condition** | **False if either editor fails the keyboard or screen-reader requirement outright** — then it is not a trade, it is a single viable option, and the accessibility criteria decide. |
| **Completion criteria** | Both editors scored on all five dimensions · keyboard operation of **execute** specifically verified · licences verified · a recommendation naming what it gives up |
| **Decision informed** | `RQ-03` · `S8`'s bundle budget · `AC-MVP-22` / `23` feasibility |
| **Status** | ✅ **READY — authorised** |

### `S7` · Persistence + durability

| Field | Content |
|---|---|
| **Research question** | `RQ-05` (capacity) **and `RQ-20`** (durability). The scope change from *capacity* to **data loss** was Phase 0.5's correction and is the point of the spike. |
| **Hypothesis** | **Silent data loss cannot be fully prevented in a browser-only architecture** — Safari eviction, storage pressure, clear-site-data and a new device all destroy learner work, and no client-side technique closes all four. |
| **Rationale** | `R15` (data loss) is **High**, principle 12 is now **`[CONFIRMED]`** (owner decision `Q-5`), and **`AC-Q-G4`** requires v0.1 not to store work silently. If the hypothesis holds, honesty — disclosure and export — is the only available mitigation, which is exactly what `AC-Q-G4` requires. |
| **Method** | Test engine-native persistence, IndexedDB and OPFS. Establish real quotas. **Force eviction. Long idle. Private browsing. Clear-site-data. Quota exhaustion mid-lesson.** On **real Safari and real iOS.** |
| **Dependencies** | None. |
| **Effort** | 2 days + **1 day** for the durability extension |
| **Expected evidence** | A persistence design, and an enumeration of **every** way learner work can be destroyed, with whether each is detectable. |
| **Falsification condition** | **False if every loss mode is either preventable or detectable-and-warnable.** Detectability matters as much as prevention: a loss we can warn about is survivable, a silent one is not. |
| **Completion criteria** | All three storage mechanisms tested · all five destructive scenarios **forced, not reasoned about** · real Safari **and** real iOS covered · each loss mode marked preventable / detectable / silent · **findings written up as input to owner choice 1.3 (data retention) — which this spike informs and does not decide** |
| **Decision informed** | `RQ-05`, `RQ-20` · `R15`'s residual · **`AC-Q-G4`**'s wording · `AC-MVP-18` · owner choice 1.3 |
| **Status** | ✅ **READY — authorised** |

### `S8` · Frontend stack decision

| Field | Content |
|---|---|
| **Research question** | `RQ-12` — which frontend stack? |
| **Hypothesis** | **The owner's existing familiarity will outweigh marginal technical differences**, because `R10` (bus factor 1, motivation decay) is a High risk and an unfamiliar stack is a direct contributor to it. |
| **Rationale** | Deliberately decided **after** engine, parser, visualisation and editor are known, so the stack serves the product rather than the reverse. |
| **Method** | Weigh static-deployability, bundle control, visualisation rendering performance, accessibility, longevity and **the owner's existing familiarity — a real factor against `R10`, not a concession.** **Plus, new:** whether the stack can mechanically enforce the provenance contract (§5.1). |
| **Dependencies** | `S1`, `S4`, `S6` |
| **Effort** | 2 days |
| **Expected evidence** | An ADR. |
| **Falsification condition** | **False if a stack the owner does not know is decisively better** on bundle control or visualisation performance — "decisively" meaning a difference large enough to outweigh a named `R10` cost, **stated as a number, not an impression.** |
| **Completion criteria** | An ADR written with the alternatives and what each gives up · familiarity recorded as an **explicit weighted factor**, not a tiebreak applied silently · **provenance-enforceability assessed as a first-class criterion** (§5.1) · the **studio architecture constraint** from `Q-10` recorded as a requirement the stack must not obstruct |
| **Decision informed** | `RQ-12` · `S13`'s feasibility · `R10` · the Phase 2 architecture it does **not** authorise |
| **Status** | ✅ **READY — authorised** |

### `S13` · Provenance enforcement prototype — **after `S8`**

| Field | Content |
|---|---|
| **Research question** | `RQ-21` — can the four provenance violation classes be caught **mechanically**? |
| **Hypothesis** | **Two of the four are mechanically catchable and two are not.** Missing provenance and a downgrade at render are structural and testable. `modelled`-on-a-`real`-path and mixing `curated` with `real` depend on **semantic intent** a type system cannot see. |
| **Rationale** | ADR-0004's claim that *"honesty becomes a build-time property"* is, under owner decision `Q-2` condition 3, **an aim and not an established property** until this spike reports. The whole provenance contract rests on whether enforcement is real or aspirational. |
| **Method** | Implement the four-value contract in the **`S8`-chosen** stack. Attempt four violations — missing provenance · `modelled` on a `real` path · downgrade at render · mixing `curated` with `real`. Confirm whether each fails at **build or test** time. |
| **Dependencies** | **`S8`** — and the dependency runs both ways; see §5.1. |
| **Effort** | 2 days |
| **Expected evidence** | Four violations attempted, four results, each labelled **build-time / test-time / undetectable**. |
| **Falsification condition** | **False if all four are catchable** — then ADR-0004's claim stands as written and `Q-2`'s condition 3 can be lifted. **Also false if none are** — then provenance is documentation, and the contract's enforcement language must be rewritten rather than softened. |
| **Completion criteria** | All four classes attempted **in the real stack, not a sketch** · each result classified · **ADR-0004's conditions 4 and 5 either lifted or confirmed on the evidence** · if any class is undetectable, a **review-based** compensating control proposed |
| **Decision informed** | `RQ-21` · `R16` (modelled-as-real) · ADR-0004's conditions · **potentially the `S8` stack choice itself** · `Q-G9` |
| **Status** | ✅ **READY — authorised, sequenced after `S8`** |

### `S16` · Dependency health assessment

| Field | Content |
|---|---|
| **Research question** | `RQ-23` — are the candidate dependencies healthy enough to build a decade-scale project on? |
| **Hypothesis** | **At least one load-bearing candidate fails a reasonable health bar** — most likely on contributor concentration, since WASM database ports tend to be one-maintainer projects. |
| **Rationale** | `R17` (dependency abandonment) is **High**, and the product's central technical bet — a real SQL engine in the browser — rests on a small number of specialised projects. |
| **Method** | **Define the minimum bar *before* scoring** — the sequence matters, because a bar set after seeing the scores is not a bar. Then assess each candidate on release cadence, contributor concentration, bus factor, issue latency, breaking-change history, upstream size and governance. **Verify licences; assume nothing.** |
| **Dependencies** | None. Parallel with `S1`. |
| **Effort** | 2 days |
| **Expected evidence** | A health table against a pre-committed bar, and a licence verification for every candidate. |
| **Falsification condition** | **False if every candidate clears the bar** — in which case `R17` can be lowered, which no other spike can do. |
| **Completion criteria** | The bar **written down and timestamped before any scoring** · all candidates scored on all seven dimensions · every licence verified **from source, not from a summary** · for each failure, a **genuinely viable** fallback named — not a nominal one |
| **Decision informed** | `RQ-23` · `R17`'s residual · `R7` ("free" claim) · the dependency register deliverable · `S1`'s and `S3`'s recommendations |
| **Status** | ✅ **READY — authorised** |

### `S17` · Reproducibility envelope — **after `S1`/`S4`**

| Field | Content |
|---|---|
| **Research question** | `RQ-22` — can an execution be replayed and reconciled after the engine version changes? |
| **Hypothesis** | **Replay succeeds for results and fails for plans.** Row output is stable across engine versions; `EXPLAIN ANALYZE` output is not, because the planner is exactly what changes between versions. |
| **Rationale** | A competency claim resting on an execution that can no longer be reproduced is a claim with no evidence behind it. This is the honesty thesis applied to the **record**, not the display. |
| **Method** | Capture the envelope fields **during `S1`/`S4` executions** — not in a separate exercise, which is why it is sequenced after them. Then attempt replay and reconciliation **after an engine version change.** |
| **Dependencies** | **`S1`, `S4`** |
| **Effort** | 2 days |
| **Expected evidence** | The envelope field set, and a replay result for **both** rows and plans across a version boundary. |
| **Falsification condition** | **False if plan output replays stably** across a version change — then the envelope is simpler than assumed. **Also false if row output does not** — which would be the worse finding and would call the entire evidence model into question. |
| **Completion criteria** | The envelope field set written down · replay attempted across a **real** version change, not a simulated one · rows and plans reported **separately** · the consequence for competency evidence stated plainly |
| **Decision informed** | `RQ-22` · what a competency record must store · Doc 03's evidence standards · `R16` |
| **Status** | ✅ **READY — authorised, sequenced after `S1`/`S4`** |

### `S18` · Conformance-stub feasibility — **new**

| Field | Content |
|---|---|
| **Research question** | **Can a deliberately fake second engine, implementing the Doc 06 §3 contracts, validate domain-neutrality sufficiently to replace a real second domain at v0.2?** |
| **Origin** | **`OD-04` / ADR-0005.** This spike appears in **no earlier document.** ADR-0005 proposed a real thin second domain at v0.2 and evaluated four alternatives — **none of which was a conformance test.** The option was not rejected; it was never raised. `S18` exists to evaluate it before v0.2 is committed. |
| **Hypothesis** | **A stub validates the contracts' *mechanics* but not their *sufficiency*.** It will catch SQL-specific assumptions leaking into shared interfaces, and it will **not** surface requirements a second real domain would have — because a stub contains only what we already imagined. |
| **Rationale** | ADR-0005 is **Deferred** (owner decision `OD-04`), and its surviving requirement is that the shared contracts gain a second consumer **before a third module depends on them**. The *form* that consumer takes is open, and a stub costs a fraction of a real module. |
| **Method** | Build a deliberately fake engine implementing the Doc 06 §3 contracts — timeline, provenance, execution. Write a test suite asserting the contracts hold for **both** it and the SQL engine. **Then adversarially ask what a real second domain would have needed that the stub did not reveal**, and record the answer honestly. |
| **Dependencies** | `S8` (stack), `S13` (provenance enforcement) |
| **Effort** | **~2 days, solo, no participants** |
| **Expected evidence** | A working stub, a passing or failing contract suite, and a **written list of what the stub cannot tell us** — the last item being the deliverable that actually decides the question. |
| **Falsification condition** | **False if the stub surfaces a contract defect nobody anticipated.** That would prove a stub is a real validator and not a mirror, and would make a thin real second domain at v0.2 unnecessary. |
| **Completion criteria** | The stub implements **all** Doc 06 §3 contracts, not the convenient subset · the suite runs against both engines · the "what this cannot tell us" list written **before** the conclusion · a recommendation on ADR-0005's deferred question, explicitly **not** a decision |
| **Decision informed** | **ADR-0005 / `OD-04`** · v0.2's content · ADR-0004 condition 6 (*multiple genuinely different domains validate the shared contract*) · `Q-G9` |
| **Status** | ✅ **READY — authorised, new under `Q-8`** |

---

## 3. Not authorised — held, deferred and optional

`[CONSTRAINT]` **Nothing in this section is planned work.** It is recorded so the reasons are not
lost, and separated from §2 so it cannot be read as a schedule.

### 3.1 HELD on participants (3)

Held because they **require people who have not been recruited**, not because they are low value. Two
of the three are among the most valuable spikes available.

| ID | Spike | Participants needed | Why it is held, not cancelled |
|---|---|---|---|
| **`S2`** | **Learner validation** — moderated sessions, journey J1 on a paper or clickable mock; observe where learners stall and whether a pipeline view creates understanding or confusion. **Extended** to test whether a learner can distinguish `derived` from `real` when both are shown (tests `C-12`'s premise). | **~5 beginners (P1) + ~3 experienced (P3)** | **The cheapest spike that can invalidate the entire premise.** Phase 0's plan called it near-mandatory in any version of Phase 1, and that assessment stands. **Hypothesis:** beginners find the pipeline view clarifying for filtering and joins and **confusing for grouping**. **Falsified if** beginners cannot distinguish `derived` from `real` even when both are labelled — which would undermine `C-12` and the provenance contract's entire user-facing purpose. |
| **`S5` reader trial** | The `RQ-24` extension only: author 2 units at **two densities** from one source and trial with one beginner and one experienced reader. **`S5`'s core is authorised** (§2). | **2 readers** | Progressive disclosure is a `[RECOMMENDED]` UX position with no evidence behind it. Cheap to run once readers exist. |
| **`S11`** | **Accessible visualisation** — prototype the stage-data table equivalent and validate it. | **A screen-reader user + auditing expertise** | **`AC-MVP-24` is written to accept either a validated equivalent *or* a documented limitation.** Without `S11`, v0.1 ships the documented limitation. That is honest and it is the weaker outcome. Quality gate **G-F** depends on this participant. |

### 3.2 A fourth participant need — `Q-G8`

Owner decision **`Q-10`** created criterion **`Q-G8`**: *one authoring guide sufficient for a stranger
to add a unit*. Verifying it **requires a person who is not the maintainer** (Doc 15 §6: not
automatable at all). It is therefore the **fourth** participant-dependent item, and it was **not on the
list when `Q-8` was decided.**

| | |
|---|---|
| **Who** | One person, not the maintainer, with enough technical literacy to edit a content file. **Not** a SQL expert — the point is the guide, not their knowledge. |
| **When** | After `S5` produces the format, before v0.1's definition of done. |
| **Also measures** | **`R18`** (contributor onboarding cost) — currently unmeasured. |
| **Interacts with** | Owner choices **1.1** (content licence) and **1.2** (contributor position) — a stranger adding a unit raises both. |

### 3.3 Participant preparation plan

**No recruitment has happened. No participant has been contacted. Nothing below has been done** — it is
what would have to be done, written now so it is not improvised later.

| Step | Content | Blocked by |
|---|---|---|
| **1 · Define** | Per spike: how many people, what characteristics actually matter, and **what would make a participant unsuitable**. `S2` needs genuine beginners — the hardest to source honestly, because *"a beginner"* who has written SQL before is not one. | Nothing |
| **2 · Prepare materials** | `S2` needs journey J1 as a paper or clickable mock, a session script, and a **non-leading** observation protocol. `S11` needs the stage-data table prototype. `S5`'s trial needs the two density variants. **`Q-G8` needs the authoring guide to exist.** | `S5` core (for `Q-G8`), `S4` (for a realistic `S2` mock) |
| **3 · Ethics and data** | What is recorded, what is kept, what is destroyed, what participants are told. **A product whose own data-retention position is unresolved (owner choice 1.3) cannot credibly write a participant data policy** — these should be settled together. | **Owner choice 1.3** |
| **4 · Recruit** | `S2`: 5 beginners + 3 experienced. `S5`: 2 readers. `S11`: 1 screen-reader user **plus** auditing expertise — *the single hardest to source, and it must not be substituted with a sighted person using a screen reader.* `Q-G8`: 1 non-maintainer. | Steps 1–3 |
| **5 · Pilot** | Run `S2`'s protocol once with someone whose data will be **discarded**. A moderated protocol that has never been rehearsed produces findings about the protocol. | Step 4 |
| **6 · Run and report** | Per spike, against the completion criteria above. | Step 5 |

`[CONSTRAINT]` **Phase 1's authorised spikes do not depend on any of this.** All 11 are
**solo-executable** and can run to completion while recruitment has not started. That is why `Q-8`
could authorise them.

`[OPEN]` **`S11`'s participant is the one that cannot be worked around.** `S2`'s absence leaves the
premise unvalidated; `S11`'s absence leaves an accessibility limitation shipped. Both are recorded
honestly rather than mitigated by a substitute.

### 3.4 DEFERRED (3)

| ID | Spike | Deferred to | Why |
|---|---|---|---|
| `S9` | **Execution-infrastructure reality check** — Judge0 licence and self-host obligations; realistic minimum hosting price; isolation requirements; Pyodide / QuickJS-WASM browser-side alternatives | **v0.5+** | M02 is at v0.5. Researching hosting cost and isolation now is `R25` in action: it makes a deferred module feel imminent. |
| `S10` | **System B feasibility, Python only** — step-level trace via `sys.settrace`; event-model normalisation; trace volume; backward navigation; Python Tutor's actual licence. **C/C++/Rust/Go explicitly excluded.** | **v0.7** | `R1` is **research-grade and Critical**. M03 System B is at v0.7 (correction `G-2`). |
| `S14` | **DSA animation template coverage** — paper exercise, no code; classify ~60 problems against 7–10 candidate structural templates | **v0.4 / v0.7** | M03 System A is at v0.4. **Note:** the 2026-12-03 revision argued `S14` was *"cheap, paper-based, and attacks one of the two most dangerous risks"* and could run in any low-energy week. `Q-8` deferred it anyway, which is consistent with `R25` discipline — **cheap is not a reason to do work for a version three releases away.** |

### 3.5 NOT AUTHORISED (2)

| ID | Spike | Status | Consequence, recorded honestly |
|---|---|---|---|
| **`S12`** | **Measurement vs privacy** — choose explicitly between opt-in aggregate telemetry, no telemetry with moderated testing, or local-only learner-visible metrics (`RQ-09`) | ❌ **Optional, not authorised** | **`RQ-09` stays unanswered, and 6 of Phase 0 §8's 8 success criteria become unmeasurable** — including **both** competency measures in aggregate. Full analysis: `16-open-owner-choices.md` §3. **No authorised spike depends on `S12`**, so Phase 1 is not blocked. |
| **`S15`** | **Educational review efficacy** — author 10 SQL units with 6 realistic errors planted; set aside several days; review using only the checklist; record the detection rate (`RQ-25`) | ❌ **Optional, not authorised** — **and this contradicts `Q-5` condition 5, which required it to be scheduled** | Quality gate **G-E remains a process gate, not an efficacy gate** (Doc 15 §7): v0.1 can prove the checklist was run and **not** that running it helps. **`R14` (incorrect explanations) stays 🔴 Critical with an unmeasured mitigation.** The conflict and four options are in `16-open-owner-choices.md` §2 — **recorded, not resolved.** The honest case for leaving it unauthorised: `S15` measures *the maintainer's own detection rate on defects the maintainer planted*, which cannot distinguish "the checklist works" from "I remember what I hid". |

---

## 4. Sequencing

```
STAGE 1 — the hardest constraints, in parallel          [authorised]
  S1  engine benchmark + lazy load   ─┐
  S3  parser evaluation              ─┤
  S6  editor evaluation              ─┤ independent
  S7  persistence + durability       ─┤
  S16 dependency health              ─┤
  S5  authoring format (core)        ─┘

STAGE 2 — the differentiator                            [authorised]
  S1 + S3 ──▶ S4 intermediate rows ──▶ S17 reproducibility envelope

STAGE 3 — the stack, then honesty in it                 [authorised]
  S1 + S4 + S6 ──▶ S8 stack ──▶ S13 provenance ──▶ S18 conformance stub
                        ▲                │
                        └─── feedback ───┘        (see §5.1)

  ▼ dependency register · licence audit · risk re-score · report · GATE

────────────────────────────────────────────────────────────────────
NOT IN THE ABOVE — no stage, no sequence, no date:
  HELD on participants    S2 · S5 reader trial · S11 · (Q-G8 verification)
  DEFERRED                S9 (v0.5+) · S10 (v0.7) · S14 (v0.4/v0.7)
  NOT AUTHORISED          S12 · S15
────────────────────────────────────────────────────────────────────
```

**`S2`'s absence from Stage 1 is the most significant change from the previous plan.** Phase 0 and the
2026-12-03 revision both put `S2` first and called it near-mandatory, because it is the only spike that
can invalidate the premise. It is now held on participants. **Phase 1 therefore validates the
technology thoroughly and the premise not at all** — and that belongs in the Phase 1 report rather
than being discovered at the Phase 2 gate.

---

## 5. Dependencies and the circularity

| Spike | Depends on | Why |
|---|---|---|
| `S4` | `S1`, `S3` | Cannot decompose without an engine and a parser |
| `S8` | `S1`, `S4`, `S6` | The stack is chosen **after** the product's needs are known |
| `S13` | `S8` | Enforcement is implemented **in** the chosen stack |
| `S17` | `S1`, `S4` | Envelope fields are captured **during** their executions |
| `S18` | `S8`, `S13` | The stub implements the contracts in the chosen stack |

### 5.1 The `S8` / `S13` circularity — resolved

**The problem.** `S13` must run **in** the `S8`-chosen stack, so `S13` depends on `S8`. But `RQ-21`'s
answer *may change the stack choice* — a stack that cannot mechanically enforce the product's core
honesty property is a poor fit for this product. So `S8` depends on `S13`'s finding. The previous
version of this plan **acknowledged this and left it unresolved**; `Q-8` condition 6 requires a
resolution.

**The resolution — a two-pass structure with a pre-committed reversal rule.**

| Pass | What happens |
|---|---|
| **1 · `S8` judges enforceability as a criterion, not a result** | `S8` scores each candidate stack on **how plausibly it can enforce the provenance contract** — type-system expressiveness, build-time assertion capability, lint extensibility. This is a **design judgement**, available without `S13`, and it is now an explicit `S8` criterion rather than an afterthought. |
| **2 · `S13` tests the winner against a rule written in advance** | `S13` implements enforcement in the chosen stack. **The reversal rule is written into `S8`'s ADR before `S13` runs:** *if `S13` finds the chosen stack catches **fewer** violation classes than `S8` predicted, and a runner-up was scored as plausibly catching **more**, `S8`'s ADR is reopened.* |

**Why this resolves it rather than hiding it.** The circularity is real and cannot be removed — the
information genuinely flows both ways. What **can** be removed is the **bias**: a reversal rule written
*after* seeing `S13`'s result would be rationalised, because reopening a stack decision is expensive
and the temptation to accept "two of four is probably fine" would be strong. Committing the threshold
in advance makes the reversal mechanical rather than discretionary.

`[CONSTRAINT]` **The cost of a reversal is real: `S13` would re-run (2 days), and `S18` with it.** The
rule exists so that cost is accepted in advance or not at all — **not weighed in the moment against a
finding that makes it inconvenient.**

---

## 6. Effort — an estimate, never a schedule

| | Days |
|---|---|
| **Authorised spikes (11)** | **28–34** |
| ↳ of which, extensions absorbed into `S1` and `S7` | +2 |
| ↳ of which, `S18` (new) | 2 |
| Held on participants (`S2`, `S5` trial, `S11`) | 6–8 — **not scheduled** |
| Deferred (`S9`, `S10`, `S14`) | 10–11 — **not Phase 1** |
| Not authorised (`S12`, `S15`) | 3 — **not planned** |
| **The former "full Phase 1" total** | **46–55** |

`[CONSTRAINT]` `[UNVALIDATED]` **The 46–55 day figure is an estimate and not a schedule**, per `Q-8`
condition 1. **Every input is an invented timebox with no velocity data behind it.** No spike in this
plan has ever been run, so there is no basis for believing any individual number, let alone their sum.
Its only legitimate use is **relative** — `S4` is the biggest, `S12` the smallest — and even that
ordering is a guess.

**What `Q-8` actually authorises is 28–34 days of estimated work**, which at a solo part-time pace is
plausibly **2–3 calendar months**. The remaining 18–21 days belong to work that is held, deferred or
unauthorised, and **must not be added to a plan.**

### 6.1 Minimum viable Phase 1

Retained from the previous version, **recalculated against the authorisation**: `S1` → `S3` → `S4` →
`S5` core → `S6` → `S7` → `S8` → `S13` — about **21–27 days**.

The previous version listed `S15` as *"newly near-mandatory"* in the minimum set. **`S15` is not
authorised**, so the minimum set now contains **nothing that validates `R14`'s mitigation.** That is a
real reduction in what the minimum set establishes, and it is recorded rather than quietly absorbed.

### 6.2 Stop rule — new, `Q-8` condition 5

Phase 1 has eleven authorised spikes that can each return a negative result, and no document said what
happens if several do. **A plan without a stop rule continues by default**, and continuing by default
is how a project spends a year proving something it already had evidence against.

**Stop and return to the owner — do not continue to the next spike — if any of these holds:**

| # | Trigger | Why it is a stop and not a finding |
|---|---|---|
| **1** | **`S4` returns no-go on the derived pipeline** | The differentiator is gone. Everything after `S4` is research for a product whose central claim has changed. **Stop regardless of what else has succeeded.** |
| **2** | **Any three authorised spikes meet their falsification condition in the negative direction** | Three unrelated negatives is not bad luck; it is evidence that something upstream in the premise set is wrong. |
| **3** | **`S1` and `S3` both fail** — no engine fits the payload budget **and** no parser fits the bundle | The technical foundation does not exist as assumed, and `S4` cannot be meaningfully attempted. |
| **4** | **`S7` finds silent, undetectable loss in every storage mechanism** | `AC-Q-G4` and principle 12 cannot be satisfied by a browser-only architecture, which is ADR-0002's central bet. |
| **5** | **Measured effort on any spike exceeds its timebox by more than 2×** | The first real velocity signal this project has ever had. It bears on every estimate in every document, and acting on it late is worse than stopping early. |

**A stop is not a cancellation.** It is a return to the owner with evidence, and the available
responses include revising the premise, narrowing the product, or continuing deliberately with the
finding on the record.

`[CONSTRAINT]` **Trigger 5 is the one most likely to be ignored**, because overrunning a timebox feels
like a personal failure rather than data. It **is** data — and it is the only data of its kind the
project will get before Phase 2 commits to a timeline.

---

## 7. Deliverables

| Deliverable | Produced by | Effect of `Q-8` |
|---|---|---|
| Technology Research Report | `S1`, `S3`, `S6`, `S7`, `S8` | Complete |
| **Open-Source Dependency Register** — *health*, not just licence | all spikes + **`S16`** | Complete |
| Licence Audit | **`S16`** | **Reduced** — `S9`'s Judge0 licence work is deferred |
| Technical Feasibility Report | `S4`, **`S13`**, **`S17`**, **`S18`** | **Reduced** — `S9` and `S10` deferred, so M02 and System B feasibility are **not** established |
| **Content Feasibility Report** | **`S5` core** | **Materially reduced** — `S14` deferred and **`S15` not authorised**, so it reports **measured authoring cost only** and says nothing about review efficacy or DSA template coverage |
| Proof-of-Concept Recommendations | per spike | Complete for authorised spikes |
| Technical Risk Assessment — re-scored Doc 09 | all | Complete, with the gaps named |
| **Learner validation findings** | `S2` | ⬜ **Not produced — `S2` is held.** The Phase 1 report must say so explicitly. |
| Measured NFR targets | **`S1`** | Complete — replaces every `[UNVALIDATED]` value |
| **`Q-G6` baseline** | **`S1`** | New, from owner decision `Q-10` |

The **Content Feasibility Report** was the 2026-12-03 revision's most important addition to Phase 1's
outputs — on the reasoning that *"Phase 1 as originally planned would have measured every technical
unknown and left the project's largest cost unmeasured."* **Two of its three inputs are now gone.** It
will measure per-unit authoring cost, which is the single most valuable of the three, and it will **not**
establish content feasibility in the fuller sense its name implies. **It should be retitled, or its
limits stated in its first paragraph.**

---

## 8. Decision gates

Phase 2 begins only when **all** hold:

1. MVP-blocking questions closed **with evidence**: `RQ-01`, `RQ-02`, `RQ-04`, `RQ-07`, `RQ-20`, `RQ-21`, `RQ-26`.
2. Every `[UNVALIDATED]` NFR target confirmed or revised **against measurement**, with conditions recorded.
3. Dependency register complete, including health and licence obligations.
4. Content feasibility established: **measured** per-unit authoring cost. *(`RQ-25`'s detection rate was part of this gate in the previous version. **`S15` is not authorised, so that part cannot be met** — it must be either formally dropped or `S15` authorised. See `16-open-owner-choices.md` §2.)*
5. Risk register re-scored.
6. **`Q-10`'s standard reviewed against Phase 1's findings** — `Q-G6`'s numbers set by `S1`; `Q-G9`'s engine testability confirmed by `S13`/`S18`; any criterion Phase 1 shows to be infeasible **raised with the owner rather than quietly weakened.**
7. Owner review and approval.

`[CONSTRAINT]` **Gate 4 cannot currently be fully met**, and gate 6 is new. Neither is a reason to
start Phase 2 early; both are reasons the gate is a real gate.

### 8.1 Findings that would change the plan

| If Phase 1 finds… | Then |
|---|---|
| **Decomposition can't be made honest (`S4`)** | Ship the real plan only; drop the derived pipeline; **revise the differentiator claim publicly.** **Stop-rule trigger 1.** |
| No engine meets payload **and** `EXPLAIN` needs (`S1`) | Lower the curriculum ceiling with SQLite, or reconsider hosting and accept the cost. **`Q-11`'s 12-unit curriculum makes this materially less likely** — a lower ceiling is easier to meet. |
| Lazy loading doesn't work (`S1`/`RQ-26`) | Payload becomes decisive; SQLite gains weight. **`AC-Q-C14-2` would be unsatisfiable as written**, and the `C-14` floor would need **owner revision, not silent weakening.** |
| Silent data loss is unpreventable (`S7`/`RQ-20`) | Optional accounts move earlier as a **backup target only** — never as a feature gate. **`AC-Q-G4`'s disclosure becomes the primary mitigation**, which raises the urgency of owner choice 1.3. |
| Provenance not mechanically enforceable (`S13`) | **Apply §5.1's pre-committed reversal rule**, then fall back to a mandatory field plus tests, and **rewrite ADR-0004's enforcement language** rather than softening it further. |
| Per-unit authoring cost far exceeds estimate (`S5`) | `R6` materialising. Cut curriculum breadth further, or build authoring tooling first. **`Q-11` already spent this lever once** — a second reduction below 12 units would reach the duplicate-row join itself, **which is the thesis.** |
| Dependency fails the health bar (`S16`) | Keep the fallback **genuinely** viable; isolate behind the Doc 06 contract; disclose the risk. |
| **A stub does surface unanticipated contract defects (`S18`)** | ADR-0005's thin second domain at v0.2 may be **unnecessary**. Report to the owner; **`OD-04` is theirs to revisit.** |
| **Replay fails for rows, not just plans (`S17`)** | The competency evidence model is unsound. **Escalate immediately** — this affects Doc 03 far more than Doc 06. |
| Beginners don't understand the pipeline view (`S2`) | **The premise needs rework before any building.** The most valuable finding available — **and `S2` is held, so it will not arrive.** |

---

## 9. After Phase 1

Phase 2 designs **v0.1 only**, plus the shared contract definitions (Doc 06 §8) and the module
boundaries later modules attach to. It does **not** design ten modules' internals — that is speculative
architecture against unvalidated requirements (`R12`), and at this point it would also be `R25`.

**Added under owner decision `Q-10`:** Phase 2 must honour the **studio architecture constraint** — the
first studio is **not** built as a generic screen with swappable content (Doc 15 §1.1, §4). That
constraint is recorded now because it is cheap now and expensive once components and content depend on
the wrong shape.

`[CONSTRAINT]` **Phase 2 is not authorised** — owner decision `Q-9`. Authorising research is not
authorising building, and this document's existence is not a licence to begin the next one.

---

## Annexe A · Execution results, 2026-12-04

`[ADDED AFTER APPROVAL]` **Nothing above this line was changed.** The plan's hypotheses, methods,
timeboxes, falsification conditions, dependencies and readiness classes are exactly as `Q-8` approved
them, so the plan can still be read beside its results. This annexe records **what happened when the
plan was executed**, and nothing more.

Full records: `../phase1/`. Register: `../phase1/00-research-execution-register.md`.

### A.1 Per spike

| Spike | Status | Hypothesis verdict | The finding that mattered most | Record |
|---|---|---|---|---|
| **`S1`** engine + lazy load | **COMPLETE** | **SUPPORTED** | No engine meets both plan detail and payload. PGlite **3.66 MB / 9.0 s cold boot / `EXPLAIN ANALYZE JSON` yes**; sql.js **0.30 MB / 86 ms / no**. Lazy loading holds first content flat at **0.2–0.6 s** across 22× bandwidth, but engine-ready reaches **330,793 ms on 3G** uncompressed. | `01` |
| **`S3`** parsers | **COMPLETE** | **FALSIFIED, favourably** | All three parsers cover the v0.1 grammar **19/19** — `Q-11` removed the grammar that would have forced the expensive parser. **`libpg-query` exposes no cursor position on errors**, inverting the quality ranking for a teaching product. | `02` |
| **`S4`** intermediate rows | **COMPLETE** | **SUPPORTED** | **12 of 15 queries fully reconcilable; 3 divergences, all at the pre-filter/pre-aggregation stage**, from filter and aggregate pushdown. The refusal rule shows 22 of 25 stages and refuses 3. The **22,740-row fan-out the curriculum exists to teach was never computed by the engine** — and is obtainable honestly by a separate execution, confirming `Q-2`. | `03` |
| **`S5` core** authoring | **PARTIAL** | **UNTESTED** | Format built, two units authored, content CI **13/13** — after it caught **a real educational defect**: unit 12's exercise was unsatisfiable because no department was empty. **The cost measurement is BLOCKED**; 66 seconds of machine authoring is not an `R6` input. | `04` |
| **`S6`** editor | **PARTIAL** | **FALSIFIED in part** | CodeMirror **0.121 MB** brotli vs Monaco **0.894 MB** (7.4×). **Monaco traps plain Tab** for 13 presses; CodeMirror's trail is clean. **CodeMirror's schema completion works out of the box** and offered `departments` first — so the claimed Monaco advantage does not exist. No screen reader, no mobile. | `05` |
| **`S7`** persistence | **PARTIAL** | **SUPPORTED, worse on one point** | **`navigator.storage.persist()` denied silently, no prompt.** IndexedDB **and OPFS** both destroyed by `clear-site-data`. **Every loss mode reached is detectable on next load.** `estimate()` reported **0.15 MB after 60 MB written**. Quota exhaustion **not reached**; Safari/iOS **not tested**. | `06` |
| **`S8`** stack | **BLOCKED** | n/a | **No decision made.** All spike inputs are in place; the remaining input is the owner's weighting of the engine trade and their own stack familiarity. The §5.1 enforceability criterion is scored, and its TypeScript row **became measured** via `S13`. | `07` |
| **`S13`** provenance | **COMPLETE** | **FALSIFIED, favourably** | **All four ADR-0004 violation classes catch at build time**, proven with `@ts-expect-error` so a violation could not pass by being fake. **Two unenumerated classes found:** an `as`-cast (lint-catchable) and **`mintReal()` called on modelled data — undetectable by any tool.** | `08` |
| **`S16`** dependencies | **COMPLETE** | **SUPPORTED** | Bar committed and timestamped **15:00:53Z, before any scoring**. 4 PASS, 1 CONDITIONAL, **1 FAIL — `pgsql-ast-parser`, the parser `S3` recommended**: bus factor 1, 100% concentration, **2 commits in 12 months**. The bar's own fatal rule was found to be defective for thin bindings over large upstreams, and that is recorded rather than corrected after the fact. | `09` |
| **`S17`** reproducibility | **COMPLETE** | **SUPPORTED, both clauses** | **11 queries, zero divergence across PostgreSQL 18.6 → 19.0** with `jit` flipping on→off by itself. Then a **forced probe** (`enable_hashjoin=off`) produced **byte-identical rows with `Hash Join` → `Merge Join` and two new `Sort` nodes** — and the envelope flagged the cause. **The detector is proven, not assumed.** | `10` |
| **`S18`** conformance stub | **COMPLETE** | **SUPPORTED** | 18/18 green — and the vacuity analysis shows the non-SQL engine **exercised only 6 of 9 checks**. The three vacuous passes include **C6, the honesty reconciliation**, because a stack machine has no cardinality to reconcile. **18/18 is not a green light for ADR-0005.** | `11` |

### A.2 What §8.1's trigger table actually produced

Doc 14 §8.1 pre-committed what each possible finding would mean. Four of its rows fired:

| §8.1 row | Fired? | Consequence, as pre-committed |
|---|---|---|
| *No engine meets payload **and** `EXPLAIN` needs* | **YES** | *"Lower the curriculum ceiling with SQLite, or reconsider hosting and accept the cost."* → **the owner's trade**, decision sheet item 1. `Q-11` did make the lower ceiling easier to meet, exactly as the row anticipated. |
| *Lazy loading doesn't work* | **Partly** | It works for the reading path and not the engine path. `AC-Q-C14-2` **is** satisfiable as written; **`AC-Q-C14-3` is untested**, and it was **raised, not weakened**. |
| *Silent data loss is unpreventable* | **YES** | *"`AC-Q-G4`'s disclosure becomes the primary mitigation, which raises the urgency of owner choice 1.3."* → **exactly what happened.** Decision sheet item 9. |
| *Dependency fails the health bar* | **YES** | *"Keep the fallback genuinely viable; isolate behind the Doc 06 contract; disclose the risk."* → new risk **`R26`**, with the interface as its real mitigation. |
| *Decomposition can't be made honest* | **No** | `S4` went the other way. **Stop-rule trigger 1 did not fire.** |
| *Provenance not mechanically enforceable* | **No** | The reverse. §5.1's reversal rule **was not triggered** — and it also was never properly tested, since no stack was chosen. |
| *Replay fails for rows* | **No** | Rows replayed identically everywhere. No escalation needed. |
| *Per-unit cost far exceeds estimate* | **Untested** | **The measurement does not exist.** `Q-11`'s lever is not spent a second time. |
| *A stub surfaces unanticipated contract defects* | **Partly** | It surfaced a **gap in the testing**, not a defect in the contracts: C6 passed vacuously. `OD-04` remains the owner's, unreopened. |
| *Beginners don't understand the pipeline view* | **Not run** | `S2` is held. **The most valuable finding available did not arrive**, as this row predicted. |

### A.3 Deviations from the plan as approved

| # | Deviation | Why | Cost to clear |
|---|---|---|---|
| 1 | **`S13` ran outside the `S8`-chosen stack** | `S8` is blocked on owner input. Running `S13` in plain TypeScript keeps its findings portable and **implies no stack choice**. | ~2 h, shared with #2 |
| 2 | **`S18` ran outside the `S8`-chosen stack** | Same cause. | ~2 h, shared with #1 |
| 3 | **`S17` gained a third run** not in the approved method | The approved method would have ended on a favourable null result (no divergence). A forced-divergence probe was added to test the *detector* rather than rest on the null. **This adds evidence; it removes nothing.** | — |

`[CONSTRAINT]` **No unauthorised spike was executed, and no held or deferred spike was reinterpreted
as authorised.** `S2`, `S5`'s reader trial, `S11`, `S9`, `S10`, `S14`, `S12` and `S15` were not
touched. The sequencing rule for `S13` and `S18` was honoured **in substance** — the dependency was
satisfied by `S8`'s enforceability scoring, which Doc 14 §5.1 defines as available without `S13` —
and the shortfall is recorded above rather than absorbed.

### A.4 Gate status

**1 of 7 Phase 2 entry gates passes. 2 fail. 3 are partial or unverified. 1 is not yet sought.**
Full assessment: `../phase1/18-phase2-readiness.md`.
