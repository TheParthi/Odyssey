# ADR-0006 — Application architecture: static SPA, TypeScript workspace, studio-owned workflows

| | |
|---|---|
| **Status** | **Proposed** — awaiting owner review of the Phase 2 architecture package |
| **Date** | 2026-12-05 |
| **Phase** | 2 (architecture) |
| **Refines** | ADR-0001 (MVP-first scoping) · ADR-0002 (SQL Studio as anchor) · ADR-0003 (free, open, self-hostable) |
| **Supersedes** | Nothing |
| **Related** | ADR-0004 · `phase0.5/02-module-architecture.md` · `phase0.5/06-platform-and-engine-boundaries.md` · `phase1/07-s8-stack.md` |

---

## Context

Phase 0.5 approved the module architecture (`phase0.5/02`) and the platform/engine boundaries
(`phase0.5/06`). ADR-0004 was accepted: shared contracts are **defined** early, shared engines are
**implemented** late. Phase 1 executed eleven spikes and left exactly one authorised task open —
`S8`, the technology stack, **blocked on owner input rather than on research**.

`S8` §4.3 records that the blockage is narrower than the whole stack:

> *"The owner may reasonably defer the framework to Phase 2 entry and settle only the engine now."*

This ADR settles everything `S8` left open **except** the SQL execution engine, which is ADR-0007 and
an owner decision. No application code exists at the time of writing — verified, not assumed.

`[CONSTRAINT]` **Owner decision `Q-9` (repository hygiene) kept research code out of this repository
during Phase 1, and Phase 1 honoured it.** That constraint was scoped to the research phase. This ADR
places **application** code in this repository, which is a change in what the repository holds and is
recorded here rather than made silently. Research code stays where it is, in
`odyssey-phase1-spikes`.

## Decision

### 1. A static single-page application, no backend in v0.1

ADR-0003 commits Odyssey to being **free, open and self-hostable**. The cheapest credible
self-hosting story is a directory of static files behind any web server. Phase 1 measured that this
is achievable: `S1` ran a real PostgreSQL in the browser with two response headers
(`Cross-Origin-Opener-Policy`, `Cross-Origin-Embedder-Policy`) and nothing else.

**v0.1 ships no server-side execution, no database server, no authentication service and no API.**
Learner work lives in the browser (ADR-0009). This is reversible: ADR-0007's adapter admits a
server-backed implementation without changing any call site.

### 2. TypeScript, in strict mode, and this is not a preference

`S13` validated provenance enforcement as a **type-system mechanism**: branded types built on
`unique symbol`, discriminated unions, and a build-time lint. It caught **4 of 4** enumerated
violation classes at build time, found two unenumerated ones, and the `mintReal` import rule caught
**3 of 3** illegal importers.

**That enforcement does not exist in a language without a structural type system.** ADR-0004's
condition 5 — that provenance be mechanically enforceable — is discharged by TypeScript or not at
all. TypeScript **7.0.2**, `strict: true`, `noUncheckedIndexedAccess: true`.

### 3. React, and the reason is measured rather than cultural

| | |
|---|---|
| **Framework payload is noise against the engine** | `S1` measured PGlite at **3.66 MiB brotli**. React + React-DOM is ≈45 KiB brotli — **1.2% of the engine.** `R5` is a payload risk about the *engine*; no framework choice moves it materially |
| **The editor already decided its own integration** | `S6` chose CodeMirror 6 on measured evidence — 7.4× smaller than Monaco, no Tab trap, working schema completion. CodeMirror has maintained React bindings |
| **`R18` — contributor onboarding — is a named risk** | `S16` scored dependency health against a pre-committed bar and raised `R26` for single-maintainer exposure. The framework is the one dependency where a large contributor pool is freely available |
| **`Q-G5`'s three breakpoints need a component model** | `S6` measured CodeMirror laying out correctly at 375 / 360 / 768 px. Composing eight interaction states (ADR-0013) across three breakpoints without a component model is how design systems rot |

**React 19.3.1, React-DOM 19.3.1, Vite 8.4.1, `@vitejs/plugin-react` 6.3.1.** Exact versions pinned in
the lock file; `S16`'s health bar applies to them at each upgrade.

### 4. Vite, because `S1`'s lazy-load result is a build-tool requirement

`S1` measured that **first content stays at 0.2–0.6 s across a 22× bandwidth range** when the engine
is not on the critical path — and that engine-ready reaches **95,929 ms on 3G with brotli**. The
reading path survives only if the engine is a **separately fetched chunk**, loaded on demand.

That is a code-splitting requirement, not a preference. Vite's `import()`-driven chunking and
manual-chunk control express it directly. ADR-0010 specifies the resulting delivery contract.

### 5. Workspace layout — packages by contract boundary, not by file type

```
odyssey/
├── apps/
│   └── web/                  the shipped application
└── packages/
    ├── contracts/            ADR-0004's vocabulary. Types only, zero runtime deps
    ├── provenance/           Tagged<T>, mintReal, the build-time lint  (ADR-0008)
    ├── engine-sql/           the SQL adapter implementing contracts' Engine<>  (ADR-0007)
    ├── persistence/          storage, export, loss detection  (ADR-0009)
    └── ui/                   design tokens and primitives  (ADR-0013)
```

**The boundaries are the contracts, so the dependency rule is one line:** `contracts` depends on
nothing; `provenance` depends on `contracts`; everything else depends on both; **`apps/web` depends on
packages and no package depends on `apps/web`.** `S13`'s import rule already enforces the sharpest
case of this and is generalised in ADR-0008.

### 6. Studios own their workflows; the platform owns only vocabulary

`phase0.5/06` §2 names the mistake to avoid and `phase0.5/15` requires **dedicated domain-specific
studios** — *"a generic screen with interchangeable lesson content is not an acceptable studio
architecture."*

**So:**

| The platform provides | A studio provides |
|---|---|
| `contracts`: `Engine`, `ExecutionResult`, `Timeline`, `Step`, `Tagged`, assessment and refusal shapes | Its own workspace layout, panels, interaction model and vocabulary |
| `provenance`, `persistence`, `ui` primitives | Its own engine adapter |
| Routing to a studio | Everything a learner sees inside it |

`S18` is the evidence this boundary is real: the contracts were satisfied by a **stack machine with no
rows, no tables and no query plan**, 18/18 conformance with three vacuous passes later repaired by 4/4
negative tests. **A contract that survives an alien engine is a contract, not a SQL abstraction in
disguise.**

`apps/web/src/studios/sql/` is the only studio in v0.1. ADR-0005 (a thin second domain) stays
**deferred** — this ADR does not reopen it.

## Consequences

| | |
|---|---|
| **Enables** | Implementation of everything except execution. The adapter boundary means the engine decision gates one package, not the application |
| **Costs** | A workspace is more setup than a single folder, and justified only because `contracts` and `provenance` must be importable with **enforced** dependency direction |
| **Accepts** | No server means no cross-device sync, no accounts, no server-side analytics. `S7` measured what browser storage does and does not promise; ADR-0009 answers it honestly rather than by adding a backend |
| **`R12` (speculative abstraction)** | Guarded by ADR-0004's split: five packages are *defined*, one studio is *implemented*. No second consumer's abstraction is built |
| **Unchanged** | `Q-11`'s curriculum boundary · `Q-2`'s provenance semantics · ADR-0001, 0002, 0003, 0004 · ADR-0005 deferred |

## Alternatives considered

| Alternative | Why not |
|---|---|
| **SvelteKit** | Smaller runtime, and the saving is **~40 KiB against a 3.66 MiB engine — 1%.** It buys nothing against `R5` and costs the contributor pool `R18` needs. Would be the right answer if payload were framework-dominated; `S1` measured that it is not |
| **Next.js / Remix** | Both assume a server for their best features. **Breaks ADR-0003's static self-hosting** as the default deployment |
| **Vanilla TypeScript, no framework** | Smallest payload, and ADR-0013 needs eight interaction states across three breakpoints with consistent focus management. Hand-rolling that is how the generic-looking result `phase0.5/15` forbids actually arrives |
| **Vue** | A defensible choice on the same reasoning as React. React wins on CodeMirror integration maturity and contributor pool, and nothing more. **Recorded as a close call, not an obvious one** |
| **A backend from the start** | Would solve `R5` outright and make `NFR-102`/`NFR-103` achievable. **It is inside the open engine question (ADR-0007), not pre-empted here** |
| **One package, no workspace** | Loses the enforced dependency direction `S13` demonstrated catches real violations |

## Evidence still needed

| | |
|---|---|
| **ADR-0007 — the engine** | Owner decision. Gates `engine-sql`'s implementation, **not this architecture** |
| **Framework payload measured on the real build** | The ≈45 KiB figure is from published sizes, **not measured here.** AC-11 of M04-01 requires it measured |
| `S13` and `S18` re-run in the production pipeline | Both passed against a research harness. `00` §7 item 7 already records this as required (~2 h) |

## Review condition

**Revisit if:** the engine decision selects server-side execution (§1 and §5 both change) · measured
framework payload exceeds 2% of total brotli payload · a second studio reveals that `contracts` is
SQL-shaped after all, which is `S18`'s own stated limitation.

---

## Amendment during implementation (2026-12-05)

`packages/engine-sql` was created as specified, and **deliberately contains no engine**. It holds
the program types, the adapter boundary and `EngineSlot`, a state machine whose `absent` states are
rendered by the application. With no loader registered it reports, in those words, that no engine is
wired into this build and that nothing will invent results in the meantime.

No test double that returns rows exists outside `slot.test.ts`, where one is used to prove the
`ready` branch is reachable — without it, the "no engine" assertion would be vacuous.
