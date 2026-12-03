# 06 — Risk Register

Phase 0 · Odyssey · 2026-12-03

Scoring: Likelihood × Impact, each Low / Medium / High.
**Severity** = the honest combination, not an average.

> This is the most important document in Phase 0. Everything else describes what we intend
> to build; this describes what will actually happen if we are careless.

---

## Summary

| ID | Risk | Likelihood | Impact | Severity | Status |
|---|---|---|---|---|---|
| `R1` | System B (multi-language execution tracing) is research-grade, not an implementable feature | **High** | **High** | 🔴 **Critical** | Mitigated by deferral |
| `R2` | Scope collapse — eight modules attempted at once; nothing finishes | **High** | **High** | 🔴 **Critical** | Mitigated by `ADR-0001` |
| `R6` | Content authoring volume dwarfs engineering effort and is underestimated | **High** | **High** | 🔴 **Critical** | Partially mitigated |
| `R3` | SQL visualisation cannot show real intermediate rows without misrepresenting the engine | **Medium** | **High** | 🟠 High | Open — `RQ-02` |
| `R10` | Single maintainer; bus factor 1; motivation decay over a multi-year scope | **High** | **Medium** | 🟠 High | Partially mitigated |
| `R4` | M02 execution infrastructure: licensing, cost and security all land at once | **Medium** | **High** | 🟠 High | Deferred, researched early |
| `R5` | WASM payload breaks first-load performance for the primary persona | **Medium** | **Medium** | 🟡 Medium | Open — `RQ-01` |
| `R7` | "Completely free" becomes untrue once M02 ships, damaging credibility | **Medium** | **Medium** | 🟡 Medium | Mitigated by disclosure |
| `R8` | Accessibility of animated visualisation is asserted rather than achieved | **Medium** | **Medium** | 🟡 Medium | Open — `RQ-06` |
| `R9` | Untrusted code execution abuse (post-MVP) | **Medium** | **High** | 🟡 Medium (deferred) | Not applicable to MVP |
| `R11` | Personas and success metrics are unvalidated assumptions | **High** | **Medium** | 🟡 Medium | Open — `RQ-10` |
| `R12` | Over-building the shared learning engine before it has consumers | **Medium** | **Medium** | 🟡 Medium | Mitigated by FR-5xx minimalism |
| `R13` | Privacy stance and success metrics are mutually exclusive | **High** | **Low** | 🟢 Low | Open — `RQ-09` |

---

## Critical risks

### `R1` — System B is a research problem, not a feature 🔴

**The risk.** The brief requires visualising the *actual* execution of the learner's own code —
source lines, variables, pointers, memory, recursion — across 12 languages including C, C++,
Rust and Go. This is presented as a module. It is not. It is an open research area.

**Evidence.** Python Tutor is the named reference and the most advanced tool of its kind after
many years of work by a researcher who specialised in exactly this. It handles Python and
JavaScript well. Its C/C++ support depends on a Valgrind-based backend and is comparatively
fragile. **No mainstream tool offers step-level memory visualisation for Rust or Go at all.**
If the state of the art does not do it after a decade, a solo project will not do it in a quarter.

**Impact if ignored.** Months spent on per-language instrumentation with nothing shippable,
and the near-certain outcome of eventually shipping a *fake* trace to escape the hole — which
destroys the product's only real differentiator.

**Mitigation `[CONFIRMED]`**
1. System B is excluded from the MVP entirely.
2. System A (curated animations) ships first and independently, at v0.4 — it delivers most
   of the educational value with none of the research risk.
3. `RQ-11` spikes System B against **one** language before any commitment.
4. The permanent fallback is explicitly sanctioned: support System B for 1–2 languages, well,
   and **never claim 12**. A tool that honestly traces Python is far more valuable than one
   that pretends to trace Rust.

**Residual risk:** Low, once deferred. The risk is almost entirely in attempting it early.

---

### `R2` — Scope collapse 🔴

**The risk.** The brief describes 8–12 distinct products — a judge, a tracer, a SQL engine, a
diagram tool, a simulator, a UML studio, an LMS. Attempted together, each reaches 30%
completion and none becomes usable. This is the single most common death of ambitious
solo projects, and the brief's own framing ("one of the most comprehensive platforms possible")
actively encourages it.

**Impact.** Total. A platform that is 30% of eight things teaches nobody anything.

**Mitigation `[CONFIRMED]`**
1. `ADR-0001` — MVP-first; one module to genuine completeness before the second begins.
2. A hard definition of done per version (document 08), so "finished" is not a feeling.
3. Each module is sequenced in document 05 §2 and may not be started early for enthusiasm.
4. v0.1 is deliberately *narrow and complete* rather than broad and partial.

**Residual risk:** Medium. The mitigation is a discipline, and discipline erodes. The main
threat is the owner — reasonably — becoming excited about M07 while M04's curriculum is half
written. **The countermeasure is this sentence, written down in advance.**

---

### `R6` — Content volume is the real project 🔴

**The risk.** Document 05 shows the pattern plainly: engineering items are mostly `M`/`L`,
while curriculum and curated animations are `XL`/`XXL`. ~30 SQL units for the MVP alone, each
needing objectives, explanation, worked example, interactive element, exercise, validated
expected results and edge cases. Then ~25 DSA topics. Then a *bespoke, hand-authored animation
per DSA problem* — a cost that scales linearly with problem count forever.

**Why it is underestimated.** Engineering progress is visible and rewarding; content is slow,
repetitive, and feels like "not real work". Teams consistently build the platform and then
discover they have twelve lessons.

**Impact.** An excellent engine with no curriculum. Technically impressive, educationally worthless.

**Mitigation**
1. `[CONFIRMED]` Content is authored as **data, not code** (FR-410) so contributors can add it.
2. `[CONFIRMED]` Authoring format designed in Phase 2 with first-class care — `RQ-07`.
3. `[RECOMMENDED]` Build content and engine in vertical slices: five complete lessons before
   the sixth engine feature, so the content cost is felt early rather than discovered late.
4. `[RECOMMENDED]` Measure and record real authoring time for the first five units, and
   extrapolate honestly instead of estimating optimistically.
5. `[RECOMMENDED]` Curate ruthlessly. "Every important concept" (principle 2) must mean
   *important*, not *every*.

**Residual risk:** High. This is the risk most likely to be the actual cause of failure, and
the one we are least able to engineer away.

---

## High risks

### `R3` — The intermediate-rows honesty problem 🟠

**The risk.** The MVP's differentiator is showing real rows at each pipeline stage. But a SQL
engine does not expose intermediate result sets. `EXPLAIN ANALYZE` gives a *physical plan* with
per-node row counts and timings — not the rows themselves. To show actual rows per stage we
must decompose the query and execute derived sub-queries. **Those stages are then our logical
decomposition, not what the engine did** — the optimiser legitimately reorders, merges and
short-circuits. Presenting our decomposition as the engine's execution would be precisely the
kind of fabrication rule 1 forbids.

**Impact.** Either the headline feature is dropped, or the product's integrity is compromised
at exactly the point it claims to be superior.

**Mitigation `[CONFIRMED]`**
1. Show **both**, labelled unmistakably: a *logical pipeline* ("how SQL is defined to resolve,
   step by step, with your real data") and the *physical plan* ("what the engine actually
   chose to do"). FR-304.
2. State plainly that the optimiser may reorder, and show where it did — this is itself a
   genuinely valuable lesson, and arguably a better one than the original feature.
3. Surface disagreements rather than hide them (FR-305).
4. Where decomposition is unreliable, refuse and fall back to the real plan (FR-315).
5. Automated reconciliation against engine output; discrepancy blocks release (NFR-207).

**This reframing turns the risk into a feature.** "Here is what you asked for, here is what
the database actually did, and here is why they differ" is a more advanced lesson than a
simple pipeline animation would have been. Pending `RQ-02`.

---

### `R10` — Bus factor 1, and motivation over years 🟠

**The risk.** One maintainer, learning as they go, with a multi-year scope and several other
active projects. The failure is rarely dramatic; it is a six-week gap that becomes permanent.

**Mitigation**
1. `[CONFIRMED]` Every version is independently shippable and useful, so stopping at any point
   leaves something real rather than rubble.
2. `[CONFIRMED]` Self-host in 15 minutes, data-driven content, honest docs — the three things
   that make outside contribution possible (persona P6).
3. `[RECOMMENDED]` v0.1 deliberately small enough to finish while motivation is high. **Nothing
   sustains a project like having shipped one.**
4. `[RECOMMENDED]` Keep the decision log current, so returning after a gap is cheap.

**Residual risk:** Medium. Partly outside engineering control, but materially reduced by
shipping something small and real early.

---

### `R4` — M02's three problems arrive simultaneously 🟠

**The risk.** Server-side multi-language execution brings licensing (Judge0 is GPL-3.0), real
hosting cost, and the full untrusted-code security burden — all at once, and all after
significant investment.

**Mitigation**
1. `[CONFIRMED]` Deferred to v0.5.
2. `[CONFIRMED]` Researched in Phase 1 regardless (`RQ-08`), because the answers change the
   architecture even though the build is later.
3. `[CONFIRMED]` Threat model required before any code ships (NFR-306).
4. `[CONFIRMED]` Start with 2–3 languages, not 12.
5. `[RECOMMENDED]` Evaluate browser-side execution (Pyodide, QuickJS-WASM, WASM toolchains)
   first — it inherits the MVP's zero-cost, zero-sandbox advantage and may cover M01 entirely.

---

## Medium and low risks

### `R5` — WASM payload vs the beginner's laptop 🟡
A full Postgres WASM build is multi-megabyte; P1 Aarav has a mid-range machine and a weak
connection — the exact user least able to absorb it. *Mitigation:* lazy-load the engine only
at the first executable step; stream and cache; show real content while it boots; measure on
real hardware. If NFR-104 fails, the fallback to SQLite is sanctioned (document 04 priority
ordering). `RQ-01`.

### `R7` — The "free" claim degrades 🟡
True at MVP, materially untrue at M02. *Mitigation:* never claim zero hosting cost; publish
real per-phase cost (document 01 §7, NFR-708); keep "free **to the learner**" as the precise
claim. Credibility is damaged by the discovered gap, not the cost.

### `R8` — Accessibility asserted, not achieved 🟡
An animated canvas is the core value, and a genuinely equivalent non-visual experience is
hard. Claiming WCAG AA without solving it is a false claim. *Mitigation:* treat the stage
**data** as the real content and the animation as one rendering; expose it as a semantic table
(FR-317); validate with an actual screen-reader user. `RQ-06`.

### `R9` — Execution abuse 🟡 *(deferred)*
Not applicable to the MVP — the browser is the sandbox, which is a genuine architectural win.
Becomes critical at v0.5: sandbox escape, resource exhaustion, cryptomining, outbound abuse,
cross-submission contamination. *Mitigation:* NFR-305/306 gate the module.

### `R11` — Unvalidated personas and metrics 🟡
Personas are reasoned constructions, not research; the success metrics are therefore guesses
about guesses. *Mitigation:* moderated testing with ~5 learners matching P1 and P3 during
Phase 1 (`RQ-10`) — the cheapest high-value de-risking available. J1 is the specific thing to test.

### `R12` — Premature shared abstraction 🟡
Building a general learning engine, event model and plugin system for eight modules when one
exists produces abstractions fitted to imagined requirements. *Mitigation:* FR-5xx is
deliberately minimal; generalise on the **second** real consumer, not the first. Noted because
the brief's emphasis on reusability pushes the other way, and reuse invented before a second
use case is just speculation.

### `R13` — Privacy vs measurement 🟢
Local-first privacy (NFR-502) and behavioural success metrics are incompatible. *Mitigation:*
`RQ-09` must choose explicitly — opt-in aggregate telemetry, or no telemetry plus moderated
testing and revised metrics. **The one unacceptable outcome is collecting data quietly.**

---

## Review discipline

- Re-scored at the end of every phase and every version.
- A new risk is added when discovered, not at review time.
- Mitigations claimed as done require evidence.
- `R1`, `R2` and `R6` are re-read at the start of every version. They are the ones that kill projects.
