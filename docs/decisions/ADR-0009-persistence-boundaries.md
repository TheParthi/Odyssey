# ADR-0009 — Persistence: the browser does not promise to keep the learner's work, so the product says so

| | |
|---|---|
| **Status** | **Accepted, and now a product commitment.** Decision `D-C` on 2026-12-06 made local-only storage **permanent** — no server storage, no telemetry, no sync, no recovery — rather than a property of v0.1. The commitment is stated to learners in [`../PRIVACY.md`](../PRIVACY.md) §*The commitment*; the log entry is in [`DECISION-LOG.md`](DECISION-LOG.md) |
| **Superseded** | By [`ADR-0019`](ADR-0019-saved-work-on-a-server.md), 2026-12-26, for a site built with a server. It still describes a site built without one |
| **Date** | 2026-12-05 |
| **Phase** | 2 (architecture) |
| **Related** | `phase1/06-s7-persistence.md` · `phase1/14-product-feasibility.md` §2 · `R15` · owner decision `D-C` (**decided 2026-12-06**) |

> **Nothing below this line has been edited.** `D-C` did not change the architecture — it changed
> what the product is allowed to promise about it. If sync is ever wanted it needs a **new ADR
> superseding this one**, not an amendment here.

---

## Context

`S7` set out to measure whether browser storage is durable enough to hold a learner's work. It
measured the opposite, and the measurements are specific:

| Measured | Result |
|---|---|
| `navigator.storage.persist()` | **Denied — silently.** No exception, no prompt, no signal |
| IndexedDB and OPFS under eviction | **They die together.** Not independent failure domains |
| `navigator.storage.estimate()` | **Under-reports usage by ~400×** |
| Every loss mode reached | **Detectable on the next load** |
| Quota exhaustion | **NOT TESTED** — CDP's `Storage.overrideQuotaForOrigin` had no observable effect |
| Safari / iOS eviction | **NOT TESTED** — no Apple device available |

`14` §2 drew the product conclusion before this ADR existed: *"on measured behaviour, 'saved' is an
overstatement unless it says where."*

## Decision

### 1. Local-first, and the honesty is structural

Learner work lives in the browser. **There is no server in v0.1** (ADR-0006 §1), so there is nothing
to sync to and no promise to make about durability beyond what the browser actually offers.

### 2. The first-run statement is written from the measurements, not from convention

The product says, in substance: **"Your work is saved in this browser. The browser may remove it.
Export anything you want to keep."**

`[CONSTRAINT]` **It must not say "saved" unqualified.** `S7` measured that `persist()` is denied
silently, so the product has **no mechanism by which to keep a promise of durability.** Saying "saved"
would be the storage equivalent of labelling a `modelled` value `real` — the exact failure ADR-0008
exists to prevent, applied to a different surface.

### 3. Export exists in v0.1, and it is justified by measurement

`14` §2 states the reasoning: export is *"justified by measurement, not caution."* Because the browser
will not keep the learner's work for us, **the learner must be able to take it.** A learner's unit
progress, their written queries and their results export to a single file, by an action they
initiate.

### 4. Loss is permitted. Undetected loss is not.

`S7`'s one favourable result is the load-bearing one: **every loss mode reached was detectable on next
load.** So:

- A schema/version marker is written alongside the data
- On load, the application distinguishes **three** states: first visit · data present · **data was
  here and is gone**
- The third state is named to the learner with a next action (`Q-G2`), never rendered as an empty
  workspace

**This converts a silent failure into an honest one**, which is the only mitigation `S7` showed to be
available.

### 5. `estimate()` is not used for any decision

It under-reports by ~400×. It may be shown as diagnostic information, clearly labelled. **No code path
branches on it** — not quota warnings, not eviction prediction, not "you are running low".

### 6. One store, chosen for a measured reason

**IndexedDB** holds learner state. Not because it is more durable than OPFS — `S7` measured that
**they die together** — but because it needs no special headers, has the widest support, and suits
structured records. OPFS is reserved for engine-owned data if ADR-0007's engine requires it.

`[CONSTRAINT]` **Using two stores buys no redundancy.** `S7` tested exactly that and found a single
failure domain. Any future design that treats them as independent backups is contradicted by
measurement.

### 7. What is deliberately not decided here

| | |
|---|---|
| **Retention duration** | **Open owner decision `D-9`.** This ADR specifies *where* work lives, *that* it can be exported and *that* loss is detected. **How long anything is retained remains the owner's.** Not decided, not implied |
| Server-side sync | Requires a backend. Inside ADR-0007's open question |
| Cross-device continuity | Follows from sync. Out of v0.1 |

## Consequences

| | |
|---|---|
| **Enables** | A persistence layer that can be implemented now, engine-independently |
| **Costs** | A less reassuring first-run message than competitors give, and it is the true one |
| **Accepts** | Learners will lose work to browser eviction. **The product will tell them it happened** |
| **`R15` (data loss)** | **Mitigated by honesty and export, not by prevention — because prevention is not available.** Severity unchanged; impact survivable |
| **Blocks nothing** | No dependency on ADR-0007 |

## Alternatives considered

| Alternative | Why not |
|---|---|
| "Your work is saved" | **Measurably false.** `persist()` is denied silently |
| IndexedDB **and** OPFS as mutual backups | `S7` measured them dying together. **Redundancy that does not exist** |
| Require an account and sync | Solves durability, adds a backend, accounts and a retention obligation — and `D-9` is open. **Out of scope for v0.1, not rejected forever** |
| Warn on `estimate()` thresholds | It is wrong by ~400×. A warning built on it would fire wrongly or never |
| Say nothing about storage | The failure then arrives as a learner losing work they believed was kept — the most direct way to discredit an honesty-led product |

## Evidence still needed

| | |
|---|---|
| **Safari / iOS eviction behaviour** | `H-9`. Needs an Apple device and a multi-day wait. **Untested** |
| **Quota exhaustion** | `H-10`. `S7` could not reach it; the failure mode is unknown — exception, silent truncation or partial write |
| Export format validated by a restore | Specified here, unbuilt |

## Review condition

**Revisit if:** `H-9` shows iOS eviction is undetectable, which would break §4's one favourable
finding · `H-10` shows quota exhaustion corrupts rather than fails · the owner adds a backend, which
changes everything above.
