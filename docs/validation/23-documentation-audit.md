# 23 — First-release documentation audit

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Scope** | The seventeen documentation areas required before a first release, each checked **against the code** rather than against another document |
| **Method** | For every claim: find the implementation, read it, and either confirm the claim or change the document. Where a document disagreed with the code, the **code** was taken as the fact unless the code was wrong, in which case the code was fixed and the fix is named below |
| **Result** | **17 of 17 areas covered.** 3 documents created, 11 corrected, 1 code defect found and fixed, 0 areas left without a document |

---

## 1. The areas, and the verdict on each

| # | Area | Document | Verdict |
|---|---|---|---|
| 1 | README and project overview | [`../README.md`](../README.md) | **Corrected.** Was describing a Phase 0 repository with *"Code written: None. Deliberately"* and *"Do not start implementation yet"* — false by about 24,000 lines. Replaced with the real release-candidate status, including the open gates and the missing licence |
| 2 | Installation and local development | `README.md` §Running · [`../docs/DEPLOYMENT.md`](DEPLOYMENT.md) §2 · [`content/AUTHORING-GUIDE.md`](content/AUTHORING-GUIDE.md) | **Corrected.** `npm run check` was documented as *"typecheck, 4 lints"*; it is two typechecks and **five** lints (`lint:deps:offline` was missing). Test counts updated from 551/27 files to **673/35** |
| 3 | Self-hosting | `DEPLOYMENT.md` §3 | **Confirmed.** Serving requirements, the no-rewrite-rule consequence of hash routing, `.wasm` MIME type, worker policy and sub-path hosting all match `vite.config.ts` and the router |
| 4 | Supported environment and configuration | `DEPLOYMENT.md` **§2.2, new** | **Gap closed.** Nothing stated which browsers had been tested. `playwright.config.ts` runs **Chromium only** at three viewports, so Firefox and Safari are untested and are now documented as untested. Also records the required browser capabilities, that PGlite runs **in memory** (no `dataDir`, so no OPFS or IndexedDB database), and that `ODYSSEY_BASE` is the only configuration and is build-time |
| 5 | Architecture and studio descriptions | `README.md` §Repository layout · [`16-first-release-status.md`](16-first-release-status.md) §1 · ADR-0006 | **Confirmed** against the workspace: every package named exists, and the per-studio engine table matches the imports |
| 6 | Execution engines and provenance | `16-first-release-status.md` §2 · ADR-0004, ADR-0008, ADR-0015 | **Confirmed.** `scripts/lint-provenance.mjs` enforces the claim the documents make — `mintReal` confined to `packages/engine-*`, 4 permitted uses |
| 7 | Curriculum and learning objectives | [`19-curriculum-coverage-matrix.md`](19-curriculum-coverage-matrix.md) · [`content/review-notes.md`](content/review-notes.md) | **Confirmed, and generated.** Both are produced from the live curriculum by `scripts/review-notes.mjs`, so they cannot drift from it. 37 lessons, 100 exercises, 0 reviewed |
| 8 | Project Lab | [`../docs/phase0.5/04-project-engineering-lab.md`](phase0.5/04-project-engineering-lab.md) · [`21-completion-sprint-2026-12-06.md`](21-completion-sprint-2026-12-06.md) §2 | **Corrected.** The specification read as though ten projects existed. A status banner now states that **three** are implemented, that 4–10 are not built, and that part 11 of twelve is marked `not-implementable` in the interface |
| 9 | Privacy and data handling | [`PRIVACY.md`](PRIVACY.md) | **Confirmed** key by key against `packages/persistence`, `packages/progress`, `programStore.ts`, `workStore.ts`, `browserStore.ts` and `theme.ts`. Every key the code writes is listed; no key is listed that the code does not write |
| 10 | Export and deletion | `PRIVACY.md` · `packages/persistence/src/export.ts` | **Confirmed.** Export covers progress, workspace snapshots, programs, project work and the decision journal. Deletion reports the count it deleted (`Deleted N stored items.`), which `e2e/dashboard.spec.ts` asserts |
| 11 | Backup and recovery | [`BACKUP.md`](BACKUP.md) (maintainer) · `DEPLOYMENT.md` §4 (host) · `PRIVACY.md` (learner) | **Confirmed, three audiences separated.** A host cannot back up learner progress and the document says so rather than implying a save |
| 12 | Upgrade and migration | `DEPLOYMENT.md` §4 | **Confirmed.** Upgrading is replacing static files; progress survives because it is keyed by origin. An unreadable or future-versioned record is a **named state**, which `ProgressStore.load` really does return (`unreadable`), not a silent discard |
| 13 | Security and dependency policy | [`../SECURITY.md`](../SECURITY.md) **new** · [`15-security-and-production-readiness.md`](15-security-and-production-readiness.md) · [`DEPENDENCIES.md`](DEPENDENCIES.md) | **Gap closed.** The repository had no `SECURITY.md`, so there was no answer to "where do I report this". It now states the real surface, that there is **no private channel yet** (an open owner decision), and the dependency policy. The claim *"no automated dependency scanning in CI"* was stale — CI runs `npm run check`, which includes the offline policy checks; only the **online advisory query** is manual, and that is what the documents now say |
| 14 | Accessibility limitations | [`07-accessibility-audit.md`](07-accessibility-audit.md) · [`10-accessible-equivalent-limitation.md`](10-accessible-equivalent-limitation.md) | **Confirmed.** 43 axe-core scans, `wcag2a + wcag2aa + wcag21a + wcag21aa`, nothing disabled; and the limitation that no screen-reader user has used the equivalents is stated rather than implied |
| 15 | Known limitations | [`../docs/KNOWN-LIMITATIONS.md`](KNOWN-LIMITATIONS.md) **new** | **Gap closed.** The limitations existed across six documents; a reader deciding whether to trust Odyssey had to assemble them. Now one list, with every row pointing at its source |
| 16 | Testing and verification | [`21-completion-sprint-2026-12-06.md`](21-completion-sprint-2026-12-06.md) §7 · [`24-release-candidate-verification.md`](24-release-candidate-verification.md) | **Confirmed.** Commands, exit codes, counts, skips and one **discarded** saturated run that is named rather than omitted |
| 17 | Release instructions | [`RELEASE.md`](RELEASE.md) **new** · [`../CHANGELOG.md`](../CHANGELOG.md) **new** · [`RELEASE-NOTES-v0.1.0-rc.1.md`](RELEASE-NOTES-v0.1.0-rc.1.md) **new** | **Gap closed.** There was no documented way to cut a release. The four gates are written down, including that **gate 4 — the licence — blocks any public tag** |

---

## 2. The code defect this audit found

Auditing area 9 meant reading every `localStorage` read path to check `PRIVACY.md` key by key.
Four of the five validated what they read. The fifth did not:

`apps/web/src/app/browserStore.ts` cast `JSON.parse(raw)` straight to `WorkspaceSnapshot` and to
`Breadcrumb`. That was the last instance of the finding recorded in `15-security…` §8 item 4 —
and three documents described it as open while four of the five paths had already been fixed.

**Fixed rather than re-documented**, because the honest version of the document would have been
*"one path still casts"*, and the path was nine lines of work:

| Before | After |
|---|---|
| `JSON.parse(raw) as WorkspaceSnapshot` inside a `try` | `readLocal(KEY(lessonId), decodeSnapshot)` — `lessonId`, `sql` and `savedAt` each required to be text, `sql` capped at 20,000 characters |
| `JSON.parse(raw) as Breadcrumb` inside a `try` | `readLocal(..., decodeBreadcrumb)` — both fields required to be text |

A snapshot that does not decode is reported as **absent**, never repaired and never overwritten.
With the breadcrumb still present, `load()` then returns **lost**, which is the honest answer: there
was work here and this build cannot give it back.

`apps/web/src/app/browserStore.test.ts` (new, 6 tests) plants each shape that type-checked and was
untrue — truncated JSON, wrong field types, an array, text over the cap — and asserts the store
reports absence and leaves the stored value alone. `e2e/storage-corruption.spec.ts` already planted
the same damage in a real browser.

---

## 3. Stale figures corrected across the document set

Measured on 2026-12-06 and propagated:

| Figure | Was | Is |
|---|---|---|
| Initial JS, gzip | 74.0 KiB | **74.6 KiB** (budget 180 KiB) |
| On-demand chunks, gzip | 430.6 KiB | **450.0 KiB** |
| Unit suite | 551 tests, 27 files | **679 tests, 36 files** |
| Browser suite | 673 passing | **877 passing, 14 skipped** |
| Lints in `npm run check` | four | **five** |

**Dated records were left alone.** `13-`, `17-` and the `[HISTORICAL — do not update]` blocks in
`02-` and `05-` record what a specific run on a specific day returned; editing them to today's
numbers would destroy the only evidence that the figures have moved. `08-uncommitted-change-set.md`
likewise quotes diffs, and a quoted diff is not a claim about today.

---

## 4. The licence correction pass — 2026-12-06, after `D-A`

The audit above was written while the licence was undecided, so it recorded documents that said
*"public with no `LICENSE`"* as accurate. The owner then decided `D-A`: **Odyssey is proprietary,
all rights reserved, both repositories private.** That made eleven documents wrong in a new way,
and they were corrected in the same sitting rather than left for a follow-up:

| Document | What changed |
|---|---|
| `COPYRIGHT.md` **new** | The notice: all rights reserved, © 2026 Parthiban Gunasekaran (TheParthi), and what it does *not* take away — free to the learner, the learner's own work, third-party dependency licences |
| `decisions/ADR-0016-…` **new** | The decision, the two facts established before it (public-and-unlicensed is not protection; a static app ships its code), and **what it costs** — `R10` loses its mitigation, `AC-MVP-12` no longer describes the product, `Q-G8`'s newcomer cannot have access, Pages needs a paid plan |
| `decisions/ADR-0003-…` | Status marked **partly superseded**; **body not edited**, with a note saying why a decision record is not rewritten |
| `README.md` | Licence row, non-negotiable rule 5 (*self-hostable* withdrawn, *free to the learner* kept), the hosting link, the next gate |
| `DEPLOYMENT.md` | Title, audience, §6 Pages row, §7 contributing (**no outside contributions**), §8 disclosure |
| `SECURITY.md` | Licence section, private-channel row |
| `KNOWN-LIMITATIONS.md` | §2 deployment row, §6 all three rows |
| `RELEASE.md` | §1 what a release is, §2 gate 4 (**closed**, and it no longer blocks a tag), §5, §6 — the built application is what ships, and it needs terms of use |
| `RELEASE-NOTES-v0.1.0-rc.1.md` | Status and licence sections, install section |
| `CHANGELOG.md` | Licence section replaces *blocked on the owner* |
| `docs/README.md` | Header, ADR table ×2, a `COPYRIGHT.md` row |
| `validation/05`, `16`, `22` | `G-I` marked **superseded in part by an owner decision, not passed**; `§4.5` rewritten with the costs; the publication plan's §6 and group 7 |
| `decisions/DECISION-LOG.md`, `OWNER-DECISION-REGISTER.md`, `OWNER-DECISIONS-FOR-APPROVAL.md` | The decision recorded, with the pre-decision option sheets kept **unedited** as the record of what was on the table |
| `package.json` ×15 | `"license": "UNLICENSED"` — accurate and machine-readable |

**One thing was deliberately not done:** no acceptance criterion was marked passed. `AC-MVP-12`
and the self-hosting half of `G-I` are marked *superseded by the owner's decision*, with `ADR-0016`
named, because a criterion that stops applying is not a criterion that was met.

---

## 5. What this audit does not establish

It checked that the documents match the code. It did not check that the documents are **good**, or
that a stranger can follow them — that is `Q-G8`, it needs a person who has never seen this
repository, and it is open. `DEPLOYMENT.md` says so in its own header.
