# ADR-0010 — Delivery: the reading path never waits for the engine, and caching is the product's job

| | |
|---|---|
| **Status** | **Proposed** — awaiting owner review of the Phase 2 architecture package |
| **Date** | 2026-12-05 |
| **Phase** | 2 (architecture) |
| **Related** | `phase1/01-s1-engine-benchmark.md` · `phase1/20-nfr-validation.md` · `phase1/23-technical-blockers.md` §3–§4 · `Q-3` · `R5` · `AC-Q-C14-1`…`-5` |

---

## Context

`Q-3` approved a five-item low-bandwidth floor. `S1` tested it and produced the programme's sharpest
split:

| Measured | Value |
|---|---|
| Time to first content, 3G (400 Kbps / 400 ms) | **601–621 ms**, and **flat across a 22× bandwidth range** |
| Time to engine ready, 3G, **brotli, measured** | **95,929 ms** — 1 min 36 s |
| Time to engine ready, Slow 4G, brotli | **26,503 ms** |
| Time to engine ready, unthrottled, first visit | **3,788 ms** |
| **Time to engine ready, warm cache, 4 disk hits** | **2,296 ms** |
| Transferred payload at brotli q5 | **4.47 MiB** · at q11: 3.66 MiB |

`20` §2 established the consequence that no delivery work can escape: **with every asset cached, the
residual is WebAssembly instantiation and PostgreSQL boot, not transfer.** `NFR-102` fails by 825 ms
and `NFR-103` by 788 ms, and **no cache, CDN or compression can change that.**

## Decision

### 1. The reading path and the executing path are separate products of the build

`AC-Q-C14-1` requires a lesson to render without the engine loaded. `S1` measured it satisfiable:
**2,608 bytes inline produced first content in 202–621 ms**, with the heading, objectives and
prerequisites all present.

**Therefore:**

| | |
|---|---|
| The initial chunk contains | Shell, routing, lesson text, schema view, the editor's **static** surface |
| The initial chunk **must not** contain | The engine, the SQL parser, or anything that transitively imports either |
| The engine loads | On an explicit learner action, in its own chunk, with measured progress |

Enforced by a **build-time budget check**, not by reviewer discipline: if the entry chunk grows past
its budget, or if the engine appears in it, **the build fails.** ADR-0011 owns the check.

### 2. Engine loading is an announced state, never a silent wait

`Q-G2` requires every state to name a next action. On a 3G connection this state lasts **96 seconds**.

- The engine load is **learner-initiated** and states its cost before starting
- Progress is reported from real bytes, not an indeterminate spinner
- It is **cancellable**, and cancelling returns to a working reading experience
- Failure names a next action

`[CONSTRAINT]` **`AC-Q-C14-3` — streamed byte progress — is recorded as unexecuted in Phase 1**
(`00` §2). It is specified here and remains unmeasured until the real build exists.

### 3. Caching is a server configuration the product owns

`20` §0 measured this rather than assuming it. The original test server sent **no `Cache-Control`, no
`ETag` and no `Content-Length`**, and a warm visit recorded **zero disk-cache hits and 9.85 MB
re-downloaded.** With correct headers the same visit got **4 hits**.

**So the deliverable includes the server configuration**, not just the files:

```
Cache-Control: public, max-age=31536000, immutable   # hashed asset filenames
ETag: <content hash>
Content-Length: <bytes>                              # not chunked
Vary: Accept-Encoding
Content-Encoding: br                                 # brotli, with gzip fallback
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Shipped as reference configuration for nginx and Caddy. **ADR-0003 commits Odyssey to being
self-hostable; a self-hoster who serves it without these headers gets the zero-hit result above.**

`[CONSTRAINT]` **A warm visit still transferred 9.47 MB with 4 cache hits, and Phase 1 never
established why** (`22` `A10`). Proposed investigation `P-2`, ~1 h. **The repeat visit is not yet
understood and must not be assumed cheap.**

### 4. Brotli quality is a measured 18% decision

`S1` measured **3.66 MiB at q11** (census) against **4.47 MiB transferred at q5** (realistic CDN) — an
**18% difference**. On a 96-second 3G load that is ~17 seconds; on broadband it is irrelevant.

**Pre-compress at q11 at build time** and serve the artefact. This moves the cost to the build, where
it is paid once, instead of to the edge, where it is paid per request or skipped.

### 5. `NFR-101` is split, as measurement requires

`20` §1 found `NFR-101` **ambiguous as written** — it does not say *interactive for what*. Two metrics
replace it:

| Metric | Measured baseline |
|---|---|
| `time-to-first-content` | 202 ms unthrottled · **621 ms on 3G** |
| `time-to-engine-ready` | 3,788 ms first visit · 2,296 ms warm · **95,929 ms 3G brotli** |

`AC-Q-C14-5` already required them reported separately. **Both are `[UNVALIDATED]` as targets and
remain so**; this ADR names what is measured, not what is promised.

`[CONSTRAINT]` **`NFR-102` and `NFR-103` are left recorded as FAILING and are not revised here.**
`25` `D-12` recommends holding them unrevised until the engine is chosen, so they keep constraining
that choice. **Revising a target because it was missed is `R25`.**

> `[FOLLOWED UP 2026-12-05]` The engine was chosen — `D-1` → PGlite, with both failures visible —
> and the hold therefore ended. [ADR-0007](ADR-0007-sql-execution-engine.md) §5 records the two
> revisions, neither of which relaxes a target number. The paragraph above is left as written
> because it is the reason the targets were still failing when the choice was made.

## Consequences

| | |
|---|---|
| **Enables** | A delivery architecture implementable now; the reading path works on any connection |
| **Costs** | Build complexity: chunk budgets, pre-compression, a failing-build budget gate |
| **Accepts** | **The executing path on 3G is bad and the product will say so** (ADR-0007's open question decides how it is offered) |
| **`R5` (payload)** | Mitigated **for reading, and not for execution.** `01` §4 is explicit: lazy loading rescues the reading path and offers **no rescue** for the engine path |
| **Depends on ADR-0007** | Only for the engine chunk's size. The structure holds for any engine |

## Alternatives considered

| Alternative | Why not |
|---|---|
| Load the engine eagerly at startup | `S1` measured 95,929 ms on 3G. Every learner on a slow link waits before reading one word |
| Rely on browser caching defaults | `20` §0 measured the default: **zero hits, everything re-downloaded.** Caching is configuration, not a default |
| Serve at brotli q5 and accept 4.47 MiB | Leaves a **measured 18%** on the table for build CPU that is paid once |
| A service worker for precise cache control | **Genuinely attractive and unmeasured** — it would also address the 9.47 MB gap. `S7` showed browser storage is evictable, so a service-worker cache can be evicted too. `23` §4 `C-2`; **not chosen without evidence** |
| Weaken `NFR-102`/`NFR-103` so delivery "passes" | `R25`. They stay failing until the owner decides |

## Evidence still needed

| | |
|---|---|
| **`P-2`** — why a warm visit still transferred 9.47 MB | ~1 h. **Decides whether §3 suffices or a service worker is needed** |
| **`P-1`** — what the 2,296 ms residual is made of | ~2 h. Decides whether anything can close the `NFR-102` gap |
| `AC-Q-C14-3` streamed byte progress | Specified, unmeasured |
| Real mid-range device | `H-8`. **Every figure above is from one developer laptop with an SSD** |

## Review condition

**Revisit if:** `P-1` shows the residual is dominated by something removable · `P-2` shows the HTTP
cache cannot hold the engine, forcing the service worker · the engine decision changes the payload by
more than an order of magnitude.
