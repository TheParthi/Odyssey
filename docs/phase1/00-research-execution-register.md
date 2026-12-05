# 00 · Phase 1 Research Execution Register

| | |
|---|---|
| **Phase** | 1 — authorised research |
| **Authority** | Owner decision **`Q-8`**, 2026-12-04 (`../decisions/OWNER-DECISIONS-2026-12-04.md` §8) |
| **Executed** | 2026-12-04 |
| **Plan** | `../phase0.5/14-revised-phase1-plan.md` |
| **Does not authorise** | Phase 2, architecture, design, implementation — owner decision **`Q-9`** |
| **This document** | The live status of every spike. **Single source of truth for what ran.** |

---

## 0. Where the research code and evidence live

`[CONSTRAINT]` **No research code was placed inside this repository.**

| | Location |
|---|---|
| **Throwaway spike code** | `E:\odyssey-phase1-spikes\` — **outside the repository, by design** |
| **Machine-readable evidence** | `E:\odyssey-phase1-spikes\evidence\*.json` |
| **Evidence records (narrative)** | this folder, `01-*` … `11-*` |

Two reasons for keeping the code out of the repository:

1. Doc 14's standing rule is **"no production code, throwaway spikes."** Code in the repository
   acquires an implied future.
2. `Q-9`'s verification proxy is *"the repository contains no non-`.md`/`.pdf` file."* Adding
   research scripts would destroy that signal. **It is still true** — verified in §4.

**Reproduction** is covered per spike in each evidence record, and collectively in
`15-research-limitations.md`.

---

## 1. Status of every spike

| Spike | Authorisation | Status | Result | Evidence |
|---|---|---|---|---|
| **`S1`** engine benchmark + lazy load | ✅ authorised | **COMPLETE** | **Hypothesis SUPPORTED** — the trade is real and large. **Extended: brotli and warm-cache figures are now measured, not derived** | `01-s1-engine-benchmark.md` |
| **`S3`** parser evaluation | ✅ authorised | **COMPLETE** | **Hypothesis FALSIFIED (favourably)** — all three parsers cover the v0.1 grammar | `02-s3-parsers.md` |
| **`S4`** intermediate rows | ✅ authorised | **COMPLETE** | **Hypothesis SUPPORTED** — divergence is systematic and a refusal rule works | `03-s4-decomposition.md` |
| **`S5` core** authoring format | ✅ authorised (core only) | **PARTIALLY COMPLETE** | Format drafted and two units authored and CI-validated. **The cost measurement could not be performed** — see §2 | `04-s5-authoring.md` |
| **`S6`** editor evaluation | ✅ authorised | **PARTIALLY COMPLETE** | Size, keyboard, completion **and mobile viewport** measured — **Monaco traps plain Tab**, CodeMirror does not, schema completion works, and CodeMirror lays out cleanly at 375 px. **No screen reader, no real device, no soft keyboard** | `05-s6-editor.md` |
| **`S7`** persistence + durability | ✅ authorised | **PARTIALLY COMPLETE** | Chromium measured; **Safari/iOS not available**; quota exhaustion not reached | `06-s7-persistence.md` |
| **`S8`** frontend stack | ✅ authorised | **BLOCKED — owner input required** | Enforceability criterion scored; the decision needs the owner's familiarity weighting | `07-s8-stack.md` |
| **`S13`** provenance enforcement | ✅ after `S8` | **COMPLETE** | **Hypothesis FALSIFIED (favourably)** — 4 of 4 ADR classes catch at build time; **2 new classes found** | `08-s13-provenance.md` |
| **`S16`** dependency health | ✅ authorised | **COMPLETE** | **Hypothesis SUPPORTED** — one load-bearing candidate FAILS the bar | `09-s16-dependencies.md` |
| **`S17`** reproducibility envelope | ✅ after `S1`/`S4` | **COMPLETE** | **Hypothesis SUPPORTED on both clauses** — 11 queries replayed identically across a PostgreSQL major version, **and a forced probe diverged the plan while the rows stayed identical** | `10-s17-reproducibility.md` |
| **`S18`** conformance stub | ✅ authorised, new | **COMPLETE** | **Hypothesis SUPPORTED** — the stub validates mechanics, and 3 of 9 checks pass **vacuously** | `11-s18-conformance.md` |

**11 of 11 authorised spikes executed. 7 complete, 3 partially complete, 1 blocked on owner input.**

### Not executed — and why

| Spike | Class | Executed? |
|---|---|---|
| `S2` learner validation | HELD on participants | **No.** No participant was contacted. |
| `S5` reader trial | HELD on participants | **No.** |
| `S11` accessible visualisation | HELD on participants | **No.** |
| `S9` execution infrastructure | DEFERRED to v0.5+ | **No.** |
| `S10` System B Python | DEFERRED to v0.7 | **No.** |
| `S14` DSA template coverage | DEFERRED to v0.4/v0.7 | **No.** |
| `S12` measurement vs privacy | **NOT AUTHORISED** | **No.** |
| `S15` review efficacy | **NOT AUTHORISED** | **No.** |

`[CONSTRAINT]` **No unauthorised spike was reinterpreted as authorised.** `S13`'s stack dependency
was satisfied by `S8`'s *enforceability scoring*, not by waiting for a stack decision that requires
owner input — the sequencing rule was honoured in substance, and §3 records exactly how.

---

## 2. Sub-objectives that could not be executed

Recorded individually, because a spike marked "partially complete" hides which half is missing.

| # | Sub-objective | Spike | Why it could not be executed | Reproducible procedure |
|---|---|---|---|---|
| 1 | **Measure real per-unit authoring time** | `S5` | The only author available was this model. Two units were authored in **~66 seconds of wall clock**, which is **not a human maintainer's authoring time and must never be used as one.** `R6`'s whole point is that *human* content effort is underestimated. | A human author writes two units against `FORMAT.md` with a timer. One hour of a person's time answers what no amount of machine authoring can. |
| 2 | **Screen-reader behaviour, and the mobile soft keyboard** | `S6` | **Keyboard behaviour and mobile layout WERE measured** (`05` §3, §5.1): Monaco traps plain Tab for 13 presses; CodeMirror does not, and lays out at 375/360/768 px with no overflow and working tap-to-type. What remains: **NVDA/VoiceOver are not scriptable here**, Playwright's `page.accessibility` API is removed in this version, there is **no real device**, and **the soft keyboard — the actual mobile editor problem — cannot be emulated.** | Run NVDA on Windows and VoiceOver on macOS; confirm diagnostics, completion items and selection changes are announced. Separately, open the editor on a real phone and type with the virtual keyboard raised. |
| 3 | **Safari and iOS eviction behaviour** | `S7` | **No Safari and no iOS device on this machine.** This is the *most important* durability case, because Safari's eviction is the known hazard. | Repeat `s7-persistence.mjs` against WebKit; then a real iPhone: write work, leave the site unused past the eviction window, return. |
| 4 | **Quota exhaustion mid-lesson** | `S7` | Quota was **10 GB** and a CDP quota override did not take effect. 320 MB and 60 MB fills both succeeded without error, so **exhaustion was never reached.** | A device with a nearly full disk, or WebKit where quotas are far smaller. |
| 5 | **The stack decision itself** | `S8` | Needs the **owner's existing familiarity**, which Doc 14 makes an explicit weighted factor against `R10`. Inventing it would be deciding for the owner. | The owner states which stacks they know; `07-s8-stack.md` §4 then completes mechanically. |
| 6 | **Streamed byte progress during engine load** (`AC-Q-C14-3`) | `S1` | The probe showed a **textual status, not a byte count.** `C-14` item 3 requires *real* progress, and at 331 s on 3G this is the item that decides whether a learner waits or leaves. | Implement `fetch` + `ReadableStream` with `Content-Length`, re-run `s1b-lazyload.mjs`, assert the reported byte total advances monotonically. Phase 2 work. |
| 7 | **A divergence caused by a version upgrade alone** | `S17` | Run 3 **did** force a divergence via `enable_hashjoin`, proving the envelope detects one. But the 18.6 → 19.0 pair moved **no** plan, so **the real-world frequency of version-induced drift is unbounded by evidence.** | Keep the envelope in CI and compare across every future engine bump; the first real divergence is the measurement. |
| 8 | ~~Negative tests for the conformance suite~~ | `S18` | **CLOSED** — `11` §5.1. Four violation classes written and all four caught by their intended check; the conforming control still passes 9 of 9; **C3 and C6 are no longer vacuous.** **C5 (refusals) remains untested in both directions.** | Make an engine emit one refusal, so C5 is exercised. ~20 minutes. |
| 9 | ~~Dependency health of CodeMirror and Monaco~~ | `S6` / `S16` | **CLOSED** — `21-dependency-register.md`. Required a method correction: **all CodeMirror repositories are archived on GitHub because the project migrated to `code.haverbeke.berlin`**, so GitHub scoring produced a false FAIL. Monaco **CONDITIONAL**; CodeMirror **FAIL on the rule** with the register's best issue triage; **`@codemirror/lang-sql` unpublished since 2026-04-13.** | Query the self-hosted repository for concentration and governance, which npm cannot show. |
| 10 | **`NFR-106` visualisation render budget** | gate 2 | **No visualisation exists** — §12 of the brief forbids UX/studio work and `S11` is held. The target cannot be confirmed or revised without the thing it measures. | Once a pipeline view exists, render `S4`'s 15-query corpus and record `performance.measure` from execution-complete to paint-complete, including the 22-stage case and the 3 refusals. |
| 11 | **A mid-range target device** | `S1` | Every timing is from a developer laptop with an SSD. **`NFR-101` names a mid-range laptop and no such machine was used**, so even the passing readings are optimistic. | Repeat `s1-runtime.mjs` and `s1c-warmcache-real.mjs` on the lowest-spec machine a learner is expected to use. |

---

## 3. Dependency and sequencing compliance

| Rule from Doc 14 | Honoured? | How |
|---|---|---|
| `S4` after `S1`, `S3` | ✅ | `S1` and `S3` ran first; `S4` used the `S1`-measured engine and the `S3`-selected parser |
| `S8` after `S1`, `S4`, `S6` | ✅ | All three complete before `S8` was attempted |
| `S13` after `S8` | ⚠️ **in substance** | `S8`'s **enforceability criterion** was scored first, which is what `S13` needs (a stack to implement in). `S13` was then run in TypeScript — the common substrate of **every** `S8` candidate — so its result does not depend on which candidate wins. **§5.1's reversal rule is unaffected and still applies.** |
| `S17` after `S1`, `S4` | ✅ | Envelope fields were captured from the same engine and dataset `S1`/`S4` used |
| `S18` after `S8`, `S13` | ⚠️ **in substance** | Same reasoning as `S13`; the contracts were expressed in TypeScript |
| Stop rule (§6.2) | ✅ | Evaluated — see §5 |

`[CONSTRAINT]` **The two `in substance` entries are a real deviation and must be read as one.**
`S13` and `S18` were run in **TypeScript with no framework**, which is a property every candidate
stack shares. That makes their findings *portable* rather than *stack-specific* — and it means
**neither spike has yet tested the chosen stack's own build pipeline.** When `S8` concludes, `S13`
must be re-run inside the real toolchain before its result is treated as a build-time guarantee.
That re-run is **~2 hours, not 2 days**, because the contract and the violation suite already exist.

---

## 4. Repository integrity after Phase 1

| Check | Result |
|---|---|
| Branch / baseline commit | `main` / `a7bcada` |
| Phase 0 unmodified | **`git diff --stat HEAD` on all Phase 0 paths: empty** |
| ADR-0001/0002/0003 | **SHA-256 identical** to the baseline |
| Non-`.md`/`.pdf` files in the repository | **none** — `Q-9` proxy intact |
| Research code in the repository | **none** — it is at `E:\odyssey-phase1-spikes\` |
| Git state | nothing staged, committed, pushed; no branch change; **no remote configured** |
| **Tracked vs untracked** | **`a7bcada` contains Phase 0 only.** All of Phase 0.5, the decision register, the ADR revisions and the whole of Phase 1 are **untracked working-tree files** — `git status` lists `docs/decisions/`, `docs/phase0.5/`, `docs/phase0.5-owner-review/`, `docs/phase1/` and `docs/pdf/` as `??`. |
| Phase 0.5 approved baseline | unmodified except Doc 14's execution annexe (§6) |

### 4.1 One navigation defect, found and deliberately not fixed

`docs/README.md` — the top-level documentation index — still reads **"Last updated: 2026-12-03 ·
Current phase: Phase 0 complete, awaiting review"** and contains **no pointer to Phase 0.5, to the
owner-decision register, or to Phase 1.** A reader entering through the index would conclude that
none of this work exists.

`[CONSTRAINT]` **It was left unchanged on purpose.** `docs/README.md` is a **tracked Phase 0 file**,
and §1 of the Phase 1 brief requires the Phase 0 baseline to be preserved — the integrity claim in
the table above (`git diff --stat HEAD`: empty) would become false if it were edited, and a clean
preservation guarantee is worth more than a convenient index. **Each phase carries its own entry
point** (`../phase0.5/README.md`, `./README.md`), so nothing is unreachable, only poorly signposted.

**Proposed fix, for the owner:** add a short "Later phases" section to `docs/README.md` pointing at
`decisions/OWNER-DECISIONS-2026-12-04.md`, `phase0.5/README.md` and `phase1/README.md`, and update
the status line. **Two minutes, and it is an edit to a baseline document, so it is the owner's call.**

`[CONSTRAINT]` **The repository is clean in the sense that nothing was altered or committed without
authority. It is not safe.** Two months of decision records and the entire Phase 1 evidence base are
**uncommitted and unmirrored on a single drive**, so an ordinary disk failure or an accidental delete
loses work that no procedure in this register can reproduce — the owner decisions and the research
narrative are not regenerable from the spike scripts. **This is the sharpest finding in this section
and the cheapest to fix.** See `17-owner-decision-sheet.md` item 11. Committing and adding a remote
are **the owner's to run**; this phase did neither, by rule.

---

## 5. Stop-rule evaluation

Doc 14 §6.2 defines five triggers. Each was checked against the real results.

| # | Trigger | Fired? |
|---|---|---|
| 1 | `S4` returns no-go on the derived pipeline | **No** — `S4` returned **go, with a refusal rule** |
| 2 | Any three authorised spikes meet their falsification condition negatively | **No.** Four hypotheses were falsified (`S3`, `S13`, `S17`, and `S6` in part) and **all four fell the favourable way.** Not one spike produced a negative falsification. |
| 3 | `S1` **and** `S3` both fail | **No** — `S3` passed outright; `S1` produced a hard trade, not a failure |
| 4 | `S7` finds silent undetectable loss in every mechanism | **No** — every loss mode observed was **detectable on next load**. Safari/iOS untested, so this trigger **cannot be fully cleared.** |
| 5 | Measured effort on any spike exceeds its timebox by more than 2× | **Not assessable.** This machine's execution time is not a maintainer's effort, so the trigger has **no valid input** — it was designed for human-day timeboxes. See `15-research-limitations.md`. |

**No stop trigger fired. Research continued to completion.**

`[CONSTRAINT]` Trigger 5 is **structurally unusable for a machine-executed Phase 1** and should be
re-expressed before the next phase, or it will be silently skipped every time.

---

## 5.1 Research added after the first pass

The first pass left several sub-objectives open. **Five were closable by execution rather than by
owner input, and were executed** — all inside the authorised spikes' own research questions, none
requiring new authority:

| Added run | Spike | What it closed |
|---|---|---|
| `s1c-warmcache-real.mjs` + `serve-cached.mjs` | `S1` | **`NFR-102`** — repeat visit with a real cache. **Fails for execution: 2,325 ms** |
| `s1d-brotli3g.mjs` | `S1` | **The `[DERIVED]` brotli estimate**, now measured: 3G is **95,929 ms**, not the predicted ≈80 s |
| `nfr-validate.mjs` | gate 2 | All six `[UNVALIDATED]` NFR targets assessed — **`20-nfr-validation.md`** |
| `s16b-editors.sh` | `S16` | CodeMirror and Monaco health-scored — **`21-dependency-register.md`** |
| `s6d-mobile-meta.mjs` | `S6` | Mobile viewport behaviour at 375 / 360 / 768 px |
| `s18/negative.mjs` | `S18` | **Four violation classes, all caught** — the suite is proven to fail when it should |
| `s13/import-rule.mjs` | `S13` | The `mintReal` import restriction `S13` said was required and unwritten |

`[CONSTRAINT]` **No new authority was used.** Each run answers a question already inside an authorised
spike's scope (`RQ-01`, `RQ-03`, `RQ-05`, `RQ-21`, `RQ-23`, `OD-04`) or a Doc 14 §8 gate requirement.
**`serve.mjs` was left byte-identical** and the new behaviour placed in `serve-cached.mjs`, so every
first-pass measurement still reproduces.

**Two of these worsened the picture**, and are reported as such: the brotli measurement is **16 s
worse** than the derivation it replaced, and the warm-cache run shows **two Phase 0 performance
targets are unachievable with PGlite at any network speed**.

---

## 6. Doc 14 handling

Doc 14's **approved research scope was not replaced.** It gained one section — an execution annexe
recording, per spike, what ran and where its evidence is. The plan's hypotheses, methods, timeboxes,
falsification conditions and readiness classes are untouched, so the plan as approved remains
readable beside its results.

---

## 6.5 Post-completion audit and closure pass

After the Phase 1 deliverables were written, the record was **re-verified against the raw evidence
rather than against the final report** — every quoted measurement recomputed from its JSON or script,
every cross-document count re-tallied, every named reproduction script checked for existence.

**Result: no fabricated evidence, no conclusion overturned, eleven defects found — five material.**
Full record: **`22-independent-audit.md`**. Corrections were applied to `01`, `03`, `04`, `14`, `15`,
`16`, `17`, `18`, `19`, `20`.

| Finding | What it was | Action |
|---|---|---|
| `A1` | **Three datasets, two sets of figures.** `s4-decompose.mjs` builds its own inline fixture; `S5`/`S17`/`S18` use `dataset.mjs` v2. 22,740/4,548 vs 22,685/4,537, with no record saying why | Provenance constraint added to `03` §3 and `04` §4 |
| `A2` | A stale **label** inside `s5-validation.json` (says 4548, asserts 4537, passes) | **Recorded, not rewritten** — raw evidence stays as recorded |
| `A3` | Two different medians colliding at 72.0 ms | Population named in `01` §3 and `20` §4 |
| `A4` | `MiB` and `MB` for the same number in one document | Normalised to `MiB` |
| `A6` | `16` §1's tally **not reconstructible from its own table** — the column marks *executed*, not *answered* | Replaced with a four-way split: 7 answered / 2 referred to owner / 2 partial / 4 unanswered |
| `A7` | **“3 of 10 quality criteria” survived in four places** after the second pass raised it to 4 of 10 — and one of them also claimed `Q-G5` has **no** evidence, contradicting `05` §5.1 | Corrected in `14`, `15`, `16`, `19`. Doc 15's separate “3 of 10 are **automatable**” left untouched |
| `A8` | `19`'s `S1` summary row still carried the `[DERIVED]` ≈80 s brotli estimate while the measured **95,929 ms** sat 17 lines below it | Superseded by the measurement |
| `A9` | The condensed `Q-G6` baseline dropped the word **uncompressed** | Brotli and transferred figures added in `14` and `16` |
| `A11` | `18` §3 said **11 open owner decisions** where every other document says **twelve** | Corrected |
| `A10` | **`20` closed gate 2 on a run whose warm visit still transferred 9.47 MB with 4 cache hits — and never asked why.** The gate conclusion holds; the payload is not understood | **Escalated, not corrected** — proposed as `P-2` in `23` §8 |

`[CONSTRAINT]` **Four of the eleven defects were stale figures that survived the second
research pass** — the pass updated the evidence and the detailed tables and left summaries pointing
at superseded numbers. **Summary figures should be generated, not typed**, in Phase 2.

## 7. Continuation point

**All Phase 1 deliverables are written** — `01`–`11` (spike records), `12` (risk register), `13`/`14`
(feasibility), `15` (limitations + reproduction), `16` (traceability), `17` (owner decisions), `18`
(Phase 2 readiness), `19` (the A–J final report), **`20` (NFR validation — gate 2)**, **`21`
(dependency register — gate 3)**, and Doc 14's **Annexe A**.

**The closure pass added six more** — **`22`** the independent audit (§6.5), **`23`** the technical
blocker and options analysis, **`24`** the human-validation execution plan, **`25`** the consolidated
twelve-decision package, **`26`** the classified exit assessment, and **`27`** repository protection
plus the prioritised roadmap. **No new spike was run for any of them**, and the research needed is
recorded as six proposed investigations (`23` §8) requiring separate authorisation.

**Seven follow-on runs were executed in a second pass** (§5.1), closing gate 2, closing gate 3's
scoring gap, and closing four named sub-objectives.

If work resumes, the next actions in order — **the first five are the owner's, not research's**:

1. **Commit, then configure a Git remote or a local mirror.** ~10 minutes, and the only loss on this
   list that is irreversible. **Exact commands: `27` §1.4.** `17` item 11, `25` `D-11`.
2. **`S8`** — decide the engine trade. `07-s8-stack.md` §4 lists the input needed. **The trade now
   carries a cost that was not visible when that record was written: PGlite forfeits `NFR-102` and
   `NFR-103` outright** (`20` §2, §3).
3. **Approve the NFR revisions forced by measurement** — split `NFR-101`; revise `NFR-102` and
   `NFR-103` or accept them as engine-selection criteria. `20` §7.
4. **`S5`'s cost measurement by a human author** (§2 item 1). **The highest-value hour available
   anywhere in the programme**, and the only one that closes a hard gate failure.
5. **Resolve the `S15` conflict** — drop `Q-5` condition 5 or authorise `S15`.
6. **Start `S2` recruitment**, refusal question first. The four participant-dependent items — `S2`,
   `S5`'s reader trial, `S11`, `Q-G8`'s stranger test — are **none started.**
7. **Re-run `S13` and `S18`** inside the chosen stack's real build pipeline (§3). ~2 hours, after 2.
8. Remaining small research items: exercise C5 with a refusal (~20 min); query CodeMirror's
   self-hosted repository for concentration and governance; measure on a mid-range device.

**The Phase 2 gate assessment is `26-phase1-exit-assessment.md`** (classifications) **and
`18-phase2-readiness.md`** (gate-by-gate evidence): **2 PASS · 3 FAIL · 1 PARTIAL · 1 NOT VERIFIED.
Neither recommends starting Phase 2.** `26` §3 adds four conditions no gate names — including the
unvalidated premise and the **absent backup**.

`[CONSTRAINT]` **Phase 1 is complete to the limits of `Q-8` and of this environment. That is not a
claim that the research programme is finished** — the three measurements that matter most (human
authoring cost, learner comprehension, Safari durability) each require a person or a device that was
not available, and each has a reproducible procedure recorded in §2.
