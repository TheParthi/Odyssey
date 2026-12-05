# `Q-G9` — the CI workflow, verified locally, and the commit-ready change set

| | |
|---|---|
| **Date** | 2026-12-05 |
| **Status** | **Ready. Nothing committed, nothing pushed.** `git status` shows the same 179 paths before and after this document. **Recount before you stage** — `git add -A --dry-run | wc -l` — because every document written since changes it; it was 175 when this file was first drafted and 179 when acceptance closed |
| **Workflow** | `.github/workflows/check.yml` |
| **Claim this does NOT make** | **CI is not green.** It has never run. It cannot run until the owner pushes, and only GitHub reporting a successful run may be called green |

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
| `scripts/` | 5 | three lints, the budget check, the warm-cache measurement |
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
