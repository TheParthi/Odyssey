# Phase 1 research limitations, unresolved assumptions, and reproduction instructions

| | |
|---|---|
| **Purpose** | One place that states what Phase 1's evidence **cannot** support, and how to reproduce all of it |
| **Rule** | A limitation recorded once in a spike record is restated here only if it affects a **cross-spike conclusion** |

---

## 1. Limitations that affect every finding

| # | Limitation | What it invalidates |
|---|---|---|
| 1 | **One machine.** Windows 11, Node 24.20.0, win32 x64, SSD, developer-grade laptop. | **Every timing figure.** `S1`'s 9,019 ms cold boot and all four lazy-load profiles. No mid-range target device, no phone, no Safari. |
| 2 | **Network emulation, not a network.** Chromium CDP throttling models bandwidth and latency only. | `S1`'s 3G and 4G figures are **optimistic** — no packet loss, no carrier variability, no radio wake-up cost. |
| 3 | ~~Assets served uncompressed.~~ **CLOSED by the second pass.** A compressing, caching server (`serve-cached.mjs`) was built and the runs repeated. | **The derivation was optimistic:** 3G measures **95,929 ms**, not ≈80 s, at 3.45× rather than 4×. `serve.mjs` was left byte-identical so first-pass evidence reproduces. |
| 4 | **No human participant, at any point.** | `S2`, `S5`'s reader trial, `S11`, `Q-G8`'s stranger test, `S15`'s review efficacy, and `S5`'s authoring-cost measurement. **Everything about learners and authors.** |
| 5 | **Corpora, datasets, contracts, bars and checks were all written by the same agent that then evaluated them.** | The strongest systematic bias in the programme. A format is easy to use an hour after writing it; a contract fits the engines its author imagined; a 37-query corpus covers the concepts its author thought of. |
| 6 | **One dataset scale** — 5,000 employees / 40 departments / 200 projects, plus one 50,000-row runtime load. | `S4`'s divergence profile and all of `S17`'s plan comparisons. Plans change with volume and statistics. |
| 7 | **Chromium only** for every browser measurement. | `S6`'s keyboard and mobile results, all of `S7`. **Safari is the known-worst durability case and was never tested.** |
| 9 | **Viewport and touch emulation, not a device.** `S6`'s mobile run used Playwright viewport + `hasTouch`. | **The soft keyboard cannot be emulated**, and it is the actual mobile editor problem. Real touch latency and real device performance are unmeasured. |
| 10 | **No mid-range machine.** `NFR-101` names one; a developer laptop with an SSD was used. | **Every timing, including the passing ones.** All are optimistic by an unknown margin. |
| 8 | **`S13` and `S18` ran outside the chosen stack**, because `S8` is blocked. | Their findings are portable (they rest on `tsc` semantics, not a bundler), but **the chosen stack's own build pipeline is untested.** ~2 hours to clear. |

## 2. Assumptions that remain unresolved

Listed because each one is load-bearing and none was tested.

| Assumption | Whose it is | Why it is still open |
|---|---|---|
| **Learners want to see what the engine really did** | The product's founding bet | `S2` held. The whole thesis rests on it. |
| **A refusal reads as honesty, not as a bug** | `S4`'s design | 22 of 25 stages show, **3 refuse**. No learner has seen a refusal. |
| **Prediction locking makes L2 measurable** | The competency model | Format supports it; nobody has been locked into a prediction. |
| **A human author takes 4–8 h per unit** | Doc 07's estimate, which `R6` depends on | `S5`'s 66-second machine figure measures nothing about it. **One hour of a person's time settles it.** |
| **Review catches pedagogical error** | `R14`'s human control | **`S15` is not authorised.** Entirely unexamined. |
| **A non-programmer can author content** | `R18`'s mitigation | `S5` §5 found evidence **against** it for the harder units. |
| **Plan divergence from version upgrades is rare** | `S17`'s reassuring result | One version pair moved nothing. **Frequency is unbounded by evidence.** |
| **`NFR-102`/`NFR-103` are achievable** | Phase 0's performance targets | **Contradicted.** ~2.3 s of engine boot with every byte cached makes both unreachable with PGlite. `20` §2, §3. |
| **The honesty contract works outside SQL** | ADR-0005 / `S18` | `S18`'s C6 — the honesty reconciliation — **passed vacuously** on the non-SQL engine. |
| **The product is deliverable at Doc 15's quality standard** | Doc 15 / `Q-10` | **4 of 10 criteria have evidence** (`14` §3). |

## 3. The stop rule's fifth trigger — why it has no valid input

Doc 14 §6.2 defines five stop triggers. Four were evaluable and **none fired**
(`00-research-execution-register.md` §5). The fifth reads:

> *Measured effort on any spike exceeds its timebox by more than 2×.*

`[CONSTRAINT]` **This trigger is structurally unusable for machine-executed research.** Its timeboxes
are human-day estimates; this programme's elapsed time was minutes of compute. Comparing them would
produce a meaningless pass on every spike, which is worse than recording no input at all.

**It is recorded as *not assessable*, not as *passed*.** The trigger should be rewritten before any
future phase mixes human and machine execution, because as written it would silently approve
unbounded machine work while being the only trigger that watches cost.

## 4. Provenance audit of this document set

Every claim in `01`–`14` is labelled. The distribution:

| Class | Where it appears |
|---|---|
| **`real`** | All measured numbers: payloads, timings, row counts, plan shapes, parser coverage, CI results, storage probes, dependency metrics, `tsc` outcomes |
| **`[DERIVED]`** | The ≈3.8 MiB payload floor · the NFR comparison table in `20`, which computes over real measurements. **`S1`'s brotli estimate is no longer derived — it was measured in the second pass, and the derivation proved optimistic by 16 s.** |
| **`[MODELLED]`** | `S8` §3's enforceability scores for JavaScript+JSDoc and Rust→WASM. **Labelled, and the TypeScript row is marked as having become measured.** |
| **`curated`** | `S16`'s npm and GitHub metadata — other people's published facts, fetched live, not produced here |
| **`[UNVALIDATED]`** | `S1`'s `Q-G6` baseline *as targets*; `R25`'s percentage estimates inherited from Phase 0.5 |
| **`[OPEN]` / `[CONSTRAINT]`** | Unresolved questions and limits on what a finding can establish |

`[CONSTRAINT]` **No modelled or curated value is reported as execution evidence anywhere in this
set.** The two places where the temptation was strongest are both labelled: `S5`'s 66-second authoring
figure (refused as `R6` input, §2) and `S1`'s brotli estimate (marked `[DERIVED]`, never quoted as
measured).

## 5. Reproduction — all eleven spikes

### 5.1 Environment actually used

| | |
|---|---|
| OS | Windows 11 Home Single Language 10.0.26300 |
| Node | **v24.20.0** · npm **11.19.0** |
| Browser | **Chromium 159.0.8154.6** via Playwright 1.65.2 |
| TypeScript | **7.0.2** |
| Workspace | `E:\odyssey-phase1-spikes` — **deliberately outside the repository** (see `00-research-execution-register.md` §0) |

### 5.2 Setup

```bash
mkdir odyssey-phase1-spikes && cd odyssey-phase1-spikes
npm init -y                      # then set "type": "module"
npm i @electric-sql/pglite@0.6.1 sql.js@1.17.0 @sqlite.org/sqlite-wasm@3.54.1-build1 \
      libpg-query@18.3.0 pgsql-ast-parser@12.0.2 node-sql-parser@5.4.0 \
      codemirror@6 @codemirror/lang-sql @codemirror/autocomplete monaco-editor@0.58.0 \
      esbuild@0.28.2 playwright@1.65.2 typescript@7 @types/node
npx playwright install chromium
mkdir evidence
```

`[CONSTRAINT]` **Pin these exact versions.** `S17` exists precisely because results are version-
dependent, and `S16`'s health figures are a single day's snapshot.

### 5.3 Run order — dependencies respected

| Step | Command | Writes |
|---|---|---|
| 1 | `node s1-payload.mjs` *(slow: brotli q11 over 15 MB — run in background)* | `evidence/s1-payload.json` |
| 2 | `node s1-runtime.mjs` | `evidence/s1-runtime.json` |
| 3 | `node serve.mjs` *(port 8099, leave running)* then `node s1b-lazyload.mjs` | `evidence/s1b-lazyload.json` |
| 4 | `node s3-parsers.mjs` | `evidence/s3-parsers.json` |
| 5 | `node s4-decompose.mjs` then `node s4b-refusal.mjs` | `evidence/s4-decomposition.json`, `s4b-refusal.json` |
| 6 | `node s5-validate.mjs` | `evidence/s5-validation.json` |
| 7 | `node s6-bundle.mjs`, then `s6b-keyboard.mjs` and `s6c-cm-keyboard.mjs` | `evidence/s6-bundles.json` |
| 8 | `node s7-persistence.mjs` then `node s7b-quota.mjs` | `evidence/s7-persistence.json` |
| 9 | `npx tsc --noEmit -p s13` then `node s13/lint-provenance.mjs` | `evidence/s13-provenance.json` |
| 10 | *(S16)* fetch npm + GitHub metadata **after** writing and timestamping the bar | `evidence/s16-bar.md`, `s16-bar.timestamp`, `s16-output.txt` |
| 11 | `npm i @electric-sql/pglite@0.5.14 --prefix ./old` then `node s17-envelope.mjs`, `s17b-boundary.mjs`, `s17c-detector.mjs` | `evidence/s17-*.json` |
| 12 | `node s18/conformance.test.mjs` then `node s18/vacuity.mjs` | `evidence/s18-*.json` |

### 5.3a The second pass — seven further runs

Each answers a question inside an authorised spike's scope or a Doc 14 §8 gate. Run **after** the
table above, because several read its evidence files.

| Step | Command | Writes | Closes |
|---|---|---|---|
| 13 | `node s17c-detector.mjs` | `evidence/s17c-detector.json` | Proves the envelope **detects** a divergence |
| 14 | `node serve-cached.mjs` *(port 8098, leave running)* | — | Adds `Cache-Control`, `ETag`, `Content-Length`, brotli q5 |
| 15 | `node s1c-warmcache-real.mjs` | `evidence/s1c-warmcache-cached.json` | **`NFR-102`** — repeat visit |
| 16 | `node s1d-brotli3g.mjs` *(slow: ~2 min)* | `evidence/s1d-brotli-throttled.json` | **Replaces `S1`'s derived brotli estimate with a measurement** |
| 17 | `node nfr-validate.mjs` | `evidence/nfr-validation.json` | **Gate 2** — all six `[UNVALIDATED]` targets |
| 18 | `bash s16b-editors.sh` | `evidence/s16b-editors.txt` | **Gate 3** — editor health |
| 19 | `node s6d-mobile-meta.mjs` | `evidence/s6d-mobile-meta.json` | Mobile viewports at 375 / 360 / 768 px |
| 20 | `node s18/negative.mjs` | `evidence/s18-negative.json` | Proves the conformance suite **fails when it should** |
| 21 | `node s13/import-rule.mjs` | `evidence/s13-import-rule.json` | The `mintReal` import restriction |

`[CONSTRAINT]` **Run step 19 against `web/cm-mobile.html`, not `web/cm.html`.** The latter has no
`<meta name="viewport">`, so mobile Chromium lays out at 980 px and the measurement is meaningless —
`evidence/s6d-mobile.json` records that first attempt, and it is kept deliberately as the
demonstration.

`[CONSTRAINT]` **`serve.mjs` and `serve-cached.mjs` are different servers on different ports (8099 and
8098).** `serve.mjs` was deliberately left byte-identical so every first-pass measurement reproduces;
all caching and compression behaviour is in the second file.

**Step 3 takes ~6 minutes** — the 3G profile alone ran 330,793 ms. The script saves after **every**
profile and skips already-measured ones, so a crash does not lose completed work.

**Step 10's order is the method, not a detail.** The bar must be written and timestamped **before any
candidate is scored**; `S16`'s validity rests on `evidence/s16-bar.timestamp` preceding the scoring
run. Reversing the order produces a different kind of document.

### 5.4 Known failure modes when reproducing

| Symptom | Cause and fix |
|---|---|
| `s1-payload.mjs` times out | brotli quality 11 over 15 MB. Run it in the background. |
| `Cannot find dist/sqlite3-bundler-friendly.mjs` | Wrong SQLite-WASM entry point. The real one is **`dist/index.mjs`**. |
| esbuild: *"Cannot use the `file` loader without an output path"* | Use `'.ttf': 'dataurl'`, not `'file'`. |
| esbuild fails silently | `logLevel:'silent'` hides it. Add `.catch(e => console.error(e.errors))`. |
| `page.accessibility.snapshot` is undefined | **The API is removed in Playwright 1.65.** Measure keyboard behaviour directly instead. |
| `page.click('#before')` times out around Monaco | Monaco's `div.margin` overlay intercepts pointer events. Use `page.focus()`. |
| CodeMirror will not load from `node_modules` | Bundle it with esbuild first (retarget the entry's `parent`), then serve the bundle. |
| CDP `Storage.overrideQuotaForOrigin` has no effect | **Observed here — quota stayed 10,240 MB.** Quota exhaustion cannot be forced this way. |
| Warm-cache run shows **0 disk-cache hits** | The server sends no `Cache-Control`/`ETag`/`Content-Length`. **`serve.mjs` does not; use `serve-cached.mjs` on port 8098.** |
| A "375 px" mobile run reports a ~981 px viewport | The page lacks `<meta name="viewport">`. Use `web/cm-mobile.html`. |
| `dataset.mjs` has no `makeDataset` export | It exports `SPEC` and `load(db)`. |
| A heredoc mangles `/\/g` in a script | Write the separator as `String.fromCharCode(92)`, as `s13/import-rule.mjs` does. |
| First Windows import of a native WASM/DLL dependency is blocked | Warm-import the package once before running a server. |

### 5.5 What reproduction cannot establish

Re-running everything above reproduces the **same machine's** results. It does not address limitations
1, 2, 3, 4, 5 or 7 of §1. **Reproducibility and validity are different properties, and Phase 1 has
much more of the first than the second.**

## 6. One structural caveat on this whole document set

`[CONSTRAINT]` **These records were written by the same agent that designed and executed the
research.** Every falsification condition, every bar, every vacuity classifier and every limitation
list is self-authored. The mitigations applied were: pre-committing `S16`'s bar with a timestamp,
using `@ts-expect-error` so `S13` could not pass by writing fake violations, classifying `S18`'s
passes as exercised or vacuous, refusing `S5`'s cost figure, and forcing a divergence in `S17` rather
than resting on a favourable null result.

**Those reduce the bias. They do not remove it.** An independent reviewer reading the evidence JSONs
against these records is the control that does not exist yet, and it is worth more than any further
spike this programme could run.
