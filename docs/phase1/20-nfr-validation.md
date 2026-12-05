# `[UNVALIDATED]` NFR targets — confirmed or revised against measurement

| | |
|---|---|
| **Purpose** | **Phase 2 entry gate 2**: *"Every `[UNVALIDATED]` NFR target confirmed or revised against measurement, with conditions recorded."* |
| **Source** | `../phase0/04-non-functional-requirements.md` §1 — six targets carry `[UNVALIDATED]` |
| **Basis** | `S1`'s measurements, plus **two new runs executed to close the two targets that had no evidence** |
| **Result** | **2 confirmed · 2 FAIL against measurement · 1 ambiguous as written · 1 not measurable in Phase 1** |
| **Raw evidence** | `evidence/nfr-validation.json`, `s1c-warmcache-cached.json`, `s1d-brotli-throttled.json` |

---

## 0. What was added to close this gate

Two targets had **no evidence at all** after `S1`, because every `S1` run used a cache-disabled,
uncompressed test server. Both were closed by execution rather than by argument:

| New run | What it added | Script |
|---|---|---|
| **Warm-cache probe** | Three visits in one browser context, cache **enabled** on visits 2 and 3, against a server that sends `Cache-Control: immutable`, `ETag` and `Content-Length` | `s1c-warmcache-real.mjs` |
| **Brotli-throttled probe** | Slow 4G and 3G re-run with `Content-Encoding: br` (quality 5, a realistic CDN setting) | `s1d-brotli3g.mjs` |

`[CONSTRAINT]` `serve.mjs` was left **byte-identical** so every earlier `S1` measurement still
reproduces. The new behaviour lives in a separate `serve-cached.mjs`.

**A finding emerged from building it.** The original `serve.mjs` sent **no `Cache-Control`, no `ETag`
and no `Content-Length`** (it used chunked transfer). A first warm-cache attempt therefore recorded
**zero disk-cache hits and 9.85 MB re-downloaded on every visit** — the browser could not cache
anything. **Caching is not a browser default; it is a server configuration the product must own.**
That is now measured rather than assumed.

---

## 1. `NFR-101` — time to interactive, first visit, mid-range laptop, broadband ≤ 5 s

| | |
|---|---|
| **Evidence** | Unthrottled: time to first content **202 ms**; engine ready **3,788 ms**. Fast 4G: engine ready **18,000 ms** |
| **Result** | ⚠️ **AMBIGUOUS AS WRITTEN** |

The target does not say *interactive for what*. The measurement separates two different numbers:

| Reading | Unthrottled | Fast 4G | vs ≤ 5 s |
|---|---|---|---|
| Interactive **for reading** | **202 ms** | 273 ms | **passes by 20×** |
| Interactive **for executing** | **3,788 ms** | **18,000 ms** | passes unthrottled, **fails on Fast 4G** |

**Required revision:** `NFR-101` must be split into `time-to-first-content` and
`time-to-engine-ready`, with a stated network condition. `S1` §6 already measures them separately —
`AC-Q-C14-5` made that mandatory — so the NFR is now behind its own acceptance criterion.

`[CONSTRAINT]` "Mid-range laptop" was **not tested.** Every figure is from a developer laptop with an
SSD. The real target device is unmeasured, so even the passing readings are optimistic.

## 2. `NFR-102` — repeat visit, assets cached ≤ 1.5 s

| | |
|---|---|
| **Evidence** | **Newly executed.** Three visits, one context, cache enabled on 2 and 3, proper cache headers |
| **Result** | ❌ **FAILS for execution · passes for reading** |

| Visit | Time to first content | Engine ready | Total to executed query | Bytes | Disk-cache hits |
|---|---|---|---|---|---|
| 1 — cold, cache disabled | 157 ms | 3,504 ms | **3,661 ms** | 15,892,299 | 0 |
| **2 — warm, cache enabled** | **29 ms** | **2,296 ms** | **2,325 ms** | 9,469,526 | **4** |
| 3 — warm again | 17 ms | 2,424 ms | 2,441 ms | 9,470,046 | **4** |

| Reading | Warm result | vs ≤ 1.5 s |
|---|---|---|
| Repeat visit, interactive **for reading** | **29 ms** | ✅ **passes by 50×** |
| Repeat visit, interactive **for executing** | **2,325 ms** | ❌ **fails by 825 ms** |

### The reason it fails is the finding

Caching worked — the cold-to-warm speedup on total time was **1.57×**. But look at where the time
went: **engine-ready stayed at 2,296–2,424 ms with every asset cached.**

`[CONSTRAINT]` **The residual is WASM instantiation and PostgreSQL boot, not transfer.** No cache, no
CDN and no compression can remove it. **With a perfect cache, PGlite's boot alone consumes roughly
1.5× `NFR-102`'s entire budget.** `NFR-102` is therefore **unachievable with PGlite at any network
speed**, which makes it an input to the engine trade rather than a performance target to tune.

**Required revision:** either raise `NFR-102` to ≈2.5 s for the executing path and keep ≤1.5 s for
reading, or accept that it is an engine-selection criterion. **The owner's call, not this document's.**

## 3. `NFR-103` — engine ready from page load ≤ 3 s

| | |
|---|---|
| **Evidence** | Best observed, unthrottled, local assets: **3,788 ms**. Warm cache: **2,296 ms**. Node cold boot alone: **9,019 ms** |
| **Result** | ❌ **FAILS against measurement on first visit — by 788 ms** |

| Condition | Engine ready | vs ≤ 3 s |
|---|---|---|
| Unthrottled, cache disabled (first visit) | **3,788 ms** | ❌ **788 ms over** |
| **Warm cache** | **2,296 ms** | ✅ passes |
| Fast 4G, first visit | 18,000 ms | ❌ 6× over |
| 3G with brotli, first visit | **95,929 ms** | ❌ 32× over |

**This is the clearest NFR failure Phase 1 found**, and it fails on the most favourable condition
available: a developer laptop, no network throttling, assets on local disk.

`[CONSTRAINT]` **`NFR-103` is met only on a repeat visit.** Stating it without a cache condition makes
it unachievable as written. **Required revision:** qualify it — *"≤3 s on a warm cache; first-visit
engine-ready is network-bound and governed by `AC-Q-C14-*`"* — or treat it, like `NFR-102`, as an
engine-selection criterion.

## 4. `NFR-104` — total initial download, compressed ≤ 8 MB

| | |
|---|---|
| **Evidence** | PGlite full first run, brotli q11: **3.66 MiB**. Plus CodeMirror: **3.78 MiB**. Measured over the wire at brotli q5: **4.47 MiB** |
| **Result** | ✅ **CONFIRMED, with headroom** |

| Figure | Size | Headroom to 8 MB |
|---|---|---|
| Engine + editor, brotli q11 (census) | **3.78 MiB** | **4.22 MiB** |
| **Actually transferred, brotli q5 (realistic CDN)** | **4.47 MiB** | **~3.5 MiB** |

`[CONSTRAINT]` **The two figures differ by 0.69 MiB and the larger one is the real one.** The payload
census used brotli **quality 11**, which is too slow for on-the-fly serving; the over-the-wire run
used **quality 5**. **A pre-compression build step would recover most of that difference**, and
without one the budget is ~3.5 MiB rather than ~4.2 MiB of headroom.

**No revision needed. `NFR-104` is the one target measurement comfortably confirms** — and it is worth
noting that it is confirmed *while* `NFR-101`–`103` fail, because the payload was never the binding
constraint. **Boot time is.**

## 5. `NFR-105` — execution latency, curriculum-scale query (≤ 10k rows) ≤ 200 ms

| | |
|---|---|
| **Evidence** | `S1` runtime over a **50,000**-row dataset — 5× the target's scale |
| **Result** | ✅ **CONFIRMED for PGlite** · ⚠️ outlier on sql.js |

| Engine | Queries returning ≤ 10k rows | Median | **Max** | Over 200 ms |
|---|---|---|---|---|
| **PGlite 0.6.1** | 8 | **35.5 ms** | **72.0 ms** | **none** |
| sql.js 1.17.0 | 8 | 70.2 ms | **929.9 ms** | **one** |

`[CONSTRAINT]` **These figures are over the ≤ 10,000-row subset (n=8), not the full corpus.**
`01` §3 reports a 72 ms median over **all 15** queries; the 72.0 ms here is the subset's
**maximum**. Same number, different population.

PGlite's worst in-scope query was **72 ms against a 200 ms budget**, on a dataset five times larger
than the target specifies. **Confirmed with margin.**

`[CONSTRAINT]` sql.js has a **929.9 ms** outlier in the same set — so the engine that wins on payload
and boot loses here. Recorded because it is an input to the engine trade, not because it changes
`NFR-105`.

## 6. `NFR-106` — pipeline visualisation render after execution ≤ 300 ms

| | |
|---|---|
| **Evidence** | **NONE** |
| **Result** | ⬜ **NOT MEASURABLE IN PHASE 1** |

**No visualisation was built**, correctly — §12 of the Phase 1 brief forbids UX and studio work, and
`S11` is held on participants. The target cannot be confirmed or revised without the thing it
measures.

**Reproducible procedure:** once a pipeline view exists, render `S4`'s 15-query corpus and record
`performance.measure` from execution-complete to paint-complete, including the 22-stage case and the
3 refusals. **Phase 2 work, after the gate.**

---

## 7. Summary, and what gate 2 should now say

| NFR | Target | Measured | Result |
|---|---|---|---|
| `NFR-101` | TTI first visit ≤ 5 s | 202 ms read / 3,788 ms execute / 18 s on Fast 4G | ⚠️ **Ambiguous — must be split** |
| `NFR-102` | Repeat visit ≤ 1.5 s | **29 ms read / 2,325 ms execute (warm)** | ❌ **FAILS for execution** |
| `NFR-103` | Engine ready ≤ 3 s | **3,788 ms first visit / 2,296 ms warm** | ❌ **FAILS by 788 ms** |
| `NFR-104` | Download ≤ 8 MB compressed | **4.47 MiB over the wire** | ✅ **CONFIRMED** |
| `NFR-105` | Query ≤ 10k rows ≤ 200 ms | **72 ms max (PGlite)** | ✅ **CONFIRMED** |
| `NFR-106` | Visualisation ≤ 300 ms | none | ⬜ **Not measurable** |

**Gate 2 moves from UNVERIFIED to assessed, and it does not pass.** Four of six targets need owner
action: two revisions forced by measurement (`NFR-102`, `NFR-103`), one clarification (`NFR-101`), one
deferral (`NFR-106`).

`[CONSTRAINT]` **No target was quietly weakened to make it pass.** `NFR-102` and `NFR-103` are
recorded as **failing**, with the measurements that fail them and the revision each would need. Doc 14
§8 gate 2 requires targets *"confirmed or revised against measurement, with conditions recorded"* —
**the conditions are recorded; the revisions are the owner's to approve.**

### The single most consequential line in this document

**Both failures are caused by the same thing: PGlite takes ~2.3 s to boot even with every byte
cached.** That is not a tuning problem, a payload problem or a network problem. **It is a property of
the engine**, and it means two of Phase 0's six performance targets are unachievable with PGlite
regardless of delivery. This belongs in the engine trade (`17-owner-decision-sheet.md` item 1) as a
cost that was not visible when that item was written.
