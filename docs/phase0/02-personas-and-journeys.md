# 02 — Personas & User Journeys

Phase 0 · Odyssey · 2026-12-03

`[CONSTRAINT]` These personas are **evidence-light**. They are reasoned constructions from the
product brief and from well-documented learner failure modes, not from interviews. That is an
honest limitation of a solo Phase 0, and it is a real risk — persona-driven design built on
assumed personas can be confidently wrong. Validating P1 and P3 with ~5 real learners each is
the cheapest high-value activity available in Phase 1. Tracked as `RQ-10`.

---

## 1. Personas

### P1 — Aarav, the absolute beginner `[PRIMARY]`

| | |
|---|---|
| **Age / context** | 19, second-year degree student, non-CS or weak-CS curriculum |
| **Current skill** | Has never written a working program. Has typed code from a video and watched it fail. |
| **Goal** | Become someone who can actually build things |
| **Motivation** | Employability, and the feeling of competence |
| **Time available** | 45–90 min bursts, evenings, inconsistent |
| **Device** | Mid-range laptop, 8 GB RAM, Chrome. Sometimes a phone. |
| **Fears** | That he is "not a maths person"; that everyone else already understands |

**What defeats him today:** setup. Installing PostgreSQL to learn SQL is a wall he will not
climb; he will quit at the connection-string error. He also cannot distinguish *not understanding
the concept* from *having a typo*, so every error feels like evidence he is incapable.

**What Odyssey must do for him:** work instantly with zero installation, explain errors in
human language, and show him the machine's actual behaviour so a wrong answer becomes
information rather than a verdict on his intelligence.

**MVP relevance:** **High.** Zero-install, browser-run Postgres is precisely his unblocking.

---

### P2 — Priya, the self-taught career switcher `[PRIMARY]`

| | |
|---|---|
| **Age / context** | 26, non-engineering graduate, 8 months of self-study, building a portfolio |
| **Current skill** | Can write working code by pattern-matching; shaky on *why* |
| **Goal** | Pass technical interviews and get a first developer role |
| **Motivation** | Career change under time and money pressure |
| **Time available** | Disciplined, 2 h/day |
| **Device** | Laptop, primary learning machine |
| **Fears** | That her gaps will be exposed in an interview; that free resources are not enough |

**What defeats her today:** she can produce a `GROUP BY` that runs but cannot explain what the
database did, so she cannot answer the follow-up question. She has breadth with no foundations,
and she knows it.

**What Odyssey must do for her:** convert pattern-matching into mental models, and give her the
"why" layer she can speak out loud in an interview.

**MVP relevance:** **Highest.** She is the MVP's sharpest fit — SQL is interview-critical,
she is motivated, and the understanding gap is exactly what the pipeline view closes.

---

### P3 — Rahul, the interview-prep working developer `[PRIMARY]`

| | |
|---|---|
| **Age / context** | 27, 3 years as a backend developer, preparing to switch companies |
| **Current skill** | Competent and shipping. Weak on window functions, query optimisation, system design. |
| **Goal** | Clear interviews at a stronger company |
| **Motivation** | Compensation and scope |
| **Time available** | Scarce — 30–45 min, late, tired. Impatient with basics. |
| **Device** | Good laptop, two monitors |
| **Fears** | Wasting scarce time on content below his level |

**What defeats him today:** everything is either far too basic or an unexplained expert answer.
He needs to jump straight to window functions and index behaviour without a beginner's tour.

**What Odyssey must do for him:** let him skip, start anywhere, and be dense. Any forced
linear path loses him in one session.

**MVP relevance:** **High** — if and only if deep-linking and skipping work from day one. This
persona is the main argument against a locked sequential curriculum.

---

### P4 — Meera, the engineer moving toward architecture `[SECONDARY]`

| | |
|---|---|
| **Age / context** | 33, 9 years' experience, senior engineer becoming a tech lead |
| **Current skill** | Strong coder. Has never designed a system under real failure conditions. |
| **Goal** | Reason confidently about scale, failure and trade-offs |
| **Time available** | Very scarce, weekends |
| **Fears** | Being exposed as "the person who only writes services" |

**What defeats her today:** system design content is either interview trivia or a conference
talk. Nothing lets her *break* an architecture and watch what happens.

**MVP relevance:** **None.** She is served by M07, the last module. Documented to keep the
long-term vision honest and to stop the MVP being over-generalised on her behalf.

---

### P5 — Suresh, the educator `[SECONDARY]`

| | |
|---|---|
| **Age / context** | 41, lecturer / bootcamp instructor, 60 students a term |
| **Goal** | Teach joins without 60 students failing to install a database |
| **Needs** | Shareable links, projector-legible visuals, reset-to-clean exercises, no logins |

**Why he matters disproportionately:** he is a distribution channel. One Suresh delivers 60
learners. His requirements are cheap — deep links, large readable visuals, a reset button —
and all five are already MVP requirements for other reasons. `[RECOMMENDED]` serve him in v0.1
by not breaking these, not by building for him.

**MVP relevance:** **Medium**, at near-zero marginal cost.

---

### P6 — Dev, the self-hoster / contributor `[SECONDARY]`

| | |
|---|---|
| **Context** | Developer who found the repo; wants to run it, fork it, or contribute |
| **Needs** | One-command local run, clear architecture docs, honest licence file, scoped issues |

**MVP relevance:** **Medium.** An open-source project with no contributors is a solo project
with extra admin. `R10` (single-maintainer bus factor) is mitigated mainly through him, so
the self-host and documentation requirements are load-bearing, not courtesy.

---

### Persona → module coverage

| Module | P1 Aarav | P2 Priya | P3 Rahul | P4 Meera | P5 Suresh | P6 Dev |
|---|---|---|---|---|---|---|
| M04 SQL **(MVP)** | ●●● | ●●● | ●●● | ○ | ●●● | ●● |
| M01 Foundations | ●●● | ●● | ○ | ○ | ●●● | ○ |
| M03 DSA | ● | ●●● | ●●● | ● | ●● | ○ |
| M02 Languages | ●● | ●●● | ●● | ● | ●● | ○ |
| M05 LLD | ○ | ●● | ●●● | ●●● | ● | ○ |
| M06 HLD | ○ | ● | ●●● | ●●● | ● | ○ |
| M07 Simulation | ○ | ○ | ●● | ●●● | ●● | ● |
| M08 CS Fundamentals | ●● | ●●● | ●● | ● | ●●● | ○ |

●●● critical · ●● useful · ● marginal · ○ irrelevant

**Reading of this table:** the MVP module is the only one that is critical to three of the
three primary personas simultaneously. That is independent corroboration of `ADR-0002`.

---

## 2. User journeys

### J1 — First contact to first understood query `[MVP CRITICAL PATH]`

**Persona:** P1 Aarav · **Trigger:** a link from a forum · **Target:** under 10 minutes

| Step | What he does | What the product does | Failure mode we are designing against |
|---|---|---|---|
| 1 | Lands on the page | States in one line what this is and offers "Start" — no signup | A marketing page. He leaves. |
| 2 | Clicks Start | Real Postgres boots in-browser; a populated table is on screen | A spinner with no explanation. He assumes it's broken. |
| 3 | Reads the lesson | Explains a table as rows and columns, in plain words, with the real table beside it | Jargon before definition |
| 4 | Runs the prefilled `SELECT` | Real rows return, with row count and timing | — |
| 5 | **Opens the pipeline view** | Shows the engine reading the table and handing rows back | **The moment of product value** |
| 6 | Edits it himself, adds `WHERE` | Re-executes; pipeline now shows a filter stage and which rows were dropped | — |
| 7 | Makes a typo | Plain-English error above the raw engine error, pointing at the position | Raw `syntax error at or near` only. He reads it as failure. |
| 8 | Fixes it, succeeds | Lesson marks exercise complete — **not** the concept mastered | Equating completion with mastery (forbidden by rule 4) |

**Acceptance:** he writes and *understands* a filtering query within 10 minutes, having
installed nothing. If this journey does not work, the MVP has failed regardless of feature count.

---

### J2 — The wrong query becomes the lesson `[MVP CRITICAL PATH]`

**Persona:** P2 Priya · **Trigger:** a join exercise returns 847 rows instead of 200

This is the journey most platforms do not have at all, and it is where Odyssey's principle 6
earns its keep.

1. She writes a `JOIN` and gets far too many rows. It *ran* — so there is no error to read.
2. The result panel notes the row count and that it differs from the expected shape.
3. She opens the pipeline view. The join stage shows one `customers` row fanning out to
   multiple `orders` rows — the duplicate-key fan-out, drawn.
4. She sees the cause is her data model understanding, not her syntax.
5. She adds `DISTINCT`, sees it mask rather than fix the problem, and the lesson names that trap.
6. She fixes the join condition and the fan-out disappears from the visualisation.
7. She can now explain, out loud, why a join multiplies rows. **That sentence is the product's output.**

**Design requirement extracted:** a query that executes successfully but is *semantically*
wrong must be as well-supported as one that errors. Most platforms only handle the latter.

---

### J3 — The impatient expert `[MVP CRITICAL PATH]`

**Persona:** P3 Rahul · **Trigger:** searching "window functions explained" · **Budget:** 30 min

1. Arrives deep-linked at the window-functions lesson. **No onboarding, no path gate, no login.**
2. Skips the explanation; goes straight to the editor.
3. Writes a `ROW_NUMBER() OVER (PARTITION BY ...)` from memory, runs it against the real engine.
4. Opens the pipeline and sees the partitioning and ordering applied — confirming his mental model
   in seconds, which is all he wanted.
5. Switches to the physical plan, reads real node timings, tries an index, re-runs, compares.
6. Leaves. Returns three days later to a different deep link.

**Design requirements extracted:** every lesson and exercise is independently addressable by
URL; nothing is gated behind sequence; progress is recorded without an account; the physical
plan view is reachable in one action. `[CONFIRMED]` — these are now MVP requirements.

---

### J4 — Classroom use `[MVP, zero extra build]`

**Persona:** P5 Suresh

1. Shares one URL with 60 students; all of them are running a real database within a minute.
2. Projects the pipeline view; it is legible from the back row.
3. Students break their own databases freely; one click resets to clean.
4. No accounts are created, so no institutional data-protection review is triggered.

**Requirement extracted:** `[CONFIRMED]` reset-to-clean per exercise; visualisation legible at
projector scale; account-optional. All three already exist for other reasons — hence zero extra build.

---

### J5 — Self-hosting `[MVP]`

**Persona:** P6 Dev

1. Finds the repo, reads an honest README that states the real scope and real cost.
2. Runs one documented command and has it serving locally in under 15 minutes.
3. Reads `docs/` and can locate where a new lesson is authored without reading source.
4. Opens a scoped issue or adds a lesson.

**Requirement extracted:** `[CONFIRMED]` content authoring must be data/content-driven, not
code changes, or no contributor will ever add a lesson. This is a real architectural constraint
on the curriculum format and feeds `RQ-07`.

---

### J6 — The long journey `[POST-MVP, vision integrity]`

**Persona:** P1 Aarav, 18 months later. Not buildable yet; recorded so the modules are
sequenced toward a coherent destination rather than accumulating.

Foundations (M01) → a first language (M02) → DSA with real visualisation of his own code (M03)
→ SQL, which he already has (M04) → object-oriented design (M05) → architecture (M06) →
breaking his own architecture under simulated load (M07). He enters unable to write a line and
leaves able to reason about a distributed system. **That arc is the name of the product.**
