# 07 — Phase 1 Readiness Assessment

Owner review · Odyssey · 2026-12-04

**Status: READY WITH CONDITIONS.**

Phase 1 is ready for the research that depends on nobody but you. It is **not** ready for the
four pieces of work that need other people, because none of those people have been found and no
document says how they will be. Authorising the plan as a single 17-spike, 46–55-day block would
authorise four spikes that cannot start — including the one spike that can prove the whole premise
wrong.

---

## 1. What was checked

| Check | Method | Result |
|---|---|---|
| All 17 spikes exist with answers and timeboxes | read `14-revised-phase1-plan.md` in full | **Yes** — S1–S12 retained from Phase 0, S13–S17 added, each with the research question it answers and a timebox |
| Entry conditions stated | `12-acceptance-criteria.md` §3 | **Yes** — four conditions, currently blocked on `AC-05-54` (owner review) |
| Dependency ordering sound | Doc 14 §4 dependency graph | **Mostly** — one circularity, noted in §4 below |
| No code written, Phase 1 not started | `find` over the repository | **Verified** — documentation only; no spike executed |
| Participants identified | `grep -ri "recruit\|participant\|volunteer"` over all 24 documents | **No** — one hit for "recruit", inside a consequence clause |
| Required expertise held | read Docs 09, 14 | **No** — accessibility auditing and educational review are required and nowhere claimed |
| Timeboxes grounded | read Doc 14 §5 | **No** — 17 invented estimates, no velocity data |

---

## 2. Spikes that are ready now — authorise these

Ten spikes need nothing but you, a browser and time. Together they answer every MVP-blocking
question.

| Spike | What it settles | Timebox |
|---|---|---|
| **S1** engine benchmark + lazy load | Which WASM database engine; payload and startup on a real phone; whether `C-14` works | per Doc 14 |
| **S3** SQL parser evaluation | Which parser; whether query decomposition is feasible at all | per Doc 14 |
| **S4** intermediate rows | **The decisive one.** Whether per-stage rows can be shown honestly, or whether `R3`'s pre-committed fallback (drop the feature) applies | per Doc 14 |
| **S5** authoring format *(core only — see §3)* | The content format, which `R6` makes the binding constraint | per Doc 14 |
| **S6** editor evaluation | Monaco vs CodeMirror, against payload and accessibility | per Doc 14 |
| **S7** persistence + durability | Whether `R15` (silent total data loss) is real and how bad | per Doc 14 |
| **S8** frontend stack | Must precede S13 | per Doc 14 |
| **S13** provenance enforcement | Whether ADR-0004's enforcement claim is true — the condition on `OD-03` | 2 days |
| **S16** dependency health | Licences and maintenance, assumed by nothing | 2 days |
| **S17** reproducibility envelope | Whether a stored execution can be replayed | 2 days |

**Recommendation: authorise these ten and nothing else, for now.** They are the whole
MVP-blocking set. S4 in particular should run early: if intermediate rows cannot be shown
honestly, a visible feature of the MVP disappears, and that is better known in week two than in
month four.

---

## 3. Spikes that are blocked — do not authorise yet

| Spike | Needs | Why blocked |
|---|---|---|
| **S2** learner validation | ~5 beginners, ~3 experienced developers | **No recruitment plan.** `grep` finds "recruit" once in 24 documents. |
| **S5**'s reader trial | 1 beginner, 1 experienced reader | Same. The format evaluation itself can proceed; the trial cannot. |
| **S11** accessibility | 1 screen-reader user, plus auditing expertise | Same, plus the skill is not held. |
| **S15** educational review efficacy | *executable alone as written* — self-review of planted errors after a gap | **Not blocked**, but note that its result measures your own detection rate, not an independent reviewer's. `R14`'s real mitigation still needs an outside reviewer who has not been identified. |

**S2 is the most important spike in the plan and the one least able to start.** It is the cheapest
item on the list and the only one that can falsify the core premise — that seeing real execution
teaches what reading cannot. Doc 14 itself says it is "near-mandatory in any version". A plan
whose premise-testing experiment has no participants is not a plan yet.

**Condition:** before S2 is authorised, write one page — where the eight people come from (a
course, a community, a workplace, friends), what they are asked to do, how long it takes them,
what they are told about the data, and what happens if only three turn up. That page is an hour's
work and is currently the difference between a plan and an intention.

---

## 4. Spikes that should be deferred out of Phase 1

| Spike | Serves | Why defer |
|---|---|---|
| **S9** execution infrastructure / Judge0 | Modules at v0.5+ | Answers a question for work years away. Running it now is `R25` in action — the exact risk Phase 0.5 names. |
| **S10** System B tracing (Python only) | M03 at v0.7 | Research-grade (`R1`), and if C-2's correction is accepted, M09 no longer depends on it either. |
| **S14** DSA template coverage | M03 at v0.7 | Cheap and attacks `R6`, which is why Doc 14 keeps it — but it is not MVP-blocking, and `R6` can be attacked on SQL content instead, where it actually bites first. |
| **S12** measurement vs privacy | Cross-cutting | Worth doing, not blocking. Fold into Phase 2 unless it is cheap enough to slot in. |

Deferring these four removes roughly a quarter of the plan's duration and loses nothing the MVP
needs.

---

## 5. Problems with the plan itself

**P-1 — the 46–55 day total is not an estimate.** It is the sum of 17 individually invented
timeboxes with no velocity data behind any of them. Summing optimistic estimates compounds error
rather than cancelling it. Each timebox is individually plausible; the total is not a schedule.
**Treat it as an order of magnitude.** The honest version: *"ten MVP-blocking spikes, each
timeboxed at 2–3 days, total unknown until the first three are done."* Then measure your actual
rate on S1, S3 and S16 and re-estimate from data — which is exactly what the plan's own rule
("measure, don't estimate") requires of everything except itself.

**P-2 — one circularity.** S13 must follow S8 (the stack choice) because the contract must be
implemented in the chosen stack. But ADR-0004's review condition says enforceability should be
*weighed as a criterion in the stack decision itself*. So S8 needs S13's answer and S13 needs
S8's. Resolvable, and the resolution should be written down: during S8, do a one-hour enforcement
sketch for each candidate stack, then run S13 properly against the winner. Without that, S8 will
be decided on other grounds and the review condition will quietly go unmet.

**P-3 — no stop rule.** Doc 14 says a negative result is a successful spike, which is right. It
does not say what happens if several negatives land together. If S1 shows no engine fits the
payload budget, **and** S4 shows intermediate rows cannot be shown honestly, **and** S7 shows data
loss is unavoidable without accounts, the MVP as specified is not the MVP that should be built —
and that conclusion should be reachable without re-litigating Phase 0. Write the rule now, while
it is cheap and unemotional: *if two or more MVP-blocking spikes return negative, stop and re-run
the v0.1 definition before continuing.*

**P-4 — expertise gaps are unaddressed.** Accessibility auditing (S11) and independent educational
review (`R14`) both require skills not claimed anywhere in 24 documents. Doc 09 rates `R14`'s
residual medium-high, which is honest. Honest is not the same as resolved. Either name how the
skill is acquired or borrowed, or record that those risks stay at their current residual level
indefinitely.

---

## 6. Conditions for authorisation

**Approve Phase 1 if and only if:**

1. The ten spikes in §2 are authorised, and §4's four are explicitly deferred.
2. The four people-dependent items in §3 are held pending a one-page participant plan.
3. The 46–55 day figure is withdrawn as a schedule and re-derived after the first three spikes.
4. The S8/S13 circularity resolution (P-2) is written into the plan.
5. A stop rule (P-3) is written down before the first spike runs.
6. Phase 0.5's seven document corrections (Document 06 §4) are applied first — under a day's
   work, and two of them (`RQ-14`'s phase, M09's dependency) directly affect what Phase 1 does.

**None of these conditions is expensive.** Together they are perhaps a day and a half, and they
convert a plan that cannot be executed as written into one that can.

---

## 7. Bottom line

The research questions are the right ones. The sequencing logic is sound, the "findings that would
change the plan" table is genuinely decision-useful, and the discipline — throwaway spikes,
measure don't estimate, a negative result is a success, record the conditions behind every number
— is better than most real research plans.

What is missing is not analysis. It is eight to ten people, a stop rule, and the admission that
the duration figure is a guess. Fix those and Phase 1 is ready.

**READY WITH CONDITIONS.**
