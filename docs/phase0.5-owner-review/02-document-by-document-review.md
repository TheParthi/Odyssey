# 02 — Document-by-Document Review

Owner review · Odyssey · 2026-12-04

All 14 Phase 0.5 documents were read in full, not by heading. Each entry gives: assessment,
what is correct, what is weak, what is missing, what must change, what must stay, and a
classification.

**Classifications:** ACCEPT · ACCEPT WITH CONDITIONS · REVISE · DEFER · REJECT · RESEARCH REQUIRED

---

## Doc 01 — Strategic Product Assessment

**Assessment:** The strongest document in the set. Does the hard thing — says what the product
is *not* as firmly as what it is.

**Correct.** The problem statement (§3) is precise and non-generic: the `LEFT JOIN`
duplicate-key example is a real, specific failure mode, and the three consequences (cannot
debug, cannot transfer, cannot defend a decision) are a genuine causal chain, not a list.
§8's eleven self-declared limitations are unusually candid for a vision document. The
differentiation table (§5) correctly locates the moat in the *intersection* rather than in any
single capability.

**Weak.** §7's arc ("understand the machine → … → demonstrate competence") reads as a
sequence the learner will walk, but the roadmap means no learner can walk it for years — the
document does not say so at that point. The 35–55× figure in §8 is unsupported (Doc 01 of this
review, W3).

**Missing.** Any consideration of **whether building from zero is the right strategy at all**.
For a solo maintainer, contributing to an existing open-source SQL-teaching tool is a legitimate
alternative that was never raised. Not a recommendation — an option the owner should have seen.
Also absent: language/localisation posture, and the content licence (Doc 01 of this review).

**Must change.** The 35–55× figure. Nothing else.

**Must stay.** §2 (what it is not), §3, §6 principles 11–12, §8.

**ACCEPT WITH CONDITIONS** — fix the multiplier.

---

## Doc 02 — Complete Product Module Architecture

**Assessment:** Coherent architecture, not merely a bigger inventory — but one real sequencing
defect and one module whose boundary is unstable.

**Correct.** The M08 narrowing is genuinely right: "how a CPU executes an instruction" and
"resolve this merge conflict" share no pedagogy, no assessment style and no ageing rate, and
Phase 0 had them in one module. §3's per-topic *interactive vs text* table for M08 is the
single most `R6`-aware piece of work in Phase 0.5 — it treats interactivity as a budget. The
decision to keep M01–M07 ids stable rather than renumber is correct engineering judgment. The
M05 rejection of bidirectional diagram↔code sync is right and well argued.

**Weak.** **A real contradiction [VERIFIED]:** §3 and Doc 05 §5 both state M09's debugging
*"reuses M03 System B's tracing infrastructure"*, but Doc 10's roadmap places **M09 tranche 1
(which contains debugging) at v0.6 and M03 System B at v0.7.** M09 depends on infrastructure
arriving a version later. Either M09's debugging topic moves to tranche 2+, or the dependency
claim is wrong, or the versions swap.

§7's effort table restates the unsupported multiplier. The X2 "mode not module" argument is
correct but under-specified — a mode that spans six modules still needs an owner and a surface,
and neither is named.

**Missing.** M09's and M10's boundary with each other. Doc 05 teaches testing, APIs and
containers; Doc 04's projects *require* tests, APIs and deployment at every milestone. Where
does instruction end and application begin? Left implicit, and it is the overlap most likely to
produce duplicated content.

**Must change.** The M09/M03 sequencing contradiction. The multiplier.

**Must stay.** M08 narrowing, stable ids, the interactive-vs-text table, the M05 rejection.

**ACCEPT WITH CONDITIONS**

---

## Doc 03 — Learning and Competency Framework

**Assessment:** Good instincts, one fatal logical defect, and more complexity than v0.1 needs.

**Correct.** Rejecting "exposure" as a competency (it is an activity) and "demonstrated mastery"
as a level (it is the evidence standard at every level) is sharp and right. The *"Defeated by"*
column — stating for each level how it can be faked — is excellent and rare; most competency
models never ask. §3's list of non-signals (time spent, streaks, attempts) is correct and
directly serves the product thesis. §11's insistence that engagement and competency be
**structurally separate stores rather than one store with a flag** is a genuinely good
architectural instinct derived from a real failure pattern.

**Weak — must fix.** **The L6 deadlock [ANALYSIS].** §2 requires L6 evidence to include
*"justify the choice"*; §5 establishes that justification cannot be graded and contributes only
as self-report; §5 then forbids a mastery claim founded on self-report alone. **L6 is therefore
unawardable**, while being called the only level that distinguishes understanding from
pattern-matching and the thing M10 exists to force. This invalidates AC-05-25.

Also weak: the 90-day decay default is admitted to have no basis yet appears as a default, and
six levels × four edge types × decay × spaced repetition is a large model to define before one
module exists — the same prematurity `R12` warns about, applied to pedagogy instead of code.

**Missing.** Any reconciliation with **Phase 0 Doc 01 §8's eight success metrics** — **[VERIFIED]**
zero cross-references in either direction. The project now has two unconnected measurement
systems. The competency model is the better one and should probably replace most of §8.

**Must change.** L6, as follows: define it operationally as *"L3-or-above performance on an
item from a domain in which the learner was not taught the concept"* — auto-gradable (the tests
pass or they do not), a defensible **proxy** for transfer, and explicitly labelled a proxy.
Drop any claim to measure the *quality* of transfer. Remove the 90-day default or derive it.

**Must stay.** The level definitions L1–L5, the "Defeated by" column, §3, §11.

**REVISE** — the model is adoptable only after the L6 correction.

---

## Doc 04 — Project Engineering Lab Specification (M10)

**Assessment:** The best-argued new module. Correctly identifies a real hole and is honest about
the thing it cannot do.

**Correct.** Three independent arguments converge, and the structural one (nothing else in the
product forces the apex competency) is the strongest and does not depend on enthusiasm. §2's
*"what it is not"* is the right place to start for a module whose default failure is becoming a
tutorial. **The decision journal (§5) is the standout idea in all of Phase 0.5** — recording
choices, then selecting a mid-project requirement change that interacts with those choices,
teaches trade-off reasoning by consequence rather than by description, and it is cheap to author
because the scaffolding repeats. §6's conclusion — report **evidence, not a grade** — is the
honest answer and consistent with the product's refusal to overclaim.

**Weak.** §7 concedes that containers and deployment cannot run in a browser, which means the
last two of the twelve parts are modelled for most projects — so a "project" may not actually
ship. That tension is acknowledged but not resolved. The ten-project ladder is presented as a
progression when §9 commits to only two or three; the other seven are aspiration formatted as a
plan. `R21` (degenerates into tutorials) has "content discipline" as its mitigation, which by
Phase 0.5's own standard is an intention.

**Missing.** The M09 boundary (see Doc 02). No statement of what a learner does when a project
simply defeats them — the dropout path is the most likely outcome for P1 and is unaddressed.

**Must change.** Nothing blocking. Present projects 4–10 as `[DEFERRED]` candidates, not a ladder.

**Must stay.** §2, §3 principle 1, the decision journal, §6's evidence-not-grade position, §9's
two-or-three-project commitment.

**ACCEPT** — into the **vision**, not into implementation. Years from delivery; nothing is at risk
in adopting it, and the competency model needs it to be coherent.

---

## Doc 05 — Software Engineering Practice Specification (M09)

**Assessment:** The justification for separating practice from theory is correct. The module's
own scope is the problem.

**Correct.** The three-count argument in §1 is sound, and the second point — that "testing is
covered inside each module" reliably means testing is taught nowhere — matches how curricula
actually decay. The per-topic read/interact/execute/debug/build determination (§3) is the right
discipline and the honest admissions inside it are good: real merge conflicts *must* be executed;
containers cannot be. Reusing M04's real engine for SQL-injection lessons is genuine zero-cost
reuse. Tranche 1 is correctly chosen as the part needing least infrastructure and offering most
verifiable value.

**Weak — the central issue [ANALYSIS].** **Tranche 3 (containers, CI/CD, deployment, operations)
is where this module is weakest, and possibly where it does not belong.** §4 concedes none of it
can be genuinely executed in a browser; §6 concedes it is the fastest-ageing content in the
product (`R19`, residual High) and carries `R20` (teaching habits that do not transfer). A
product whose first principle is genuine execution would be teaching Docker through a model, in
the fastest-rotting part of the curriculum, with the highest risk of leaving learners falsely
confident. **That is close to the thing Odyssey exists not to do.** Doc 05 notices each strand
and never draws the conclusion.

~45 topics with >half needing real execution is also, on its own, a larger commitment than the
MVP.

**Missing.** The M09/M10 boundary. Any assessment design — §3 says what the learner *does*, never
how any of it is assessed, so M09 currently has no connection to Doc 03's competency model.

**Must change.** Split the adoption decision: tranches 1–2 into the vision; **tranche 3 marked
RESEARCH REQUIRED** pending `RQ-14`, with explicit willingness to conclude that
container/CI/deployment teaching does not belong in this product.

**Must stay.** §1's justification, §3's per-topic table, tranche 1's composition, the M04 reuse.

**ACCEPT WITH CONDITIONS** — tranches 1–2 accepted; tranche 3 **RESEARCH REQUIRED**.

---

## Doc 06 — Shared Platform and Engine Boundaries

**Assessment:** The most important architectural document in Phase 0.5, and it over-claims in one
specific place.

**Correct.** §1's separation of *defining* a contract (cheap early, expensive late) from
*implementing* one (expensive early) is the right refinement of `D-013` and is not a reversal of
`R12`. §2's refusal to build a universal execution engine, with the five domains' genuinely
different semantics spelled out, is correct and is the single most valuable constraint in the
document. The rule that a capability is shared only if identical across ≥3 domains is a good,
testable filter. §6's structural prohibitions (the simulation engine *cannot* emit `real`) are
the right shape. §5 (reproducibility) fills a real gap Phase 0 had entirely.

**Weak.** Three things, detailed in Document 05 of this review:

1. **The `real`/`derived` boundary is ambiguous at exactly the case it exists for.** A SQL
   pipeline stage's rows come from a real engine executing a query *we* constructed. Real
   execution, our claim. The document does not resolve which label applies, and this is the
   central case.
2. **"Non-downgradable … mislabelling fails the build" is an over-claim.** Enforcing a required
   field is straightforward; enforcing non-downgradability across every render path needs
   branded/opaque types plus lint rules plus discipline. `RQ-21` exists to test this, which is
   right — but ADR-0004 and Doc 06 §4 already assert the outcome.
3. **Per-value mandatory provenance may be friction without benefit** where an entire surface is
   one provenance (all of M07 is `modelled`). A simpler alternative — provenance declared at the
   panel/view level with per-value override — was not considered.

**Missing.** `modelled` conflates "necessarily modelled because the real thing is unobservable"
(a CPU pipeline — pedagogically legitimate) with "modelled because we cannot run it here" (a
container build — a limitation). The learner should be able to tell these apart; a required
`why` field would do it.

**Must change.** Resolve the real/derived boundary; soften the enforcement claim to what
`RQ-21` can establish.

**Must stay.** §1, §2, the ≥3-domain rule, §5, §6's prohibitions.

**ACCEPT WITH CONDITIONS**

---

## Doc 07 — Content Platform and Authoring Strategy

**Assessment:** Correctly elevates the project's largest cost. Its own numbers undermine the
roadmap, and it does not say so.

**Correct.** §1's admission is exactly right and worth having said: Phase 0 called content
volume critical and then specified the mitigation as a file format. That *was* an internal
contradiction. §4's template-reuse analysis is the highest-leverage idea in Phase 0.5 — it
reframes M03's affordability from "author an animation per problem" to "declare data and steps",
and `RQ-19` correctly makes it a gate rather than an assumption. §5's review-status workflow and
nine-point checklist are a credible first mitigation for `R14`, and *"could a learner draw a
reasonable-but-wrong conclusion?"* is the question that catches the dangerous class of error.
§8's test — that no authoring step may require touching application code — is the right
acceptance criterion for the whole subsystem. Rejecting a bespoke DSL as the primary path is
correct.

**Weak.** §6's estimates are `[UNVALIDATED]` and then **100–200 h for MVP content alone** is
allowed to pass without the obvious conclusion: that is comparable to the entire engineering
effort for v0.1, and it is the strongest available argument for cutting the MVP curriculum —
which Doc 10 does not do. §5 concedes educational review is self-review with one maintainer and
rates residual medium-high, but publishing is still gated on it; the gate is therefore
self-administered.

**Missing.** **The content licence [VERIFIED: 0 mentions].** Also what a contributor grants
(no CLA discussion anywhere). Both must be settled before content is authored, not after.

**Must change.** Nothing internally. But §6's numbers should drive the Doc 04 scope reduction.

**Must stay.** §1, §4 templates, §5 review workflow and checklist, §8.

**ACCEPT**

---

## Doc 08 — UX and Interaction Requirements

**Assessment:** Solid, appropriately restrained, stays out of design as instructed.

**Correct.** §1's shared-vs-domain-specific split is the right discipline applied to interaction,
mirroring Doc 06's for engines, and the one-sentence test ("should operate the DSA studio's
controls without instruction, while never mistaking one for the other") is a usable design
constraint. The System A / System B *same panel, explicit switch, never side by side* rule (§5)
is correct and non-obvious — adjacency really is the fastest route to conflating the two, which
is the product's cardinal error. §8's note that **"lock a prediction" is load-bearing** rather
than cosmetic is a genuine insight: without it, L2 is unmeasurable. §7's low-bandwidth mode is
the right response to `R5` and correctly treated as a requirement, not a nicety. §4's one-source
two-density commitment correctly refuses to double content cost.

**Weak.** §3's four-verb IA (Learn/Practice/Build/Progress) is asserted to map onto the
competency model; the mapping is loose and "Build" exists for a module (M10) that is not
adopted. Search (§3) is specified for a product with one module. The interaction inventory (§8)
is a reasonable superset but has no v0.1 subset marked beyond §9's table.

**Missing.** Nothing material for this phase.

**Must change.** Nothing blocking.

**Must stay.** §1, the System A/B rule, prediction locking, low-bandwidth, one-source two-density.

**ACCEPT**

---

## Doc 09 — Product and Technical Risk Review

**Assessment:** Two genuinely valuable new risks; one risk it names and does not act on; ownership
is nominal.

**Correct.** `R14` and `R15` are the real finds of Phase 0.5 and both are argued from the
architecture rather than from imagination. `R5`'s promotion to High is right — it reframes the
WASM payload from an engineering number to a question of whether the primary persona is
reachable at all. `R12`'s reduction to Low is correctly justified by Doc 06 §1. `R16`'s framing —
that the mitigation must be *structural* rather than editorial — is the right standard. Declining
to mark `R14` mitigated, because its checklist is untested, is exactly the discipline the project
asked for.

**Weak.** **`R25` is identified and then not mitigated** (Doc 01 of this review, W5). Its listed
mitigations are a tag, a document and a habit. The one real mitigation — remove something — is
absent, and the document does not acknowledge that its own existence is the risk materialising.

**Ownership is nominal.** Almost every risk is owned by "Maintainer", which is the same person as
the owner and the reviewer. The document notes this is itself `R10` — fair — but an owner column
where every row is the same name conveys no accountability.

`R17` (dependency abandonment) is rated High on an **[UNVERIFIED]** premise: no repository metrics
for any engine candidate were gathered, so "young, effectively single-vendor" is an impression.
`RQ-23` correctly exists to check it; the severity should be provisional until it does.

**Missing.** Content licensing risk. Participant-recruitment risk (Phase 1 blocks on ~10 people
who do not exist — Doc 01 of this review, critical risk 4). The risk that the two measurement
systems (Doc 01 §8 metrics vs Doc 03 competency) diverge permanently.

**Must change.** Either act on `R25` or restate it as accepted-and-unmitigated. Make `R17`
provisional.

**Must stay.** `R14`, `R15`, `R5`'s promotion, `R16`'s structural standard, the refusal to mark
`R14` mitigated.

**ACCEPT WITH CONDITIONS**

---

## Doc 10 — MVP and Roadmap Reassessment

**Assessment:** Right conclusion, unsound method, and it is the document that should have cut
scope and did not.

**Correct.** Re-running the decision rather than re-asserting it was the right instinct. The
finding that **DSA scores worst despite the highest perceived value** is the kind of result that
justifies a formal comparison — it is exactly the module enthusiasm would have chosen first, and
choosing it would likely have ended the project. §4's identification of reusability as the one
actionable weakness is a genuine insight. §7's timeline candour ("years, plausibly 4–7, or never
without contributors") is the right register. The separation of *committed* from *deferred* in §5
is clear.

**Weak.** The matrix is false precision — fully detailed in Doc 01 of this review, W1:
criteria 4/5/6/7/11 are five measurements of tractability and 8/9 are two of one architectural
fact, so **de-correlating them cuts SQL's margin over the runner-up from 9 points to about 1.6**,
inside the noise of self-assigned scores. §7's timeline contradicts the 35–55× multiplier by
roughly an order of magnitude **[VERIFIED]**. ADR-0005's change is presented as following from the
matrix when the matrix's reusability criterion is one of twelve self-scored judgments.

**Missing.** **Any scope reduction.** With Doc 07 §6 estimating 100–200 h for MVP content and
`R6` critical, the obvious move — ship fewer curriculum units — is never considered. Also missing:
where accounts appear in the roadmap, given `R15`'s mitigation suggests they arrive earlier than
v1.0; currently they are scheduled nowhere.

**Must change.** Remove the totals, disclose the correlation, keep the qualitative comparison.
Fix the timeline/multiplier inconsistency. Add the curriculum reduction.

**Must stay.** The SQL conclusion. The DSA finding. §5's committed/deferred separation. §7's candour.

**REVISE**

---

## Doc 11 — Updated Research Question Register

**Assessment:** Mostly well-formed questions with real decision rules; one internal contradiction;
one duplication.

**Correct.** The template is genuinely good, and *consequences of each outcome* is the field that
makes these decision-useful rather than curiosity-driven — several questions have a pre-committed
"then we drop the feature" branch, which is the hardest and most valuable thing to write down in
advance. `RQ-25` is the standout: validating a qualitative review process by planting errors and
measuring detection is a real experiment with a real failure threshold. `RQ-19` correctly gates
M03's affordability. `RQ-20` correctly reframes `RQ-05` from capacity to data loss. `RQ-23`'s
instruction to define the minimum bar *before* scoring candidates is exactly right.

**Weak.** **A contradiction [VERIFIED]:** the §Priority table (line 28) assigns `RQ-14` to
**Phase 1**; the body of the same document says *"deferred to pre-v0.6, not Phase 1"*; Doc 14 §1
lists it among questions **deferred out of Phase 1**. One of the three must change.

`RQ-20` and Phase 0's `RQ-05` overlap substantially — `RQ-20` says it "extends" `RQ-05`, and
Doc 14 folds both into spike S7, so the register carries two ids for one spike. `RQ-16` (90-day
decay) is a literature question with no answerable evidence until live usage, and is close to
unnecessary now. Several timeboxes (`RQ-21` at 2 days for type-level enforcement across a stack
not yet chosen) are optimistic.

**Missing.** No question on the **content licence**. No question on **participant recruitment**,
though four spikes depend on it. No question reconciling the two measurement systems.

**Must change.** The `RQ-14` phase contradiction. Merge `RQ-20` into `RQ-05` or retire `RQ-05`.

**Must stay.** The eight-field template, `RQ-19`, `RQ-25`, `RQ-20`'s reframing, `RQ-23`'s bar-first rule.

**ACCEPT WITH CONDITIONS**

---

## Doc 12 — Phase 0.5 Acceptance Criteria

**Assessment:** The weakest document, because its headline overstates what was established.

**Correct.** The five execution-restriction criteria (AC-05-43 … 48) are **genuinely verified
[VERIFIED]** and I re-confirmed them today — Phase 0 unmodified, ADR hashes identical, no code
present. §4's verification record showing actual commands is good practice. §2's refusal to mark
the phase complete without owner review is right, and §4's closing caveat — *"a self-verified
document set is not a validated one"* — is honest and correct.

**Weak.** The caveat is in §4; the headline in §2 is *"55 criteria · 54 verified · 0 failed"*,
and that is what a reader carries away. Audited by what would make each criterion fail:
**5 mechanically verified · 14 file-existence · ~36 self-assessment**, of which ~20 are
unfalsifiable (AC-05-07 "decisions challenged, not endorsed by default"; AC-05-08 "proposals not
added to impress" — neither could ever fail). **AC-05-25 is marked ✅ and is false**: it certifies
that the competency model defines measurable stages, and L6 is not measurable as defined.

**Missing.** Any criterion asserting internal consistency across the 14 documents — had one
existed, the five contradictions in Document 06 of this review would have been caught by the
author.

**Must change.** Restate the headline as 5 verified / 14 present / 36 self-assessed. Move
AC-05-25 to **failed** pending the L6 fix. Delete or rewrite the unfalsifiable criteria. Add a
cross-document consistency criterion.

**Must stay.** AC-05-43…48, §4's record, §2's refusal to self-complete, the closing caveat —
promoted to the top.

**REVISE**

---

## Doc 13 — Decision and Change Log

**Assessment:** Excellent process hygiene. Its completeness is what makes W5 provable.

**Correct.** The integrity statement is **[VERIFIED]** accurate. Every change references the
Phase 0 requirement or decision it touches. Decision changes went to **new** ADRs rather than
edits — correct, and the reason ADR-0001/2/3 are byte-identical today. §2's record of what was
*rejected* is as valuable as what was accepted, because it stops those being silently revisited.
§4's eight owner decisions all default to "no change", which correctly places the burden on
adoption rather than on refusal.

**Weak.** `C-01` records ADR-0002 as "REAFFIRMED" citing the matrix scores, which inherits W1's
false precision. The log shows 28 changes, **none subtractive** — accurate reporting, and the
clearest evidence that `R25` went unmitigated. `C-09`'s rejection of an interview module is
logged as a change, though nothing existed to change.

**Missing.** No entry for the content licence (nothing to log, because it was never decided). No
entry recording that Phase 0's success metrics were left unreconciled — a silent omission rather
than a recorded one, which is the only place this document falls short of its own standard.

**Must change.** Nothing. Possibly annotate `C-01` once the matrix presentation is revised.

**Must stay.** All of it. This is the document that makes the rest auditable.

**ACCEPT**

---

## Doc 14 — Revised Phase 1 Plan

**Assessment:** Good sequencing logic, unvalidated arithmetic, and a dependency on people nobody
has found.

**Correct.** Retaining all twelve original spikes rather than reshuffling is the right
conservatism. Running S1 (engine) and S2 (learners) **first and in parallel** is correct — S2 is
the cheapest item and the only one that can invalidate the premise, so putting it late would be
the classic error. Making **S13 follow S8** because enforceability may change the stack choice is
a genuinely good feedback edge. S14 and S15 being paper-only, needing no infrastructure, and
attacking the two most dangerous risks is excellent spike design. The *"findings that would
change the plan"* table is the most decision-useful part of the document. Adding a **Content
Feasibility Report** is right: the original plan would have measured every technical unknown and
left the largest cost unmeasured.

**Weak.** **46–55 days is a sum of seventeen invented timeboxes with no velocity data**, and
summing optimistic estimates compounds error rather than cancelling it. The 3–4 month calendar
translation inherits that. **Four spikes (S2, S11, S15, and S16's reviewer dependency) require
people — ~5 beginners, ~3 experienced developers, a screen-reader user, a domain reviewer — and
the word "recruit" appears exactly once in all 14 documents [VERIFIED], in a consequence clause.**
There is no recruitment plan, so four spikes are silently blocked, including the one that can
invalidate the premise.

The S13 ← S8 edge also means provenance enforcement cannot be tested until the stack is chosen,
yet `RQ-21`'s answer is supposed to *inform* that choice — a mild circularity the document
acknowledges in one direction only.

**Missing.** The recruitment plan. Any statement of what expertise the owner lacks and must
source — accessibility auditing and educational review both require skills not claimed anywhere.

**Must change.** Add a participant plan, or re-sequence so Phase 1 opens with the spikes needing
nobody (S1, S3, S4, S5, S6, S7, S16) and treats the people-dependent ones as a separate gated
track.

**Must stay.** Spike retention, S1∥S2 parallelism, S13←S8, S14/S15, the findings table, the
Content Feasibility Report.

**ACCEPT WITH CONDITIONS**

---

## Set-level assessment

| Dimension | Judgment |
|---|---|
| Completeness | **Strong.** All 14 exist, all substantive, none padded. **[VERIFIED]** |
| Internal consistency | **Weak.** Five concrete contradictions (Document 06). |
| Evidential honesty | **Mixed.** `[UNVALIDATED]` tagging is disciplined, but three headline figures (35–55×, the matrix totals, "54 verified") are stated with more confidence than their basis supports. |
| Scope control | **Failed.** `R25` named, not mitigated; 28 changes, none subtractive. |
| Decision hygiene | **Strong.** Phase 0 preserved, ADRs new not edited, defaults all "no change". |
| Readiness to act on | **Conditional.** Five corrections and one scope cut first. |

**Classification counts:** ACCEPT 4 (Docs 04, 07, 08, 13) · ACCEPT WITH CONDITIONS 6 (01, 02,
05, 06, 09, 14) · REVISE 3 (03, 10, 12) · DEFER 0 · REJECT 0 · RESEARCH REQUIRED 1 (M09
tranche 3, within Doc 05).

**No document is rejected.** The work is sound in direction and over-confident in three specific
numbers.
