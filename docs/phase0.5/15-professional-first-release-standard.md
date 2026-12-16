# 15 · Professional First-Release Standard

| | |
|---|---|
| **Phase** | 0.5 (addendum) |
| **Status** | **`[OWNER-APPROVED]`** — owner decision **Q-10**, 2026-12-04 |
| **Authority** | Owner requirement, not analyst recommendation. Everything here is **`[CONFIRMED]`** unless explicitly marked otherwise. |
| **Source** | Owner-review report §F.3, §F.5 and §F.6, recorded verbatim in `../phase0.5-owner-review/09-comprehensive-owner-review-record.md` §6–§8 |
| **Binds** | v0.1 only |
| **Does not authorise** | Phase 2, architecture, design or implementation. See §9. |

---

## 1. The requirement, in the owner's terms

> **The first build of Odyssey must already look and behave like a professional,
> production-quality software product. An MVP means a controlled and limited feature scope. It does
> not mean low product quality.**

Two consequences follow, and they are the whole point of this document.

**First: "MVP" constrains *breadth*, never *finish*.** Every surface v0.1 ships must be complete —
states, errors, keyboard, responsive behaviour, consistent tokens. A surface that is not finished is
not shipped. There is no third category.

**Second: scope is the only variable.** When quality and scope collide, **scope gives way.** That is
not a slogan: owner decision **Q-11** already spent it once, cutting the v0.1 curriculum from ~30
units to ~12 to pay for this standard. The precedent is the policy.

### 1.1 Dedicated studios are non-negotiable

> **Do not turn the platform into one generic screen where only the lesson text or content changes.**

| | |
|---|---|
| **Rejected** | One universal lesson screen, parameterised by content, serving every domain. |
| **Required** | **SQL Studio**, **DSA Studio**, **Programming Studio** and the other per-domain workspaces are *genuinely distinct environments* — distinct interaction vocabularies, distinct visualisations, distinct workspace layouts. |
| **Shared** | The shell, the design system, execution and playback controls, provenance display, lesson chrome, progress, accessibility behaviour. |
| **Not shared** | What the learner manipulates, what is visualised, and what "a step" means. A SQL pipeline stage, an array swap and a stack frame are not the same object wearing three labels. |

This is an architectural constraint, so it is recorded here and in Doc 06, **before** architecture
begins — which is exactly why Q-10 had to be decided at Phase 0.5 and not at Phase 2.

`[CONSTRAINT]` v0.1 ships **one** studio (SQL). The constraint is therefore not about building three
studios now; it is that **the first studio must not be built as a generic screen**, because that
decision cannot be reversed cheaply once content and components depend on it.

### 1.2 What this standard explicitly is not

- **Not a feature list.** It adds no module, no unit, no engine, no learner-facing capability.
- **Not a design specification.** It says *that* a token system must exist and be used everywhere; it
  does not choose a type scale, a palette or a component library. Those are Phase 3.
- **Not a visual-identity brief.** No colours, typefaces or layouts are specified anywhere in this
  document, deliberately.
- **Not validated.** See §8.

---

## 2. The nine quality gates `[CONFIRMED]`

Recorded verbatim in substance from owner-review §F.5. A gate is a **release condition for v0.1**, not
an aspiration.

| Gate | Standard | Measured by | Status |
|---|---|---|---|
| **G-A · Product design** | Token set defined and used on every v0.1 surface; **zero ad-hoc values** | Review + lint | 📋 new |
| **G-B · UX completeness** | Every interaction in Doc 08 §8's twelve groups that v0.1 claims is implemented, keyboard-reachable, and has defined loading / empty / error / success states | **Enumeration** against Doc 08 §8 | 📋 new |
| **G-C · Functional completeness** | **No non-functional control ships.** No empty buttons, no decorative features, no placeholder panels. **`[OWNER-APPROVED EXCEPTION 2026-12-05]`** — one, and only one: the five `planned` studios in the rail and on the studio index. They stay, visibly badged *Soon*, `disabled`, and non-navigable. The exception is explicit and conditional, not an unconditional PASS; its full terms are in `../decisions/G-C-DISCLOSED-EXCEPTION.md` | Enumeration | 📋 new |
| **G-D · Execution correctness** | `AC-MVP-01` / `02` / `03` / `06` / `07` | Already specified | ✅ exists (Phase 0) |
| **G-E · Educational correctness** | `educationally-reviewed` required to publish; the nine-point checklist actually used | Doc 07 §5; efficacy via spike `S15` | ✅ exists · 🔬 **unvalidated** |
| **G-F · Accessibility** | WCAG 2.1 AA on non-visualisation UI; keyboard-complete; accessible data equivalent **or** a documented limitation | `AC-MVP-22` / `23` / `24` / `25` | ✅ exists · 🔬 needs an `S11` participant |
| **G-G · Performance** | NFR budgets as **CI assertions**, measured on real mid-range hardware | Phase 1 `S1` sets the numbers | 📋 + 🔬 |
| **G-H · Testing** | Engines testable **without** the UI; content CI green; core flows free of unhandled errors | CI | 📋 new |
| **G-I · Documentation** | Self-host ≤ 15 min (exists) **+** an authoring guide sufficient for a stranger | `AC-MVP-12` + new | 📋 new |

**Legend.** ✅ already specified in Phase 0 · 📋 new obligation created by Q-10 · 🔬 depends on Phase 1
evidence that does not yet exist.

**Read the status column honestly.** Of nine gates, **three already exist** (G-D, G-F and half of
G-E/G-I), **five are new work**, and **three depend on evidence Phase 1 has not produced**. Q-10 is
therefore mostly an addition, not a restatement.

`[CONSTRAINT]` **G-C is the gate most likely to be quietly violated**, because a non-functional
control is cheaper to ship than to remove, and it always looks like a to-do rather than a defect. It
is a defect.

---

## 3. The ten quality criteria `Q-G1`…`Q-G10` `[CONFIRMED]`

These are the **new acceptance criteria** Q-10 adopts for v0.1. Recorded verbatim in substance from
owner-review §F.3, which assessed thirteen product dimensions against Phase 0/0.5 coverage and found
ten places where nothing testable existed.

| ID | Criterion | Why it was needed | Gate |
|---|---|---|---|
| **`Q-G1`** | The end-to-end learning workflow of **`J1` (8 steps)** and **`J2` (7 steps)**, `../phase0/02-personas-and-journeys.md` §2, demonstrably works **end to end for ≥ 3 concepts**, not just a single filtering query | `AC-MVP-08/09` specify two journeys; one worked example is not a working workflow. **`[AMENDED 2026-12-05, owner decision: option A]`** — the original wording cited *"all ten of Doc 08 §2.3's steps"*. `08-ux-and-interaction.md` has **no §2.3** in any committed revision and **no ten-step list exists anywhere in the baseline**; the coverage column's own `AC-MVP-08/09` resolve to `J1` and `J2`, which are the real step lists. The substantive clause — ≥ 3 concepts, end to end, not just filtering — is **unchanged**. See `../decisions/Q-G1-OWNER-DECISION.md` and `../decisions/Q-G1-CITATION-CORRECTION.md` | G-B |
| **`Q-G2`** | **Every** error, empty and failure state **names a next action** — verified by **enumeration**, not assertion | `AC-MVP-19` + Doc 08 §2 principle 5 existed as prose with nothing to check | G-B, G-C |
| **`Q-G3`** | **Prediction locking verified by test** | **L2 predictive competency is unmeasurable without it** (Doc 08 §8). The single most load-bearing interaction in the product had no test. | G-B, G-D |
| **`Q-G4`** | **P12 non-silence**: first-run disclosure of where work is stored, an explicit persistent-storage request, and a **proactive export prompt** | `AC-MVP-18` covers persistence, not the learner *knowing*. Carries principle 12 and risk `R15`. | G-B |
| **`Q-G5`** | Three breakpoints behave **as Doc 08 §7 specifies**; **< 768 px states its limitation** rather than silently degrading | Doc 08 §7 was `[RECOMMENDED]` with **zero acceptance criteria** — the largest single gap found | G-A, G-B |
| **`Q-G6`** | `time-to-first-content` and `time-to-engine-ready` measured **separately**, on real mid-range hardware | `AC-MVP-20` measures aggregate NFRs; the two numbers have different causes and different fixes. **Also `C-14` item 5** (Doc 08 §7.1). | G-G |
| **`Q-G7`** | **No unhandled rejection and no console error** on the ten core flows | Reliability had no criterion anywhere | G-H |
| **`Q-G8`** | **One authoring guide sufficient for a stranger to add a unit** | `AC-MVP-12` covers self-hosting, not authoring. Also the **measurement for `R18`** (contributor onboarding). | G-I |
| **`Q-G9`** | **Engines independently testable without the UI** (Doc 06 AC-4, currently `[RECOMMENDED]` with no criterion); content CI green | Testing had **nothing anywhere** | G-H |
| **`Q-G10`** | A token set (type scale, spacing, colour, radius, state) exists and **every** v0.1 surface uses it — **no ad-hoc values** | Design-system consistency had **nothing anywhere**. This is the criterion that makes §1's "professional" claim checkable. | G-A |

### 3.1 Dimensions that needed nothing

Recorded so the standard cannot be read as a blanket indictment of Phase 0:

| Dimension | Existing coverage | Verdict |
|---|---|---|
| Real execution where promised | `AC-MVP-01/02/03/06` | **Strong — no addition** |
| Accessibility | `AC-MVP-22/23/24/25` | **Strong — no addition.** The gap is an `S11` *participant*, not a criterion. |
| Debugging | — | **Out of v0.1 scope** (M09); inspection only. Correctly absent. |
| Empty / loading / error / recovery | `AC-MVP-29` (WASM unavailable) only | Covered by `Q-G2` + `Q-G5`; no eleventh criterion needed |

### 3.2 Traceability

`[CONSTRAINT]` **Phase 0 is byte-identical to its committed baseline and must stay so.** The `Q-G*`
criteria therefore **cannot** be inserted into `docs/phase0/08-acceptance-criteria.md`, where
`AC-MVP-*` lives. This document is their normative home, and `12-acceptance-criteria.md` §2 points
here.

The pointer direction matters: `Q-G*` **extends** `AC-MVP-*`, never replaces or relaxes it. *(One
`AC-MVP` criterion **is** affected by the owner's decisions, but by `Q-11` and not by this standard:
`AC-MVP-13`'s curriculum scope. Recorded as an unresolved conflict in Doc 12 §2.0.)* Where a
`Q-G` criterion and an `AC-MVP` criterion address the same dimension (`Q-G6`/`AC-MVP-20`,
`Q-G4`/`AC-MVP-18`), **both must pass.**

### 3.3 `C-14` criteria

Owner decision **Q-3** fixes low-bandwidth mode at a five-item floor (Doc 08 §7.1), whose criteria
`AC-Q-C14-1` … `AC-Q-C14-5` are also v0.1 acceptance criteria and are **also** normatively defined
here by reference. `AC-Q-C14-5` and `Q-G6` are the **same obligation** stated from two directions;
satisfying one satisfies both.

---

## 4. Shared platform vs domain-specific studio

§1.1's constraint only bites if the boundary is written down. This is the split as approved; it is
**not** an architecture, and it names no components, frameworks or files.

| Concern | Shared platform | Per-studio |
|---|---|---|
| Application shell, routing, module switching | **Shared** | — |
| **Design system and tokens** (`Q-G10`) | **Shared — one system, no exceptions** | — |
| Lesson chrome: layout, progressive disclosure, term definition | **Shared** | — |
| Execution controls: run, stop, re-run, timeout and refusal notices | **Shared** (the *controls*) | The *semantics* of "run" |
| Playback controls: step, scrub, speed, timeline | **Shared** (the *controls*) | **What a step *is*** |
| **Provenance display** (Doc 06 §4) | **Shared — one vocabulary** | What each engine may legitimately claim |
| Assessment flow, **prediction locking** (`Q-G3`) | **Shared** | The shape of a prediction |
| Progress, competency and evidence views | **Shared** | Domain competency definitions |
| Accessibility behaviour: focus movement, announcements, data-table equivalents | **Shared** | The data equivalent of *this* visualisation |
| **The workspace layout** | — | **Per studio** |
| **The primary artifact the learner manipulates** | — | **Per studio** (query · algorithm + input · program) |
| **The visualisation** | — | **Per studio** (pipeline + plan · array/pointer/tree state · execution + memory) |
| **The interaction vocabulary** beyond the shared controls | — | **Per studio** (Doc 08 §8 groups: Diagram, Canvas, Project are studio-specific by construction) |

**The test for any new surface:** *would this behave identically in SQL Studio and DSA Studio?* If yes
it belongs to the platform. If it needs a conditional on the domain, it belongs to the studio. **A
shared component with a growing domain switch inside it is the generic screen arriving by
increments** — and that is the specific failure §1.1 forbids.

`[OPEN]` Where exactly the shared/per-studio seam falls in code is **Phase 2**. This table states the
*requirement*; it does not pre-empt the design, and it must be revisited against `S8`'s findings.

---

## 5. Cost — recorded as approved, not as fact

Verbatim in substance from owner-review §F.6.

| | |
|---|---|
| **Feature scope added** | **None.** Not one module, unit or engine. |
| **Engineering scope added to v0.1** | A real token system · state coverage across every surface · three breakpoints · a test baseline |
| **Estimate** | **`[UNVALIDATED]` +20–35% on v0.1's engineering half** |
| **Content scope** | **Unaffected** — and content is the larger half of the work (Doc 07 §6) |
| **Risk effect** | **Raises `R25`.** Ten new criteria against a version that had already gained three items. `R25` is **owner-owned**, and this is an owner-originated expansion. Recorded in Doc 09 `R25`. |
| **The trade** | Owner decision **Q-11** — the v0.1 curriculum from ~30 units to ~12, ending at the duplicate-row join. Removes **40–60 h** of authoring plus **9–27 h** of review. Recorded in Doc 10 §5.1. |

> **Twelve units at a professional standard is a better first release than thirty at a rough one.**

`[CONSTRAINT]` **The +20–35% figure has no derivation.** It is a judgement with no velocity data
behind it, like every other figure in this programme. It must not be quoted as a measurement, and the
timeline in Doc 10 §7 is **deliberately left unchanged** rather than adjusted by an invented saving.

---

## 6. How each criterion is verified

A criterion with no stated verification method is an intention. These are the methods; **none of them
has been run**, because no code exists.

| ID | Method | Who / what performs it | Automatable? |
|---|---|---|---|
| `Q-G1` | Scripted end-to-end runs over ≥ 3 distinct concepts, covering `J1`'s 8 and `J2`'s 7 steps **`[AMENDED 2026-12-05]`** | Integration test + manual walkthrough | Partly |
| `Q-G2` | **Enumeration**: list every state, assert each names a next action | Checklist + test per state | Partly — the *presence* of a message automates; its *usefulness* does not |
| `Q-G3` | Test asserting a locked prediction cannot be altered after execution begins | Unit + integration test | **Yes** |
| `Q-G4` | Three behaviours observed on a clean profile: disclosure, storage request, export prompt | Manual + test | Partly |
| `Q-G5` | Rendered check at the three breakpoints; assert the < 768 px limitation notice exists | Visual + DOM test | Partly |
| `Q-G6` | Two instrumented metrics, reported separately, on real mid-range hardware | Instrumentation (`S1`) + CI assertion | **Yes**, once `S1` sets the numbers |
| `Q-G7` | Console and unhandled-rejection capture across the ten core flows | **Yes** — CI | **Yes** |
| `Q-G8` | **A stranger adds one unit using only the guide.** Time it. | A real person who is not the maintainer | **No** |
| `Q-G9` | Engine test suite runs headless with no UI dependency; content CI green | **Yes** — CI | **Yes** |
| `Q-G10` | Lint/grep for ad-hoc values + review every surface against the token set | Lint + review | Partly |

**Three of ten are fully automatable** (`Q-G3`, `Q-G7`, `Q-G9`), **one is not automatable at all**
(`Q-G8`), and the rest are partly. The partial ones are where a gate quietly becomes a formality: an
enumeration nobody re-runs after the next feature is not a gate.

`[OPEN]` **`Q-G8` needs a person who is not the maintainer**, which makes it the fourth
participant-dependent item in the programme alongside `S2`, `S5`'s reader trial and `S11`. It is
recorded in the participant preparation plan (Doc 14 §7).

`[OPEN]` **`Q-G2`'s standard of "names a next action" is not yet operationalised.** Enumeration can
prove a message exists; it cannot prove the next action is the right one. Needs a written rubric
before v0.1's definition of done is final — Phase 3, not now.

---

## 7. What this standard does **not** cover

Stated so the gaps are not mistaken for coverage:

- **Visual quality itself.** `Q-G10` requires a token system and its consistent use. **Consistency is
  not taste.** Nothing here makes the product look good; it makes it look *coherent*. Whether the
  design is any good is a Phase 3 question with no acceptance criterion, and inventing one now would
  be theatre.
- **Educational quality.** G-E requires the review process to run. Spike `S15` asks whether that
  process *catches anything*, and `S15` is **not authorised** under owner decision Q-8. Until it is,
  G-E is a **process gate, not an efficacy gate**.
- **Content quality at the reduced scope.** Q-11 makes the curriculum smaller. Nothing here makes the
  remaining twelve units better.
- **Performance targets.** `Q-G6` requires separate measurement. The **numbers** come from `S1`.
- **Browser and device matrix.** `AC-MVP-21` already covers it; unchanged.
- **The four open owner choices** — content licence, contributor position/CLA, data retention,
  internationalisation. `Q-G4` and `Q-G8` both touch them. See Doc 16.

---

## 8. Honest status of this document

| Claim | Status |
|---|---|
| The owner has approved this standard | **True** — decision Q-10, 2026-12-04 |
| The nine gates and ten criteria are recorded as approved | **True** — verbatim in substance from the owner-review report |
| Any criterion has been met | **False — none.** No code exists. |
| Any criterion has been validated as *achievable* | **False.** Three (`Q-G5`, `Q-G6`, `Q-G10`) assume capabilities whose cost is unmeasured. |
| The +20–35% cost estimate is derived | **False.** `[UNVALIDATED]` judgement. |
| The standard is complete | **Unknown.** It closes the ten gaps the review found. A review by one person who also wrote the documents being reviewed finds fewer gaps than two people would. |
| Independent design or educational review exists | **False.** Explicitly recorded as a standing limitation in Doc 01 §principles 11–12. |

`[CONSTRAINT]` This document is **self-assessed**, like the rest of Phase 0.5. Adopting a quality
standard is not evidence of quality. The first real evidence arrives when `Q-G7` fails on a real
build.

---

## 9. What this does not authorise

| Not authorised | Reason |
|---|---|
| **Phase 2 or architecture work** | Owner decision **Q-9** — explicitly withheld. §4's table is a *requirement*, not a design. |
| **Design work, tokens, components, visual identity** | Phase 3. `Q-G10` requires a token system to **exist**; choosing its values is not authorised. |
| **Any implementation** | Q-9. |
| **Expanding `C-14`** | Owner decision **Q-3** fixed it at five items. |
| **Restoring the 30-unit curriculum** | Owner decision **Q-11**, and Doc 10 §5.1's constraint: the two halves of the trade move together. |
| **Adding an eleventh `Q-G` criterion** | Needs a separate owner decision. The owner-review report explicitly named *"what it does not justify: starting design or architecture now."* |

---

## 10. Traceability

| Carries | Into |
|---|---|
| Nine gates, ten criteria | `12-acceptance-criteria.md` §2 (status), `../decisions/OWNER-DECISIONS-2026-12-04.md` Q-10 |
| `Q-G3` prediction locking | Doc 03 §10 (L2 measurement), Doc 08 §8 |
| `Q-G4` P12 non-silence | Doc 01 principle 12, Doc 09 `R15` |
| `Q-G5` breakpoints | Doc 08 §7 |
| `Q-G6` / `AC-Q-C14-5` | Doc 08 §7.1, spike `S1` (Doc 14) |
| `Q-G8` authoring guide | Doc 07 §5, Doc 09 `R18`, participant plan (Doc 14 §7) |
| `Q-G9` engine testability | Doc 06 AC-4 |
| `Q-G10` token system | §4, Phase 3 |
| Studio non-negotiability (§1.1, §4) | Doc 02 (module architecture), Doc 06 (boundaries), ADR-0004 addendum |
| Cost and the Q-11 trade | Doc 10 §5.1, Doc 09 `R25`, Doc 07 §6 |
