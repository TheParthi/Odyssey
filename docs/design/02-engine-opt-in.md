# The engine opt-in, and how Odyssey decides whether to ask

**Status** — implemented, 5 December 2026 · **Governs** ADR-0007 §4 · **Code**
`packages/engine-sql/src/connection.ts`, `apps/web/src/studios/sql/useEngine.ts`,
`apps/web/src/studios/sql/EngineGate.tsx`

---

## 1. The requirement, in the owner's words

> *"On slow connections, execution must be an explicit, informed learner action. Communicate
> the actual download and startup cost honestly before the learner opts in. Do not silently
> launch a large engine download. Do not pretend execution is available before the engine is
> ready."*
>
> *"Do not rely on a single arbitrary network-speed threshold. Document the detection strategy,
> its limitations, and fallback behaviour."*

## 2. What the engine costs, measured

| | Raw | gzip | brotli |
|---|---|---|---|
| `pglite.wasm` | 9.03 MiB | 3.23 MiB | 2.53 MiB |
| `pglite.data` | 6.01 MiB | 1.79 MiB | 1.02 MiB |
| `initdb.wasm` | 292 KiB | 126 KiB | 106 KiB |
| engine JS and worker | 1.04 MiB | 289 KiB | 180 KiB |
| **Total** | **16.34 MiB** | **5.42 MiB** | **3.84 MiB** |

Measured on 5 December 2026 from the installed package and a production build. The panel
quotes brotli first and names gzip as the alternative, because which one a learner gets is
their server's decision and not ours.

Reading a lesson downloads **none** of it. The initial download is **93.2 KiB gzip** of
JavaScript, and `scripts/check-budget.mjs` fails the build if the engine appears in it.

## 3. The detection strategy

There is exactly one browser API that reports connection quality — `navigator.connection`,
the Network Information API — and it is **not** a speed test. `effectiveType` is a bucket
(`slow-2g`, `2g`, `3g`, `4g`) that the browser derives from recent throughput and round-trip
observations. It is advisory, it lags reality, and **two of the three major browser engines do
not implement it at all.**

So Odyssey does not compute a speed and compare it to a threshold. It derives a **posture**,
and records its own confidence in that posture:

| Reading | Posture | Confidence | Why |
|---|---|---|---|
| `saveData` is set | **ask first** | reported | The learner has already told their browser to spend less data. Overriding that would be rude, whatever the speed |
| `effectiveType` is `slow-2g`, `2g` or `3g` | **ask first** | reported | This is the case the requirement is about |
| `effectiveType` is `4g` | **one tap** | reported | No confirmation step, but the cost is still printed on the control. Nothing downloads without a click |
| `effectiveType` is an unrecognised value | **ask first** | unknown | A value we do not understand is not evidence of speed |
| No `navigator.connection` at all | **ask first** | unknown | **The fallback. Conservative, and the learner decides** |

**Neither posture downloads silently.** The difference is whether a confirmation panel appears
between the learner's click on *Run* and the download. `one-tap` means their click on *Run* is
itself the informed action, because the control says what will happen.

The posture is re-derived when the browser fires `change` on the connection object, so a
learner who walks out of wifi is not held to a decision made on a different network.

## 4. The limitations, stated plainly

1. **`effectiveType` is an estimate, and it can be wrong in both directions.** A `4g` reading
   on a congested network will overpromise; a `3g` reading on a connection that has since
   improved will underpromise. Odyssey therefore never shows `effectiveType` as a speed, only
   as the reason it is asking.
2. **Firefox and Safari report nothing.** For a large share of learners the fallback *is* the
   strategy, which is why the fallback asks rather than assumes.
3. **`downlink` is rounded** to the nearest 25 kbps multiple and capped, deliberately, to
   limit fingerprinting. The time estimate built from it is labelled `estimate` and is
   suppressed entirely when `downlink` is absent.
4. **The estimate's error bars are real and known.** `S1` measured a 3G download of this
   engine taking **95,929 ms** against an expectation of roughly 80 s. The panel says so
   rather than presenting its arithmetic as a forecast.
5. **A VPN, a proxy or a captive portal can make every reading meaningless.** Nothing detects
   this, and nothing claims to.
6. **None of this gates reading.** The lesson, its exercises that do not need an engine, the
   schema, the curriculum and the learner's saved query are all available with no engine and
   no network reading at all.

## 5. Progress, and why there is sometimes no percentage

The download reports **measured bytes**, always. It reports a **total** only when the response
is not content-encoded.

`Content-Length` describes bytes on the wire; `response.body` yields bytes after the browser
has decompressed them. For a 9 MB WASM file served with brotli those are different numbers by
a factor of three, and dividing one by the other produces a bar that races past 100% and
stalls. So when the response is encoded, the interface shows bytes-so-far with **no
percentage**, says why in one sentence, and names the uncompressed total to expect.

A progress bar that lies about how far along it is costs more trust than no bar at all.

## 6. Not asking twice

A learner who accepts is recorded in `localStorage` under `odyssey:engine-optin` and is never
asked again, on any visit, on any connection. Declining is not recorded as a refusal: they
chose to keep reading, and pressing *Run* later is them asking again, which is not the same as
Odyssey nagging.

If `localStorage` is unavailable — private browsing, storage disabled — the choice holds for
the session and the learner may be asked again next visit. That is the honest consequence of
not being able to remember, and it fails toward asking rather than toward downloading.

## 7. Never claiming readiness early

The engine has exactly four externally visible states, and the interface renders each one
distinctly: `not-requested`, `loading` (with measured bytes), `cancelled`, `failed` (with the
real reason), and `ready`. `ready` is set **after** the worker has answered an `init` message,
PGlite has resolved `waitReady`, the schema has been created, the data has been seeded and the
seeded row counts have been checked against the manifest. Until all of that has happened the
interface says the engine is not ready, and the Run control leads to a state message rather
than to a result.

`[LIMITATION]` PGlite 0.6.1 exposes no way to cancel a statement that is already running.
Cancellation is offered during the **download**, where it works, and is not offered during
execution, where it would be a button that does nothing. Disposing of the engine is the only
way to stop a running query and it ends the session; the interface says this rather than
hiding it.
