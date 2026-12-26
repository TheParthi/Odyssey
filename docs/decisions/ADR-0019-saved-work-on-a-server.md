# ADR-0019 — Work is saved to the account, on a small server

| | |
|---|---|
| **Status** | Accepted: asked for by the owner, 2026-12-22 |
| **Date** | 2026-12-26 |
| **Changes** | Ends decision `D-C` (local-only, permanently) and supersedes [`ADR-0009`](ADR-0009-persistence-boundaries.md) for a site built with a server. Point 6 of [`ADR-0017`](ADR-0017-accounts-firebase-authentication.md) no longer holds there, and the summary of [`ADR-0018`](ADR-0018-shared-progress-summary.md) is not used there |
| **Does not change** | Programs still run in the visitor's browser. No analytics. Firebase holds the sign-in only. A site built without a server behaves as before and sends no work anywhere |
| **Related** | [`PRIVACY.md`](../PRIVACY.md) · [`deploy/api/README.md`](../../deploy/api/README.md) · [`FULLSTACK-PLAN.md`](../phase2/FULLSTACK-PLAN.md) |

## Why

Work kept only in a browser is lost when its data is cleared, and does not follow a person to another device. The owner asked that everything solved is kept, that a person who returns after months continues where they stopped, and that the owner can see it.

## Decision

1. **One switch, at build time.** `VITE_API_BASE` holds the server's address. Without it the site is the local-only one of `ADR-0009`, and its texts say so.
2. **The browser stays the working copy.** Pages read and write `localStorage` as before. `apps/web/src/account/sync` carries the changes to the server a few seconds later, and brings back what other devices saved. Work continues with no connection and is sent when there is one.
3. **The server stores named values, not tables of progress.** One row for each `odyssey:` key and person, with a version number (`apps/api/src/db.ts`). A new kind of work is saved from its first day with no server change. What is not sent is listed in `sync/keys.ts`: panel sizes and other facts about one browser.
4. **Two devices are merged, not overwritten.** A save names the version it was based on. If the server has moved on, the browser merges and tries again. Ticks, tries, notes and submissions are joined. For a single text such as a draft, one copy wins and the other goes to that item's earlier copies on the server.
5. **Earlier copies.** The server keeps up to five replaced or removed copies of an item, and 8 MB of them for one person. They have no end date. "Delete everything stored" removes them too.
6. **Asked once about work already here.** Work found in a browser before its first sign-in is sent only after "It is mine, save it". After "It is not mine" it is set aside in that browser and offered to the next new person there.
7. **Signing out clears the browser**, after a last save. If that save fails, the work stays, set aside for that account.
8. **Never "saved" when it is not.** The account page says what is saved, what is waiting and what cannot be saved. The menu shows "Not saved" when work is staying in the browser.
9. **Identity comes from Firebase's signed token**, checked on the server for every request, with a confirmed email. The account's id is taken from the token and never from the request.
10. **The owner reads through the site's admin page**, which the server opens for one email address. It is stored as a fingerprint, not as the address.
11. **A backup that is put back starts a new life of the database.** Version numbers go back with it, so the server names each life (`meta.epoch`). A browser that sees another name forgets what it thought was saved and compares everything again.
12. **One small machine.** The API, PostgreSQL and the HTTPS front door run on one AWS `t4g.micro` in Sydney, with a copy of the database made every night.

## What it costs, said plainly

- **The owner now holds people's code, notes, college and mobile number**, and must protect them and delete them on request.
- **One machine, no spare.** If it stops, the site still works and saves later, but a new browser cannot load earlier work until it is back. A lost disk loses up to a day.
- **It is paid from AWS credits, about 12.50 US dollars a month.** When they end, the server stops unless it is moved. `deploy/api/README.md` says how to move it.
- **One text open on two devices at once does not merge.** The page's own copy wins and the other is in the earlier copies. Some lesson pages show a newer copy from another device only after a reload.
- **Limits:** 1 MB for one item, 16 MB and 10,000 items for one person.
- **Backups outlive a deletion** by about 37 days.
- **A deletion reaches another device when it next connects.** A draft changed there in the meantime is kept as new work; tries, notes and progress from before the deletion are not.
