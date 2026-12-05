# Human-validation execution plan

| | |
|---|---|
| **Purpose** | Name every remaining research question that **cannot be answered by a machine in this environment**, and give each one an executable plan |
| **Why it exists** | Phase 1 answered what could be measured locally. **What is left is almost entirely people and devices** — and an unexecuted human study is the easiest thing in a research programme to describe and never do |
| **Status of every item below** | **NOT EXECUTED.** No participant has been recruited, no session has been run, no device has been borrowed |
| **Prohibition this document observes** | **No simulated study is reported as a substitute, and no result is estimated.** Where a figure would be needed, the cell says what would produce it |
| **Written** | 2026-12-04 |

`[CONSTRAINT]` **A model cannot stand in for a learner, a reviewer, a stranger, a screen-reader user
or a phone.** Phase 1 proved this twice without meaning to: `S5`'s authoring "cost" of 66 seconds is
worthless as a human estimate and is fenced off as such, and `S5`'s content CI caught a lesson that
taught something **no learner could observe** — a defect invisible to the author and to review, found
only by execution against reality. **The items below are where reality is a person.**

---

## 1. The inventory

| | Item | Blocks | Participants needed | Effort | Lead time |
|---|---|---|---|---|---|
| **`H-1`** | **Authoring cost measurement** | `R6`, gate: content volume | **1** — any literate adult who can follow a format document | **~2 h of their time** | Days |
| **`H-2`** | **Stranger authoring test** (`Q-G8`) | `Q-G8`, `R18`, gate G-? | **1** — must **not** have seen the format before | ~3 h | Days |
| **`H-3`** | **Premise validation** (`S2`) | `R25`, the product premise, `RQ-24` adjacent | **5–8 beginner learners** | ~1 h each + analysis | **Weeks** |
| **`H-4`** | **The refusal question** (part of `S2`, separable) | `R3` residual, `FR-315` | **5–8** — same cohort as `H-3` | ~15 min inside `H-3` | With `H-3` |
| **`H-5`** | **Reader trial** (`RQ-24`, progressive disclosure) | `RQ-24` | **2 readers** | ~45 min each | Days |
| **`H-6`** | **Educational review with planted errors** (`S15`) | `R14`'s human control, `Q-5` conflict | **2–3 reviewers with SQL competence** | ~2 h each | Weeks |
| **`H-7`** | **Screen-reader testing** (`S11` adjacent) | `AC-MVP-23`, WCAG AA | **1 AT user** ideally; **1 sighted tester with NVDA** as a floor | ~2 h | Days–weeks |
| **`H-8`** | **Real mid-range Android device** | `Q-G5`, `NFR-101`'s "mid-range" clause | **0 participants, 1 device** | ~1 h | Days |
| **`H-9`** | **iOS / Safari storage eviction** | `RQ-20`, `R15` | **0 participants, 1 iPhone or iPad** | ~2 h + a waiting period | **Weeks** (eviction is not promptable) |
| **`H-10`** | **Quota exhaustion** | `RQ-05`, `R15` | **0 participants** — but a real environment | ~2 h | Days |
| **`H-11`** | **Mid-range laptop baseline** | `NFR-101` | **0 participants, 1 laptop** | ~1 h | Days |
| **`H-12`** | **Independent review of the Phase 1 record** | The audit's own limitation 1 | **1 reviewer** not involved in Phase 1 | ~4 h | Days |

**Four of these are `S2`, `S5`'s reader trial, `S11` and `Q-G8` — the four participant-dependent items
Phase 1 recorded as "none started". They are still none started.** `H-3`, `H-6` and parts of `H-7`
additionally require authorisations the owner has not granted (`S2`, `S15`, `S11` are all held).

---

## 2. `H-1` — Authoring cost measurement

| | |
|---|---|
| **Research question** | `RQ-07`'s second half: **what does a unit really cost to write?** |
| **Why a machine cannot answer it** | `S5` produced two units in **66 seconds of wall clock**, and that figure measures nothing about human work — not the research, not the pedagogical judgement, not the rewriting, not the fatigue at unit 9 of 12. **`R6` exists because human estimates are optimistic, and only a human can falsify a human estimate** |
| **Participants** | **One.** A literate adult, **not** a SQL expert — the hypothesis under test is that a non-programmer can author. If a SQL-competent person is the only one available, record that and treat the result as a **lower bound** |
| **Preparation** | `s5/FORMAT.md` and the two existing units as worked examples; a target topic chosen from the `Q-11` curriculum **they have not studied**; a dataset already loaded; a timer; a written instruction to record interruptions separately |
| **Method** | They author **one** unit end to end: objectives, prerequisites, explanation, named misconceptions, a prediction section, an exercise with hints, `on_failure` text. **They run the content CI themselves** and fix what it rejects. Wall-clock time recorded in phases: reading the format · drafting · CI iteration · second-pass rewrite |
| **Success criteria** | **There is no pass mark — this is a measurement, not a test.** The result is a number with phases. The decision it serves: **is Doc 07's 4–8 h per unit right, optimistic, or pessimistic?** |
| **Falsification** | Doc 07's estimate is falsified if the measured time falls outside 4–8 h in either direction. **A result of 2 h falsifies it just as much as 20 h** |
| **Evidence to capture** | The phase timings; the number of CI failures and what each was; the authored unit itself; **their verbatim complaints about the format** — which are `Q-G8` data arriving early |
| **Dependencies** | None. **This is executable today** |
| **Why it is first** | **One hour of one person's time closes the only hard gate failure that no amount of machine work can touch.** `00` §7 already names it the highest-value unexecuted hour in the programme |

## 3. `H-2` — Stranger authoring test (`Q-G8`)

| | |
|---|---|
| **Research question** | Can someone who has never seen the format author a correct unit from the documentation alone? |
| **Why a machine cannot answer it** | `S5` §7 records the disqualifying problem: **the format was authored by the same agent that then authored against it.** A format is easy to use an hour after you wrote it. **The test is not whether a unit can be produced; it is whether the documentation is sufficient** |
| **Participants** | **One, and they must be uncontaminated** — no prior exposure to `FORMAT.md`, no conversation about it, no walkthrough. **If they ask a question, the answer is "the documentation is what you have"**, and the question is itself the finding |
| **Preparation** | The format document, the examples, a topic, a dataset, and **a written channel for questions that is logged and not answered** |
| **Method** | Unassisted authoring. **Every question they ask, every wrong guess, every place they stop — recorded.** Content CI run at the end, not during, so the first-pass defect rate is visible |
| **Success criteria** | `Q-G8` passes if the unit is **CI-green and educationally coherent** without assistance. **It fails on any question that had to be answered for them to proceed** — that question is a gap in the documentation, which is what `Q-G8` measures |
| **Evidence** | The question log · first-pass CI results · the unit · time taken · the points where they stopped |
| **Dependencies** | Ideally runs **after `H-1`**, with `H-1`'s complaints already fixed. Running it on an unrevised format wastes a scarce uncontaminated participant |
| **`[CONSTRAINT]`** | **This participant is single-use.** Once someone has seen the format they can never take this test again. **Do not spend them on a draft** |

## 4. `H-3` / `H-4` — Premise validation and the refusal question (`S2`, held)

| | |
|---|---|
| **Status** | **`S2` is not authorised.** This is preparation, not execution, and it changes nothing about the authorisation |
| **Research question** | `H-3`: do beginner learners actually hold the misconceptions the curriculum is built to correct, and does prediction-locking change what they learn? `H-4`: **does a refusal read as honesty or as a broken feature?** |
| **Why a machine cannot answer it** | `14` §1 states the position plainly: **the product premise is not validated.** Every Phase 1 result is about whether the thing can be built. **Nothing Phase 1 did touches whether it teaches**, and `S4`'s refusal rule — the product's differentiator — **has never been seen by a learner** |
| **Participants** | **5–8 beginners.** Definition to fix before recruiting: has written **no** SQL, or has written SQL but cannot predict a `LEFT JOIN` fan-out. **The second definition is the useful one** and it needs a screening question, not a self-assessment |
| **Preparation** | A screening question with a known answer · the two authored units · a prediction-locking interface (**which does not exist — this depends on Phase 2 building one, or on a paper prototype**) · a protocol approved in advance · a consent form covering recording and retention — **which engages the data-retention decision (`17` item 1) before any session runs** |
| **Method** | Think-aloud, one participant at a time. Pre-test on the `u12` fan-out misconception → one unit with prediction locking → post-test. **`H-4` sits inside the session:** they reach a query where the engine did not take the step the lesson describes, the interface says *"we cannot show you this step, because the engine did not take it"*, **and the facilitator asks nothing until they speak** |
| **Success criteria** | `H-3`: the misconception is present in **at least 4 of 6** pre-tests, or the curriculum's premise is wrong. `H-4`: **a majority read the refusal as the system being careful rather than broken.** Stated before recruiting, not after |
| **Falsification** | **If beginners do not hold the fan-out misconception, the terminal unit of the `Q-11` curriculum is teaching a non-problem.** That is the result most worth knowing and the one the programme is least set up to hear |
| **Evidence** | Pre/post answers · session recordings (subject to retention) · verbatim reactions to the refusal · the facilitator's log of where they got stuck |
| **Dependencies** | **`S2` authorisation · a retention decision · something to put in front of them.** `H-4` can run on **paper** with a static screenshot, which removes the Phase 2 dependency and is the cheapest route to the single most product-defining answer available |

## 5. `H-5` — Reader trial (`RQ-24`, held)

| | |
|---|---|
| **Research question** | Is the progressive-disclosure density right — how much is shown before the learner asks for more? |
| **Participants** | **2 readers.** Phase 0.5 specified two; that is enough to find a density that is obviously wrong and not enough to tune one |
| **Preparation** | The two authored units rendered as the learner would see them — **which Phase 1 did not build.** A static rendering is sufficient |
| **Method** | Read aloud, marking every point where they wanted more detail and every point where they skipped |
| **Success criteria** | **Diagnostic, not pass/fail.** The useful output is a list of places both readers behaved the same way |
| **Evidence** | Annotated units · skip and expand points · time per section |
| **Dependencies** | A rendering · `S5` reader-trial authorisation |

## 6. `H-6` — Educational review with planted errors (`S15`, unauthorised)

> **STATUS CHANGED 2026-12-05 — `S15` is now CONDITIONALLY AUTHORISED, deferred on reviewer
> availability.** The heading's "unauthorised" is preserved because this document is a Phase 1
> record and is not rewritten; it is no longer the current status. The owner retained `Q-5`
> condition 5, kept human review mandatory, deferred execution until **two or three
> SQL-competent reviewers independent of authoring** exist, and required the efficacy of the
> review process to be recorded as `UNVALIDATED`. **Preparation is authorised and has been
> done** — the protocol, reviewer criteria, planted-error methodology, pre-registered
> thresholds and recording instrument are at `../content/sql-review-pack.md` §§7–9. Normative
> record: `../decisions/OWNER-DECISIONS-2026-12-05.md`.

| | |
|---|---|
| **Status** | **`S15` is not authorised, and `Q-5` requires scheduled educational review. The conflict is live and unresolved** (`17` item 3). This plan does not resolve it |
| **Research question** | `RQ-25`: **does educational review actually catch errors?** `R14`'s human control is entirely unmeasured |
| **Why a machine cannot answer it** | `S5`'s content CI caught a real educational defect and **the `[CONSTRAINT]` in `04` §4 is explicit about its ceiling**: CI checks claims that are mechanically checkable against a dataset. It cannot check whether an explanation is pedagogically sound, or whether the named misconceptions are the ones learners hold. **The planted-error study measures the only other control that exists** |
| **Participants** | **2–3 reviewers with SQL competence**, independent of authoring |
| **Preparation** | A unit with **known errors planted at graded severity** — one factually wrong row count, one subtly wrong causal explanation (correct output, wrong reason), one pedagogically misleading ordering. **The subtle one is the test;** the row count is a control that CI would also catch |
| **Method** | Blind review against a review checklist. **They are not told errors were planted.** Catch rate per severity class |
| **Success criteria** | Declared **before** planting: if the subtle causal error is missed by all reviewers, **human review is not a control for `R14`'s most dangerous class** and the mitigation strategy must change |
| **Evidence** | Per-reviewer catch/miss per planted error · time taken · what they flagged that was **not** planted (false positives matter) |
| **Dependencies** | **`S15` authorisation, or the `Q-5` conflict resolved the other way** |

## 7. `H-7` — Screen-reader testing

| | |
|---|---|
| **Research question** | Does the editor and the execution result announce usefully? `AC-MVP-23` requires WCAG AA |
| **Why Phase 1 could not do it** | **NVDA and VoiceOver are not scriptable on this machine**, and Playwright's `page.accessibility` API is **removed in the installed version** — so even a tree snapshot was unavailable. `05` §6 records both. **An accessibility-tree role is not a screen-reader experience** |
| **Participants** | **One screen-reader user** is the right answer. **One sighted tester with NVDA is the floor** — it finds the gross failures (unlabelled controls, unannounced results) and misses everything about whether the experience is usable |
| **Preparation** | A rendered editor with a result panel; NVDA on Windows and VoiceOver on macOS/iOS; a task list (enter a query, run it, read the result, reach an error) |
| **Method** | Task completion with the screen off for the sighted tester. Record what is announced at each step, what is silent, and what is announced misleadingly |
| **Success criteria** | Every task completable; **execution results announced without the user hunting for them**; errors announced with their position. **CodeMirror's missing accessible name is a known defect to fix before testing, not to discover during it** |
| **Evidence** | Per-task transcript of announcements · failures · the tester's own account |
| **Dependencies** | A rendered interface (Phase 2) · `S11` authorisation for the visualisation half |

## 8. `H-8` / `H-11` — Real devices

| | |
|---|---|
| **Research question** | `H-8`: how does the product behave on a real mid-range Android phone? `H-11`: what does "mid-range laptop" in `NFR-101` actually mean? |
| **Why Phase 1 could not do it** | **Every figure in the programme comes from one developer laptop with an SSD**, and `20` §1 records that "mid-range laptop" was **not tested**. Chromium's device emulation resizes a viewport; **it does not emulate a slower CPU's WASM compile time**, which is precisely what Blocker 1 is about |
| **Participants** | **None. Two devices** — one mid-range Android phone, one mid-range laptop |
| **Preparation** | The spike server reachable on the local network; `web/cm-mobile.html` (which has the viewport meta tag the first run was missing); a stopwatch or the page's own `performance` marks |
| **Method** | Cold load timed; engine-ready timed; **soft keyboard exercised** — does it cover the editor, does the caret stay visible, can the Run button be reached while it is open; tap targets checked against 44 px; the 13 px default font read by a human on a real screen |
| **Success criteria** | **Measurement, with one hard check:** if the soft keyboard makes the Run button unreachable, that is a functional failure, not a styling note |
| **Evidence** | Timings per device · screenshots with the keyboard open · the device's actual model and Android/Chrome version **recorded, because "mid-range" is meaningless without it** |
| **Dependencies** | **None but the devices. `H-8` is the cheapest item on this list with a hard gate attached** (`Q-G5`) |

## 9. `H-9` / `H-10` — Storage durability on hardware Phase 1 did not have

| | |
|---|---|
| **Research question** | `H-9`: does iOS/Safari evict the learner's work, and is the loss detectable? `H-10`: what happens when the quota is actually full? |
| **Why Phase 1 could not do it** | `S7` measured what it could: **`navigator.storage.persist()` is denied silently**, IndexedDB and OPFS **die together**, every loss mode reached is **detectable on next load**, and `estimate()` **under-reports usage by ~400×**. Two things it could not reach: **Safari is not on this machine**, and **CDP's `Storage.overrideQuotaForOrigin` had no observable effect**, so the quota was never exhausted. `06` records quota exhaustion as **untested**, not as passing |
| **Participants** | **None. One Apple device; and for `H-10`, an environment where the quota can genuinely be filled** |
| **Preparation** | A page that writes a known, verifiable dataset to IndexedDB and OPFS and reports what it finds on load |
| **Method** | `H-9`: write, confirm, **leave the device for the eviction window Safari actually uses** (7 days of non-use is the documented behaviour to verify, not assume), return, reload, record what survived and whether the loss was detected. `H-10`: write in a loop until a write fails; record **what the failure looks like** — exception, silent truncation, or partial write |
| **Success criteria** | **Loss is permitted. Undetected loss is not.** The product's honest-first-run copy depends on being able to say *"your work was removed by the browser"* rather than showing an empty workspace |
| **Evidence** | What survived · the exact error or absence · whether the detection path fired |
| **Dependencies** | **`H-9` has a multi-day waiting period that cannot be compressed.** If it is going to run, it should start early and run in the background |

## 10. `H-12` — Independent review of the Phase 1 record

| | |
|---|---|
| **Research question** | Is the Phase 1 research record sound to someone who did not produce it? |
| **Why a machine cannot answer it** | `22-independent-audit.md` §4 states it against itself: **the audit was performed by the agent that produced the work.** It recomputed every figure and re-tallied every count — and the one material finding it missed by that method (`A10`, a gate closed over an unexplained 9.47 MB) **surfaced only when a different document asked a different question.** Re-checking numbers does not find a missing question |
| **Participants** | **One reviewer with enough SQL and web platform knowledge to read the evidence**, uninvolved in Phase 1 |
| **Preparation** | The repository, the spike workspace, and `15` §5.2–5.3a's reproduction instructions — **which name 21 scripts, all verified present** |
| **Method** | Reproduce **two** spikes of their choosing from the instructions alone. Then read `19` and `22` and attack them |
| **Success criteria** | **Two spikes reproduce without the author's help** — which is `S17`'s reproducibility claim tested on a human rather than asserted. Any figure they cannot trace to evidence is a finding |
| **Evidence** | Their reproduction attempt, including what the instructions failed to say · their findings list |
| **Dependencies** | None. **Executable today, and it is the only check on everything above it** |

---

## 11. Sequencing — what to do with the people available

**Three groups, by what they need:**

| Group | Items | Needs | Start |
|---|---|---|---|
| **Executable now, no authorisation needed** | `H-1`, `H-2`, `H-8`, `H-11`, `H-12` | One adult, two devices, one reviewer | **Immediately** |
| **Long lead, start the clock early** | `H-9` (multi-day eviction window), `H-3` recruitment | An Apple device; beginner recruitment | **As soon as authorised** |
| **Authorisation-blocked** | `H-3`, `H-4`, `H-5`, `H-6`, `H-7` (its `S11` half) | `S2`, `S5` reader trial, `S15`, `S11` | On the owner's decision |

`[CONSTRAINT]` **`H-4` is separable from `H-3` and runs on paper.** Of everything on this list, the
cheapest route to the most product-defining answer is **showing five people a static screenshot of a
refusal and asking what they think it means.** It needs no interface, no engine, no recruitment
pipeline and no Phase 2 — and it tests the product's central claim. **It is listed inside `S2` and
`S2` is held**, which is the owner's call to make; it is worth knowing it costs an afternoon.

## 12. What cannot be substituted, stated so it is not attempted later

| Temptation | Why it fails |
|---|---|
| A model role-playing a beginner | **Models do not hold misconceptions; they reproduce descriptions of them.** A model asked to behave like a confused learner produces a plausible confusion, not a real one, and `H-3` is specifically about which confusions are real |
| A model authoring a unit as the "stranger" test | `H-2` measures **whether the documentation is sufficient.** A model trained on a million format documents infers around gaps a person would fall into. **This would produce a pass that means nothing** |
| Emulated devices for `H-8` | Device emulation resizes viewports. **It does not emulate CPU-bound WASM compilation**, which is the entire subject of Blocker 1 |
| Reasoning about Safari's eviction from documentation | `S7` established by measurement that `persist()` is **denied silently** — documented behaviour and observed behaviour already diverged once |
| Treating `S5`'s 66 seconds as a cost figure | `04` §6 fences it off, and this plan restates the fence: **reporting it against `R6` would be the single most misleading number the programme could produce** |
| **This agent auditing its own work again** | `22` §4 and `H-12`. **It has now been done, and its limits are on the record** |
