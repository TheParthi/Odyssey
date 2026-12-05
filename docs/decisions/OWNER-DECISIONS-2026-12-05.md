# Owner Decisions — 2026-12-05

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Decided by** | Project owner |
| **Decisions** | `D-3` — the `S15` conflict (`Q-5` condition 5 versus `Q-8`) |
| **Source of the question** | `../phase1/25-owner-decision-package.md` §`D-3`, `../phase1/17-owner-decision-sheet.md` §3, and the presentation prepared for this decision at `D-3-PRESENTATION.md` |
| **Status** | **Normative.** Where another document disagrees with this record, **this record governs** and the document is wrong |
| **Does not do** | It does **not** repeal `Q-5`. It does **not** repeal principle 11. It does **not** authorise `S15` to run now. It does **not** approve any lesson |

---

## 1. The decision, as the owner gave it

> I do **NOT** approve permanently dropping the requirement to validate the effectiveness of
> Odyssey's educational review process.
>
> 1. Retain **P11** — educational correctness is verified, not assumed.
> 2. Keep human educational review **mandatory** before educational content is considered
>    reviewed or approved for release.
> 3. **Defer `S15` temporarily** because the required independent SQL-competent reviewers are not
>    currently available.
> 4. Record the effectiveness of the review process as **UNVALIDATED, not passed.**
> 5. Keep **`RQ-25`/`S15`** as an outstanding research obligation.
> 6. **Prepare** the experiment, reviewer criteria, planted-error methodology and measurement
>    framework in advance.
> 7. When independent reviewers become available, **execute `S15` and report the actual findings.**
> 8. **Do not claim** that the review checklist is effective until sufficient evidence supports
>    that claim.
>
> Update the decision register and affected documents consistently. Preserve the original `Q-5`
> approval and document this as a **conditional deferral, not a permanent deletion** of the
> requirement.
>
> Continue all independent SQL acceptance work without waiting for `S15`.
>
> Do not mark educational validation complete merely because the automated tests pass.

## 2. What this is, in the terms the decision package used

`25-owner-decision-package.md` offered three options and `17-owner-decision-sheet.md` offered four.
**The owner chose none of them.** The decision is a fifth position, and it is the one neither
document wrote down:

| The options as presented | Why the owner's decision is not that option |
|---|---|
| **(a)** Authorise `S15` now | `S15` is **deferred**, not authorised. The reviewers it requires do not exist yet |
| **(b)** Drop `Q-5` condition 5 | **Explicitly refused.** The requirement is retained in full |
| **(c)** Narrow `S15` to one reviewer and one error class | Not chosen. The experiment keeps its designed power |
| **(d)** Leave the conflict open | Not chosen. The conflict is **resolved**; what remains is a scheduled obligation, not a contradiction |

**The conflict is therefore closed, and it closed without weakening anything.** `Q-5` condition 5
stands. `Q-8`'s non-authorisation of `S15` stands *as of that date* and is superseded by a
**conditional authorisation**: `S15` runs when independent reviewers exist, and not before.

## 3. Conditional deferral — the exact condition

| | |
|---|---|
| **Deferred** | Execution of `S15` / `H-6` — the planted-error study |
| **Condition for execution** | **Two or three reviewers with real SQL competence who did not author the content.** Not one. Not the maintainer |
| **Who may satisfy it** | Anyone meeting `§5`'s reviewer criteria. The owner is not one of them for content the owner authored |
| **Not deferred** | Human educational review itself, which stays **mandatory** before any lesson is marked reviewed |
| **Not deferred** | Preparation: reviewer criteria, planted-error methodology, pre-registered thresholds, recording instrument, debrief script |
| **Expiry** | None. A deferral with a date nobody can honour is a lie with a calendar on it. It expires when the condition is met |

## 4. What must now be stated, and never otherwise

| Claim | Permitted? |
|---|---|
| "Every figure in the curriculum is re-measured against the real engine." | **Yes** — `answer-keys.test.ts` does exactly that, and it is a claim about numbers |
| "The curriculum has been educationally reviewed." | **No.** No lesson has been reviewed. Every lesson keeps its `not reviewed yet` line |
| "The review checklist catches educational defects." | **No, and not until `S15` produces evidence.** Decision item 8 |
| "Educational-review efficacy is unvalidated." | **Yes. This is the required wording** — `UNVALIDATED`, not `passed`, not `pending`, not `assumed to work` |
| "The automated tests pass, therefore the content is educationally correct." | **No.** Decision's closing line, and `04-s5-authoring.md` §4 on why no machine check can judge pedagogy |

## 5. Consequences recorded against the artefacts they change

| Artefact | Consequence |
|---|---|
| **Gate `G-E`** | Remains a **process gate, not an efficacy gate** — the same character option (b) would have produced, but reached without repealing anything, and **reversible**: `G-E` becomes an efficacy gate the moment `S15` reports |
| **Risk `R14`** (incorrect explanations) | Severity **unchanged**. Mitigations: content CI (**measured effective once**, `S5`) plus human review (**efficacy `UNVALIDATED`**). The second is now explicitly labelled, which is the point of the decision |
| **`RQ-25`** | **Open research obligation.** Not withdrawn, not answered |
| **`S15`** | **Conditionally authorised**, deferred on reviewer availability. Preparation authorised and in progress |
| **`Q-G9`** | Untouched. It was never the right identifier for this conflict — it is engine testability and content CI |
| **SQL Studio acceptance** | `G-E` stays **open** until human review of each lesson happens. Acceptance work on the other nine criteria **continues**, per the decision's own instruction |

## 6. Traceability

| | |
|---|---|
| `Q-5` original approval | `../phase0.5-owner-review/09-comprehensive-owner-review-record.md:248` — *"(a) Accept both with conditions 1–5"*. **Preserved, unedited** |
| `Q-8` original decision | Same file, line 251 — *"10 READY spikes + `S18`; hold 3; defer 3"*. **Preserved, unedited** |
| The conflict as first recorded | `../phase1/17-owner-decision-sheet.md` §3. **Preserved**, with a resolution pointer added |
| The decision package's `D-3` row | `../phase1/25-owner-decision-package.md`. **Preserved**, with a resolution pointer added |
| `H-6`'s definition | `../phase1/24-human-validation-plan.md` §6. **Preserved**, with a resolution pointer added |
| The presentation this answers | `D-3-PRESENTATION.md`, now marked decided |
| The prepared experiment | `../content/sql-review-pack.md` §§7–9 |

`[CONSTRAINT]` Nothing in `docs/phase0/` was modified. Nothing in `docs/phase0.5/` or
`docs/phase0.5-owner-review/` had text removed or altered; the only changes anywhere in Phase 0.5
and Phase 1 are **appended resolution pointers** that name this record.
