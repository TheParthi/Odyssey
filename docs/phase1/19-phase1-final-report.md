# Odyssey — Phase 1 final research report

| | |
|---|---|
| **Date** | 2026-12-04 |
| **Authority** | Owner decision `Q-8` — eleven authorised spikes |
| **Scope executed** | `S1`, `S3`, `S4`, `S5` core, `S6`, `S7`, `S8`, `S13`, `S16`, `S17`, `S18` |
| **Scope not touched** | `S2`, `S5` reader trial, `S11` (held) · `S9`, `S10`, `S14` (deferred) · `S12`, `S15` (not authorised) |
| **Headline** | **Technically feasible. Premise unvalidated. Phase 2 not ready — 2 of 7 gates pass.** |
| **Passes** | A first pass executed the eleven authorised spikes; **a second pass executed seven follow-on runs** that closed gate 3, assessed gate 2, and replaced the one derived figure with a measurement |
| **Phase 2** | **Not authorised, and not recommended yet.** |

---

## A · Executive summary

**Eleven of eleven authorised spikes were executed** — seven complete, three partial, one blocked on
owner input. Every finding below rests on a measurement that was actually taken, and the places where
a measurement could not be taken are named as such rather than filled in.

**The three things Phase 1 established.**

1. **The product's differentiator is real and buildable.** `S4` put the teaching model against a real
   PostgreSQL engine on fifteen queries. Twelve reconciled completely. **Three diverged — and all
   three diverged at the same place**, the pre-filter/pre-aggregation stage, from filter pushdown and
   aggregate pushdown. The divergences are systematic, not random, and **mechanically detectable** from
   the plan the engine already hands over. A refusal rule showing 22 of 25 stages and refusing 3 was
   written and measured. The product can say *"see what the engine really did"* and mean it.

2. **Honesty can be a build-time property, with two named holes.** `S13` found **all four** ADR-0004
   violation classes caught by the type system — proven with a device that makes cheating impossible,
   since `tsc` errors on an *unused* `@ts-expect-error`. It also found two classes nobody had
   enumerated: an `as`-cast (catchable by lint) and **`mintReal()` called on simulated data, which no
   tool can catch.**

3. **Content correctness can be machine-checked, and the check earns its keep immediately.** `S5`'s
   content CI caught **a real educational defect in the second unit ever authored** — an exercise the
   learner could not possibly satisfy, with prose that read perfectly. The fix then exposed **two
   stale hard-coded numbers in two different files**, one in prose no exercise validator would touch.

**The three things Phase 1 could not establish.**

1. **Which engine.** No engine meets both the plan-detail requirement and a defensible payload budget.
   **PGlite: 3.66 MB brotli, 9.0 s cold boot, `EXPLAIN (ANALYZE, FORMAT JSON)` yes. sql.js: 0.30 MB,
   86 ms, no.** `S1`'s falsification condition — *false if any engine meets both* — **was not met.**
   This is a product-identity decision, which is why `S8` is **blocked rather than answered**.

2. **What content costs.** The only author available was this model, which authored two units in **66
   seconds**. `R6` exists because *human* estimates are optimistic, so that figure measures nothing
   about it and **is refused as evidence**. The hypothesis *"real cost exceeds 4–8 h"* is **untested**.

3. **Whether anyone wants it.** `S2`, `S5`'s reader trial and `S11` are **held on participants, and
   none was started.** **No learner has used anything built in Phase 1.**

**What the second pass added.** Seven further runs, all inside the authorised spikes' own research
questions, none needing new authority:

- **`S1`'s one derived figure is now measured — and it was optimistic.** 3G with brotli measures
  **95,929 ms**, not the predicted ≈80 s, at 3.45× rather than 4×.
- **The repeat visit was measured for the first time.** With every byte cached, PGlite still needs
  **~2.3 s** to boot. **`NFR-102` (≤1.5 s) and `NFR-103` (≤3 s) cannot be met with PGlite at any
  network speed** — the binding constraint is boot time, not payload, and unlike payload it cannot be
  engineered around. **This raised the price of the engine decision after that decision was written
  up.**
- **Gate 2 moved from unverified to assessed, and it fails.** All six `[UNVALIDATED]` NFR targets now
  have verdicts: 2 confirmed, 2 failing, 1 ambiguous, 1 not measurable.
- **Gate 3 now passes.** A dependency register exists; the two unscored editors are scored.
- **The conformance suite is proven to fail when it should** — 4 of 4 violation classes caught,
  including a 22,740-row claim no plan node supports, which is `S4`'s refusal rule enforced.
- **The `mintReal` import restriction `S13` said was required now exists** — 3 of 3 illegal importers
  caught, including aliased and `require()` forms.
- **The editor works at 375 px** — no overflow, tap-to-type works.

**The two findings that were not expected.**

- **`S17` run 3**: a single setting change produced **byte-identical rows with a structurally
  different plan** — `Hash Join` became `Merge Join` with two new `Sort` nodes. A lesson naming an
  operator becomes false with no authoring error at all. **New risk `R27`.**
- **`S16`**: the parser `S3` recommended **fails the health bar** — one maintainer, **2 commits in
  twelve months**, 1 of 13 issues answered. **And the second pass found the same shape in the editor
  layer**: every CodeMirror repository is archived on GitHub (the project **migrated** to
  `code.haverbeke.berlin` and is actively published), bus factor 1, and **`@codemirror/lang-sql` —
  the package supplying the feature that won `S6` its recommendation — has not been published since
  2026-04-13.** The pattern is not coincidence: **the packages best for a teaching product are
  single-author, and the well-staffed alternatives carry the wrong defaults.** **New risk `R26`,
  widened.**

**Risk movements: zero downgrades. One evidence-based upgrade. Two new risks.**

**Phase 2 entry: 2 of 7 gates pass, 3 fail, 1 partial.** Both research-closable gates were worked;
**assessing gate 2 made the position worse and more honest at once** — an unverified gate is a gap in
the assessment, a failing gate is a finding. **Six of the nine remaining actions are the owner's, and
the two that were research's are done.** The cheapest remaining evidence in the entire programme is
still **one hour of a person authoring a unit with a timer.**

---

## B · Spike-by-spike results

| Spike | Status | Hypothesis | Headline |
|---|---|---|---|
| **`S1`** engine + lazy load | **COMPLETE** | **SUPPORTED** | PGlite **3.66 MB / 9,019 ms / `EXPLAIN ANALYZE JSON` yes** · sql.js **0.30 MB / 86 ms / no**. Lazy loading holds first content at **0.2–0.6 s across 22× bandwidth**; engine-ready hits **330,793 ms on 3G** uncompressed and **95,929 ms measured with brotli** — the
`[DERIVED]` ≈80 s estimate was optimistic by 16 s and is superseded. |
| **`S3`** parsers | **COMPLETE** | **FALSIFIED, favourably** | All three cover v0.1 **19/19** — `Q-11` removed the grammar that would have forced the WASM parser. **`libpg-query` gives no cursor position**, so the most faithful parser has the worst learner errors. |
| **`S4`** intermediate rows | **COMPLETE** | **SUPPORTED** | 12/15 reconcilable · 3 divergences, **all pre-filter/pre-aggregation** · refusal rule shows 22/25, refuses 3 · **the 22,740-row fan-out the curriculum teaches was never computed by the engine**, and is obtainable honestly by a separate execution — `Q-2` confirmed empirically. |
| **`S5` core`** authoring | **PARTIAL** | **UNTESTED** | Format + 2 units + CI **13/13**, after catching a real `R14`-class defect. **Cost BLOCKED.** Authoring looks like a **two-role job**, which is new. |
| **`S6`** editor | **PARTIAL** | **FALSIFIED in part** | CodeMirror **0.121 MB** vs Monaco **0.894 MB** · **Monaco traps plain Tab for 13 presses** · CodeMirror's **schema completion works out of the box**, offering `departments` first. No screen reader, no mobile. |
| **`S7`** persistence | **PARTIAL** | **SUPPORTED, worse on one point** | **`persist()` denied silently** · IndexedDB **and OPFS** die together · **every reached loss mode is detectable on next load** · `estimate()` reported **0.15 MB after 60 MB written**. Quota and Safari **untested**. |
| **`S8`** stack | **BLOCKED** | n/a | **No decision made.** All research inputs in place; the remaining input is the owner's. |
| **`S13`** provenance | **COMPLETE** | **FALSIFIED, favourably** | **4 of 4 classes caught at build time** · V5 lint-only · **V6 undetectable by anything.** |
| **`S16`** dependencies | **COMPLETE** | **SUPPORTED** | Bar timestamped **before** scoring · 4 PASS, 1 CONDITIONAL, **1 FAIL** · the FAIL is `S3`'s recommendation · the bar's own fatal rule found defective and recorded, not retro-fixed. |
| **`S17`** reproducibility | **COMPLETE** | **SUPPORTED, both clauses** | **11 queries, zero divergence across PostgreSQL 18.6 → 19.0** · **forced probe diverged the plan with identical rows**, and the envelope flagged the cause. |
| **`S18`** conformance | **COMPLETE** | **SUPPORTED** | 18/18 green · **non-SQL engine exercised only 6 of 9 checks** · the three vacuous passes include **C6, the honesty reconciliation.** |

### Follow-on runs — second pass

| Run | Spike | Result |
|---|---|---|
| `s1c-warmcache-real.mjs` | `S1` | **Warm cache: 29 ms read, 2,325 ms execute.** 1.57× faster than cold; **the residual is boot, not transfer** |
| `s1d-brotli3g.mjs` | `S1` | **3G brotli: 95,929 ms** (3.45×) · Slow 4G: 26,503 ms (3.15×). **The ≈80 s derivation was optimistic by 16 s** |
| `nfr-validate.mjs` | gate 2 | **2 confirmed · 2 FAIL · 1 ambiguous · 1 not measurable** → `20-nfr-validation.md` |
| `s16b-editors.sh` | `S16` | Monaco **CONDITIONAL** · CodeMirror **FAIL on the rule, disputed** — migrated off GitHub → `21-dependency-register.md` |
| `s6d-mobile-meta.mjs` | `S6` | **375 / 360 / 768 px: no overflow, tap-to-type works.** A missing `<meta viewport>` silently defeated the first attempt |
| `s18/negative.mjs` | `S18` | **4 of 4 violation classes caught**, control passes 9/9; **C3 and C6 no longer vacuous** |
| `s13/import-rule.mjs` | `S13` | **3 of 3 illegal importers caught**, 0 false positives; **V6 narrowed to one file, not closed** |
| `s17c-detector.mjs` | `S17` | Forced divergence: identical rows, `Hash Join` → `Merge Join`; **envelope flagged the cause** |

`[CONSTRAINT]` **No new authority was used.** Each run answers a question already inside an authorised
spike's scope (`RQ-01`, `RQ-03`, `RQ-05`, `RQ-21`, `RQ-23`, `OD-04`) or a Doc 14 §8 gate requirement.
**`serve.mjs` was left byte-identical**, so every first-pass measurement still reproduces.

Individual records: `01`–`11`. Register: `00`. Gate documents: `20`, `21`.

---

## C · Technical feasibility

**Verdict: the product is technically feasible. Its differentiator is technically feasible. Neither is
free, and the price is paid by the weakest-connected learner.**

**Twelve capabilities proven by measurement:** a real SQL engine in-browser with per-node actual rows ·
honest decomposition with a measured refusal rule · build-time provenance enforcement for all four
enumerated classes · replay across a PostgreSQL major version · **divergence detection, proven by
forcing one** · v0.1 grammar coverage without a WASM parser · a **0.121 MB** keyboard-accessible editor
with working schema completion · machine-checkable content correctness with a real catch · contracts
that admit a non-SQL engine unchanged — plus, from the second pass: **the conformance suite proven to
fail when it should** (4 of 4 violation classes caught, including an unreconciled 22,740-row claim),
**`mintReal` misuse confined to one reviewed file** (3 of 3 illegal importers caught), and **the editor
laying out correctly at 375 px** with working tap-to-type.

**One capability failed outright: durability.** `persist()` denied, both local stores destroyed
together, usage misreported by ~400×. **Export is not optional in v0.1** — a measured conclusion, not
a cautious one.

`[CONSTRAINT]` **Units: every "MB" in this report is a binary megabyte (MiB, 1,048,576 bytes)**, the
convention of the measurement scripts; the byte counts in `evidence/*.json` are authoritative.

**One capability newly measured as failing: Phase 0's performance targets.** With **every byte
cached**, PGlite needs **~2.3 s** before a query runs. **`NFR-102` (≤1.5 s) and `NFR-103` (≤3 s) are
unachievable with PGlite at any network speed**, because the constraint is engine instantiation rather
than delivery. `NFR-104` (≤8 MB) and `NFR-105` (≤200 ms) are **confirmed** — payload was never the
binding constraint.

**The payload floor**, assembled from measured parts: PGlite 3.66 MB + CodeMirror 0.121 MB + a
JavaScript parser ~0 MB = **≈3.8 MB brotli `[DERIVED]`**, before any framework or application code —
and **4.47 MiB actually transferred** at a realistic brotli quality, which is the number that matters.

**Unknown and costed:** Safari/iOS eviction (needs a device) · quota exhaustion (~1 h) ·
screen-reader behaviour (~2 h) · **the mobile soft keyboard** (needs a device — layout is now
measured, the keyboard cannot be emulated) · a mid-range machine, which `NFR-101` names and nothing
used · framework cost (blocked on `S8`) · whether the honesty contract works in a second domain
(~half a day) · C5 refusals, still unexercised in both directions (~20 min).

Detail: `13-technical-feasibility.md`.

---

## D · Product feasibility

**Verdict: Phase 1 establishes that the product can be built honestly. It establishes nothing about
whether anyone wants it.**

| Claim | Status |
|---|---|
| Premise validated | **NO — `S2` held.** Explicitly so. |
| Any evidence *against* the premise | **None found.** Equally, none for it. |
| Doc 15's quality standard demonstrable | **No — 4 of 10 criteria have evidence** (`Q-G2`, `Q-G6`, `Q-G9`, and `Q-G5` **partially**: 375 / 360 / 768 px layout measured, soft keyboard and real devices not). `Q-G8` not started. |
| Curriculum boundary | **`Q-11` held.** ~12 units, deferred content preserved. It paid off **twice technically**. |
| Studio architecture constraint | **Preserved.** `S18` tested a contract, which Doc 15 permits as shared platform. **Nothing proposes a generic studio.** |

**Six places research contradicts the vision, reported rather than smoothed:** the weak-connection
promise (contradicted for executing) · principle 12, *the learner keeps what they produce*
(contradicted by the browser) · *Monaco wins on completion* (falsified) · *content as data means a
non-programmer can contribute* (weakened) · *honesty becomes a build-time property* (upheld with a
hole) · *plan shapes do not replay* (upheld — but by a settings change, not the version change).

**The single highest-stakes unvalidated assumption:** whether a learner reads *"we cannot show you
this step, because the engine did not take it"* as rigour or as a bug. `S4` has made it testable with
a working prototype. It costs one `S2` session to begin answering.

Detail: `14-product-feasibility.md`.

---

## E · Risk assessment

| Direction | Count | Which |
|---|---|---|
| **Downgraded** | **0** | — |
| **Raised** | **1** | `R16` residual Low-medium → **Medium** — `S13`'s V6 is undetectable, so the mitigation is only partly structural |
| **Worsened in substance, same level** | **1** | `R5` — the brotli figure measured **16 s worse** than derived, **plus a boot-time dimension no delivery change can mitigate** |
| **Scope widened** | **1** | `R26` — now covers the editor layer as well as the parser |
| Severity held, mitigation strengthened | 3 | `R3` (mechanical now), `R14` (CI catch), `R15` (loss is detectable) |
| Severity held, mitigation **weakened** | 2 | `R15` — *"request persistent storage"* **struck as ineffective** · `R18` — the non-programmer authoring claim |
| Held, no valid new evidence | 2 | `R6`, `R25` |
| **New** | **2** | **`R26`** no parser is healthy + faithful + good at errors · **`R27`** environment-induced false teaching claims |

`[CONSTRAINT]` **Not one risk was lowered.** Phase 1 produced a great deal of favourable evidence and
**none of it reduced a risk level** — every favourable finding strengthened a *mitigation*, while the
severities rest on exposures Phase 1 did not remove. That is the correct outcome.

**Register after Phase 1: 5 Critical, 11 High.**

**Top three by urgency:** `R6` content volume (**unchanged, and the only one closable by a single
hour of a person's time**) · `R5`/`S8`'s engine trade (**blocks the most downstream work, and is the
owner's**) · `R14` + `R27` together (one proven machine control, one unexamined human control, one new
environmental failure mode with **no** control).

Detail: `12-risk-register-update.md`.

---

## F · Owner decisions required

**Twelve open. Zero resolved. Zero assumed.** Options, consequences and a recommendation for each are
in `17-owner-decision-sheet.md`. **Nothing here has been chosen or implemented.**

| # | Item | Urgency | Recommendation (**the owner's to accept or reject**) |
|---|---|---|---|
| **1** | **The engine trade** — PGlite or SQLite | 🔴 | **PGlite.** Option B does not build a smaller version of this product; it builds a different one. Treat `R5` as a delivery problem: brotli at the edge, streamed progress, honest copy. |
| **2** | Parser position | 🟠 | **Interface first, then `pgsql-ast-parser`.** The interface *is* `R26`'s mitigation and `S3` measured substitution at ~a day. A product that cannot show a learner where their error is has a worse daily defect than a slow issue tracker. |
| **3** | The `S15` / `Q-5` / `Q-8` conflict | 🟠 | **Drop `Q-5` condition 5 explicitly now; run a non-author reviewer later.** Leaving it open is the only option with no argument for it. |
| **4** | `S12` / `RQ-09` measurement vs privacy | 🟠 | **Local-only, learner-visible metrics**, and write the unmeasurable aggregate criteria into Phase 0 as a stated limitation rather than a silent gap. |
| **5** | `S2` participant research | 🔴 | **Start recruiting now**, and make the refusal question `S2`'s first task. No further machine research substitutes. |
| **6** | `AC-MVP-13` vs `Q-11` | 🟡 | **Amend `AC-MVP-13`.** `Q-11` was deliberate and Phase 1 found it paying off technically. |
| **7** | Content licence | 🟡 | Decide before the first unit is published. No dependency constrains it — all MIT/Apache-2.0. |
| **8** | Contributor position / CLA | 🟡 | Settle with item 7, and write it for **two author roles**, per `S5` §5. |
| **9** | Data-retention statement | 🟡 | Say the work lives in this browser, that clearing data loses it, and that export exists. **`S7` makes this concrete.** |
| **10** | Internationalisation | 🟢 | State English-only for v0.1 **as a decision**, not an omission. |
| **11** | **Git backup** | 🔴 | **Commit first, then a private remote *and* a local mirror.** ~10 minutes. **I cannot run this** — §12 forbids it and Git state is the owner's. |
| **12** | **NFR revisions forced by measurement** *(new)* | 🟠 | **Treat `NFR-102`/`NFR-103` as engine-selection criteria, not performance targets** — they are PGlite's boot time and cannot be optimised; **split `NFR-101`**; **defer `NFR-106`** explicitly. Recording them as performance work would send a future maintainer to optimise something unoptimisable. |

`[CONSTRAINT]` Items **1, 5 and 11** are where delay compounds: item 1 blocks work, item 5 blocks the
only evidence that matters, item 11 risks everything already produced.

---

## G · Phase 1 completion assessment

**Phase 1's own completion conditions are met.** All eleven authorised spikes executed; no
unauthorised spike touched; every spike has a consistent evidence record; falsification conditions
tested where testable and recorded as untested where not; limitations and reproduction instructions
recorded; Doc 14 updated with an **annexe** rather than a replacement; risk register re-scored on
evidence; repository integrity preserved; owner decisions prepared and none taken.

**One condition is qualified:** the stop rule's four evaluable triggers were assessed and **none
fired**; **trigger 5 has no valid input**, because its timeboxes are human-day estimates and this
programme's elapsed time was minutes of compute. **Recorded as *not assessable*, not as *passed*** —
and it is the only trigger that watches cost, so it should be rewritten before any future phase mixes
human and machine execution.

`[CONSTRAINT]` **Phase 1 being complete and Phase 2 being ready are different questions.** This report
keeps them apart deliberately, because conflating them is how a gate gets passed without evidence.

**A second pass was then run** on the items that were closable by research rather than by owner input:
seven runs, closing gate 3, assessing gate 2, and converting `S1`'s last derived figure into a
measurement. **Four named sub-objectives moved from open to closed**; the rest remain open with
reproducible procedures, because each needs a person or a device.

Detail: `18-phase2-readiness.md` §3, `00-research-execution-register.md` §5.1.

---

## H · Phase 2 readiness

> **PHASE 2 IS NOT READY. 1 of 7 entry gates passes.**

| Gate | Result | Why |
|---|---|---|
| 1 · MVP questions closed **with evidence** | ❌ **FAIL** | `RQ-07`'s cost half unanswered; `RQ-01`'s decision unmade; `RQ-20` partial |
| 2 · `[UNVALIDATED]` NFR targets | ❌ **FAIL** *(was unverified)* | **Now assessed in full.** `NFR-102` and `NFR-103` **fail against measurement**; `NFR-101` ambiguous; `NFR-106` not measurable. 2 of 6 confirmed |
| 3 · Dependency register | ✅ **PASS** *(was partial)* | **Register written**, 8 packages scored, licence obligations documented, editors scored |
| 4 · **Measured** per-unit authoring cost | ❌ **FAIL** | No valid measurement. `S15` half **cannot** be met and has been neither dropped nor authorised |
| 5 · Risk register re-scored | ✅ **PASS** | Zero undocumented downgrades |
| 6 · `Q-10` standard reviewed | ⚠️ **PARTIAL** | `Q-G6` set; `Q-G5` improved to **partial**; `Q-G9` only partly — **`S18`'s C6 was vacuous**, now exercised in failure mode; **4 of 10** criteria evidenced, **raised rather than weakened** |
| 7 · Owner review | ⬜ Not sought | Premature while 1, 2 and 4 fail |

`[CONSTRAINT]` **Gate 2 got worse by being looked at.** It was *unverified* because nobody had walked
the NFR set; it is now *failing* because somebody did. **That is the right direction** — an unverified
gate hides a finding, a failing gate states one.

**The items §11 of the brief requires addressing, each answered in `18` §2:** the `S2` premise
limitation (**unresolved — nothing validated the premise**) · the `S15`/`Q-5`/`Q-8` conflict
(**unresolved; nothing validated educational correctness**) · the `S12` decision (**open; 6 of 8
success criteria unmeasurable**) · `Q-G8`'s fourth participant (**not started, and `S5` raised the bar
on what it must test**) · `AC-MVP-13` vs `Q-11` (**visible, unresolved, curriculum not expanded**) ·
the remaining owner choices (**eleven**) · professional first-release requirements (**understood, not
demonstrated**) · technical feasibility (**yes, supported by actual evidence**).

**Recommendation: do not begin Phase 2** — not because the research is incomplete, but because **two
of the three things Phase 2 would build on are unsettled**: the engine, and whether anyone wants the
product.

---

## I · Repository integrity

| Check | State |
|---|---|
| Branch · baseline commit | `main` · `a7bcada` — **which contains Phase 0 only** |
| Commits made this phase | **None.** No stage, commit, push, remote, branch or history change. |
| **Tracked vs untracked** | **All of Phase 0.5, the decision register, the ADR revisions and the whole of Phase 1 are untracked working-tree files.** `git status` lists them as `??`. |
| Non-`.md`/`.pdf` files added to the repository | **None** — `Q-9`'s verification proxy intact |
| Research code location | **`E:\odyssey-phase1-spikes`, outside the repository by design.** Package description reads *"THROWAWAY Phase 1 research spikes… NOT production code."* |
| Files created this phase | **23 documents** in `docs/phase1/` (`00`–`21` plus `README.md`), **one annexe** appended to Doc 14, **one PDF** in `docs/pdf/`. Research scripts and evidence JSONs live outside the repository |
| Second-pass scripts added (outside the repo) | `serve-cached.mjs`, `s1c-warmcache-real.mjs`, `s1d-brotli3g.mjs`, `nfr-validate.mjs`, `s16b-editors.sh`, `s6d-mobile-meta.mjs`, `s17c-detector.mjs`, `s18/negative.mjs`, `s13/import-rule.mjs`, `web/cm-mobile.html` |
| First-pass reproducibility | **Preserved. `serve.mjs` was left byte-identical**; all caching and compression behaviour was placed in a separate `serve-cached.mjs` on a different port |
| Phase 0 / Phase 0.5 baseline | **Preserved.** No approved document had content removed |
| Doc 14 | **Scope not replaced** — gained **Annexe A** below an `[ADDED AFTER APPROVAL]` marker |
| Application code, schemas, APIs, production stack, UX, studios | **None created.** §12's prohibitions observed in full |
| **Off-machine backup** | ❌ **NONE. No git remote is configured.** **Decision sheet item 11.** |
| Top-level `docs/README.md` | ⚠️ **Stale** — still reads *"Phase 0 complete, awaiting review"* with no pointer to Phase 0.5 or Phase 1. **Left unchanged on purpose**: it is a tracked Phase 0 file and editing it would break the preservation guarantee. Fix proposed in `00` §4.1; it is an edit to a baseline document, so it is the owner's. |

`[CONSTRAINT]` **The repository is clean in the sense that nothing was altered or committed without
authority. It is not safe.** The baseline commit holds Phase 0 alone; **everything produced since —
the owner-decision register, the corrected Phase 0.5 baseline, Docs 15 and 16, and all of Phase 1 —
is uncommitted, untracked and unmirrored on a single drive.** The spike scripts can be re-run, but
the decisions and the research narrative cannot be regenerated from them.

**This is the one integrity finding that is not clean, the cheapest item on the decision sheet
(~10 minutes), and the only one whose cost of delay is *everything already produced*.** It cannot be
executed here: §12 forbids creating a remote, and Git state is the owner's to change.

---

## J · Recommended next actions

In order of leverage. **Five of the eight are the owner's, not research's** — Phase 1 has reached the
point where further machine research has sharply diminishing returns.

| # | Action | Who | Cost | What it opens |
|---|---|---|---|---|
| **1** | **Configure a Git remote and a local mirror** | **Owner** | ~10 min | **Protects everything else on this list.** Do this first because it is cheapest and the only irreversible loss. |
| **2** | **Decide the engine trade** | **Owner** | A decision | `S8`, the framework, gate 1, Phase 2 architecture, the clean `S13`/`S18` re-run |
| **3** | **One hour authoring a unit with a timer** | **Owner or an author** | ~1 h | **Gate 4** — the only hard gate failure a single hour closes, and the measurement `R6` has waited for since Phase 0 |
| **4** | **Start `S2` recruitment**, refusal question first | **Owner** | Weeks of calendar | **The premise** — and nothing else can |
| **5** | **Resolve the `S15` conflict** — drop `Q-5` cond. 5 or authorise `S15` | **Owner** | A decision | Gate 4's second half; `R14`'s human control |
| **6** | **Approve the NFR revisions** forced by measurement (decision sheet 12) | **Owner** | A decision | **Gate 2** — the only thing between it and a pass |
| 7 | ~~Walk the `[UNVALIDATED]` NFR set~~ · ~~health-score the editors and write the register~~ | — | — | ✅ **BOTH DONE** in the second pass. **Gate 3 passes; gate 2 is assessed and fails** |
| 8 | Re-run `S13` and `S18` in the chosen stack | Research | ~2 h, after #2 | Clears both `[DEVIATION]` notes |

**Three of the follow-on items named in the first pass have since been built as research prototypes,
not as product code:** the `mintReal` import rule, the negative conformance tests, and the
divergence detector. The remainder stay recorded and unauthorised
(`12-risk-register-update.md` §9) — streamed byte progress, a CodeMirror `aria-label`, a
cardinality-bearing second domain to de-vacuate C6, Safari/iOS testing, Monaco's `tabFocusMode` if
chosen, C5 refusals, and **two added by the second pass: watch `@codemirror/lang-sql`, and rewrite the
`S16` bar's fatal rule, whose defect has now fired twice.**

**None is authorised, scheduled or added to v0.1 by this report.** They are listed so the owner can
refuse them deliberately rather than discover them later — which is exactly what `R25` warns about.

---

`[CONSTRAINT]` **Phase 1 authorisation is not Phase 2 authorisation.** `Q-9` stands. Nothing in this
report authorises design, implementation, a studio, a schema, a service, a stack installation, UX
work, or a change to Git state. **The research is finished to the limits of what was authorised and
what this environment can execute; the decisions it exists to inform are the owner's.**

`[CONSTRAINT]` **Two passes have now been run, and the second one made the position worse rather than
better.** It replaced a favourable derivation with a less favourable measurement, turned an unverified
gate into a failing one, and raised the price of the decision the owner has yet to make. **That is
what the research was for.** A third pass of machine research would not repeat the trick: what remains
unmeasured needs a person with a timer, a learner, or an Apple device.
