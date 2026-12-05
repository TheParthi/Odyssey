# `S1` · Engine benchmark + lazy load — evidence record

| | |
|---|---|
| **Research questions** | `RQ-01` (which WASM SQL engine?) · **`RQ-26`** (can engine loading be deferred?) |
| **Status** | **COMPLETE** |
| **Result** | **Hypothesis SUPPORTED.** The trade is real and much larger than any document assumed. |
| **Risk addressed** | `R5` — WASM payload vs the beginner's laptop and weak connection |
| **Executed** | 2026-12-04 · Node 24.20.0, win32 x64 · Chromium via Playwright |
| **Scripts** | `s1-payload.mjs`, `s1-runtime.mjs`, `s1b-lazyload.mjs`, **`s1c-warmcache-real.mjs`**, **`s1d-brotli3g.mjs`**, pages `web/lesson.html`, server `serve-cached.mjs` |
| **Raw evidence** | `evidence/s1-payload.json`, `s1-runtime.json`, `s1b-lazyload.json`, **`s1c-warmcache-cached.json`**, **`s1d-brotli-throttled.json`** |

---

## 1. Hypothesis, as stated in Doc 14

> PGlite meets the `EXPLAIN (ANALYZE, FORMAT JSON)` requirement but exceeds a defensible payload
> budget on a mid-range laptop; sql.js/SQLite-WASM fits the budget but cannot produce the plan detail
> the curriculum teaches. Secondarily: lazy loading makes the payload survivable.

**Falsification condition:** false if any engine meets **both** the plan-detail requirement and the
payload budget.

## 2. Payload — real, measured on the actual distributed assets

Byte sizes of the real files, compressed with Node's zlib at maximum quality.

| Candidate | Files | Raw | gzip | **brotli** |
|---|---|---|---|---|
| **PGlite 0.6.1** (`index.js` + `pglite.wasm` + `pglite.data`) | 3 | 15.03 MB | 5.31 MB | **3.55 MB** |
| PGlite + `initdb.wasm` (full first run) | 4 | 15.32 MB | 5.44 MB | **3.66 MB** |
| **sql.js 1.17.0** (browser build) | 2 | 0.72 MB | 0.34 MB | **0.30 MB** |
| **SQLite-WASM 3.54.1** (`@sqlite.org`) | 2 | 1.46 MB | 0.56 MB | **0.47 MB** |
| `libpg-query` 18.3.0 (`S3` reference) | 1 | 1.62 MB | 0.32 MB | **0.23 MB** |

**PGlite is ~12× sql.js compressed, and ~21× raw.**

`[CONSTRAINT]` **Units.** Every "MB" in this document set is a **binary** megabyte (MiB,
1,048,576 bytes), because that is how the measurement scripts divided. PGlite's full first-run brotli
payload is **3,834,680 bytes** exactly — **3.66 MiB**, or **3.83 MB** decimal. The convention is
consistent throughout, and the raw byte counts in `evidence/*.json` are authoritative.

## 3. Runtime — real, Node, 50,000 employee rows

| Engine | Module import | **Cold boot** | Load 50k rows | Median query, **all 15** | Slowest query | `EXPLAIN (ANALYZE, FORMAT JSON)` |
|---|---|---|---|---|---|---|
| **PGlite 0.6.1** (PostgreSQL 19.0) | 336 ms | **9,019 ms** | 837 ms | 72 ms | 5,549 ms (`u09-multi-join`, 227,280 rows) | **YES** |
| **sql.js 1.17.0** (SQLite 3.54.1) | 138 ms | **86 ms** | 785 ms | 117 ms | 1,393 ms (same query) | **NO** — `EXPLAIN QUERY PLAN` only |

`[CONSTRAINT]` **The 72 ms median is over all 15 corpus queries**, including the four that return
more than 10,000 rows. `20-nfr-validation.md` §4 reports a **35.5 ms median and a 72.0 ms maximum**
over the **≤ 10,000-row subset** that `NFR-105` actually governs. The two figures collide at 72.0 by
coincidence — it is the median of all queries and the maximum of the subset. They are not the same
measurement.

**PGlite's cold boot is ~105× sql.js's.** Nine seconds, on a developer laptop, with the assets already
on local disk and no network involved at all.

### The capability that decides it

sql.js rejects `EXPLAIN (ANALYZE, FORMAT JSON)` outright (`near "(": syntax error`). What it offers
instead is structurally different:

```
EXPLAIN QUERY PLAN → [[8,0,216,"SCAN d"],
                      [12,0,0,"BLOOM FILTER ON e (dept_id=?)"],
                      [21,0,53,"SEARCH e USING AUTOMATIC COVERING INDEX (dept_id=?)"]]
```

That is a **plan shape with no actual row counts.** The curriculum's central activity — predict the
rows, then see the rows the engine really produced at each step — **cannot be built on it**, and
`S4`'s entire refusal rule depends on per-node `Actual Rows`.

## 4. `RQ-26` — lazy loading, measured in a real browser at four network speeds

Chromium, cache disabled, CDP network throttling. The page carries the lesson inline and requests the
engine only when the learner clicks **Run**.

| Profile | **Time to first content** | Bytes before first content | **Time from first executable step to engine ready** | Engine requested at page load? |
|---|---|---|---|---|
| unthrottled | **202 ms** | 2,608 B | **3.8 s** | **No** |
| Fast 4G — 9 Mbps / 50 ms | **273 ms** | 2,608 B | **18.0 s** | **No** |
| Slow 4G — 1.6 Mbps / 150 ms | **389 ms** | 2,608 B | **83.4 s** | **No** |
| **3G — 400 Kbps / 400 ms** | **621 ms** | 2,608 B | **330.8 s** — *5 minutes 31 seconds* | **No** |

**Lazy loading works, and it is not enough.**

- Time to first content is **flat at 0.2–0.6 s across a 22× bandwidth range**, because the lesson is
  2.6 KB. The reading path genuinely does not depend on the engine.
- Time to engine ready degrades **linearly and brutally**: 3.8 s → 18 s → 83 s → **331 s**.

### §4.1 The compression estimate, now MEASURED rather than derived

The first run served assets **uncompressed** — `serve.mjs` sent no `Content-Encoding`, no
`Content-Length` and no cache headers. From the elapsed times, §4 originally **derived** that brotli
would make these roughly 4× faster, and labelled the figure as a calculation.

**That calculation has now been replaced by a measurement.** The same page was re-run through
`serve-cached.mjs`, which sends `Content-Encoding: br` at **quality 5** — a realistic CDN setting, not
the quality 11 used for the payload census.

| Profile | Uncompressed (measured) | **Brotli (measured)** | **Actual speedup** | §4's predicted speedup |
|---|---|---|---|---|
| Slow 4G 1.6 Mbps | 83,406 ms | **26,503 ms** | **3.15×** | 4× |
| **3G 400 Kbps** | 330,793 ms | **95,929 ms** | **3.45×** | 4× |

Bytes actually transferred: **4.47 MiB**, across **13 brotli-encoded responses**.

`[CONSTRAINT]` **The derivation was optimistic in both cases.** §4 predicted 3G would fall to ≈80 s;
it measures **95.9 s** — **16 seconds worse than the estimate**. The speedups land inside the 3–5×
band the prediction implied, but the prediction's central value did not hold, and the number that was
used to argue persona P1 is "marginal" was **too kind**.

Two reasons the real figure is worse: brotli **quality 5** costs ~0.69 MiB more than the census's
quality 11 (4.47 MiB over the wire vs 3.78 MiB), and **compression does nothing for the ~2.3 s of WASM
instantiation and PostgreSQL boot** that sits at the end of every transfer.

**Every figure in this section is now `real`. No derived transfer estimate remains in this record.**

### §4.2 The repeat visit — `NFR-102`, previously unmeasured

Three visits in one browser context, cache **enabled** on visits 2 and 3:

| Visit | First content | Engine ready | Total to executed query | Bytes | Disk-cache hits |
|---|---|---|---|---|---|
| 1 — cold | 157 ms | 3,504 ms | **3,661 ms** | 15,892,299 | 0 |
| **2 — warm** | **29 ms** | **2,296 ms** | **2,325 ms** | 9,469,526 | **4** |
| 3 — warm again | 17 ms | 2,424 ms | 2,441 ms | 9,470,046 | **4** |

**Cold-to-warm speedup on total time: 1.57× — and almost all of the remaining 2.3 s is boot, not
transfer.**

`[CONSTRAINT]` **This is the most consequential single number `S1` produced after the headline trade.**
With every byte cached, PGlite still needs **~2.3 seconds** before a learner can run a query. That is
**unfixable by caching, compression or a CDN**, because it is the engine starting up. It means two of
Phase 0's performance targets (`NFR-102` ≤1.5 s, `NFR-103` ≤3 s) **cannot be met with PGlite at any
network speed** — see `20-nfr-validation.md` §2, §3.

**A finding from building the probe:** the first warm-cache attempt recorded **zero cache hits and
9.85 MB re-downloaded on every visit**, because `serve.mjs` sent no `Cache-Control`, `ETag` or
`Content-Length`. **Caching is not a browser default; it is a server configuration the product must
own.** `serve.mjs` was left byte-identical so earlier evidence reproduces.

## 5. The `C-14` five-item floor — tested directly

Owner decision `Q-3` fixed low-bandwidth mode at five items (Doc 08 §7.1). Four are product
requirements and were testable now.

| Item | Requirement | Measured | Verdict |
|---|---|---|---|
| **1** | Lesson text, objectives and prerequisites render **without** the engine loaded | Rendered in 202–621 ms from 2,608 B; `h1`, objective and prerequisites all present | ✅ **Satisfiable** |
| **2** | Engine fetch begins at the **first executable step**, not page load | `engineRequestedAtPageLoad = false` on **all four** profiles | ✅ **Satisfiable** |
| **3** | Engine load shows **real** progress — measured bytes, not an indeterminate spinner | **NOT TESTED.** The probe showed a textual status, not byte progress. | ⬜ **Untested** |
| **4** | On engine failure the learner gets a **stated** limitation and can keep reading | Engine fetch blocked at the network layer → status read `engine: FAILED — Failed to fetch dynamically imported module…`; lesson text still fully readable | ✅ **Satisfiable** |
| **5** | `time-to-first-content` and `time-to-engine-ready` measured **separately** | This table and §4 | ✅ **Done — and this is `Q-G6`'s baseline** |

`[OPEN]` **Item 3 is the one that matters most at 3G** and is the one not tested. Over 331 seconds, the
difference between a spinner and a byte count is the difference between a learner waiting and a
learner leaving. It needs a `fetch` + `ReadableStream` progress implementation, which is Phase 2 work.

## 6. `Q-G6` baseline — the numbers Phase 2 inherits

`[UNVALIDATED as targets]` — these are **measurements on one machine**, not agreed budgets.

| Metric | Measured |
|---|---|
| `time-to-first-content`, 3G | **621 ms** |
| `time-to-first-content`, unthrottled | **202 ms** |
| `time-to-engine-ready`, 3G, uncompressed | **330,793 ms** |
| `time-to-engine-ready`, unthrottled | **3,788 ms** |
| Engine cold boot alone (no network) | **9,019 ms** |
| Compressed payload (brotli q11, census) | **3.66 MB** |
| **Transferred payload (brotli q5, over the wire)** | **4.47 MiB** |
| **`time-to-engine-ready`, 3G, brotli** | **95,929 ms** |
| **`time-to-engine-ready`, warm cache, unthrottled** | **2,296 ms** |
| **`time-to-first-content`, warm cache** | **29 ms** |

## 7. Answer to `RQ-01`, and the trade stated plainly

**The falsification condition was not met. No engine meets both requirements.**

| | PGlite | sql.js / SQLite-WASM |
|---|---|---|
| `EXPLAIN (ANALYZE, FORMAT JSON)` | **Yes** | **No** |
| Per-node `Actual Rows` for `S4`'s refusal rule | **Yes** | **No** |
| Brotli payload | 3.66 MB | 0.30–0.47 MB |
| Cold boot | 9.0 s | 0.09 s |
| Real PostgreSQL semantics (e.g. `SELECT FROM t`) | **Yes** | No |

**Choosing PGlite buys the product's differentiator and costs persona P1.** Choosing SQLite keeps P1
and removes the differentiator — `S4`'s honesty machinery, the plan tree, the whole "see what the
engine really did" thesis. **There is no third option in the measured set.**

## 8. Limitations

- **One machine.** A developer laptop with an SSD. No mid-range target device, no real phone, no
  real Safari. Doc 14 required "a real phone"; **that was not done.**
- **Network emulation, not a real network.** CDP throttling models bandwidth and latency, not packet
  loss, carrier variability or radio wake-up cost — all of which make real 3G worse.
- ~~Uncompressed assets; the compression improvement is derived.~~ **CLOSED — §4.1 measures it. The derivation was optimistic: 3G is 95.9 s, not the predicted ≈80 s.**
- **SQLite-WASM (`@sqlite.org`) was not benchmarked at runtime**, only sized. sql.js stood in for it;
  they share the SQLite core but not the wrapper.
- **Cold boot measured in Node, not the browser.** The browser's 3.8 s unthrottled engine-ready
  figure includes boot and is *faster* than Node's 9.0 s, which is itself a finding worth chasing.
- ~~No warm/cached second visit measured.~~ **CLOSED — §4.2. The returning learner waits ~2.3 s, nearly all of it engine boot.**

## 9. What the evidence supports

| Decision | Support |
|---|---|
| `RQ-01` | **Answered: a forced trade, with PGlite the only option that preserves the thesis.** Owner-level call — see the decision sheet. |
| `RQ-26` | **Answered: lazy loading works for the reading path and does not rescue the engine path.** |
| `R5` | **Confirmed as High, and understated.** **95.9 s on 3G with brotli — measured, not derived.** Persona P1 is reachable **for reading** (0.6 s) and **not realistically reachable for executing on 3G**. |
| `AC-Q-C14-1/2/4` | **Satisfiable** — demonstrated. |
| `AC-Q-C14-3` | **Untested** — needs streamed byte progress. |
| `AC-Q-C14-5` / `Q-G6` | **Baseline set** (§6), now including measured brotli and warm-cache figures. |
| **`NFR-102`, `NFR-103`** | **Both FAIL against measurement** — caused by ~2.3 s of engine boot that no delivery change removes. `20-nfr-validation.md` §2, §3. |
| **Engine trade (`S8`)** | **A cost appeared that was not visible before:** choosing PGlite forfeits two Phase 0 performance targets outright. |
| `S4`, `S17`, `S18` | All used PGlite because it is the only engine that can answer them. |
| ADR-0002 (SQL as anchor) | **Unaffected** — the anchor stands; its *engine* is the hard call. |
| **Curriculum ceiling** | `Q-11`'s 12-unit curriculum does **not** need window functions, so a SQLite fallback is *less* damaging than it would have been at 30 units. **This widens the owner's options rather than narrowing them.** |
