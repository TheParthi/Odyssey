# Switching accounts on

| | |
|---|---|
| **Date** | 2026-12-16 |
| **For** | The owner of this copy of Odyssey |
| **Cost** | ₹0. Stay on Firebase's **Spark** plan. Never add a billing card, and never press *Upgrade* |
| **Why it is built this way** | [`decisions/ADR-0017`](decisions/ADR-0017-accounts-firebase-authentication.md) |

Without these steps Odyssey has no accounts and makes no request to anyone. Screen names below follow
the Firebase Console as documented on this date; Google moves buttons now and then.

---

## 1. In the Firebase Console

1. Open <https://console.firebase.google.com> and choose **Create a project**. When it offers Google
   Analytics, **turn it off**.
2. On the project page, add a **Web app** (the `</>` button). Give it any name. Do **not** tick
   Firebase Hosting. It then shows a `firebaseConfig` block: keep that page open for part 2.
3. Open **Authentication**, press **Get started**, and on the **Sign-in method** tab:
   - enable **Email/Password**. Leave *Email link (passwordless sign-in)* off;
   - enable **Google**, and choose a support email when asked.
   - Leave Phone and everything else off. Text messages cost money.
4. In **Authentication → Settings → Authorized domains**, check that these are listed, and add what is
   missing:
   - `localhost` for running it on your computer;
   - the address you host it on, such as `yourname.github.io`, without `https://` or a path.
5. In **Authentication → Settings → Password policy**, set the minimum length to **8** to match the
   form.
6. In **Authentication → Settings → User actions**, leave **Email enumeration protection** on.
7. Make the emailed links open Odyssey's own page instead of Firebase's plain one. In
   **Authentication → Templates**, open any template with the pencil, press **Customize action URL**
   at the foot, and enter the address Odyssey runs at: `http://localhost:5174/` while it is only on
   your computer, the hosted address later. One setting covers every email. While it says
   `localhost`, the links open only on the computer that is running Odyssey, not on a phone. The
   default address in that box brings Firebase's page back.
   On 2026-12-16 the Console refused to save a `localhost` address ("An error occurred updating action
   URL"), for a reason not found. Leaving it is fine: Firebase's own page does the same job.

## 2. Give Odyssey the four public values

In `apps/web`, copy `.env.example` to `.env.local` and fill it from the `firebaseConfig` block:

| In `.env.local` | In `firebaseConfig` |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

These are not secrets: they name the project, and every visitor's browser receives them. Git ignores
`.env.local` all the same. Run `npm run dev`, open <http://localhost:5173/#/account>, and register.
Use `localhost`, not `127.0.0.1`, unless you also add that to the authorized domains.

If a value is missing, accounts stay off and the browser console names the missing one.

**For the hosted site**, the same four names must be set where `npm run build` runs. With
`.github/workflows/pages.yml` that means repository *variables*, passed in the `env:` of the build
step. That file has not been changed.

## 3. The admin page

It works only on the computer that runs `npm run dev`. It is not in a build, so a hosted copy has none.

1. In `apps/web/.env.development.local`, set `ODYSSEY_ADMIN_EMAIL` to your email. Git ignores that file.
   **Never write a password there or anywhere else**: you type it only in the sign-in form.
2. Create that account in Odyssey like anybody else and confirm the email. Signing in with it opens
   `#/admin`. Until the email is confirmed it has no power, because anybody can type an address.
3. In **Project settings → Service accounts**, press **Generate new private key**. Move the file into
   a folder named `.odyssey` in your user folder (`C:\Users\you\.odyssey`). Any file name works.

**Whoever holds that file controls every account.** Keep it out of this project, never paste it into a
chat or an email, and delete the key in the Console if it is ever exposed.

The page lists accounts, disables and enables them, and sends password resets. Each action is written
to `admin-log.jsonl` in the same folder. It cannot delete accounts.

### Seeing streaks and progress

People who agree to it share a short summary (`PRIVACY.md` lists what is in it). It needs the free database, once:

1. In the Console open **Firestore Database** and press **Create database**. Keep the `(default)` name,
   choose a location near you (it cannot be changed later) and start in **production mode**.
2. On the **Rules** tab replace everything with [`../firestore.rules`](../firestore.rules), and press **Publish**.
   Without these rules nothing can be shared. **Never choose test mode**: it lets anybody read everything.
3. Open the admin page and press **Refresh**.

Stay on Spark. If the Console asks for a card, stop.

## 4. Limits of the free plan

Checked on Firebase's own pages on 2026-12-16.

| | Spark plan |
|---|---|
| People using it in a month | 50,000 |
| Confirmation emails | 1,000 a day |
| Password reset emails | 150 a day |
| Summaries read, and written, in a day | 50,000 and 20,000. Opening the admin page reads one for each person sharing |

At a limit, sign-in or email stops until it resets, and the page says so. Nothing is charged, because
there is no card.

## 5. Testing without a real project

```bash
npm run test:accounts
```

This starts Firebase's Auth emulator on this computer, a development server on port 5176, and a
browser. It uses a pretend project (`demo-odyssey`), sends no email and creates no real account. The
first run downloads `firebase-tools` into npm's cache. The summaries go to a small stand-in
(`e2e-accounts/firestore-stand-in.mjs`), which does **not** test `firestore.rules` itself. The emulator's stand-in Google window loads its
styling from the internet, so that one test needs a connection.

To click through it yourself: in `e2e-accounts`, run
`npx firebase-tools@15.40.0 emulators:start --only auth --project demo-odyssey`, and set
`VITE_FIREBASE_AUTH_EMULATOR=http://127.0.0.1:9099` in `.env.local`. The emulator prints the
confirmation and reset links in its window.

## 6. If something does not work

| What you see | What to check |
|---|---|
| "This web address is not on the site's list of allowed addresses yet" | Part 1, step 4 |
| "This way of signing in is not switched on for this site yet" | Part 1, step 3 |
| "Sign-in is not set up correctly on this site" | The API key in part 2 |
| No front page with *Sign in*: the problems open straight away | One of the four values is missing, or the server was not restarted |
| No email arrives | Spam folder, then the daily limit in part 4 |
