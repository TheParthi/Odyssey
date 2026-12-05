# Consolidated owner decision package

| | |
|---|---|
| **Purpose** | **One instrument to decide from.** Twelve open decisions, each with the same nine fields, so none is resolved by omission |
| **Relationship to `17`** | `17-owner-decision-sheet.md` is the Phase 1 **evidence record** for these items and stays as written. **This document is the decision instrument.** Where they differ in framing, `17` holds the evidence trail and this holds the question |
| **What this document does not do** | **It does not decide anything.** Every recommendation is a recommendation. **No option here has been chosen, approved or implemented** |
| **Date** | 2026-12-04. Every "latest responsible" field is expressed as a **milestone**, because no Phase 2 date exists — except `D-11`, which has a real clock |
| **Prerequisite reading** | `23-technical-blockers.md` for `D-1`, `D-2`, `D-12` · `24-human-validation-plan.md` for `D-3`, `D-5` |

**Fields, in order, for all twelve:** decision statement · why it is necessary · options · benefits and
disadvantages · cost and risk · dependencies · latest responsible point · recommendation ·
consequences of postponing.

---

## Priority summary

| | Decision | Urgency | Blocks |
|---|---|---|---|
| **`D-11`** | **Git backup** | 🔴 **Today** | Nothing — and it is the only irreversible loss on this list |
| **`D-1`** | **The engine trade** | 🔴 **Before Phase 2 architecture** | Almost everything technical |
| **`D-12`** | **NFR revisions** | 🟠 Soon | Gate 2's final status; follows `D-1` |
| **`D-5`** | **`S2` participant research** | 🔴 Urgent in substance | The product premise. **Nothing technical waits for it, which is why it will slip** |
| **`D-2`** | **Parser and editor position** | 🟠 Soon | `R26`, build setup |
| **`D-3`** | **The `S15` conflict** | 🟠 Soon | `R14`'s human control |
| **`D-4`** | **`S12` measurement vs privacy** | 🟠 Soon | 6 of Phase 0's 8 success criteria |
| **`D-9`** | **Data retention** | 🟡 Before any human session | `D-5`, `D-4`, `H-3` |
| **`D-6`** | **`AC-MVP-13` vs `Q-11`** | 🟡 Must not be forgotten | Curriculum scope integrity |
| **`D-7`** | **Content licence** | 🟡 Before first publication | Contribution, reuse |
| **`D-8`** | **Contributor agreement** | 🟡 Before the first outside contributor | `R18` |
| **`D-10`** | **Internationalisation** | 🟢 Longest | Content format, if deferred too long |

---

## `D-1` — The engine trade

| | |
|---|---|
| **Decision statement** | **Which SQL execution approach does Odyssey build on: PGlite (PostgreSQL in WASM), SQLite (sql.js or `@sqlite.org/sqlite-wasm`), a hybrid of the two, or server-side execution?** |
| **Why necessary** | Everything downstream depends on it: the payload budget, `NFR-101`–`103`, the offline story, the mobile story, and **whether the honest-decomposition feature can exist at all.** `S8` is BLOCKED on this and nothing else |
| **Options** | **`O-1`** PGlite · **`O-2`** PGlite in a pre-warmed worker · **`O-3`** sql.js · **`O-4`** `@sqlite.org/sqlite-wasm` · **`O-5`** server-side PostgreSQL · **`O-6`** hybrid (SQLite fast path, PGlite for plan lessons) · **`O-7`** recorded plans. Full ten-dimension evaluation: `23` §2 |
| **Benefits and disadvantages** | **PGlite:** the only option measured to give per-node `Actual Rows` — **the evidence `S4`'s refusal rule is built on.** Costs 3.66 MiB compressed, 4.47 MiB transferred, 2.3 s warm boot, and **fails `NFR-102` and `NFR-103`.** **SQLite:** 12× smaller, ~105× faster boot, plausibly mobile-feasible — and **`EXPLAIN QUERY PLAN` gives no actual row counts**, so the refusal rule, the divergence detection and `Q-2`'s demonstration all lose their evidence source. **Hybrid:** keeps both, costs two adapters. **Server-side:** best fidelity and zero payload, **loses offline entirely** and adds hosting, cost per learner and an abuse surface. **Recorded plans:** cheapest and **contradicts `Q-2`** |
| **Cost and risk** | PGlite: accepts `R5` (payload) at its measured size and a known NFR failure. SQLite: **retires `R5` and attacks the product's differentiator.** Hybrid: doubles the conformance surface `S18` already tests. Server-side: converts a static site into a service with ongoing cost. **`R3`'s mitigation is mechanical only under PGlite** |
| **Dependencies** | **`P-1`** (decompose the 2,296 ms residual, ~2 h) is needed to choose *how to fix* PGlite, **not** to choose between engines. **`P-5`** (~4 h) would measure rather than assert what SQLite costs educationally |
| **Latest responsible point** | **Before any Phase 2 architecture work.** A persistence layer, an execution adapter and a provenance envelope all encode this choice |
| **Recommendation** | **Do not decide on performance grounds alone, and do not decide today.** Authorise **`P-1`** and **`P-5`** first — six hours of work that convert this from a judgement into a measured trade. **If a decision is forced now: `O-1` with `O-2`, and revise `NFR-102`/`NFR-103`** — because the differentiator is the product, and PGlite is the only measured option that can prove what the engine did |
| **Consequences of postponing** | **Phase 2 cannot start.** This is the single decision that keeps Phase 2 closed, and `S8`, `S13` and `S18` all need re-running inside the chosen stack afterwards |

## `D-2` — The parser position, and now the editor too

| | |
|---|---|
| **Decision statement** | **Does a dependency failing the `S16` health bar disqualify it, or is the bar advisory?** Applied to `pgsql-ast-parser` (**FAIL**, and the parser `S3` recommended on error quality) and to CodeMirror (**FAIL on the rule, actively maintained in fact**) |
| **Why necessary** | `S16`'s bar was **pre-committed and timestamped** so it could not be tuned after the fact. **It then failed the two packages the behavioural spikes recommended.** Honouring it costs measured quality; waiving it makes the bar decorative |
| **Options** | **(a)** Bar is binding — change both. **(b)** Bar is advisory — document the override and the mitigation. **(c)** Bar is binding **in letter**, and CodeMirror's archive-plus-migration is a **false positive to be corrected in the rule** rather than an override of it. **(d)** Keep the recommendation, vendor the stale part (`E-2`) |
| **Benefits and disadvantages** | **(a)** Consistent, costs `libpg-query`'s missing cursor position or Monaco's 7.4× payload. **(b)** Keeps measured quality, **weakens every future application of the bar.** **(c)** Honest — the rule used "archived on GitHub" as a proxy for abandonment and **the proxy was falsified by evidence**; fixing a proxy is not the same as overriding a result. **(d)** Narrowest, addresses the real exposure: `@codemirror/lang-sql`, **unpublished ~8 months** |
| **Cost and risk** | `R26` (single-maintainer exposure in **both** parser and editor) is the risk this decision governs. **Bus factor 1 against Monaco's 16.** Counter-evidence: CodeMirror's issue triage is **19 of 20 answered — the best in the register** |
| **Dependencies** | **`P-6`** (~1 h): query CodeMirror's self-hosted repository for commits and governance since 2026-04-13 |
| **Latest responsible point** | Before the Phase 2 build pipeline is configured |
| **Recommendation** | **(c) plus (d), and `E-5` regardless.** Correct the rule's proxy, vendor `lang-sql`, and put the editor and parser behind interfaces — `S18`'s conformance pattern already demonstrates how. **`E-5` makes this decision reversible, which is worth more than getting it right** |
| **Consequences of postponing** | Low immediate cost, **and the one path where postponing is itself a decision**: if `lang-sql` stays unpublished and is not vendored, the product ships on a package nobody is maintaining |

## `D-3` — The `S15` conflict

> **RESOLVED 2026-12-05 — conditional deferral.** The owner retained `Q-5` condition 5 and
> principle 11, kept human educational review mandatory, and **deferred `S15` on reviewer
> availability** rather than dropping the condition. Review-process efficacy is recorded as
> `UNVALIDATED`, not passed. **Option (b) was explicitly refused.** Normative record:
> `../decisions/OWNER-DECISIONS-2026-12-05.md`. The text below is preserved as it was written
> before the decision.

| | |
|---|---|
| **Decision statement** | **`Q-5` requires scheduled educational review; `Q-8` did not authorise `S15`, the spike that tests whether review works. Which gives way?** |
| **Why necessary** | **A control that has never been tested is not a control.** `R14` (incorrect explanations) is mitigated on paper by review and in fact by content CI — and `04` §4 is explicit that CI cannot judge pedagogy |
| **Options** | **(a)** Authorise `S15` (= `H-6`: planted errors, 2–3 reviewers). **(b)** Drop `Q-5` condition 5 and accept review as unvalidated process. **(c)** Narrow `S15` to one reviewer and one planted error class |
| **Benefits and disadvantages** | **(a)** Measures the only non-machine control for `R14`'s most dangerous class — a correct-output, wrong-reason explanation. **(b)** Cheapest, and leaves `R14`'s severity resting on an untested assumption. **(c)** Cheap, and under-powered: one reviewer missing one error tells you very little |
| **Cost and risk** | **(a)** ~6 hours of reviewer time. **(b)** `R14` stays at its current severity with a mitigation nobody has tested. Phase 1 already demonstrated this risk class is **real and invisible to review** — the unit-12 defect read perfectly |
| **Dependencies** | Reviewers with SQL competence, independent of authoring |
| **Latest responsible point** | **Before content production scales.** Testing the review process after authoring twelve units tests nothing useful |
| **Recommendation** | **(a), scoped tightly.** The planted-error study is cheap and it is the only way to learn whether human review catches the class of error that matters. **`Q-5` and `Q-8` cannot both stand; leaving the conflict open is the one outcome with no argument for it** |
| **Consequences of postponing** | `R14` is carried into content production with an untested mitigation, and the conflict stays visible in the register as an unresolved contradiction |

## `D-4` — `S12`: measurement versus privacy

| | |
|---|---|
| **Decision statement** | **What may Odyssey measure about a learner, and what must it never collect?** |
| **Why necessary** | **6 of Phase 0 §8's 8 success criteria are unmeasurable without instrumentation.** The product cannot tell whether it works |
| **Options** | **(a)** No telemetry — local-only, nothing leaves the device. **(b)** Aggregate, anonymous, opt-out. **(c)** Opt-in detailed learning analytics. **(d)** Local measurement with an explicit learner-initiated export |
| **Benefits and disadvantages** | **(a)** Strongest privacy, **the product is unmeasurable.** **(b)** Measurable, and anonymity claims need to survive scrutiny on small cohorts. **(c)** Most informative, highest obligation, lowest participation. **(d)** **Consistent with local-first and with the honesty thesis** — the learner can see and send what they choose; participation will be low and biased |
| **Cost and risk** | Any collection creates a retention obligation (**`D-9`**) and a disclosure obligation. **`R15` interacts:** `S7` showed the browser does not durably keep the learner's own work, so a product that cannot keep a learner's work but does send usage data is making a statement about its priorities |
| **Dependencies** | **`D-9`** must be decided with or before this |
| **Latest responsible point** | Before any learner uses a build — **and before `H-3`, which cannot run without a consent position** |
| **Recommendation** | **(d) for v0.1.** It keeps the premise measurable through voluntary export without building a collection pipeline, and it is the only option that does not contradict local-first |
| **Consequences of postponing** | Phase 0's success criteria stay unmeasurable, **and `H-3`/`H-5` cannot be run**, because a human session needs a retention and consent answer before the first participant arrives |

## `D-5` — `S2`: participant research

| | |
|---|---|
| **Decision statement** | **Is `S2` authorised, and if so does it start with the refusal question?** |
| **Why necessary** | **`14` §1: the product premise is not validated, and nothing Phase 1 did touches it.** Every spike answered *can this be built*. **No learner has ever seen a lesson, a prediction lock or a refusal** |
| **Options** | **(a)** Full `S2`: 5–8 beginners, think-aloud, pre/post (`H-3`). **(b)** **The refusal question alone, on paper** (`H-4`) — five people, a static screenshot, one afternoon. **(c)** Defer until Phase 2 has an interface. **(d)** Stay unauthorised |
| **Benefits and disadvantages** | **(a)** Answers the premise; needs recruitment, a protocol, consent and something to show. **(b)** **Tests the product's central claim for the cost of an afternoon and needs no software at all.** **(c)** Builds first and learns later — **the standard way to build a product nobody needed.** **(d)** Keeps `R25` (commitment inflation) and the premise risk at full strength |
| **Cost and risk** | **(b)** is a few hours. **(a)** is weeks of lead time, mostly recruitment. The risk being carried: **if beginners do not hold the fan-out misconception, the terminal unit of the `Q-11` curriculum teaches a non-problem** |
| **Dependencies** | **`D-9`** (retention/consent) · a screening question · for **(a)**, something to put in front of people |
| **Latest responsible point** | **In substance: before Phase 2 builds the thing. In calendar: nothing forces it, which is exactly why it will slip.** This is the only item on the list with no mechanical deadline and a product-ending failure mode |
| **Recommendation** | **Authorise (b) now.** Five people, a screenshot of *"we cannot show you this step, because the engine did not take it"*, and one question: what does this mean to you? **Then decide (a) on what comes back** |
| **Consequences of postponing** | **The premise stays unvalidated through Phase 2.** Every hour spent building the honest-decomposition feature is spent on a claim no learner has reacted to |

## `D-6` — `AC-MVP-13` versus `Q-11`

| | |
|---|---|
| **Decision statement** | **`AC-MVP-13` and the `Q-11` curriculum scope are inconsistent. Which is authoritative?** |
| **Why necessary** | Two approved documents specify different scopes. **Phase 1 was instructed to keep the conflict visible rather than resolve it, and did** |
| **Options** | **(a)** `Q-11` wins — amend `AC-MVP-13`. **(b)** `AC-MVP-13` wins — expand the curriculum. **(c)** Both stand, scoped to different things, with the overlap written down |
| **Benefits and disadvantages** | **(a)** Protects the ~12-unit scope that `S3` and `S8` both benefited from — `Q-11` **removed the grammar that would have forced the expensive parser**. **(b)** Expands content volume, and **`R6` has no validated cost figure** (`H-1` is unexecuted), so the expansion cannot be costed. **(c)** Honest if the boundary is explicit; latent ambiguity if it is not |
| **Cost and risk** | **(b)** raises `R6` with no measurement to size it. **Deciding this without `H-1` means deciding content scope with no cost data at all** |
| **Dependencies** | **`H-1`** materially improves this decision |
| **Latest responsible point** | Before content production begins |
| **Recommendation** | **(a).** `Q-11` is the later, more specific, measurement-informed decision, and Phase 1 recorded two concrete engineering benefits from it. **Amend `AC-MVP-13` to match rather than quietly letting the curriculum drift** |
| **Consequences of postponing** | Low risk **provided it stays visible.** The failure mode is not a wrong decision; it is the conflict being forgotten and the curriculum expanding by accident |

## `D-7` — Content licence

| | |
|---|---|
| **Decision statement** | **Under what licence is Odyssey's educational content published?** (Separate from the code licence) |
| **Why necessary** | Content cannot be contributed to or reused without one, and **a licence applied after publication cannot be applied retroactively to contributions already received** |
| **Options** | **(a)** CC BY-SA · **(b)** CC BY · **(c)** CC0 · **(d)** proprietary/all rights reserved · **(e)** code and content under one permissive licence |
| **Benefits and disadvantages** | **(a)** Keeps derivatives open; share-alike deters some commercial reuse. **(b)** Maximum reuse, no reciprocity. **(c)** Simplest, no attribution. **(d)** Maximum control, **inconsistent with inviting contributors** (`R18`, `Q-G8`). **(e)** One document to reason about; licences designed for code fit prose badly |
| **Cost and risk** | Low cost now, **rising monotonically.** `S16` found **two licence gaps in the dependency register** — the project is already carrying licence debt it has not cleared |
| **Dependencies** | Pairs with **`D-8`** |
| **Latest responsible point** | **Before the first unit is published or the first outside contribution is accepted** |
| **Recommendation** | **(a) CC BY-SA for content, kept separate from the code licence.** It matches a project whose premise is honesty about teaching, and it keeps improvements in the commons |
| **Consequences of postponing** | Contributions arrive with unclear rights, and clearing that later means contacting every contributor |

## `D-8` — Contributor agreement / CLA

| | |
|---|---|
| **Decision statement** | **Does Odyssey require a CLA or a Developer Certificate of Origin from contributors, or neither?** |
| **Why necessary** | **`R18` (contributor onboarding) is a named risk and `Q-G8` depends on strangers being able to contribute.** The terms must exist before the first one arrives |
| **Options** | **(a)** No agreement — inbound = outbound under the project licence. **(b)** DCO sign-off. **(c)** Full CLA with copyright assignment |
| **Benefits and disadvantages** | **(a)** Lowest friction, **weakest provenance.** **(b)** Light, standard, auditable, well understood in open source. **(c)** Strongest position, **a real deterrent for a project with no contributors yet** |
| **Cost and risk** | **(c)** actively works against `R18`. **(a)** leaves provenance unestablished in a project whose entire thesis is provenance — an irony worth naming |
| **Dependencies** | **`D-7`** |
| **Latest responsible point** | Before the first outside contribution |
| **Recommendation** | **(b) DCO.** Proportionate, standard, and consistent with a provenance-led project without deterring the contributors `Q-G8` needs |
| **Consequences of postponing** | The first contribution arrives under no agreement and sets the precedent by default |

## `D-9` — Data-retention statement

| | |
|---|---|
| **Decision statement** | **What does Odyssey tell a learner about where their work is kept, how long it survives, and what happens when it is lost?** |
| **Why necessary** | **Phase 1 changed what this statement can honestly say.** `S7` measured: `navigator.storage.persist()` is **denied silently**; IndexedDB and OPFS **die together**; `estimate()` under-reports usage by **~400×**; every loss mode reached **is detectable on next load** |
| **Options** | **(a)** Say nothing. **(b)** "Your work is saved" — **which Phase 1 showed is an overstatement.** **(c)** "Your work is saved **in this browser**, and the browser may remove it" + a detected-loss message + export. **(d)** (c) plus optional sync, which requires a backend |
| **Benefits and disadvantages** | **(c)** is the only option the measurements support. It is **less reassuring and true**, and it is the same principle as the refusal rule applied to storage. **(b)** is the industry default and is **a claim the product cannot keep** |
| **Cost and risk** | **(c)** requires export to exist in v0.1 — `14` §2 already concluded export is **justified by measurement, not caution** — and a loss-detection path on load. **`R15` (data loss) is mitigated by honesty, not by prevention**, because prevention is not available |
| **Dependencies** | **`D-4`.** Also `H-9`/`H-10`: **Safari eviction and quota exhaustion are untested**, so the statement is being written from incomplete knowledge of the worst case |
| **Latest responsible point** | **Before any learner session, including `H-3`** |
| **Recommendation** | **(c).** It is the only option consistent with the measurements and with the product's own thesis. **Write the first-run copy from `S7`'s findings rather than from convention** |
| **Consequences of postponing** | A learner loses work the product implied was safe — **the one failure that would discredit an honesty-led product most directly** |

## `D-10` — Internationalisation position

| | |
|---|---|
| **Decision statement** | **Is Odyssey English-only for v0.1, structurally ready for translation, or multilingual from the start?** |
| **Why necessary** | It constrains the authoring format, and **the format already exists** (`s5/FORMAT.md`, two authored units) |
| **Options** | **(a)** English-only, no structure. **(b)** English-only, **format designed to carry translations.** (c) Multilingual at v0.1 |
| **Benefits and disadvantages** | **(a)** Cheapest; retrofitting i18n into an authored corpus is expensive. **(b)** Small cost now, keeps the door open. **(c)** Multiplies the content volume problem `R6` already flags **with no validated cost figure** |
| **Cost and risk** | **(b)** costs a key-naming convention and a directory layout. **(c)** multiplies an unmeasured cost |
| **Dependencies** | Interacts with **`D-6`** (how many units) and `H-1` (what one costs) |
| **Latest responsible point** | **Before the corpus is authored**, not before Phase 2 |
| **Recommendation** | **(b).** With two units written, the retrofit cost is near zero today and grows with every unit |
| **Consequences of postponing** | Each authored unit raises the retrofit cost. **The decision is cheap now and never cheaper** |

## `D-11` — Git backup

| | |
|---|---|
| **Decision statement** | **Commit the Phase 0.5 and Phase 1 documentation, configure a remote or a local mirror, and verify the backup.** |
| **Why necessary** | **The repository's last commit is `a7bcada`, which contains Phase 0 only. There is no remote.** Everything produced since — the approved Phase 0.5 baseline and **all 26 Phase 1 documents, ~50,000 words** — exists **as untracked files on one disk** |
| **Options** | **(a)** Commit + private remote (GitHub/GitLab). **(b)** Commit + local mirror on separate physical media. **(c)** Commit only. **(d)** Nothing |
| **Benefits and disadvantages** | **(a)** Survives disk loss; the repository leaves the machine, which is itself a decision. **(b)** Survives disk loss, stays local — **and needs the media to actually be separate.** **(c)** Survives file deletion and editing mistakes, **not disk failure.** **(d)** One disk failure erases the entire research programme |
| **Cost and risk** | **~10 minutes.** The risk it removes is **total and irreversible**, and it is the **only item on this list of that character** |
| **Dependencies** | **None. `Q-9` repository hygiene is intact** — `00` §4 confirms no non-`.md`/`.pdf` file was added and all spike code lives outside the repository, so there is nothing to clean up first |
| **Latest responsible point** | **Today.** 2026-12-04 |
| **Recommendation** | **(a) or (b) — the owner's choice on whether the work leaves the machine. (c) is not sufficient and (d) is not defensible.** `17` item 11 has said this since Phase 1 closed |
| **Consequences of postponing** | **Nothing degrades gradually. It is intact until it is gone.** Every item in this package assumes the research still exists |
| **`[CONSTRAINT]`** | **Git state is the owner's to change.** No commit, push, remote or history change has been made, and none will be made without an explicit instruction. `27` §1.4 gives the exact commands, for the owner to run |

## `D-12` — The NFR revisions forced by measurement

| | |
|---|---|
| **Decision statement** | **`NFR-101` is ambiguous as written, and `NFR-102` and `NFR-103` fail against measurement. Approve the revisions, or hold the targets and let them constrain the engine choice.** |
| **Why necessary** | They were written `[UNVALIDATED]` **so that measurement could test them. Measurement tested them and two failed** |
| **Options** | **`NFR-101`:** split into `time-to-first-content` and `time-to-engine-ready`, each with a stated network condition — **`AC-Q-C14-5` already requires them measured separately, so the NFR is behind its own acceptance criterion.** **`NFR-102`:** **(a)** raise to ≈2.5 s for the executing path, keep ≤1.5 s for reading; **(b)** hold ≤1.5 s and treat it as an engine-selection criterion — **which `23` §1 shows PGlite cannot meet at any network speed.** **`NFR-103`:** same two shapes, against a measured 3,788 ms first visit / 2,296 ms warm |
| **Benefits and disadvantages** | **Revising** keeps the targets meaningful and **records that a measured target was moved** — which is honest only if the movement is visible. **Holding** keeps the bar and makes PGlite non-compliant by definition, **which is a legitimate way to decide `D-1`** |
| **Cost and risk** | **`R25` (commitment inflation) is the live risk here**: revising a target because it was missed is how a specification stops constraining anything. The counterweight: these were never commitments, they were **hypotheses labelled as such** |
| **Dependencies** | **`D-1`.** Revising the NFRs before choosing the engine would pre-decide the engine. **`P-1`** would show whether the gap is closable |
| **Latest responsible point** | **With `D-1`, not before it** |
| **Recommendation** | **Split `NFR-101` now** — it is ambiguous rather than failed, and the split is already mandated elsewhere. **Hold `NFR-102` and `NFR-103` unrevised until `D-1` is decided**, and let them do their job as engine-selection criteria. **If PGlite is then chosen, revise them explicitly and record that measurement moved them** |
| **Consequences of postponing** | **Gate 2 cannot close**, and the Phase 2 readiness assessment stays at its current count |

---

## What this package deliberately leaves undecided

| | |
|---|---|
| **All twelve** | **Nothing here has been chosen, approved or implemented.** Twelve recommendations are offered and twelve decisions remain open |
| **The six proposed investigations** | `P-1`…`P-6` in `23` §8 are **proposals.** None was run. Each needs separate authorisation |
| **The twelve human-validation items** | `H-1`…`H-12` in `24` are **unexecuted.** No participant has been recruited |
| **Phase 2** | **Not authorised, not requested here.** `27-roadmap-to-phase2.md` sets out what would have to be true |
