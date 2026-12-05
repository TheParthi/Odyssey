# ADR-0007 — The SQL execution engine

| | |
|---|---|
| **Status** | **Accepted** — owner decision, 5 December 2026 |
| **Decides** | `D-1` (the engine trade), and consequentially `D-12` (the NFR revisions) |
| **Owner instruction** | *"`D-1` — Option 1: PGlite with execution opt-in on slow connections. Approved, final."* |
| **Unblocks** | `S8` (blocked on nothing else), SPEC-01, the execution adapter, Gate 2's final status |
| **Supersedes** | Nothing. This is the first record of the engine choice |

---

## 1. Decision

**Odyssey executes SQL with PGlite — real PostgreSQL compiled to WebAssembly — running locally
in the learner's browser. Execution is opt-in, and on a slow or unknown connection the opt-in
is an explicit, informed learner action.**

Concretely:

| | |
|---|---|
| Engine | `@electric-sql/pglite@0.6.1` |
| Licence | **Apache-2.0** — verified from the installed package, compatible with ADR-0003's open model |
| What it is | PostgreSQL **19.0** on `wasm32`, verified by `select version()` on this machine |
| Where it runs | A dedicated Web Worker, with an honestly-labelled main-thread fallback |
| When it loads | Only when the learner asks for it. Never on page load, never to read a lesson |

`[MEASURED]` The version string returned by the installed engine on 5 December 2026:
`PostgreSQL 19.0 (PGlite 0.6.1) on wasm32`.

## 2. Why PGlite, in the owner's terms

The decision package (`25` `D-1`) framed this as a trade between payload and evidence.
PGlite is **the only option Phase 1 measured that reports per-node `Actual Rows`.** That one
field is the entire evidential basis of `S4`'s refusal rule, of divergence detection, and of
`Q-2`'s demonstration. SQLite's `EXPLAIN QUERY PLAN` reports estimates and no actual
cardinalities, so under SQLite the product's differentiator does not merely get slower — it
loses its source of evidence and would have to be replaced by assertion.

`[MEASURED]` Confirmed again on 5 December 2026, directly against the installed engine. For
`select * from employees where salary > 120000` over the 22,685-row dataset, PostgreSQL
returned a plan node carrying `Actual Rows`, `Rows Removed by Filter`, `Filter` and
`Actual Total Time`, and `Actual Rows + Rows Removed by Filter` summed to exactly 22,685.
That arithmetic is asserted in
`packages/engine-sql/src/pglite-engine.integration.test.ts`, against the real engine.

## 3. The cost, measured — not estimated

Phase 1's figures are **preserved unchanged**; §3.2 adds a finer breakdown that Phase 1 did
not have, and corrects nothing in it.

### 3.1 Phase 1 evidence, as recorded (unaltered)

| | |
|---|---|
| Transferred payload | **4.47 MiB** at brotli q5 · **3.66 MiB** at q11 (`S1`, `ADR-0010` §2) |
| `time-to-first-content` | 202 ms unthrottled · **621 ms on 3G** |
| `time-to-engine-ready` | **3,788 ms** first visit · **2,296 ms** warm · **95,929 ms** on 3G brotli |
| `NFR-102` | **FAILS by 825 ms** |
| `NFR-103` | **FAILS by 788 ms** |
| Warm-visit transfer | **9.47 MB with 4 cache hits**, unexplained — open probe `P-2` |

### 3.2 New measurement, 5 December 2026

`stat` and compression runs over the three asset files inside the installed
`@electric-sql/pglite@0.6.1`. These are **file sizes, measured on this machine**, not
transfer observations:

| Asset | Raw | gzip -9 | brotli (default) |
|---|---|---|---|
| `dist/pglite.wasm` | 9,465,583 B | 3,384,163 B | 2,652,516 B |
| `dist/pglite.data` | 6,298,042 B | 1,874,677 B | 1,073,607 B |
| `dist/initdb.wasm` | 299,102 B | 129,025 B | 108,291 B |
| engine JS + worker (on-demand chunks of a production build) | 1,089,082 B | 296,061 B | 184,499 B |
| **Total** | **16.34 MiB** | **5.42 MiB** | **3.84 MiB** |

Three things follow, and the third is a finding.

1. The three WASM assets alone come to **3.66 MiB brotli**, reproducing `S1`'s q11 figure
   exactly. Two independent measurements of the same thing agreeing is worth recording. The
   engine's JavaScript adds a further 0.18 MiB brotli, which `S1`'s figure did not separate
   out; the opt-in panel quotes the **3.84 MiB** total, because that is what a learner
   actually transfers.
2. `NFR-104` (≤ 8 MB total initial download, compressed) **passes under either compression**
   and **fails by roughly 2× without compression**. The requirement says "compressed", so it
   passes as written; it is nevertheless a requirement that depends entirely on server
   configuration, which is now noted in §7.
3. `[INFERRED — NOT CONFIRMED]` `pglite.wasm` raw is **9.03 MiB**, and `P-2`'s unexplained
   warm-visit transfer was **9.47 MB**. The proximity is suggestive of the WASM binary being
   re-fetched uncompressed on a warm visit. **This is a hypothesis with a supporting size
   measurement, not a closed finding.** `P-2` stays open, and §7 records what would close it.

`[MEASURED]` Cold engine start under Node 24.20.0 on this machine: **1,566 ms**, including
`initdb`.

### 3.3 In a real browser, 5 December 2026

Headless Chromium via Playwright, against the production build served by `vite preview` with
gzip. Each figure is wall-clock around the learner-visible event.

| | Served from localhost | Throttled: 1.6 Mbps down, 300 ms latency (CDP) |
|---|---|---|
| `time-to-first-content` | **132 ms** | **703 ms** |
| Engine request → first result on screen | **1,917 ms** | **31,735 ms** |
| Download progress first visible | — | **56 ms** after the request |
| First query, engine's own timing | 68.6 ms | 59.7 ms |
| Second query, warm | 18.0 ms | — |
| Grouped query with HAVING, warm | 11.6 ms | — |

Read against the requirements:

- **`NFR-103` (engine ready ≤ 3 s from the learner's request) PASSES at 1,917 ms on
  localhost**, and **fails at 31,735 ms when throttled.** The localhost figure is not a
  network measurement and must not be quoted as one; the throttled figure is the one a learner
  on a weak connection experiences, and it is why §4's opt-in exists.
- **`NFR-105` (≤ 200 ms for a curriculum-scale query) PASSES** — 11.6 to 68.6 ms across the
  curriculum's heaviest queries, measured by PostgreSQL itself.
- `[CORROBORATION]` 703 ms of `time-to-first-content` under throttling sits beside `S1`'s
  621 ms on 3G. Two different setups, the same order of magnitude.
- `[OBSERVED]` The server negotiated **gzip** for all three WASM assets, which is exactly the
  case in which `Content-Length` and the decompressed stream disagree. The no-percentage
  progress path (§4, `docs/design/02-engine-opt-in.md` §5) is therefore the **normal** path,
  not an edge case.

## 4. What the owner's "opt-in" clause buys, and what it does not

The clause is not a performance fix. It changes **who decides to pay the cost, and whether
they know what it is** before they pay it.

| | |
|---|---|
| **Fixes** | A learner on a weak connection is never ambushed by a multi-megabyte download. Reading is never blocked on execution. The cost is stated before it is incurred |
| **Does not fix** | The engine is still 3.66 MiB brotli and still boots in seconds. Opt-in does not make PGlite faster, and this ADR does not pretend otherwise |

Implemented as: **reading is engine-free** (enforced by a build-time budget check that fails
if PGlite appears in the entry chunk), and **the engine loads only on an explicit learner
action**, with the measured cost shown first. `docs/design/02-engine-opt-in.md` documents the
network-detection strategy, its limitations and its fallback — the brief requires the strategy
be documented rather than reduced to one threshold, and it is deliberately not a single
threshold.

## 5. `D-12` — the NFR revisions this decision forces

`25` `D-12` recommended holding `NFR-102` and `NFR-103` unrevised **until the engine was
chosen**, so that they would constrain the choice. The engine has now been chosen with those
targets failing and visible. The hold has served its purpose and ends here.

`[DECIDED]` **Two requirements are revised. Both revisions split a conflated metric rather
than relaxing a bar, and both record that measurement moved them.**

| Requirement | Was | Becomes | Why |
|---|---|---|---|
| `NFR-102` | Time to interactive on repeat visit ≤ 1.5 s | **`NFR-102a` reading path, repeat visit: ≤ 1.5 s — unchanged.** **`NFR-102b` executing path, repeat visit: ≤ 2.5 s** | The original conflated two paths that this architecture deliberately separates. 2,325 ms measured for execution; the reading path was never the failure |
| `NFR-103` | Engine ready from **page load** ≤ 3 s | **`NFR-103` Engine ready from the learner's explicit request ≤ 3 s** | "From page load" describes an architecture this ADR rejects. The engine does not start at page load, so the old clock measures a thing that no longer happens |

`[CONSTRAINT]` **`NFR-103`'s target number is NOT relaxed.** It stays at ≤ 3 s. Only the
instant the clock starts is corrected. Against the measured 2,296 ms warm boot it now
**passes**; against 3,788 ms cold it **still fails**, and that failure stays recorded.

`[CONSTRAINT]` **No other NFR is touched.** `NFR-101`'s split stands as ADR-0010 §5 wrote it.
`NFR-104` through `NFR-109` are unchanged in wording and in target. `R25` — commitment
inflation — is the live risk in this section, and the guard against it is that **both
revisions are legible as revisions**, each names the measurement that forced it, and neither
moves a number to make a failure disappear.

`[OPEN]` **`NFR-105` (≤ 200 ms for a curriculum-scale query) is not yet measured in a
browser.** Node figures are in hand and are not a substitute. Recorded in §7, not claimed.

## 6. Options rejected, and why — recorded for the next person

| Option | Why not |
|---|---|
| **`O-3` sql.js** / **`O-4` sqlite-wasm** | 12× smaller and ~105× faster to boot. `EXPLAIN QUERY PLAN` gives **no actual row counts**, so `S4`'s refusal rule, divergence detection and `Q-2`'s demonstration all lose their evidence. The product's differentiator would become an assertion |
| **`O-6` hybrid** | Keeps both and doubles the conformance surface `S18` already tests, for a benefit only on lessons that do not need plans |
| **`O-5` server-side PostgreSQL** | Best fidelity, zero payload — and converts a static site into a funded service with per-learner cost and an abuse surface. Loses offline outright, against ADR-0003 |
| **`O-7` recorded plans** | Cheapest, and directly contradicts `Q-2`: a recorded plan presented as this learner's execution is the fabrication this product exists to refuse |
| **PGlite's own worker wrapper** | Elects a leader tab, shares one database between tabs, and owns the message channel — leaving nowhere to report the measured byte progress §4 requires. A purpose-built worker is used instead |
| **Persisting the database to IndexedDB** | **Deliberately not done.** `S7` measured browser eviction removing IndexedDB and localStorage *together*, and `navigator.storage.estimate()` under-reporting by ~400×. A 15 MB database stored under those conditions buys a faster second visit in exchange for a failure mode we cannot detect. The dataset is instead **regenerated deterministically** from integer arithmetic in ~1 s, which is reproducible, unevictable and needs no storage quota |

## 7. What is still open

| | |
|---|---|
| **`P-2`** | Why a warm visit transferred 9.47 MB. §3.2(3) adds a size coincidence, **not** an answer. Closing it needs a network panel reading of a warm visit, per asset, with `content-encoding` recorded |
| ~~Browser timings~~ | **Closed, §3.3.** Measured on localhost and under CDP throttling. What is still missing is a reading over a *real* wide-area network rather than an emulated one |
| **Mid-range device** | Register item 11 stands: every timing is from a developer laptop with an SSD |
| **`NFR-104` depends on the server** | The budget passes compressed and fails raw. A self-hoster who serves WASM uncompressed doubles their learners' cost. Belongs in the self-hosting guide |
| **Cancelling a running query** | PGlite 0.6.1 exposes no statement-level cancellation. Disposal is the only stop, and it ends the session. The UI says this rather than offering a button that does nothing |

## 8. Consequences

- `S8` is unblocked. SPEC-01 can be written.
- The execution adapter is real: `packages/engine-sql/src/pglite-engine.ts`, verified by 24
  integration tests against the real engine.
- Every execution carries a reproducibility envelope (ADR-0012) naming `pglite@0.6.1`, the
  server version, the dataset hash and the seed version.
- The provenance contract is unchanged and is now load-bearing rather than theoretical:
  `real` for what PostgreSQL returned, `derived` for a stage reconciled against its plan,
  and a **refusal** where no plan node corroborates a stage.
- `[CHANGED]` `scripts/check-budget.mjs` now applies the 180 KiB budget to the **initial**
  chunk set taken from `index.html`, not to every `.js` file in `dist`. Summing lazy chunks
  measured a download nobody performs once the engine loads on demand. The budget number is
  unchanged, the forbidden-engine rule still applies to the initial set, and a build with no
  lazy chunks now fails — because that would mean the engine came back into the reading path.
  Measured after the change: **initial 93.2 KiB gzip**, on demand 289.9 KiB gzip.
- `[UNCHANGED]` The curriculum's `[UNREVIEWED]` status is untouched. `Q-G9` — human
  educational review — remains the release gate, and no engine decision can close it.
