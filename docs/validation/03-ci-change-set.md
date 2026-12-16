# `Q-G9` — the CI workflow, the change set, and the first real CI run


> **`[HISTORICAL RECORD — figures are not to be updated]`** Every number in this document describes the state of the repository at commit `6645708` and CI run 47510299814 on 2026-12-05: three lints, 144 unit tests, 202 browser tests, 95.3 KiB initial JS. All four are **correct for that moment** and are deliberately left alone. `lint:timeouts`, the WCAG audit and the `sql-06-join` lesson all came afterwards. For current figures see §0 of [`05-consolidated-acceptance-matrix.md`](05-consolidated-acceptance-matrix.md). The one thing corrected here is §4's count of the `scripts/` directory, which describes the directory as it is rather than a measurement taken then.

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **DONE — committed, pushed, and CI passed.** Commit `664570850bc47501dd98cdd08032726856dce067` (`6645708`), 179 files, **17,036 insertions and 4 deletions**, pushed to `origin/main` on 2026-12-05. First CI run [47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814): **success in 2 m 43 s**. Repository visibility unchanged (**PUBLIC**), no history rewritten, no force-push, all 5 earlier commits preserved. The sealed file returns **HTTP 404** on GitHub |
| **Workflow** | `.github/workflows/check.yml` |
| **Claim this makes now** | **CI is green, verified by GitHub**, not by a local run: see §8. It proves the checks pass on Linux. It proves nothing about pedagogy, real devices, or whether a stranger can author a lesson |

---

## 1. The blocking dependency, stated plainly

**`origin/main` does not contain the application.** The repository tracks **81 files**:
`.gitattributes`, `README.md` and `docs/`. `apps/`, `packages/`, `e2e/`, `scripts/`,
`package.json` and `package-lock.json` are all untracked.

Verified by cloning it:

```
$ git clone file:///E:/odyssey clone-test
$ ls -a clone-test/
.  ..  .git  .gitattributes  README.md  docs
$ test -f clone-test/package.json   # fails
```

**Consequences, both of which are the same single cause:**

| | |
|---|---|
| **`Q-G9`** | `npm ci` requires `package-lock.json` on the remote. There is none, so **no CI run is possible** |
| **`Q-G8`** | A newcomer following §1 of the authoring guide gets documentation and no product, so **the newcomer test cannot be run either** |

**One push unblocks both.** It is the single highest-value action available, and it is yours.

## 2. The workflow, inspected

| Step | What it runs | Checked how |
|---|---|---|
| `actions/checkout@v4` | — | Current major |
| `actions/setup-node@v4`, `node-version: 24`, `cache: npm` | — | `cache: npm` needs a lockfile at the repo root; it will exist once §3 is committed |
| **Install** | `npm ci` | **Run locally on a clean copy: exit 0, 0 vulnerabilities** |
| **Check** | `npm run check` → `tsc --build --force`, `lint:tokens`, `lint:provenance`, `lint:contrast`, `vitest run` | **Run locally on a clean copy: exit 0, 144 tests in 15 files** |
| **Build** | `npm run build` | **exit 0.** Added as its own step so a build failure and a browser failure are two different red lights |
| **Budget** | `node scripts/check-budget.mjs` | **initial JS 95.3 KiB gzip against a 180 KiB budget** |
| **Install browsers** | `npx playwright install --with-deps chromium` | `--with-deps` needs passwordless `sudo`, which GitHub's `ubuntu-latest` runner provides. Not verifiable off-runner |
| **End-to-end** | `npx playwright test` | **Run locally on a clean copy: 202 passed, 2 skipped** |
| **Upload failure artefacts** | `playwright-report/`, `test-results/` on failure, `if-no-files-found: ignore` | — |

`permissions: contents: read` only. `timeout-minutes: 20`. Triggers: push to `main`,
pull_request, and `workflow_dispatch` so the owner can run it by hand after the first push.

## 3. Linux compatibility — what was actually checked

| Risk | Finding |
|---|---|
| **Case-sensitive imports** — the classic Windows-passes/Linux-fails bug | **Audited: 160 relative imports resolved, 0 case mismatches.** Every `from './x'` was resolved to a real file and compared against `fs.realpathSync.native`, which reports the on-disk casing |
| **Line endings** | `.gitattributes` disables conversion, so committed bytes are the on-disk bytes. No script depends on CRLF |
| **Path separators in code** | Node's `path` used in the four `scripts/*.mjs`; no hard-coded `\` in any of them |
| **`&&` in the Playwright `webServer` command** | POSIX-compatible |
| **`reuseExistingServer`** | **Fixed in this session.** It was unconditionally `true`, which in CI would silently reuse a stale server — exactly the failure that bit this session once, when a suite ran against a previous build. Now `process.env.CI === undefined`: reuse locally, never in CI |
| **PGlite in Node on Linux** | **Unverified.** It runs in Node on Windows here; `linux-x64` wasm is the ordinary case and there is no reason to expect failure, but it is an expectation, not a measurement. **The first CI run is the test** |
| **`playwright install --with-deps`** | **Unverified off-runner**, as above |

## 4. The change set

**179 paths**, from `git add -A --dry-run`, recounted when acceptance closed:

| Area | Paths | Note |
|---|---|---|
| `apps/web` | 50 | The application |
| `packages/*` | 74 | `ui` 24 · `engine-sql` 22 · `persistence` 8 · `provenance` 7 · `progress` 7 · `contracts` 7 · `curriculum` 6 |
| `e2e/` | 5 | `studio`, `learning`, `execution`, `reliability`, `acceptance` |
| `scripts/` | 6 | four lints (tokens, provenance, test timeouts, contrast), the budget check, the warm-cache measurement |
| Root | 7 | `package.json`, **`package-lock.json`**, `tsconfig.json`, `tsconfig.base.json`, `vitest.config.ts`, `playwright.config.ts`, `README.md` |
| `.github/workflows/check.yml` | 1 | The pipeline |
| `.gitignore` | 1 | Excludes `node_modules`, `dist`, `test-results`, `playwright-report`, **and the sealed `H-6` spec — see §5** |
| `docs/` | 22 | 13 decisions, 5 phase1 updates, 2 validation, 2 design, 2 content |

**`package-lock.json` is in the set** — confirmed present in the dry-run output. Without it
`npm ci` fails on the runner, so this is the one file the workflow cannot start without.

## 5. One file is deliberately NOT in the set

`docs/content/H-6-SEALED-planted-errors.md` is `.gitignore`d, and `git add -A --dry-run` was
re-run to confirm it is excluded (zero matches).

**Why:** the repository is **public** — verified, `gh repo view TheParthi/Odyssey` returns
`"visibility":"PUBLIC"`. A planted-error specification that anyone can read is not sealed, and
publishing it would void `H-6` permanently for every future reviewer. The file stays on the
maintainer's disk and in the local snapshots under `C:\odyssey-snapshots`.

`sql-review-pack.md` §9 **is** published, on purpose: a pre-registration nobody can check is worth
little, and it reveals the method without revealing which sentence was altered.

## 6. The exact commands — for the owner to run, not Claude

`[CONSTRAINT]` Claude ran none of these. They change Git state, which is the owner's.

```bash
cd E:/odyssey

# 1. See what will be added. 179 paths at the time of writing — recount, do not trust the number.
git status --porcelain
git add -A --dry-run | wc -l

# 2. Stage it. -A respects .gitignore, so node_modules, dist and the sealed H-6 spec stay out.
git add -A

# 3. Read what you are about to commit, before you commit it.
git status --short
git diff --staged --stat | tail -5
git diff --staged -- .gitignore .github/workflows/check.yml

# 4. Confirm the two files that matter most are staged, and the one that must not be.
git diff --staged --name-only | grep -E "package-lock.json|workflows/check.yml"
git diff --staged --name-only | grep SEALED        # must print NOTHING

# 5. Commit.
git commit

# 6. Check where it would go BEFORE pushing. Expect: origin, main, and 571ae82 as the parent.
git remote -v
git branch -vv
git log --oneline -2

# 7. Push.
git push origin main
```

**What each unfamiliar part does**

| | |
|---|---|
| `git add -A` | Stages everything new, changed and deleted, honouring `.gitignore`. Not `git add .`, which behaves differently from subdirectories |
| `--dry-run` | Lists what *would* be staged and stages nothing. **Changes no files** |
| `git diff --staged` | Shows what is staged against the last commit — the last chance to read it |
| `git branch -vv` | Shows the upstream each local branch tracks, so `origin`/`main` are verified rather than assumed |
| `git push origin main` | **Changes the remote.** Everything before it is local and reversible |

**Expected output at step 7:** a line ending `571ae82..<new sha>  main -> main`. If it is rejected,
**do not pull or force-push** — paste the error and the divergence gets read first.

## 7. After the push — what to check, and what it would then prove

1. **GitHub → Actions → `check`** should show one run. **It has never run before, so a first-run
   failure is ordinary** and most likely in one of the two unverified rows in §3.
2. A green run is the **only** thing that moves `Q-G9` to PASS. Not this document, and not the
   fact that the identical commands pass locally.
3. The same push unblocks `Q-G8`'s newcomer test, because `git clone` would then give a stranger a
   working application.
4. **Nothing about the repository's visibility changes**, and nothing in this change set touches it.

---

## 8. What actually happened, 2026-12-05

### Checks run before staging

| Check | Result |
|---|---|
| Deletions in the change set | **none** |
| Binary files | **none** |
| `node_modules`, `dist`, `dist-types`, `test-results`, `playwright-report`, `*.tsbuildinfo`, snapshots, archives | **none present** |
| Secrets, API keys, tokens, `.env`, private keys | **none.** The one grep hit was the word "passwordless" in this document's own prose |
| Emails, absolute user-home paths, personal information | **none** |
| `git add -A --dry-run | grep -ci sealed` | **0** |
| Sealed file tracked? | `git ls-files` returns nothing; `git check-ignore` confirms `.gitignore:14` |
| Planted-error content leaked into any committed file | **no.** Searched for each defect's distinguishing string. The one hit, `2,860`, is the **correct** figure already taught in lesson 4 — not a leak |
| Change-set size | 179 paths, **841 KiB** |

### Two real defects found and fixed before committing

1. **Line-ending churn of my own making.** 25 of the 179 files had been written with CRLF by my
   editing tools. With `.gitattributes` set to `* -text`, Git stores bytes exactly as they are, so
   committing would have recorded a **1,089-line** diff across eight documents whose real change was
   **100 insertions**. Each file was matched to the convention of its own committed version — which
   is mixed in this repository: `12-risk-register-update.md` is committed as CRLF and the rest as LF.
   Afterwards `git diff` and `git diff --ignore-all-space` agreed exactly, which is the proof that no
   churn was left.
2. **A duplicated decision id.** `DECISION-LOG.md` assigned **`D-020`** twice — once to the NFR split
   and once to the `D-3` deferral. The second is now **`D-022`**.

### The commit

    6645708  Add the SQL Studio implementation and its acceptance record
    179 files changed, 17036 insertions(+), 4 deletions(-)

The only 4 deleted lines are the two roadmap rows and two pending-decision rows that were struck
through and superseded. **No file was deleted.**

### The CI run

[47510299814](https://github.com/TheParthi/Odyssey/actions/runs/47510299814) — **success**, 2 m 43 s,
on `ubuntu-latest`:

| Step | Real output |
|---|---|
| `npm ci` | added 109 packages, audited 118, **in 2 s** |
| `npm run typecheck` | `tsc --build --force`, passed |
| `lint:tokens` | no hard-coded visual values outside `tokens.css` |
| `lint:provenance` | `mintReal` confined; **2 permitted uses** |
| `lint:contrast` | **165 distinct pairs pass across 2 themes × 6 studios** |
| `npm test` | **15 files, 144 tests, all passed** |
| `npm run build` | built in **680 ms** |
| Budget | **initial JS 95.2 KiB gzip against 180**; on demand 289.9 KiB |
| `playwright install --with-deps chromium` | succeeded |
| `playwright test` | **202 passed, 2 skipped** |

Every number is identical to the local run. **§3's two unverified items are now verified:** PGlite
starts and executes real SQL on Linux, and `--with-deps` works on the runner.

One non-blocking annotation: GitHub is deprecating Node 20 and forcing `actions/checkout@v4` and
`actions/setup-node@v4` to run on Node 24. Bump both to `@v5` when convenient. It did not affect
this run.

### The clean-clone test that the push made possible

| Step | Real result |
|---|---|
| `git clone` into an empty directory | **2.3 s**; `apps/`, `packages/`, `e2e/`, `scripts/`, `package.json`, `package-lock.json` all present |
| `npm ci` | **6.9 s**, 109 packages, **0 vulnerabilities** |
| `npm run check` | **8.3 s**, **144 tests passed** |
| `npm run dev` | ready in **292 ms**, `http://localhost:5173/` returns **HTTP 200** |

This closed a defect in `docs/content/AUTHORING-GUIDE.md`, whose opening warning said a clone
contained no application. That was true when written and is false now; it has been replaced with the
measurements above. **`Q-G8` still needs a newcomer** — the commands are verified, the criterion is a
stranger succeeding.
