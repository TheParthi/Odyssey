# SQL Studio — closing the technical validation gaps

| | |
|---|---|
| **Date** | 2026-12-05 |
| **What this is** | The six open technical-validation gaps named in the acceptance brief, each either **measured** or recorded as **not measurable here** with the reason |
| **How the numbers were taken** | `scripts/measure-warm-cache.mjs` against the real production build served by `vite preview` on `http://localhost:4173`, headless Chromium, 1280×800, five visits in persistent profiles so the HTTP disk cache survives between them. Raw output: the script prints one JSON line per visit |
| **What was not done** | No code was changed to make a number look better. Two gaps could not be closed on this hardware and are labelled as such |

---

## 1. `P-2` — the warm-cache transfer. **Closed, measured.**

Phase 1 measured a cold load only. "The engine is downloaded once" was therefore an assumption.

| Visit | Network | Profile | time-to-first-content | Run → first result |
|---|---|---|---|---|
| 1 | LAN (localhost) | **cold** | 148 ms | 1,907 ms |
| 2 | LAN (localhost) | **warm**, new browser session | 144 ms | 1,897 ms |
| 3 | **throttled, 400 kbps** | **warm**, same session | 532 ms | **1,901 ms** |
| 4 | **throttled, 400 kbps** | **cold** | 2,591 ms | **117,606 ms** |
| 5 | LAN, **4× CPU throttling** | cold | 603 ms | 2,010 ms |

**Visit 3 is the evidence.** At 400 kbps, 5.5 MB of engine assets cannot cross the network in
under about 110 seconds — and visit 4 shows exactly that: **1 minute 58 seconds**. Visit 3, on the
same throttled link but with a warm profile, reached a first result in **1.9 seconds**, identical to
the unthrottled warm and cold LAN visits. The engine's bytes did not travel. **The warm cache
works, and a returning learner does not pay the download again.**

This holds *despite* the server sending `Cache-Control: no-cache` (§4): `no-cache` requires
revalidation, not re-transfer, and the conditional request is answered `304 Not Modified` —
verified directly:

```
$ curl -D - -o /dev/null -H 'If-None-Match: W/"9465583-…"' …/pglite-CWWuW5br.wasm
HTTP/1.1 304 Not Modified
```

**Limitation of this measurement.** The engine's assets are fetched inside a Web Worker, and a
page-level CDP session does not see worker requests: `engineRequestsSeenByPageSession` is `0` in
every visit. **The byte counts above are therefore page bytes only** (182,493 B cold, 1,380 B
warm), and the engine's transfer is evidenced by *timing*, not by a byte count. The timing
argument is sound — 5.5 MB cannot arrive in 1.9 s at 400 kbps — but it is an inference from
elapsed time, and it is recorded as one.

## 2. No WAN measurements. **Still open. Partially substituted, honestly labelled.**

Visit 4 is a **cold start on an emulated 400 kbps link: 117.6 seconds to first result.** That is
a real measurement of the product under a real browser throttle, and it is the first number
Odyssey has for a slow cold start.

It is **not** a WAN measurement. The server is on the same machine, so the path carries none of a
real internet route's packet loss, jitter, DNS, TLS handshake or CDN behaviour. CDP throttling
shapes throughput and adds a fixed 150 ms latency; it does not model a congested mobile link.

**What would close it:** the build served from a real host over a real mobile connection, timed on
the device. That needs hosting and a phone, and neither exists yet. The gap stays open and
`ADR-0007`'s NFR revisions keep their `[UNVALIDATED]` marking for WAN conditions.

## 3. No mid-range device measurements. **Still open. The proxy is weak and says so.**

Visit 5 applies `Emulation.setCPUThrottlingRate: 4` — a 4× slower CPU — and engine start moved
only from 1,907 ms to **2,010 ms**, about 5%.

**Do not read that as "a mid-range phone is fine."** The same throttle moved
time-to-first-content from 148 ms to 603 ms, a 4× change, which shows it was applied to the
renderer's main thread. PGlite runs in a **Web Worker**, on its own thread, and Chrome's CPU
throttling is applied per-renderer-thread; this measurement gives no confidence that the worker
was throttled at all. **The most likely reading of visit 5 is that the proxy did not reach the
code it was meant to test.**

A mid-range measurement needs a mid-range device. `Q-G6` explicitly requires "real mid-range
hardware", so this criterion cannot be marked satisfied on emulation. It stays **NOT VERIFIED**.

## 4. Raw versus compressed size for self-hosting. **Closed, measured, with a configuration defect found.**

`packages/engine-sql/src/assets.ts` already carries three columns per asset. What was missing was
the self-hosting guidance: *which column pays for what*, and what the shipped server actually does.

| Asset | Raw (disk) | `gzip -9` (`assets.ts`) | **Measured on the wire** from `vite preview` |
|---|---|---|---|
| `pglite.wasm` | 9,465,583 | 3,384,163 | **3,430,997** |
| `pglite.data` | 6,298,042 | 1,874,677 | **2,142,712** |
| `initdb.wasm` | 299,102 | 129,025 | **131,442** |
| `pglite.worker.js` | 554,002 | — (counted inside the 1,089,082 B JS total) | **149,727** |

Three facts a self-hoster needs:

1. **Disk is the raw column** — **17,151,809 bytes** for the engine, uncompressed — **16.4 MB** in the MiB-based units the product itself formats with, because the server
   must hold the original to compress from.
2. **Egress per cold learner is the compressed column** — and the *measured* wire total for the
   three engine assets plus the worker is **5.58 MB**, slightly *above* `assets.ts`'s `gzip -9`
   figures, because the server compresses on the fly at a lower level. `assets.ts` is honest about
   being `gzip -9`; the UI quotes 3.8 MB from the brotli column, which a server must be configured
   to deliver.
3. **`vite preview` does not serve brotli at all.** Requesting `Accept-Encoding: br` returned no
   `Content-Encoding` header — identity. The 4.0 MB brotli total is **achievable, not current.**

**Configuration defect found, not a code defect:** the preview server sends
`Cache-Control: no-cache` for content-hashed immutable assets. It still avoids re-transfer (§1),
but it costs a conditional request per asset on every visit. A self-host should send
`Cache-Control: public, max-age=31536000, immutable` for `/assets/*` and pre-compress with brotli.
Recorded here rather than changed, because `vite preview` is a development server and the
production deployment does not exist yet.

## 5. The engine cancellation limitation. **Measured and bounded; deliberately not fixed.**

What cancellation does today, read from the code:

- `loader.ts` `abort()` calls `backed.fail(new Error('cancelled'))` and then `worker.terminate()`.
  The `fail()` call is the fix for a real defect found by the end-to-end test: terminating the
  worker alone left the pending `init` promise unsettled and the panel said "Downloading" forever.
- `fetchWithProgress` **accepts** an `AbortSignal`, and the worker **does not pass one**
  (`pglite.worker.ts` `start()` calls it with two arguments). Cancellation is therefore
  whole-worker termination, not a per-fetch abort.
- The partially downloaded bytes live in an in-memory `chunks` array inside the worker. Nothing
  is written to Cache Storage — the application registers no service worker and uses no
  `caches` API. An aborted HTTP response is not stored in the browser's HTTP cache either.

**The limitation, stated plainly: cancelling a download throws away every byte already
transferred. A learner who cancels at 90% and retries pays the full 5.5 MB again** — on a
400 kbps link, the full 118 seconds from §1 visit 4.

**Not fixed, on purpose.** Making it resumable means range requests, a chunk store and
reassembly, which is new subsystem work and outside this brief's scope. The cheap half-measure —
threading an `AbortSignal` through — would make the abort tidier but would **not** save a single
byte, because the discarded bytes are the cost, not the open socket. The honest action is to say
so in the interface, which it already does implicitly by offering "Try again" rather than
"Resume".

## 6. Database regeneration and learner progress recovery. **Closed, measured — and the finding is that there is no stored database at all.**

| Question | Answer, from the code |
|---|---|
| Where does the database live between visits? | **Nowhere.** `pglite.worker.ts` calls `PGlite.create({ pgliteWasmModule, initdbWasmModule, fsBundle, relaxedDurability: true })` with **no `dataDir`**, so the database is in memory only |
| So when is it regenerated? | **Every single time the engine starts.** `initdb`, `SCHEMA_SQL` and `SEED_SQL` run on every visit, seeding 22,685 employees and 4,537 departments |
| What does that cost? | It is inside the warm figure already measured: **about 1.9 seconds** from Run to first result, every visit, warm cache or cold |
| What is the upside? | `S7`'s eviction risk does not apply to the database: there is nothing to evict, nothing to migrate, and `SEED_VERSION` can change between releases without a stale-data path existing. A learner cannot end up querying last release's rows |
| What is the downside? | 1.9 s is paid on every visit, and any learner-created state inside the database is gone on reload. v0.1 has no learner-created database state — the engine is read-only by the `WRITE_KEYWORDS` blocklist — so nothing is currently lost |
| Where does learner **progress** live? | `localStorage` only, via `BrowserStore`: one `odyssey:workspace:<lessonId>` snapshot plus a breadcrumb, deliberately in the **same** store so `S7`'s "IndexedDB and localStorage are evicted together" cannot produce a phantom-loss report |
| What does the learner see if it is gone? | `outcomeMessage({kind:'lost'})`: *"Your work was removed by the browser. Export your queries to keep them next time."* |
| **Open defect this exposes** | **That message tells the learner to export, and Odyssey has no export.** There is no export control anywhere in `apps/web/src`. The copy promises an affordance that does not exist, which is exactly the kind of claim this product is built not to make. It is also half of criterion `Q-G4` |

---

## 7. What this document changed in the product

**Nothing.** It is measurement and inspection only.

The two defects it named — no export control, and `Q-G3`'s missing prediction lock — were carried
into `02-sql-studio-acceptance-matrix.md` and **both were then fixed in the same session**, in
separate work recorded there. This document deliberately still reads as the measurement that found
them.

## 8. Reproducing the numbers

```
cd apps/web && npx vite build && npx vite preview --port 4173 --strictPort
# in another shell, from the repository root:
node scripts/measure-warm-cache.mjs <fresh-profile-dir> <out.json> 400
```

The script prints one JSON line per visit and writes the array to `<out.json>`. It takes about
three minutes, nearly two of which are visit 4's throttled cold start.
