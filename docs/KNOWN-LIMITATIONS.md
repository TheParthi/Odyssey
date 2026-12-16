# Known limitations

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Applies to** | `v0.1.0-rc.1`, the first release candidate. Nothing has been released, tagged or deployed |
| **Purpose** | One list of everything Odyssey does not do, has not measured, or has not had checked by anyone outside this repository. It is the list the release notes point at, and it is meant to be read before trusting any other document's "PASS" |

Each row says what is missing and where the detail lives. Nothing here is phrased as a plan.

---

## 1. Nobody outside this repository has checked anything

| Limitation | Detail |
|---|---|
| **No lesson has been reviewed by a human.** All **39** carry `reviewedBy: null`, and each lesson page says so from the data rather than from a disclaimer | `G-E` · [`content/G-E-REVIEW-SESSION.md`](content/G-E-REVIEW-SESSION.md), [`validation/19-curriculum-coverage-matrix.md`](validation/19-curriculum-coverage-matrix.md) |
| **No blinded review exercise has been run.** The instrument exists, sealed, and has never been given to a reviewer | `H-6` · [`validation/20-external-validation-execution-pack.md`](validation/20-external-validation-execution-pack.md) |
| **No stranger has authored a unit**, or followed the install documentation from a clean machine | `Q-G8` · [`DEPLOYMENT.md`](DEPLOYMENT.md) §1 |
| **Nothing has been measured on a mid-range device.** Every timing in this repository comes from one developer machine | `Q-G6` · [`validation/04-mid-range-device-procedure.md`](validation/04-mid-range-device-procedure.md) |
| **No screen-reader user has used the accessible equivalents.** Automated scans pass; equivalence to what the diagram conveys is unverified | `AC-MVP-24` (i) · [`validation/10-accessible-equivalent-limitation.md`](validation/10-accessible-equivalent-limitation.md) |
| **No external security review.** The code has been reviewed by its author, which is the weakest form of review there is | [`validation/15-security-and-production-readiness.md`](validation/15-security-and-production-readiness.md) §9 |

## 2. Environment

| Limitation | Detail |
|---|---|
| **Chromium only.** The browser suite runs Playwright's Chromium at 375 / 768 / 1280. **Firefox and Safari have never been run** — no claim is made either way | [`DEPLOYMENT.md`](DEPLOYMENT.md) §2.2 |
| **No deployment exists.** Odyssey has not been hosted anywhere, by anyone. The Pages workflow is manual-dispatch only, and **Pages from a private repository needs a paid plan**, so the product will ship as a built application on a static host | [`DEPLOYMENT.md`](DEPLOYMENT.md) §6 · [`decisions/ADR-0016-proprietary-all-rights-reserved.md`](decisions/ADR-0016-proprietary-all-rights-reserved.md) |
| **No Dockerfile, no container, no runtime configuration.** A static directory and no server | [`DEPLOYMENT.md`](DEPLOYMENT.md) §6 |
| **The SQL engine is a 457 KiB gzip on-demand download** (3.8 MiB unpacked WebAssembly). A learner is asked first, with the measured cost in front of them, and reading a lesson downloads none of it | `ADR-0007`, `ADR-0010` |

## 3. Learner data

| Limitation | Detail |
|---|---|
| **Progress lives in one browser, on one device.** No server, no sync. Another device starts fresh, even when you sign in: an account never carries work | `D-C` **decided** · [`PRIVACY.md`](PRIVACY.md) |
| **Accounts have no administrator page, and no button to delete your own account.** Both wait on the owner's backend decision; until then the owner uses the Firebase Console | [`ADR-0017`](decisions/ADR-0017-accounts-firebase-authentication.md) |
| **Clearing site data destroys the work.** Export is the only backup, and the learner has to run it | [`PRIVACY.md`](PRIVACY.md), [`DEPLOYMENT.md`](DEPLOYMENT.md) §4 |
| **Retention is now a commitment, not a gap.** `D-C` (2026-12-06): local-only, permanently — no server storage, no telemetry, no sync, no recovery. Technically, data stays in the browser until the learner deletes it or the browser evicts it; there is no expiry and no sweep | [`PRIVACY.md`](PRIVACY.md) §*The commitment* |
| **English only.** No internationalisation layer: every user-facing string is a literal, and there is no catalogue or locale negotiation. `<html lang="en">` is set, so assistive technology pronounces the content correctly — that is accessibility, not multilingual support. **This excludes non-English learners**, which for a free education product is a real exclusion | `D-D` **decided** 2026-12-06 · [`decisions/DECISION-LOG.md`](decisions/DECISION-LOG.md) |

## 4. Curriculum and engines

| Limitation | Detail |
|---|---|
| **Modules M02, M06 and M08 are not built** | [`phase0.5/02-module-architecture.md`](phase0.5/02-module-architecture.md) |
| **M09 tranche 3** — build tooling, containers, CI/CD, deployment, operations — is not built, and the Engineering Practice studio has a Scope pane saying so | [`validation/16-first-release-status.md`](validation/16-first-release-status.md) §4.2 |
| **Data Structures covers three structures.** No heap, hash table, graph, sorting algorithm or self-balancing tree. Lesson 6 states the absence rather than implying the problem is solved | same |
| **Project Lab: 3 of 10 projects.** Projects 4–10 sit behind the evaluation gate; **part 11 of twelve (deployment) is marked `not-implementable`** in the interface | [`phase0.5/04-project-engineering-lab.md`](phase0.5/04-project-engineering-lab.md) banner |
| **System Design is a stated M/M/1 queueing model, not a discrete-event simulation.** Everything it produces is tagged `modelled`, and at capacity it says *unbounded* rather than inventing a number | `packages/engine-sysdesign` |
| **The HTTP engine has no socket, no port and no transport.** The learner's `handle(request)` is judged against HTTP's rules; the request line and headers are tagged `derived` | [`validation/21-completion-sprint-2026-12-06.md`](validation/21-completion-sprint-2026-12-06.md) §2 |
| **Writing data is taught in one eight-row table, and transactions not at all.** The two *Changing data* lessons run in a separate writable workspace (`scratch-v1`); the lesson tables stay read-only for everyone. BEGIN, COMMIT and ROLLBACK are refused there, constraints stop at primary keys and NOT NULL, and a statement that changes data has no plan — an EXPLAIN ANALYZE would run it twice | [`validation/25-sql-changing-data-2026-12-06.md`](validation/25-sql-changing-data-2026-12-06.md) |
| **The primary SQL dataset cannot be swapped.** Auxiliary datasets can be added; the primary one is fixed | `packages/engine-sql` |
| **An asymptotic bound is `curated` and cited, never `real`.** No execution can produce a theorem | `ADR-0008`, `ADR-0015` |

## 5. Engineering gaps that are known and open

| Limitation | Detail |
|---|---|
| **No worker-leak measurement across many navigations.** Worker lifecycle is tested; leak accumulation over a long session is not measured | [`validation/15-security-and-production-readiness.md`](validation/15-security-and-production-readiness.md) §7.1 |
| **The online dependency advisory query is not in CI.** `npm run check` runs the offline policy checks — pinning, lockfile agreement, integrity hashes, no install scripts — and CI runs `check`; `npm run lint:deps` queries the advisory database and is run manually | [`DEPENDENCIES.md`](DEPENDENCIES.md) |
| **14 browser tests are skipped**, each on the viewports it does not apply to. They are layout-specific, not disabled failures | [`validation/21-completion-sprint-2026-12-06.md`](validation/21-completion-sprint-2026-12-06.md) §7 |
| **Timings in this repository are not re-measured on every change.** Where a figure is a one-off measurement, its document says when it was taken | [`phase1/15-research-limitations.md`](phase1/15-research-limitations.md) |

## 6. Legal and contribution

| Limitation | Detail |
|---|---|
| **Odyssey is proprietary — all rights reserved.** No licence is granted to use, copy, modify or host it, and both repositories are to be private. Decided 2026-12-06 as `D-A`; this reverses `ADR-0003`'s open-source and self-hostable commitments and **removes `R10`'s main mitigation** | [`../COPYRIGHT.md`](../COPYRIGHT.md) · [`decisions/ADR-0016-proprietary-all-rights-reserved.md`](decisions/ADR-0016-proprietary-all-rights-reserved.md) |
| **No outside contributions, by decision.** `D-B` closed with `D-A`: no DCO, no CLA, because there is nothing to contribute to on clear terms | same |
| **No dedicated private security disclosure channel.** Report as an issue on the repository, without a working exploit | [`../SECURITY.md`](../SECURITY.md) |

---

**What this list is not.** It is not a roadmap, and nothing in it is promised. It is what a
person deciding whether to run, host, review or contribute to Odyssey needs to know before they
start.
