# Four decisions — two decided, two open

> **`D-A` DECIDED 2026-12-06: Odyssey is proprietary.** All rights reserved, © 2026 Parthiban
> Gunasekaran (TheParthi). No open-source licence, no `LICENSE` file, both repositories private,
> the product to be published later as a built application with its own terms of use. The owner
> chose this **against the recommendation below**, which was MIT + CC BY-SA 4.0. The decision, its
> reasoning and what it costs are in
> [`ADR-0016`](ADR-0016-proprietary-all-rights-reserved.md); the notice is
> [`COPYRIGHT.md`](../../COPYRIGHT.md).
>
> **`D-B` CLOSED by `D-A`:** no contributor agreement — no DCO, no CLA — because there is nothing
> to contribute to on clear terms.
>
> **`D-C` DECIDED 2026-12-06: local-only, permanently** — no server storage, no telemetry, no
> sync, no recovery, stated as a commitment in [`../PRIVACY.md`](../PRIVACY.md) and recorded
> against [`ADR-0009`](ADR-0009-persistence-boundaries.md). This was the recommendation.
>
> **`D-D` DECIDED 2026-12-06: English-only for the first release, declared as a limitation.** No
> extraction work; four structural rules recorded in [`DECISION-LOG.md`](DECISION-LOG.md) keep
> translation possible later at no cost today. This was the recommendation.
>
> **All four decisions are closed.** The `D-A` and `D-B` sections below are kept **unedited** as the
> options as they stood when the choice was made. Read them as the record of a decision, not as a
> question still being asked.

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Who decides** | **You.** Each of these is a legal, policy or product-direction choice. Engineering has deliberately not taken any of them, and nothing in the repository assumes an answer |
| **What this document is** | The decision sheet. [`OWNER-DECISION-REGISTER.md`](OWNER-DECISION-REGISTER.md) is the long reasoning and the file-by-file appendix; this is the one page to read before answering |
| **What it is not** | **Legal advice. It is not, and I am not qualified to give any.** Where a choice has legal consequences they are described as what the licence text itself says, not as advice about your position. For a project you may later commercialise or accept employer-adjacent contributions into, one hour with a solicitor is worth more than this page |
| **Standing constraint** | **No `LICENSE` file has been added and none will be until you name the choice in writing.** The repository is public and therefore currently all-rights-reserved |
| **How to answer** | One line per decision is enough: *"D-A: MIT + CC BY-SA 4.0, copyright name X"*. I will then make the file changes listed and show you the diff before anything is committed |

---

## `D-A` — The licence, for code and for educational content

**Recommended: MIT for the code, CC BY-SA 4.0 for the educational content, declared separately.**

| Option | Advantages | Disadvantages |
|---|---|---|
| **MIT + CC BY-SA 4.0** *(recommended)* | MIT is the least surprising licence a developer can meet, so it removes friction from self-hosting and contribution. CC BY-SA is written **for teaching material**: it requires attribution and requires derivative lessons to stay under the same terms, which is what keeps a fork of the curriculum open | Two files and a boundary to explain. Someone may take the code commercially and give nothing back — which is what MIT means, and is a real cost, not a technicality |
| **One licence for everything (MIT, or Apache-2.0)** | Simplest to state and to audit. Apache-2.0 adds an explicit patent grant and a notice requirement | A software licence over a curriculum answers questions nobody asked and leaves the ones that matter — attribution for a lesson, share-alike on a translation — unanswered |
| **AGPL-3.0 for the code** | Strongest guarantee that a hosted fork stays open | Many companies forbid AGPL dependencies outright, so it would exclude part of the audience Odyssey is for. Also heavier than a static browser app warrants |
| **Stay unlicensed** | No decision to make today | **All rights reserved.** Nobody may legally self-host, fork or contribute. It directly contradicts `ADR-0003`, which commits the product to being free, open and self-hostable |

| | |
|---|---|
| **Legal** | A licence is a grant of rights by the copyright holder. Publishing a repository is **not** a grant; GitHub's terms give readers the right to view and fork within GitHub, nothing more. Adding a licence file is the act that makes the promise real. The content licence needs the copyright line to name whoever actually holds the copyright in the lessons |
| **Technical** | None. No code changes. `package.json` gains a `license` field, which also makes an automated dependency-licence audit of Odyssey itself possible for the first time |
| **Operational** | This is the decision that unblocks promoting the repository, accepting a pull request on clear terms, and running the Pages workflow in good conscience |
| **Affected files** | `LICENSE` *(new)* · `LICENSE-CONTENT` *(new)* · `package.json` and each workspace `package.json` · `README.md` (status table and the documentation table) · `docs/DEPLOYMENT.md` §7 · `SECURITY.md` (closing section) · `docs/KNOWN-LIMITATIONS.md` §6 · `docs/RELEASE.md` §2 gate 4 · `docs/RELEASE-NOTES-v0.1.0-rc.1.md` (licence section) · `CHANGELOG.md` |
| **Cost of delay** | **Accrues daily.** The repository is public, so every reader who checks carefully concludes they may not use the work. Anyone who forks it anyway does so without permission, which is worse for them than for you |
| **Decision needed** | The code licence, the content licence, and the **exact copyright line** — the name and year to print in both files |

---

## `D-B` — Contributor agreement

**Recommended: the Developer Certificate of Origin. No CLA.**

| Option | Advantages | Disadvantages |
|---|---|---|
| **DCO** *(recommended)* | One line in `CONTRIBUTING.md` and `git commit -s`. Gives a defensible provenance trail — the contributor asserts they have the right to submit — at nearly no cost to them. It is what most projects this size use | Does not let you relicense later without asking every contributor |
| **No agreement at all** | Zero friction | Nothing recorded about whether a contributor had the right to contribute. Fine until it is not |
| **A CLA** | Lets you relicense later, including commercially, without tracking anyone down | Real friction: a signing step before a first pull request, which measurably reduces contributions. Appropriate for a project with a commercial relicensing plan, and this one does not have one |

| | |
|---|---|
| **Legal** | A DCO is an assertion by the contributor, not a transfer of rights to you. Copyright in each contribution stays with its author, licensed to the project under the project's own licence. That is the ordinary inbound-equals-outbound arrangement |
| **Technical** | None. Optionally a CI check that commits are signed off |
| **Operational** | Introducing a CLA **later** is painful and retroactively impossible for contributions already accepted. Introducing a DCO later is easy. That asymmetry is the whole argument for choosing the DCO now |
| **Affected files** | `CONTRIBUTING.md` *(new)* · `.github/pull_request_template.md` *(new)* · `README.md` · `docs/DEPLOYMENT.md` §7 · `docs/KNOWN-LIMITATIONS.md` §6 |
| **Cost of delay** | Low while there are no outside contributors, and it becomes a problem the moment someone opens a pull request you want to accept. **Depends on `D-A`:** there is nothing to contribute to under clear terms until the outbound licence exists |
| **Decision needed** | DCO, no agreement, or a CLA |

---

## `D-C` — Data retention

**Recommended: local-only, permanently, and stated as a property of the product rather than left as an implementation detail.**

### What the code does today — observed, not proposed

This is the one decision where the implementation has already answered, so the two must be kept
apart. **Current behaviour, verified by test:**

- Everything a learner produces is in `localStorage` under keys beginning `odyssey:`, in their own
  browser. The keys are listed in [`../PRIVACY.md`](../PRIVACY.md).
- **No server, no account, no identifier, no cookie, no analytics, no telemetry, no error
  reporting.** Every `http(s)` URL in the built output was extracted and checked: four XML
  namespaces and one link to React's error documentation inside a string.
- Export writes everything to a file, including keys this version does not recognise; delete
  removes every `odyssey:` key and reports the count. Both are asserted by
  `apps/web/src/app/learnerData.test.ts`, which was written because both were previously lying.
- There is no sync and no import, so there is no retention *period* to set — nothing is retained
  anywhere Odyssey controls.

**What is not yet decided** is whether that is a *promise*. Today it is a fact about this build; a
future version could add sync without breaking any stated commitment.

| Option | Advantages | Disadvantages |
|---|---|---|
| **Local-only, permanently, stated** *(recommended)* | Matches the code. Keeps Odyssey out of data-controller obligations entirely. It is also a genuine feature for a classroom: nothing to leak, nothing to administer | No cross-device continuity and no recovery, ever. A learner who clears site data loses their work, and the product has to keep saying so |
| **Optional opt-in sync** | Cross-device and recovery | Makes the project a data controller: lawful basis, privacy policy, deletion mechanism, retention period, breach process — and a server to run and pay for |
| **Anonymous aggregate telemetry** | Would give efficacy evidence for `S15` | A product whose entire thesis is honesty about what it knows would be held to an exacting standard on any such promise. The same evidence can come from supervised sessions with consenting participants, which `H-6` and `Q-G8` already are |
| **Say nothing** | No work | The product's most reassuring property stays invisible, and could change silently |

| | |
|---|---|
| **Legal** | Local-only: you receive no personal data, so the common obligations do not arise *from the application*. A host's own server logs are a separate matter and remain theirs. Sync would reverse this completely |
| **Technical** | Nothing to build for the recommendation. Sync would need an ADR of its own, not an amendment here |
| **Operational** | Decides whether "no sync" is a limitation to apologise for or a property to publish |
| **Affected files** | `README.md` · `docs/PRIVACY.md` *(already written on the local-only assumption, because that is what the code does)* · `docs/KNOWN-LIMITATIONS.md` §3 · `docs/DEPLOYMENT.md` §4 · a new ADR **only** if sync is ever chosen |
| **Cost of delay** | Low, and bounded: the code already behaves this way. The cost is that `PRIVACY.md` currently describes behaviour rather than policy |
| **Decision needed** | Whether local-only is a **permanent commitment** or the current implementation |

---

## `D-D` — Internationalisation

**Recommended: English-only for the first release, declared as a known limitation. No extraction work yet. Revisit the moment `G-E` closes.**

| Option | Advantages | Disadvantages |
|---|---|---|
| **English-only, declared** *(recommended)* | Zero cost, and the limitation is stated rather than discovered. `<html lang="en">` is already set, so assistive technology pronounces the content correctly — that is an accessibility obligation, already met, and not an i18n feature | Excludes non-English learners, which for a free education product is a real exclusion and should be said plainly rather than framed as a roadmap item |
| **Extract strings now, translate later** | Adding a language later needs no rewrite | Moderate and ongoing: every user-facing string moves to a catalogue and the diff touches essentially all UI. Done now, it churns 37 lessons whose English **has not been reviewed yet** |
| **Translate now** | Reach | Wrong at this moment: translating unreviewed teaching multiplies the unreviewed surface by the number of languages |

| | |
|---|---|
| **Legal** | None |
| **Technical** | Every user-facing string is currently a literal in a component or a curriculum module. There is no catalogue and no locale negotiation. Numbers already use `toLocaleString`, so figures respect the browser's locale while the sentence around them does not — a half-state worth knowing about |
| **Operational** | Sequencing, not principle: extraction is cheapest after the content stabilises, and the content is not stable until `G-E` has run |
| **Affected files** | `docs/KNOWN-LIMITATIONS.md` §3 (the English-only row, already written as a limitation rather than a plan) · `README.md` if the answer changes |
| **Cost of delay** | Low. The cost of deciding it *early* is higher |
| **Decision needed** | Confirm English-only for the first release, or direct extraction work now |

---

## Summary — four lines to answer

| | Decision | Recommended | Blocks | Depends on | Cost of delay |
|---|---|---|---|---|---|
| **`D-A`** | Licence, code and content | MIT + CC BY-SA 4.0 | Publication, promotion, contributions, Pages | — | **Daily** |
| **`D-B`** | Contributor agreement | DCO, no CLA | Accepting a pull request | `D-A` | Low now, rising |
| **`D-C`** | Data retention | Local-only, permanently, stated | Nothing | — | Low |
| **`D-D`** | Internationalisation | English-only, declared | Nothing | `G-E` | Low |

**`D-A` is the only one that costs something every day it waits.** The other three can be answered
after the first release without anything breaking.
