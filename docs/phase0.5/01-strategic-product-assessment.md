# 01 — Strategic Product Assessment

Phase 0.5 · Odyssey · 2026-12-03

---

## 1. What Odyssey is

**Odyssey is an interactive environment for understanding how software actually works, and for
proving you can engineer it.**

Not a course library. Not a problem bank. Not a diagram tool. An environment in which a learner
reads a concept, watches a real machine execute it, changes the inputs, gets it wrong, debugs
it, builds something with it, and ends holding evidence they can do it.

The product's shape is a **journey with a destination**: enter unable to write a line of code,
leave able to design, build, debug, deploy and defend a real system.

### The two claims everything rests on

1. **What we show you actually happened.** Real engines, real execution, real plans, real
   traces. Where something is modelled, it is labelled as modelled.
2. **We only say you have learned something when you have demonstrated it.** Not when you
   opened a page or watched an animation.

Both are falsifiable, and we have built verification for both (NFR-207 reconciliation; the
competency model in Document 03). That is the difference between a principle and a slogan.

---

## 2. What Odyssey is not

Stated as firmly as what it is, because each of these is a direction the product could drift
into while appearing to succeed.

| Not | Why this matters |
|---|---|
| **A LeetCode clone** | Problem volume is not the product. A platform with 3,000 problems and no understanding layer is the thing we exist to replace. |
| **A tutorial or video library** | Reading and watching are the mechanisms whose failure created the opportunity. |
| **An interview-cram tool** | Interview readiness is a *by-product* of competence. Optimising for it directly produces people who pass screens and cannot work. This is why interview prep is a cross-cutting mode, **not** a module — see Document 02. |
| **A feature showcase** | "Most comprehensive" is not the goal. Coherence is. A module that cannot be done honestly should not exist. |
| **A credential issuer** | We will not issue certificates implying external accreditation we do not have. Evidence of work, yes. Fake credentials, no. |
| **A gamified habit app** | Streaks and badges measure attendance. We measure capability. |
| **An AI tutor** | Hint and recommendation logic stays transparent and locally computable. A black box contradicts a product whose thesis is making the invisible visible. |
| **A hosted-only service** | Self-hostable, or the single-maintainer risk has no mitigation. |

---

## 3. The problem

Four mechanisms dominate programming education — written tutorials, recorded video, problems
with hidden tests, and multiple-choice quizzes. All four share one defect: **the learner never
observes what the machine did.**

The resulting failure mode is specific and extremely common. People can pass a quiz on `JOIN`
syntax and cannot predict what a `LEFT JOIN` returns when the right table has duplicate keys.
They can write a recursive function from a template and cannot say what is on the stack. They
have memorised **shapes** without building a **model of the machine**.

Three consequences follow, and they compound:

- **They cannot debug.** Debugging *is* reasoning about actual execution. Without a machine
  model there is nothing to reason with, so errors feel like verdicts rather than information.
- **They cannot transfer.** The moment the problem stops matching a memorised shape, they stop.
- **They cannot defend a decision.** They can produce an answer and not say why it is right,
  which is exactly where interviews and real engineering work both break down.

**Odyssey's bet:** if you watch the real machine do the real work, with your own inputs, you
build the model instead of memorising the shape — and the model transfers, debugs and explains.

### The second problem Phase 0 missed

Even a learner who understands every concept in isolation has not engineered anything. Phase 0
taught concepts and stopped. **Understanding is necessary and not sufficient**; the gap between
"knows what a REST API is" and "has built, tested, containerised and deployed one" is where
most self-taught learners actually stall. That gap is why Document 04 (Project Engineering Lab)
and Document 05 (Engineering Practice) exist.

---

## 4. Who it serves

Carried from Phase 0, with the correction that Phase 0's personas were reasoned constructions,
not research — still true, still `[OPEN]` under validation.

| | Persona | Primary need | Served by |
|---|---|---|---|
| P1 | Absolute beginner | Zero-install start; errors as information | M01, M04, M08 |
| P2 | Self-taught career switcher | Convert pattern-matching into models; **produce evidence of capability** | M03, M04, M09, **M10** |
| P3 | Interview-prep working developer | Dense, skippable, deep-linkable | M03, M04, M06, Interview mode |
| P4 | Engineer moving to architecture | Break a system and watch it fail | M06, M07 |
| P5 | Educator | 60 students running a real database in a minute | All; M04 first |
| P6 | Self-hoster / contributor | One-command run; add content without touching code | Content platform (Doc 07) |
| **P7** | **CS student** `[RECOMMENDED]` | Theory made concrete: OS, networks, architecture as interactive, not textbook | **M08, M09** |

**P7 is new.** Phase 0 omitted the CS student, which was an oversight: they are a large,
motivated audience whose coursework is precisely the theory Odyssey can make interactive, and
they are the natural audience for the narrowed M08. Adding them required no new module.

### The skill-level problem

The product must serve P1 and P4 without either being insulted. Phase 0's answer — nothing
gated, everything deep-linkable, prerequisites advisory — is correct and `[CONFIRMED]`. Document
08 extends it with explicit entry-level selection and density controls.

---

## 5. Differentiation

| Compared with | They do well | Odyssey adds |
|---|---|---|
| LeetCode / HackerRank | Volume, judging | Why it behaves that way; visualising *your wrong code* |
| Python Tutor | Genuine step-through | Curriculum, assessment, progression, breadth |
| Compiler Explorer | Real compilers | Pedagogy — it teaches experts nothing new about teaching |
| DB Fiddle / SQLZoo | Real queries | Visual pipeline + real plan + structured path |
| Coursera / Khan | Structured pedagogy | Real engines and real execution |
| draw.io / Excalidraw | Diagramming | Simulation — architectures that run traffic and fail |
| Bootcamps | Projects, accountability | Free, self-paced, and the understanding layer underneath |

**The defensible position is the intersection: genuine execution plus genuine pedagogy plus
integrative projects.** Each exists separately. No product combines them, because each is
individually hard and the combination is unglamorous work. That is the moat and also the
reason this takes years.

---

## 6. Defining principles

Phase 0's ten principles are `[CONFIRMED]` unchanged. Phase 0.5 adds two, both arising from
gaps found in this review.

| # | Principle | Status |
|---|---|---|
| 1–10 | Phase 0's principles (genuine execution; genuine visualisation; curated animations distinguished from real traces; interactive experimentation; learning through mistakes; practical experience; progressive competency; open and self-hostable; no mandatory paid APIs; honest disclosure of limits) | `[CONFIRMED]` |
| **11** | **Educational correctness is verified, not assumed.** Technical reconciliation proves a visualisation matches the engine. It does not prove the lesson teaches the right thing. Content correctness requires its own review process. | **`[CONFIRMED]`** — owner decision Q-5. Doc 07 §5, risk `R14`. **Standing limitation: see below.** |
| **12** | **The learner keeps what they produce.** Work, progress and evidence are exportable and portable. We do not hold a learner's record hostage, and we do not let a browser silently delete it. | **`[CONFIRMED]`** — owner decision Q-5. Risk `R15`; acceptance criterion `AC-Q-G4`. |

Principle 11 is the most important addition in Phase 0.5. **A platform that honestly visualises
an execution while explaining it incorrectly has failed its purpose more completely than one
that fakes an animation** — the learner is confidently misled and has no way to detect it.

`[CONSTRAINT]` **Standing limitation on principle 11 `[OWNER-APPROVED Q-5.2]`.** While `R18`
(contributor onboarding) carries a **High** residual, educational review **is self-review by the sole
maintainer**. The nine-point checklist (Doc 07 §5) makes that review systematic rather than
impressionistic, and spike `S15` would measure its detection rate — but `S15` measures the
maintainer's *own* detection rate, not an independent reviewer's, and **`S15` is not authorised**
under owner decision Q-8 (it was left optional). Therefore:

- **Odyssey must not claim that independent educational review exists.** It does not.
- `R14` stays at **medium-high residual indefinitely**, not provisionally.
- Principle 11's mitigation chain terminates in `R18`, a High-residual risk outside engineering
  control. That dependency is now explicit rather than implied.
- The first domain-expert contributor's first responsibility remains educational review.

---

## 7. Long-term ambition

Ten modules and three cross-cutting subsystems (Document 02). The destination is a learner who
can:

understand the machine → learn a language → reason about execution → solve algorithmic
problems → work with data → design objects → design systems → simulate failure → work like an
engineer → **build and ship something real** → and **demonstrate all of it on evidence.**

The last two are Phase 0.5's addition and they are what make the arc terminate in competence
rather than in knowledge.

---

## 8. Honest limitations

A product claiming honesty must be honest about itself first. None of these are hypothetical.

| Limitation | Reality |
|---|---|
| **Scope is multi-year** | Full vision is at least an order of magnitude larger than the MVP (the multiple is not estimable with the data available — correction G-3). Single maintainer. v1.0 is years away — see Document 10 §7 for the only timeline figure. |
| **System B may never support 12 languages** | Tracing a learner's own code is research-grade for C/C++/Rust/Go. We may permanently support 1–2 languages, and will say so rather than claim 12. |
| **No real concurrency in the SQL MVP** | A client-side engine cannot produce genuine lock contention. Isolation and deadlock lessons are labelled modelled. |
| **Simulation is modelled, not measured** | M07's metrics are the output of our model. They are not production measurements and will never be presented as such. |
| **Diagram↔code is one-directional** | No automatic round-trip consistency guarantee — see Document 02, M05. Promising it would be dishonest. |
| **Free to the learner ≠ free to run** | MVP ≈ $0–5/month. M09/M10 and multi-language execution are materially non-zero. |
| **Personas are unvalidated** | Reasoned constructions. The premise is untested until real learners are observed. |
| **All NFR numbers are unvalidated** | Estimates, not measurements, until Phase 1. |
| **Content may age** | Tooling and best practice move; M09 ages fastest. Needs a review cadence (risk `R19`). |
| **We cannot certify anyone** | We can produce evidence of work. We cannot confer accreditation and will not imply it. |
| **No revenue model** | Sustainability rests on near-zero cost and contributors. This caps how far execution infrastructure can scale. |

---

## 9. Strategic verdict

Phase 0's foundations are **sound and are retained in full.** Its hard calls — ship one module
properly, anchor on the only module that proves the thesis without unsolved research, defer
research-grade work, refuse to fake anything — all survive this review and are reinforced by it.

Phase 0's defect was not its judgment. It was **incompleteness at the end of the arc**: it
taught understanding and stopped short of engineering, and it under-built the content subsystem
its own risk register had identified as the most likely cause of failure.

Phase 0.5 closes those gaps in the **vision** while changing **nothing** about committed
delivery scope. The MVP remains the SQL Mastery Studio. The next thing built remains the SQL
Mastery Studio. The vision is now larger and the plan is not.
