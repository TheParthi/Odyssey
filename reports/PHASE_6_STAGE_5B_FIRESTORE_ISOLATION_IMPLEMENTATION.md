# Phase 6, Stage 5B: Firestore isolation, implementation and verification

Local changes only, for Stage 5B. Nothing committed, pushed or deployed. No Firebase project, console, rules or data touched.

- **Repository state:** branch `main`, HEAD `165dda1f` (unchanged). Date: 2026-12-21.

---

## 1. Files changed

| File | Change |
|---|---|
| `apps/web/src/account/config.ts` | `readSharing(env)` and `SHARING_ON`. The Firestore address is removed from the config; `database` is only a development stand-in, and is `''` otherwise. |
| `apps/web/src/share/send.ts` | Google's Firestore address now lives here (`FIRESTORE`), so builds without sharing don't carry it. Behaviour otherwise unchanged. |
| `apps/web/src/account/Gate.tsx` | When sharing is off: no "Share your progress?" page and no background senders (`KeepShared` / `KeepCleared`). The sharing pages are not built. |
| `apps/web/src/account/AccountPage.tsx` | When off: "Who sees your progress" says progress is kept in this browser, is not sent anywhere, and sharing between devices is not available. `ShareSetting` loads only when sharing is on. |
| `apps/web/src/app/Dashboard.tsx` | When off: "Delete everything" sends no request, and the text describes browser-only storage. The send module loads only when sharing is on. |
| `apps/web/src/app/StudioIndex.tsx` | Launch-page footer no longer says "you choose whether to share your progress" when off. |
| `apps/web/src/App.tsx` | The admin page exists only in development builds (`import.meta.env.DEV`). |
| `apps/web/src/admin/adminApi.ts` | `ADMIN_HERE` puts `DEV` first, so production drops the admin-server calls. |
| `deploy/headers.json` | `https://firestore.googleapis.com` removed from CSP `connect-src`. |
| `scripts/build-live.mjs` | New guards (section 6). |
| `apps/web/src/account/account.test.tsx` | 4 new unit tests (flag and config). |
| `playwright.accounts.config.ts` | Sets `VITE_PROGRESS_SHARING: 'on'` explicitly. This suite covers sharing, and its assertions are unchanged. |
| `playwright.local-only.config.ts` (new) | Accounts on, sharing off: a real production build plus the development server, against the Auth emulator |
| `e2e-local-only/local-only.spec.ts` (new) | 3 browser tests × 2 projects, recording every request |
| `e2e/tsconfig.json`, `package.json` | include the new files; `npm run test:local-only` |

`git diff --stat`: 14 tracked files, +129 / −28. New untracked: `playwright.local-only.config.ts`, `e2e-local-only/`, and this report.

**Kept untouched:**
- `share/Sharing.tsx`, `share/model.ts`, `share/choice.ts`, `share/share.test.ts`;
- `firestore.rules`, `apps/web/admin/*`;
- all localStorage data (nothing deleted).

## 2. How the flag behaves

| Build | `VITE_PROGRESS_SHARING` | Sharing |
|---|---|---|
| Production (`vite build`, `build:live`) | any value, including `on` | **OFF**. `SHARING_ON = import.meta.env.DEV && …` is the constant `false`, and each call site also checks `import.meta.env.DEV`, so the code is removed from the build. |
| Development | missing, `''`, `true`, `1`, `ON`, `' on'`, `yes` | OFF |
| Development | exactly `on` | ON (accounts suite only) |

**Production isolation doesn't depend on a missing variable:**
- **Build-time constant:** the production browser test **deliberately builds with `VITE_PROGRESS_SHARING=on` and a Firestore stand-in address**, and still sees no sharing and no Firestore request.
- **Guard in `build-live.mjs`:** it also refuses any `*SHARING*` variable in `.env.live.local`.

## 3. Local progress regression

Production and development builds, with accounts on and sharing off (`e2e-local-only`, both projects passed):
- A solved SQL problem (lc182) is recorded in `localStorage` `odyssey:attempts` as passed, under the account's uid.
- The day's streak celebration plays and closes.
- `#/progress` loads and says "this browser, on this device… Your account only signs you in". No shared-summary text.
- "Delete everything stored" reports the deletion, and makes **no network request at all** (other than static files).

**Main browser suite, accounts off** (`e2e/dashboard.spec.ts` + `e2e/boot.spec.ts`, `--workers=2`): **30 passed**. The no-accounts dashboard text is unchanged.

**Web unit tests:** `npx vitest run apps/web --maxWorkers=2`: **109 files, 1,326 tests passed**.

## 4. Authentication regression

**`e2e-local-only`, sharing off, production and development:**
- register → verification email link (emulator) → confirmed → in;
- sign out → sign in with password;
- forgotten password → reset email link → new password → signed in.

All passed. In production, Google's Auth addresses were answered by the local emulator through Playwright routing. **No real Firebase project was used.**

**Existing accounts suite** (`npm run test:accounts`, sharing explicitly on, assertions unchanged):
- **26 passed, 1 failed.** The failure was "the page asked for before signing in is the one that opens after": the development server was still on "Loading settings…" when the 30 s wait ran out. A 20-minute unit-test run was using the CPU at the same time.
- Rerun alone, 3 times: **3 of 3 passed** (22.3 s cold, then 8.5 s and 9.1 s).
- **Not covered** by the new suite: Google popup sign-in with sharing off. The existing suite covers Google popup sign-in (passed), with sharing on.

## 5. Firestore network evidence (browser)

Every request recorded with `context.on('request')`.

- **Forbidden pattern:**
  - production: `/firestore|\/documents\/|:8099|admin-api/i`;
  - development: the same without `admin-api`, because the local admin server is legitimate in development.
- **Nothing listens on the stand-in port 8099** in this suite, so any attempt would have been visible.

| Project | Journey | Requests recorded | Forbidden |
|---|---|---|---|
| production | register, verify, solve, dashboard, account page, delete everything, sign out, sign in, 6 s idle | **122** | **0** |
| development | same | **3,007** (dev server serves modules one by one) | **0** |
| production / development | password reset journey | not counted | **0** |
| production / development | `#/admin` visited while signed in | not counted | **0**. Production shows no Admin page; development does. No "Firestore" text in either. |

- The journey also confirmed real Auth calls: `accounts:signUp`, `accounts:sendOobCode` and `accounts:signInWithPassword` were present.
- **Saved evidence:** `C:\Users\gunas\AppData\Local\Temp\claude\s\743654047189\scratchpad\local-only.json` (6 of 6 expected, 0 unexpected, 0 flaky). Accounts-suite log: `C:\Users\gunas\AppData\Local\Temp\claude\s\743654047189\scratchpad\accounts-run.log`.

## 6. Production-build inspection

**`npm run build:live`** (real public web config from the ignored `.env.live.local`; output in the ignored `apps/web/dist-live`): passed.
- Final line: `build:live: 708 files, 218 MB, no source maps, no keys, no Firestore or progress sharing.`
- Initial JS 109.1 KiB gzip (budget 180).

**New guards** (each stops the build): `firestore.googleapis.com`, `/documents/summaries`, `FIRESTORE_EMULATOR`, `Share my progress`, `share your progress` (any case), `summary you shared`, `Firestore Database`, `/admin-api/`; Firestore in the CSP; any `*SHARING*` variable in the live env file.

**The guard was seen to work on real leftovers during development.** It stopped the build 3 times until each was fixed:
1. the admin API URL in `adminApi-*.js`;
2. "The summary you shared…" in `Dashboard-*.js`;
3. "you choose whether to share your progress" on the launch page, which first appeared in a manual grep.

**Manual grep of the final `dist-live`:**

| Search | Files |
|---|---|
| `firestore.googleapis` | 0 |
| `documents/summaries` | 0 |
| `share your progress` / `Share my progress` / `summary you shared` | 0 |
| `Firestore Database` / `admin-api` | 0 |
| `AskToShare` / `KeepShared` / `ShareSetting` | 0 |
| any `firestore` (case-insensitive) | 2: `licences.txt` (licence text), and `client-*.js` containing `@firebase/firestore` |

- **The `client-*.js` match** is a package name in the Firebase **app** SDK's built-in version registry. It is a label, not an endpoint or an initialisation.
- **No Firestore SDK:** there is no `firebase/firestore` import anywhere in the source.
- `adminApi-*.js` is now 306 bytes: an `askAdmin` that returns `false` and a `useAdmin` that returns `'no'`. No fetch.
- **CSP** (`deploy/headers.json`) `connect-src`: `'self' data: blob: https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://apis.google.com`. Firestore is absent.

## 7. Test results summary

| Check | Result |
|---|---|
| `tsc --noEmit -p apps/web/tsconfig.json` | pass |
| `tsc --noEmit -p e2e/tsconfig.json` | pass |
| `tsc --build` | errors only in the untracked `zz-boundary.test.ts` (unchanged, already known) |
| `npx vitest run apps/web/src/account apps/web/src/share` | 24 passed |
| `npx vitest run apps/web --maxWorkers=2` | 1,326 passed (109 files) |
| `npm run lint:tokens`, `npm run lint:timeouts` | pass |
| `npm run build:live` (with guards) | pass |
| `npx playwright test -c playwright.local-only.config.ts` | 6 passed (run 3 times while fixing the test; final 2 runs 6 of 6) |
| `npm run test:accounts` | 26 passed, 1 failed (CPU contention); that test then passed 3 of 3 alone |
| `CI=1 npx playwright test e2e/dashboard.spec.ts e2e/boot.spec.ts --workers=2` | 30 passed |
| **Not run** | full main browser suite (~2,300 tests), full repository unit run, `lint:provenance`, `lint:contrast`, `lint:deps`, `lint:sql-bank`, GitHub CI |

## 8. Remaining risks

1. **The new local-only suite isn't in GitHub CI.** It needs the Firebase emulator (`firebase-tools` through npx) and a production build, about 2.5 minutes. The existing accounts suite isn't in CI either.
2. **The production test reaches the emulator by rewriting Google's Auth addresses.** It proves the production bundle's behaviour, but not a real Firebase project or a real host. That needs the later preview deploy (Cloudflare stage).
3. **Google popup sign-in with sharing off** was not tested in a browser (email/password was).
4. **The accounts suite is timing-sensitive under CPU load:** 1 timeout, later passed 3 of 3.
5. **The guard matches text.** New sharing wording would have to be added to the guard list.
6. `ADR-0018` still describes sharing as active. A short note that it is off at launch has not been written; that's a documentation decision for you.
7. **Development `dist-live`** was produced with the real public web config. It's ignored by Git and not deployed.

---

## Stage 5C: final verification (2026-12-21)

**Scope:** nothing was reimplemented. **No product code changed in 5C.**

**One test was added:**
- File: `e2e-local-only/local-only.spec.ts`.
- What it covers: Google sign-in with sharing off.
- It runs in development only. In production the test is skipped, with the reason recorded.

Heavy suites were run **one at a time**. The only overlap was the production build, run during the unit-test run; that is 2 jobs, within the RAM rule.

### Results

| # | Check | Command | Result |
|---|---|---|---|
| 1 | Full web unit suite | `npx vitest run apps/web --maxWorkers=2` (run alone) | **109 files, 1,326 tests passed, 0 failed** |
| 2 | Full main browser suite (all of what the 8 CI shards run) | `CI=1 npx playwright test --workers=2` | **2,293 passed, 0 failed, 38 skipped, 0 flaky** (1.3 h). The 38 skips are the suite's own `test.skip`s, the same count as CI run 50670279982. |
| 3 | Sharing-off suite | `npx playwright test -c playwright.local-only.config.ts` | **7 passed, 1 skipped, 0 failed, 0 flaky** (3.1 min). The skip is production Google popup (below). |
| 4 | Accounts suite, sharing explicitly on | `npm run test:accounts` (run alone) | **27 passed, 0 failed** (5.6 min). Last time's single timeout did not recur when run without competing load. |
| 5 | Dashboard and start-up | included in #2 (`dashboard.spec.ts`, `boot.spec.ts`) | passed |
| 6 | Lints | `lint:tokens`, `lint:provenance`, `lint:timeouts`, `lint:contrast`, `lint:deps:offline`, `lint:sql-bank` | **all 6 pass** (contrast: 116 pairs; deps: pinned, locked, hashed, no blocking advisories) |
| 7 | TypeScript | `tsc --noEmit -p apps/web/tsconfig.json`; `npm run typecheck:e2e`; `npm run typecheck` | web and e2e: **pass**. `typecheck` (`tsc --build --force`): 3 errors, all in the untracked `packages/engine-dsa/src/algo/zz-boundary.test.ts` (known, preserved, not part of CI) |
| 8 | Production build safety | `npm run build:live` | **pass**: "708 files, 218 MB, no source maps, no keys, no Firestore or progress sharing"; initial JS within the 180 KiB budget |

### Authentication (sharing off)

| Flow | Production build | Development | Evidence |
|---|---|---|---|
| Register + email verification link | passed | passed | journey test (`accounts:sendOobCode`, VERIFY_EMAIL link from the emulator) |
| Email/password sign-in | passed | passed | `accounts:signInWithPassword` recorded |
| Sign-out, then sign-in again | passed | passed | journey test |
| Password reset by email link, then sign in with the new password | passed | passed | reset test |
| Google popup | **NOT TESTED** | passed | **Why not in production:** a production build opens the popup on the real `<project>.firebaseapp.com/__/auth/handler`. Testing it needs a real Firebase project; none was created or used. **Development:** used the emulator's stand-in window. Google popup with sharing on also passed in the accounts suite. |

### Firestore isolation

| Claim | Evidence | Result |
|---|---|---|
| Production can't be switched on | the production test build is **made with `VITE_PROGRESS_SHARING=on` and a Firestore stand-in address**, yet shows no prompt and sends no request; `readSharing` unit tests; `build-live` refuses `*SHARING*` variables | confirmed |
| No Firestore address in production output | grep `dist-live`: `firestore.googleapis` 0, `documents/summaries` 0, `FIRESTORE_EMULATOR` 0 | confirmed |
| No Firestore set-up | grep `getFirestore` / `initializeFirestore`: 0; no `firebase/firestore` import in source. The only "firestore" text is a package-name label in the Firebase app SDK (`client-*.js`) and `licences.txt` | confirmed |
| No sharing prompt | grep "share your progress", "Share my progress", `AskToShare`: 0; browser: the heading never appears, after sign-up or sign-in | confirmed |
| No Firestore in the CSP | `connect-src 'self' data: blob: https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://apis.google.com` | confirmed |
| Zero Firestore requests (browser) | production journey: **122 requests, 0** matching Firestore, the stand-in port or the admin server; development: 2,997 requests, 0 matching Firestore; reset, admin-page and Google tests: 0 | confirmed |
| Local progress works | solve recorded under the account in `localStorage`; streak celebration; dashboard; delete-everything with no network request; full main suite green | confirmed |

**Evidence files** (outside the repository):
- `C:\Users\gunas\AppData\Local\Temp\claude\s\743654047189\scratchpad\local-only-5c.json`
- `C:\Users\gunas\AppData\Local\Temp\claude\s\743654047189\scratchpad\full-e2e.log`
- `C:\Users\gunas\AppData\Local\Temp\claude\s\743654047189\scratchpad\accounts-5c.log`
- `C:\Users\gunas\AppData\Local\Temp\claude\s\743654047189\scratchpad\unit-5c.log`

### Defects found in 5C

None. No product fix was needed.

### Outstanding limitations

1. **Google popup in a production build:** NOT TESTED, because it needs a real Firebase project.
2. **No test against real Firebase or a real host.** In the production-build test, Google's Auth addresses were answered by the local emulator. Real-host proof belongs to the later, approved preview deploy.
3. **The sharing-off and accounts suites are not in GitHub CI**: they need the Firebase emulator.
4. **The build guard matches text,** so new sharing wording must be added to its list.
5. **The ADR-0018 note** ("sharing off at launch") has not been written.
6. **GitHub CI has not run on these changes,** because nothing is committed or pushed.

### Git (end of 5C)

- Branch `main`, HEAD `165dda1f`. Nothing committed or pushed.
- **Modified (14):**
  - `apps/web/src/App.tsx`
  - `apps/web/src/account/AccountPage.tsx`, `Gate.tsx`, `account.test.tsx`, `config.ts`
  - `apps/web/src/admin/adminApi.ts`
  - `apps/web/src/app/Dashboard.tsx`, `StudioIndex.tsx`
  - `apps/web/src/share/send.ts`
  - `deploy/headers.json`, `e2e/tsconfig.json`, `package.json`, `playwright.accounts.config.ts`, `scripts/build-live.mjs`
  - Total: 129 insertions, 28 deletions.
- **Untracked:** `e2e-local-only/`, `playwright.local-only.config.ts`, `reports/` (4 reports), plus the preserved `packages/engine-dsa/src/algo/zz-boundary.test.ts`, `quality-audit/`, `quality-audit.zip`.

**STOP: waiting for approval before any Cloudflare work.**

---

## Stage 5 closure: GitHub CI (2026-12-21)

- **Commit:** `6296c682` "feat(auth): isolate Firestore progress sharing from production"
  - 18 files: the 16 reviewed files plus the Stage 5 plan and this report.
  - Pushed to `origin/main` with a normal fast-forward (`165dda1f..6296c682`).
- **`supply-chain` run 50766550442:** success.
- **`check` run 50766550155, attempt 1:** failure. All jobs passed except **e2e (7/8)**: 289 passed, 1 failed.
  - **The test:** `lld-terminal.spec.ts:53` "Java: Main, service, repository and entity in packages".
  - **What happened:** the first Run stopped at "Java compiler: 1 error: `Member.java:6:8 duplicate class: club.entity.Member`". The program never started, so the test's wait for the terminal input ran out.
  - **Evidence:** the CI artifact page snapshot. A 5-line `Member.java` reporting an error on line 6 means the file held more text than the test typed in.
  - **Not caused by this change:**
    - Stage 5 touches no LLD, IDE or Java code.
    - CI runs the main suite with accounts off, so `SHARING_ON` and `Gate` are not involved.
    - The same test passed in the full local suite on the same code, and in CI at `165dda1f`.
  - **Likely cause, not proven:** a race between creating a new file and the test filling its editor.
  - Left as a separate, unfixed finding: outside Stage 5 scope, and no test was changed.
- **`check` run 50766550155, attempt 2** (failed jobs only rerun): **success**. e2e (7/8) passed, the `check` gate passed, and all 20 jobs are green.

**Phase 6 Stage 5: CLOSED.**
