# ADR-0017 — Optional accounts with Firebase Authentication; learning data stays local

| | |
|---|---|
| **Status** | Accepted for sign-in and the account page (asked for by the owner, 2026-12-16). The administrator backend is option A: see the second §*Amendment* |
| **Date** | 2026-12-16 |
| **Changes** | [`ADR-0009`](ADR-0009-persistence-boundaries.md) and decision `D-C` **in part**: "no account" and "no third-party request at runtime" now hold only for a build with no Firebase configuration, and for a visitor who never opens the account page |
| **Does not change** | Everything else in `D-C`. No learning record, code, draft, note or run leaves the browser. No analytics, no telemetry, no sync |
| **Amended** | Later on 2026-12-16, by the owner: where accounts are on, signing in is **required**. See §*Amendment*. It replaces points 2 and 3 of the decision below |
| **Related** | [`PRIVACY.md`](../PRIVACY.md) · [`FIREBASE-SETUP.md`](../FIREBASE-SETUP.md) |

---

## What the inspection found

| Question | Answer |
|---|---|
| Architecture | One static site: `apps/web` (Vite, React, TypeScript) plus `packages/*` libraries. Engines run in the browser, in workers |
| Routing | Hash routes (`apps/web/src/app/route.ts`), chosen in `App.tsx`. The server only ever sees `/` |
| Sidebar | `apps/web/src/app/Shell.tsx`, one `RailItem` per entry; Settings, Credits and theme at the foot |
| Existing sign-in or account code | None |
| Environment configuration | None at runtime. `ODYSSEY_BASE` is the only build variable |
| Hosting | Any static host. `.github/workflows/pages.yml` is written for GitHub Pages, which serves files only |
| Tests | Vitest, Playwright with axe, and the custom lints in `scripts/` |
| **Is there a trusted backend?** | **No.** No server, no function, nowhere a secret could be kept |

The last row decides the rest. Listing users, disabling them and giving someone the administrator
role need the Firebase Admin SDK, which needs a credential that must never reach a browser.

## Decision: what is built now

1. **Firebase Authentication through the official Web SDK**, for identity only: email and password,
   email confirmation, Google, password reset, sign-out, and a session that survives a reload.
2. **Optional twice over.** With no configuration there is no account page, no sidebar entry and no
   request: the site is what it was. With configuration, an account still unlocks nothing that was
   open before, and the SDK is downloaded only when somebody opens the account page or is already
   signed in on that browser.
3. **An unconfirmed email is a notice, not a locked door.** Nothing in Odyssey needs protecting from
   an unconfirmed address, and this lets the administrator sign in without confirming one. The
   future administrator server must not trust an unconfirmed address for anything.
4. **The role shown on the account page comes from the signed ID token's `admin` claim**, never from
   comparing an email address. It is a label. It gives no power, because the browser is not trusted.
5. **No "Manage Users" entry, route or page exists yet.** Without a backend it could only pretend.
6. **No Firestore, Realtime Database, Storage, Analytics or Functions.**

## Amendment, 2026-12-16: signing in is required

The owner asked that nobody sees a problem before signing in, and for a fuller sign-up and a profile.

- In a build with accounts, a visitor sees the front page, the credits and the sign-in pages
  (`account/Gate.tsx`). Everything else needs an account with a confirmed email. A build without accounts is open, as before.
- **This decides what is shown; it is not a lock.** The site is static files, so somebody determined
  could still download the problems. Nothing private is in them. A real lock would need a server.
- Sign-up also asks for education status, college, year and mobile number. These are profile answers,
  kept in the browser under the account's id (`profile/model.ts`) and never sent: Authentication has
  no field for them and there is no database. So they are asked again in another browser, and the
  owner cannot see them. The number is checked for its form only; text messages cost money.
- The emailed links can open Odyssey's own page (`account/LinkPage.tsx`) once the action URL is set.
- The SDK is still not downloaded for somebody who stays on the front page.

## Amendment, 2026-12-16: option A is built, with one email in place of a role

The owner chose A and asked for no role system: one email opens the admin page.

- `apps/web/admin/server.ts` is a part of the development server, answering `/admin-api/` on this
  computer only. It is not in a build, and it adds no dependency.
- Every request carries the person's ID token, and Google's `accounts:lookup` is asked whose it is.
  It must be the email in `ODYSSEY_ADMIN_EMAIL`, **confirmed** and not disabled. An unconfirmed
  address is refused, because anybody can register with one.
- This replaces the `admin` custom claim everywhere below and in points 3 and 4. Nothing reads it now,
  and the administrator confirms their email like everybody else.
- No password is stored. The key file stays in `.odyssey` in the owner's user folder.

## The decision the owner must make

| | A. Helper on the owner's computer | B. Free serverless host | C. Cloud Functions for Firebase |
|---|---|---|---|
| What it is | A small Node server in this repository, listening on `127.0.0.1` only | The same checks on a service such as Cloudflare Workers | Google runs the functions |
| Cost | ₹0 | ₹0 within the free plan (Workers: 100,000 requests a day, 10 ms CPU each) | Needs the **Blaze** plan, so a billing card. Breaks the ₹0 rule |
| Where Manage Users works | Only on that computer, while the helper is running | From anywhere | From anywhere |
| Where the secret key lives | One file on that computer, outside the repository | Uploaded to another company as a secret | No key file needed |
| What the internet can attack | Nothing: no public address | A public admin address, always on | A public admin address, always on |
| Work to run it | Start it when needed | Another account, deployments, key rotation. The Node Admin SDK is not made for Workers, so its calls would be rewritten by hand | Another deployment |

**Recommendation: A.** It is free, it is the smallest thing that is really secure, and there is one
administrator. If managing users from a phone matters later, the same routes can move to a host.

### What A must do, whichever host it ends on

- Verify the Firebase ID token on **every** request, with revocation checked, then require
  `admin === true` in the verified claims. Reject everything else with 401 or 403.
- Accept calls only from the configured site origins, and check the `Host` header.
- Offer exactly: list users (paged), read one user, disable, enable, send a password reset. No
  create, no delete, no role change.
- Refuse to let the administrator disable their own account. Validate every input.
- Return a fixed list of fields. Never a password hash, salt, token or key.
- Keep a small audit file beside the key: time, action, target UID, result.
- Set the `admin` claim only with a one-time command on that computer, naming a UID. There is no
  web route for it.
- Manage Users must say plainly that learning progress cannot be seen there, because it never leaves
  each learner's browser.

## Facts checked against the official pages on 2026-12-16

| Fact | Source |
|---|---|
| Authentication is free to 50,000 monthly active users | firebase.google.com/pricing |
| Spark plan email limits: 1,000 confirmations and 150 password resets a day | firebase.google.com/docs/auth/limits |
| Deploying Cloud Functions needs the Blaze plan | firebase.google.com/docs/functions/get-started |
| Outside Google's servers the Admin SDK uses a service account key, best given by `GOOGLE_APPLICATION_CREDENTIALS` | firebase.google.com/docs/admin/setup |
| Email enumeration protection is on by default for projects made since 2023-09-15 | Identity Platform documentation |
| Projects named `demo-*` work with the local emulator and touch nothing live | firebase.google.com/docs/emulator-suite |

## Central learning records

**Decided later the same day: see [`ADR-0018`](ADR-0018-shared-progress-summary.md).** What follows was true before it.

Not built and not planned here. Seeing a learner's progress from an admin page would mean uploading
it, which `D-C` forbids. That would need its own decision by the owner and its own ADR.
