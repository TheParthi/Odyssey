# 01 — Phase 0.5 Independent Critical Assessment

Owner review · Odyssey · 2026-12-04
Reviewing: `docs/phase0.5/` (14 documents + index, 26,435 words) and ADR-0004, ADR-0005

---

## Evidence basis for this review

Everything below is one of four things, and they are kept distinct throughout:

| Marker | Meaning |
|---|---|
| **[VERIFIED]** | Checked mechanically against the repository today. Command and output recorded. |
| **[DOC]** | A statement the Phase 0/0.5 documents make. Quoted, not endorsed. |
| **[ANALYSIS]** | My independent reasoning. Not external research; no external evidence was consulted. |
| **[UNVERIFIED]** | Cannot be established from the repository. Flagged, not assumed. |

**[VERIFIED]** Repository claims from the previous completion report, all confirmed:

| Claim | Actual | Verdict |
|---|---|---|
| 14 Phase 0.5 documents + index | 15 `.md` in `docs/phase0.5/` = 14 + README | ✅ accurate |
| ADR-0004 and ADR-0005 exist | Both present in `docs/decisions/` | ✅ accurate |
| ~26,400 words | 26,435 | ✅ accurate |
| 55 acceptance criteria | 55 unique `AC-05-nn` ids | ✅ accurate |
| Phase 0 preserved unmodified | 9 files, not listed as modified by `git status` | ✅ accurate |
| ADR-0001/2/3 unchanged | Confirmed previously by SHA-256 against `a7bcada` | ✅ accurate |

**[VERIFIED]** Git state: one commit (`a7bcada`, Phase 0). All of Phase 0.5, ADR-0004, ADR-0005
and `docs/pdf/` are **untracked**. Nothing is committed and nothing is backed up off this machine.

**The documents are what they claim to be.** The problems are not in the bookkeeping.

---

## Overall assessment

**Phase 0.5 is substantively useful work with one methodological flaw, five concrete defects,
and one structural failure of its own stated purpose.**

The core judgment is sound and I would not overturn it: SQL first, MVP-first, defer
research-grade work, refuse to fabricate. Phase 0.5's two genuine discoveries — that there was
no mechanism for *educational* correctness (`R14`) and no protection against silent total data
loss (`R15`) — are real, serious, and were worth the whole exercise on their own.

But Phase 0.5 **failed the test it set itself.** It identified `R25` ("this document set is
itself the hazard"; the vision grew from ~25–40× to ~35–55× the MVP) and then did nothing about
it. **[ANALYSIS]** The only real mitigation for scope expansion is to *remove* something.
Phase 0.5 removed nothing. It narrowed M08 by moving its topics into a new M09 (net zero), and
it rejected candidate *additions* (an interview module, bidirectional diagram sync) — which is
declining to grow further, not shrinking. Reviewing the change log: 28 changes, **all additive
or clarifying, none subtractive.**

Naming a risk is not mitigating it. A document set whose top new risk is its own volume, and
which responds by adding two modules, one mode, one subsystem, twelve risks, thirteen research
questions, two ADRs and three additions to the only committed version, is evidence for its own
risk rather than a defence against it.

**This review therefore makes one scope *reduction* recommendation** (Document 04, §Smallest
credible MVP) — the thing Phase 0.5 should have done and did not.

---

## Strongest aspects

1. **`R14` — educational correctness.** **[ANALYSIS]** Genuinely the best finding in Phase 0.5.
   The observation that automated reconciliation proves a visualisation matches the engine while
   proving nothing about whether the prose is *true* is correct and non-obvious, and the failure
   mode it describes (a learner confidently misled by an honest-looking visualisation) is worse
   than the one Phase 0 was guarding against. The nine-point checklist is a reasonable first
   mitigation, and `RQ-25`'s planted-error test is a genuinely good way to validate a
   qualitative process — rare and worth keeping.
2. **`R15` — silent data loss.** **[ANALYSIS]** Phase 0 chose local-first *and* account-optional
   and never asked what happens when a browser evicts storage. For a product whose output is a
   competency record built over months, silent irrecoverable loss is close to fatal. Correctly
   raised, and the mitigation framing ("make it non-silent" rather than "prevent it") is the
   right one, because prevention is not available client-side.
3. **The provenance *idea*.** **[ANALYSIS]** Converting honesty rules from prose spread across
   nine documents into a single typed, mandatory field is the right instinct. Prose does erode.
   My criticisms of ADR-0004 (below) are about its over-claims and its boundary definition, not
   about the idea, which I would keep.
4. **M10's justification.** Three independent arguments converge, and the strongest is
   structural rather than aspirational: the competency model has an apex level that no other
   module forces. That is a real hole in Phase 0, found by reasoning rather than by wishing.
5. **Decision hygiene.** **[VERIFIED]** Phase 0 untouched, ADRs byte-identical, changes recorded
   with references, every owner-decision default set to "no change". The process discipline is
   genuinely good and should be retained as the project's norm.

---

## Weakest aspects

### W1 — The MVP matrix is false precision **[ANALYSIS]**

Phase 0.5 Document 10 §2 scores four candidates 1–5 across twelve criteria and reports totals
of 54 / 45 / 41 / 33, then a "sensitivity check" under five weightings I also chose.

The arithmetic is correct (I re-added every column). The **method** is not sound:

- **The criteria are not independent.** Criteria 4 (feasibility), 5 (low uncertainty), 6 (low
  effort), 7 (low content cost) and 11 (time to outcome) are five measurements of one underlying
  property — tractability. SQL scores 5, 4, 4, 3, 5 on them: **21 of its 54 points, 39% of its
  total, from a single factor counted five times.** Criteria 8 (hosting cost) and 9 (security
  complexity) are likewise two consequences of one architectural fact: no execution server.
- **Collapsing the duplicates destroys the margin.** Averaging the five tractability criteria
  into one and the two no-server criteria into one gives: SQL 32.2, Integrated 30.6,
  Foundations 29.0, DSA 25.4. **The margin over the runner-up falls from 9 points (20%) to 1.6
  points (~5%)** — well inside the noise of self-assigned ordinal scores.
- **Every score is my own unevidenced judgment.** No external research, no user data, no
  measurement. Summing twelve such judgments and reporting a two-significant-figure total
  presents intuition as calculation.
- **The sensitivity check is circular.** It tests robustness against weightings chosen by the
  same person who chose the scores.

**This does not overturn the conclusion.** SQL still wins, and it wins for three clear
qualitative reasons that need no matrix: it needs no execution server (so cost, security and
installation all collapse at once), it has no unsolved research blocking it, and it reaches a
learner outcome fastest. **[ANALYSIS]** Those three sentences are more honest and more
persuasive than the number, and a product whose first principle is "never present a derived
figure as a measurement" should not have produced a 54-to-45 scoreboard about itself.

**Classification: ACCEPT the conclusion, REVISE the presentation.** The matrix should be
retained as a qualitative comparison with the correlation disclosed and the totals removed.

### W2 — The competency model's apex level is unreachable by construction **[ANALYSIS]**

A genuine logical deadlock inside Phase 0.5 Document 03:

- **§2, L6 (Transfer)** — evidence required: *"Apply a pattern in a different domain or module;
  **justify the choice**."*
- **§5** — *"explanation … is impossible to auto-grade without an LLM, which principle 9 forbids
  as a mandatory dependency"*, and explanation therefore contributes *"as self-reported, visibly
  labelled evidence"*.
- **§5, closing** — *"a mastery claim is never founded on self-report alone."*

Read together: L6 requires justification → justification can only be self-reported → mastery
may not rest on self-report → **no learner can ever be credited with L6.** The level the model
calls *"the only level that distinguishes understanding from pattern-matching"* and that M10
exists to force cannot be awarded under the model's own rules.

**Must change before adoption.** Proposed correction in Document 06.

### W3 — Effort and timeline figures contradict each other by roughly an order of magnitude **[VERIFIED]**

| Source | Claim |
|---|---|
| Doc 02 §7, Doc 01 §8, Doc 09 `R2`/`R25`, Doc 13 `C-02`, README | Full vision ≈ **35–55×** the MVP |
| Doc 10 §7 | v0.1 shipped in **8–14 months**; v1.0 *"plausibly 4–7 years"* |

**[ANALYSIS]** 35 × 8 months ≈ 23 years; 55 × 14 months ≈ 64 years. Even discounting the
one-time Phase 1–3 research and design from the v0.1 figure, the multiplier implies something
between 10 and 20 years. The two headline numbers cannot both be true, and the 35–55× figure
itself has no derivation — it is an order-of-magnitude feel extrapolated from T-shirt sizes that
were themselves guesses. It appears in seven places as though it were computed.

**Must change.** Replace with an undefended qualitative statement ("the full vision is at least
an order of magnitude larger than the MVP; no defensible multiplier exists") or derive it.

### W4 — "54 of 55 criteria verified" overstates what was established **[VERIFIED]** **[ANALYSIS]**

Auditing Document 12's 55 criteria by what would actually make them fail:

| Kind | Count | Example | What it proves |
|---|---|---|---|
| Mechanically verified | **5** | Phase 0 unmodified; ADR hashes; no code present | Genuine process compliance |
| File-existence | **14** | AC-05-10…24 "Doc *n* exists" | Bookkeeping |
| Self-assessment, unfalsifiable | **~20** | AC-05-07 "decisions challenged, not endorsed by default"; AC-05-08 "proposals not added to impress" | Nothing testable |
| Self-assessment, arguable | **~15** | AC-05-25 "competency model defines measurable stages" — W2 shows L6 is not measurable | Contestable |
| Pending | **1** | AC-05-54 owner review | — |

Document 12 §4 does carry an honest caveat that these are self-checks. **[ANALYSIS]** But the
headline — *"55 criteria · 54 verified · 0 failed"* — is what a reader retains, and AC-05-25 is
marked ✅ while being demonstrably false. A ✅ column on self-assessed criteria is precisely the
pattern principle 11 was written to forbid.

**Must change:** restate as "5 verified, 14 present, 36 self-assessed" and move AC-05-25 to
failed pending the L6 fix.

### W5 — Phase 0.5 is purely additive, so `R25` has no mitigation **[VERIFIED]** **[ANALYSIS]**

Covered above. Document 13 records 28 changes; none removes anything from the product. The
`[DEFERRED]` tag and "discipline" are not mitigations, they are intentions. See Document 04 for
the reduction I recommend instead.

---

## Unsupported assumptions

**[UNVERIFIED]** — none of these can be established from the repository, and all are load-bearing:

1. **The 35–55× multiplier** (W3) — no derivation.
2. **Content authoring estimates** — 4–8 h/unit, 100–200 h for the MVP curriculum, 40–80 h per
   M10 project. Correctly tagged `[UNVALIDATED]`, but Document 10's roadmap and Document 14's
   day counts lean on them.
3. **Phase 1's 46–55 days** — a sum of seventeen invented timeboxes with no velocity data.
   Summing optimistic estimates compounds rather than cancels error.
4. **Every persona** — reasoned constructions, no interviews. Phase 0.5 adds P7 the same way.
5. **The template-coverage premise** (`RQ-19`) — the claim that 7–10 animation templates cover
   most DSA problems, on which M03's affordability entirely rests, is a hypothesis.
6. **That `prefers-reduced-motion`-respecting animated canvases can have an honest accessible
   equivalent** — asserted as the "honest position" in two documents; genuinely unknown.
7. **That learners can distinguish `derived` from `real` when shown both** — the entire
   `R3`/ADR-0004 resolution depends on it. `RQ-21`/S2 touches it; it is currently an assumption.

---

## Critical risks the review surfaces

| # | Risk | Note |
|---|---|---|
| 1 | **`R25` unmitigated** | The scope-expansion risk Phase 0.5 named and did not act on. The highest-probability cause of failure now. |
| 2 | **`R6` content volume, understated** | Still correctly critical, but W4's estimates are unvalidated and Document 07's own figures make MVP content (100–200 h) comparable to the engineering. If `RQ-19` fails, M03 is unaffordable and Doc 10's roadmap breaks at v0.4. |
| 3 | **`R14`'s mitigation is unvalidated** | Correctly acknowledged in Doc 09. A critical risk whose only defence is an untested checklist is not yet defended. |
| 4 | **Phase 1 depends on people who do not exist yet** | **[VERIFIED]** The plan needs ~5 beginners, ~3 experienced developers, a screen-reader user and a domain reviewer. The word "recruit" appears **once** in all 14 documents, in a consequence clause. There is no recruitment plan. Four spikes are silently blocked. |
| 5 | **Nothing is committed** | **[VERIFIED]** 26,435 words of reasoning exist only as untracked files on one drive with no remote. |

---

## Gaps found in Phase 0.5 **[VERIFIED]** by absence

Searched across Phase 0, Phase 0.5 and all ADRs:

| Gap | Hits | Why it matters |
|---|---|---|
| **Content licence** | **0** | ADR-0003 licences *dependencies*. The curriculum's own licence is undecided. Code and educational content usually need different licences. Affects whether content can be reused, and what a contributor is granting. |
| **Contributor licence / CLA** | **0** | `R18` makes contribution the main mitigation for bus-factor-1, and there is no statement of what a contributor assigns. |
| **Internationalisation / localisation** | **0** | The primary personas are Indian; English-only is an unstated assumption rather than a recorded decision. Not a v0.1 issue; a vision-level omission. |
| **Participant recruitment** | **1** | See critical risk 4. |
| **Data retention / deletion beyond export** | **1** | Adequate while local-first; becomes a real obligation the moment `R15`'s mitigation introduces accounts. |
| **Reconciliation of Phase 0's success metrics with the competency model** | **0** | Phase 0 Doc 01 §8 defines eight metrics; Phase 0.5 Doc 03 defines a six-level competency model; **neither references the other.** Two unreconciled measurement systems, and Doc 01 §8's own `[CONSTRAINT]` notes six of its metrics conflict with the privacy stance (`R13`), still unresolved. |

---

## Recommendations

| # | Recommendation | Priority |
|---|---|---|
| 1 | **Cut the MVP curriculum** from ~30 units to ~12 (fundamentals → joins → grouping). The thesis is proven by the first understood join, not by window functions. See Doc 04. | **Highest** — this is `R25`'s only real mitigation |
| 2 | **Fix the L6 deadlock** before adopting the competency model (OD-06). | High |
| 3 | **Remove the matrix totals**; keep the qualitative comparison with correlation disclosed. | High |
| 4 | **Replace the 35–55× figure** with an honest qualitative statement. | High |
| 5 | **Restate Document 12's acceptance numbers** as 5 verified / 14 present / 36 self-assessed. | High |
| 6 | **Defer ADR-0005** (OD-04). It decides an uncommitted version ~18 months out, and a conformance stub is a cheaper validator. | High |
| 7 | **Accept ADR-0004's definition, not its enforcement claim**, pending `RQ-21`. | High |
| 8 | **Write a Phase 1 participant plan**, or re-sequence Phase 1 to start with the four spikes needing nobody. | High |
| 9 | **Decide the content licence** before any content is authored. | Medium |
| 10 | **Commit the work.** | Medium, trivial |

---

## Overall readiness judgment

| Question | Answer |
|---|---|
| Are the Phase 0.5 deliverables complete? | **Yes** — all 14 exist and are substantive. **[VERIFIED]** |
| Are they internally consistent? | **No.** Five concrete contradictions. See Document 06. |
| Is the architecture appropriate for the vision? | **Yes, with one scope condition** — see Document 04. |
| Is the MVP decision still right? | **Yes**, for qualitative reasons, not the matrix. |
| Is the expanded scope acceptable? | **Only if something is cut.** As written, no. |
| Is the competency model credible? | **Not yet** — L6 is unreachable as defined. |
| Is Phase 1 ready? | **READY WITH CONDITIONS**, for a reduced spike set. See Document 07. |

**Phase 0.5 should not be accepted as-is.** It should be accepted with the five documented
corrections (recommendations 2–5 and the L6 fix), which are edits to existing documents rather
than new work, plus one scope reduction. None of them changes Phase 0.5's conclusions; they
change what it claims to have established.

**Nothing found here changes Odyssey's direction.** The product identity, the honesty thesis,
the SQL anchor and the MVP-first discipline all survive the review intact. What changes is the
confidence with which several figures are stated, the reachability of one competency level, and
how much curriculum v0.1 commits to writing.
