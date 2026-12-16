# First-release status — six studios, one project lab

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Purpose** | One place that says what exists, what it does, and what it is not. Supersedes nothing; the per-studio records stay authoritative for their own detail |
| **Honest one-line verdict** | **Engineering is substantially complete; release is not, and cannot be, because no human has reviewed any of the 39 lessons** |

---

## 1. The six studios

Each is a different product with a shared frame. The conformance suite asserts they share no
prose, no ids and no exercise vocabulary — because the instruction they were built under was
that they must not become six copies of one page.

| Studio | Module | Lessons | Its execution model | What makes it its own |
|---|---|---|---|---|
| **SQL** | M04 | 9 | **PGlite 0.6.1** — real PostgreSQL 19.0 in WebAssembly | An execution spine that *refuses* a stage the query plan cannot corroborate |
| **Data Structures** | M03-A | 7 | **`dsa-ref@1`** — instrumented implementations; counters incremented at the comparison site | A reversible step timeline and invariants checked after every step, which is how a *silent wrong* becomes visible |
| **Programming** | M01 | 8 | **`ody@1`** — a tree-walking interpreter for Odyssey's own teaching language | A debugger: current line, variables in scope, and a real call stack per recorded step |
| **Engineering Practice** | M09 t1–2 | 7 | **A Git object model** — commits, branches, three-way merge with a genuine merge base | Conflicts produced by the merge algorithm, with the merge base shown — the thing a file never contains |
| **System Design** | M07 | 4 | **A stated queueing model** — every output `modelled` | The assumptions are a **pane**, not a footnote, and at 100% utilisation it reports *unbounded* rather than a number |
| **Low-Level Design** | M05 | 4 | **A design checker** — structural facts computed from the learner's model | Code generated *from* the diagram, so they cannot drift; findings never a score |

Plus the **Project Lab** (M10): the twelve-part structure and **three** projects implemented end
to end — a task tracker on the Ody interpreter, a library reporting tool on **real PostgreSQL
over a second dataset**, and a small HTTP API on a new HTTP semantics engine — each with a
decision journal whose consequences are revealed only at the change request, an injected defect
that runs and is wrong, and work that persists and exports. Seven further projects stay planned
behind the evaluation gate. Updated 2026-12-06; see
[`21-completion-sprint-2026-12-06.md`](21-completion-sprint-2026-12-06.md) §2.

---

## 2. What each engine will and will not claim

This is the part most worth checking, because it is where a learning product usually overstates.

| Engine | Claims `real` for | Explicitly does **not** claim |
|---|---|---|
| `pglite@0.6.1` | Rows, timings, plans — PostgreSQL said so | Any stage its plan cannot corroborate. It refuses instead |
| `dsa-ref@1` | Counters and state snapshots, as residue of work done | Where a node is **drawn** — that is `derived`. And an asymptotic bound, which is `curated` and cited |
| `ody@1` | Output, step counts, the call stack at each step | **That it is Python.** It is Ody, named on every result; an e2e test asserts the word Python appears nowhere in the studio |
| Git model | Nothing is tagged `real`; the repository state simply *is* what the commands produced | **That it is Git.** No remotes, packfiles or rename detection, and the digest is not SHA-1 — said in prose and in the envelope |
| System design model | **Nothing.** Every figure is `modelled` | Any prediction about a real system. It models no failure, retry, timeout, partition or network |
| Design checker | Nothing is `real`; findings are `derived` from counts | That a design is good or bad. It has no score |

---

## 3. Verification

| Command | Result |
|---|---|
| `npm run check` | **exit 0** — two typechecks, five lints, **722 unit tests in 37 files** |
| `npm run build` · budget | **exit 0** — **initial JS 74.6 KiB gzip** against a 180 KiB budget |
| `npx playwright test` | **exit 0, twice** — **877 passed, 14 skipped** (891 total), 6.1 and 7.6 min, no retries configured, against the production build. [`21-completion-sprint-2026-12-06.md`](21-completion-sprint-2026-12-06.md) §7 and [`24-release-candidate-verification.md`](24-release-candidate-verification.md); the earlier 673/687 figures belong to [`17-full-verification-2026-12-06b.md`](17-full-verification-2026-12-06b.md) and are that run's own |

**The bundle is smaller with six studios than it was with one.** It was 101.5 KiB before any of
this work; studios, the project lab and the dashboard are each code-split, so the entry chunk
carries the shell and the registry and nothing a learner has not opened.

---

## 4. What is not done, stated plainly

### 4.1 Nobody has reviewed any of it

**39 lessons, all `reviewedBy: null`.** `G-E` is mandatory for release and is open. Its scope
grew from 7 lessons to 39 in one day. The per-lesson attack notes now cover **all 39**
(`G-E-REVIEW-SESSION.md` §4, completed 2026-12-06), so the instrument is complete and the only
thing missing is the reviewers.

### 4.2 Scope deliberately not taken

| Not built | Why |
|---|---|
| **M09 tranche 3** — build, containers, CI/CD, deployment, operations | Research-required. The Engineering Practice studio has a **Scope pane** listing exactly this, so a learner finishing it knows what they have not covered |
| ~~**M10 projects 2 and 3**~~ | **Built on 2026-12-06.** Both capabilities were implemented rather than designed around: an auxiliary PostgreSQL dataset for project 2, and `packages/engine-http` for project 3. Projects **4 to 10** remain planned behind the evaluation gate, which is where they were always meant to be |
| **Part 11 of the twelve-part structure** (deployment) | Same reason. Marked `not-implementable` in the interface rather than skipped |
| **M02, M06, M08** | Later versions, per `02-module-architecture.md` |
| ~~**SQL DDL/DML**~~ | **Built 2026-12-06.** In `M04`'s module scope and untaught, with no record saying so; whether it was **v0.1** scope is a documentation conflict between documents 02 and 10, recorded in `25` §1. Two lessons over a separate writable workspace — [`25-sql-changing-data-2026-12-06.md`](25-sql-changing-data-2026-12-06.md) |
| **DSA beyond three structures** | No heap, hash table, graph, sorting algorithm or self-balancing tree. Lesson 6 states the absence of a balanced tree rather than implying the problem is solved |

### 4.3 Known gaps in the engineering

| Gap | Where recorded |
|---|---|
| ~~`localStorage` is parsed and cast without validating its shape~~ **Closed 2026-12-06** — every read path decodes; the last blind cast was the SQL workspace snapshot | `15-security…` §8, item 4 |
| Dependency **advisory** query is not in CI — `npm run check` runs `lint:deps:offline` (pinning, lockfile agreement, integrity hashes, no install scripts) and CI runs `check`, so only the online advisory lookup is manual | `15-security…` §6 · `DEPENDENCIES.md` |
| No measurement of worker leaks across many navigations | `15-security…` §7.1 |
| **Firefox and Safari are untested.** The browser suite is Chromium-only, at three viewports | `DEPLOYMENT.md` §2.2 |

### 4.4 External dependencies

`G-E` (39 human reviews) · `H-6` (2–3 independent reviewers) · `Q-G8` (one newcomer) ·
`Q-G6` (one mid-range device) · `AC-MVP-24` (a screen-reader user). All prepared, none executed.
Each one, with its participant requirement and the instrument that is ready to run, is in
[`18-external-validation-register.md`](18-external-validation-register.md).

### 4.5 Owner decisions

**Two of four are decided (2026-12-06).** `D-A`: Odyssey is **proprietary — all rights reserved**,
no open-source licence, both repositories private, the product to ship as a built application
with its own terms of use ([`../decisions/ADR-0016-proprietary-all-rights-reserved.md`](../decisions/ADR-0016-proprietary-all-rights-reserved.md),
which partly supersedes `ADR-0003`). `D-B` closed with it: **no contributor agreement**, because
there is nothing to contribute to on clear terms.

**`D-C`: local-only, permanently** — no server storage, no telemetry, no sync, no recovery, stated
as a commitment in [`../PRIVACY.md`](../PRIVACY.md) and recorded against `ADR-0009`. **`D-D`:
English-only** for the first release, declared as a limitation, with four structural rules kept so
translation stays possible later. **No owner decision is open.**

**What `D-A` cost, recorded rather than glossed:** `R10`'s bus-factor mitigation was
self-hostability and is gone; `AC-MVP-12` and the self-hosting half of `G-I` no longer describe
the product and are **superseded by the owner's decision, not passed**; and `Q-G8`'s external
half — a newcomer authoring a unit — cannot happen with a private repository.

---

## 5. The distinction that matters

**Engineering complete** means the code does what it claims and the claims are checked by tests.
That is substantially true, with the gaps in §4.3 named.

**Automated verification complete** means the suites pass. True.

**Human validation complete** means people have used it and reviewers have checked the teaching.
**Not started.**

**Release approved** requires all three plus the owner's decisions. **Not possible today**, and
the blocker is `G-E` rather than any amount of further engineering.
