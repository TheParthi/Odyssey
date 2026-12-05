# 08 — Consolidated Owner Action Register

Owner review · Odyssey · 2026-12-04

Everything this review asks of you, in one place. Nothing here has been done on your behalf. No
decision has been approved, no Phase 0 or Phase 0.5 file modified, no ADR rewritten, no commit
made, no PDF generated.

---

## A. Decisions only you can make

| # | Action | Where it is argued | My recommendation | Reversible? | Cost of deciding |
|---|---|---|---|---|---|
| A-1 | Answer `OD-07` — principles 11 and 12 | Doc 03 | **ACCEPT** | Fully | Minutes |
| A-2 | Answer `OD-02` — adopt M10 into the vision | Doc 03 | **ACCEPT** | Fully | Minutes |
| A-3 | Answer `OD-01` — adopt M09 | Doc 03 | **ACCEPT tranches 1–2; tranche 3 RESEARCH REQUIRED** | Fully | Minutes |
| A-4 | Answer `OD-03` — ADR-0004 | Docs 03, 05 | **ACCEPT WITH CONDITIONS** (5 conditions, Doc 05) | Partly | ~30 min to read Doc 05 |
| A-5 | Answer `OD-05` — the three v0.1 additions | Doc 03 | **SPLIT**: C-13 yes · C-14 yes · C-12 with A-4 | Mostly | ~15 min |
| A-6 | Answer `OD-04` — ADR-0005 | Docs 03, 05 | **DEFER**, keeping the insight as a constraint | Fully | ~15 min |
| A-7 | Answer `OD-06` — the competency model | Docs 03, 06 (C-4) | **ACCEPT WITH CONDITIONS** — after the L6 fix (B-5) | Mostly | ~20 min |
| A-8 | Answer `OD-08` — approve Phase 0.5, authorise Phase 1 | Docs 03, 07 | **ACCEPT WITH CONDITIONS** — corrected baseline + reduced Phase 1 | Yes | ~30 min |
| A-9 | **Decide Scope C** — cut the v0.1 curriculum from ~30 units to ~12 | Doc 04 | **Accept the cut.** This is `R25`'s only real mitigation. | Fully (it is a deferral, not a deletion) | ~20 min |
| A-10 | Decide whether tranche 3 of M09 (containers, CI/CD, deployment) belongs in Odyssey at all | Docs 02, 03 | **Hold open.** My honest view: probably not, and that is a legitimate answer. | Fully | Can wait |

**A-1, A-2, A-3, A-5, A-9 are safe to decide today.** A-6 and A-7 can wait at no cost. A-4 and
A-8 are worth reading Documents 05 and 07 for first.

---

## B. Corrections to Phase 0.5 — you decide, then they can be applied

All seven are edits to documents that already exist. **Together: well under a day.** None requires
new analysis. I have not applied any of them.

| # | Correction | Files | Why | Effort |
|---|---|---|---|---|
| B-1 | `RQ-14`'s phase in the Doc 11 priority table: Phase 1 → pre-v0.6 | 1 | Contradicts the question's own body and Doc 14 | Minutes |
| B-2 | Replace the **35–55×** figure in all 7 places with "at least an order of magnitude larger; the multiple is not estimable with the data available" | 7 | It has no derivation and contradicts Doc 10's own 4–7 year estimate by ~10× | ~30 min |
| B-3 | Split Doc 12 §2's counts into **5 mechanically verified · 14 deliverable-present · 36 self-assessed**; move §4's constraint note above the table; mark `AC-05-25` ❌ | 1 | "54 verified / 0 failed" reads as independent verification; one row is now known false | ~30 min |
| B-4 | Decouple M09's debugging topic from M03's System B — teach from stack traces and logs instead | 2 | M09 is scheduled a version *before* the infrastructure it is specified to reuse | ~1 h |
| B-5 | **Redefine L6** as "L3-or-above performance on an item from an untaught domain", labelled a proxy; justification becomes optional and unscored | 1–2 | As written, L6 can never be awarded — the apex level has no reachable state | ~2 h |
| B-6 | Soften the MVP matrix: "wins on every weighting tried" not "decisively"; publish the de-correlated scores beside the totals, or drop the totals | 2 | Five criteria measure one property; the real margin is ~5%, not 20% | ~1 h |
| B-7 | Record the Scope C reduction (A-9) in the decision log as the first **subtractive** change | 2 | 28 changes, none subtractive; `R25` has no real mitigation without one | ~1 h |

**B-5 blocks `OD-06` (A-7).** **B-1 and B-4 affect what Phase 1 does**, so they come before
Phase 1 starts. The rest can follow in any order.

---

## C. Things only you can supply — no document can

| # | Action | Blocks | Effort | Note |
|---|---|---|---|---|
| C-1 | **A one-page participant plan** — where ~5 beginners and ~3 experienced developers come from, what they are asked, what they are told about their data, and what happens if only three turn up | **S2, S5's trial, S11** — four spikes, including the only one that can falsify the premise | ~1 h | The single largest practical gap in the whole plan |
| C-2 | Decide how an **independent educational reviewer** is found, or accept that `R14` stays at medium-high residual indefinitely | `R14`'s real mitigation | ~30 min to decide | Self-review is better than nothing and is not the same thing |
| C-3 | Decide how **accessibility auditing** expertise is acquired or borrowed | S11 | ~30 min | Currently assumed, not held |
| C-4 | Choose a **content licence** and a **contributor position** | `R18`; any future contribution | ~1 h reading | Both appear **zero** times in 24 documents. Cheap now, awkward after the first contribution arrives. |
| C-5 | Write a **stop rule**: if two or more MVP-blocking spikes return negative, stop and re-run the v0.1 definition | Nothing yet — and that is the point | ~15 min | Cheap and unemotional now; neither later |
| C-6 | Write the **S8/S13 resolution**: a one-hour enforcement sketch per candidate stack during S8, then S13 proper against the winner | ADR-0004's review condition | ~15 min | Otherwise the stack is chosen on other grounds and the condition silently goes unmet |
| C-7 | Decide a one-paragraph **internationalisation position** before `RQ-24` picks the content format | Nothing now; the format later | ~15 min | A format chosen without it cannot be translated later |

---

## D. Risk and project hygiene

| # | Action | Why | Urgency |
|---|---|---|---|
| D-1 | **Phase 0.5, ADR-0004, ADR-0005, this review package and `docs/pdf/` are all uncommitted, and the repository has no remote.** 26,000+ words exist only on one laptop's E: drive. | A disk failure loses everything written in two days | **High** — and this review was forbidden from committing, so it is yours to run |
| D-2 | Decide whether this review package becomes part of the repository or stays external | It criticises the baseline it sits beside; both choices are defensible | Low |
| D-3 | Reconcile Phase 0's eight success metrics with the competency model | The product currently has two unrelated ways of deciding whether it is working, neither referencing the other | Medium — before Phase 2 |
| D-4 | Design the **learner-failure path** (hints, reduced route, honest "come back later") | For the beginner persona, being defeated is the likely outcome, not an edge case | Medium — before content authoring |
| D-5 | Add a **data-retention** statement to Principle 12 | Committing that learners keep their work, without saying for how long, is half a promise | Low — with `RQ-20` |

---

## E. What this review deliberately did not do

So you can see the boundary it held to:

- **Did not approve any owner decision.** All eight remain open; `OD-01`…`OD-08` keep their ids
  and their "no change" defaults.
- **Did not modify any Phase 0 document.** Re-verified: `git diff HEAD` on all Phase 0 paths is
  empty; ADR-0001/0002/0003 are byte-identical to commit `a7bcada`.
- **Did not modify any Phase 0.5 document.** Every correction in section B is *proposed* text, in
  this package only.
- **Did not rewrite or create an ADR.** ADR-0004 and ADR-0005 are untouched; the review of them is
  in Document 05.
- **Did not commit, push, or generate a PDF.**
- **Did not begin Phase 1 or Phase 2.** No spike run, no stack evaluated, no code written.
- **Did not defend the previous conclusions.** Five defects in my own Phase 0.5 work are documented
  in Document 01 and specified in Document 06, including one — ADR-0005 — that I now recommend
  deferring outright, and one — `OD-05`'s bundling of three unrelated items into a single yes/no —
  that was a flaw in how I framed the decision.

---

## F. The shortest useful next step

If you want to move the project forward in one sitting, in this order:

1. Answer **A-1, A-2, A-3, A-5, A-9** — five decisions, all safe, perhaps 20 minutes.
2. Spend an hour on **C-1**, the participant plan. It unblocks four spikes, including S2.
3. Run **D-1** — a remote and a push. Everything else is recoverable; a dead disk is not.

Then the corrections (B) and the reduced Phase 1 authorisation (A-8) can follow whenever you have
a clear day.
