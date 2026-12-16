# External-validation register

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Why this file exists** | The master execution order of 2026-12-06 requires an external-validation register. Until now these five dependencies existed only as two rows in [`14-master-execution-register.md`](14-master-execution-register.md) §1 (`R18`, `R19`) with their instruments scattered across five documents in two directories. A dependency nobody can see the whole of is a dependency that gets rounded up to "basically done" |
| **The rule this file enforces** | *"Human reviews, newcomer testing, physical-device measurements and screen-reader-user validation must be performed by actual participants. Never fabricate completion."* **Every row below is `NOT STARTED`. Not one of these has been performed, in part or in whole.** |
| **The one pack to run them from** | [`20-external-validation-execution-pack.md`](20-external-validation-execution-pack.md), added 2026-12-06: the five validations coordinated as one release exercise — roles, headcount, the ordering constraint, lesson assignments for all 39 lessons, the session protocol, the forms, pass/fail per gate, and the privacy and payment rules. This file stays the *register* of what is open; that one is how it is run |
| **What "prepared" means here** | The instrument is written, the participant requirement is defined, the recording form exists, and what happens to the result is decided. It does **not** mean a person has been approached |

---

## 1. The register

| id | What it validates | Participant required | Instrument (ready to run) | Gates it blocks | Status |
|---|---|---|---|---|---|
| **`G-E`** | That the teaching in **all 39 lessons** is correct, clear and correctly ordered | **1 minimum, 2 better, per studio.** Competence in that studio's subject, unaided. **Must not have authored any content** | [`G-E-REVIEW-SESSION.md`](../content/G-E-REVIEW-SESSION.md) — 9 questions per lesson, plus the per-lesson "look hardest at this" notes, **completed to all 39 on 2026-12-06** (§4.1–4.6, one named claim worth attacking per lesson) | **Release.** No lesson may lose `reviewedBy: null` without it | **NOT STARTED** |
| **`H-6`** | That a review *finds planted defects* — i.e. that `G-E` measures something rather than producing agreement | **2–3 independent reviewers**, SQL-competent, none of them the author | [`sql-review-pack.md`](../content/sql-review-pack.md) §§7–9 + [`REVIEWER-HANDOUT.md`](../content/REVIEWER-HANDOUT.md). The planted-error specification is **sealed and deliberately absent from this repository** | The credibility of `G-E`, not `G-E` itself | **NOT STARTED** |
| **`Q-G8`** | That the authoring guide is sufficient for **a stranger** to add a unit | **1 person who did not write Odyssey.** No prior exposure needed — that is the point | [`AUTHORING-GUIDE.md`](../content/AUTHORING-GUIDE.md) §11 — a timed package with seven pass/fail claims and a 90-minute budget | `G-I`; the measurement for risk `R18` | **NOT STARTED** |
| **`Q-G6`** | Load, interaction and engine-boot cost on **real mid-range hardware** | **No participant — hardware.** A ₹12k–20k, 2–4-year-old, 4 GB Android phone, or a ~2018 4 GB laptop. **Explicitly not** a flagship, a tablet or any emulator | [`04-mid-range-device-procedure.md`](04-mid-range-device-procedure.md) — nine measurements, nine conditions recorded first, an empty results table ready to fill | The `[UNVALIDATED]` performance NFRs | **NOT STARTED** |
| **`AC-MVP-24` (i)** | That the text equivalent for the visualisation **actually conveys what the diagram conveys** | **1 daily screen-reader user**, on their own stack, paid at their own rate. Not someone sighted driving NVDA for the first time | [`10-accessible-equivalent-limitation.md`](10-accessible-equivalent-limitation.md) §6 — a step-by-step session with the finding slots left empty | Clause (i) only. Clause (ii) — the equivalent exists and the limitation is declared — **is closed and asserted by an e2e test** | **NOT STARTED** |

---

## 2. What is already true, so the open items are not overstated

| | |
|---|---|
| `AC-MVP-24` clause (ii) | **Closed.** The equivalent exists, the page itself states that it has not been checked with a screen-reader user, and `accessibility.spec.ts` fails if either the claim or the disclaimer disappears |
| The automated half of accessibility | **Closed.** axe-core 4.14.1 against the production build at 375 / 768 / 1280, nothing disabled, including — since 2026-12-06 — the progress dashboard in three states (`D-039`) |
| `Q-G8` §1 | The commands in the authoring guide **have been run on a clean clone**. What is missing is a stranger running them |
| `Q-G6` | A desktop measurement exists and is labelled as a desktop measurement. It is **not** evidence about mid-range hardware and is never cited as such |

---

## 3. The two scheduling facts that are easy to get wrong

1. **`G-E` and `H-6` collide.** A reviewer used for `H-6` has seen planted defects and can no
   longer give a clean `G-E` read of those lessons; a reviewer used for `G-E` first has seen the
   lessons and can no longer be measured by `H-6`. [`G-E-REVIEW-SESSION.md`](../content/G-E-REVIEW-SESSION.md) §1
   states the ordering this forces. Scheduling one without reading that section wastes a person.
2. **`G-E` is now 9–12 hours of reviewing, not 90 minutes.** Its scope went from 7 lessons to 37
   in one day. Splitting the six studios between several reviewers is the only workable shape,
   and **a subset reviewed carefully is worth more than all 37 skimmed** — a lesson is marked
   reviewed individually, so a partial pass is real progress rather than a failed full pass.

---

## 4. What engineering may and may not do about any of this

**May:** keep the instruments correct, keep them in step with the product, and reduce the work a
participant has to do.

**May not:** mark any row above as anything other than `NOT STARTED`; infer a result; treat the
existence of an instrument as its execution; or describe the product as reviewed, validated,
measured on-device or screen-reader-tested. Every one of those five phrases is currently false.
