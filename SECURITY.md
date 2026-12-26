# Security policy

| | |
|---|---|
| **Applies to** | This repository, `TheParthi/Odyssey`, at every commit on `main` |
| **Status** | The site is live since 2026-12-22. Learning data is held in the learner's own browser, and also on the Odyssey server when the site is built with one ([`ADR-0019`](docs/decisions/ADR-0019-saved-work-on-a-server.md)). Optional accounts (Firebase Authentication, [`ADR-0017`](docs/decisions/ADR-0017-accounts-firebase-authentication.md)) are off unless a build is configured for them |
| **Private channel** | **Not yet established.** Choosing one is still open. With the repository private (`ADR-0016`), a reporter will usually be someone the owner invited, which narrows the question rather than answering it |

## What the attack surface actually is

There are two parts. **The saving server** (`apps/api`, `deploy/api`) holds people's work, names, emails and
mobile numbers, so it matters most:

- Every request needs a Firebase sign-in token, checked before anything else of the request is read: signature,
  project and expiry. Nothing is stored for, or shown to, an account whose email is not confirmed. The person's id
  is read from the token only.
- Every query is parameterised and limited to that id. The admin routes need the administrator's email in the token.
- Only the listed site addresses may call it from a browser. Requests, sizes and counts are limited.
- PostgreSQL is not reachable from the internet, and there is no SSH: the machine is reached through AWS only.

**The site** is static files. Its surface is **the code that executes what a learner types**:

- `packages/engine-prog` — the `ody` interpreter. It is a tree-walking evaluator with **no
  `eval` and no `Function` constructor**; a learner's program cannot reach the host page.
- `packages/engine-sql` — PGlite, real PostgreSQL compiled to WebAssembly, running **in a Web
  Worker, in memory**, with no network and no filesystem mount.
- `packages/engine-git`, `engine-lld`, `engine-sysdesign`, `engine-http` — pure TypeScript over
  the learner's own input.
- `packages/persistence` — reads `localStorage`, which the learner, anything else on the origin,
  an extension or an older build can write to. **Every read path decodes and validates** rather
  than casting; a value that does not decode is reported, never repaired and never overwritten.
  This was a recorded finding and it is closed —
  [`docs/validation/15-security-and-production-readiness.md`](docs/validation/15-security-and-production-readiness.md)
  §8 item 4.

The findings already known, and where to look first, are in
[`docs/validation/15-security-and-production-readiness.md`](docs/validation/15-security-and-production-readiness.md).

## Reporting

Until a private channel exists, **open a GitHub issue** on the public repository.

If the problem would affect anyone running a hosted copy, report it **without a working
exploit** — describe the file, the path and the consequence, and say that you have a proof of
concept rather than attaching it.

There is no bug bounty, no service-level commitment and no security team. One person maintains
this repository.

## Dependency policy

Dependencies are pinned, the lockfile is checked against `package.json`, every locked package
must carry an integrity hash, and no install or postinstall script is permitted. `npm run check`
enforces all of that offline, and CI runs `npm run check` on every push and pull request. The
online advisory query (`npm run lint:deps`) is run manually. The policy is
[`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md).

## Licence

**Proprietary — all rights reserved.** © 2026 Parthiban Gunasekaran (TheParthi). There is
deliberately no `LICENSE` file; the absence is the answer. See [`COPYRIGHT.md`](COPYRIGHT.md).
Reporting a security problem in work you may not copy is a favour and is welcome.
