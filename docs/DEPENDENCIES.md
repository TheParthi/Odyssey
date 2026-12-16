# Dependencies, and how they are allowed to change

Odyssey has **16 direct dependencies**, one of which ships to the learner. That number is small
on purpose, and this document is about keeping it small and keeping it honest.

## What is actually here

| | Count | Runs where |
|---|---|---|
| Runtime, shipped to the browser | 3 — `react`, `react-dom`, `@electric-sql/pglite` | The learner's device |
| Build and test | 13 | The machine of anyone who builds this |
| Transitive, locked | 149 packages with integrity hashes | Both |

`@electric-sql/pglite` is the only one a learner downloads knowingly: it is the PostgreSQL
engine, it is ~3 MiB compressed, and the opt-in panel states that before anything is fetched.

## The four rules, and why each exists

`scripts/check-deps.mjs` enforces all four. `npm run check` runs it offline; CI runs it with the
advisory check as well, weekly and on any change to a manifest.

### 1. Every direct dependency is pinned to an exact version

Not `^0.6.1`. `0.6.1`.

This is not fastidiousness. Odyssey prints an envelope beside every SQL result that names
`pglite@0.6.1`, and that string is a **claim about what executed the query**. With a caret
range, a fresh `npm install` could resolve 0.6.2 and the envelope would then name a version that
did not run. The check found exactly that: `@electric-sql/pglite` was `^0.6.1` while the engine
tag was hard-coded, so the one dependency whose version the product asserts was the one not
pinned.

### 2. The lockfile carries an integrity hash for every package

`lockfileVersion` 3 or later, and no package without an `integrity` field. Without it, npm has
nothing to compare a download against.

### 3. No dependency runs an install script unless it is named

An `install` or `postinstall` hook in a transitive package runs with the privileges of whoever
typed `npm install`. The allow-list in `check-deps.mjs` has **three** entries. `@firebase/util` and
`protobufjs` came with `firebase` (see *Recorded additions*). `fsevents`, reviewed on 2026-12-06, is macOS's file-system watcher, marked `optional` and `os: darwin`, so it does
not install on Linux or Windows at all, and its script builds the native module it exists to
provide. Anything else appearing there fails the check until someone looks at it and adds it in
the same commit.

### 4. `npm audit` reports nothing at high or critical

**High and critical fail. Moderate and below are reported and do not fail.** The threshold is
written in the script rather than inherited from a default, because it needs justifying: Odyssey
has no server, accepts no untrusted input into any dependency, and sends nothing anywhere, so a
moderate advisory in a build tool is worth knowing about and is not worth blocking a release
over. A high or critical advisory in anything reaching the browser is a different matter.

As of 2026-12-06 the audit reports **0 advisories at every severity**.

## Updating something

1. Change the exact version in the manifest that owns it. One dependency per commit.
2. `npm install`, and read the lockfile diff — not only the line you changed. A patch bump that
   moves forty transitive packages is a different change from the one you thought you made.
3. `npm run check`, `npm run build`, `node scripts/check-budget.mjs`, `npx playwright test`.
   The budget matters: a dependency that grows the initial bundle past 180 KiB gzip fails, and
   that is the intended outcome rather than an obstacle.
4. For `@electric-sql/pglite` specifically, **also** update `PGLITE_VERSION` in
   `packages/engine-sql/src/pglite-engine.ts`, and re-run the engine integration tests. The
   version appears in the reproducibility envelope beside every result; leaving it behind would
   make the product lie about what ran. There is no test that can catch a stale constant beside
   a correct dependency, which is the reason this step is written down.
5. Expect the dataset hash in the envelope to be unaffected: it is computed from the seed, not
   from the engine.

## Adding something

The bar is deliberately high, and it is a question rather than a rule: **what would it take to
not need this?** Three of the four custom lints in this repository exist because the alternative
was a dependency, and each is under 60 lines.

A new runtime dependency needs, in the commit message:

- what it does that cannot reasonably be written here;
- its size, gzipped, measured — and what that does to the 180 KiB budget;
- its licence, and whether it is compatible with whatever the content licence turns out to be
  (that decision is still the owner's — see `docs/decisions/OWNER-DECISIONS.md`);
- whether it runs an install script;
- what happens to the product if it is abandoned.

A new build dependency needs the first, the third and the fourth.

## What is not checked, and is therefore not claimed

- **No signature verification.** npm integrity hashes confirm a download matches the lockfile;
  they say nothing about who published it. Sigstore attestations exist for some packages and
  are not verified here.
- **No vendoring.** Every dependency is fetched from the registry at install time. A registry
  outage stops a build, and a registry compromise of an already-locked version is caught by the
  integrity hash while a compromise of a *new* version is not.
- **No licence scanning.** The licences were read once, by hand, on 2026-12-06. Nothing
  re-checks them on an update, so step 4 of "Updating something" is the only guard.
- **No SBOM.** `npm sbom` would produce one; nothing consumes it, so generating one would be a
  file that looks like diligence and is not.

## Recorded additions

- **2026-12-09 — `@codemirror/lang-sql` 6.10.0** (MIT, maintained by the CodeMirror project;
  approved for the owner by d-user-b1). The SQL Studio editor's grammar, PostgreSQL dialect and
  schema-aware completion (art direction Part 3, §3.3). It is shipped to the learner inside the
  SQL Studio chunk only, never the entry chunk (initial JS measured 84.2 KiB gzip after adding
  it, budget 180). Its own dependencies (`@lezer/*`, `@codemirror/state|language|autocomplete`)
  were already installed for the other editors. `check-deps` passes: pinned, locked, hashed,
  no install scripts, 0 advisories.
- **2026-12-16 — `firebase` 13.5.1** (Apache-2.0, Google; named in the owner's accounts brief,
  ADR-0017). Sign-in cannot reasonably be written here. Only `firebase/app` and `firebase/auth` are
  imported: 31.2 KiB gzip in a chunk of its own, downloaded only when somebody opens the account page
  or is signed in. Initial JS measured 100.0 KiB gzip with it, budget 180. It brings 125 locked
  packages, most for Firebase products that are not used and do not reach the built site. Two run an
  install script, both read before they were allowed: `@firebase/util` acts only when
  `FIREBASE_WEBAPP_CONFIG` is set, and `protobufjs` prints a version warning. If it were abandoned,
  accounts would stop and everything else would carry on. `firebase-tools`, for the emulator, is
  **not** a dependency: `npm run test:accounts` fetches it through npx.
