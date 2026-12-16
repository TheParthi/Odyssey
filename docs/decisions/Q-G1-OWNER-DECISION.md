# `Q-G1` — the three options, for the owner to choose between

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Decision package. Nothing applied. No option chosen on the owner's behalf.** |
| **Reads with** | `Q-G1-CITATION-CORRECTION.md` — the evidence that the citation is broken. This document is the decision, not the investigation |
| **What is being decided** | How to word `Q-G1`, whose current text cites a section that does not exist |
| **What is NOT being decided** | Whether the substantive requirement stands. It does, under every option |

---

## 0. The problem in three sentences

`Q-G1`, adopted verbatim by owner decision `Q-10`, requires *"all ten of Doc 08 §2.3's steps
demonstrably work end to end for ≥ 3 concepts, not just a single filtering query"*.
**`docs/phase0.5/08-ux-and-interaction.md` has no §2.3, has never had one in any committed revision,
and no ten-step list exists anywhere in the baseline.** The criterion therefore cannot be checked as
written — not because the work is missing, but because the yardstick points at nothing.

The substantive clause — **≥ 3 concepts, end to end, not just filtering** — is already met: three
concepts have engine-verified `write-query` exercises (`sql-02-x2` filtering, `sql-03-x3` ordering
and limiting, `sql-04-x3` grouping and aggregation), each with a `referenceSql` executed by the real
engine. What is unresolvable is the step list.

---

## 1. Option A — cite the journeys the source's own coverage column names

> **`Q-G1`** — The end-to-end learning workflow of **J1 (8 steps)** and **J2 (7 steps)**,
> `docs/phase0/02-personas-and-journeys.md` §2, demonstrably works for **≥ 3 concepts**, not just a
> single filtering query.

| Question | Answer |
|---|---|
| **What changes** | The citation only. `Doc 08 §2.3` becomes `02-personas-and-journeys.md §2`, and "ten" becomes "8 + 7 = 15 named steps". Three documents are amended: `15-professional-first-release-standard.md` §3 (the `Q-G1` row); `09-comprehensive-owner-review-record.md:207` (**an appended correction note, the verbatim record untouched**, exactly as `D-3` was handled); and a new row in `CORRECTIONS-2026-12-04.md`, which is the register for this class of change |
| **Which original requirement is preserved** | **All of it.** "≥ 3 concepts" is unchanged. "Not just a single filtering query" is unchanged. The step-wise end-to-end intent is preserved and, for the first time, attached to real steps. The coverage column of the row that created `Q-G1` already said `AC-MVP-08/09`, which *are* J1 and J2 — so this is the reading the source document itself supports |
| **Is any requirement weakened** | **No. It is strengthened.** Fifteen enumerated steps replace an uncheckable phrase. J2's step 7 — *the learner can explain why a join multiplies rows* — becomes a testable claim instead of a rhetorical one |
| **Impact on the existing curriculum** | **No existing lesson changes.** The five lessons, twelve exercises and all answer keys stay exactly as they are |
| **Additional lessons or exercises required** | **One lesson: joins, with the fan-out case.** Measured below. No dataset change is needed |
| **Impact on acceptance status** | `Q-G1` stays **PARTIAL** — and for the first time for a real reason. Honest score today: **J1 7 of 8**, **J2 3 of 7**. It becomes PASS when the join unit ships |
| **Long-term educational consequence** | The strongest of the three. J2 is the journey where the product's whole thesis lives: *a query that runs and is still wrong*. A SQL curriculum with no join lesson cannot teach that, and leaving the criterion vague would let v0.1 ship without ever noticing the gap. Option A is what surfaced the gap |

### 1.1 Why `J1` is 7 of 8, not 8

Step 5 — *"opens the pipeline view"* — is **PARTIAL by approved design**. The Plan tab shows
PostgreSQL's real plan, and the derived stage ladder is shown **only** where a plan node's
`Actual Rows` corroborates the stage; where none does, Odyssey **refuses** and says why. That
refusal is `S4`'s finding and `ADR-0008` §5 — both approved. The step is satisfied *as redefined by
an approved decision*, not as J1 originally imagined it. **This is a documentation question, not a
defect**, and it is the one place where option A's stricter wording would record a known, accepted
divergence rather than hide it.

### 1.2 What the join lesson actually costs — measured, not estimated

I ran these against a real PGlite instance seeded with the real `staffing-v2` dataset today. Every
figure below is the engine's own answer, not arithmetic:

| Query | Real result |
|---|---|
| `employees` | **22,685** rows |
| `departments` | **4,537** rows |
| employees with `dept_id is null` | **107** |
| `departments d join employees e on e.dept_id = d.id` | **22,578** rows |
| `departments d left join employees e on e.dept_id = d.id` | **24,256** rows |
| distinct departments appearing in that join | **2,859** |
| departments with no employees at all | **1,678** |
| `select distinct d.id, d.name` over the join | **2,859** rows |
| largest single department | **129** employees |

**The fan-out J2 needs is already in this dataset.** A learner joins a 4,537-row table to employees,
gets **22,578** rows back, and only **2,859** departments are actually represented — the largest one
appearing **129 times**. `DISTINCT` collapses it to 2,859 and *masks the problem*, which is precisely
J2's trap. The left join's **24,256** rows then show the 1,678 empty departments that the inner join
silently dropped, which also closes the loop with lesson 4's existing explanation that
*"a department with no employees produces no group at all"*.

**And the plan corroborates it.** `EXPLAIN (ANALYZE)` of that join returns:

    Hash Join   Actual Rows: 22578   Hash Cond: (e.dept_id = d.id)
      -> Seq Scan on employees   Actual Rows: 22685

Two nodes, each with its own `Actual Rows`. So under the `S4` rule the join stage would be **shown
and corroborated**, not refused — the first lesson in the curriculum where the stage ladder has two
real rungs. That is a genuinely better teaching artefact than anything the current five lessons can
produce.

**Cost estimate:** one lesson of the same shape as the existing five — roughly 4 prose/caution
blocks, 1 example, and 3 exercises including one `write-query` with a `referenceSql`. No dataset
change, no engine change, no UI change. The answer-key test re-measures every printed figure
automatically, so the numbers above would be verified by CI rather than trusted.

---

## 2. Option B — keep the substance, drop the unresolvable count

> **`Q-G1`** — Every step of the `AC-MVP-08/09` learning workflow demonstrably works for
> **≥ 3 concepts**, not just a single filtering query.

| Question | Answer |
|---|---|
| **What changes** | Only the broken citation is removed. One document amended (`15-…-standard.md` §3), plus the correction register |
| **Which original requirement is preserved** | The substantive clause in full: ≥ 3 concepts, end to end, not just filtering. The *step-wise* intent survives only by reference |
| **Is any requirement weakened** | **Marginally, in checkability rather than in substance.** "Every step" is still only resolvable by opening `AC-MVP-08/09` and reading the journeys — which is option A, one indirection away and without the step counts written down. Nothing is *removed*, but nobody auditing the criterion is told what to count |
| **Impact on the existing curriculum** | None |
| **Additional lessons or exercises required** | **None, formally.** `Q-G1` could be argued to PASS today on the ≥ 3 concepts clause alone. That is the real risk of this option: **it can be read as already satisfied, and the missing join lesson would never be surfaced by it** |
| **Impact on acceptance status** | `Q-G1` could move to **PASS** immediately. That would be defensible on the wording and misleading in effect |
| **Long-term educational consequence** | The weakest. It closes a criterion by making it easier to satisfy. The join gap stays real and stops being tracked by anything |

---

## 3. Option C — the owner supplies the ten steps

| Question | Answer |
|---|---|
| **What changes** | If a ten-step learning workflow exists outside the repository — in a note, an earlier draft, a conversation — it is added to the baseline as a proper document and `Q-G1` cites it correctly |
| **Which original requirement is preserved** | Potentially all of it, including the number, which neither A nor B can recover |
| **Is any requirement weakened** | **No**, and this is the only option that could make the criterion *more* demanding than A, if those ten steps cover ground J1 and J2 do not |
| **Impact on the existing curriculum** | **Unknown until the steps are seen.** It could require more than a join lesson |
| **Additional lessons or exercises required** | Unknown |
| **Impact on acceptance status** | `Q-G1` stays **PARTIAL** or **BLOCKED** until the list arrives |
| **Long-term educational consequence** | Best if the list exists; it means the original intent is recovered rather than reconstructed. **Unavailable if it does not** — and four separate searches of the repository found nothing, so I cannot tell you whether it exists. Only you can |

---

## 4. Claude's recommendation: **A**

**Why A, and why it is the stricter interpretation:**

1. **It is the reading the source supports.** The row that created `Q-G1` names `AC-MVP-08/09` in its own coverage column. J1 and J2 *are* `AC-MVP-08/09`. A is not a reinterpretation; it is reading the whole row instead of half of it.
2. **It converts an uncheckable criterion into a checkable one.** Fifteen named steps can be audited. "Ten steps of a section that does not exist" cannot be audited at all, and an un-auditable criterion is one that passes by default — which is the failure mode this product exists to attack.
3. **It is the only option that keeps a real gap visible.** A says **PARTIAL** and names the reason: there is no join lesson, so J2 scores 3 of 7. B lets `Q-G1` pass today and the gap disappears from the matrix. Choosing the option that makes acceptance *harder* for yourself, when the evidence supports it, is what "stricter" means here.
4. **The cost is now known rather than feared.** One lesson, no dataset change, real plan corroboration, figures already measured against the engine (§1.2). A's extra demand is affordable.
5. **It records a known divergence instead of hiding one.** J1 step 5 is PARTIAL because of an approved decision (`S4`, `ADR-0008` §5). Under A that is written down. Under B nobody ever has to mention it.

**Against A, honestly:** it is the only option that *adds work* — one lesson before `Q-G1` can pass —
and it writes "PARTIAL" into the matrix for longer. If shipping v0.1 quickly matters more than
`Q-G1` meaning something, B is the faster road and is not dishonest, provided the join gap is tracked
somewhere else explicitly.

**Check C first.** If those ten steps exist in your notes, C dominates A: it recovers the original
intent rather than reconstructing it. A is the right answer only if the list is genuinely lost.

---

## 5. What happens after you choose

| Choice | My next actions |
|---|---|
| **A** | Amend `15-…-standard.md` §3; append a correction note to `09-…-record.md:207` leaving the verbatim record intact; add a row to `CORRECTIONS-2026-12-04.md`; set `Q-G1` in the matrix to PARTIAL with "needs a join unit" as the named remaining action; then, **on separate authorisation**, author the join lesson |
| **B** | Amend `15-…-standard.md` §3 and the correction register; raise the join gap as its own tracked item so it does not vanish; set `Q-G1` to PASS **only** with a note recording what the wording no longer requires |
| **C** | Add your ten steps to the baseline as a document, re-cite `Q-G1`, then re-score it honestly against them — which may be worse than A's 7/8 and 3/7 |

Nothing in this list happens without your word.
