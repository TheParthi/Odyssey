# 05 — Feature Inventory & Dependency Map

Phase 0 · Odyssey · 2026-12-03

---

## 1. Feature inventory

Complete inventory of the product vision. `●` = in MVP (v0.1). Effort is relative
(S / M / L / XL / **XXL** = multi-month even for a team).

### Cross-cutting platform

| Feature | MVP | Effort | Notes |
|---|---|---|---|
| Design system (tokens, typography, components) | ● partial | M | MVP builds only what the SQL workspace needs |
| Application shell & navigation | ● | S | |
| Synchronised split-screen workspace layout | ● | M | Core UX pattern, reused by every later module |
| Local-first progress store | ● | M | |
| Assessment engine | ● minimal | M | Grows with each module |
| Content authoring format (data-driven) | ● | M | Gates all contributor-added content — `RQ-07` |
| Deep-linkable routing | ● | S | Required by J3, J4 |
| Error handling & structured logging | ● | S | |
| Testing infrastructure | ● | M | Including the reconciliation suite (NFR-207) |
| Accounts & auth | ○ | M | Deliberately deferred; must stay optional |
| Learning paths & knowledge graph | ○ | L | Needs ≥ 3 modules to be meaningful |
| Spaced repetition | ○ | M | |
| Recommendations (transparent, local) | ○ | M | |
| Gamification (streaks, badges, leaderboards) | ○ | M | Decoration without a product |
| Daily challenges | ○ | S | |
| Notes & bookmarks | ○ | S | |
| Mock interviews | ○ | L | |
| Learning-history export | ● | S | NFR-505 |

### M04 — SQL Mastery Studio (the MVP)

| Feature | MVP | Effort | Notes |
|---|---|---|---|
| WASM SQL engine integration | ● | M | `RQ-01` |
| Database persistence & reset | ● | M | `RQ-05` |
| SQL editor (highlighting) | ● | S | Library-provided |
| Schema-aware autocomplete | ● | M | `RQ-03` |
| Schema browser | ● | M | |
| Result grid (virtualised) | ● | M | |
| Plain-English error explanation | ● | M | Rule-based mapping of engine error codes |
| Query history | ● | S | |
| Multi-statement scripts | ● | S | |
| **Logical pipeline visualisation** | ● | **L** | The differentiator |
| **Real intermediate row sets** | ● | **L** | `[OPEN]` `RQ-02` — MVP-blocking |
| SQL parsing / decomposition | ● | L | Prerequisite of the above — `RQ-04` |
| Physical plan tree (`EXPLAIN ANALYZE`) | ● | M | Real engine output |
| Join / group / having / window visuals | ● | L | |
| Index-effect demonstration | ● | M | |
| Transaction visualisation | ● | M | Honest about single-session limits — FR-312 |
| Animation controls (step, scrub, restart) | ● | M | Reused by M03 later |
| SQL curriculum (~30 units) | ● | **XL** | Largest single MVP cost — see `R6` |
| Exercise validation (real result comparison) | ● | M | |
| 3 practice databases | ● | M | |
| Second engine (SQLite alongside Postgres) | ○ | M | `[OPTIONAL]` v0.2 |
| Database import / export | ○ | M | `[OPTIONAL]` |
| Query comparison view | ○ | M | `[OPTIONAL]` |
| Remaining 7 practice databases | ○ | L | banking, hospital, inventory, ride-booking, finance, social, sales |

### M01 — Programming Foundations (v0.3)

Curriculum (zero to recursion) **XL** · code execution **M** · visual memory model **L** ·
step-through execution **L** · predict-the-output **M** · debugging challenges **M** ·
beginner projects **L**

### M02 — Programming Language Academy (v0.5+)

Judge0 (or equivalent) self-hosting **L** · sandbox hardening **L** · 12 language curricula
**XXL** · per-language execution adapters **XL** · language comparison tool **L** ·
execution visualisation per language **XXL** · threat model & abuse prevention **L**

> **This module alone exceeds the entire rest of the product in effort.** It is the single
> strongest argument for MVP-first scoping.

### M03 — DSA Mastery Studio (v0.4)

| Feature | Effort | Notes |
|---|---|---|
| DSA curriculum (~25 topics) | XL | |
| **System A** — curated animations, one per problem | **XXL** | Hand-authored per problem. Cost scales linearly with problem count — the critical content-economics problem (`R6`) |
| Animation authoring format / tooling | L | Without this, System A is unaffordable |
| **System B** — learner's own code execution visualised | **XXL** | `[OPEN]` `RQ-11` — **research-grade, see `R1`** |
| Per-language instrumentation adapters | XXL | |
| Normalised execution event model | L | Shared contract between adapters and renderer |
| Timeline reconstruction (forward/backward) | L | |
| Breakpoints & watch variables | M | |
| Divergence detection (learner vs expected) | L | High educational value |
| External problem-URL linking | S | |

### M05 — LLD Academy (v0.6)

OOP + SOLID curriculum **L** · 23 design patterns **XL** · interactive UML studio **XL** ·
class/relationship editor **L** · object-interaction execution **L** · diagram→code generation
**L** · SOLID-violation detection **L** · 15 case studies **XL**

### M06 — HLD Academy (v0.7)

Architecture curriculum **L** · 15 case studies **XL** · architecture diagrams **M** ·
trade-off analysis content **L** — *lowest technical risk of any module; almost entirely content*

### M07 — System Design Simulation Lab (v0.8)

Drag-and-drop canvas **L** · ~25-component library **L** · connection/validation model **M** ·
**discrete-event simulation engine XXL** · 10 failure scenarios **L** · metrics & graphs **M** ·
interview mode with evaluation **XL** · assumption labelling **S** *(small but mandatory — NFR-205)*

### M08 — CS Fundamentals (v0.9)

OS **L** · DBMS **M** *(reuses M04)* · networks **L** · architecture **M** · concurrency **L** ·
Git/GitHub **M** · HTTP/REST **M** · security **M** · testing **M** · CI/CD **M**

---

## 2. Dependency map

### Hard dependencies

```
                    ┌──────────────────────────────┐
                    │  PLATFORM FOUNDATION          │
                    │  shell · design system        │
                    │  split-workspace layout       │
                    │  progress store · assessment  │
                    │  content format · routing     │
                    └───────────────┬───────────────┘
                                    │  (everything below needs this)
            ┌───────────────────────┼───────────────────────┐
            │                       │                       │
   ┌────────▼────────┐    ┌─────────▼─────────┐   ┌─────────▼─────────┐
   │ M04 SQL  ● MVP  │    │ EXECUTION         │   │ CONTENT-ONLY      │
   │ WASM engine     │    │ INFRASTRUCTURE    │   │ M06 HLD           │
   │ parser/decomp.  │    │ sandbox · workers │   │ M08 CS Fund.      │
   │ pipeline viz    │    │ (needs a server)  │   │ (no exec. dep.)   │
   └────────┬────────┘    └─────────┬─────────┘   └───────────────────┘
            │                       │
            │              ┌────────┴────────┐
            │              │                 │
            │     ┌────────▼───────┐ ┌───────▼────────┐
            │     │ M01 Foundations│ │ M02 Languages  │
            │     └────────┬───────┘ └───────┬────────┘
            │              │                 │
            │              └────────┬────────┘
            │                       │
   ┌────────▼────────┐    ┌─────────▼─────────┐
   │ animation       │───▶│ M03 DSA           │
   │ control layer   │    │ A: curated anim.  │
   │ (built in M04,  │    │ B: real traces    │
   │  reused by M03) │    │ (needs exec+event │
   └─────────────────┘    │  model)           │
                          └─────────┬─────────┘
                                    │
                          ┌─────────▼─────────┐     ┌──────────────────┐
                          │ M05 LLD           │────▶│ M07 Simulation   │
                          │ (needs exec. for  │     │ (needs canvas +  │
                          │  object interact.)│     │  M06 concepts)   │
                          └───────────────────┘     └──────────────────┘
```

### What the map tells us

1. **M04 needs nothing except the platform foundation.** It is the only substantial module
   with no dependency on server-side execution infrastructure. It is therefore the only
   module that can be built first without first solving the hardest problems.
2. **M01, M02 and M03's System B all sit behind execution infrastructure** — the server,
   the sandbox, the threat model, the cost. One shared prerequisite blocks three modules,
   which is exactly why it must be *researched* early and *built* late.
3. **M03 reuses M04's animation control layer.** Building the pipeline visualisation in the
   MVP is not a detour; it is the first implementation of a component the DSA studio needs.
   This is a genuine reuse win and a second argument for the SQL anchor.
4. **M06 and M08 are nearly free of technical dependencies** — they are content. They can be
   slotted in at any point when appetite for engineering is low. Useful as "low-energy" work.
5. **M07 depends on M06** conceptually (you cannot simulate architectures you have not taught)
   and is last for that reason, not only because of effort.

### Recommended build sequence `[RECOMMENDED]`

| Version | Content | Rationale |
|---|---|---|
| **v0.1** | Platform foundation + **M04 SQL Studio** | Proves the thesis end-to-end at near-zero cost and risk |
| v0.2 | M04 depth: remaining datasets, second engine, import/export | Deepen before widening; respond to real feedback |
| v0.3 | **M01 Foundations** | Serves P1; needs only browser-executable language (Python via Pyodide, or JS) |
| v0.4 | **M03 System A** (curated animations) + DSA curriculum | High value, no unsolved research. Deliberately **without** System B. |
| v0.5 | Execution infrastructure + 2–3 languages (not 12) | First real infrastructure cost. Narrow deliberately. |
| v0.6 | **M03 System B**, 1–2 languages only | Only after `RQ-11` is answered with evidence |
| v0.7 | **M05 LLD** | |
| v0.8 | **M06 HLD** + **M08 CS Fundamentals** | Content-heavy, low technical risk |
| v0.9 | **M07 Simulation Lab** | Highest effort, depends on M06 |
| v1.0 | Full learning engine, paths, knowledge graph | Correctly built *after* the modules it must connect |

**Note the two deliberate departures from the original brief's ordering:** System A ships
without System B (v0.4 vs v0.6), and the language count starts at 2–3 rather than 12. Both
exist to avoid a multi-month stall on an unsolved problem while shipping the value that does
not depend on it.

---

## 3. Effort reality check

A deliberately uncomfortable summary, because the most common way a project like this dies is
an unexamined belief that it is one-tenth its real size.

| Scope | Relative effort | Honest note |
|---|---|---|
| Platform foundation + M04 (v0.1) | **1×** (baseline) | Achievable for one determined person |
| v0.1 → v0.4 | ~4× | |
| Full 8-module vision (v1.0) | **~25–40×** | Multi-year for a small team; not a solo deliverable |

**The content, not the code, is the real cost.** Across the inventory, curriculum and curated
animations are `XL`/`XXL` while most engineering items are `M`/`L`. A platform with excellent
engines and twelve lessons is not a learning platform. This is `R6`, and it is the risk most
likely to be underestimated — including by us, in this document.

**What follows from that:** the content authoring format (FR-410, `RQ-07`) is not a convenience
feature. It is the only thing that makes the content cost survivable, because it is what allows
anyone other than the owner to add a lesson. It should be designed with as much care as the
visualisation engine.
