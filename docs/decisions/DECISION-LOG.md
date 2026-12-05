# Decision Log

Odyssey · running log of significant decisions

**Rules.** Append, never rewrite. A decision that changes gets a **new** entry and, where it
has an ADR, a **new ADR superseding** the old one — originals are never silently edited. The
value of this log is that it stays honest about what we changed our minds about, and why.

---

## 2026-12-03 — Phase 0

| # | Decision | Status | Record |
|---|---|---|---|
| D-001 | Product named **Odyssey**. | Accepted | Owner choice. Rejected *CODEVERSE* (working name). Rejected *Prism* (collides with PrismJS, a code-highlighting library — fatal adjacency for a coding-education product — and with Prisma), *Atlas*, *Vertex*, *Crucible*, *Foundry* (collide with MongoDB Atlas, Google Vertex AI, Atlassian Crucible, Palantir/Ethereum Foundry). Chosen because the product's shape is a journey from zero knowledge to distributed systems, and no single-point name describes a path. |
| D-002 | Project location: **`E:\odyssey`**. | Accepted | Owner choice. Consistent with existing standalone projects on the same drive. Deliberately **not** inside the Dendo workspace, which is reserved for the four Dendo repositories. |
| D-003 | **MVP-first scoping** — one module to genuine completeness before the next begins. | Accepted | [ADR-0001](ADR-0001-mvp-first-scoping.md). Driven by the effort reality check (full vision ≈ 25–40× the MVP) and risk `R2`. |
| D-004 | **SQL Mastery Studio (M04) is the MVP anchor.** | Accepted | [ADR-0002](ADR-0002-sql-studio-as-anchor.md). Only module that proves the product thesis with no unsolved research and no execution server. |
| D-005 | **Free to the learner, open-source, self-hostable**, with honest per-phase cost disclosure. | Accepted | [ADR-0003](ADR-0003-free-open-self-hostable-model.md). Hard requirement from the brief; the precise claim is "free to the learner", never "free to run". |
| D-006 | **M03 System B (learner's-own-code execution tracing) excluded from the MVP** and treated as research, not a feature. | Accepted | Risk `R1`, the register's top critical risk. State of the art handles Python/JS well, C/C++ fragilely, Rust/Go not at all. Spiked for **one** language only in `RQ-11`. |
| D-007 | **M03 System A ships without System B** (v0.4 vs v0.6). Departure from the brief's implied ordering. | Accepted | Delivers most of the educational value with none of the research risk; avoids a multi-month stall. |
| D-008 | **M02 begins with 2–3 languages, not 12.** Departure from the brief. | Accepted | Risk `R4`. Licensing, cost and the full untrusted-code security burden otherwise arrive simultaneously. |
| D-009 | Pipeline visualisation will show **both** a labelled logical pipeline **and** the engine's real physical plan, including where they disagree. | Accepted, pending `RQ-02` | Risk `R3`. A SQL engine does not expose intermediate row sets; a derived decomposition presented as the engine's execution would be fabrication. Showing both — and the divergence — is honest *and* a better lesson. |
| D-010 | If the derived pipeline cannot be made honest, **ship the real physical plan only and drop the feature.** | Accepted in advance | Honesty outranks features — document 04 priority ordering. Recorded now so the call is not made under deadline pressure. |
| D-011 | Curriculum content authored as **data, not code**. | Accepted | FR-410. The only survivable mitigation for `R6` (content volume), and the precondition for outside contribution. Format decided in `RQ-07`. |
| D-012 | **No lesson gating**; everything deep-linkable; progress without an account. | Accepted | Required by journeys J3 (impatient expert) and J4 (classroom). |
| D-013 | Learning engine built **minimally** for the MVP; generalised on the second real consumer, not the first. | Accepted | Risk `R12`. Reuse invented before a second use case is speculation. Consciously resists the brief's push toward early reusability. |
| D-014 | **Modular monolith**; distributed services require documented justification. | Accepted | NFR-704, and the brief's own instruction to avoid unnecessary microservices. |
| D-015 | Frontend stack decision **deferred** to Phase 1 (`RQ-12`), after engine, parser, visualisation and editor are known. | Accepted | Choosing a stack before knowing what it must host is how stacks become constraints. Owner's existing familiarity counts as a real criterion, against `R10`. |
| D-016 | Phase 0 deliverables consolidated into **nine documents** rather than the brief's ten separate artefacts. | Accepted | Vision+Scope and Personas+Journeys merged; splitting them produced duplication without clarity. Full mapping in `docs/README.md` so nothing appears skipped. |
| D-017 | **No production code in Phase 0 or Phase 1.** Phase 1 spikes are throwaway and quarantined. | Accepted | Brief's Part 11. A spike that quietly becomes the product locks in unresearched decisions permanently. |
| D-018 | Added **learner validation (S2)** to Phase 1, which the brief's Phase 1 did not include. | Accepted | Risk `R11`. Personas are reasoned constructions, not research. Cheapest item in the phase and the only one that can invalidate the premise. |

---

## 2026-12-05 — The engine decision

| # | Decision | Status | Record |
|---|---|---|---|
| D-019 | **`D-1` settled: PGlite 0.6.1 (real PostgreSQL 19.0 in WebAssembly) is the SQL execution engine, running locally in the learner's browser, with execution opt-in on slow or unknown connections.** | Accepted — owner decision, final | [ADR-0007](ADR-0007-sql-execution-engine.md). Chosen because PGlite is the only option Phase 1 measured that reports per-node `Actual Rows`, which is the entire evidential basis of `S4`'s refusal rule. Rejected `O-3`/`O-4` SQLite (12× smaller, no actual cardinalities), `O-6` hybrid, `O-5` server-side, `O-7` recorded plans. Costs 3.66 MiB brotli and a measured NFR failure, both recorded rather than softened. |
| D-020 | **`D-12` settled consequentially: `NFR-102` splits into a reading path (≤ 1.5 s, unchanged) and an executing path (≤ 2.5 s); `NFR-103` keeps its ≤ 3 s target and starts its clock at the learner's explicit request rather than at page load.** | Accepted | [ADR-0007](ADR-0007-sql-execution-engine.md) §5. The hold `25` `D-12` recommended has served its purpose: the targets constrained the engine choice while it was open, and the choice was made with both failures visible. No target number is relaxed and no other NFR is touched. `R25` is the live risk; the guard is that both revisions are legible as revisions and each names the measurement that forced it. |
| D-021 | **The lesson dataset is regenerated deterministically on every engine start, and no database state is persisted to browser storage.** | Accepted | [ADR-0007](ADR-0007-sql-execution-engine.md) §6. `S7` measured browser eviction removing IndexedDB and localStorage together and `navigator.storage.estimate()` under-reporting by ~400×. A persisted 15 MB database trades a faster second visit for an undetectable failure mode. Integer arithmetic over `generate_series` reproduces all 27,222 rows in about a second, with no quota and no eviction. |

---

## 2026-12-05 — The educational-review decision

| # | Decision | Status | Record |
|---|---|---|---|
| D-022 | **`D-3` settled as a CONDITIONAL DEFERRAL.** `Q-5` condition 5 is **retained**; principle 11 is **retained**; human educational review stays **mandatory** before any content is considered reviewed. **`S15`/`H-6` is deferred** — not cancelled, not narrowed — because the independent SQL-competent reviewers it requires do not exist yet. Review-process efficacy is recorded as **`UNVALIDATED`, not passed.** `RQ-25` stays an open research obligation. Preparation of the experiment is authorised and under way. | Accepted — owner decision | [OWNER-DECISIONS-2026-12-05](OWNER-DECISIONS-2026-12-05.md). **The owner explicitly refused option (b)**, the one both `17-owner-decision-sheet.md` §3 and this log's own reasoning had leaned toward: dropping the condition. The decision is a fifth option neither decision document wrote down — keep the requirement, defer the test, label the gap. Gate `G-E` therefore stays a **process** gate, but **reversibly**: it becomes an efficacy gate the moment `S15` reports. No claim that the review checklist works may be made before then. |

---

## Pending decisions

Each is owned by a research question and must not be settled by assumption.

| Decision | Owned by | Blocking |
|---|---|---|
| ~~WASM SQL engine (PGlite vs SQLite)~~ | `RQ-01` | **Settled 2026-12-05 — D-019, [ADR-0007](ADR-0007-sql-execution-engine.md)** |
| Whether real intermediate row sets are obtainable honestly | `RQ-02` | **Answered: no, and the refusal rule is the answer** — `S4`, [ADR-0008](ADR-0008-provenance-enforcement.md) §5, now running against the real engine |
| SQL parser | `RQ-04` | **MVP** |
| Content authoring format | `RQ-07` | **MVP** |
| Editor component | `RQ-03` | High |
| Persistence approach | `RQ-05` | High |
| Frontend stack | `RQ-12` | Medium |
| Accessible equivalent for the visualisation | `RQ-06` | Medium |
| Measurement vs privacy | `RQ-09` | Medium |
| M02 execution infrastructure viability | `RQ-08` | Post-MVP |
| System B feasibility for one language | `RQ-11` | Post-MVP |

---

## Phase status

| Phase | Status |
|---|---|
| Phase 0 — Discovery & Requirements | **Complete, awaiting owner review** (AC-P0-23) |
| Phase 1 — Technical Research & Feasibility | Planned, not started |
| Phases 2–9 | Not started |
