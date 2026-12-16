# Gate `G-C` — the one owner-approved exception, and its conditions

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Owner-approved exception. `G-C` is PASS *with this exception recorded*, never an unconditional PASS** |
| **Gate, verbatim** | *"**No non-functional control ships.** No empty buttons, no decorative features, no placeholder panels"* (`../phase0.5/15-professional-first-release-standard.md` §2, gate `G-C`) |
| **Decision** | Retain the five future studios in the navigation, visibly labelled as coming soon, disabled and non-navigable |
| **Why it is written down** | The standard calls `G-C` *"the gate most likely to be quietly violated"*. An exception that is not recorded **is** the quiet violation |

---

## 1. What the exception covers — exactly, and nothing else

`apps/web/src/studios/registry.ts` lists six studios. One is `available`; five are `planned`:

| Studio | `id` | Status |
|---|---|---|
| SQL | `sql` | `available` |
| Data Structures | `dsa` | `planned` |
| Programming | `programming` | `planned` |
| System Design | `system-design` | `planned` |
| Low-Level Design | `lld` | `planned` |
| Engineering Practice | `engineering` | `planned` |

Those five render in the left rail (`apps/web/src/app/Shell.tsx:63–78`) and on the studio index.

**The exception covers these five entries and nothing else.** It is not a general licence for
non-functional controls, and it does not extend to a future studio, a placeholder panel, or a
disabled control anywhere else in the product.

## 2. The conditions, all of which currently hold

Each is verified, not asserted:

| # | Condition | How it is met today |
|---|---|---|
| 1 | **Disabled, not merely styled** | `disabled={planned}` on the `<button>` — the browser's own disabled state, so a click cannot fire and the control is correctly skipped by Tab |
| 2 | **Not navigable** | No route exists. `grep` for `/dsa`, `/programming`, `/system-design`, `/lld`, `/engineering` in `apps/web/src` returns nothing. A learner cannot reach a studio that does not exist, by click, by keyboard, or by typing the URL |
| 3 | **Visibly labelled as coming soon** | A `Soon` badge in the rail (`.rail__soon`), and `data-status='planned'` on the index card |
| 4 | **Honest on hover and on focus** | Tooltip *"<Title> — not built yet"* |
| 5 | **Must not appear functional** | No accent, no hover lift, no pointer cursor; text in `--c-text-muted` rather than an `opacity` filter, so the dimming is a deliberate colour (4.93:1 light / 6.46:1 dark) rather than a side effect |
| 6 | **Accessible** | axe-core reports zero violations on the rail and the index, both themes, 375 / 768 / 1280. Each button carries its own real text as its accessible name at every width — see `../validation/07-accessibility-audit.md` §3.1 |
| 7 | **Everything else in the product is functional** | All **27** other interactive controls in `apps/web/src` and `packages/ui/src` have a handler — enumerated, not sampled. The only other `disabled` attributes are state-dependent and correct: `ExerciseCard.tsx:219` until a prediction is locked, `SqlEditor.tsx:50` while a query is running |

## 3. The argument the owner accepted, and the argument against

**For retaining them.** They are **disclosed**, not decorative. Disabled, badged, and captioned
*not built yet*: a learner is told the truth and cannot be misled or frustrated by a click that
silently fails. That is the opposite of the deception `G-C` exists to prevent. And Odyssey's
premise is a **platform** of studios — a rail with one entry describes the project less honestly
than five greyed-out names do.

**Against, recorded because it is a real argument.** They are still controls that do nothing,
and a strict reading of *"no empty buttons"* fails them. The risk is not to the interface but to
**the gate's credibility**: a reviewer who reads `G-C` as a clean PASS and then finds five dead
buttons has found a gap between the record and the product. This document is what closes that
gap, and it is why the matrices must never shorten the status to a bare PASS.

## 4. How `G-C` must be written in every record

> **`G-C` — PASS with one owner-approved disclosed exception: five labelled, disabled,
> non-navigable roadmap entries (`G-C-DISCLOSED-EXCEPTION.md`).**

That full form, or nothing.

## 5. When the exception expires

Per studio, automatically: the moment a studio's `status` becomes `available`, it leaves the
exception, because it is no longer a non-functional control. The exception is **not** a
permanent amendment to `G-C` and does not survive into any later release standard without being
re-approved.

If a studio is abandoned rather than built, its entry must be **removed**, not left badged
indefinitely — a *Soon* that never arrives becomes the decoration this gate forbids.
