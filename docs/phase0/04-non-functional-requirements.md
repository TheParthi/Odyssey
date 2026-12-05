# 04 — Non-Functional Requirements

Phase 0 · Odyssey · 2026-12-03

Targets are stated as numbers so they can be tested. Where a number is currently a reasoned
estimate rather than a measured one, it is marked `[UNVALIDATED]` and must be confirmed or
revised in Phase 1 — an unvalidated target presented as a commitment is just a wish.

---

## NFR-1xx · Performance

| ID | Requirement | Target | Status |
|---|---|---|---|
| NFR-101 | Time to interactive on first visit, mid-range laptop, broadband | ≤ 5 s | `[UNVALIDATED]` `RQ-01` |
| NFR-102 | Time to interactive on repeat visit (assets cached) | ≤ 1.5 s | `[UNVALIDATED]` |
| NFR-103 | Engine ready (database booted and queryable) from page load | ≤ 3 s | `[UNVALIDATED]` `RQ-01` |
| NFR-104 | Total initial download, compressed | ≤ 8 MB | `[UNVALIDATED]` `RQ-01` |
| NFR-105 | Execution latency for a curriculum-scale query (≤ 10k rows) | ≤ 200 ms | `[UNVALIDATED]` |
| NFR-106 | Pipeline visualisation render after execution | ≤ 300 ms | `[UNVALIDATED]` |
| NFR-107 | Visualisation interaction (step, scrub) frame rate | ≥ 50 fps | `[RECOMMENDED]` |
| NFR-108 | The UI shall remain responsive during query execution (no frozen tab) | No main-thread block > 50 ms | `[CONFIRMED]` |
| NFR-109 | Result grid shall remain usable at 100k returned rows via virtualisation | No crash, scroll stays smooth | `[CONFIRMED]` |

> `[FORWARD POINTER — added 2026-12-05, table above unaltered]` `NFR-101` was split by
> [ADR-0010](../decisions/ADR-0010-low-bandwidth-delivery.md) §5. `NFR-102` and `NFR-103` were
> revised by [ADR-0007](../decisions/ADR-0007-sql-execution-engine.md) §5 once the engine was
> chosen, and the revisions and the measurements that forced them are recorded there. The rows
> above are kept as written so the movement stays visible.

`[CONSTRAINT]` **The WASM payload is the main performance risk and it is in tension with the
engine choice.** A full PostgreSQL build in WebAssembly is in the multi-megabyte range, which
is the single largest threat to NFR-101/104 — and P1 Aarav, on a mid-range laptop and a weak
connection, is exactly the persona who suffers. SQLite via sql.js is roughly an order of
magnitude smaller but supports a narrower curriculum (notably weaker window functions, no
real `EXPLAIN ANALYZE` of comparable richness). **This trade-off is the most consequential
open decision in the MVP** and is `RQ-01`. Mitigations to evaluate: lazy-load the engine only
when the learner reaches an executable step; stream and cache the WASM; show real content
while the engine boots in the background.

---

## NFR-2xx · Honesty & correctness

These are unusual as non-functional requirements. They are here because they are the product's
actual value proposition, and because they are measurable. **If these fail, nothing else matters.**

| ID | Requirement | Status |
|---|---|---|
| NFR-201 | No displayed result, plan, metric or trace shall ever be fabricated, precomputed-and-presented-as-live, or simulated while implying it is real. | `[CONFIRMED]` |
| NFR-202 | A curated teaching animation and a trace of the learner's own execution shall be visually and textually distinguishable at all times, with no possibility of confusing one for the other. | `[CONFIRMED]` |
| NFR-203 | A derived logical pipeline shall never be presented as the engine's physical execution plan. | `[CONFIRMED]` |
| NFR-204 | Estimated plan costs shall be distinguished from measured execution metrics. | `[CONFIRMED]` |
| NFR-205 | Any modelled or simulated behaviour shall be labelled as modelled, with its assumptions stated and reachable in one action. | `[CONFIRMED]` |
| NFR-206 | Exercise validation shall compare real executed results, never the text of the query. | `[CONFIRMED]` |
| NFR-207 | Every visualised stage shall be reconcilable against engine output by an automated test. Discrepancy is a release-blocking defect, not a cosmetic bug. | `[CONFIRMED]` |
| NFR-208 | Where the system cannot determine something truthfully, it shall say so rather than present a plausible guess. | `[CONFIRMED]` |

**Verification method for NFR-207:** a test suite that runs a corpus of queries, captures the
visualised stage row sets, and asserts them against independently executed engine output.
This suite is a Phase 5/6 deliverable and is the primary defence of the product thesis.

---

## NFR-3xx · Security

`[CONSTRAINT]` The MVP's security posture is unusually strong **as a free consequence of the
architecture**: the SQL engine runs in the learner's own browser, inside the browser's existing
sandbox. There is no server-side execution, so there is no untrusted-code-execution surface,
no multi-tenant isolation problem, and no abuse vector worth exploiting. This is a major and
underappreciated argument for `ADR-0002`.

| ID | Requirement | Status |
|---|---|---|
| NFR-301 | Learner-authored code shall never execute in the application's server process. | `[CONFIRMED]` |
| NFR-302 | Learner SQL shall not be able to reach any application database, host filesystem or network resource. | `[CONFIRMED]` — satisfied by client-side execution |
| NFR-303 | The learner's database shall be isolated to the learner's own browser origin and storage. | `[CONFIRMED]` |
| NFR-304 | The application shall apply a restrictive Content Security Policy. | `[RECOMMENDED]` |
| NFR-305 | Any future server-side execution (M02) shall use container isolation with enforced CPU, memory, process, filesystem and network limits, and shall not be exposed directly to the public internet. | `[CONFIRMED]` — post-MVP |
| NFR-306 | A documented threat model shall exist before any server-side execution ships. | `[CONFIRMED]` — Phase 2 deliverable, gates M02 |
| NFR-307 | Dependencies shall be scanned for known vulnerabilities in CI. | `[RECOMMENDED]` |
| NFR-308 | No secret, key or credential shall be present in the client bundle or repository. | `[CONFIRMED]` |

**Deferred threat model (recorded now so it is not forgotten):** when M02 introduces
Judge0-class execution, the threat model must cover sandbox escape, resource exhaustion /
denial of service, cryptomining abuse, outbound network abuse from workers, data exfiltration
between submissions, and worker-reuse contamination. None of these apply to the MVP.

---

## NFR-4xx · Accessibility

| ID | Requirement | Target | Status |
|---|---|---|---|
| NFR-401 | Non-visualisation UI shall meet WCAG 2.1 Level AA | AA | `[CONFIRMED]` |
| NFR-402 | All functionality including query execution shall be reachable by keyboard alone | Full | `[CONFIRMED]` |
| NFR-403 | Information shall never be conveyed by colour alone | — | `[CONFIRMED]` |
| NFR-404 | Text contrast | ≥ 4.5:1 | `[CONFIRMED]` |
| NFR-405 | The product shall be usable in both light and dark themes | Both | `[RECOMMENDED]` |
| NFR-406 | Visualisation content shall have an equivalent accessible representation (the stage row data as a navigable table) | Equivalent, not identical | `[RECOMMENDED]` `RQ-06` |
| NFR-407 | Motion shall respect `prefers-reduced-motion`; no animation shall be required to obtain information | — | `[CONFIRMED]` |
| NFR-408 | Visualisations shall be legible at projector scale and at 200% zoom | — | `[CONFIRMED]` |

`[OPEN]` **Honest statement of difficulty:** a genuinely equivalent non-visual experience of a
*visual* execution pipeline is hard, and claiming WCAG AA for an animated canvas without
having solved it would be a false claim. Our position: the **underlying data** is the real
content and the animation is one rendering of it, so exposing that data as a semantic,
navigable table is an honest equivalent. This must be validated with a screen-reader user,
not asserted by us. `RQ-06`.

---

## NFR-5xx · Privacy

| ID | Requirement | Status |
|---|---|---|
| NFR-501 | The product shall be fully usable without an account and without providing any personal data. | `[RECOMMENDED]` |
| NFR-502 | Learner progress and queries shall be stored locally by default and shall not be transmitted. | `[RECOMMENDED]` |
| NFR-503 | No third-party tracking or advertising scripts shall be included. | `[CONFIRMED]` |
| NFR-504 | Any analytics shall be aggregate, privacy-preserving, documented, and shall not capture query content. | `[OPEN]` `RQ-09` |
| NFR-505 | The learner shall be able to export and to permanently delete all their data. | `[CONFIRMED]` |

`[CONSTRAINT]` NFR-502 and NFR-504 are in direct tension with the success metrics in document
01 §8, which require behavioural data. We will not resolve this by quietly collecting data.
`RQ-09` must choose explicitly between aggregate opt-in telemetry, no telemetry plus
small-scale moderated user testing, or revised metrics.

---

## NFR-6xx · Compatibility

| ID | Requirement | Target | Status |
|---|---|---|---|
| NFR-601 | Browser support | Current and previous major Chrome, Edge, Firefox, Safari | `[RECOMMENDED]` |
| NFR-602 | Required platform capability | WebAssembly + IndexedDB | `[CONSTRAINT]` |
| NFR-603 | Behaviour where requirements are unmet | Clear explanatory message, never a blank page | `[CONFIRMED]` |
| NFR-604 | Minimum viable viewport | 1024 px for the full split workspace | `[RECOMMENDED]` |
| NFR-605 | Small screens (< 768 px) | Reading and lessons supported; full workspace may be reduced, with that limitation stated | `[RECOMMENDED]` |
| NFR-606 | The product shall work offline after first load | `[RECOMMENDED]` |

`[OPEN]` Safari and mobile Safari carry the highest risk for WASM-heavy workloads and storage
quotas. Must be tested on real devices, not assumed. Folded into `RQ-01`.

---

## NFR-7xx · Maintainability, cost & operations

| ID | Requirement | Status |
|---|---|---|
| NFR-701 | The codebase shall use static typing throughout. | `[CONFIRMED]` |
| NFR-702 | Module boundaries shall be explicit, with documented contracts between engines. | `[CONFIRMED]` |
| NFR-703 | Curriculum content shall be editable without touching application code. | `[CONFIRMED]` — FR-410 |
| NFR-704 | The architecture shall start as a modular monolith; distributed services require documented justification. | `[CONFIRMED]` |
| NFR-705 | A new contributor shall be able to run the project locally in ≤ 15 minutes from the README. | `[CONFIRMED]` |
| NFR-706 | MVP running cost | ≤ $5/month `[CONFIRMED]` |
| NFR-707 | No mandatory paid dependency at any tier | 0 `[CONFIRMED]` |
| NFR-708 | Real infrastructure cost shall be documented per phase, including the non-zero cost of M02. | `[CONFIRMED]` |
| NFR-709 | Every dependency shall be licence-audited before adoption; copyleft obligations shall be documented, not discovered later. | `[CONFIRMED]` |
| NFR-710 | Automated tests shall cover execution correctness, visualisation-to-engine reconciliation, and exercise validation. | `[CONFIRMED]` |

---

## Priority ordering

When these conflict — and NFR-1xx will conflict with NFR-2xx and NFR-4xx — this is the
resolution order. It is stated now, in the calm, so it is not improvised under deadline.

1. **Honesty & correctness (NFR-2xx)** — the product has no reason to exist without it.
2. **Security (NFR-3xx)** — non-negotiable, and nearly free in the MVP.
3. **Accessibility (NFR-4xx)** — a learning platform that excludes learners has failed at its purpose.
4. **Performance (NFR-1xx)** — real, and the biggest practical threat to adoption.
5. **Privacy (NFR-5xx)**
6. **Compatibility (NFR-6xx)**
7. **Maintainability (NFR-7xx)**

**Worked example of this ordering:** if real intermediate row sets (FR-302) cannot be obtained
without fabricating them, honesty beats features — we ship the real physical plan only and
drop the derived pipeline. If the Postgres WASM payload breaks NFR-104, honesty is not at
stake, so we may trade curriculum ceiling for load time and move to SQLite. The order tells
us which way to resolve each case before we are emotionally invested in a feature.
