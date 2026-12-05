# 09 — Product & Technical Risk Review

Phase 0.5 · Odyssey · 2026-12-03

Phase 0's thirteen risks re-scored, plus twelve new risks found in this review. Every risk has
an owner. **No risk is marked mitigated without evidence** — and with one maintainer, "owner" is
almost always the maintainer, which is itself `R10`.

---

## 1. Phase 0 risks, re-scored

| ID | Risk | Phase 0 | Now | Change |
|---|---|---|---|---|
| `R1` | System B is research-grade | 🔴 Critical | 🔴 **Critical** | Unchanged. Deferral reaffirmed; spike narrowed to one language. |
| `R2` | Scope collapse | 🔴 Critical | 🔴 **Critical ↑** | **Worsened by Phase 0.5 itself** — the vision grew substantially (at least an order of magnitude larger than the MVP (the multiple is not estimable with the data available — correction G-3)). See `R25`. |
| `R6` | Content volume dwarfs engineering | 🔴 Critical | 🔴 **Critical** | Unchanged in severity; mitigation materially strengthened (templates, measured cost — Doc 07). **`[OWNER-APPROVED Q-11]` v0.1's exposure is reduced** — ~12 units (~24–48 h) in place of ~30 (60–120 h) — **but the severity is not.** The deferred content still has to be written for v0.15, the per-unit estimate is still unmeasured (`S5`), and the ratio that makes `R6` critical is a property of the full vision, not of v0.1. |
| `R3` | SQL intermediate-rows honesty | 🟠 High | 🟠 High | Unchanged. Now enforced structurally by the provenance contract (Doc 06 §4) rather than by prose. |
| `R10` | Bus factor 1, motivation decay | 🟠 High | 🟠 High | Unchanged. Mitigation now depends on `R25`. |
| `R4` | M02 licensing + cost + security together | 🟠 High | 🟠 High | Unchanged. Now also gates M09 and M10 (`RQ-14`). |
| `R5` | WASM payload vs the beginner's laptop | 🟡 Medium | 🟠 **High ↑** | **Raised.** Phase 0 treated it as engineering; it is also the UX problem that decides whether P1 is reachable at all. Low-bandwidth mode is now a v0.1 requirement (Doc 08 §7). **`[OWNER-APPROVED Q-3]` Its floor is now five defined items (Doc 08 §7.1), so the mitigation is checkable rather than asserted — but the floor only guarantees the reading path and a stated failure, not that the product is usable on a weak connection. Residual stays High pending `S1`.** |
| `R7` | "Free" claim degrades at M02 | 🟡 Medium | 🟡 Medium | Unchanged. |
| `R8` | Accessibility asserted, not achieved | 🟡 Medium | 🟡 Medium | Unchanged; specificity added (Doc 08 §6). |
| `R9` | Execution abuse | 🟡 Medium (deferred) | 🟡 Medium (deferred) | Unchanged. Still inapplicable to the MVP. |
| `R11` | Unvalidated personas and metrics | 🟡 Medium | 🟡 Medium | Unchanged. Still `[OPEN]`. One persona added (P7). |
| `R12` | Premature shared abstraction | 🟡 Medium | 🟢 **Low ↓** | **Reduced.** Doc 06 separates cheap *definition* from expensive *implementation*, which removes most of the pressure that created this risk. |
| `R13` | Privacy vs measurement | 🟢 Low | 🟢 Low | Unchanged. |

---

## 2. New risks

### `R14` — Incorrect educational explanations 🔴 **Critical**

| | |
|---|---|
| **Likelihood** | High · **Impact** High · **Owner** Maintainer |
| **Risk** | A unit passes every automated check and teaches something false — that `DISTINCT` fixes a fan-out join, that an index always helps, that `LEFT JOIN` cannot duplicate rows. |
| **Why Phase 0 missed it** | NFR-207 proves a visualisation matches the engine. **It proves nothing about whether the prose is correct.** Phase 0 had no educational correctness mechanism at all. |
| **Why it is critical** | A learner misled by an honest visualisation is **worse off than one shown a labelled cartoon**: they cannot detect the error, and the product's visible rigour makes them trust it more. It defeats the product's purpose more completely than a faked animation. |
| **Mitigation** | Principle 11; `educationally-reviewed` gate required to publish; the 9-point checklist, especially *"could a learner draw a reasonable-but-wrong conclusion?"*; repeated learner failure on one item treated as evidence about the **item** (Doc 07 §5, §7). |
| **Residual** | **Medium-high.** With one maintainer this is self-review, which is weak. First responsibility to delegate to any domain-expert contributor. |

### `R15` — Silent total data loss 🟠 **High**

| | |
|---|---|
| **Likelihood** | High · **Impact** High · **Owner** Maintainer · **Gate** `RQ-20` *(corrected G-9; `RQ-20` is the question that extends Phase 0's `RQ-05` from capacity to durability, and it is the one that gates this risk)* |
| **Risk** | Local-first storage + no account + browser eviction policies = a learner's entire database, progress and competency record deleted **with no warning, no backup and no recovery.** Safari's storage eviction is the specific hazard; clearing site data or using private browsing is the mundane one. |
| **Why Phase 0 missed it** | Phase 0 treated storage as a capacity question (`RQ-05`, quotas) and never as a *data-loss* question. Yet it simultaneously chose local-first + account-optional, which creates exactly this exposure. |
| **Why it is severe** | It destroys the thing the competency model exists to build. A learner who loses 40 hours of evidence does not return. It also directly violates new principle 12 ("the learner keeps what they produce"). |
| **Mitigation** | `[RECOMMENDED]` (a) measure real eviction behaviour per browser in `RQ-05`; (b) proactive export prompts once meaningful progress exists; (c) honest first-run disclosure that progress is local; (d) request persistent storage where the browser offers it; (e) **reconsider optional accounts earlier than v1.0** purely as a backup target — not as a gate on any feature. |
| **Residual** | Medium. Cannot be eliminated client-side; can be made non-silent. **Making it non-silent is the actual requirement.** |

### `R16` — Modelled content mistaken for real 🟠 **High**

| | |
|---|---|
| **Likelihood** | Medium · **Impact** High · **Owner** Maintainer |
| **Risk** | M08 (CPU, scheduler, networking) and M07 (simulation) are **necessarily modelled** — the real thing is unobservable in a browser. Phase 0.5's expansion raises the proportion of modelled content substantially. A learner who believes a model is a measurement has been deceived, even unintentionally. |
| **Mitigation** | Provenance contract made mandatory and non-defaulting (Doc 06 §4); provenance is not downgradable at render time; test-asserted per module; **mislabelling is a release blocker**; assumptions always one action away; provenance exposed to assistive technology too (Doc 08 §6). |
| **Residual** | Low-medium — and only because the mitigation is structural rather than editorial. |

### `R17` — Dependency abandonment 🟠 **High**

| | |
|---|---|
| **Likelihood** | Medium · **Impact** High · **Owner** Phase 1 (`RQ-01`, dependency register) |
| **Risk** | The MVP rests on a WASM database engine. The leading Postgres-in-WASM option is comparatively young and effectively single-vendor. Abandonment, a licence change, or a stalled release cadence would strand the MVP's core. |
| **Mitigation** | Dependency register records maintenance status, release cadence, contributor breadth and bus factor — **not just the licence**; keep the SQLite fallback genuinely viable rather than nominal; isolate the engine behind the Doc 06 contract so substitution is bounded; prefer engines with an upstream project much larger than the wrapper. |
| **Residual** | Medium. Unavoidable when depending on young infrastructure; bounded by the contract boundary. |

### `R18` — Contributor onboarding never happens 🟠 **High**

| | |
|---|---|
| **Likelihood** | High · **Impact** Medium-High · **Owner** Maintainer |
| **Risk** | `R10`'s mitigation **is** contribution. If nobody ever contributes, `R10` has no mitigation and the project is one person's availability. Open-source projects attract contributors rarely and only when contributing is genuinely easy. |
| **Mitigation** | 15-minute self-host (NFR-705); content as data with no code change required (Doc 07 §8); local validation identical to CI; templates; scoped issues; honest docs. **Measure it: have an actual stranger attempt a content contribution.** |
| **Residual** | **High.** Largely outside engineering control. The honest planning assumption is a solo project that is *ready* for contributors, not one that has them. |

### `R19` — Content obsolescence 🟠 **High**

| | |
|---|---|
| **Likelihood** | High (certain, over time) · **Impact** Medium · **Owner** Maintainer |
| **Risk** | M09 ages fastest — CI syntax, container practice and tooling churn constantly. Stale content in a practice module teaches outdated habits. M02 ages with language versions; M04 with engine versions. |
| **Mitigation** | Per-module review cadence (Doc 07 §7); version-pin every example and state the version; teach concepts tool-agnostically and name the tool as *an instance*; content CI catches behavioural drift automatically; `needs-review` status. |
| **Residual** | **Medium, permanent.** This is an ongoing operating cost, not a problem solved once. It is a real argument for keeping M09's tranche 3 small. |

### `R20` — Simulated environments teach non-transferring habits 🟡 Medium

| | |
|---|---|
| **Likelihood** | Medium · **Impact** Medium · **Owner** Maintainer · **Gate** `RQ-14` |
| **Risk** | A learner who "used Git" or "built a container" in a simplified model, and then cannot operate the real tool, has been taught something false **about their own ability** — the most damaging kind of false lesson. |
| **Mitigation** | Prefer genuine execution wherever feasible (`RQ-14`); label models; **state explicitly where the model diverges from the real tool**; M09 tranche 1 deliberately chosen as the most genuinely-executable part. |
| **Residual** | Medium. |

### `R21` — Project Lab degenerates into tutorials 🟡 Medium

Likelihood Medium · Impact High · Owner Maintainer. The default outcome unless actively
prevented: scaffolding creeps until the learner transcribes rather than decides.
*Mitigation:* Doc 04 principle 1 enforced in the review checklist; no milestone ships whose
core logic is provided; the decision journal makes deciding structural; **validate with real
learners before authoring project 4.** *Residual:* Medium — a content-discipline risk, and
discipline erodes.

### `R22` — Evaluation misread as certification 🟢 Low

Likelihood Low-Medium · Impact Medium · Owner Maintainer. M10 evidence or a competency record
read as accreditation. *Mitigation:* report evidence, never a grade (Doc 04 §6); no "certified"
language anywhere; the record states what was demonstrated, at what level, on what evidence,
when. *Residual:* Low.

### `R23` — New-module effort 🟡 Medium

Likelihood High · Impact Medium · Owner Maintainer. M09 (~45 topics) and M10 (10 projects) are
`XL`/`XXL`. *Mitigation:* both deliberately tranched — M09 ships 3 tranches, M10 ships **2–3
projects, not 10**; both `[DEFERRED]`, neither in committed scope; shared structures amortise
authoring. *Residual:* Medium, and explicitly accepted as the price of completing the arc.

### `R24` — Performance regression over time 🟡 Medium

Likelihood Medium · Impact Medium · Owner Phase 4 (CI). Each module adds payload and rendering
cost; the MVP's `[UNVALIDATED]` budgets erode invisibly. *Mitigation:* make NFR-1xx budgets CI
assertions once measured in Phase 1, not documentation; measure on **real mid-range hardware**,
not a developer machine; treat a budget breach as a failing build. *Residual:* Low-medium once
automated.

### `R25` — Phase 0.5 inflates commitment, not just ambition 🔴 **Critical**

| | |
|---|---|
| **Likelihood** | High · **Impact** High · **Owner** Owner (not the maintainer) |
| **Risk** | **This document set is itself the hazard.** Phase 0.5 grew the vision — at least an order of magnitude larger than the MVP (the multiple is not estimable with the data available — correction G-3) — added two modules, one mode and one subsystem, and made all of it feel decided because it is now written down in detail. The failure is reading a `[RECOMMENDED]` module as a planned one and starting it. That is `R2` arriving through the front door, carrying documentation. |
| **Mitigation** | The `[DEFERRED]` tag exists solely for this; Document 10's roadmap is the **only** statement of committed scope; ~~v0.1 is byte-for-byte what Phase 0 specified~~ **(no longer true — see below)**; every new module names its gate; the owner-decision list (Doc 12) keeps M09/M10 explicitly un-adopted until accepted. |
| **Residual** | **High.** This is a discipline risk and the mitigation is a habit. Re-read with `R1`, `R2` and `R6` at the start of every version. |

**`[OWNER-APPROVED Q-10, Q-11]` Update, 2026-12-04 — one mitigation has been spent, and `R25` moved
in both directions.**

| Change | Effect on `R25` |
|---|---|
| **Q-10** adds ten quality criteria (`Q-G1`…`Q-G10`) to a version that had already gained three items | **Raises it.** This is an owner-originated expansion of v0.1, and `R25` is the owner-owned risk. `[UNVALIDATED]` +20–35% on v0.1's engineering half. |
| **Q-11** reduces the v0.1 curriculum from ~30 units to ~12 | **Lowers it.** The first *subtraction* from committed scope in the whole programme, and the clearest evidence so far that the owner will trade scope rather than accumulate it. |
| Both together | **Net: no change. Residual stays High.** |

**What was lost.** The mitigation *"v0.1 is byte-for-byte what Phase 0 specified"* no longer holds, and
it cannot be restored. v0.1 is now Phase 0's module at a narrower curriculum and a higher quality bar.
The replacement anchor is **Doc 10 §5 + §5.1 and Doc 15 together** — a definition held in two places,
which is structurally weaker than one immutable baseline. Every future version must re-read §5.1 to
know what "committed" means.

**What was gained.** Q-10 is scope expansion of a kind `R25` did not anticipate: it adds **no module,
unit, engine or feature**. Quality criteria cannot be mistaken for a planned module, so they do not
feed the specific failure mode `R25` describes — *reading a `[RECOMMENDED]` module as a planned one and
starting it*. Q-11 is an actual subtraction. The hazard `R25` names is unchanged in kind.

---

## 3. Risk summary

| Severity | Risks |
|---|---|
| 🔴 **Critical (5)** | `R1` System B research-grade · `R2` scope collapse · `R6` content volume · `R14` incorrect explanations · `R25` Phase 0.5 inflating commitment |
| 🟠 **High (9)** | `R3` SQL honesty · `R4` M02 convergence · `R5` WASM payload · `R10` bus factor · `R15` data loss · `R16` modelled-as-real · `R17` dependency abandonment · `R18` contributor onboarding · `R19` obsolescence |
| 🟡 **Medium (8)** | `R7` `R8` `R9` `R11` `R20` `R21` `R23` `R24` |
| 🟢 **Low (3)** | `R12` `R13` `R22` |

### The five that actually decide the outcome

1. **`R6` content volume** — still the most likely cause of failure. The strongest new mitigation is the template library (`RQ-19`).
2. **`R14` incorrect explanations** — the most serious *newly found* risk, because the product's credibility depends on it and nothing was watching.
3. **`R25` commitment inflation** — the newest and most immediate, created by this very review.
4. **`R2` scope collapse** — worsened, not improved, by Phase 0.5.
5. **`R1` System B** — contained by deferral, and only while the deferral holds.

### Review discipline `[CONFIRMED]`

Re-scored at the end of every phase and version. New risks added on discovery, not at review
time. A mitigation claimed as done requires evidence. `R1`, `R2`, `R6`, `R14` and `R25` are
re-read at the start of every version.
