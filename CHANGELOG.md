# Changelog

All notable changes to Odyssey are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

**Odyssey has not been released.** The entry below describes a release *candidate* that exists in
this repository and has not been tagged, published or deployed.

---

## [0.1.0-rc.1] — unreleased

A release candidate. Engineering is complete against the acceptance criteria; **human validation
is not started**, and that is a release blocker rather than an asterisk. See
[`docs/KNOWN-LIMITATIONS.md`](docs/KNOWN-LIMITATIONS.md).

### Added

- **Work saved to the account** (`ADR-0019`), on a site built with a server: progress, code, notes and profile follow a
  person to any device and survive a cleared browser. Two devices are merged. The account page says what is saved.
  The server is `apps/api`; `deploy/api` holds everything that runs it. This ends `D-C` for such a site.
- **Six studios**, each with its own workspace, execution model and idea of what evidence is:
  - **SQL** — PGlite 0.6.1 (real PostgreSQL 19.0 in WebAssembly) in a Web Worker, with an
    execution spine that **refuses** a stage the query plan cannot corroborate, and draws a join
    fan-out as an overrun of the preceding stage's cardinality rather than two unrelated numbers.
    **Changing data** (`sql-08-insert`, `sql-09-update-delete`) runs INSERT, UPDATE and DELETE in
    a separate writable workspace the lesson tables are not visible from, reports PostgreSQL's
    own changed-row count, never runs a changing statement twice for a plan, and marks a write
    exercise on the table it leaves behind.
  - **Data Structures** — instrumented reference structures whose counters increment at the
    comparison site, a reversible step timeline, and invariants checked after every step.
  - **Programming** — `ody@1`, a tree-walking interpreter with no `eval` and no `Function`
    constructor, plus a debugger showing the current line, variables in scope and a real call stack.
  - **Engineering Practice** — a Git object model with genuine three-way merges, showing the merge
    base, and a Scope pane naming what tranche 3 does not cover.
  - **System Design** — a stated M/M/1 queueing model whose assumptions are a pane rather than a
    footnote; *unbounded* instead of an invented number at capacity.
  - **Low-Level Design** — a design checker over the learner's own class model: findings derived
    from counts, never a score, and code generated from the diagram.
- **Project Engineering Lab** — three projects to the full twelve-part workflow (task tracker on
  `ody@1`, library reporting tool on PGlite with its own `library-v1` dataset, small HTTP API on
  `odyssey-http@1`), with a decision journal whose consequences surface when a requirement changes.
- **39 lessons, 110 exercises** across six studios, every printed figure re-measured against the
  real engine by the answer-key tests.
- **Provenance contract** — `real | derived | modelled | curated`, with `mintReal` confined to
  `packages/engine-*` by a lint.
- **Cross-studio dashboard**, keeping verified and self-marked work apart rather than adding them up.
- **Export and deletion** of everything stored, from the interface.
- **Production failure screens** — a boot fallback outside the framework, a `<noscript>` path and a
  root error boundary, so a build that cannot start says so instead of showing a white page.
- **Sub-path hosting** via the build-time `ODYSSEY_BASE`, with hash routing so no server rewrite
  rule is needed.
- **CI** — `.github/workflows/check.yml` runs the whole gate plus the browser suite on every push
  and pull request. `.github/workflows/pages.yml` exists and is **manual-dispatch only**.
- **`SECURITY.md`**, [`docs/KNOWN-LIMITATIONS.md`](docs/KNOWN-LIMITATIONS.md) and this changelog.

### Changed

- The bundle budget is applied to the **initial** chunk set taken from `index.html` rather than to
  every `.js` file in `dist`, because summing lazy chunks measured a download nobody performs.
- `scripts/check-budget.mjs` matches asset paths un-anchored, so a sub-path build is actually
  checked instead of silently passing with no entry scripts found.

### Fixed

- **Every `localStorage` read path now decodes and validates.** The SQL workspace snapshot and its
  breadcrumb were the last blind `JSON.parse(raw) as T` casts; a value that does not decode is
  reported, never repaired and never overwritten. Closes item 4 of
  `docs/validation/15-security-and-production-readiness.md` §8.
- Vitest never ran app tests with a DOM: `environmentMatchGlobs` was removed in Vitest 5 and was
  being ignored. Per-file environment docblocks and a setup file replaced it.

### Not in this release

Modules M02, M06 and M08 · M09 tranche 3 (build, containers, CI/CD, deployment, operations) ·
projects 4–10 and part 11 of the twelve-part structure · any data structure beyond three ·
internationalisation · accounts, sync or any server. Each with its reason in
[`docs/KNOWN-LIMITATIONS.md`](docs/KNOWN-LIMITATIONS.md).

### Verification

`npm run check` exit 0 (two typechecks, five lints, the unit suite) · production build inside the
180 KiB initial-JS budget · the full Playwright suite at 375 / 768 / 1280 against the production
build. The exact commands, counts and skips are in
[`docs/validation/21-completion-sprint-2026-12-06.md`](docs/validation/21-completion-sprint-2026-12-06.md) §7.

### Blocked on people, not on code

`G-E` (39 lesson reviews) · `H-6` (blinded reviewers) · `Q-G8` (a newcomer authoring a unit) ·
`Q-G6` (a mid-range device) · `AC-MVP-24` (i) (a screen-reader user).

### Licence

**Proprietary — all rights reserved.** © 2026 Parthiban Gunasekaran (TheParthi). Decided
2026-12-06 as `D-A`: no open-source licence, both repositories private, and the product to be
published later as a built application with its own terms of use. `COPYRIGHT.md` states it and
[`ADR-0016`](docs/decisions/ADR-0016-proprietary-all-rights-reserved.md) records what it reverses.

### Owner decisions — all four closed, 2026-12-06

`D-A` proprietary, all rights reserved · `D-B` no contributor agreement · `D-C` **local-only,
permanently** — no server storage, no telemetry, no sync, no recovery · `D-D` **English-only**,
declared as a limitation. Nothing in this release is blocked on a decision; what remains needs
people — see *Blocked on people, not on code* above.
