# `D-3` presented for decision — the `S15` conflict

| | |
|---|---|
| **Status** | **DECIDED 2026-12-05 — conditional deferral.** The decision is recorded normatively at `OWNER-DECISIONS-2026-12-05.md`. This document is preserved as the presentation that was put to the owner, including its recommendation, which the owner did **not** take |
| **Prepared** | 2026-12-05, from `docs/phase1/25-owner-decision-package.md` §`D-3`, `docs/phase1/24-human-validation-plan.md` §6 (`H-6`), `docs/phase1/17-owner-decision-sheet.md` §3, and the `Q-5`/`Q-8` records in `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md:248,251` |
| **What was decided** | **None of (a)–(d).** `Q-5` condition 5 **retained**; principle 11 **retained**; human educational review stays **mandatory**; **`S15` deferred** until two or three SQL-competent reviewers independent of authoring exist; efficacy recorded as **`UNVALIDATED`, not passed**; `RQ-25` stays an open obligation; preparation authorised and done |
| **Claude's recommendation in §5 below** | **Not taken.** §5 recommended (b)-now — dropping the condition explicitly. The owner refused to drop it, and the decision keeps the requirement while labelling the gap instead. The recommendation is left unedited below so the record shows what was advised and what was chosen |

## 1. What `D-3` means in plain language

Two of your own earlier decisions disagree, and the disagreement has never been settled.

- **`Q-5`** — you accepted OD-07 principles 11 and 12 "with conditions 1–5". **Condition 5 requires
  that educational review be *scheduled* as a real, measured activity**, not merely asserted.
- **`Q-8`** — you authorised 10 research spikes plus `S18`, held three and deferred three. **`S15`
  was not authorised.** `S15` is the one spike that would test whether educational review actually
  catches bad teaching.

So Odyssey currently claims human review as its defence against wrong explanations, while the
experiment that would show whether that defence works is unauthorised. **A control that has never
been tested is not a control.**

The concrete experiment, as already specified in `24-human-validation-plan.md` §6 under the name
**`H-6`**: plant three defects in reviewed content — one factually wrong row count, one subtly wrong
causal explanation, one pedagogically misleading ordering — give the content to 2–3 SQL-competent
reviewers who are **not** the author and who are **not** told anything was planted, and record what
each one catches and misses. Success criteria are declared **before** the defects are planted.
The plan is explicit that "the subtle one is the test" — the factually wrong number is easy.

## 2. Why the decision is required

| | |
|---|---|
| **Which risk** | `R14` — incorrect or misleading explanations reaching a learner |
| **What already mitigates it** | Content CI, which is real and which *worked*: `S5`'s CI caught an unsatisfiable exercise in the second unit ever authored, whose prose read perfectly |
| **Why that is not enough** | `04-s5-authoring.md` §4 is explicit that CI cannot judge whether an explanation is *pedagogically sound*. A query can be correct, produce the right rows, and be explained for the wrong reason. No machine catches that |
| **Why now** | Gate **`G-E`** — the educational-correctness gate — is open, and `docs/content/sql-review-pack.md` names `D-3` as the blocker on every item in its work list. Also, per doc 25: *"Testing the review process after authoring twelve units tests nothing useful"* — the latest responsible point is **before content production scales**, and SQL Studio is exactly that point |
| **A naming correction** | The brief and `docs/content/sql-review-pack.md` both attach this conflict to `Q-G9`/`Q-G8`. In `docs/phase0.5/15-professional-first-release-standard.md` §3, **`Q-G9` is "engines independently testable without the UI; content CI green"** and **`Q-G8`** is the stranger-authoring test. The decision at issue is the owner decision **`Q-8`** (which spikes were authorised) against **`Q-5`** condition 5 — not a `Q-G*` criterion. The gate it holds open is **`G-E`** |
| **The contradiction itself** | `17-owner-decision-sheet.md` §3 states it bluntly: `Q-5` and `Q-8` cannot both stand |

## 3. The options

The repository records the options in two places and they are **not identical** — doc 25 lists three,
doc 17 lists four. Both are reproduced; the difference is doc 17's option D.

| | Option | What it commits you to |
|---|---|---|
| **(a)** | **Authorise `S15` (= `H-6`) as specified** | Planted errors, 2–3 independent SQL-competent reviewers, blind |
| **(b)** | **Formally drop `Q-5` condition 5** | Record that review happens but its efficacy is **unmeasured**. Gate `G-E` stays a *process* gate, not an *efficacy* gate |
| **(c)** | **Narrow `S15`** | One reviewer, one planted error class |
| **(d)** | **Leave the conflict open** | The status quo |

## 4. Consequences of each option

| Option | Benefit | Cost and what it leaves untrue |
|---|---|---|
| **(a)** | Measures the only non-machine control for the dangerous class — correct output, wrong reason. Satisfies `Q-5` condition 5 as written, and lets `Q-G9` close on evidence | ~6 hours of reviewer time, and it needs **two or three real people with SQL competence who did not write the content**. Until they exist, `Q-G9` stays open and SQL Studio cannot be called complete |
| **(b)** | Cheapest, and honest in the sense that it stops claiming something untested. Unblocks `Q-G9` to close as *process satisfied* rather than *efficacy demonstrated* | `R14` keeps its current severity resting on an assumption nobody has tested. Phase 1 showed this risk class is **real and invisible to review** — the unit-12 defect read perfectly to a human |
| **(c)** | Cheap and needs only one person | Statistically under-powered: one reviewer missing one error tells you close to nothing. You pay for a study and do not get an answer |
| **(d)** | None | Doc 17: *"this is the only option with no argument for it."* The register carries a visible, unresolved self-contradiction into content production |

**A variant worth naming, because the two documents disagree on it:** doc 25 recommends **(a), scoped
tightly**. Doc 17 recommends **(b) now, (c)/a-real-reviewer later** — drop the condition explicitly
rather than leave it unmet, and run the real study when a domain-expert contributor exists who is not
the author. Doc 17's objection to (a) run by you alone is that it would measure *the maintainer's own
detection rate on defects the maintainer planted*, which cannot separate "the checklist works" from
"I remember what I hid".

## 5. Claude's recommendation

**(b) now, then (a) when independent reviewers exist** — doc 17's position, not doc 25's.

Reason: (a) is the right experiment, but it is **not runnable today**, because its own plan requires
reviewers independent of authoring and there are none. Authorising (a) now does not produce evidence;
it produces a second blocked item. Choosing (b) explicitly converts an unresolved contradiction into
a stated, honest limitation — "educational-review efficacy is unmeasured" — which is a claim Odyssey
can actually stand behind, and which is consistent with the provenance thesis. Then run (a) properly,
once, with real independent reviewers, before the curriculum grows past the SQL units.

**(c) is the option to avoid.** It costs real reviewer time and buys a result too weak to act on.

## 6. What proceeds without this decision

| Work | Blocked by `D-3`? |
|---|---|
| Everything in `docs/content/sql-review-pack.md`'s work list | **Yes.** The pack itself records `D-3` as blocking all six items |
| Closing gate `G-E` as an *efficacy* gate, and therefore declaring educational correctness demonstrated | **Yes** |
| Lesson review marks (every lesson stays `unreviewed`) | **Yes** |
| Correcting defects already found by machine or by inspection | **No** — four were found and corrected during implementation |
| `§5` technical-validation gap closure (warm cache, cancellation, regeneration, self-hosting sizes) | **No** |
| `§6` acceptance matrix, with `Q-G9` classified as open | **No** |
| Data Structures Studio implementation | **No** for the engine and visualisation work; **yes** for *its* content review, which inherits whatever `D-3` decides |

## 7. What this document does not do

It did not choose. `D-3` was recorded as open in `docs/phase1/25-owner-decision-package.md` and
`docs/phase1/27-roadmap-to-phase2.md` — **not** in
`docs/phase0.5-owner-review/08-owner-action-register.md`, whose own `D-3` is an unrelated item
about reconciling Phase 0's success metrics with the competency model. An earlier draft of this
line cited that register in error.

The choice was made on 2026-12-05 and is recorded at `OWNER-DECISIONS-2026-12-05.md`.
