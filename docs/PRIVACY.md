# What Odyssey stores, and what it sends

| | |
|---|---|
| **Date** | 2026-12-26. First written 2026-12-06. Accounts added 2026-12-16 ([`ADR-0017`](decisions/ADR-0017-accounts-firebase-authentication.md)), then sharing a progress summary, by choice ([`ADR-0018`](decisions/ADR-0018-shared-progress-summary.md)), then saving work to the account ([`ADR-0019`](decisions/ADR-0019-saved-work-on-a-server.md)) |
| **Audience** | A learner using Odyssey, and anyone hosting a copy for other people |
| **Status** | **Policy, as well as description.** Decision `D-C` on 2026-12-06 made local-only storage a commitment; `ADR-0018` made one exception to it, only for somebody who says yes — see §*The commitment* below. It is still not a legal privacy policy, and nobody has reviewed it as one |

---

## Two kinds of site

Odyssey is built in one of two ways, and what happens to your work depends on which one you are using.
The site's own **Terms and privacy** page always describes the one you are on.

- **With a server** (built with `VITE_API_BASE`): your work is saved to your account. Read
  §*If your site saves work to your account* below. The rest of this document does not describe that site,
  except for §*What is not stored* and what §*If you make an account* says about Google.
- **Without a server**: everything after that section applies as written.

---

## If your site saves work to your account

| What | Where it goes |
|---|---|
| Your progress, tries, code, drafts, notes, saved SQL and project work | The Odyssey server, and a copy in this browser while you are signed in |
| Your profile: college, year, mobile number and the rest | The same |
| Your name and email, and when you first and last used the site | The same, read from your sign-in |
| Your theme and last-used languages | The same |
| Panel sizes and whether you agreed to download the database engine | This browser only |

**Who can see it.** You, and the person who runs the site. Nobody else who uses Odyssey can. The server is a
computer rented from Amazon Web Services in Sydney.

**Work from before you signed in** is sent only after you say it is yours.

**Earlier copies.** When you replace or remove something, up to five earlier copies of it are kept, so a
mistake can be undone. They go when newer copies take their place, or when you delete everything. The person who runs the site can see those too.

**Signing out** saves what is left and clears your work from the browser. If it cannot be saved, it stays in the
browser, set aside for your account.

**Deleting.** *Delete everything stored*, on the Progress page, removes your work and its earlier copies from the
server at once, for every device. The names of the items stay for a while as empty rows, so that your other
devices learn to remove theirs. Something you change on another device before it hears of this is kept as new. If the server cannot be reached, nothing is deleted and the page says so.
Backups of the database are kept for about 37 days and then run out. If one had to be put back in that time,
work deleted after it was made would return, and would have to be deleted again. The account itself stays: write to the
address on the Terms and privacy page to have it removed.

**Not collected:** analytics, tracking, or which pages you open beyond the place to continue from.

| Claim | How it was checked |
|---|---|
| One person cannot read or change another's work | `apps/api/src` tests, against a real PostgreSQL engine |
| Work reaches another browser, survives clearing, is removed at sign-out, and is deleted everywhere | `e2e-saving/saving.spec.ts`, with the real server code and Firebase's local emulator |
| Work from before the first sign-in is not sent without a yes | The same suite reads every request |

---

## The short version, for a site without a server

Nothing you run, write or save while learning is sent anywhere. If you have an account **and say yes when asked**, a short summary of your progress is shared with the person who runs the site: see §*If you share your progress*. Everything it remembers is in your own browser's storage, on the device
you are using, and you can export it or delete all of it from the **Progress** page.

**A copy of Odyssey may have accounts or not.** If yours opens on a front page with *Sign in*, you need
a free account to use it, and Google's Firebase Authentication receives what an account needs:
see §*If you make an account*. If you only read the front page, nothing is sent to Google.

For your learning work that is not a promise about intent; it is a property of the build. Apart from
accounts and the summary you may choose to share, there is no network code in the application other than fetching its own files, and `docs/validation/15-security-and-production-readiness.md`
records how that was checked.

---

## The commitment

Decision `D-C`, 2026-12-06. Previously this document described behaviour; now it states policy.

**Odyssey will not collect, transmit or store your learning data anywhere but your own browser,
except the summary described in §*If you share your progress*, and only after you say yes.**

| The commitment | What it rules out |
|---|---|
| **No code, notes, drafts, answers or runs held by anyone but you** | The summary has no place for them. Without a yes, not even the summary is sent |
| **No telemetry, no analytics, no tracking** | Not even anonymous aggregate counts. The "What is running" figures on the Progress page are counted in memory and lost on reload |
| **No sync, and therefore no recovery** | Your work does not follow you to another device, and nobody can restore it for you. **Export is the only backup, and you have to run it** |
| **No third-party request at runtime**, unless you open the account page or are signed in | Otherwise nothing is fetched from anyone else after the application's own files load — no CDN, no font service, no error reporter |

**What this costs you, said plainly:** there is no cross-device continuity and no recovery. If you
clear site data, or your browser evicts it to free space, the work is gone. Odyssey tells you where
your work lives rather than implying it is safe somewhere, and it can tell the difference between
*"you have never been here"* and *"your work was here and the browser removed it"* — but it cannot
give it back.

**If this ever changes** it needs a new ADR and a new version of this document, and the change
would be announced rather than discovered. Amending this section is not the way it would happen.

**What changed on 2026-12-26.** The owner asked for work to be saved to the account. `ADR-0019` ends this commitment for a
site built with a server, and this version of the document describes both. A site without a server still keeps it.

**What changed on 2026-12-16, second.** The owner asked to see how each person is getting on, and chose to
change "progress is never sent". `ADR-0018` records it. It is asked of everybody with an account, those who already had one
included, before anything is sent.

**What changed on 2026-12-16, first.** The owner asked for accounts, then for signing in to be required where they are on. `ADR-0017` records it. Before
that date this section also said "no account"; the commitment about learning data did not move with that change.

---

## If you make an account

| What | Where it goes |
|---|---|
| Your email, the name you choose, how you sign in, when the account was made and last used | Google's Firebase Authentication, in the project of the person who runs this copy |
| Your password, if you use one | Sent to Firebase over HTTPS when you sign in. Odyssey never stores it, and the person who runs the site cannot read it |
| Your Google name, email and picture address, if you use Google | The same place. The picture is then loaded from Google when your account page opens |
| What any web request carries: your IP address, your browser type, and the version of Google's sign-in code | Google |
| Your college, year, mobile number and the rest of your profile | Without a server: this browser only, so another browser asks for them again. Never Google |
| A sign-in token | This browser, under a key beginning `firebase:`, so that you stay signed in |

**Not sent to Google, ever:** code, drafts, runs, notes, or your college and phone number. The person who
runs the site can see the list of accounts in Firebase.

### If you share your progress

After signing in you are asked once in each browser. Saying no changes nothing about how Odyssey works.

| Sent, if you say yes | Not in it |
|---|---|
| How many tries you made on each day, and the days you solved something (up to two years) | What you wrote |
| Which problems you passed | How long you took, hints used, language |
| Your last 12 problems: passed or not, and when | Every earlier try |
| The last problem or lesson you opened, and when | The other pages you open |

It goes to Google's Firestore, in the project of the person who runs this copy. Only you and they can read
it. **Stop** on the Account page: the summary is replaced by a note that says only that you said no,
and when, so that your other browsers stop too. Deleting everything on the Progress page does the same.

**Signing out** removes the token and leaves your work where it is. **Deleting everything stored**, on
the Progress page, deletes your work and any shared summary, and leaves the account. To have the account itself deleted, write
to the address on the Terms and privacy page: there is no button for it yet.

---

## What is stored, exactly

All of it under keys beginning `odyssey:` in `localStorage`, for the origin you loaded Odyssey
from.

| Key | What it holds |
|---|---|
| `odyssey:progress` | Per lesson: which exercises you attempted, whether each was right, hints revealed, predictions you locked in before running |
| `odyssey:progress-seen` | When you last opened the dashboard |
| `odyssey:project-work` | The code you write in the Project Lab, per project and milestone |
| `odyssey:project-journal` | Your written answers to the Project Lab's design decisions |
| `odyssey:workspace:<lesson>` | The SQL you saved in a lesson |
| `odyssey:breadcrumb:<lesson>` | The time of your last successful save in that lesson. It is how Odyssey tells *"you have never been here"* apart from *"your work was here and the browser removed it"*, instead of showing you an empty editor as though it were a fresh start |
| `odyssey:program:<lesson>` | The program you saved in a lesson |
| `odyssey:theme` | Light, dark or follow-the-system |
| `odyssey:engine-optin` | Whether you agreed to download the database engine |

With an account, each try in `odyssey:attempts` also holds your account's id, so that two people using one browser
are not mixed up, and `odyssey:share:<id>` holds your answer about sharing. If you sign in, Firebase's code
adds its own key beginning `firebase:`, described above.

## What is *not* stored

- **No analytics, telemetry, error reporting or crash reports.** When something fails, the
  details go to your browser's console and stay there. The "What is running" figures on the
  Progress page are counted in memory and reset when you reload the page.
- **No cookies** from Odyssey.
- **No third-party scripts**, except that Google's own sign-in window code loads from Google when you use
  the account page. The fonts are part of the download, not fetched from a font host.
- **No server logs about what you do**, from Odyssey. With a server, a fault can leave an address and a time in
  its log, never your work. Whoever hosts the files sees the requests for those
  files, the way any web server does; that is their log, not Odyssey's, and it contains no part
  of your work.

---

## What you can do about it

| | |
|---|---|
| **See it** | Progress page → *Export all my data*. One JSON file with everything above in it, including anything stored under an `odyssey:` key this version does not recognise |
| **Delete it** | Progress page → *Delete everything stored*. It reports how many items it removed. Clearing site data in your browser does the same thing |
| **Move it to another device** | You cannot. There is no sync and no import, and under `D-C` (2026-12-06) that is a **permanent commitment** rather than a missing feature. Export, then open the file yourself |

Deleting is final. Nobody can recover it for you — not the person hosting Odyssey, and not its
author — because no copy of the work exists anywhere else.

---

## If you host Odyssey for other people

**Odyssey is proprietary and no licence to host it is granted** ([`../COPYRIGHT.md`](../COPYRIGHT.md));
this section is for the owner and anyone the owner invites.

With accounts off you receive no personal data from the application. **With accounts on you hold
people's names and email addresses, and the progress of those who agreed, in your Firebase project**, and protecting them, answering deletion
requests and following the law where you are become your job. Two more things are yours to think about, and neither is something
this file can decide for you:

1. **Your own server's logs.** IP addresses in an access log are personal data in several
   jurisdictions. That is about your hosting, not about Odyssey.
2. **Shared or public computers.** Progress lives in the browser profile, so on a shared machine
   the next person using that profile sees the previous learner's work. Odyssey says on the
   dashboard that this is where the data lives; it cannot enforce a classroom's habits.

---

## How this was verified

| Claim | How it was checked | Result |
|---|---|---|
| Nothing is sent anywhere | `e2e/execution.spec.ts` cuts the network after load and runs a lesson's execution path; it still works, because there was never a request to make | Passing |
| The export really is everything | `apps/web/src/app/learnerData.test.ts` writes a key from every part of the product and asserts the export contains all of them, unrecognised keys included | Passing |
| The delete really is everything | Same test, asserting every `odyssey:` key is gone and a non-Odyssey key is untouched | Passing |
| With accounts on, a visitor who does not open the account page sends nothing to Google, no code or notes are in any request, and nobody who says no to sharing has any progress sent | `e2e-accounts/accounts.spec.ts`, against the local emulator, 2026-12-16 | Passing |
| Malformed stored data cannot break the product | `e2e/storage-corruption.spec.ts` and `packages/persistence/src/local.test.ts` | Passing |
| No third-party request at runtime | Every `http(s)` URL in `apps/web/dist` extracted and listed, 2026-12-06 | Four XML namespace identifiers (never fetched) and one link to React's own error documentation, inside an error string. No analytics host, no CDN, no font host |
| The fonts are part of the download | The built output contains the `.woff2` files; nothing references an external font service | Passing |

**What has not been checked:** nobody independent has reviewed this document or the code behind
it, and no legal review of any kind has happened. `Q-G8` and `G-E` are the open validation gates.
