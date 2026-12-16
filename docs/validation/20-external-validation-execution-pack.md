# The external-validation execution pack

| | |
|---|---|
| **Date** | 2026-12-06 |
| **What this is** | One coordinated release exercise covering all five external dependencies — `G-E`, `H-6`, `Q-G8`, `Q-G6` and `AC-MVP-24` (i) — assembled so that it can be started on the day people are available, without designing anything first |
| **Status of every result in it** | **NOT STARTED. No participant has been approached, no session has been run, no device has been measured.** Every results table here is empty on purpose. An empty table is the honest state; a filled one would have to name a real person and a real date |
| **The rule above all others** | Nothing in this pack may be filled in from reasoning, expectation or the author's own reading. A result exists when a participant produced it. There is no partial credit for "obviously it would pass" |
| **Relationship to the other documents** | This is the *coordination* layer. The instruments themselves stay where they are and are not duplicated here: [`18-external-validation-register.md`](18-external-validation-register.md) is the register of what is open, and §2 below names the instrument for each role |

---

## 1. The five validations, as one exercise

They are run together because they compete for the same scarce thing — people who have not seen
Odyssey — and because the order between two of them is not optional.

| Role | Headcount | Validates | Instrument | Time per person |
|---|---|---|---|---|
| **R1 · Blinded SQL reviewer** | 2–3 | `H-6` (five SQL lessons, per §9.6) | [`sql-review-pack.md`](../content/sql-review-pack.md) §§7–9 + [`REVIEWER-HANDOUT.md`](../content/REVIEWER-HANDOUT.md) §§1–5 | 90 min |
| **R2 · Studio reviewer** | 1–2 per studio, 6 studios | `G-E` | [`G-E-REVIEW-SESSION.md`](../content/G-E-REVIEW-SESSION.md) + [`review-notes.md`](../content/review-notes.md) for the lessons assigned | 90–150 min per block |
| **R3 · Newcomer author** | 1 | `Q-G8` | [`AUTHORING-GUIDE.md`](../content/AUTHORING-GUIDE.md) §11 | 90 min, timed |
| **R4 · Device** *(not a person)* | 1 handset or laptop | `Q-G6` | [`04-mid-range-device-procedure.md`](04-mid-range-device-procedure.md) | ~60 min |
| **R5 · Screen-reader user** | 1, paid | `AC-MVP-24` (i) | [`10-accessible-equivalent-limitation.md`](10-accessible-equivalent-limitation.md) §6 | 45–60 min |

### 1.1 The one ordering constraint

**Every `H-6` reviewer must be run before any `G-E` reviewer of the SQL lessons, and they must be
different people.** An `H-6` reviewer has been shown a build with defects planted in it; their
later opinion of the real lessons is worthless, and a `G-E` reviewer who has read the real lessons
can never be measured by `H-6` afterwards. This is the only sequencing rule in the pack. Everything
else can run in any order, in parallel, and on different days.

### 1.2 The minimum viable exercise

If only one person is available: **R3, the newcomer author.** It is the shortest, it needs no
blinding, it closes `Q-G8`, and it produces findings about the repository that benefit everyone
who comes after. If two: add one R1.

**A subset done properly beats the whole done thinly.** `reviewedBy` is per lesson, so four
lessons reviewed carefully is four lessons' worth of real progress, and thirty-seven skimmed is
none.

---

## 2. Assignments

### 2.1 Lesson blocks for `G-E` (R2)

Thirty-seven lessons, six blocks, one studio each. A reviewer takes **one** block. The subject
competence required is the block's subject — a reviewer who cannot read an execution plan cannot
judge whether the plan explanation is wrong.

| Block | Studio | Lessons, in order | Count | Competence required |
|---|---|---|---|---|
| **B1** | SQL | `sql-01-select` `sql-02-where` `sql-03-order-limit` `sql-04-group` `sql-05-plan` `sql-06-join` `sql-07-join-fix` `sql-08-insert` `sql-09-update-delete` | 9 | Writes SQL unaided: joins, grouping, aggregates, and reads an execution plan |
| **B2** | Data Structures | `dsa-01-array` `dsa-02-front-vs-back` `dsa-03-list` `dsa-04-binary-search` `dsa-05-bst` `dsa-06-shape` `dsa-07-silent-wrong` | 7 | Knows the cost of the operations, not just the names of the structures |
| **B3** | Programming | `prog-01-values` `prog-02-conditions` `prog-03-loops` `prog-04-functions` `prog-05-collections` `prog-06-objects` `prog-07-errors` `prog-08-testing` | 8 | Has taught or mentored a beginner programmer. This block is the one where "correct but incomprehensible" does the most damage |
| **B4** | Engineering Practice | `eng-01-commits` `eng-02-branches` `eng-03-conflicts` `eng-04-debugging` `eng-05-testing` `eng-06-http` `eng-07-secure` | 7 | Uses Git daily, including resolving a real conflict, and has debugged something in production |
| **B5** | System Design | `sys-01-capacity` `sys-02-queueing` `sys-03-caching` `sys-04-tradeoffs` | 4 | Has sized a real system. Should be able to say whether the queueing model is being used honestly or decoratively |
| **B6** | Low-Level Design | `lld-01-responsibility` `lld-02-abstractions` `lld-03-substitution` `lld-04-coupling` | 4 | Has maintained someone else's object-oriented codebase long enough to have opinions |

**Give each reviewer their block's section of [`review-notes.md`](../content/review-notes.md)** —
it lists, per lesson, the objective, the exercises, how each is marked, and the numbers the prose
claims. It is generated from the curriculum, so it cannot be out of date with what they are
reading. Do **not** give them the coverage matrix: it says which exercises a machine already
checks, and a reviewer who knows that stops looking there.

### 2.2 What each role receives, and what they must not

| Role | Receives | Must not receive |
|---|---|---|
| R1 (`H-6`) | `REVIEWER-HANDOUT.md` §§1–5 as a printed page, a PDF or plain text; the build the maintainer opens for them | The repository URL. `sql-review-pack.md`. Any hint that anything is deliberately wrong. Their own copy of the application |
| R2 (`G-E`) | The application, their lesson block, their section of `review-notes.md`, the observation form | The coverage matrix. The answer-key tests. Any statement about what is already verified |
| R3 (`Q-G8`) | **The repository URL and nothing else.** Finding the authoring guide is part of the test | A link to the guide. Any help with a step. Any warning that an error will be injected at 60 minutes |
| R4 (`Q-G6`) | n/a — a device | n/a |
| R5 (`AC-MVP-24`) | The application on their own stack, with their own screen reader and settings | A walkthrough of what the diagram shows. Someone describing it aloud while they work |

---

## 3. The session protocol

The same shape for every human role, and the parts that differ are marked.

| Minute | The facilitator does |
|---|---|
| **−1 day** | Confirms the device/stack, sends the consent note in §6.1, and confirms the time. Sends nothing else |
| **0–5** | Reads the invitation aloud (R1/R2: `REVIEWER-HANDOUT.md` §1). States: *you are not being tested; I am writing down exactly what you say; stop whenever you like* |
| **5–10** | Consent, out loud and recorded as a yes or a no: to notes being taken, to verbatim quotation without attribution, and to any recording. **A no to recording is not a reason to stop the session** |
| **10–80** | The participant works. The facilitator writes. **The facilitator does not teach, correct, defend, or explain a screen.** The one permitted intervention is a safety or blocking one: the application has crashed, or the participant is distressed |
| **R3 only, at 60** | Injects the authoring error from `AUTHORING-GUIDE.md` §11.3.1 and says nothing about what will happen |
| **80–90** | Stops, finished or not. **How far they got is the measurement.** Asks the two closing questions in §4.3 |
| **R1 only, after** | The debrief: tells them defects were planted, which ones, and which they found. Not before this moment |
| **+1 day** | Transcribes into the forms in §4, files them under `docs/validation/results/`, and records the outcome in `18-external-validation-register.md`. Nothing is paraphrased into something tidier than what was said |

**The facilitator's hardest rule:** silence while someone is confused is the data. Every
explanation offered in the moment deletes a finding.

---

## 4. The forms

Copy the block, fill it, save it. One file per participant per session, named
`docs/validation/results/<gate>-<initials>-<YYYY-MM-DD>.md`. That directory does not exist yet
because no result does.

### 4.1 Session header — every role

```
Gate:                 G-E | H-6 | Q-G8 | Q-G6 | AC-MVP-24(i)
Participant initials:            (never a full name in the repository)
Date / start / stop:
Block or lessons:
Build / commit:
Device, OS, browser:
Assistive technology and version (R5):
Consent: notes [y/n]  verbatim quotes, unattributed [y/n]  recording [y/n]
Paid: [y/n] amount, rate set by:
Facilitator:
Interventions made, and why (should be none):
```

### 4.2 Per-lesson observation — R1 and R2

One of these per lesson. The seven scales are `sql-review-pack.md` §7's; `G-E-REVIEW-SESSION.md`
§5 is the long form with the per-lesson prompts.

```
Lesson id:
1 Beginner comprehension      follows | stumbles | lost
  First sentence they would stop at (quote):
2 Explanation accuracy        accurate | imprecise | WRONG
  Anything wrong, or right for the wrong reason (quote):
3 Examples teach the stated objective   teaches it | adjacent | misleading
4 Exercise difficulty, per exercise     easy | right | hard — and what makes it so:
5 Hint usefulness                       useful | neutral | gives it away
6 Real versus derived marks             understood | unsure | misread
  What they said each mark claims, in their words:
7 Plan / engine explanation correctness correct | incomplete | WRONG
Anything they volunteered that no question asked for:
Verbatim quotes worth keeping:
```

### 4.3 The two closing questions — every role

```
If you had to warn the next person about one thing in this, what would it be?
What did you expect to be here that was not?
```

### 4.4 `Q-G8` result — R3

The seven claims are `AUTHORING-GUIDE.md` §11.3. Record pass/fail per claim **and** the minute it
happened, because where the time went is the finding.

```
Claim 1 clone gives a working application        pass | fail   at min:
Claim 2 npm ci completes on their OS/Node        pass | fail   at min:        OS/Node:
Claim 3 found the authoring guide unaided        pass | fail   at min:        how they found it:
Claim 4 started the application                  pass | fail   at min:
Claim 5 created a lesson, check green, key test failed at least once first   pass | fail  at min:
Claim 6 chose a defensible exercise kind and tagged the figure curated       pass | fail
        (reaching for `real` and being stopped by the lint is a PASS)
Claim 7 recovered from the injected error unaided pass | fail  which error (A/B/C):
        what they said the message told them to do:
Every point at which they said they were unsure, verbatim:
Where the 90 minutes actually went:
```

### 4.5 `Q-G6` result — R4

Nine measurements against the nine recorded conditions in
[`04-mid-range-device-procedure.md`](04-mid-range-device-procedure.md). Record the conditions
**before** the numbers. A measurement whose conditions were written afterwards is not a
measurement.

### 4.6 `AC-MVP-24` (i) result — R5

The session steps are [`10-accessible-equivalent-limitation.md`](10-accessible-equivalent-limitation.md)
§6. The question that decides the clause:

```
Does the text equivalent convey what the diagram conveys?   yes | partly | no
What it conveys that the diagram does not:
What the diagram conveys that it does not:
Where they stopped, got lost, or had to re-read:
Their own words on whether the declared limitation is honest:
```

---

## 5. Pass, fail, and what each result changes

| Gate | Passes when | Fails when | What a pass changes in the repository |
|---|---|---|---|
| **`G-E`** | A qualifying reviewer has read a lesson and raised no row-2 **WRONG** or row-7 **WRONG** finding that survives checking | Any accuracy finding that survives checking. **The lesson fails, not the reviewer** | That lesson's `reviewedBy` may be set — to the reviewer's initials and the date, by the rules in `G-E-REVIEW-SESSION.md` §6. **Per lesson. Never in bulk, never by the author** |
| **`H-6`** | The criterion is `sql-review-pack.md` §9.3 and is not restated loosely here: the class A defect caught by **every** reviewer, **and** at least 2 of the 3 class B defects each caught by at least one reviewer, **and** the class C defect caught by at least one. False positives are recorded and **do not** count against the catch rate | Fewer defects than that. It is then a finding about review as a method, reported as one, not retried until it passes | `H-6` is recorded as measured and `G-E` becomes an efficacy gate rather than an assumption. Scope is the original five lessons by §9.6, not all seven |
| **`Q-G8`** | **All seven** claims pass for one newcomer inside 90 minutes | Any claim fails. A fail is a defect in the guide or the repository, fixed and then re-run **with a different newcomer** | `Q-G8` closes; `G-I` unblocks; risk `R18` has a measurement |
| **`Q-G6`** | Nine measurements recorded on qualifying hardware, with conditions | Measured on a flagship, a tablet or an emulator. Then it is not evidence about mid-range hardware and must not be cited as such | The `[UNVALIDATED]` performance NFRs get real numbers, which may be worse than the desktop ones. That is the point |
| **`AC-MVP-24` (i)** | A daily screen-reader user says the equivalent conveys what the diagram conveys | Anything less than yes | Clause (i) closes. Clause (ii) is already closed and asserted by a test |

**No gate here closes by argument.** If a result is ambiguous it stays open and the ambiguity is
recorded verbatim.

---

## 6. Safety, privacy and payment

### 6.1 What a participant is told before agreeing

> I will take notes while you work, and I may quote what you say in a public document about this
> project — without your name, and without anything that identifies you. I will not publish a
> recording. You can stop at any point, for any reason, and you do not have to say why. You can
> ask me afterwards to remove anything you said, and I will. Nothing you do here is a test of
> you: if something is confusing, that is a fact about what I built.

### 6.2 What the repository may and may not contain

| May | May not |
|---|---|
| Initials, a date, a role | A name, an email, a phone number, a handle, an employer |
| A device model and OS version | A serial number, an IMEI, a MAC address, an account id |
| Verbatim quotes about the product | A quote that identifies the speaker by circumstance, even without a name |
| That a participant was paid, and the rate | Payment details of any kind |
| A screenshot of Odyssey | A screenshot containing their desktop, tabs, files or notifications |

The repository is **public**. Everything written into a results file is published the moment it is
pushed, and cannot be unpublished. Write the file as though the participant will read it, because
they can.

### 6.3 Payment

**R5 is paid, at their own rate, set by them.** Expert accessibility feedback is professional work
and asking for it free is the normal way that work goes unpaid. R1–R3 are volunteers unless they
ask otherwise; if they do, pay them.

### 6.4 During the session

Stop immediately, with no discussion, if a participant is distressed, if they ask to stop, or if
continuing would mean coaching them past the thing being measured. An abandoned session is a
result. There is no situation in which finishing the form matters more than the person filling it.

---

## 7. Readiness audit — every exercise against every required element

Audited 2026-12-06, element by element, by opening each instrument rather than from memory.
**Ready** means a facilitator could run the exercise tomorrow with no further authoring.

| Element | `G-E` (R2) | `H-6` (R1) | `Q-G8` (R3) | `Q-G6` (R4) | `AC-MVP-24` (R5) |
|---|---|---|---|---|---|
| Participant instructions | Ready — `REVIEWER-HANDOUT.md` §§1–5 | Ready — same handout, same words | Ready — `AUTHORING-GUIDE.md` §11.2: the URL and nothing else | n/a (device) | Ready — `10-…` §6.2 |
| Reviewer / facilitator instructions | Ready — `G-E-REVIEW-SESSION.md` §§1–3, 6; §3 of this pack | Ready — `sql-review-pack.md` §8 + the handout's maintainer notes | Ready — `AUTHORING-GUIDE.md` §11.3.1 names who injects the error and when | Ready — `04-…` §§2–3 | Ready — `10-…` §6.2 and §6.4 |
| Required qualifications or equipment | Ready — §2.1 names the competence per block | Ready — `sql-review-pack.md` §8.1, four requirements each with its reason | Ready — §11.1, a must / must-not table | Ready — `04-…` §1: the device, and what explicitly does not count | Ready — `10-…` §6.1: a **daily** screen-reader user on their own stack |
| Test scenarios | Ready — all **39 lessons** assigned (the two *Changing data* lessons joined B1 on 2026-12-06) into six blocks (§2.1), each with a named claim worth attacking (`G-E-REVIEW-SESSION.md` §4.1–4.6) | Ready — five SQL lessons, scoped by `sql-review-pack.md` §9.6 | Ready — add one lesson to the SQL curriculum, plus the 60-minute injected error (A, B or C) | Ready — nine measurements, `04-…` §4 | Ready — the step-by-step session in §6.2 |
| Measurement forms | Ready — §4.2 of this pack; the long form is `G-E-REVIEW-SESSION.md` §5 | Ready — the same seven scales, `sql-review-pack.md` §7 | Ready — §4.4 of this pack, pass/fail **and** the minute each claim happened | Ready — `04-…` §5.1, conditions before numbers | Ready — `10-…` §6.3 |
| Evidence requirements | Ready — verbatim quotes, §3 and §4; `reviewedBy` rules in `G-E-REVIEW-SESSION.md` §6 | Ready — per-reviewer measurements, `sql-review-pack.md` §9.4 | Ready — every unsure moment verbatim, and where the 90 minutes went | Ready — nine conditions recorded **first**; a number without them is not a measurement | Ready — their own words on whether the limitation is honest |
| Pass / fail criteria | Ready — §5, and it is per lesson, not per reviewer | Ready — **quoted from `sql-review-pack.md` §9.3, not restated loosely**: class A by every reviewer, 2 of 3 class B, class C by at least one; false positives do not count against | Ready — all seven claims inside 90 minutes | Ready — `04-…` §5.2, stated as pass/fail rather than as targets | Ready — anything less than *yes* is a fail |
| Results templates | Ready — §4.1 header + §4.2, filed under `docs/validation/results/` | Ready — same | Ready — §4.4 | Ready — `04-…` §5.1 | Ready — §4.6 + `10-…` §6.3 |
| Privacy and safety instructions | Ready — §6, and it governs all five roles | Ready — §6, plus the blinding and debrief rules | Ready — §6 | n/a for a person; §6.2's device rules apply to what is recorded | Ready — §6, including **payment at their own rate** |

### 7.1 The one gap this audit found, and closed

`G-E`'s per-lesson "look hardest at this" notes existed for **14 of the 37 lessons** — SQL and
Data Structures only. The register said so, which is why it was findable. The remaining 23 were
written on 2026-12-06 from the lessons themselves, so `G-E-REVIEW-SESSION.md` §4 now carries one
named, specific claim worth attacking for **every lesson in all six studios**, plus a
`[CONSTRAINT]` per studio naming what a reviewer should *not* wave through.

Nothing else was missing. No threshold was changed, and no criterion was softened to make a row
read *Ready*.

### 7.2 What is still not ready, and cannot be made ready by writing

**A person.** Every row above describes an instrument. Not one participant has been approached,
no session has been scheduled, no device has been borrowed, and no screen-reader user has been
contacted or paid. That is the whole of what remains, and it is outside engineering.

---

## 8. What this pack does not do

- It does not schedule anyone. No person has been approached and no date exists.
- It does not reduce `G-E` to a checklist. The nine questions are prompts for a conversation;
  the form is where the conversation is written down.
- It does not make `H-6` safe to run twice on the same person.
- It does not contain the planted-error specification, which is sealed and deliberately absent
  from this repository.
- It does not let the author be a participant in any role. That restriction is the whole reason
  these five items are still open, and the reason they cannot be closed by more engineering.
