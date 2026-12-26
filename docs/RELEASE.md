# Releasing Odyssey

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Audience** | The maintainer. Nobody else can release this repository |
| **Status** | **No release has ever been made.** There are no tags, no GitHub release and no deployment. This document describes the process; it is not a record that the process ran |
| **Who runs the commands** | The owner. Every command here changes Git state or something public, and none of them is run on the owner's behalf |

---

## 1. What a release of Odyssey actually is

Odyssey is a static site, with an optional server that saves work ([`ADR-0019`](decisions/ADR-0019-saved-work-on-a-server.md), released by its own guide,
[`deploy/api/README.md`](../deploy/api/README.md)). For the site, a release is three things, and
they are independent:

| Thing | What it means | Required? |
|---|---|---|
| **A tag** | An annotated Git tag on a commit of `main`, so a version is a nameable point in history | Yes |
| **A GitHub release** | The tag, plus release notes, on the repository's Releases page. **Visible only to the owner and invited collaborators**, since the repository is private (`ADR-0016`) | Optional |
| **A deployment** | `apps/web/dist/` served from somewhere. **This is the release that reaches learners** — the repository is not published, the built application is | How the product actually ships — see [`DEPLOYMENT.md`](DEPLOYMENT.md) |

Nothing is published to npm. No package in this repository is intended for a registry.

---

## 2. Gates, in the order they actually block

A release candidate becomes a release only when all four are true. The first two are machine-checked
and currently pass; the last two are not about code.

| # | Gate | How it is checked | Today |
|---|---|---|---|
| 1 | **The gate is green** | `npm run check` exit 0, the production build inside budget, and one full Playwright run on an otherwise idle machine | **Passes** |
| 2 | **Documentation matches the implementation** | [`validation/23-documentation-audit.md`](validation/23-documentation-audit.md) | **Passes**, as audited |
| 3 | **Human validation has happened** | `G-E` for every lesson, and `H-6`, `Q-G8`, `Q-G6`, `AC-MVP-24` (i) | **OPEN.** Nothing has been reviewed by anyone outside this repository |
| 4 | **The owner's decisions are made** | **All four closed 2026-12-06.** `D-A` proprietary, all rights reserved, repositories private ([`ADR-0016`](decisions/ADR-0016-proprietary-all-rights-reserved.md)) · `D-B` no contributor agreement · `D-C` local-only ([`PRIVACY.md`](PRIVACY.md)), ended by `ADR-0019` on 2026-12-22 · `D-D` English-only, declared | **PASSES** |

**Gate 3 blocks a 1.0 and does not block an `-rc`.** A release candidate is allowed to say that
its teaching is unreviewed; a release called `0.1.0` is not, because by then people will have been
invited to use it.

**Gate 4 no longer blocks a tag.** `D-A` is decided: Odyssey is proprietary, the repositories are
private, and a tag is now an internal marker in the owner's own history rather than a public
grant. What it still blocks is **a public deployment**, which needs terms of use for the website
— see §6.

---

## 3. Version numbering

| Form | Means |
|---|---|
| `0.1.0-rc.N` | Engineering complete, human validation open. Candidate N |
| `0.1.0` | First release. Requires gates 1–4, including `G-E` for all lessons |
| `0.x` | New studios, new modules, new projects. Breaking changes to stored progress are allowed only with a migration that reports what it did |
| `1.0.0` | Not planned, and no date. It would mean the module inventory in `phase0.5/02-module-architecture.md` is complete |

The version lives in one place: `package.json`'s `version` field. The tag is that value with a
leading `v`. **It currently reads `0.1.0-dev`**, and bumping it to `0.1.0-rc.1` is part of the
release commit in §4 — it has not been changed, because changing it is a claim that a candidate
was cut.

---

## 4. The release sequence

Run from `E:\odyssey`, on `main`, with a clean working tree.

```bash
# 1. The gate, from the state that will be tagged.
npm run check
npm run build
npx playwright test                 # on an idle machine; a saturated run proves nothing

# 2. The version and the notes.
#    - bump "version" in package.json
#    - add the section to CHANGELOG.md
#    - write docs/RELEASE-NOTES-<version>.md
#    Commit those three together.

# 3. Tag it, annotated, on the commit that was tested.
git tag -a v0.1.0-rc.1 -m "Odyssey v0.1.0-rc.1 — release candidate; teaching unreviewed"
git push origin v0.1.0-rc.1

# 4. Verify what was pushed, rather than assuming it.
git ls-remote --tags origin
```

A lightweight tag is not used: an annotated tag records who tagged it and when, and a release that
cannot say when it was cut is not a release.

### If a tag was wrong

Do not delete and re-push a tag that anyone may have fetched. Cut `-rc.2`. A moved tag is the one
Git failure mode that silently gives two people different code under one name.

---

## 5. Publishing a release page

A GitHub release on a private repository is visible to the owner and invited collaborators only,
so it is a record rather than an announcement. The body is `docs/RELEASE-NOTES-<version>.md`
verbatim, and whether the audience is one person or many it must carry, in its own words:

1. that no lesson has been reviewed by a human,
2. that nothing has been measured on a mid-range device or tested outside Chromium,
3. that the work is proprietary and all rights are reserved.

A release page that omits (1) turns an honest product into a dishonest one, which is the specific
failure every honesty rule in this repository exists to prevent. **When the built application is
published to learners, the same three statements belong on the site**, not only in a release
page they will never see.

---

## 6. Deploying is a separate decision — and it is how Odyssey reaches anyone

Nothing in this document deploys anything. Under `ADR-0016` the **built application** is what gets
published, from a static host; the repository stays private. `.github/workflows/pages.yml` is
manual-dispatch only and **Pages from a private repository needs a paid plan**, so it is unlikely
to be the route.

Two things are needed before a public deployment, and neither is code:

1. **Terms of use for the website** — what a visitor may do with the hosted lessons. All rights
   reserved is the repository's position; a visitor still needs to be told what using the site
   permits. Drafted 2026-12-16 as the Terms and privacy page (`#/terms`); the owner read and approved it the same day.
2. **The honesty statements in §5 on the site itself**, because a learner reads the site and
   never the release page. They are on the same page.

---

## 7. After a release

| Do | Why |
|---|---|
| Open `CHANGELOG.md`'s next `## [Unreleased]` section | So the next change has somewhere honest to go |
| Take a snapshot | [`BACKUP.md`](BACKUP.md). A tag is not a backup: it lives in the same repository |
| Record the release in [`decisions/DECISION-LOG.md`](decisions/DECISION-LOG.md) | The log is the only place that says *why* a version was cut when it was |
