# ADR-0014 — Assessment and progress

| | |
|---|---|
| **Status** | Proposed |
| **Date** | 2026-12-05 |
| **Packages** | `@odyssey/curriculum`, `@odyssey/progress` |

## Context

A learning platform has to decide what it is willing to claim about a learner's answer. The easy
path is to mark everything: compare a written query against an answer key, score free text by
keyword, and show one completion percentage.

Odyssey cannot take that path without contradicting itself. The product refuses to draw an
execution stage it has no evidence for; marking a query it never ran would be the same lie in a
different place.

## Decision

**Four exercise kinds, and Odyssey marks only two of them.**

| Kind | Marked by | Why |
|---|---|---|
| `choice` | Odyssey | The right option is a fact about the material |
| `predict` | Odyssey | The expected value carries its own provenance, and the learner is shown it |
| `write-query` | **Nothing, yet** | The only honest check is execution, and D-1 is open |
| `explain` | **The learner** | Odyssey does not grade writing and does not pretend to |

`needs-engine` and `self-check` are first-class outcomes of `check()`, not error paths.

**A wrong answer gets a specific reason.** A `choice` exercise carries `wrongFeedback` per
option; a `predict` exercise says which way the learner is wrong and by how much. A generic "try
again" teaches nothing.

**Hints are pulled, not pushed.** They are revealed one at a time, only when asked for, and the
count is persisted so returning to a lesson does not lose them.

**Settled is not the same as verified.** `ExerciseProgress.settled` means the learner is done
with an exercise. `lessonCompletion()` returns `settled`, `total` **and** `verified` separately,
so a lesson finished with self-marked answers is never reported as if Odyssey had checked it.
An attempt whose result was `needs-engine` never settles anything, however many times it is made.

**Progress is a pure reduction over events** (`reduce(progress, event)`), which makes the whole
history testable without a browser, and keeps every attempt — including the wrong ones — in
`history()`.

**The route is in the URL.** `#/sql/sql-02-where`. Before this, a reload returned the learner to
the front page while their progress survived in storage: a quiet mismatch between what was kept
and what was shown. Lessons are now linkable as a side effect.

## Consequences

- Completion can stall at "settled but not verified" for lessons containing `write-query`
  exercises. That is the correct report of the real situation, and it will resolve when D-1 does.
- A learner can mark their own `explain` answer generously. The attempt record says `self-marked`,
  so the distinction survives into any later analysis.
- Content authors must supply `wrongFeedback` for every wrong option. This is deliberate friction.

## Alternatives considered

**Grade `write-query` by normalising and comparing SQL text.** Rejected. There is more than one
correct query for every goal in the curriculum, so the check would be wrong in both directions,
and it would assert a result no engine produced.

**Score `explain` answers by keyword overlap.** Rejected for the same reason: it produces a number
that looks like a judgement and is not one.

**One completion percentage.** Rejected. It would blend what Odyssey verified with what the
learner asserted, which is precisely the distinction the product exists to maintain.

## Evidence still needed

- No human has worked through the curriculum (`H-1` remains open). Pedagogical quality is
  **unverified**; what is verified is that the mechanics behave as specified.
- `Q-G9` requires human review before release. Every lesson currently reports
  `not reviewed yet` on the page.

## Review condition

~~Revisit when D-1 is decided~~ — **done, 5 December 2026.**

`[FOLLOWED UP]` D-1 was decided ([ADR-0007](ADR-0007-sql-execution-engine.md)) and this
condition is now met. `write-query` is marked by **execution**: `verifyWriteQuery` runs the
learner's query and a reference query against the same real PostgreSQL over the same
deterministic dataset and compares the result sets, so a learner who reaches the right rows by
a different route passes. `referenceSql` is a **required** field on the type, which makes an
unverifiable query-writing exercise impossible to author.

`needs-engine` survives as an outcome and now means what the condition asked: it appears when
the engine is not running, not as a standing excuse. The settled-versus-verified distinction is
unchanged and is now load-bearing — a passed `write-query` is **verified**, while a
self-marked `explain` is only **settled**.

`[UNCHANGED]` The evidence note above stands. No human has worked through the curriculum,
`Q-G9` is still the release gate, and every lesson still reports `not reviewed yet` on the
page. `docs/content/sql-review-pack.md` prepares `H-6`; it does not perform it.
