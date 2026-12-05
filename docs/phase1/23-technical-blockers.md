# Technical blockers and options — analysis for owner decision

| | |
|---|---|
| **Purpose** | Set out every option against each technical blocker Phase 1 found, with the evidence for and against, so the owner can choose |
| **Scope** | **Analysis only.** No technology is selected here. No NFR is weakened here. Both are owner decisions |
| **Basis** | Phase 1's executed evidence. **No new spike was run for this document** |
| **Where research is still needed** | Stated as a **proposed investigation** requiring separate authorisation (§8). None was performed |
| **Written** | 2026-12-04 |

**Every option below is evaluated on the ten dimensions the brief names**, split across two tables per
blocker because ten columns do not read. Dimensions 1–5: technical feasibility, performance, browser
compatibility, mobile compatibility, offline capability. Dimensions 6–10: security and isolation,
maintenance burden, educational suitability, operational complexity, evidence gaps.

---

## 1. Blocker 1 — PGlite fails `NFR-102` and `NFR-103`

### 1.1 What is actually broken, stated precisely

| | |
|---|---|
| `NFR-102` | Repeat visit, assets cached, **≤ 1.5 s**. Measured **2,325 ms** for the executing path. **Fails by 825 ms** |
| `NFR-103` | Engine ready from page load **≤ 3 s**. Best observed **3,788 ms** first visit. **Fails by 788 ms** |

**The failure is not a transfer problem, and this is the single most important technical fact Phase 1
produced.** With every asset served from disk cache — 4 cache hits, proper `Cache-Control: immutable`
and `ETag` — **engine-ready still measured 2,296–2,424 ms.** The residual is WebAssembly
instantiation plus PostgreSQL boot.

`[CONSTRAINT]` **No cache, no CDN, no compression and no network can remove it.** Faster bandwidth
moves `NFR-103`'s first-visit figure; it cannot move `NFR-102`'s warm figure, because on a warm visit
there is almost no network left to optimise. **With a perfect cache, PGlite's boot alone consumes
roughly 1.5× `NFR-102`'s entire budget.**

### 1.2 What this does and does not mean

| | |
|---|---|
| **It does mean** | `NFR-102` as written is **unachievable with PGlite**, and `NFR-103` is unachievable on first visit on the most favourable hardware tested |
| **It does not mean** | PGlite is unusable. 2.3 s to a working PostgreSQL in a browser tab is a remarkable engineering result; it is simply larger than the number Phase 0 wrote down before measuring |
| **It does not mean** | The NFRs are wrong. They were written `[UNVALIDATED]` precisely so measurement could test them. **Measurement tested them and they failed.** Which of the two moves is the owner's decision, not a technical conclusion |
| **The forced choice** | **Either** `NFR-102`/`NFR-103` are revised, **or** the engine changes, **or** the executing path stops being on the critical path. These are the only three shapes of answer |

`[CONSTRAINT]` **This document does not revise an NFR and does not pick an engine.** `20` §7 states
the revision options; `17` item 1 states the engine decision. Both are listed in the consolidated
owner package (`25`).

---

## 2. Blocker 2 — alternative SQL execution approaches

Seven options. **`O-1` is the measured status quo; everything else is partly or wholly unmeasured**,
and that is marked in every row.

### 2.1 The options

| | Option | What it is | Evidence status |
|---|---|---|---|
| **`O-1`** | **PGlite in the main thread** | Phase 1's configuration | **Fully measured** |
| **`O-2`** | **PGlite in a Web Worker, pre-warmed** | Boot starts on page load; the UI never blocks on it | **Unmeasured hypothesis** |
| **`O-3`** | **sql.js (SQLite)** | 0.30 MiB brotli, **86 ms** cold boot | Payload and runtime measured; **teaching consequence measured too** |
| **`O-4`** | **`@sqlite.org/sqlite-wasm` + OPFS** | Official SQLite build, 0.47 MiB brotli | Payload measured; nothing else |
| **`O-5`** | **Server-side PostgreSQL** | Real engine on a backend; the browser sends SQL | **Unmeasured. Contradicts local-first** |
| **`O-6`** | **Hybrid — SQLite fast path, PGlite on demand** | SQLite for ordinary execution; PGlite loaded only for plan-inspection lessons | **Unmeasured** |
| **`O-7`** | **Recorded plans + live results** | Results executed locally on SQLite; the *plan* shown is a pre-recorded PostgreSQL plan | **Provenance consequence is known and severe** |

### 2.2 Dimensions 1–5

| | Technical feasibility | Performance | Browser compatibility | Mobile | Offline |
|---|---|---|---|---|---|
| `O-1` | **Proven** — 15 queries, 25 stages, 0 failures | **3.66 MiB / 9,019 ms Node boot / 2.3 s warm browser.** Fails 2 NFRs | Needs COOP/COEP headers; worked in Chromium | **95,929 ms on 3G.** Untested on a real device | **Yes** once cached |
| `O-2` | **Plausible, unproven.** PGlite is documented as worker-capable | **Cannot reduce boot cost.** Can move it off the critical path and stop main-thread blocking | Same as `O-1` + worker support (universal) | Same payload; **a slow CPU still pays the boot** | Yes |
| `O-3` | **Proven** | **0.30 MiB / 86 ms.** 12× smaller compressed, ~105× faster boot | Widest of all options | **Best** — the only option that plausibly meets a 3G budget | Yes |
| `O-4` | Build measured; **integration not attempted** | 0.47 MiB brotli; boot unmeasured | Needs OPFS (modern browsers only) | Unmeasured | Yes, with OPFS |
| `O-5` | **Proven technology, wrong shape** — a trivially solved engineering problem | **Latency per query instead of boot once.** Zero client payload | Universal — no WASM at all | **Best for payload, worst for connectivity** | **No. Breaks it entirely** |
| `O-6` | **Plausible, unproven.** Two adapters behind one interface — which `S18`'s conformance contract already anticipates | Fast path 86 ms; plan lessons pay the full 2.3 s **only when opened** | Union of `O-1` and `O-3` | Reading and ordinary execution fine; plan lessons as bad as `O-1` | Yes |
| `O-7` | Feasible | **Cheapest of all** | Universal | Best | Yes |

### 2.3 Dimensions 6–10

| | Security / isolation | Maintenance | **Educational suitability** | Operational complexity | Evidence gaps |
|---|---|---|---|---|---|
| `O-1` | **In-browser, no server trust.** Learner SQL cannot touch anyone else's data | PGlite is young; PostgreSQL underneath is not | **Best available.** `EXPLAIN (ANALYZE, FORMAT JSON)` with per-node `Actual Rows` is what made `S4`'s refusal rule possible | Static hosting + 2 headers | Mid-range device; iOS; real-user boot distribution |
| `O-2` | Same as `O-1` | + worker message protocol, + error propagation across the boundary | Same as `O-1` | Same | **Whether the residual is compile or `initdb` is not isolated.** See `P-1` |
| `O-3` | Same as `O-1` | Mature, stable | **This is where it fails.** `EXPLAIN QUERY PLAN` gives **no actual row counts** — so `S4`'s divergence detection, the refusal rule and `Q-2`'s provenance demonstration all **lose their evidence source** | Simplest | What teaching is still possible without actual rows |
| `O-4` | Same as `O-1` | Official SQLite team; strongest provenance of any option | **Same failure as `O-3`** — it is SQLite | + OPFS lifecycle | Nearly everything |
| `O-5` | **Inverts the model.** Arbitrary learner SQL now runs on infrastructure: needs sandboxing, resource limits, statement timeouts, abuse controls | A service to run, patch, monitor and pay for | **Equal to `O-1`, possibly better** — a real PostgreSQL, real plans, real statistics, no WASM compromise | **Highest.** Hosting, scaling, cost per learner, uptime | Cost per learner; latency per query; abuse surface |
| `O-6` | Same as `O-1` | **Two engines to track, two adapters to keep conformant** | **Preserves honest decomposition where it is needed and pays for it only there** | Moderate | Whether lessons split cleanly into "needs plans" and "does not" |
| `O-7` | Same as `O-3` | Low | **Directly attacks the product's thesis.** A recorded plan is `curated`, not `real`. The learner would be shown a plan **that did not come from their execution** — exactly the dishonesty the refusal rule exists to prevent | Low | None needed. The objection is principled, not empirical |

### 2.4 What the evidence says, without choosing

1. **`O-3` and `O-4` are not performance options; they are product options.** The engine trade is
   **not** "small and fast versus big and slow". It is **"small and fast versus able to prove what the
   engine actually did"**. `S4` established that the honest-decomposition feature — the product's
   differentiator — rests on per-node `Actual Rows`, and SQLite does not provide them. **Choosing
   SQLite on performance grounds silently chooses a different product.** Phase 1's clearest
   contribution to this decision is making that visible before it is made by accident.
2. **`O-7` should be rejected on principle, and this document says so plainly** because it is the one
   option that conflicts with a decision the owner has already made. `Q-2` holds that provenance
   describes the claim; a recorded plan presented against a learner's own execution is a claim the
   evidence does not support.
3. **`O-2` and `O-6` are the only options that attack the blocker without changing the product**, and
   **neither is measured.** `O-2` cannot make boot cheaper, only invisible — which may be sufficient,
   since `NFR-102`/`NFR-103` are written about *engine ready*, and a learner reading a lesson does not
   care when the engine finished if it finished before they pressed Run. **That is a product framing
   question as much as a technical one.**
4. **`O-5` is the option most likely to be dismissed too quickly.** It solves the payload problem
   completely, gives better plan fidelity than any WASM option, and removes an entire class of
   browser-compatibility risk. It costs offline capability, money per learner, and an abuse surface.
   **It contradicts the local-first principle, which is an owner decision rather than a technical
   fact.**

---

## 3. Blocker 3 — browser startup and WASM performance

### 3.1 What is measured, and the gap in the middle

| Measurement | Value | Condition |
|---|---|---|
| PGlite cold boot, Node, no network | **9,019 ms** | Assets local, module already imported |
| Engine ready, browser, unthrottled, cache disabled | **3,788 ms** | First visit |
| Engine ready, browser, **warm cache** | **2,296 ms** | 4 disk-cache hits |
| Module import alone, Node | 336 ms | — |

`[CONSTRAINT]` **The browser boots PGlite ~4× faster than Node does, and Phase 1 did not establish
why.** Plausible causes — V8's WASM tiering differing between hosts, Node's startup accounting
including work the browser attributes elsewhere, filesystem versus fetch for the datadir — were not
tested. **Any plan built on the 9,019 ms figure is built on the wrong number for the browser case.**

**The 2,296 ms warm residual has never been decomposed.** It contains at minimum: WASM compilation (or
its cached retrieval), module instantiation, PostgreSQL `initdb` or datadir restore, and extension
loading. **Nobody knows the split.** Every option below targets one of those components, and **without
the split there is no way to know which option would help.** This is the most consequential evidence
gap in the technical analysis, and it is `P-1`.

### 3.2 Options

| | Option | Dimensions 1–5 | Dimensions 6–10 |
|---|---|---|---|
| **`S-1`** | **`instantiateStreaming` with correct MIME** | Feasible, standard; compiles during download. **Helps first visit only** — warm visits have no download. Universal support. No mobile or offline change | No security change. Negligible maintenance. No educational change. Requires the server to send `application/wasm` — which the product must own, as `20` §0 showed for cache headers. **Gap: whether PGlite's loader already does this** |
| **`S-2`** | **Rely on browser WASM code caching** | Already in play on the warm run; **the 2,296 ms residual is what remains after it**. Chromium and Firefox cache compiled modules; Safari's behaviour unverified | No change to anything. **Gap: how much of the residual it already removed — unknown, because the split is unknown** |
| **`S-3`** | **Pre-initialised datadir instead of `initdb`** | **The most promising untested lever.** `S1` measured the `initdb` payload cost at **+0.11 MiB brotli (3.55 → 3.66)**; its *time* cost was never isolated. If boot is dominated by `initdb`, shipping a dumped datadir could remove most of it | Same isolation. Maintenance: a build artefact to regenerate per PGlite version — and `S17` showed version pairs must be tracked anyway. **Educationally neutral.** Gap: the entire time measurement |
| **`S-4`** | **Worker pre-warm** (= `O-2`) | Cannot reduce cost; removes main-thread blocking and starts the clock earlier | **Changes what the NFR measures rather than the time it takes.** See §2.4 item 3 |
| **`S-5`** | **Boot on first Run rather than on page load** | Trades a 2.3 s wait at load for a 2.3 s wait at the moment the learner acts | **Educationally worse in a specific way:** the delay lands on the learner's first act of agency. `Q-G2` requires every state to name a next action — a 2.3 s unexplained pause after pressing Run is exactly the state that must not be silent |

### 3.3 The honest summary

**Four of the five options cannot be ranked, because the residual has never been decomposed.** `S-3`
is the one with a plausible mechanism and a measurable payload precedent. **Phase 1 cannot say whether
any of them closes an 825 ms gap**, and this document will not guess.

---

## 4. Blocker 4 — caching and asset delivery

### 4.1 What was measured, including something unexplained

The warm-cache run produced a result that has not been accounted for:

| Visit | Bytes transferred | Disk-cache hits |
|---|---|---|
| 1 — cold, cache disabled | **15,892,299** | 0 |
| 2 — warm, cache **enabled** | **9,469,526** | **4** |
| 3 — warm again | 9,470,046 | 4 |

`[CONSTRAINT]` **A warm visit with working cache headers still transferred 9.47 MB.** Caching removed
~6.4 MB and four requests — and **the majority of the payload crossed the wire again anyway.** `20`
reported this run as closing the `NFR-102` gate, which it did, and **did not ask why 9.47 MB was
re-fetched.** That is an audit-grade omission in Phase 1's own record, now stated.

Candidate explanations, **none tested**: the largest `.wasm` or `.data` asset exceeding a per-resource
cache limit; a request carrying a cache-busting query string; `Range` requests not served from cache;
the datadir fetched through a path the cache headers did not cover. **The one thing the measurement
does establish is that the first-visit saving is real but partial, and the product cannot assume a
warm visit is cheap.** This is `P-2`.

### 4.2 Options

| | Option | Dimensions 1–5 | Dimensions 6–10 |
|---|---|---|---|
| **`C-1`** | **Immutable hashed URLs + long `max-age`** (measured) | Works; 4 hits, 1.57× total speedup. Universal. Helps mobile repeat visits. Prerequisite for offline | **Proven, cheap, mandatory whatever else is chosen.** `20` §0: a server with no cache headers gave **zero** hits and re-downloaded everything. **Caching is a configuration the product owns, not a browser default** |
| **`C-2`** | **Service worker with explicit pre-cache** | Feasible; **gives control the HTTP cache does not** — including over the 9.47 MB that `C-1` did not hold. Universal in modern browsers | Adds a lifecycle and a cache-invalidation failure mode — **and `S7` already showed browser storage is not durable**, so a service worker cache can be evicted too. Moderate maintenance. **Gap: everything** |
| **`C-3`** | **CDN with brotli at the edge** | Measured locally at **q5: 3.45× on 3G, 95,929 ms**. Helps first visit on slow links | Operational cost; `Vary: Accept-Encoding` correctness. **Cannot touch the warm residual** |
| **`C-4`** | **Split the engine into lazily fetched chunks** | `S1` measured lazy loading: **first content stays 0.2–0.6 s across a 22× bandwidth range.** Proven for the *reading* path | **Already validated as the mitigation for reading, and it rescues nothing for execution** — `01` §4 is explicit. Do not confuse the two |
| **`C-5`** | **Compress harder (q11 rather than q5)** | Census measured 3.66 MiB at q11 vs **4.47 MiB transferred** at q5 — an **18% payload difference** | **A real, unclaimed saving**, at CDN CPU cost. Does not change the warm residual, and 18% of a 96 s 3G load is ~17 s — material on 3G, irrelevant on broadband |

---

## 5. Blocker 5 — CodeMirror and `@codemirror/lang-sql` maintenance

### 5.1 The position, stated without spin

| | |
|---|---|
| **What `S6` measured** | CodeMirror beats Monaco on **size (7.4× compressed)**, **keyboard** (Monaco traps plain Tab), and **schema-aware completion** (works from one option; Monaco needs a hand-written provider) |
| **What `S16` measured** | **All CodeMirror GitHub repositories archived 2026-04-15.** `S16`'s pre-committed health bar scores this **FAIL** |
| **What was then verified** | **The project did not die — it moved.** `@codemirror/view` **6.44.2 published 2026-11-26**, 263 versions, development at `code.haverbeke.berlin`. Issue triage **19 of 20 answered — the best in the register** |
| **Bus factor** | **1.** Against Monaco's 16 |
| **The actual problem** | **`@codemirror/lang-sql` last published 2026-04-13 — ~8 months.** It is the package carrying the winning feature |

`[CONSTRAINT]` **The health rule produced a FAIL that the facts do not support, and a real risk the
rule did not name.** A pre-committed bar that fires on the wrong signal is worth more than one tuned
after the fact — but **"archived on GitHub" is a proxy for abandonment, and this project falsified the
proxy.** The genuine exposures are a **bus factor of 1** and **one stale package**, and `R26` was
raised for exactly that.

### 5.2 Options

| | Option | Dimensions 1–5 | Dimensions 6–10 |
|---|---|---|---|
| **`E-1`** | **Adopt CodeMirror, watch `lang-sql`** | All of `S6`'s measured advantages. 0.121 MiB brotli | **Lowest effort, accepts `R26`.** Requires a named review trigger, not good intentions. Maintenance: monitoring |
| **`E-2`** | **Adopt, and vendor `lang-sql`** | Same behaviour | **MIT and small, so vendoring is legally and practically available.** Converts an external dependency into owned code — **and owned code is owned forever.** Educationally neutral |
| **`E-3`** | **Adopt, write the SQL mode ourselves** on CodeMirror's parser primitives | Same editor, no `lang-sql` | Highest effort of the CodeMirror options. **But the product needs a SQL grammar anyway** — `S3` evaluated three parsers — so a single owned grammar serving both editor and parser is **architecturally attractive and entirely unscoped** |
| **`E-4`** | **Monaco with `tabFocusMode`** | **0.894 MiB brotli — 7.4× the cost**, which is ~24% of PGlite's entire payload for an editor. Keyboard fixable by configuration | **Best supply-chain health: 16 maintainers, Microsoft.** Costs schema completion (hand-written provider) and a quarter of the payload budget. **The keyboard trap is a WCAG 2.1.2 concern on the path to `execute`** and must be configured and tested, not assumed |
| **`E-5`** | **Editor behind an interface** | — | **Not an alternative — a prerequisite for all four.** `S18`'s conformance pattern already demonstrates the technique. Makes `E-1` → `E-4` reversible instead of structural |

**What this document will not do:** declare `lang-sql`'s eight-month silence either safe or fatal.
Eight months is **not** abandonment for a stable grammar package; it **is** longer than the register's
bar allows. **`E-5` makes the question affordable to get wrong**, which is the strongest statement the
evidence supports.

---

## 6. Blocker 6 — mobile and low-bandwidth feasibility

### 6.1 What is known

| Measured | Value |
|---|---|
| Time to first content, 3G | **601–621 ms** — and **flat across a 22× bandwidth range** |
| Engine ready, 3G, brotli | **95,929 ms — 1 min 36 s** |
| Engine ready, Slow 4G, brotli | **26,503 ms** |
| CodeMirror layout at 375 / 360 / 768 px | **No overflow, no horizontal scroll, tap-to-type works** |
| CodeMirror default content font | **13 px** — below the 16 px mobile convention |
| **Not measured** | Soft keyboard · any real device · any mid-range CPU · iOS/Safari anything |

`[CONSTRAINT]` **The reading path is genuinely mobile-feasible and the executing path is not.** 621 ms
to first content on 3G is a good result that lazy loading earned. **Ninety-six seconds to a usable
engine is not a slow experience; it is a different product on that device.**

And one finding generalises past mobile: the first mobile run reported a **981 px viewport on a 375 px
profile** because the test page lacked `<meta name="viewport">`. **Nothing errored.** A missing tag
silently defeated every responsive decision beneath it — and `Q-G5` is a gate the product can fail
while every component passes.

### 6.2 Options

| | Option | Dimensions 1–5 | Dimensions 6–10 |
|---|---|---|---|
| **`M-1`** | **Reading on mobile, execution opt-in behind an honest warning** | Works on measured evidence. 621 ms first content; execution offered with its real cost stated | **Honest and consistent with the product's thesis** — the same principle as the refusal rule, applied to a device. **Educationally partial: a learner on a phone gets less.** Zero new technology |
| **`M-2`** | **Server-side execution for mobile only** (= `O-5`, scoped) | Removes the payload entirely on the constrained device | **Two execution paths means two provenance stories, and `S17`'s envelope would have to cover both.** Operationally the heaviest option |
| **`M-3`** | **SQLite on mobile, PostgreSQL on desktop** | Best performance per device | **Reject on educational grounds unless the owner overrules:** the mobile learner would get a **weaker honesty guarantee** — no actual-row plan detail, so no refusal rule. **The product's integrity would vary by device**, which is harder to defend than offering less |
| **`M-4`** | **Full parity** | Requires Blocker 1 solved first | Cannot be chosen independently; **it is Blocker 1's outcome** |

**Prerequisite for all four, independent of the choice:** a viewport meta tag, a ≥16 px input font,
≥44 px tap targets, and **one real mid-range Android device measured once**. That last item is `P-3`,
and it is cheap.

---

## 7. What this document deliberately does not do

| | |
|---|---|
| **Select a technology** | Not done. Seven execution options, five startup options, five caching options, five editor options and four mobile options are presented **as options** |
| **Weaken an NFR** | Not done. `NFR-102` and `NFR-103` are recorded as **failing against measurement**. `20` §7 lists the revision shapes; the choice sits in the owner package |
| **Run new research** | Not done. Every unmeasured claim above is marked unmeasured, and the research needed is in §8 as a **proposal requiring separate authorisation** |
| **Treat a hypothesis as a finding** | `O-2`, `O-6`, `S-1`…`S-3`, `C-2`, `E-3` are **hypotheses with mechanisms**, labelled as such in every row |

---

## 8. Proposed investigations — each requiring separate authorisation

**None of these has been executed.** They are scoped so the owner can authorise individually.

| | Question | Method | Effort | What it would decide |
|---|---|---|---|---|
| **`P-1`** | **What is the 2,296 ms warm residual made of?** | Instrument PGlite boot with `performance.mark` around module fetch, compile, instantiate, `initdb`/datadir, extension load. Warm cache, three runs | **~2 h** | **Whether Blocker 1 is addressable at all.** Every option in §3 targets one component; without the split, none can be ranked. **The highest-value technical hour available** |
| **`P-2`** | **Why did a warm visit still transfer 9.47 MB?** | Per-request CDP log on visit 2: URL, size, `fromDiskCache`, response headers | **~1 h** | Whether `C-1` is sufficient or `C-2` is needed |
| **`P-3`** | **How does a real mid-range phone behave?** | One Android device, one 3G-throttled run, soft keyboard exercised, boot timed | **~1 h**, needs a device | `Q-G5`, `NFR-101`'s "mid-range" clause, and whether `M-1` is honest about its own cost |
| **`P-4`** | **Does a pre-initialised datadir cut boot time?** | Dump an initialised datadir, load from it, compare against `initdb` | **~3 h** | Whether `S-3` closes the 825 ms `NFR-102` gap. **Depends on `P-1`** |
| **`P-5`** | **What can still be taught without actual-row plans?** | Re-run `S4`'s 15-query corpus on sql.js; record what the refusal rule can and cannot certify | **~4 h** | **The real cost of `O-3`/`O-4`** — currently asserted from `S4`'s mechanism rather than measured on SQLite |
| **`P-6`** | **Is `@codemirror/lang-sql` maintained or dormant?** | Query the self-hosted repository for commits, open issues and governance since 2026-04-13 | **~1 h** | `E-1` versus `E-2`. Already listed in `00` §7 item 8 |

`[CONSTRAINT]` **`P-1` gates the Blocker 1 decision.** The owner can revise an NFR or change engine
without it — but choosing *how to fix PGlite* is not possible until the residual is decomposed. **If
only one investigation is authorised, it should be `P-1`.**
