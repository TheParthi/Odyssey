# 03 — OD-01 to OD-08 Owner Decision Guide

Owner review · Odyssey · 2026-12-04

This document is written so you can decide without reading the 14 Phase 0.5 documents. Jargon is
defined where it appears. The eight decision ids are exactly as recorded in
`docs/phase0.5/13-decision-and-change-log.md` §4 — unchanged.

**One framing point before the table.** Six of these eight decisions change only the *written
vision* — a document describing something years away. They cost nothing today and are easy to
undo. **Only `OD-05` changes what gets built next**, and only `OD-08` starts spending time.
Those two deserve most of your attention; the other six are cheap either way.

---

## Decision summary

| ID | Decision | Recommendation | Confidence | Main consequence | Evidence gap |
|---|---|---|---|---|---|
| **OD-01** | Adopt M09 Engineering Practice? | **ACCEPT WITH CONDITIONS** — tranches 1–2 only; tranche 3 research first | Medium-high | Git, testing and debugging get a real home instead of being mentioned nowhere | Whether real Git can run in a browser (`RQ-14`) |
| **OD-02** | Adopt M10 Project Engineering Lab? | **ACCEPT** (vision only) | High | The learning journey ends in "built something" instead of "knows things" | Whether project work can be evaluated credibly (`RQ-18`) |
| **OD-03** | Accept ADR-0004 (shared contracts + provenance)? | **ACCEPT WITH CONDITIONS** — accept the contract, not the "fails the build" claim | Medium-high | Honesty becomes a code-level rule instead of a writing habit | Whether it is mechanically enforceable (`RQ-21`); where `real` ends and `derived` begins |
| **OD-04** | Accept ADR-0005 (v0.2 = thin second domain)? | **DEFER** to after v0.1 ships | High | Avoids committing a version ~18 months out before any learner feedback exists | Whether a cheap stub would validate the contracts just as well |
| **OD-05** | Accept the three v0.1 additions? | **SPLIT** — accept C-13 and C-14 now; tie C-12 to OD-03 | Medium-high | The only decision that changes what you build next | C-12's enforceability |
| **OD-06** | Accept the six-level competency model? | **ACCEPT WITH CONDITIONS** — fix level 6 first | Medium | How the product decides someone has actually learned something | L6 is currently unawardable; the 90-day decay number has no basis |
| **OD-07** | Accept principles 11 and 12? | **ACCEPT** | High | Closes the two most serious holes found in Phase 0 | None material |
| **OD-08** | Approve Phase 0.5 and authorise Phase 1? | **ACCEPT WITH CONDITIONS** — approve after corrections; authorise a *reduced* Phase 1 | Medium-high | Starts 3–4 months of research | ~10 research participants have not been found |

**Dependencies.** `OD-05` partly depends on `OD-03` (one of its three items is ADR-0004's
mechanism). `OD-02` strengthens or weakens with `OD-06`. `OD-08` is informed by all seven but
blocked by none. `OD-01`, `OD-04`, `OD-07` are independent.

---

## OD-01 — Adopt M09 Engineering Practice into the product vision?

| | |
|---|---|
| **Exact question** | "Adopt **M09 Engineering Practice** into the product vision?" Default if undecided: not adopted; Phase 0's 8-module vision stands. |
| **In practical terms** | A module teaching what an engineer does day to day: Git (including resolving merge conflicts), writing tests, debugging from a stack trace, HTTP and APIs, authentication, containers (Docker), CI/CD pipelines, reading logs and metrics, investigating an incident, refactoring. Phase 0 had these scattered inside a computer-science-theory module. |
| **Why it matters** | Theory and practice are different disciplines — "how a CPU executes an instruction" is knowledge, "resolve this merge conflict" is a skill, and only the second is learned by doing. Phase 0 mixed them, and topics spread across other modules reliably get taught by nobody. This is also the most visible gap in self-taught developers. |
| **If approved** | The written vision gains a module. Its first tranche (Git, testing, debugging) is pencilled in at v0.6 — on current estimates, **well over two years away**. Nothing is built now. |
| **If rejected** | Phase 0's eight-module vision stands and these topics stay inside M08 as a mixed bag, where in practice they will be under-taught. The gap does not disappear; it stays unowned. |
| **Technical implications** | Tranches 1–2 (Git, testing, debugging, HTTP, auth, secure coding) are plausibly executable in a browser, and the secure-coding lessons reuse the SQL engine the MVP already builds — genuinely free. **Tranche 3 (containers, CI/CD, deployment, operations) cannot run in a browser at all** and would be taught through models. |
| **Educational implications** | Strongly positive for tranches 1–2 — a real merge conflict is the single most valuable Git lesson and almost every tutorial skips it. **Negative risk for tranche 3:** teaching Docker through a simulation, in a product whose first principle is genuine execution, risks leaving learners falsely confident about a tool they have never actually run. |
| **Scope and timeline** | ~45 topics, more than half needing real execution. On its own it is a larger commitment than the entire MVP. Tranching it is essential. |
| **Risks** | `R19` content ageing — the fastest-rotting content in the product (CI syntax and container practice churn constantly); residual High, permanent. `R20` simulated environments teaching habits that do not transfer. `R6` content volume. |
| **Dependencies** | Needs a programming language to exist (M01/M02). Tranche 3 gated on `RQ-14`. **Also contains a sequencing defect:** its debugging topic is documented as reusing M03's code-tracing infrastructure, but M09 is scheduled at v0.6 and that infrastructure arrives at v0.7. |
| **Evidence available** | The pedagogical argument (theory ≠ practice) is sound. The per-topic read/interact/execute/debug/build analysis in Doc 05 §3 is careful and honest about what cannot be executed. |
| **Evidence missing** | `RQ-14` — how much of Git, HTTP and testing genuinely runs in a browser. Untested. No assessment design exists for the module, so it currently has no link to the competency model. |
| **Recommendation** | **ACCEPT WITH CONDITIONS.** Adopt tranches 1–2 into the vision. Mark **tranche 3 RESEARCH REQUIRED**, and be genuinely willing to conclude that container, CI/CD and deployment teaching does not belong in this product. Fix the debugging/tracing sequencing before it is scheduled. |
| **Confidence** | **Medium-high** on tranches 1–2. **Low** that tranche 3 belongs here at all. |
| **Reversible?** | **Fully.** It is a line in a vision document and nothing is built for years. |

---

## OD-02 — Adopt M10 Project Engineering Lab into the product vision?

| | |
|---|---|
| **Exact question** | "Adopt **M10 Project Engineering Lab** into the product vision?" Default: not adopted. |
| **In practical terms** | A module where the learner builds complete small systems — a CLI tool, then a database-backed tool, then a REST API, then larger ones — each with requirements, architecture choices, a data model, tests, an injected bug to diagnose, and a mid-project requirement change. Each choice is recorded in a "decision journal", and the later requirement change is chosen to expose what the earlier choices cost. |
| **Why it matters** | Two reasons, and the second is stronger. (1) Phase 0's journey ended at "can reason about distributed systems" and never reached "has built something" — for a career-switcher, the built thing is the actual goal. (2) **Structural:** the competency model's top level is "transfer" — applying a concept in a situation never taught — and no other module forces it. Lessons and exercises can all be passed by pattern-matching by a determined learner. A project cannot. Without M10 the competency model has a top level nothing reaches. |
| **If approved** | The vision gains a module at v1.0, with a commitment to only **2–3 projects, not the ten listed**. Nothing is built now. |
| **If rejected** | The product teaches concepts and never integration. The competency model's apex is unreachable in practice as well as (currently) in theory. A career-switcher leaves with a score and nothing to show. |
| **Technical implications** | The most dependent module in the product (needs M01, M04, M05, M06, M09) — correctly last. Needs a real database (already proven by the MVP), a test runner, HTTP, and ideally Git. **Containers and real deployment are not possible in a browser**, so the final project steps are either modelled and labelled, or the project honestly stops before deployment. |
| **Educational implications** | The highest-value module in the vision, and the decision journal is the best single idea in Phase 0.5 — it teaches trade-off reasoning *by consequence* rather than by description, which is how engineers actually learn it. Main danger: degenerating into a copy-along tutorial, which is the default outcome unless actively prevented. |
| **Scope and timeline** | Very large: 40–80 hours to author **one** project. Hence 2–3, not 10. v1.0, i.e. years away. |
| **Risks** | `R21` becoming tutorials (the mitigation is "content discipline", which is an intention, not a mechanism). `R22` evidence being misread as certification. `R23` effort. Also unaddressed: what happens when a project simply defeats a learner — the dropout path is likely for beginners and is not designed. |
| **Dependencies** | Everything above it. Also `OD-06`: if the competency model is rejected, M10's strongest argument (filling the apex gap) disappears, and it becomes a good idea rather than a structural necessity. |
| **Evidence available** | The structural argument is sound and verifiable against Doc 03 — no other module forces the apex level. The twelve-part project structure is concrete and repeatable, which is what makes authoring 2–3 of them feasible. |
| **Evidence missing** | `RQ-18` — whether project work can be evaluated credibly without human review at scale. Doc 04's own answer (report evidence, never a grade) is honest but means the module cannot tell a learner whether their design was *good*. |
| **Recommendation** | **ACCEPT** into the vision. It is the correct fix for a real hole, it costs nothing today, and the competency model needs it to be coherent. Keep the commitment at 2–3 projects and present the other seven as candidates, not a plan. |
| **Confidence** | **High** that it belongs in the vision. **Medium** that 2–3 projects can be authored to the described depth by one person. |
| **Reversible?** | **Fully.** Vision-only, years from delivery. |

---

## OD-03 — Accept ADR-0004 (shared contracts + provenance)?

| | |
|---|---|
| **Exact question** | "Accept **ADR-0004** (shared contracts + provenance at v0.1)?" Default: not accepted; decision `D-013` stands unrefined. |
| **In practical terms** | Two things. (1) **Write down** — now, in words, not code — a shared vocabulary that all future parts of the product will use: what an "execution" is, what a "step" is, how errors are reported, how progress is recorded. Implement only what the SQL studio actually needs. (2) **Provenance:** every number, table or animation the product shows must be tagged as one of four kinds — `real` (actual engine output), `derived` (we computed it from real data using our own logic), `modelled` (our simulation; nothing real ran), `curated` (a hand-made teaching animation). |
| **Why it matters** | Odyssey's entire claim is "what we show you really happened". Phase 0 expressed that as prose spread across nine documents. **Prose erodes** — in three years, across ten modules, with a tired maintainer or a new contributor, nothing would have stopped a simulated number being displayed as a real one. A mandatory tag turns a writing habit into a code-level rule. The contract half rests on a sound asymmetry: *writing down* a vocabulary is nearly free now and very expensive later, because retrofitting it means rewriting every module. |
| **If approved** | A few days of design work at v0.1 that v0.1 alone does not need, plus a required tag on every displayed value from day one. |
| **If rejected** | The honesty guarantee stays a convention. Conventions survive while the author remembers them. Five future engines each invent their own vocabulary, and unifying them later means rewriting all five. |
| **Technical implications** | The contract definition is low-risk and cheap. Provenance as a required field is straightforward. **The ADR's stronger claim — that provenance is "non-downgradable" and that mislabelling "fails the build" — is over-claimed.** Enforcing a required field is easy; enforcing that a `modelled` value can never reach a `real` display path, across every rendering route, needs special type techniques plus lint rules plus discipline, and depends on a stack not yet chosen. |
| **Educational implications** | Positive and slightly underrated: learners come to read `modelled` versus `real` as meaningful, which teaches the distinction rather than merely complying with it. |
| **Scope and timeline** | Small — days, not weeks — but it lands inside v0.1, the only committed version. |
| **Risks** | Over-claiming enforceability and then quietly relaxing it would be worse than never claiming it. Friction: where an entire screen is one provenance (all of a simulation is `modelled`), a per-value tag is noise. |
| **Dependencies** | `OD-05`, whose item C-12 is this mechanism. `RQ-21` tests enforceability; `RQ-12` (stack choice) constrains it. |
| **Evidence available** | The cheap-to-define / expensive-to-retrofit asymmetry is sound reasoning. The four categories cover the real cases in the product today. |
| **Evidence missing** | Three things. (1) **Where `real` ends and `derived` begins is unresolved at the exact case the contract exists for** — a SQL pipeline stage's rows come from a *real* engine running a query *we* constructed. (2) Whether the enforcement claim holds (`RQ-21`). (3) Whether a simpler form — provenance declared per panel with per-value override — would do the same job with less friction. That alternative was never considered. |
| **Recommendation** | **ACCEPT WITH CONDITIONS.** Accept the contract definitions and provenance as a **mandatory field**. Do **not** accept "non-downgradable / fails the build" as a commitment until `RQ-21` establishes it — state it as an aim. Before implementation, resolve the `real`/`derived` boundary; my proposed rule is that **the tag describes the claim being made, not the mechanism** — so a decomposed pipeline stage is `derived`, because the claim "this is what the engine did here" is ours even though a real query produced the rows. Add a required "why" note to `modelled`, so "necessarily modelled" is distinguishable from "we could not run it here". |
| **Confidence** | **High** on the contract half. **Medium-high** on provenance as a field. **Low** on the enforcement claim as written. |
| **Reversible?** | **Partly.** The contract vocabulary is cheap to revise. A provenance tag threaded through the codebase is harder to remove later — though that is precisely the point of having it. |

---

## OD-04 — Accept ADR-0005 (v0.2 = thin second domain)?

| | |
|---|---|
| **Exact question** | "Accept **ADR-0005** (v0.2 = thin second domain)?" Default: not accepted; Phase 0's v0.2 stands. |
| **In practical terms** | Phase 0 planned v0.2 as "more SQL" — extra practice databases, a second database engine, import/export. ADR-0005 changes it to a thin slice of a *second subject* (a few programming-foundations lessons in one browser-run language) so the shared vocabulary from `OD-03` gets a second, genuinely different user. |
| **Why it matters** | The argument is real: a contract with one implementation is not a contract, it is that implementation's shape with a grander name. If the vocabulary is quietly SQL-shaped, every later module inherits the distortion, and the cost of finding out rises with each one. |
| **If approved** | v0.2's content changes on paper. v0.2 is **not committed scope** and is roughly 18 months away on current estimates. |
| **If rejected** | Phase 0's v0.2 stands, and the contracts stay validated by a single user for another full version. |
| **Technical implications** | Two engines, two content types and two sets of bugs arrive earlier than planned. Needs a browser-runnable language runtime, which is itself unproven here (`RQ-08`). |
| **Educational implications** | Mildly positive — "learn to code" is a wider front door than "learn SQL", which addresses the MVP's one genuine weakness (demand). |
| **Scope and timeline** | Real but deferred cost. The ADR constrains it to "thin", which is the right instinct. |
| **Risks** | Looks like scope creep and resembles the multi-domain MVP that Doc 10 rejected. The distinction (one domain already works by then) is valid but subtle, and subtle distinctions erode. |
| **Dependencies** | `OD-03` — without the contracts there is nothing to validate, and this ADR loses its purpose entirely. |
| **Evidence available** | The "one implementation is not a contract" principle is sound, and the ADR is honest that it rests on it. |
| **Evidence missing** | **The decisive gap: nobody checked whether a cheaper validator exists.** A *contract conformance test* — a deliberately fake second engine, a stub, implementing the same vocabulary — would test domain-neutrality for a tiny fraction of a real second module. The honest counter-argument is that a stub only contains what you already imagined, so it cannot reveal genuinely unforeseen needs. That counter is real but much weaker than ADR-0005 presents, and it was never written down because the alternative was never considered. |
| **Recommendation** | **DEFER.** Keep the *insight* (the contracts need a second user; a conformance stub may suffice). Drop the *decision*. Three reasons: it commits an uncommitted version 18 months out; a cheaper validator plausibly exists and was never evaluated; and **ADR-0005's own review condition concedes the decision should follow real learner feedback** — which is an admission that it should not be made before any exists. Revisit at the end of Phase 1, or after v0.1 ships. |
| **Confidence** | **High** that deferring is correct. This is the weaker of the two ADRs and the one I would most readily overturn in my own prior work. |
| **Reversible?** | **Fully** — and deferring is strictly more reversible than accepting. |

---

## OD-05 — Accept the three v0.1 additions (C-12, C-13, C-14)?

| | |
|---|---|
| **Exact question** | "Accept the three v0.1 additions (`C-12`, `C-13`, `C-14`)?" Default: not accepted; v0.1 exactly as Phase 0 specified. |
| **In practical terms** | Three things added to the *only version actually committed*: **C-12** provenance tags enforced in code; **C-13** the shared vocabulary written down; **C-14** a low-bandwidth mode that loads the page's text content first and fetches the heavy database engine only when the learner reaches a step that needs it. |
| **Why it matters** | **This is the one decision that changes what gets built next.** The other seven adjust a document. This adjusts the work. It is also the single place where `R25` — Phase 0.5 inflating commitment rather than just ambition — can actually bite, so it deserves the most scrutiny of the eight. |
| **If approved** | v0.1 grows by a few days of design (C-13), a required field threaded through the UI (C-12), and a loading strategy (C-14). |
| **If rejected** | v0.1 is exactly Phase 0's. Provenance and the vocabulary get retrofitted later across more modules, at higher cost. Low-bandwidth support arrives later or never. |
| **Technical implications** | C-13 is nearly free — writing a vocabulary down. C-14 is well-understood work (deferred loading) and is the most user-visible of the three. C-12 carries the enforceability uncertainty described in `OD-03`. |
| **Educational implications** | C-14 is the significant one: the beginner persona is on a mid-range laptop and a weak connection, and is simultaneously the hardest to reach and the most important to reach. A multi-megabyte database download before anything appears may lose exactly that learner. |
| **Scope and timeline** | Small in total. C-14 may *improve* the engine choice downstream, by removing payload size as the deciding constraint. |
| **Risks** | C-12 risks committing to an enforcement standard that cannot be met. C-14 risks nothing material. C-13 risks defining a vocabulary against one user (see `OD-04`). |
| **Dependencies** | C-12 **depends on `OD-03`** — it is ADR-0004's mechanism. C-13 is ADR-0004's other half. **If `OD-03` is rejected, C-12 and C-13 should fall with it.** C-14 is independent of everything. |
| **Evidence available** | `R5` (payload versus the beginner) was reasonably promoted to High, which justifies C-14. The retrofit-cost argument justifies C-13. |
| **Evidence missing** | C-12's enforceability (`RQ-21`). Whether lazy loading actually works with these engines (`RQ-26`) — though if it does not, that is itself a finding worth having early. |
| **Recommendation** | **SPLIT the decision — do not answer it as one.** **Accept C-14** (cheap, mitigates a High risk, helps the primary persona, independent). **Accept C-13** (nearly free; the asymmetry argument is sound). **Accept C-12 conditionally with `OD-03`** — as a mandatory field, not as a build-breaking guarantee. Bundling three unrelated items into one yes/no is a flaw in how the decision was framed, and it is mine. |
| **Confidence** | **High** on C-14. **Medium-high** on C-13. **Medium** on C-12 as written; high on the softened form. |
| **Reversible?** | C-14 fully. C-13 fully. C-12 partly — threading a field through code is work to undo. |

---

## OD-06 — Accept the six-level competency model?

| | |
|---|---|
| **Exact question** | "Accept the six-level competency model?" Default: not accepted; Phase 0's two requirements (FR-503/504: mastery needs assessment; opening a page is not mastery) stand alone. |
| **In practical terms** | Six levels of what a learner can do: **L1** state what a thing is · **L2** predict what will happen before running it · **L3** produce a correct solution · **L4** find and fix someone else's bug · **L5** solve an unfamiliar problem unaided · **L6** apply a concept in a context never taught. Each level names the evidence required and how it could be faked. |
| **Why it matters** | It is how the product decides whether someone has actually learned something, rather than attended. Phase 0 asserted mastery requires assessment and never said what was being measured. |
| **If approved** | The vision gains a measurement framework; v0.1 implements only L1–L5 for SQL. |
| **If rejected** | Phase 0's two requirements stand. They forbid the worst behaviour (counting page views as learning) but give no way to describe progress. |
| **Technical implications** | Modest for v0.1. One requirement matters and is right: **engagement data and competency data must be stored as structurally separate things, not one store with a flag** — because every product that conflated them did so via a label, and labels erode. |
| **Educational implications** | Mostly strong. L2 (predict before running) is genuinely valuable and cheap, and the UI consequence — the prediction must be *locked* before execution is allowed, or the level is unmeasurable — is a real insight. The "how this level can be faked" column is rare and good. |
| **Scope and timeline** | The model is larger than one module needs. Authoring L6 items is the most expensive content in the product and cannot be templated. |
| **Risks** | **A logical defect, not merely a risk.** L6 requires the learner to *justify* their choice; the same document establishes that justification cannot be auto-graded without a paid AI (forbidden as mandatory) and so counts only as self-report; and it then forbids a mastery claim founded on self-report alone. **L6 is therefore unawardable by construction** — while being described as the only level that separates understanding from pattern-matching, and the thing M10 exists to force. The acceptance criterion certifying the model as measurable (`AC-05-25`) is marked passed and is false. |
| **Dependencies** | `OD-02` — M10 is the only module that forces L6, so the two stand or fall together. Also unreconciled with Phase 0's eight success metrics, which neither document references. |
| **Evidence available** | L1–L5 are clearly distinguishable and each has plausible auto-gradable evidence. The non-signals list (time spent, streaks, attempts) is correct. |
| **Evidence missing** | How to grade explanation without a paid AI (`RQ-15`) — unsolved. The 90-day decay default is admitted to have no basis and still appears as a default. |
| **Recommendation** | **ACCEPT WITH CONDITIONS — do not adopt until L6 is fixed.** Proposed fix: define L6 operationally as *"L3-or-above performance on an item from a domain in which the learner was never taught the concept"*. That is auto-gradable (the tests pass or they do not), is a defensible **proxy** for transfer, and must be labelled a proxy — dropping any claim to measure the *quality* of transfer. Also remove the 90-day number or derive it, and reconcile the model with Phase 0's success metrics so the product has one measurement system rather than two. |
| **Confidence** | **High** on L1–L5. **Low** on L6 as written; **medium** on the proposed replacement. |
| **Reversible?** | **Mostly.** The level definitions are cheap to revise, but anything already authored and tagged to a level would need re-tagging. |

---

## OD-07 — Accept principles 11 and 12?

| | |
|---|---|
| **Exact question** | "Accept principles 11 and 12?" Default: not accepted. |
| **In practical terms** | **Principle 11:** educational correctness is *verified*, not assumed — a lesson must be reviewed by a human for whether it teaches the truth, because automated checks only prove the picture matches the engine. **Principle 12:** the learner keeps what they produce — their work, progress and evidence are exportable and portable, and a browser must not be able to silently delete them. |
| **Why it matters** | These are the two most serious holes Phase 0.5 found. Principle 11's case is the sharpest argument in the whole document set: a lesson can pass every automated check and still teach something false — that `DISTINCT` is the fix for a duplicated-row join, that an index always speeds a query up. **A learner misled by an honest-looking visualisation is worse off than one shown an obvious cartoon**, because they cannot detect the error and the product's visible rigour makes them trust it more. Principle 12 addresses a plain data-loss hazard: local-only storage plus no account plus browser eviction can erase months of work with no warning and no recovery. |
| **If approved** | Content cannot be published without an educational review pass. Export prompts, honest first-run disclosure and durable-storage requests become requirements. |
| **If rejected** | The product has no defence against confidently teaching wrong things, and no defence against silently destroying a learner's record. Both are credibility-ending in a product whose whole proposition is trustworthiness. |
| **Technical implications** | Principle 11 is a *process*, costing almost no code. Principle 12 needs export, storage-permission requests and prompts — modest, well-understood work. |
| **Educational implications** | Principle 11 is directly protective of the product's purpose. Principle 12 protects the competency record, which is the only thing a learner takes away. |
| **Scope and timeline** | Small. Principle 11 adds a recurring review cost per content item, which is real and ongoing. |
| **Risks** | With one maintainer, educational review **is self-review** — which Doc 09 rates medium-high residual, and the checklist has not yet been shown to catch anything. That weakness is a reason to validate the checklist (`RQ-25`), not a reason to reject the principle. |
| **Dependencies** | None. Both stand alone. |
| **Evidence available** | The argument for 11 is airtight on inspection: automated reconciliation genuinely cannot evaluate prose. The hazard behind 12 is well-documented browser behaviour. |
| **Evidence missing** | Whether the review checklist works (`RQ-25`, a planted-error test). Measured eviction behaviour per browser (`RQ-20`). Neither gap argues against adopting the principles. |
| **Recommendation** | **ACCEPT.** The easiest yes of the eight: both are cheap, both close critical risks, neither adds build scope, and both sit squarely inside the product's existing identity rather than extending it. |
| **Confidence** | **High.** |
| **Reversible?** | **Fully**, though rejecting later would be a visible reduction in the product's own standards. |

---

## OD-08 — Approve Phase 0.5 and authorise Phase 1?

| | |
|---|---|
| **Exact question** | "Approve Phase 0.5 and authorise Phase 1?" Default: Phase 1 does not begin. |
| **In practical terms** | Two things bundled: (a) accept Phase 0.5 as the project's baseline, and (b) start Phase 1 — 17 research experiments over an estimated 46–55 working days (3–4 calendar months) to answer the open technical questions before any code is written. |
| **Why it matters** | It is the only decision that starts spending significant time, and Phase 1's answers determine whether the MVP as described is buildable at all. |
| **If approved as written** | ~3–4 months of research. Four of the 17 experiments are **silently blocked** — see Risks. |
| **If rejected** | The project pauses. Phase 0.5's findings stand as unadopted proposals. |
| **Technical implications** | The four MVP-blocking questions (which database engine; whether real intermediate query rows can be shown honestly; which SQL parser; the content format) are well-formed and could start immediately. |
| **Educational implications** | One experiment matters more than the rest: **S2, watching ~5 real beginners attempt the first lesson.** It is the cheapest item in the plan and the only one that can show the core premise is wrong. Putting it late would be the classic mistake; the plan correctly puts it first — but see Risks. |
| **Scope and timeline** | **46–55 days is a sum of 17 invented timeboxes with no velocity data.** Each is individually plausible; summing optimistic estimates compounds error rather than cancelling it. Treat it as an order of magnitude, not a schedule. |
| **Risks** | **The decisive one: Phase 1 depends on roughly ten people who have not been found.** It needs ~5 beginners and ~3 experienced developers (S2), a screen-reader user (S11), and a domain reviewer (S15 / `R14`). **The word "recruit" appears exactly once across all 14 documents, inside a consequence clause.** There is no recruitment plan, so four experiments — including the premise-testing one — cannot start. Separately, Phase 1 requires accessibility-auditing and educational-review expertise that is nowhere claimed. |
| **Dependencies** | Informed by OD-01…07 but blocked by none. Internally, the provenance-enforcement experiment must follow the stack choice, which is mildly circular since its answer should inform that choice. |
| **Evidence available** | **[VERIFIED]** all 14 documents exist and are substantive; Phase 0 is byte-identical to its commit; no code has been written. The sequencing logic is sound and the "findings that would change the plan" table is genuinely decision-useful. |
| **Evidence missing** | Any validated estimate of your own working velocity. A recruitment plan. Resolution of the five internal contradictions listed in Document 06 of this review. |
| **Recommendation** | **ACCEPT WITH CONDITIONS, and split the bundle.** (1) **Approve Phase 0.5 as a corrected baseline** — not as-is. The five corrections are edits to existing documents, not new work: fix the L6 deadlock, remove the matrix totals, replace the 35–55× figure, restate the acceptance numbers, resolve the `RQ-14` and M09/M03 contradictions. (2) **Authorise a reduced Phase 1 now** — the seven experiments needing nobody but you (engine benchmark, parser, intermediate rows, authoring format, editor, persistence, dependency health). (3) **Hold the four people-dependent experiments** as a separate track, gated on a recruitment plan. Do not authorise the full 17-spike, 46–55-day plan as a schedule. |
| **Confidence** | **Medium-high** on the reduced authorisation. **Low** that the plan as written could be executed as scheduled. |
| **Reversible?** | **Yes** — research produces findings, not commitments, and the plan's own rule is that every spike is throwaway. |

---

## Suggested order of decisions

1. **`OD-07`** — accept. Cheapest, clearest, closes two critical risks.
2. **`OD-02`** — accept into the vision. Costs nothing; the competency model needs it.
3. **`OD-01`** — accept tranches 1–2, hold tranche 3.
4. **`OD-03`** — accept the contract, soften the enforcement claim, resolve `real`/`derived`.
5. **`OD-05`** — split: C-13 and C-14 yes; C-12 follows `OD-03`.
6. **`OD-04`** — defer.
7. **`OD-06`** — return for the L6 fix, then accept.
8. **`OD-08`** — approve the corrected baseline; authorise the reduced Phase 1 only.

**Two decisions can wait at no cost:** `OD-04` (defer *is* the recommendation) and `OD-06` (needs
a correction first). **Five are safe to approve now.** **One — `OD-05` — is the only one that
changes what you build next**, and it should be answered as three separate questions rather than one.

**Where I disagree with my own Phase 0.5 defaults.** Phase 0.5 set every default to "no change",
which is the right posture for a document arguing for expansion. But "no change" is *not* the
sensible answer on five of the eight: `OD-07` and `OD-02` are near-free and fix real holes, and
`OD-01`, `OD-03` and `OD-05` are correct in substance once narrowed. The default is only the
right answer on `OD-04` — and there I now recommend deferring rather than rejecting, so that the
argument survives even though the decision does not.
