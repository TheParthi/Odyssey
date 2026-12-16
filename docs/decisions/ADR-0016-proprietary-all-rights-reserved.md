# ADR-0016 — Odyssey is proprietary: all rights reserved, repositories private

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-12-06 |
| **Decided by** | Owner, as decision `D-A`, choosing against the recommendation on the table (MIT + CC BY-SA 4.0) |
| **Supersedes** | [`ADR-0003`](ADR-0003-free-open-self-hostable-model.md) **in part** — items 4 (self-hostable) and 5 (open-source) of its commitments. Items 1, 2, 3, 6 and 7 stand |
| **Related** | [`COPYRIGHT.md`](../../COPYRIGHT.md) · `D-B` (closed by this decision) |

---

## Context

`ADR-0003` committed Odyssey to being free to the learner, **open-source** and **self-hostable**,
and recorded that as a *"hard requirement from the brief"*. The repository was made public on that
basis and has carried no `LICENSE` since, which means it has been all-rights-reserved by default
for three days while every document described it as open.

The owner was presented with four licence options, with the recommendation being MIT for the code
and CC BY-SA 4.0 for the educational content. The owner's position, in their own framing: people
should be able to **use the website**, and the **code should not be available for anyone to copy
or reuse**; a proper licence should be written when the product is finished, and the repositories
should be private.

Two facts were established before the decision rather than after:

1. **Public and unlicensed is not protection.** GitHub's terms — not the owner's grant — are what
   permit visitors to view a public repository and fork it within GitHub. Only making the
   repository private removes that.
2. **Odyssey is a static browser application.** Everything it runs is downloaded into every
   visitor's browser; minification is not protection. "Usable but not copyable" is therefore
   enforceable **legally and never technically**, and that is true of any product of this shape.

At the time of the decision both repositories had **0 forks and 0 stars**, checked against the
GitHub API rather than assumed.

---

## Decision

**Odyssey is proprietary. All rights are reserved. No licence is granted to anyone.**

1. **No open-source licence**, now or on the current plan. The absence of a `LICENSE` file is
   deliberate and is stated as such in [`COPYRIGHT.md`](../../COPYRIGHT.md), so that a reader is
   not left to infer it.
2. **Copyright line:** *© 2026 Parthiban Gunasekaran (TheParthi). All rights reserved.*
3. **Both repositories become private** — `TheParthi/Odyssey` and
   `TheParthi/odyssey-phase1-spikes`. The second holds the research record and is no less
   sensitive than the first.
4. **The product is published as a built application, not as a repository.** When Odyssey is
   complete, `apps/web/dist` is served from a static host. The instrument needed then is **terms
   of use for the website** — what a visitor may do with the hosted lessons — not a repository
   licence.
5. **Free to the learner survives intact.** `ADR-0003` items 1, 2 and 3 are unaffected: no
   subscription, no paywalled lesson, no artificial limit, no mandatory paid dependency. So does
   item 6, honest cost disclosure, and item 7, precise language.
6. **`D-B` is closed by this decision**, not deferred: there is no contributor agreement, because
   there is nothing to contribute to on clear terms. No DCO, no CLA.
7. **Visibility is the owner's action.** Changing a repository's visibility is an account
   operation, not a Git operation; nothing in this repository performs it.

---

## Consequences

### What this gains

- The implementation is no longer available for anyone to take, which is what the owner wanted.
- The licence question stops accruing cost daily. It was the only one of the four decisions that
  did.
- `D-B` disappears rather than waiting.
- A private repository can hold the sealed `H-6` material with one less thing to get wrong,
  although the seal stays in `.gitignore` regardless: a seal that depends on repository settings
  is not a seal.

### What this costs, stated rather than softened

- **`R10`, bus factor 1, loses its main mitigation.** `ADR-0003` named self-hostability as the
  way the project could outlive the maintainer's attention. It cannot now. Nothing replaces it,
  and the risk register should be read with that in mind.
- **`AC-MVP-12` and the self-hosting half of `G-I` no longer describe the product.** They required
  *a stranger to self-host from the README in ≤ 15 minutes*. That is not a criterion this product
  can meet by design any more. **It is superseded by this decision, not passed and not quietly
  dropped**, and the matrices say so with this ADR named.
- **`Q-G8`'s external half goes with it.** A newcomer authoring a unit was evidence that the
  authoring guide was sufficient for someone who had not seen the code. No such person will have
  access. The guide still matters for the owner's own future self, which is a weaker test and
  should be called one.
- **GitHub Pages from a private repository requires a paid plan.** `.github/workflows/pages.yml`
  stays manual-dispatch only and is now unlikely to be the deployment route at all.
- **CI minutes become metered.** Private repositories on the free plan get 2,000 Actions minutes a
  month; the full gate plus the browser suite is roughly ten minutes a run.
- **Dependency copyleft obligations are unchanged.** Not distributing the source does not remove
  them; a hosted application is still a distribution of what it ships. `docs/DEPENDENCIES.md`
  remains the register, and the Judge0 / GPL-3.0 item carried forward in `ADR-0003` is still
  carried forward.
- **Every document that described Odyssey as open-source or self-hostable was wrong the moment
  this was decided**, and correcting them is part of this change rather than a follow-up.

### Neutral

- The seven prepared commits are unaffected in content. What changes is where they are pushed to:
  a private remote rather than a public one.

---

## Alternatives considered

**MIT + CC BY-SA 4.0 (the recommendation).** Code frictionless to reuse, curriculum kept open by
share-alike. Rejected by the owner: it permits exactly the copying they do not want.

**Public with an all-rights-reserved notice, left public indefinitely.** Rejected in the
discussion as the worst of both: readable and forkable under GitHub's terms, while telling every
honest reader they may not use it.

**Source-available licence (view, do not use).** Not chosen. It grants nothing a private
repository does not already withhold, and it invites argument about what "view" permits.

**Make it private and write nothing down.** Rejected: `ADR-0003` and six documents would have gone
on promising an open project the owner had decided against.
