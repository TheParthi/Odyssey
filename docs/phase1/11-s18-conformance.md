# `S18` · Second-domain contract conformance — evidence record

| | |
|---|---|
| **Research question** | Are the shared contracts genuinely domain-neutral, or are they SQL-shaped with a second domain bolted on? |
| **Status** | **COMPLETE** |
| **Result** | **18/18 checks green — and the result is weaker than it looks.** The vacuity analysis shows the second domain **exercised only 6 of 9 checks**; three passed without testing anything. |
| **Decision informed** | ADR-0005 (`v0.2` second domain), deferred by owner decision `OD-04` |
| **Executed** | 2026-12-04 · PGlite 0.6.1 vs a stub stack-machine engine |
| **Artefacts** | `s18/contracts.ts`, `s18/stub-engine.ts`, `s18/conformance.test.mjs`, `s18/vacuity.mjs`, **`s18/negative.mjs`** |
| **Raw evidence** | `evidence/s18-conformance.json`, `s18-vacuity.json`, **`s18-negative.json`** |

---

## 1. Hypothesis, as stated in Doc 14

> The shared contracts are implicitly SQL-shaped. A second domain will reveal assumptions that look
> general but are not — particularly around rows, plans and row counts.

**Falsification condition:** false if a non-SQL engine satisfies every contract check without the
contract being changed.

## 2. Method

A **conformance suite** of nine checks, derived from ADR-0004's provenance contract and `S4`'s
refusal rule, was run against two engines:

| Engine | Domain | Has rows? | Has a query plan? |
|---|---|---|---|
| `pglite-0.6.1` | SQL | **Yes** | **Yes** — `EXPLAIN (ANALYZE, FORMAT JSON)` |
| `stub-stackmachine-0.0.1` | **Programming** — a stack machine executing a tiny program | **No rows at all** | **No plan at all** |

The stub was chosen to be **maximally unlike SQL**: no tabular output, no planner, no cardinality.
If the contracts were secretly SQL-shaped, this is where it would show.

## 3. Results — real

**18 of 18 checks passed. 0 failures.**

| Check | PGlite | Stub |
|---|---|---|
| C1 output is provenance-tagged | ✅ `real` | ✅ `real` |
| C1 every timeline step state is provenance-tagged | ✅ 2 steps | ✅ 5 steps |
| C2 emits only owned provenance | ✅ `used=real,derived` ⊆ `owns=real,derived,modelled` | ✅ `used=real` ⊆ `owns=real,derived` |
| C3 every `modelled` value has a reason | ✅ | ✅ |
| C4 timeline indices contiguous and ordered | ✅ 2 steps | ✅ 5 steps |
| C4 timeline declares reversibility | ✅ `true` | ✅ `true` |
| C5 refusals array present | ✅ | ✅ |
| C6 every row-count claim reconciles with a plan node | ✅ 2 claims vs plan | ✅ *"no engine plan — C6 inapplicable"* |
| C7 contract does not **require** `rowsOut` | ✅ this domain has rows | ✅ **this domain has no rows at all** |

**So the falsification condition was met: a non-SQL engine satisfied every check, unchanged.**

## 4. Why 18/18 is not the finding — the vacuity analysis

A check that passes **because it had nothing to test** is not evidence. Each result was therefore
classified as **EXERCISED** (the check actually inspected something) or **VACUOUS** (it passed
trivially).

| Engine | Exercised | **Vacuous** | Failed |
|---|---|---|---|
| `pglite-0.6.1` | **7** | **2** | 0 |
| `stub-stackmachine-0.0.1` | **6** | **3** | 0 |

### The vacuous passes, named

| Check | Engine | Why it tested nothing |
|---|---|---|
| **C3** every `modelled` value has a reason | **both** | **Neither engine emitted a single `modelled` value.** The check iterated an empty set. |
| **C5** refusals array present | **both** | Neither engine refused anything. The array existed and was empty. |
| **C6** row-count claims reconcile with a plan | **stub only** | **The stub has no plan.** The check correctly declared itself inapplicable — and therefore verified nothing. |

### `[CONSTRAINT]` C6 is the one that matters

**C6 is the honesty reconciliation.** It is the contract expression of `S4`'s refusal rule — the
mechanism that makes the product's central claim enforceable. And it is **exactly the check the
second domain could not exercise**, because a stack machine has no cardinality to reconcile.

So the honest reading of 18/18 is:

| Claim | Status |
|---|---|
| The contracts are **expressible** by a non-SQL engine | **Supported** |
| The contracts do not **require** SQL-shaped output (`rowsOut`, plan nodes) | **Supported** — C7 and C6's inapplicability both demonstrate it |
| The contracts' **honesty machinery** works in a second domain | **NOT SUPPORTED.** Untested. C6 was vacuous, and it is the check that does the work. |
| ADR-0005's thin second domain is validated | **No.** See §5. |

## 5. What this cannot tell us

1. **A stub is not a domain.** `s18/stub-engine.ts` is a few dozen lines executing a fixed program. It
   has no parser, no error reporting, no learner-facing visualisation, no content. **Passing a
   contract is the easiest part of adding a domain**, and it is the only part that was tested.
2. **The second domain never produced a `modelled` or `derived` value**, so the parts of the contract
   that exist specifically to constrain *dishonest* output were never put under pressure.
3. **No refusal was ever generated**, so C5 proved only that a field exists.
4. **The contract was written by the same agent that wrote both engines.** A contract tends to fit the
   engines its author had in mind. A genuinely independent second implementer is the real test, and
   that is a `Q-G8`-class question needing a person.
5. **No DSA or Programming Studio interaction model was designed or tested** — correctly, since Doc 15
   requires domain-specific workflows and §12 of the Phase 1 brief forbids studio design. **So nothing
   here speaks to whether a second domain is a good product decision.**
6. **Nine checks.** The contract surface is larger than nine assertions.

## 5.1 Negative tests — the suite is now proven to fail when it should

`S18`'s first pass recorded that **no engine was written which violates a contract**, so the suite was
unproven to fail. Four deliberately non-conforming engines were therefore run through the same nine
checks, alongside a conforming control.

| | Violation | Intended check | Result |
|---|---|---|---|
| **Control** | conforming engine | — | **9 of 9 pass** — the checks are not simply always-fail |
| **N1** | output carries **no provenance tag** | C1 | ✅ **CAUGHT** |
| **N2** | a `modelled` value with **no reason** (`Q-2` condition 2) | C3 | ✅ **CAUGHT** |
| **N3** | a row-count claim of **22,740 labelled `derived`** that no plan node reports — **`S4`'s refusal rule violated** | C6 | ✅ **CAUGHT** |
| **N4** | emits `curated`, which it does not own, **and** a non-contiguous timeline | C2 | ✅ **CAUGHT** — and C4 caught the timeline too |

**4 of 4 violations caught by their intended check. 0 missed. The control still passes.**

### Why N3 is the one that matters

**N3 is the exact failure the product exists to prevent**: claiming the 22,740-row fan-out as a real
pipeline stage when the engine never computed it. `S4` measured that divergence; **C6 now demonstrably
rejects it.** The honesty reconciliation is not merely present — it fires.

`[CONSTRAINT]` **This also repairs two of the three vacuous passes.** C3 and C6 were vacuous in §4
because no engine emitted a `modelled` value or an unreconciled claim. **N2 and N3 exercise them in
failure mode**, so the checks are now known to be live rather than inert. **C5 (refusals) remains
untested in both directions** — no engine has yet produced a refusal.

### What it still cannot tell us

The negative engines are **hand-written fixtures**, not real engines making real mistakes. They prove
the checks are **sound** against the violations their author imagined. **A violation class nobody
enumerated would still pass**, which is the same limitation `S13` found with V6 and is not solvable by
adding fixtures.

## 6. The follow-on that would close the gap

`[OPEN]` **A second domain that has cardinality but is not SQL** would exercise C6 non-vacuously —
for example a dataframe/collection-pipeline engine (`filter → map → group`), which has row counts and
an inspectable pipeline but is not SQL and has no query planner. **That was not built.** It is
roughly a half-day, and it would turn the one unsupported claim in §4 into a tested one.

A smaller addition, ~1 hour: make each engine emit **one deliberately `modelled` value and one
refusal**, so C3 and C5 stop being vacuous on both engines.

## 7. Limitations beyond §5

- **`[DEVIATION]` `S18` was authorised to run after `S8`.** `S8` is blocked, so `S18` ran in plain
  TypeScript rather than the chosen stack. Findings are portable; **the chosen stack's build pipeline
  is untested.** Re-run cost: ~2 hours, shared with `S13`.
- **The vacuity classifier is itself a heuristic** written alongside the suite. It judges "did this
  check inspect a non-empty set", which is a reasonable proxy and not a proof.
- ~~No negative tests.~~ **CLOSED — §5.1.** Four violation classes, all caught; conforming control
  still passes; C3 and C6 are no longer vacuous. **C5 (refusals) is still untested in both
  directions.**

## 8. What the evidence supports — and what it does not decide

| Decision | Support |
|---|---|
| **ADR-0005 (`v0.2` second domain)** | **Neither supported nor refuted.** The contracts can *accommodate* a second domain; nothing here says one should be built, when, or which. **ADR-0005 remains deferred under `OD-04`, and this spike does not change that.** |
| ADR-0004's contracts are domain-neutral | **Partially supported.** Expressible: yes. Honesty-enforcing in a second domain: **untested** (C6 vacuous). |
| `S4`'s refusal rule as a shared contract | **Not validated outside SQL** — but **proven to fire inside SQL**: C6 rejects an unreconciled 22,740-row claim (§5.1, N3). |
| Doc 15's "dedicated domain-specific studios" requirement | **Untouched and unthreatened.** This spike tested a *contract*, not a studio. Shared contracts are explicitly allowed; a generic studio is not, and nothing here proposes one. |
| **`Q-11` curriculum boundary** | **Unaffected.** No curriculum content was added. |
| `S8`'s shared-platform split | Supports the claim that the provenance contract belongs in the shared platform rather than in SQL Studio. |
| **Recommendation to the owner** | **Do not read 18/18 as a green light.** The useful reading is narrower and still worth having: *the contracts did not have to be bent to admit a non-SQL engine.* Whether a second domain is worth building is a product decision the owner has already deferred, and Phase 1 produced no evidence that should reopen it. |
