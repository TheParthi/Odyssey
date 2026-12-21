# Phase 6, Stage 5: Firestore dependency isolation plan

Report only. No source, test, rules, Firebase, build, deploy, commit or push change.

- **Repository state:** branch `main`, HEAD `165dda1f`. Untracked items preserved.
- **Date:** 2026-12-21.

Tags: **[V]** Verified in code · **[E]** Estimated · **[A]** Assumed · **[NT]** Not tested.

**Owner decision being implemented:** at launch, Firebase Authentication only. Progress stays in the browser, and cross-device sharing is off.

---

## 1. Dependency map

### How Firestore is reached [V]

- There is **no Firestore SDK** in the app:
  - no `firebase/firestore` import anywhere in `apps/web/src` or `packages/*/src`;
  - `share/send.ts` header: "Plain requests, because Firestore's SDK would be a large download".
- Firestore is reached only by plain `fetch` REST calls in **one file**: `apps/web/src/share/send.ts`:
  - `ask('GET' | 'PATCH', uid)` to `${database}/v1/projects/${projectId}/databases/(default)/documents/summaries/<uid>`, with the user's Firebase ID token;
  - `database` comes from `account/config.ts:49`, which is `https://firestore.googleapis.com` in production, or `VITE_FIRESTORE_EMULATOR` in development.

### Who calls `send.ts` [V]

| Caller | Call | When it runs |
|---|---|---|
| `share/Sharing.tsx:120` `KeepShared` | `sendSummary()`: GET, then PATCH if changed | mounted by `Gate.tsx` for every signed-in learner who said **yes**. Runs 4 s after load, after each attempt, 30 s after a lesson change, and when back online. |
| `share/Sharing.tsx:79` (consent form) and `:151` `KeepCleared` | `clearShared()` → `removeSummary()`: PATCH | when a learner says **no**. `KeepCleared` **retries on every visit until it succeeds** (`Gate.tsx:119–122`). |
| `app/Dashboard.tsx:115` | `removeSummary(uid)`: PATCH | "Delete everything" on the dashboard, when signed in |

### UI that only exists for sharing [V]

| Place | What |
|---|---|
| `account/Gate.tsx:116` | `if (choice === null) return <AskToShare …/>`: **a full-page "Share your progress?" question blocks every newly signed-in learner until answered** |
| `account/Gate.tsx:119–122` | mounts `KeepShared` / `KeepCleared` (background senders) |
| `account/AccountPage.tsx:121–127` | "Who sees your progress" section with `<ShareSetting>` |
| `app/Dashboard.tsx:346, 352, 373` | text about "a short summary is shared" and "deletes the summary you shared" |
| `admin/AdminPage.tsx` / `PersonPage.tsx` | reads summaries through the **local** `apps/web/admin/server.ts`. `DatabaseSteps` (lines 268–283) tells the admin to create Firestore. |

### Admin page status in production [V]

- `ADMIN_HERE = ACCOUNTS_ON && import.meta.env.DEV` (`admin/adminApi.ts:10`), so in production `useAdmin` never asks and the admin list never loads.
- But the `#/admin` route is still reachable when accounts are on (`App.tsx:127` checks only `ACCOUNTS_ON`). There it shows only "This page is for the administrator…" [V].
- `DatabaseSteps` is unreachable in production [V, from code flow; NT in a browser].
- Its text is still inside the shipped `AdminPage-*.js` chunk [V, found in `dist-live` and `dist`].

### Firestore elsewhere [V]

- `firestore.rules` (root).
- `deploy/headers.json` CSP `connect-src` includes `https://firestore.googleapis.com`.
- The string `firestore.googleapis.com` appears in the built `config-*.js` chunk, which is part of the **initial** page load [V, `dist/assets/config-CTD6WfDr.js`].
- `apps/web/admin/server.ts` (local admin server, not deployed) [V].

---

## 2. Local versus cloud functionality

| Feature | Storage | Needs Firestore? | Tag |
|---|---|---|---|
| Attempts, progress, streaks, revision schedule, dashboard | `localStorage` (`odyssey:attempts` and friends, `practice/model/attempts.ts:45`) | **No** | V |
| `ownTries` filtering of attempts by account (`share/choice.ts`) used by `useAttempts.ts` and `StreakFire.tsx` | localStorage only (`odyssey:share-old-tries`) | **No**, but it lives in the `share/` folder | V |
| Sign-up, sign-in (Google popup and email), verification, password reset, profile | Firebase Auth | No | V |
| Sharing choice | localStorage (`odyssey:share:<uid>`) | No (the choice itself) | V |
| Sending or deleting the summary | Firestore REST | **Yes** | V |
| Admin progress view | local admin server → Firestore | Yes, and development only | V |

**Is Firestore set up at startup?** There is no SDK to set up. Only the address string is built at startup (`config.ts`) [V].

**Do production routes cause Firestore requests?** **Yes, for any signed-in learner:**
- after a "yes": `KeepShared`;
- after a "no": `KeepCleared`, which retries every visit;
- dashboard "Delete everything".

Signed-out visitors and builds without accounts send none [V, from code paths; NT in a browser].

**Can local progress stay fully working?** Yes. Nothing in the progress pipeline reads from Firestore. The summary is computed from local attempts and only sent outward [V].

---

## 3. Recommended minimal implementation: a build-time feature flag

No dependency to remove (there is no SDK). The smallest safe approach is **one build-time constant, off unless explicitly set**, checked at the three places requests start plus the UI.

1. **`apps/web/src/account/config.ts`**
   - Add `export const SHARING_ON = ACCOUNTS_ON && import.meta.env.VITE_PROGRESS_SHARING === 'on';`.
   - Because Vite substitutes `import.meta.env` at build time, the production build drops the dead branches [A: Vite/Rolldown dead-code elimination; to be checked in the build output].
2. **`apps/web/src/account/Gate.tsx`**
   - When `!SHARING_ON`: skip `AskToShare`, `KeepShared` and `KeepCleared`, and render `children` straight away.
   - Leaves `useChoice` unused, or guards it.
3. **`apps/web/src/account/AccountPage.tsx`**
   - When `!SHARING_ON`: replace `<ShareSetting>` with a plain statement, for example "Your progress stays in this browser on this device. Sharing it across devices is not available."
4. **`apps/web/src/app/Dashboard.tsx`**
   - When `!SHARING_ON`: do not call `removeSummary`, and drop the "summary you shared" sentences (lines 346, 352, 373).
5. **`apps/web/src/account/config.ts`**
   - When sharing is off, do not build the Firestore address, so the string `firestore.googleapis.com` leaves the bundle.
   - `database` becomes optional, or `''`, which `send.ts` never reaches.
6. **`deploy/headers.json`**
   - Remove `https://firestore.googleapis.com` from `connect-src`.
   - The browser then blocks any accidental call: defence in depth.
   - Needs a check that the local accounts tests, which run against emulators on `127.0.0.1`, do not rely on it [NT].
7. **`App.tsx:127`**
   - Optional: `isAdmin` also requires `import.meta.env.DEV`, so the admin chunk, and its Firestore setup text, are never reachable in production.
8. **`scripts/build-live.mjs`**
   - Add a guard: stop if any file in `dist-live` contains `firestore.googleapis.com`, `/documents/summaries` or "Share your progress?".

**Left unchanged on purpose:**
- `share/send.ts`, `share/model.ts`, `share/choice.ts`, `share.test.ts`, `firestore.rules` and `apps/web/admin/*`. They stay available for development and a later opt-in.
- Existing localStorage data (`odyssey:share:*`, attempts) is **not deleted**.

**Size estimate:** about 30–60 changed lines across 4–6 files, plus one test file and one build guard [E].

---

## 4. Regression risks

| Risk | Why | Mitigation |
|---|---|---|
| Learners skip the sharing question and land straight in the app | intended | e2e check |
| `ownTries` behaviour changes | The "old tries are mine" choice (`old`) is set only by the sharing form. With no form, attempts made before sign-in that have no `by` are counted only if no one has claimed them (`choice.ts` `ownTries`). That is today's behaviour for anyone who never answered [V]. | Keep unchanged. A test verifies the dashboard counts the same before and after sign-in [NT]. |
| Existing accounts e2e suite assumes the question | `e2e-accounts/accounts.spec.ts:47–57` `answer()` expects "Share your progress?", and lines 571–679 test summaries | run that suite with `VITE_PROGRESS_SHARING=on` (unchanged coverage), and add one "sharing off" test [NT: how its config passes env not yet checked] |
| Main e2e suite | runs with accounts off, so no change expected | full run [A] |
| CSP change breaks development | development accounts use emulators | run `npm run test:accounts` [NT] |
| A flag mistake sends requests anyway | — | build guard (item 8) plus request-count test |
| Leftover choice data | a stored `on: true` choice from development is ignored when off | no action |

---

## 5. Test plan

1. **Unit:** `readAccountsSetting` / `SHARING_ON` gives false by default and true only when `'on'` is set with all four auth values.
2. **Unit:** `Gate` renders children with no `AskToShare` when off, and `AccountPage` shows the unavailable text.
3. **Accounts e2e (emulator), sharing off:**
   - Record every request with `page.on('request')`.
   - Steps: sign up → verify → finish profile → pass a problem → open the dashboard → Delete everything → sign out and in.
   - Expect **0 requests** whose URL contains `firestore` or `/documents/`, and no "Share your progress?" heading.
4. **Accounts e2e, sharing on:** the existing suite unchanged and passing.
5. **Main CI** (`check.yml`): unchanged and green.
6. **Build guard:** `npm run build:live` passes, and the guard fails if a test string is planted (then reverted).
7. **Manual on the preview deploy (later stage):**
   - DevTools Network filter `firestore` stays empty through the same steps.
   - The CSP header lacks `firestore.googleapis.com`.

---

## 6. Acceptance criteria: zero Firestore access in production

1. `dist-live` contains no `firestore.googleapis.com` and no `/documents/summaries` (grep = 0).
2. The production CSP `connect-src` does not list `firestore.googleapis.com`.
3. The sharing-off e2e test records 0 Firestore requests across the full signed-in journey.
4. No "Share your progress?" page; the Account page states that sharing is unavailable; the dashboard text mentions no shared summary.
5. Sign-in (Google popup and email/password), verification and password reset still work (accounts e2e).
6. Local progress, streaks, revision and dashboard counts are the same as before (existing suites green).
7. The `#/admin` route shows no Firestore setup instructions in production (preferably not reachable at all).
8. Existing localStorage data is untouched.

---

## 7. Affected files (when approved)

| File | Change |
|---|---|
| `apps/web/src/account/config.ts` | `SHARING_ON`; no Firestore address when off |
| `apps/web/src/account/Gate.tsx` | skip ask and senders when off |
| `apps/web/src/account/AccountPage.tsx` | unavailable text when off |
| `apps/web/src/app/Dashboard.tsx` | no `removeSummary`; text when off |
| `apps/web/src/App.tsx` | optional: admin route only in development |
| `deploy/headers.json` | drop Firestore from `connect-src` |
| `scripts/build-live.mjs` | Firestore and sharing guard |
| `apps/web/.env.example` | document `VITE_PROGRESS_SHARING` (default off) |
| new test(s) plus accounts-suite env | coverage above |
| `docs/` (ADR note) | record that ADR-0018 sharing is off at launch |

**STOP: waiting for approval.**
