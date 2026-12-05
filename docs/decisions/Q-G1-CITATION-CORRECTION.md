# `Q-G1` — the broken citation, traced, and a correction proposed

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Proposal. Not applied.** `Q-G1` belongs to approved owner decision `Q-10`, so its wording is not Claude's to change |
| **Issue** | `Q-G1` requires *"all ten of Doc 08 §2.3's steps"*. **That section does not exist, and no ten-step list exists anywhere in the baseline** |
| **Owner action** | Approve one of the three corrections in §5, or supply the ten steps if they exist outside the repository |
| **Nothing was rewritten** | `docs/phase0.5/15-professional-first-release-standard.md` and `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md` are untouched |

---

## 1. Where the requirement originated

| Step | Artefact | What it says |
|---|---|---|
| 1 · origin | `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md:207`, §F.3 "the ten first-studio quality criteria, verbatim" | Row *End-to-end learning workflow* · coverage **`AC-MVP-08/09` (two journeys)** · proposed addition **"`Q-G1:` all ten §2.3 steps demonstrably work for ≥3 concepts end to end, not just a filtering query"** |
| 2 · adoption | Owner decision **`Q-10`**, `OWNER-DECISIONS-2026-12-04.md`, recorded at `09-…-record.md:253` as *"(a) Adopt now as v0.1 acceptance criteria"* | Adopted §F.3 **verbatim in substance**, including the citation |
| 3 · normative home | `docs/phase0.5/15-professional-first-release-standard.md` §3 | *"`Q-G1` — All ten of Doc 08 §2.3's steps demonstrably work end to end for ≥ 3 concepts, not just a single filtering query"*, gate **G-B** |

**The citation was wrong at the moment it was written**, in step 1, and was then carried forward
faithfully. Nothing downstream introduced the error.

## 2. What `Doc 08 §2.3` resolves to — four checks, all negative

| Check | Result |
|---|---|
| Does `docs/phase0.5/08-ux-and-interaction.md` have a §2.3? | **No.** Its sections are 1–9; §2 is *Global UX principles*, and its only sub-headings anywhere are `### Search`, `### Shared shell`, `### Non-negotiable…`, `### 7.1`. There is no `### 2.3` |
| Did it ever? | **No.** Checked at both committed revisions that contain it — `05c95b2` and `08f76d8` — with `git show <rev>:docs/phase0.5/08-ux-and-interaction.md`. Identical section lists, no §2.3 in either |
| Read as "§2, item 3"? | §2 is a table of **eight** numbered principles. Item 3 is *"**Nothing gated.** Prerequisites advise…"* — a single principle about deep-linking, **not ten steps**, and not about an end-to-end workflow |
| Is there a ten-step list anywhere in `docs/phase0/` or `docs/phase0.5/`? | **No.** `grep -rn "ten-step\|ten steps\|10 steps"` across `docs/` returns nothing, and no numbered list or table of ten steps describing a learning workflow exists |

## 3. What the requirement is actually about — and the real step lists

The row's own coverage column answers this: **`AC-MVP-08/09`**, which are the acceptance criteria
for **journeys J1 and J2** in `docs/phase0/02-personas-and-journeys.md` §2. Those are the only
step-wise end-to-end learning workflows in the entire baseline:

| Journey | Where | Steps | Content |
|---|---|---|---|
| **J1** — First contact to first understood query, `[MVP CRITICAL PATH]` | `docs/phase0/02-personas-and-journeys.md` §2, first journey | **8** | Land · Start · read the lesson · run the prefilled SELECT · **open the pipeline view** · add a WHERE and re-execute · make a typo and read the error · fix it and have the exercise marked — *not* the concept mastered |
| **J2** — The wrong query becomes the lesson, `[MVP CRITICAL PATH]` | Same §2, second journey | **7** | Join returns too many rows · the panel notes the shape difference · pipeline shows the fan-out · she sees it is a model problem not syntax · DISTINCT masks it and the lesson names the trap · fixes the join · **can explain why a join multiplies rows** |

**Neither is ten.** `AC-MVP-08` is also explicitly about *"a filtering query"* — which is exactly
what `Q-G1` says the criterion must go beyond.

## 4. The classification

**This is an incorrect citation with an incorrect count. It is not an outdated criterion, and it
is not a genuine missing requirement.**

- **Not outdated:** the substantive requirement — *the end-to-end learning workflow works for ≥ 3 concepts, not just filtering* — is real, traceable to `AC-MVP-08/09`, and still wanted.
- **Not missing:** the steps it means do exist, as J1's eight and J2's seven.
- **Incorrect:** both the section reference and the number. The most likely source of "ten" is the immediate neighbourhood — §F.3 is itself a list of **ten** criteria, and `Q-G7` in the same table counts **ten** core flows. A number adjacent on the page is the commonest kind of transcription error, and it is the kind this product is supposed to catch rather than inherit.

`[CONSTRAINT]` **No ten steps were invented, and the criterion is not weakened by this analysis.**
Correction option **A** below is *stricter* than the current wording in one respect: it names the
journeys, which makes the criterion checkable for the first time.

## 5. The three corrections, for the owner to choose between

| | Correction | Resulting `Q-G1` wording | Effect on strictness |
|---|---|---|---|
| **A · recommended** | Cite the journeys the row's own coverage column names | *"**`Q-G1`** — The end-to-end learning workflow of **J1 (8 steps)** and **J2 (7 steps)**, `docs/phase0/02-personas-and-journeys.md` §2, demonstrably works for **≥ 3 concepts**, not just a single filtering query."* | **Stricter.** Fifteen named steps across two journeys, and J2's fan-out explanation becomes testable rather than rhetorical |
| **B** | Keep the substance, drop the unresolvable count | *"**`Q-G1`** — Every step of the `AC-MVP-08/09` learning workflow demonstrably works for ≥ 3 concepts, not just a single filtering query."* | **Unchanged.** Honest and vaguer; "every step" is checkable only by reading the journeys, which is option A one indirection away |
| **C** | Owner supplies the ten steps | If a ten-step workflow exists outside the repository, it is added to the baseline and `Q-G1` cites it properly | **Potentially stricter.** Only available if such a list exists |

**Recommendation: A.** It is the reading the source document's own coverage column supports, it
costs nothing, and it converts an uncheckable criterion into a checkable one.

## 6. If `A` is approved — exactly what changes, and what `Q-G1` would then score

**Documents to amend** (both approved, so neither is touched until the owner says so):

1. `docs/phase0.5/15-professional-first-release-standard.md` §3, the `Q-G1` row.
2. `docs/phase0.5-owner-review/09-comprehensive-owner-review-record.md:207` — **append a correction note, do not alter the verbatim record**, consistent with how `D-3` was recorded.
3. `docs/decisions/CORRECTIONS-2026-12-04.md` — a new row, since that file is the register for exactly this class of change.

**And the honest score under A, assessed now so the correction cannot be mistaken for a pass:**

| Journey | Steps that demonstrably work today | Evidence |
|---|---|---|
| **J1** | **7 of 8.** Landing, entering a studio, reading a lesson, running the prefilled query against the real engine, adding a WHERE and re-executing, making a typo and getting PostgreSQL's own message above a plain-English remedy, and an exercise marked without claiming mastery — all covered by `e2e/learning.spec.ts`, `e2e/execution.spec.ts` and `e2e/reliability.spec.ts` at three viewports |
| | **Step 5 — "opens the pipeline view" — is PARTIAL by design.** The Plan tab shows PostgreSQL's real plan, and the derived stage ladder is shown **only** where a plan node's `Actual Rows` corroborates it; otherwise Odyssey **refuses**. That refusal is `S4`'s approved finding and `ADR-0008` §5, so the step is satisfied *as redefined by an approved decision*, not as J1 originally imagined it |
| **J2** | **3 of 7.** The row count and shape are reported, an executing-but-wrong query is supported as a first-class case, and the trap is named in content. **The fan-out visualisation does not exist**, because joins are not in the v0.1 SQL curriculum at all — there are five lessons and none of them is a join |

**So even corrected, `Q-G1` is PARTIAL — and for a real reason rather than a citation.** Reaching
PASS needs a **join unit** with the fan-out case, which is content work inside `Q-11`'s ~12-unit
scope and is the clearest next piece of curriculum work. That finding is the actual value of this
investigation.
