# Owner-decision register — the four policy choices engineering must not make

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Why this file exists** | The execution directive of 2026-12-06: *"Do not silently decide the four outstanding owner-only policy choices… Prepare concise recommendations and implications for each, but continue all work that does not depend on them."* |
| **Status** | **All four open. None has been decided, and no code or document in this repository assumes an answer to any of them.** |
| **What is NOT in here** | Anything engineering can decide. Reversible technical choices were taken and recorded as ADRs — most recently `ADR-0015` — rather than parked here |
| **Blocking?** | **`D-A` blocks publication-as-open-source and nothing else.** `D-B`, `D-C` and `D-D` block no engineering currently in flight |

---

## `D-A` — The licence, for code and for educational content

### The finding that makes this urgent

**The repository is public and contains no `LICENSE` file.** Verified 2026-12-06: `ls LICENSE*`
returns nothing, and no licence is declared in `package.json`.

Under the Berne Convention and GitHub's own terms, that means **all rights reserved**. Nobody may
legally copy, modify, self-host or redistribute Odyssey. Publishing a repository does not licence
it. This directly contradicts [`ADR-0003`](ADR-0003-free-open-self-hostable-model.md), which
commits the product to being *free, open and self-hostable* — a commitment the repository
currently does not honour, through omission rather than intent.

Nothing here is legal advice; this is a description of the position and the options.

### Why code and content need separate answers

They are different kinds of thing and the usual licences are built for different purposes.
A software licence applied to a curriculum answers questions nobody asked ("what is the source
code of a lesson?") and leaves the real one — *may a bootcamp teach from this?* — unclear.

| | Options | Implication |
|---|---|---|
| **Code** | **MIT** · Apache-2.0 · AGPL-3.0 | MIT is the least friction and the most common for a learning tool. Apache-2.0 adds an explicit patent grant and a NOTICE requirement. **AGPL-3.0** is the only one that stops a hosted commercial fork from keeping its changes private — relevant precisely because `ADR-0003` makes self-hosting a feature |
| **Content** | **CC BY-SA 4.0** · CC BY 4.0 · CC BY-NC 4.0 | BY-SA keeps derived curricula open, which matches the product's thesis. **CC BY-NC would make the project not open** by the usual definition and would stop a paid bootcamp using it; that may or may not be wanted, and it is a business decision |

### Recommendation

**MIT for code, CC BY-SA 4.0 for the curriculum**, stated in a `LICENSE` file, a
`LICENSE-CONTENT` file and a short paragraph in `README.md` saying which covers what. Rationale:
MIT maximises adoption of a teaching tool and matches the dependency stack already in use;
BY-SA keeps the educational work — which is the part with real cost in it — open in derivatives.

If protecting against a closed hosted fork matters more than adoption, **AGPL-3.0 for code** is
the alternative, and the trade is real: some employers forbid their staff from contributing to
AGPL projects, which would shrink the contributor pool `Q-G8` is about.

### What cannot proceed until this is answered

Nothing in engineering. But **the repository should not be promoted or submitted anywhere** while
it is unlicensed, because every visitor who reads it carefully has to conclude they may not use
it. A dependency licence audit (`ADR-0003`) also cannot be completed against an undeclared
outbound licence.

---

## `D-B` — Contributor position, and whether a CLA is required

### The choice

| Option | What it means |
|---|---|
| **No CLA, inbound = outbound** | A contribution is licensed to the project under the project's own licence. Simplest; the GitHub default; what most projects of this size do |
| **DCO** (`Signed-off-by:`) | No copyright assignment; the contributor asserts they have the right to submit. One line per commit, enforced by a bot |
| **CLA** | Contributors sign an agreement, usually assigning rights or granting a broad licence. Allows relicensing later, including commercially |

### Recommendation

**DCO, not a CLA.** It gives a defensible provenance trail for contributions at almost no cost
to the contributor, and a CLA on a project with no commercial relicensing plan is friction that
deters exactly the casual contributor `Q-G8` is designed to attract. If the project later needs
to relicense, a CLA can be introduced then — retroactively it is painful, which is the honest
cost of this recommendation and the reason it is the owner's call rather than mine.

### Coupling

**This cannot be decided before `D-A`.** "Inbound = outbound" is meaningless without an outbound
licence.

---

## `D-C` — Data retention

### What the product does today, verified

Odyssey stores progress in **`localStorage` in the learner's own browser, and nowhere else**.
There is no account, no server, no analytics, no telemetry, and no network request that carries
learner data — the engine runs in a Web Worker on the learner's machine, and `AC-MVP-25`'s export
hands the learner their own data as a file. `Q-G4` already requires the product to disclose this
and never to say "saved" unqualified.

So the honest framing: **there is no retention policy to write, because nothing is retained by
anyone but the learner.** The decision is about whether that stays true.

| Option | Implication |
|---|---|
| **Local-only, permanently** (status quo) | No GDPR data-controller duties, no privacy policy strictly required, no breach surface. Costs: no cross-device progress, no recovery after a browser clears storage, no aggregate evidence of whether the teaching works — which is the input `S15` wants |
| **Optional sync, opt-in** | Enables cross-device and recovery. Makes the project a data controller: lawful basis, privacy policy, deletion mechanism, retention period, breach process, and a server to run |
| **Anonymous aggregate telemetry only** | Would give `S15` efficacy evidence. Even anonymised, this is a promise that has to be kept precisely, and a product whose entire thesis is *honesty about what it knows* would be held to a high standard on it |

### Recommendation

**Local-only, permanently, and say so as a feature.** Write it into `README.md` and the product's
own disclosure rather than leaving it as an implementation detail that could quietly change. If
efficacy evidence is later needed for `S15`, gather it from **supervised sessions with consenting
participants** — which is what `H-6` and `Q-G8` already do — rather than by instrumenting
strangers.

If sync is ever wanted, it should be a separate, opt-in, clearly-bounded feature with its own
ADR, not an extension of this one.

---

## `D-D` — Internationalisation

### Where the product actually is

**English-only, and not structured for anything else.** Verified: every user-facing string is a
literal in a component or a curriculum file; there is no message catalogue, no locale
negotiation, and no `lang` switching. Number formatting does use `toLocaleString`, so figures
already respect the browser's locale while the surrounding sentence does not — a half-state worth
knowing about.

| Option | Cost, honestly |
|---|---|
| **English-only, stated** | Zero. The limitation is declared rather than discovered |
| **Extract strings now, translate later** | Moderate and ongoing: every string moves to a catalogue, every component takes a `t()` call, and the diff touches essentially all UI. Buys the ability to add a language without a rewrite |
| **Translate now** | Large, and it would be **wrong at this moment**: fourteen lessons are unreviewed in their original language. Translating unreviewed teaching multiplies the unreviewed surface by the number of languages |

### Recommendation

**English-only for the first release, declared in `README.md` as a known limitation, with no
extraction work yet.** The reason is sequencing rather than principle: `G-E` has not run, so the
English text is not yet known to be correct, and extracting strings is cheapest *after* the
content stabilises. Revisit immediately after `G-E` closes.

Checked while writing this, because it would have been the one thing worth doing now rather than
deferring: `<html lang="en">` **is** already set (`apps/web/index.html:2`), so assistive technology
pronounces the content correctly. That is an accessibility obligation under `AC-MVP-23` rather
than an i18n feature, and it is met.

---

## Summary

| | Decision | Recommended | Blocks | Depends on |
|---|---|---|---|---|
| **`D-A`** | Licence, code and content | MIT + CC BY-SA 4.0 | Promoting the repository; the dependency audit | — |
| **`D-B`** | Contributor position | DCO, no CLA | Accepting outside contributions | `D-A` |
| **`D-C`** | Data retention | Local-only, permanently, stated as a feature | Nothing | — |
| **`D-D`** | Internationalisation | English-only, declared; revisit after `G-E` | Nothing | `G-E` |

**One of these has a live consequence today:** the repository is public and unlicensed, which
contradicts `ADR-0003` and leaves every reader without permission to use the work. The other
three can wait for the first release without costing anything.

---

## All four decisions are closed — 2026-12-06

**`D-D`: English-only for the first release, declared.** The recommendation, accepted. No string
extraction, no catalogue, no locale negotiation; revisit when `G-E` closes. Four structural rules
that keep translation possible later — content in typed modules, no sentence assembled from
fragments, `toLocaleString` for every number, `lang` on `<html>` as the single locale point — are
recorded in [`DECISION-LOG.md`](DECISION-LOG.md). The exclusion of non-English learners is written
as a limitation, not as a roadmap item.

---

## `D-A`, `D-B` and `D-C` are decided — 2026-12-06

**`D-C`: local-only, permanently.** The recommendation, accepted. No server-side storage of
learner data ever, no telemetry or analytics, no sync and therefore no recovery. It promotes the
existing behaviour to policy without changing the architecture: `PRIVACY.md` now carries a
commitment section, `ADR-0009` records it, and a future sync would need a new ADR superseding
`ADR-0009` rather than an amendment. **`D-D` is the only decision still open.**

**Later: `D-C` was ended by the owner on 2026-12-22.** Work is saved to the account on a site built with a server:
[`ADR-0019`](ADR-0019-saved-work-on-a-server.md).

---

## `D-A` and `D-B` are decided — 2026-12-06

**`D-A`: proprietary, all rights reserved.** No open-source licence, no `LICENSE` file, both
repositories private, publication later as a built application with its own terms of use. Chosen
**against** the MIT + CC BY-SA 4.0 recommendation. **`D-B`: closed with it — no contributor
agreement.** The record, the reasoning and the costs are in
[`ADR-0016`](ADR-0016-proprietary-all-rights-reserved.md); the notice is
[`COPYRIGHT.md`](../../COPYRIGHT.md); the log entry is in
[`DECISION-LOG.md`](DECISION-LOG.md).

**What was carried out when it was approved:** `COPYRIGHT.md` and `ADR-0016` written; `ADR-0003`
marked partly superseded with its body untouched; and the open-source / self-hostable claims
corrected in `README.md`, `docs/DEPLOYMENT.md`, `SECURITY.md`, `docs/KNOWN-LIMITATIONS.md`,
`docs/RELEASE.md`, `docs/RELEASE-NOTES-v0.1.0-rc.1.md`, `CHANGELOG.md`, `docs/README.md`,
`docs/validation/05`, `16` and `22`. `package.json` and the 14 workspace manifests carry
`"license": "UNLICENSED"`.

**The appendix below is the pre-decision estimate** of what each answer would cost to carry out.
It is kept as written. For `D-A` it describes the recommendation that was **not** chosen.

---

## Appendix — what each answer costs to carry out, file by file

Added 2026-12-06, because "recommended" is not actionable without knowing what the action is.
**None of this has been done.** Each row is the complete change the answer implies; none is more
than an hour's work, and the point of writing them down is that no decision here is blocked by
the size of its consequence.

### `D-A` — if the recommendation is accepted (MIT for code, CC BY-SA 4.0 for content)

| File | Change | Who may make it |
|---|---|---|
| `LICENSE` | **New.** MIT text, copyright line with the owner's chosen name and year | Owner only — this is the legal act |
| `LICENSE-CONTENT` | **New.** CC BY-SA 4.0, scoped to `docs/content/**` and `apps/web/src/content/**` | Owner only |
| `package.json` | `"license": "MIT"` at the root, and in each workspace package | Either |
| `README.md` | A licence section naming both, and which paths each covers | Either |
| `docs/DEPLOYMENT.md` §7 | Replace the paragraph saying a contribution cannot yet be accepted on clear terms | Either |
| `SECURITY.md` | Replace the closing *“Licence”* section, which currently says the repository is all-rights-reserved | Either |
| `docs/KNOWN-LIMITATIONS.md` §6 | Remove the two licence rows; the contribution row depends on `D-B` | Either |
| `docs/RELEASE.md` §2 | Gate 4 becomes satisfiable, which is what unblocks a public tag | Either |
| `CHANGELOG.md` and `docs/RELEASE-NOTES-v0.1.0-rc.1.md` | The licence paragraph in each | Either |
| `docs/validation/20-…execution-pack.md` | Nothing. Participants are unaffected | — |
| `.github/workflows/pages.yml` | Nothing mechanical. But publishing a site from unlicensed content is the thing this decision unblocks | — |

**Two licences, not one, is itself the decision.** A single software licence over a curriculum
answers questions nobody asked; `D-A`'s body explains why. If the owner prefers one licence for
everything, that is a legitimate answer and only the file list shortens.

### `D-B` — if the recommendation is accepted (DCO, no CLA)

| File | Change |
|---|---|
| `CONTRIBUTING.md` | **New.** The DCO text, the `git commit -s` instruction and what signing asserts |
| `.github/pull_request_template.md` | **New.** One checkbox: *this contribution is signed off under the DCO* |
| `README.md` | A pointer to `CONTRIBUTING.md` |

Depends on `D-A`: there is nothing to contribute *to* under clear terms until the outbound licence
exists.

### `D-C` — if the recommendation is accepted (local-only, permanently, stated as a feature)

| File | Change |
|---|---|
| `docs/PRIVACY.md` | **Exists already**, written on the assumption of local-only because that is what the code does. If `D-C` ever went the other way, this document is the first thing that becomes false |
| `README.md` | Promote local-only from an implementation detail to a stated property |
| `ADR-00xx` | **New ADR** if sync is ever wanted. Not an amendment to this register |

This is the only one of the four where the code has already committed to an answer. Deciding it
changes no behaviour; it changes whether the behaviour is a promise.

### `D-D` — if the recommendation is accepted (English-only, declared)

| File | Change |
|---|---|
| `docs/KNOWN-LIMITATIONS.md` §3 | **Exists already** — the English-only row is written as a limitation, not as a plan. Only the wording changes if the answer is different |
| `README.md` | Optional: promote the limitation into the overview |

Nothing else. The extraction work this defers is roughly every user-facing string in the
application and is cheapest after `G-E` closes.

### What happens if all four are left open

The product still works, still passes its gate, and can still be self-hosted by the owner. What
cannot happen: promoting the repository, accepting a pull request on clear terms, or running
`.github/workflows/pages.yml` in good conscience. **`D-A` is the only one with a cost that accrues
while it waits** — every day the repository is public and unlicensed is a day someone may read it
and correctly conclude they are not allowed to use it.
