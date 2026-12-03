# 08 — Acceptance Criteria

Phase 0 · Odyssey · 2026-12-03

Criteria are written so that the answer is yes or no. "Mostly" is no.

---

## 1. Phase 0 exit criteria

Phase 0 is complete when every item is satisfied **and the owner has reviewed it**.

| ID | Criterion | Status |
|---|---|---|
| AC-P0-01 | Product vision, identity and philosophy documented | ✅ doc 01 |
| AC-P0-02 | All eight modules inventoried, none omitted for being difficult | ✅ doc 01 §4 |
| AC-P0-03 | MVP scope defined, with explicit out-of-scope list and reasons | ✅ doc 01 §5 |
| AC-P0-04 | Requirements classified as confirmed / recommended / optional / open / constraint / out-of-scope | ✅ doc 01 §6, throughout |
| AC-P0-05 | User personas documented, with their limitations stated honestly | ✅ doc 02 §1 |
| AC-P0-06 | User journeys mapped, MVP critical paths identified | ✅ doc 02 §2 |
| AC-P0-07 | Functional requirements specified and testable | ✅ doc 03 |
| AC-P0-08 | Non-functional requirements specified with numeric targets | ✅ doc 04 |
| AC-P0-09 | Unvalidated targets marked as unvalidated | ✅ doc 04 |
| AC-P0-10 | Full feature inventory with relative effort | ✅ doc 05 §1 |
| AC-P0-11 | Feature dependency map, with a justified build sequence | ✅ doc 05 §2 |
| AC-P0-12 | Effort reality check stated, not softened | ✅ doc 05 §3 |
| AC-P0-13 | Risk register with likelihood, impact, mitigation and residual risk | ✅ doc 06 |
| AC-P0-14 | Every open question registered with a method and a decision rule | ✅ doc 07 |
| AC-P0-15 | Free / open / self-hostable operating model established, with real costs | ✅ doc 01 §7, ADR-0003 |
| AC-P0-16 | Measurable success criteria defined | ✅ doc 01 §8 |
| AC-P0-17 | Acceptance criteria defined (this document) | ✅ |
| AC-P0-18 | Phase 1 research plan proposed | ✅ doc 09 |
| AC-P0-19 | Significant decisions recorded as ADRs with a decision log | ✅ decisions/ |
| AC-P0-20 | Abandon / pivot conditions stated in advance | ✅ doc 01 §9 |
| AC-P0-21 | **No production code written** | ✅ none exists |
| AC-P0-22 | Documentation directory created and indexed | ✅ docs/ |
| AC-P0-23 | **Owner has reviewed and approved Phase 0** | ⬜ **pending** |

**Phase 0 is not complete until AC-P0-23 is ticked.** Phase 1 does not begin before that.

---

## 2. Phase 1 exit criteria

| ID | Criterion |
|---|---|
| AC-P1-01 | `RQ-01` closed: engine selected on **measured** numbers, not estimates |
| AC-P1-02 | `RQ-02` closed: a decision on intermediate row sets, with the honesty approach settled |
| AC-P1-03 | `RQ-04` closed: parser selected and dialect fidelity verified |
| AC-P1-04 | `RQ-07` closed: authoring format decided and validated by writing two real lessons in it |
| AC-P1-05 | `RQ-03`, `RQ-05`, `RQ-12` closed with reasoning |
| AC-P1-06 | `RQ-10` closed: J1 tested with real beginners; findings recorded even if unflattering |
| AC-P1-07 | `RQ-08`, `RQ-11`, `RQ-13` answered sufficiently to confirm or revise the deferral of M02/M03-B |
| AC-P1-08 | Open-source dependency register created: version, licence, maintenance, obligations |
| AC-P1-09 | Licence audit complete; every copyleft obligation documented |
| AC-P1-10 | Every NFR-1xx `[UNVALIDATED]` target confirmed or revised against real measurements |
| AC-P1-11 | Risk register re-scored against evidence |
| AC-P1-12 | Each technology decision records candidates, evidence, trade-offs, licence and rationale |
| AC-P1-13 | **Still no production code.** Spikes are throwaway and are deleted or clearly quarantined. |
| AC-P1-14 | Owner reviews and approves Phase 1 |

---

## 3. MVP (v0.1) acceptance criteria

The MVP ships only when all of these pass. Feature count is not a criterion.

### Execution integrity — non-negotiable

| ID | Criterion |
|---|---|
| AC-MVP-01 | Every result shown comes from a real engine execution. No precomputed or fabricated result exists in the codebase. |
| AC-MVP-02 | Every plan shown is real engine output. |
| AC-MVP-03 | The automated reconciliation suite (NFR-207) passes on the full query corpus: zero visualised stages contradict engine output. |
| AC-MVP-04 | Logical pipeline and physical plan are labelled distinctly; usability testing confirms learners can tell them apart. |
| AC-MVP-05 | Any modelled behaviour is labelled, with assumptions reachable in one action. |
| AC-MVP-06 | Exercise validation executes the learner's query and compares real result sets. No string matching anywhere. |
| AC-MVP-07 | Where decomposition is unreliable, the system refuses and falls back to the real plan. Verified by test. |

### The critical journeys

| ID | Criterion |
|---|---|
| AC-MVP-08 | **J1:** 4 of 5 beginners, unaided, write and explain a filtering query within 10 minutes of first load. |
| AC-MVP-09 | **J2:** a learner shown a fan-out join can explain why the row count inflated, using the visualisation. |
| AC-MVP-10 | **J3:** every lesson and exercise is reachable by direct URL with no onboarding and no account. |
| AC-MVP-11 | **J4:** exercise databases reset to clean in one action; visuals legible at projector scale. |
| AC-MVP-12 | **J5:** a stranger self-hosts from the README in ≤ 15 minutes, verified by someone who has not seen the code. |

### Functional completeness

| ID | Criterion |
|---|---|
| AC-MVP-13 | Full MVP curriculum published: fundamentals → window functions, transactions, indexes, normalisation. |
| AC-MVP-14 | Every unit has objectives, prerequisites, explanation, worked example, interactive element, exercise and completion criteria. |
| AC-MVP-15 | Three populated practice databases available. |
| AC-MVP-16 | Every lesson's own exercises pass against the shipped engine in CI. |
| AC-MVP-17 | Mastery requires assessment including at least one unseen item. Opening a unit never marks mastery. Verified by test. |
| AC-MVP-18 | Progress works with no account; learner can export and delete all data. |
| AC-MVP-19 | Plain-English explanations exist for the most common engine errors, with the raw error always retained. |

### Non-functional

| ID | Criterion |
|---|---|
| AC-MVP-20 | NFR-101/103/104 met on a real mid-range laptop on a throttled connection — measured, not estimated. |
| AC-MVP-21 | Verified working on current Chrome, Firefox, Edge and Safari, on real devices. |
| AC-MVP-22 | Keyboard-only operation of every function including execute. |
| AC-MVP-23 | WCAG 2.1 AA on non-visualisation UI, verified by audit. |
| AC-MVP-24 | Visualisation has an accessible data equivalent, validated with a screen-reader user — **or** the limitation is documented plainly. |
| AC-MVP-25 | `prefers-reduced-motion` respected; no information available only through animation. |
| AC-MVP-26 | No learner code or query content transmitted anywhere by default. |
| AC-MVP-27 | Zero mandatory paid dependencies; dependency register complete with licences. |
| AC-MVP-28 | Documented real running cost. |
| AC-MVP-29 | Graceful explanatory message where WASM or storage is unavailable. |
| AC-MVP-30 | No secrets in repository or client bundle. |

### Definition of done, per feature

Applied to each feature individually, per the brief's Part 10:

1. Requirement implemented · 2. Interaction correct · 3. Real underlying functionality ·
4. Error handling · 5. Edge cases · 6. Automated tests · 7. Security considered ·
8. Performance validated · 9. Accessibility validated where applicable · 10. Documented ·
11. Acceptance criteria passed · 12. **For visualisation: rendered state reconciled against
real execution by automated test.**

---

## 4. What explicitly does *not* count as done

Recorded because these are the specific self-deceptions available to this project.

- A UI that renders but is wired to sample data.
- A visualisation that looks correct on the demo query and is untested on others.
- A lesson written but never executed against the shipped engine.
- A curriculum that is "mostly" complete — a gap in a learning sequence breaks the sequence.
- "Works on my machine" standing in for AC-MVP-20/21.
- Accessibility claimed from a checklist rather than an audit.
- A passing test suite that does not include the reconciliation suite.
- A feature marked complete with a known honesty gap, "to be fixed later".
