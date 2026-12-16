# ADR-0003 — Free, open and self-hostable operating model — and its real cost

| | |
|---|---|
| **Status** | **Partly superseded, 2026-12-06** — accepted as written below, except that items **4 (self-hostable)** and **5 (open-source)** were reversed by the owner's decision `D-A`. See [`ADR-0016`](ADR-0016-proprietary-all-rights-reserved.md). Items 1, 2, 3, 6 and 7 stand |
| **Date** | 2026-12-03 |
| **Decided by** | Owner (hard requirement from the brief) |
| **Related** | [ADR-0002](ADR-0002-sql-studio-as-anchor.md) · [ADR-0016](ADR-0016-proprietary-all-rights-reserved.md) |

> **Nothing below this line has been edited.** A decision record that is rewritten when the
> decision changes stops being a record. `ADR-0016` carries the reversal, its reasoning and what
> it costs — including that `R10`'s main mitigation is gone and that `AC-MVP-12` no longer
> describes the product.

---

## Context

The brief requires that the complete educational experience be free, with no mandatory
subscription, no premium-only modules, no paid compiler or AI API, no advertising, no paywalled
content, no artificial execution limits created to drive a paid tier, and no proprietary
dependency that prevents self-hosting.

It also requires something that pulls in the opposite direction from naive "free" marketing:
*"Document actual infrastructure costs separately. Do not claim that hosting and computation
are cost-free."*

Those two requirements are compatible, but only if the claim is stated precisely. Most products
that call themselves free are imprecise here, and the imprecision is later discovered as a
bait-and-switch. For a product whose entire value proposition is honesty about what is really
happening, that would be the first and most damaging contradiction available to us.

---

## Decision

**Odyssey is free to the learner, open-source, and self-hostable. Infrastructure cost is
published honestly, per phase, including where it stops being near-zero.**

### What is committed

1. **Free to the learner.** No subscription, no paywalled content, no premium-only module, no
   feature withheld to create a paid tier, no advertising, no tracking for advertising.
2. **No artificial limits.** Any execution limit exists for technical or safety reasons —
   timeouts, resource caps, abuse prevention — and never to manufacture a paid upgrade. Where a
   limit exists, its real reason is stated.
3. **No mandatory paid dependency** at any tier: no commercial compiler API, no paid AI service,
   no commercial database, nothing that blocks self-hosting.
4. **Self-hostable** from the repository in one documented command, in ≤ 15 minutes, by someone
   who has not seen the code.
5. **Open-source**, with every dependency licence-audited and every copyleft obligation
   documented *before* adoption, not discovered after.
6. **Honest cost disclosure.** The real cost of running Odyssey is published per phase. We never
   claim hosting and computation are free.
7. **Precise language.** The claim is *"free to the learner"*, never *"free to run"*.

### The published cost position

| Phase | Real infrastructure cost | Why |
|---|---|---|
| **v0.1 (SQL Studio)** | **≈ $0–5 / month** | The engine runs in the learner's browser. No execution server exists. Static hosting and bandwidth only. |
| v0.2 – v0.4 | Low | Still client-side. Cost is bandwidth, plus optional progress-sync storage. |
| **v0.5+ (M02 languages)** | **Materially non-zero** | Judge0-class execution needs real CPU, memory limits and container isolation. **This is where hosting stops being near-free.** |

The pleasant strategic consequence of `ADR-0002` is that the MVP is almost free to operate
*and* delivers genuine execution. The expensive, risky infrastructure is deferred until the
product has proven it deserves to exist.

### Licensing posture

- Every dependency enters the **open-source dependency register** with version, licence,
  maintenance status and obligations, classified as *adopt directly / integrate as a library /
  fork and customise / use as architectural reference / reject*.
- **No source is copied without checking its licence.** Attribution and distribution
  obligations are honoured.
- A dependency with obligations incompatible with our distribution model is not adopted on the
  assumption it will be fine later.

**Specific item carried forward:** Judge0 is understood to be **GPL-3.0**. Self-hosting it is
unproblematic; bundling or distributing it carries copyleft obligations that must be fully
understood *before* M02 is designed. Tracked as `RQ-08`. Similarly, Python Tutor's licence
**must not be assumed permissive** — confirmed in `RQ-13` before any reuse.

---

## Consequences

### Positive
- The MVP's near-zero cost makes the free commitment genuinely sustainable for a solo
  maintainer, rather than a promise underwritten by personal expense.
- Client-side execution delivers free operation *and* a strong security posture
  simultaneously — the same architectural choice does both jobs.
- Self-hostability is the main practical mitigation for `R10` (bus factor 1): the project can
  outlive the current maintainer's attention.
- Honest cost disclosure builds the same credibility the product's execution honesty does. The
  two reinforce each other; they are the same discipline applied to different subjects.

### Negative, and accepted
- **No revenue model.** Sustainability depends on cost staying near zero and on contributors.
  This directly constrains how far M02 can scale and is an accepted limit, not an oversight.
- **M02 is cost-gated.** Multi-language execution may be limited to what can be afforded, or
  restricted to browser-executable languages. If so, we will say that openly rather than
  advertise twelve languages and ration them.
- **No paid AI tutor.** Hint and recommendation logic must be transparent and locally computed
  (FR-507). This is a genuine feature limitation relative to competitors — and a pedagogical
  advantage, since transparent recommendation logic is explainable to the learner.
- Copyleft dependencies may constrain future licensing choices. Better understood now than later.

### Neutral
- Self-hosting support adds documentation and release burden. Accepted as the price of `R10`
  mitigation.

---

## Alternatives considered

**Freemium — free learning, paid execution quota.** Rejected. Directly contradicts the brief,
and executing code *is* the product. Rationing it would gut the thesis.

**Free with advertising.** Rejected. Forbidden by the brief, and advertising requires tracking,
which contradicts the privacy stance (NFR-5xx).

**Free but hosted-only, not self-hostable.** Rejected. Forbidden by the brief, and it removes
the main mitigation for single-maintainer risk.

**Claim "100% free forever" without cost disclosure.** Rejected, and worth recording as the
most tempting of these. It is the easy marketing line, it is what most competitors say, and it
would be a lie by omission in a product whose single differentiator is refusing to fabricate
what it shows the learner. **A product that fakes its own cost story has no standing to promise
it will not fake an execution trace.**

---

## Review condition

Revisit if `RQ-08` shows M02's infrastructure cost is unsustainable. The resolution is to
narrow the module — browser-executable languages only — and state that plainly, **not** to
introduce a paid tier.
