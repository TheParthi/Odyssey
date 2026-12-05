# ADR-0005 — v0.2 is a thin second domain, not more SQL

| | |
|---|---|
| **Status** | **Deferred** — owner decision `OD-04`, 2026-12-04. **Not rejected.** See §Owner decision. |
| **Date** | 2026-12-03 |
| **Phase** | 0.5 |
| **Changes** | Phase 0 recommended build sequence (`docs/phase0/05-feature-inventory-and-dependencies.md` §2) |
| **Supersedes** | Nothing. ADR-0001 and ADR-0002 are unaffected and reaffirmed. |
| **Related** | ADR-0004; Phase 0.5 Documents 06, 10 |

---

## Context

Phase 0's recommended sequence set **v0.2 = "M04 depth: remaining datasets, second engine,
import/export"**, with the rationale *"deepen before widening; respond to real feedback."*

That rationale is good and the conclusion does not follow from it. Phase 0.5's MVP reassessment
(Document 10 §2) scored four MVP candidates across twelve criteria. The SQL Studio won — 54 against 45, 41 and 33 — and ranked first or joint-first on 10 of 12
criteria. *(Correction G-4, 2026-12-04: the word "decisively" is withdrawn. The matrix double-counts
tractability across five criteria; the de-correlated margin is ≈5%, not 20%. The conclusion stands
and was independently re-verified. This ADR's reusability argument is unaffected, since it rests on
the criterion SQL **lost**, not on the size of its win.)*

It lost outright on exactly two. One was raw user demand, which is real but not actionable. The
other was **reusability**, where the "integrated slice" candidate scored higher, and that one
*is* actionable:

> A contract with one implementation is not a contract. It is that implementation's shape with
> a more impressive name.

ADR-0004 commits to defining shared contracts at v0.1 — timeline, navigation, provenance,
errors, assessment results, concept identifiers — on the argument that defining them early is
cheap and retrofitting them is expensive. But those contracts will have been written against a
**single** consumer: the SQL engine. Whether they are genuinely domain-neutral or quietly
SQL-shaped is unknowable until a second, different engine uses them.

Spending all of v0.2 on more SQL leaves that question open for another full version, while
later modules are built on contracts nobody has tested. The cost of discovering they are
SQL-shaped rises with every module added on top of them.

There is also a product argument. SQL's weakest criterion was demand: more people arrive wanting
"learn to code" than "learn SQL". A thin Programming Foundations slice is the cheapest available
widening of the front door.

---

## Decision

**v0.2 delivers a deliberately thin slice of a second domain, plus the highest-value SQL depth —
not SQL breadth alone.**

| | Phase 0 v0.2 | This ADR |
|---|---|---|
| Primary content | More SQL datasets, second engine, import/export | **Thin M01 Programming Foundations slice** |
| Secondary | — | Highest-value SQL depth only |
| Purpose | Breadth in one module | **Prove the shared contracts have two real consumers** |
| Validates | Nothing new architecturally | Provenance, timeline, playback, competency, content format — across two different engines |

**Thin means thin.** One browser-executable language (Pyodide or JavaScript, per `RQ-12` and
`RQ-08`'s browser-side findings), a handful of units, and the execution timeline. It is not
M01; M01 remains at v0.3. The slice exists to exercise a second engine against the same
contracts, at the smallest honest size that does so.

Deferred from v0.2 to later: second SQL engine, database import/export, the remaining seven
practice databases, query comparison.

---

## Consequences

### Positive

- The shared contracts get a second consumer **one version after they are defined**, which is
  the earliest point at which they can be validated at all.
- Any SQL-shaped assumption in the contracts surfaces while exactly one module depends on them,
  rather than after five do.
- Addresses the MVP's single actionable weakness — demand — by widening the entry point to
  "learn to code".
- Proves Odyssey is a **platform** rather than a SQL site, to learners and to any prospective
  contributor. That matters for `R18` (contributor onboarding), where the project's apparent
  shape affects whether anyone joins.
- Exercises the content platform (Document 07) against a second domain, which is where a format
  fitted only to SQL would otherwise go undetected.
- Preserves the zero-cost, zero-sandbox posture: a browser-executable language keeps the hosting
  and security advantages that made ADR-0002 compelling.

### Negative, and accepted

- **SQL depth is delayed.** Learners who finish the MVP curriculum wait longer for more
  datasets and a second dialect. Accepted: the MVP curriculum is already complete through
  window functions, transactions and indexes — it is not a thin product awaiting rescue.
- Two domains means two engines, two content types and two sets of bugs earlier than planned.
  This is a real cost and the reason the slice is constrained to "thin".
- Risks looking like scope creep, and resembling the "integrated slice" MVP that Document 10
  rejected. The distinction is sequencing: it is rejected **as an MVP** because it doubles the
  work before anything ships, and adopted **as v0.2** because by then one domain already works.
- Depends on a browser-executable language being viable, which is partly `[OPEN]` (`RQ-08`).

### Neutral

- No change to v0.1. ADR-0001 and ADR-0002 are unaffected.

---

## Alternatives considered

**A. Keep Phase 0's v0.2 (deepen SQL).**
Rejected. Good rationale, wrong conclusion: it leaves the contracts untested for another
version while later modules queue up behind them.

**B. Make the integrated slice the MVP instead.**
Rejected in Document 10 §2 — it scored 45 against SQL's 54, mainly on effort, uncertainty,
content cost and time-to-first-outcome. Doing two domains before anything ships is how nothing
ships (`R2`).

**C. Go straight to full M01 at v0.2.**
Rejected. M01's curriculum is `XL` (zero to recursion) and would consume a version on content
rather than on validating architecture. The contract-validation goal needs a *second engine*,
not a *complete module*.

**D. Jump to M03 DSA at v0.2 for the demand.**
Rejected. `R1` is unresolved at that point, System A's content cost depends on `RQ-19`, and it
needs execution infrastructure deferred to v0.5.

---

## Evidence still needed

- `RQ-08` / spike S9 — is a browser-side language runtime (Pyodide, QuickJS-WASM) viable at
  acceptable payload, preserving the zero-cost position?
- `RQ-21` / S13 — do the provenance and timeline contracts hold across two engine types?
- `RQ-26` — does lazy loading cope with two engines, not one?
- Spike S2 and v0.1's real learner feedback, which may argue for SQL depth over a second domain.

## Review condition

Revisit if v0.1's learner feedback shows SQL depth is the dominant unmet need, or if `RQ-08`
finds no browser-executable runtime at acceptable cost. In the latter case the fallback is **not**
to add a server at v0.2 — that would discard ADR-0002's central advantage — but to pick whichever
second domain can run client-side, or to accept Phase 0's original v0.2 and validate the contracts
at v0.3 instead.


---

## Owner decision — 2026-12-04

**Recorded, not rewritten.** Every section above is the original Phase 0.5 text, with one inline
correction (G-4) marked in place. This section records the owner's decision.

**Decision: DEFERRED** (`OD-04`). Explicitly **not rejected**, and explicitly **not a cancellation of
future dedicated studios** — Odyssey's studio architecture is a confirmed owner requirement
(see `docs/phase0.5/15-professional-first-release-standard.md`).

### Why deferred rather than accepted

1. **A cheaper validator was never evaluated.** The four alternatives considered do not include a
   **contract conformance test** — a deliberately fake second engine implementing the Doc 06 §3
   contracts, with a test suite asserting they hold for both. That would test domain-neutrality for a
   fraction of a real second module's cost. The honest counter — a stub contains only what you
   already imagined, so it cannot surface genuinely unforeseen needs — is real but weaker than this
   ADR implies, and it is absent here because the option was never raised.
2. **It commits an uncommitted version roughly 18 months out**, before a single learner has used v0.1.
3. **Its own review condition concedes the point:** *"Revisit if v0.1's learner feedback shows SQL
   depth is the dominant unmet need"*, and Evidence still needed lists *"Spike S2 and v0.1's real
   learner feedback, which may argue for SQL depth over a second domain."* The evidence that should
   decide this does not yet exist.

### What survives the deferral

| Kept as | Content |
|---|---|
| **A requirement** | The shared contracts must acquire a second consumer **before a third module depends on them**. This is the durable content of the ADR and binds the roadmap. |
| **A research question** | Can a lightweight conformance test validate domain-neutrality sufficiently, or is a real second engine required? → **spike `S18`**, authorised under owner decision Q-8. |
| **A gate** | Revisit v0.2's content when v0.1 ships and `S2`'s learner data exists. |
| **A standing rule** | If no browser-executable runtime proves viable, the answer is **never** to add a server at v0.2 — that would discard ADR-0002's central advantage. |
| **The instinct** | "Thin means thin." Whatever form this eventually takes stays minimal. |

### Consequence for the roadmap

Phase 0's v0.2 ("deepen SQL") stands for now. v0.2's content is **not decided** and is not committed
either way. Document 10's roadmap is annotated accordingly.
