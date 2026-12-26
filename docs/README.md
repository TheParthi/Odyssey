# Odyssey — Documentation Index

Last updated: 2026-12-06 · **Six studios and the Project Lab are implemented**, and
`v0.1.0-rc.1` is prepared but **not tagged, released or deployed**. Four external validations
still need people or hardware and no lesson has been reviewed by a human. **Odyssey is
proprietary — all rights reserved, no licence granted** ([`ADR-0016`](decisions/ADR-0016-proprietary-all-rights-reserved.md),
[`../COPYRIGHT.md`](../COPYRIGHT.md)), and both repositories are to be made private.

---

## Start here, by what you want to do

| I want to | Read |
|---|---|
| Know what it does **not** do | [`KNOWN-LIMITATIONS.md`](KNOWN-LIMITATIONS.md) |
| Run it, or host it for a class | [`DEPLOYMENT.md`](DEPLOYMENT.md) |
| Report a security issue | [`../SECURITY.md`](../SECURITY.md) |
| Know what may be copied | [`../COPYRIGHT.md`](../COPYRIGHT.md) — nothing. All rights reserved |
| Cut a release | [`RELEASE.md`](RELEASE.md), then [`../CHANGELOG.md`](../CHANGELOG.md) and [`RELEASE-NOTES-v0.1.0-rc.1.md`](RELEASE-NOTES-v0.1.0-rc.1.md) |
| Publish the prepared commits | [`validation/22-publication-plan.md`](validation/22-publication-plan.md) |
| Know what it stores about a learner | [`PRIVACY.md`](PRIVACY.md) |
| Add or change a lesson | [`content/AUTHORING-GUIDE.md`](content/AUTHORING-GUIDE.md) |
| Review the teaching | [`content/review-notes.md`](content/review-notes.md), then [`content/G-E-REVIEW-SESSION.md`](content/G-E-REVIEW-SESSION.md) |
| Run the human validation | [`validation/20-external-validation-execution-pack.md`](validation/20-external-validation-execution-pack.md) |
| Know what is and is not verified | [`validation/05-consolidated-acceptance-matrix.md`](validation/05-consolidated-acceptance-matrix.md) and [`validation/21-completion-sprint-2026-12-06.md`](validation/21-completion-sprint-2026-12-06.md) |
| See which objective each lesson teaches | [`validation/19-curriculum-coverage-matrix.md`](validation/19-curriculum-coverage-matrix.md) |
| Decide the four policy questions | [`decisions/OWNER-DECISION-REGISTER.md`](decisions/OWNER-DECISION-REGISTER.md) |
| Understand why the architecture is as it is | The ADRs below, in order |

**The two documents that say what is *not* true yet:**
[`validation/18-external-validation-register.md`](validation/18-external-validation-register.md)
(every external dependency, all `NOT STARTED`) and
[`validation/16-first-release-status.md`](validation/16-first-release-status.md).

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
| [ADR-0003](decisions/ADR-0003-free-open-self-hostable-model.md) | Free, open-source and self-hostable operating model — and its real cost. **Partly superseded by [ADR-0016](decisions/ADR-0016-proprietary-all-rights-reserved.md)**: open-source and self-hostable were reversed on 2026-12-06; free to the learner stands |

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

---

## Every architecture decision record

Added to this index on 2026-12-06; `ADR-0001` to `ADR-0003` are also listed above.

| ADR | Decision |
|---|---|
| [ADR-0001](decisions/ADR-0001-mvp-first-scoping.md) | mvp first scoping |
| [ADR-0002](decisions/ADR-0002-sql-studio-as-anchor.md) | sql studio as anchor |
| [ADR-0003](decisions/ADR-0003-free-open-self-hostable-model.md) | free open self hostable model — **partly superseded by ADR-0016** |
| [ADR-0004](decisions/ADR-0004-shared-contracts-and-provenance.md) | shared contracts and provenance |
| [ADR-0005](decisions/ADR-0005-v02-second-domain.md) | v02 second domain |
| [ADR-0006](decisions/ADR-0006-application-architecture.md) | application architecture |
| [ADR-0007](decisions/ADR-0007-sql-execution-engine.md) | sql execution engine |
| [ADR-0008](decisions/ADR-0008-provenance-enforcement.md) | provenance enforcement |
| [ADR-0009](decisions/ADR-0009-persistence-boundaries.md) | persistence boundaries |
| [ADR-0010](decisions/ADR-0010-low-bandwidth-delivery.md) | low bandwidth delivery |
| [ADR-0011](decisions/ADR-0011-testing-and-quality-enforcement.md) | testing and quality enforcement |
| [ADR-0012](decisions/ADR-0012-reproducibility-envelope.md) | reproducibility envelope |
| [ADR-0013](decisions/ADR-0013-design-system-foundations.md) | design system foundations |
| [ADR-0014](decisions/ADR-0014-assessment-and-progress.md) | assessment and progress |
| [ADR-0015](decisions/ADR-0015-dsa-execution-and-provenance.md) | dsa execution and provenance |
| [ADR-0016](decisions/ADR-0016-proprietary-all-rights-reserved.md) | **proprietary: all rights reserved, repositories private** |
| [ADR-0017](decisions/ADR-0017-accounts-firebase-authentication.md) | **optional accounts with Firebase Authentication; learning data stays local** |
| [ADR-0018](decisions/ADR-0018-shared-progress-summary.md) | a progress summary, shared by choice |
| [ADR-0019](decisions/ADR-0019-saved-work-on-a-server.md) | **work is saved to the account, on a small server; ends local-only** |

## Validation and verification records

Numbered in the order they were produced. The highest number is the most recent.

| # | Record |
|---|---|
| 01 | [sql studio technical validation](validation/01-sql-studio-technical-validation.md) |
| 02 | [sql studio acceptance matrix](validation/02-sql-studio-acceptance-matrix.md) |
| 03 | [ci change set](validation/03-ci-change-set.md) |
| 04 | [mid range device procedure](validation/04-mid-range-device-procedure.md) |
| 05 | [consolidated acceptance matrix](validation/05-consolidated-acceptance-matrix.md) |
| 06 | [actions node24 upgrade](validation/06-actions-node24-upgrade.md) |
| 07 | [accessibility audit](validation/07-accessibility-audit.md) |
| 08 | [uncommitted change set](validation/08-uncommitted-change-set.md) |
| 09 | [dsa transition readiness](validation/09-dsa-transition-readiness.md) |
| 10 | [accessible equivalent limitation](validation/10-accessible-equivalent-limitation.md) |
| 11 | [j2 step6 and test reliability](validation/11-j2-step6-and-test-reliability.md) |
| 12 | [dsa studio build](validation/12-dsa-studio-build.md) |
| 13 | [full verification 2026 12 06](validation/13-full-verification-2026-12-06.md) |
| 14 | [master execution register](validation/14-master-execution-register.md) |
| 15 | [security and production readiness](validation/15-security-and-production-readiness.md) |
| 16 | [first release status](validation/16-first-release-status.md) |
| 17 | [full verification 2026 12 06b](validation/17-full-verification-2026-12-06b.md) |
| 18 | [external validation register](validation/18-external-validation-register.md) |
| 19 | [curriculum coverage matrix](validation/19-curriculum-coverage-matrix.md) |
| 20 | [external validation execution pack](validation/20-external-validation-execution-pack.md) |
| 21 | [completion sprint 2026 12 06](validation/21-completion-sprint-2026-12-06.md) |
| 22 | [publication plan — the seven commits and the exact commands](validation/22-publication-plan.md) |
| 23 | [first-release documentation audit](validation/23-documentation-audit.md) |
| 24 | [release-candidate verification](validation/24-release-candidate-verification.md) |
| 25 | [SQL — the missing DDL/DML step, found and built](validation/25-sql-changing-data-2026-12-06.md) |
