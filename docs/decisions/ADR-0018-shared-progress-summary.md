# ADR-0018 — A progress summary, shared by choice with the person who runs the site

| | |
|---|---|
| **Status** | Accepted: asked for by the owner, 2026-12-16 |
| **Changes** | Decision `D-C` and point 6 of [`ADR-0017`](ADR-0017-accounts-firebase-authentication.md): one kind of learning data may now leave the browser, and Firestore is used for it |
| **Does not change** | Code, drafts, notes, answers and runs never leave the browser. No analytics. A build without accounts sends nothing |
| **Related** | [`PRIVACY.md`](../PRIVACY.md) · [`FIREBASE-SETUP.md`](../FIREBASE-SETUP.md) · [`firestore.rules`](../../firestore.rules) |

## Why

The owner wants to see each person's streak and what they are working on. That cannot be done while progress exists only in each browser.

## Decision

1. **Asked first.** Everybody with an account is asked before anything is sent, people who already had one included. No is a full answer: nothing in the site is held back.
2. **A summary, not a copy.** `apps/web/src/share/model.ts` is the whole list: tries for each day, problems passed, the last 12 problems, the last place opened.
3. **One document for each person**, `summaries/<uid>`, holding that summary as text. The rules let a person read and write only their own, and only with a confirmed email. Everything else is refused.
4. **The admin page reads them through `admin/server.ts`** with the owner's key, on the owner's computer. No rule gives any browser the whole list.
5. **The latest answer wins everywhere.** A no replaces the summary with a dated "off", which that person's other browsers obey.
6. **Tries carry the account's id from now on**, because two people may use one browser. Older ones carry none, so the person is asked whether they are theirs, and one account only can take them.
7. **Plain REST requests.** Firestore's SDK would be a large download for one small document.

## What it costs, said plainly

- A summary comes from the person's own browser. Somebody determined could write a false one for themselves, but not for anybody else.
- Two browsers are joined by day: a day used in both keeps the larger count, not the sum.
- `firestore.rules` had not been run against a real rules engine on this date: the tests use a stand-in that applies the same ownership rule.
