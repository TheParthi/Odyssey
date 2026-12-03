# Odyssey — Documentation Index

Last updated: 2026-12-03 · Current phase: **Phase 0 complete, awaiting review**

---

## Phase 0 — Product Discovery & Requirement Analysis

Read in order. Each document states its own confidence level and open questions.

| # | Document | What it answers |
|---|---|---|
| 01 | [Product Vision & Scope](phase0/01-product-vision-and-scope.md) | What Odyssey is, the full module inventory, what is in the MVP, what is explicitly out of scope |
| 02 | [Personas & User Journeys](phase0/02-personas-and-journeys.md) | Who this is for, and the concrete paths they walk through the product |
| 03 | [Functional Requirements](phase0/03-functional-requirements.md) | What the system must *do* — MVP in detail, later modules at epic level |
| 04 | [Non-Functional Requirements](phase0/04-non-functional-requirements.md) | Performance, accessibility, security, privacy, cost, and the honesty requirements |
| 05 | [Feature Inventory & Dependency Map](phase0/05-feature-inventory-and-dependencies.md) | Every feature, and the order the modules must be built in |
| 06 | [Risk Register](phase0/06-risk-register.md) | What can kill this project, how likely, and what we do about it |
| 07 | [Research Question Register](phase0/07-research-questions.md) | Every open technical unknown, each one assigned to a Phase 1 spike |
| 08 | [Acceptance Criteria](phase0/08-acceptance-criteria.md) | How we know Phase 0 is done and how we will know the MVP is done |
| 09 | [Phase 1 Research Plan](phase0/09-phase1-research-plan.md) | The proposed next phase: spikes, timeboxes and decision gates |

## Decisions

| Document | Decision |
|---|---|
| [DECISION-LOG.md](decisions/DECISION-LOG.md) | Running log of every significant decision and when it changed |
| [ADR-0001](decisions/ADR-0001-mvp-first-scoping.md) | Build one module excellently before building eight |
| [ADR-0002](decisions/ADR-0002-sql-studio-as-anchor.md) | The SQL Mastery Studio is the MVP anchor module |
| [ADR-0003](decisions/ADR-0003-free-open-self-hostable-model.md) | Free, open-source and self-hostable operating model — and its real cost |

---

## Mapping to the requested Phase 0 deliverable list

The original brief named ten Phase 0 deliverables. Nine documents cover all ten; two pairs
were merged because splitting them produced duplication without adding clarity. The mapping
is recorded here so nothing looks skipped.

| Requested deliverable | Lives in |
|---|---|
| Product Requirements Document | 01 (vision, scope, module inventory) + 03 (functional) + 04 (non-functional) — these three *are* the PRD |
| Product Scope | 01, §4–§6 |
| Functional Requirements Specification | 03 |
| Non-Functional Requirements | 04 |
| User Personas | 02, §1 |
| User Journey Maps | 02, §2 |
| Feature Inventory | 05, §1 |
| Risk Register | 06 |
| Research Question Register | 07 |
| Acceptance Criteria | 08 |
| *(added)* Feature Dependency Map | 05, §2 — required to sequence the build |
| *(added)* Phase 1 Research Plan | 09 |

**Merges and why:** Vision + Scope are merged because scope is only meaningful as a boundary
drawn around a stated vision. Personas + Journeys are merged because a journey is unreadable
without its persona on the same page.

---

## Document conventions

Every requirement and risk in these documents is tagged with its status, so you can tell
what is decided from what is still a guess. **This distinction is the most important thing
in the whole document set.**

| Tag | Meaning |
|---|---|
| `[CONFIRMED]` | Explicitly decided by the owner, or a hard external constraint |
| `[RECOMMENDED]` | Our proposal, with reasoning. Not yet owner-approved. Can be overruled. |
| `[OPTIONAL]` | Genuine enhancement. Deliberately not in the MVP. |
| `[OPEN]` | Unresolved. Has an owning research question in document 07. |
| `[CONSTRAINT]` | A limit imposed by technology, licensing, cost or physics |
| `[OUT OF SCOPE]` | Deliberately excluded, with the reason stated |

Identifier prefixes: `FR-` functional requirement · `NFR-` non-functional requirement ·
`R-` risk · `RQ-` research question · `AC-` acceptance criterion · `M0n` module.

---

## How to use this during Phase 1

Phase 1 answers the `[OPEN]` items. As each research question closes:

1. Record the answer and the evidence in document 07 against its `RQ-` id.
2. Promote any `[OPEN]` requirement it unblocks to `[CONFIRMED]` or `[RECOMMENDED]`.
3. If the answer contradicts a decision, write a new ADR superseding the old one — do not
   silently edit the original. The decision log must stay honest about what we changed our
   minds about.
