# Five things waiting on you — 2026-12-05

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Decision package. Nothing applied. No option chosen on your behalf.** |
| **Why one document** | Four of these are acceptance decisions and one is unrelated maintenance. Keeping them in one place means you can see them together; keeping the fifth clearly separate means a *yes* to it is not mistaken for a *yes* to the others |
| **Repository state** | Branch `main`, HEAD `6645708`, identical to `origin/main`. **Nothing committed or pushed** since the authorised commit. Every change below sits in the working tree |

---

## Contents

| | Decision | Kind | Blocks |
|---|---|---|---|
| **1** | `Q-G1` — how to word a criterion whose citation points at nothing | Wording, with a cost attached | `Q-G1`, gate `G-B` |
| **2** | `G-C` — the five disabled "Soon" buttons in the rail | Product judgment | gate `G-C`'s clean closure |
| **3** | `AC-MVP-24` — which half of the criterion's `or` to stand on | Accessibility, with a participant implication | gate `G-F` |
| **4** | Documentation and implementation approval — may the 23 uncommitted paths be committed? | Approval | Nothing technical; they are safe where they are |
| **5** | The GitHub Actions / Node upgrade | **Routine maintenance. Deliberately separate from 1–4** | Nothing |

---

## 1. `Q-G1` — the wording decision

**Full analysis, with all seven required fields per option:**
[`Q-G1-OWNER-DECISION.md`](Q-G1-OWNER-DECISION.md). Summarised here; the detail is there.

`Q-G1`, adopted verbatim by your decision `Q-10`, requires *"all ten of Doc 08 §2.3's steps
demonstrably work end to end for ≥ 3 concepts, not just a single filtering query"*. The substantive
clause is met. **The citation resolves to nothing.**

| Option | The wording becomes | Requirement weakened? | Cost | `Q-G1` ends up |
|---|---|---|---|---|
| **A** *(recommended)* | Cite `J1` (8 steps) + `J2` (7 steps) from `02-personas-and-journeys.md` §2 | **No — strengthened.** 15 enumerated steps replace an uncheckable phrase | **One join lesson.** Measured, not estimated: no dataset change, no engine change, no UI change; the fan-out `J2` needs is already in the data and `EXPLAIN (ANALYZE)` corroborates it | **PARTIAL** until the join unit ships. Honest score today **J1 7/8, J2 3/7** |
| **B** | Drop the step count, keep *"every step of the `AC-MVP-08/09` workflow … ≥ 3 concepts"* | Marginally — in **checkability**, not substance. Nobody auditing it is told what to count | None | Could move to **PASS** immediately. Defensible on the wording; misleading in effect, because the missing join lesson stops being tracked by anything |
| **C** | Cite a ten-step list that you supply | **No** — and it is the only option that could be *more* demanding than A | Unknown until the list is seen | **PARTIAL or BLOCKED** until it arrives |

### 1.1 Does the ten-step list exist in the project records? **No — searched again today**

You asked me to check whether the list option C depends on exists anywhere in the available records,
and to cite its exact location or say plainly that it does not. **It does not exist in this
repository or in any commit of its history.** Evidence, all re-run on 2026-12-05:

| Search | Result |
|---|---|
| Section headings of the cited document, `docs/phase0.5/08-ux-and-interaction.md` | Nine sections: §1 core UX problem, §2 **global UX principles**, §3 information architecture, §4 skill level and density, §5 workspace patterns, §6 accessibility, §7 responsive/low-bandwidth, §8 interaction inventory, §9 what v0.1 needs. **There is no §2.3.** §2 is eight *principles*, not ten steps |
| Every committed revision of that file (`05c95b2`, `08f76d8` — the only two) | `git show <rev>:docs/phase0.5/08-ux-and-interaction.md \| grep -c '2\.3'` returns **0** for both. The section has never existed |
| `ten[- ]step`, `10[- ]step`, `ten steps`, `10 steps` across **every object in every branch** of the repository | Two hits, both in `05-consolidated-acceptance-matrix.md`, and both are *descriptions of this very problem*. No list |
| Any numbered list reaching item 10 anywhere under `docs/` | **None** |
| The likeliest origin of the number | `09-comprehensive-owner-review-record.md:207` §F.3 — which is itself a list of **ten** criteria — and `Q-G7` in the same table, which counts **ten** core flows. A number adjacent on the page is the commonest transcription error |

**Exact location to cite: none exists.** Option C is therefore available **only** if the list is in
your own notes, an earlier draft, or a conversation outside this repository. If it is not, option C
is unavailable and the real choice is A or B.

**My recommendation: A**, and it is the stricter reading — it is the reading the source row's own
coverage column (`AC-MVP-08/09`) supports, it converts an un-auditable criterion into an auditable
one, and it is the only option that keeps the missing join lesson visible. Full reasoning in §4 of
the linked document, including the honest case against.

---

## 2. `G-C` — the five disabled "Soon" buttons

**The gate, verbatim:** *"**No non-functional control ships.** No empty buttons, no decorative
features, no placeholder panels."* The standard calls `G-C` the gate *"most likely to be quietly
violated"*, which is exactly why I have not resolved it quietly.

**What exists.** `apps/web/src/studios/registry.ts` lists six studios: SQL (`available`) and five
`planned` — Data Structures, Programming, System Design, Low-Level Design, Engineering. In the left
rail (`Shell.tsx:63–78`) each planned studio renders as a `<button disabled>` with a `Soon` badge
and the tooltip *"<Title> — not built yet"*. Each also appears on the studio index, dimmed by
colour. **All 27 other interactive controls in `apps/web/src` and `packages/ui/src` have a handler —
enumerated, not sampled.** No empty button, no decorative control, no placeholder panel.

| | **Keep them** | **Remove them until each studio exists** |
|---|---|---|
| **Against the gate's letter** | They **are** controls that do nothing. A strict reading of *"no non-functional control ships"* fails them | Passes cleanly, with nothing to argue about |
| **In their favour** | They are **disclosed**, not decorative: disabled, badged `Soon`, and the tooltip says *not built yet*. A learner is told the truth and cannot be misled or frustrated by a click that silently fails. This is the opposite of the deception the gate exists to prevent | — |
| **What is lost by removing** | — | The product stops saying what it is. Odyssey's premise is a **platform** of studios; a rail with one entry reads as a single-purpose SQL tool, which is a less honest description of the project than five greyed-out names |
| **Accessibility** | Already handled: axe clean, named at every width, the dimming is by colour token at 4.93:1 / 6.46:1, not `opacity`. Disabled controls are correctly skipped by Tab | No change |
| **Cost to reverse** | — | Low either way: it is a `status` field and a rail filter |
| **The risk** | A reviewer reads `G-C` as PASS and finds five dead buttons. The gate's credibility is damaged by the gap between the record and the rail | None |

**My reading, offered not applied:** they are honest, labelled and accessible, so this is a
*disclosure* question rather than a deception, and I would keep them — **but** `G-C` should then be
recorded as *"PASS with a disclosed exception: five labelled, disabled roadmap entries"*, in those
words, rather than as a clean PASS. The version I would refuse to write is a clean PASS with the
buttons still there.

---

## 3. `AC-MVP-24` — which half of the `or`

**Full analysis:** [`AC-MVP-24-OWNER-DECISION.md`](AC-MVP-24-OWNER-DECISION.md).

The criterion reads: *"Visualisation has an accessible data equivalent, validated with a
screen-reader user — **or** the limitation is documented plainly."* **The
documented-limitation alternative is explicitly permitted by the original criterion** — it is the
second half of the sentence as you wrote it in Phase 0, not an interpretation I am proposing. Gate
`G-F` uses the same disjunction.

**What exists today:** a complete text equivalent. Every quantity and judgment in the execution
spine is also present as text, in the same DOM order; the bar and the provenance shape are redundant
channels. axe reports no violation on that surface. **No screen reader has ever been used on it.**

| | **(i) Validate with a screen-reader user** | **(ii) Document the limitation plainly** |
|---|---|---|
| **Needs** | One participant who uses a screen reader as their normal way of working; a 45–60 min recorded session | A short, plainly worded statement in the repository and beside the spine in the UI |
| **Produces** | The only evidence that satisfies clause (i), plus a real finding list | Satisfaction of clause (ii) **as written** |
| **`AC-MVP-24` becomes** | **PASS** on clause (i), after fixing what they find | **PASS on clause (ii)** — recorded in those words, never as *"accessible"* |
| **Risk** | Findings may need more than cosmetic work, scoped only after the session | Reputational, not procedural: a reader may fairly read it as *they did not do the work* |
| **Who can do it** | **Not me.** I cannot recruit a participant | Me, immediately, on your word |

A third shape is available and is **more** than the criterion demands: **(ii) now, (i) before v1.0** —
document the limitation to close `G-F` for v0.1 and carry clause (i) as a dated obligation, the way
`D-3` was handled.

**I am not choosing.** The `or` was written deliberately and which half to stand on is a judgment
about what this project is for.

---

## 4. Documentation and implementation approval

**24 paths are uncommitted** (14 modified, 10 new). **Complete diffs for every one, grouped, with
nothing hidden inside a summary:** [`../validation/08-uncommitted-change-set.md`](../validation/08-uncommitted-change-set.md).

The groups, and what approving each means:

| Group | Paths | What it is | If you approve |
|---|---|---|---|
| **A · Previously reported implementation, still uncommitted** | `README.md`, `docs/content/AUTHORING-GUIDE.md` | The authoring-guide pointer in the README, and the guide's own corrections — the false clone warning replaced with the measured table, §11 extended to seven claims, §11.3.1 the intentional authoring error | Reported to you in an earlier pass; unchanged since except for the count corrections in §4.1 below |
| **B · New accessibility implementation** | `apps/web/src/app/Shell.tsx`, `apps/web/src/app/Shell.css`, `apps/web/src/app/StudioIndex.css`, `packages/ui/src/Panel.tsx` | The four real WCAG defects fixed: a missing `h1`, unnamed rail buttons below 768 px, planned-card text at 3.39:1, a keyboard-inaccessible scroll region. **The Slate + Violet design system is unchanged** — no redesign, no new component, no colour invented | The UI keeps its appearance and gains its semantics |
| **C · Test infrastructure and tests** | `e2e/accessibility.spec.ts` *(new)*, `e2e/studio.spec.ts`, `playwright.config.ts`, `scripts/lint-test-timeouts.mjs` *(new)*, `package.json`, `package-lock.json`, `.github/workflows/check.yml` | The axe audit (25 tests × 3 viewports), the keyboard-execute test for `AC-MVP-22`, the global test timeout, the lint that stops the timeout defect returning, `@axe-core/playwright` 4.14.1 pinned exactly, and the workflow's stale *"this workflow has never run"* comment corrected | CI gains the audit and the lint. **One new dependency**, dev-only |
| **D · Acceptance records** | `docs/validation/02-…-matrix.md`, `docs/validation/03-ci-change-set.md`, `docs/validation/05-consolidated-acceptance-matrix.md` | Status changes, each with its evidence. Includes a `[CORRECTION]` admitting the matrix had tracked six of nine gates, and a correction of a build command I had printed wrongly | The record matches the repository |
| **E · New documentation** | `docs/validation/06-actions-node24-upgrade.md`, `07-accessibility-audit.md`, `08-uncommitted-change-set.md`, `09-dsa-transition-readiness.md`, `docs/content/REVIEWER-HANDOUT.md`, `docs/decisions/Q-G1-OWNER-DECISION.md`, `AC-MVP-24-OWNER-DECISION.md`, this file | Evidence and decision packages. **`REVIEWER-HANDOUT.md` was checked for leakage:** zero occurrences of *plant*, *sealed*, *H-6* or *deliberately wrong* below the reviewer divider | Reviewers can be invited; `H-6`'s sealed specification stays out of the public repository |

**Nothing here is a secret, a credential or a local environment file**, and the sealed
`H-6-SEALED-planted-errors.md` is excluded by `.gitignore:14`, untracked, and returns **HTTP 404**
from the GitHub API. Verified again today.

### 4.1 Two corrections inside group A you should see named

The authoring guide said *"three lints"* and quoted browser-test counts from before the audit
existed. Both are now wrong, and both are corrected in the diff — a guide that misstates what
`npm run check` runs is a guide that fails `Q-G8` on its first use.

---

## 5. The Node and GitHub Actions upgrade — **separate from everything above**

**Full analysis:** [`../validation/06-actions-node24-upgrade.md`](../validation/06-actions-node24-upgrade.md).
`actions/checkout` v4 → v5, `actions/setup-node` v4 → v5, `actions/upload-artifact` v4 → **v6**
(v5 still runs on Node 20). A three-line diff, already written out, **not applied**.

This is routine maintenance with no bearing on any acceptance criterion, and §2.1 of that document
states my confidence per claim including one unresolved source conflict. **It is listed fifth and
separately on purpose:** a *yes* to items 1–4 is not a *yes* to this, and my recommendation is to
attach it to the next push that has another reason to exist rather than to push for it alone.

---

## What I will do with each answer

| Your answer | My next action |
|---|---|
| `Q-G1` **A / B / C** | The amendment list in §5 of `Q-G1-OWNER-DECISION.md`. Under A, the join lesson is authored only on a **separate** authorisation |
| `G-C` **keep / remove** | Keep → record `G-C` as *"PASS with a disclosed exception"* in both matrices, in those words. Remove → filter the rail and index to `available` studios, update the registry, re-run the suite |
| `AC-MVP-24` **(i) / (ii) / (ii) then (i)** | The action list in §6 of `AC-MVP-24-OWNER-DECISION.md`. No status moves before the chosen evidence exists |
| **Commit approval** | I give you the exact Git commands — directory, each argument's meaning, whether it touches history or the remote, and the expected output — a few at a time, and **you** run them. I will not stage, commit or push |
| **Node upgrade** | Apply the three-line diff, or leave it on the shelf |

Nothing in this list happens without your word.
