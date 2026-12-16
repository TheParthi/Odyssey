# 22 — Publication plan: the seven commits, and the exact commands

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Branch / HEAD** | `main` / `664570850bc47501dd98cdd08032726856dce067`, **0 ahead / 0 behind `origin/main`** |
| **Index** | **Empty.** Nothing is staged, nothing is committed, nothing is pushed |
| **Authorisation** | **This document is a proposal.** Every command in §4 is for the owner to run. None of them has been run |
| **Working-tree size** | Counted file by file (`git status --porcelain -uall`): **256 changed paths — 177 new, 79 modified, 0 deleted** (regenerated after the *Changing data* work, `25`; it was 246 before) |

Why seven commits and not one: a single commit of 256 paths cannot be reviewed, reverted in part
or bisected. Why not more: a commit that does not build on its own is not bisectable either, and
splitting an engine from the content that measures itself against that engine produces exactly
that.

---

## 1. The groups, in commit order

| # | Group | Paths | Purpose | Depends on | Verified by |
|---|---|---|---|---|---|
| 1 | **Engines and contracts** | see §3 | The five new engines (`dsa`, `prog`, `git`, `lld`, `sysdesign`, plus `http`), the provenance contract and the curriculum types everything else imports | — | `npx vitest run packages/` — every engine is tested in Node with no browser and no React |
| 2 | **Local storage: validation at every read boundary** | see §3 | `packages/persistence` and `packages/progress`, plus the three app-side stores. Every `localStorage` read decodes and validates; a value that does not decode is reported, never repaired, never overwritten | 1 | `packages/persistence/src/local.test.ts`, `packages/progress/src/validate.test.ts`, `apps/web/src/app/browserStore.test.ts`, and `e2e/storage-corruption.spec.ts` in a real browser |
| 3 | **Curriculum and project content** | see §3 | 37 lessons, 100 exercises, the three projects and their datasets | 1 | The answer-key suites re-measure **every printed figure** against the live engine: `answer-keys.test.ts`, the five per-studio key suites, `project-answer-keys.test.ts` |
| 4 | **The six studios and the app shell** | see §3 | The studios, the dashboard, the project lab, the rail, the boot fallback and the root error boundary | 1, 2, 3 | `npm run check` (typecheck + the app unit tests) and group 6's browser suite |
| 5 | **Build, tooling and CI** | see §3 | The five lints, the bundle budget, the workspace configuration, `check.yml`, and `pages.yml` (manual-dispatch only) | — in the sense that it builds alone; it **proves** 1–4 | `npm run check` exit 0 · `npm run build` inside the 180 KiB initial-JS budget · `ODYSSEY_BASE=/Odyssey/ npm run build` for the sub-path case |
| 6 | **Browser tests** | see §3 | The Playwright suite: six studios, integration, accessibility, boot, storage corruption, dashboard | 4, 5 | The suite itself: **877 passed, 14 skipped, 0 failed**, against the production build, at 375 / 768 / 1280 |
| 7 | **Documentation, decisions and validation records** | see §3 | Every document, including this one, the release artefacts and the owner-decision sheet | References 1–6; **changes no code** | Read against the implementation — [`23-documentation-audit.md`](23-documentation-audit.md) |

**Order matters for bisecting, not for building.** Groups 1–5 each typecheck and test on their own.
Group 6 needs group 4's selectors to exist. Group 7 is text.

---

## 2. What is deliberately **not** in any group

| Excluded | Why, and how it is enforced |
|---|---|
| `docs/content/H-6-SEALED-planted-errors.md` | The sealed `H-6` study material. The repository is public, and a planted-error specification anyone can read is not sealed. Ignored at [`.gitignore:14`](../../.gitignore), **untracked**, and absent from `git ls-files -o --exclude-standard`. Verified again on 2026-12-06 |
| `node_modules/`, `dist/`, `dist-types/`, `coverage/`, `.vite/`, `test-results/`, `playwright-report/`, `*.tsbuildinfo` | Generated. All in `.gitignore`; none appears in the candidate set |
| Any credential, token, `.env` or key | **There are none.** The product has no server, no API and no account, so there is nothing to hold a secret. Checked by searching the candidate set for `.env`, `token`, `secret`, `password` and `api_key` |
| Machine-specific paths | **No source file contains one** — `apps/web/src`, `packages/*/src`, `e2e/` and `scripts/` are clean of `C:\`, `E:\`, `/Users/` and the account name. **Documentation does contain them, deliberately**: the working directory `E:\odyssey` and the snapshot location `C:\odyssey-snapshots` appear in `BACKUP.md`, `RELEASE.md`, `22` (this file), `21`, `08`, `05`, `03`, `content/sql-review-pack.md` and several `phase1` records, because a procedure that does not say where to run it is not a procedure. They are paths on one machine, not credentials |
| Personal information | None. No email address, no name beyond the GitHub account the remote already carries |
| Deletions | **Zero.** `git status` reports no deleted path, so no commit here removes anything that exists today |

---

## 3. The exact paths, per group

Generated from `git status --porcelain -uall` on 2026-12-06, classified by path. Every changed
path appears in **exactly one** group, and the group totals sum to **256** — 69 + 14 + 18 + 66 + 13 + 21 + 55.

### 1 · Engines and contracts — 69 path(s)

```
mod  packages/contracts/package.json
mod  packages/contracts/src/curriculum.ts
mod  packages/curriculum/package.json
mod  packages/curriculum/src/check.ts
mod  packages/curriculum/src/index.ts
new  packages/engine-dsa/package.json
new  packages/engine-dsa/src/dsa-engine.integration.test.ts
new  packages/engine-dsa/src/engine.ts
new  packages/engine-dsa/src/index.ts
new  packages/engine-dsa/src/invariants.ts
new  packages/engine-dsa/src/program.ts
new  packages/engine-dsa/src/recorder.ts
new  packages/engine-dsa/src/structures/array.ts
new  packages/engine-dsa/src/structures/list.ts
new  packages/engine-dsa/src/structures/tree.ts
new  packages/engine-dsa/src/types.ts
new  packages/engine-dsa/src/verify.ts
new  packages/engine-dsa/src/worker-protocol.ts
new  packages/engine-dsa/tsconfig.json
new  packages/engine-git/package.json
new  packages/engine-git/src/index.ts
new  packages/engine-git/src/repo.test.ts
new  packages/engine-git/src/repo.ts
new  packages/engine-git/src/session.ts
new  packages/engine-git/tsconfig.json
new  packages/engine-http/package.json
new  packages/engine-http/src/exchange.test.ts
new  packages/engine-http/src/exchange.ts
new  packages/engine-http/src/index.ts
new  packages/engine-http/src/json.ts
new  packages/engine-http/tsconfig.json
new  packages/engine-lld/package.json
new  packages/engine-lld/src/design.test.ts
new  packages/engine-lld/src/design.ts
new  packages/engine-lld/src/index.ts
new  packages/engine-lld/tsconfig.json
new  packages/engine-prog/package.json
new  packages/engine-prog/src/ast.ts
new  packages/engine-prog/src/harness.ts
new  packages/engine-prog/src/index.ts
new  packages/engine-prog/src/interpreter.test.ts
new  packages/engine-prog/src/interpreter.ts
new  packages/engine-prog/src/lexer.ts
new  packages/engine-prog/src/parser.ts
new  packages/engine-prog/src/values.ts
new  packages/engine-prog/src/worker-protocol.ts
new  packages/engine-prog/tsconfig.json
mod  packages/engine-sql/package.json
mod  packages/engine-sql/src/dataset.ts
mod  packages/engine-sql/src/decompose.test.ts
mod  packages/engine-sql/src/decompose.ts
mod  packages/engine-sql/src/index.ts
new  packages/engine-sql/src/library.integration.test.ts
new  packages/engine-sql/src/library.ts
mod  packages/engine-sql/src/pglite-engine.integration.test.ts
mod  packages/engine-sql/src/pglite-engine.ts
mod  packages/engine-sql/src/program.ts
new  packages/engine-sql/src/scratch.integration.test.ts
new  packages/engine-sql/src/scratch.ts
mod  packages/engine-sql/src/slot.test.ts
mod  packages/engine-sql/src/verify.ts
new  packages/engine-sysdesign/package.json
new  packages/engine-sysdesign/src/index.ts
new  packages/engine-sysdesign/src/model.test.ts
new  packages/engine-sysdesign/src/model.ts
new  packages/engine-sysdesign/tsconfig.json
mod  packages/provenance/package.json
mod  packages/ui/package.json
mod  packages/ui/src/Panel.tsx
```

### 2 · Local storage: validation at every read boundary — 14 path(s)

```
new  apps/web/src/app/browserStore.test.ts
mod  apps/web/src/app/browserStore.ts
new  apps/web/src/app/programStore.ts
new  apps/web/src/studios/projects/workStore.ts
mod  packages/persistence/package.json
mod  packages/persistence/src/index.ts
new  packages/persistence/src/local.test.ts
new  packages/persistence/src/local.ts
mod  packages/progress/package.json
mod  packages/progress/src/index.ts
mod  packages/progress/src/store.ts
new  packages/progress/src/validate.test.ts
new  packages/progress/src/validate.ts
mod  packages/progress/tsconfig.json
```

### 3 · Curriculum and project content — 18 path(s)

```
mod  apps/web/src/content/answer-keys.test.ts
mod  apps/web/src/content/dataset.ts
new  apps/web/src/content/dsa-answer-keys.test.ts
new  apps/web/src/content/dsa-curriculum.ts
new  apps/web/src/content/eng-answer-keys.test.ts
new  apps/web/src/content/eng-curriculum.ts
new  apps/web/src/content/lld-answer-keys.test.ts
new  apps/web/src/content/lld-curriculum.ts
new  apps/web/src/content/prog-answer-keys.test.ts
new  apps/web/src/content/prog-curriculum.ts
new  apps/web/src/content/project-answer-keys.test.ts
new  apps/web/src/content/project-api.ts
new  apps/web/src/content/project-library.ts
new  apps/web/src/content/project-types.ts
new  apps/web/src/content/projects.ts
mod  apps/web/src/content/sql-curriculum.ts
new  apps/web/src/content/sysdesign-answer-keys.test.ts
new  apps/web/src/content/sysdesign-curriculum.ts
```

### 4 · The six studios and the app shell — 66 path(s)

```
mod  apps/web/index.html
mod  apps/web/package.json
mod  apps/web/src/App.tsx
mod  apps/web/src/app/app.css
new  apps/web/src/app/AppBoundary.test.tsx
new  apps/web/src/app/AppBoundary.tsx
new  apps/web/src/app/curricula.ts
new  apps/web/src/app/Dashboard.css
new  apps/web/src/app/Dashboard.tsx
new  apps/web/src/app/diagnostics.ts
new  apps/web/src/app/learnerData.test.ts
new  apps/web/src/app/learnerData.ts
mod  apps/web/src/app/Shell.css
mod  apps/web/src/app/Shell.tsx
new  apps/web/src/app/StudioBoundary.tsx
mod  apps/web/src/app/StudioIndex.css
new  apps/web/src/learning/conformance.test.ts
new  apps/web/src/learning/RichText.test.ts
new  apps/web/src/learning/RichText.tsx
mod  apps/web/src/main.tsx
new  apps/web/src/studios/dsa/DsaExerciseCard.css
new  apps/web/src/studios/dsa/DsaExerciseCard.tsx
new  apps/web/src/studios/dsa/DsaStudio.css
new  apps/web/src/studios/dsa/DsaStudio.tsx
new  apps/web/src/studios/dsa/engine.worker.ts
new  apps/web/src/studios/dsa/OpsEditor.css
new  apps/web/src/studios/dsa/OpsEditor.tsx
new  apps/web/src/studios/dsa/StructureView.css
new  apps/web/src/studios/dsa/StructureView.tsx
new  apps/web/src/studios/dsa/useDsaEngine.ts
new  apps/web/src/studios/dsa/WorkspacePanels.css
new  apps/web/src/studios/dsa/WorkspacePanels.tsx
new  apps/web/src/studios/eng/EngStudio.css
new  apps/web/src/studios/eng/EngStudio.tsx
new  apps/web/src/studios/lld/LldStudio.css
new  apps/web/src/studios/lld/LldStudio.tsx
new  apps/web/src/studios/prog/Debugger.css
new  apps/web/src/studios/prog/Debugger.tsx
new  apps/web/src/studios/prog/engine.worker.ts
new  apps/web/src/studios/prog/ProgExerciseCard.css
new  apps/web/src/studios/prog/ProgExerciseCard.tsx
new  apps/web/src/studios/prog/ProgStudio.css
new  apps/web/src/studios/prog/ProgStudio.tsx
new  apps/web/src/studios/prog/useProgEngine.ts
new  apps/web/src/studios/projects/ProjectStudio.css
new  apps/web/src/studios/projects/ProjectStudio.tsx
new  apps/web/src/studios/projects/runners.tsx
mod  apps/web/src/studios/registry.ts
mod  apps/web/src/studios/sql/engine/loader.ts
mod  apps/web/src/studios/sql/engine/pglite.worker.ts
new  apps/web/src/studios/sql/engineHost.ts
mod  apps/web/src/studios/sql/ExecutionSpine.css
mod  apps/web/src/studios/sql/ExecutionSpine.tsx
mod  apps/web/src/studios/sql/LessonPanel.tsx
mod  apps/web/src/studios/sql/PlanView.tsx
mod  apps/web/src/studios/sql/ResultsPanel.css
mod  apps/web/src/studios/sql/ResultsPanel.tsx
mod  apps/web/src/studios/sql/SchemaExplorer.css
mod  apps/web/src/studios/sql/SchemaExplorer.tsx
new  apps/web/src/studios/sql/spine-change.test.ts
mod  apps/web/src/studios/sql/SqlStudio.tsx
mod  apps/web/src/studios/sql/useEngine.ts
new  apps/web/src/studios/sysdesign/SysStudio.css
new  apps/web/src/studios/sysdesign/SysStudio.tsx
mod  apps/web/tsconfig.json
mod  apps/web/vite.config.ts
```

### 5 · Build, tooling and CI — 13 path(s)

```
mod  .github/workflows/check.yml
new  .github/workflows/pages.yml
new  .github/workflows/supply-chain.yml
mod  package-lock.json
mod  package.json
mod  playwright.config.ts
mod  scripts/check-budget.mjs
new  scripts/check-deps.mjs
new  scripts/lint-test-timeouts.mjs
new  scripts/review-notes.mjs
mod  tsconfig.json
mod  vitest.config.ts
new  vitest.setup.ts
```

### 6 · Browser tests — 21 path(s)

```
mod  e2e/acceptance.spec.ts
new  e2e/accessibility.spec.ts
new  e2e/actions.ts
new  e2e/boot.spec.ts
new  e2e/changing-data.spec.ts
new  e2e/dashboard.spec.ts
new  e2e/dsa.spec.ts
mod  e2e/execution.spec.ts
new  e2e/globals.d.ts
new  e2e/integration.spec.ts
new  e2e/join-fix.spec.ts
new  e2e/join-lesson.spec.ts
mod  e2e/learning.spec.ts
new  e2e/lifecycle.spec.ts
new  e2e/prog.spec.ts
new  e2e/projects.spec.ts
mod  e2e/reliability.spec.ts
new  e2e/storage-corruption.spec.ts
mod  e2e/studio.spec.ts
new  e2e/studios.spec.ts
new  e2e/tsconfig.json
```

### 7 · Documentation, decisions and validation records — 55 path(s)

```
new  CHANGELOG.md
new  COPYRIGHT.md
mod  docs/BACKUP.md
mod  docs/content/AUTHORING-GUIDE.md
mod  docs/content/G-E-REVIEW-SESSION.md
new  docs/content/review-notes.md
new  docs/content/REVIEWER-HANDOUT.md
mod  docs/content/sql-review-pack.md
new  docs/decisions/AC-MVP-24-OWNER-DECISION.md
mod  docs/decisions/ADR-0003-free-open-self-hostable-model.md
mod  docs/decisions/ADR-0009-persistence-boundaries.md
new  docs/decisions/ADR-0015-dsa-execution-and-provenance.md
new  docs/decisions/ADR-0016-proprietary-all-rights-reserved.md
mod  docs/decisions/CORRECTIONS-2026-12-04.md
mod  docs/decisions/DECISION-LOG.md
new  docs/decisions/G-C-DISCLOSED-EXCEPTION.md
new  docs/decisions/OWNER-DECISION-REGISTER.md
new  docs/decisions/OWNER-DECISIONS-FOR-APPROVAL.md
new  docs/decisions/OWNER-DECISIONS-PENDING-2026-12-05.md
new  docs/decisions/Q-G1-OWNER-DECISION.md
new  docs/DEPENDENCIES.md
new  docs/DEPLOYMENT.md
new  docs/KNOWN-LIMITATIONS.md
mod  docs/phase0.5/04-project-engineering-lab.md
mod  docs/phase0.5/15-professional-first-release-standard.md
new  docs/PRIVACY.md
mod  docs/README.md
new  docs/RELEASE-NOTES-v0.1.0-rc.1.md
new  docs/RELEASE.md
mod  docs/validation/02-sql-studio-acceptance-matrix.md
mod  docs/validation/03-ci-change-set.md
mod  docs/validation/04-mid-range-device-procedure.md
mod  docs/validation/05-consolidated-acceptance-matrix.md
new  docs/validation/06-actions-node24-upgrade.md
new  docs/validation/07-accessibility-audit.md
new  docs/validation/08-uncommitted-change-set.md
new  docs/validation/09-dsa-transition-readiness.md
new  docs/validation/10-accessible-equivalent-limitation.md
new  docs/validation/11-j2-step6-and-test-reliability.md
new  docs/validation/12-dsa-studio-build.md
new  docs/validation/13-full-verification-2026-12-06.md
new  docs/validation/14-master-execution-register.md
new  docs/validation/15-security-and-production-readiness.md
new  docs/validation/16-first-release-status.md
new  docs/validation/17-full-verification-2026-12-06b.md
new  docs/validation/18-external-validation-register.md
new  docs/validation/19-curriculum-coverage-matrix.md
new  docs/validation/20-external-validation-execution-pack.md
new  docs/validation/21-completion-sprint-2026-12-06.md
new  docs/validation/22-publication-plan.md
new  docs/validation/23-documentation-audit.md
new  docs/validation/24-release-candidate-verification.md
new  docs/validation/25-sql-changing-data-2026-12-06.md
mod  README.md
new  SECURITY.md
```

## 4. The commands, for the owner to run

Run from `E:\odyssey`. Nothing below has been run.

```bash
# Where you are, before changing anything.
git status --short --branch
git log --oneline -3
```

Then, one group at a time — stage, read what is staged, commit:

```bash
# 1 — engines and contracts
git add packages/contracts packages/provenance packages/curriculum packages/ui \
        packages/engine-sql packages/engine-dsa packages/engine-prog \
        packages/engine-git packages/engine-lld packages/engine-sysdesign packages/engine-http
git diff --staged --stat
git commit -m "Add five execution engines and the contracts they share

Data structures, Ody, a Git object model, a design checker, a queueing model and
an HTTP semantics engine. Each is tested in Node with no browser and no React, and
mintReal stays confined to packages/engine-* so only an engine can call a value real."

# 2 — storage validation
git add packages/persistence packages/progress \
        apps/web/src/app/browserStore.ts apps/web/src/app/browserStore.test.ts \
        apps/web/src/app/programStore.ts apps/web/src/studios/projects/workStore.ts
git diff --staged --stat
git commit -m "Validate every value read back from localStorage

localStorage is a place the learner, another script on the origin, an extension and an
older build can all write to, so JSON.parse(raw) as T was a claim the code could not
support. Every read path now decodes; a value that does not decode is reported, never
repaired and never overwritten. Closes item 4 of validation/15 section 8."

# 3 — curriculum and project content
git add apps/web/src/content
git diff --staged --stat
git commit -m "Add 37 lessons, 100 exercises and three projects

Every figure printed in a lesson is re-measured against the live engine by the answer-key
suites, so the text and the learner's screen cannot drift apart."

# 4 — the studios and the shell
git add apps/web
git diff --staged --stat
git commit -m "Add six studios, the project lab, the dashboard and the failure screens

Each studio is code-split, so reading a lesson downloads none of the others. A boot
fallback, a noscript path and a root error boundary replace what used to be a white page
when the application could not start."

# 5 — build, tooling and CI
git add package.json package-lock.json tsconfig.json tsconfig.*.json \
        vitest.config.ts vitest.setup.ts playwright.config.ts scripts .github .gitignore
git diff --staged --stat
git commit -m "Add the five lints, the bundle budget and the CI workflow

check runs two typechecks, five lints and the unit suite; the budget applies to the
initial chunk set taken from index.html rather than to every file in dist. pages.yml is
manual-dispatch only and deploys nothing until Pages is enabled."

# 6 — browser tests
git add e2e
git diff --staged --stat
git commit -m "Add the browser suite: six studios, integration, accessibility and recovery

877 tests at 375 / 768 / 1280 against the production build, retries unset, including 43
axe-core scans and the planted-corruption recovery cases."

# 7 — documentation, records and the licence position
git add README.md CHANGELOG.md SECURITY.md COPYRIGHT.md docs
git diff --staged --stat
git commit -m "Document the first release candidate, and the proprietary licence decision

Odyssey is all rights reserved: COPYRIGHT.md states it and ADR-0016 records what it
reverses in ADR-0003, including that R10 loses its mitigation and AC-MVP-12 no longer
describes the product. Also the supported environment and what has not been tested,
known limitations, the security policy, the release process and the documentation audit.
No lesson has been reviewed by a human and every document says so."
```

Then read the history before it leaves the machine, and push once:

```bash
git log --oneline -8
git status --short              # expect: nothing left, or only what you chose to leave
git push origin main            # the remote is public
git log --oneline origin/main -3
```

**Push is not proof.** Watch the run that the push starts:
`.github/workflows/check.yml` → the whole gate plus the browser suite on `ubuntu-latest`.

---

## 5. Before any of this is run, these must be true

| Check | How to run it | Expected |
|---|---|---|
| The gate is green from the state being committed | `npm run check` | exit 0 — 679 tests in 36 files |
| The build is inside budget | `npm run build` | initial JS 74.6 KiB gzip against 180 |
| The browser suite is green **on an idle machine** | `npx playwright test` | 877 passed, 14 skipped, 0 failed |
| The seal is still excluded | `git ls-files -o --exclude-standard \| grep H-6-SEALED` | **no output** |
| Nothing generated is staged | `git diff --staged --name-only \| grep -E "node_modules\|/dist/\|dist-types\|tsbuildinfo"` | **no output** |
| The remote is the one you think it is | `git remote -v` | `https://github.com/TheParthi/Odyssey.git` |

---

## 6. What this plan does **not** do

It does not tag, release or deploy. The licence question is **decided**: `D-A` on 2026-12-06 made
Odyssey proprietary — all rights reserved, no `LICENSE` file, both repositories private
([`../decisions/ADR-0016-proprietary-all-rights-reserved.md`](../decisions/ADR-0016-proprietary-all-rights-reserved.md)).
Two consequences for this plan:

1. **Group 7 now also carries `COPYRIGHT.md`, `ADR-0016` and the corrections that decision
   required** across README, `DEPLOYMENT.md`, `SECURITY.md`, `KNOWN-LIMITATIONS.md`, `RELEASE.md`,
   the release notes, `CHANGELOG.md`, the docs index and the decision records.
2. **Push to a private remote.** If the repository is made private before the push, nothing about
   the commands changes — the remote URL is the same. If it is made private after, the window
   between is a window in which the code is public.

Tagging and publishing are [`../RELEASE.md`](../RELEASE.md).
