# Phase 1 technical feasibility findings

| | |
|---|---|
| **Question** | Can the product Phase 0.5 describes actually be built in a browser? |
| **Answer** | **Yes — with one forced trade the owner must make, and four capabilities that are proven rather than assumed.** |
| **Basis** | `S1`, `S3`, `S4`, `S6`, `S7`, `S13`, `S16`, `S17`, `S18` — all executed |

---

## 1. What is now proven, not assumed

| Capability | Status | Evidence |
|---|---|---|
| **A real SQL engine runs in the browser and reports per-node actual rows** | **PROVEN** | PGlite 0.6.1 = PostgreSQL 19.0, `EXPLAIN (ANALYZE, FORMAT JSON)` works · `S1` |
| **Query decomposition can be made honest** | **PROVEN** | 22 of 25 stages reconcile with a plan node; 3 refused by a mechanical rule · `S4` |
| **Provenance can be enforced at build time** | **PROVEN** for 4 of 4 enumerated classes | `tsc` exit 0 with every `@ts-expect-error` satisfied · `S13` |
| **A recorded execution replays** | **PROVEN** across a PostgreSQL major version | 11 queries, zero divergence, 18.6 → 19.0 · `S17` |
| **A divergence is detectable when it happens** | **PROVEN** | Forced probe: identical rows, `Hash Join` → `Merge Join`, envelope flagged the cause · `S17` run 3 |
| **The v0.1 grammar is parseable without a WASM parser** | **PROVEN** | 19/19 on all three candidates · `S3` |
| **A keyboard-accessible editor with schema completion fits a tiny budget** | **PROVEN** | CodeMirror 6, **0.121 MB brotli**, clean tab trail, `departments` offered first · `S6` |
| **Content correctness can be machine-checked** | **PROVEN, with a real catch** | 13/13 after CI found an unsatisfiable exercise and two stale hard-coded counts · `S5` |
| **The contracts admit a non-SQL engine unchanged** | **PARTIALLY** | 18/18 green, but **3 of 9 checks passed vacuously**, including the honesty reconciliation · `S18` |
| **Learner state is durable** | **NO** | `persist()` denied silently; IndexedDB and OPFS die together · `S7` |
| **Phase 0's performance targets are met** | **NO — two cannot be** | `NFR-102` ≤1.5 s and `NFR-103` ≤3 s, against **~2.3 s of engine boot with every byte cached** · `20` |
| **The conformance suite fails when it should** | **PROVEN** | 4 of 4 violation classes caught, control still passes · `S18` §5.1 |
| **`mintReal` misuse can be confined to one reviewed file** | **PROVEN** | 3 of 3 illegal importers caught incl. aliased and `require()` · `S13` §6.1 |
| **The editor works at mobile viewports** | **PROVEN for layout** | 375 / 360 / 768 px, no overflow, tap-to-type works · `S6` §5.1 |

## 2. The one forced trade

**No engine meets both the plan-detail requirement and a defensible payload budget.** This is the
central technical finding of Phase 1.

| | PGlite | sql.js / SQLite-WASM |
|---|---|---|
| `EXPLAIN (ANALYZE, FORMAT JSON)` | **Yes** | **No** — `EXPLAIN QUERY PLAN` has **no actual row counts** |
| `S4`'s refusal rule implementable | **Yes** | **No** |
| Brotli payload | **3.66 MB** | **0.30–0.47 MB** |
| Cold boot | **9,019 ms** | **86 ms** |
| **3G time to first query** | **95.9 s — measured with brotli** | seconds |
| **Engine ready, every byte cached** | **~2.3 s** | ~0.1 s |
| Real PostgreSQL semantics | Yes | No — rejects valid `SELECT FROM t` |
| Dependency health (`S16`) | **PASS**, pre-1.0 | **PASS** |

**Choosing PGlite buys the differentiator and costs persona P1 at first execution. Choosing SQLite
keeps P1 and removes the differentiator.** There is no third option in the measured set, and `S1`'s
falsification condition — *false if any engine meets both* — **was not met**.

`[CONSTRAINT]` **This is a product-identity decision, not a technical one.** It is why `S8` is blocked
rather than answered. See `17-owner-decision-sheet.md` item 1.

## 3. The payload arithmetic

| Component | Brotli | Source |
|---|---|---|
| PGlite engine (full first run) | **3.66 MB** | measured, `S1` |
| CodeMirror 6 + `lang-sql` | **0.121 MB** | measured, `S6` |
| JavaScript SQL parser | ~0 MB | measured, `S3` |
| *(alternative)* `libpg-query` WASM | 0.23 MB | measured, `S1` |
| **Engine-bearing floor, before any framework or app code** | **≈ 3.8 MB** | `[DERIVED]` sum |

`[CONSTRAINT]` Framework and application code are **not** in that figure, because no framework has
been chosen. **It is a floor, not a budget.**

`[CONSTRAINT]` **Units: every "MB" here is a binary megabyte (MiB, 1,048,576 bytes)** — the
convention used by the measurement scripts and throughout this document set. See `01` §2.

Lazy loading changes *when* the cost is paid, not *whether*:

| 3G, 400 Kbps / 400 ms | |
|---|---|
| Time to first content | **621 ms** — 2,608 B inline |
| Time to engine ready, uncompressed | **330,793 ms** |
| **Time to engine ready, brotli — measured** | **95,929 ms** (3.45×, not the predicted 4×) |
| **Time to engine ready, warm cache, unthrottled** | **2,296 ms** |

`[CONSTRAINT]` **The compression estimate has been replaced by a measurement and the news is worse:**
3G measures **95.9 s**, 16 s beyond the ≈80 s derivation. And the warm-cache figure exposes the real
floor — **~2.3 s of WASM instantiation and PostgreSQL boot that no delivery change removes.** Payload
was never the binding constraint; **boot time is.**

## 4. What is feasible but not yet built

| Required capability | Status |
|---|---|
| `mintReal` import restriction | ✅ **Written and tested** — `S13` §6.1. 3 of 3 illegal importers caught; **V6 narrowed to one reviewed file, not closed** |
| Streamed byte progress during engine load (`AC-Q-C14-3`) | **Not implemented.** Needs `fetch` + `ReadableStream` |
| Envelope comparison in CI (the `R27` control) | **Not implemented.** The envelope exists; nothing compares them |
| Operator names regenerated rather than authored (the other `R27` control) | **Not implemented.** Content CI does this for row counts only |
| Negative tests for the conformance suite | ✅ **Written** — `S18` §5.1. 4 of 4 caught; **C5 (refusals) still untested in both directions** |
| Parser isolated behind an interface (the `R26` mitigation) | **Not built.** `S3` showed substitution is ~a day, which is what bounds the risk |
| Export of learner work (the `R15` requirement) | **Not built**, and `S7` makes it mandatory for v0.1 |

**None of these is architecturally doubtful.** Each is a known mechanism with a known cost. That is
the difference between *unbuilt* and *infeasible*, and Phase 1 found nothing in the second category.

## 5. What remains technically unknown

| Unknown | Why it matters | Cost to close |
|---|---|---|
| **Safari and iOS eviction** | The known-worst durability case, and `R15`'s named hazard. **Untested — no Apple device.** | Needs a device |
| **Quota exhaustion behaviour** | Whether a mid-lesson write failure is catchable and whether earlier work is evicted | ~1 h on a constrained profile |
| **Screen-reader behaviour of either editor** | `AC-MVP-23` (WCAG AA) cannot be claimed without it. A `role=textbox` is not a screen-reader experience | ~2 h with NVDA + VoiceOver |
| **The mobile soft keyboard** | Layout at 375 / 360 / 768 px **is now measured and passes**. **The soft keyboard — a virtual keyboard taking half a 667 px screen — cannot be emulated**, and it is the actual mobile editor problem. Monaco was not mobile-tested at all. | Needs a real device |
| **Real device and real network** | Every `S1` figure is one SSD laptop with CDP emulation | ~half a day |
| **Framework cost** | The ≈3.8 MB floor excludes it entirely | Blocked on `S8` |
| **Divergence frequency from version upgrades alone** | `S17` forced one divergence but observed none from 18.6 → 19.0 | Only time measures this |
| **Whether the honesty contract works in a second domain** | `S18`'s C6 was **vacuous** on the non-SQL engine | ~half a day |

## 6. Technical verdict

> **The product is technically feasible. Its differentiator is technically feasible. Neither is
> technically free, and the price is paid by the weakest-connected learner.**

Three qualifications that belong in the same breath:

1. **The engine trade is unresolved and blocks the stack.** Every other technical decision is either
   settled or cheap to settle once it is made.
2. **Durability is the one capability that failed outright.** `persist()` is denied, both local stores
   die together, and `estimate()` misreports usage by a factor of 400. The product can **detect** loss
   but cannot **prevent** it, so **export is not optional in v0.1.**
3. **The honesty machinery is proven in SQL — and now proven to *fire*.** `S18`'s C6 rejects an
   unreconciled 22,740-row claim, so the refusal rule is enforceable rather than merely declared. It
   remains **untested outside SQL**: the moment a domain has no cardinality, the check that enforces
   honesty has nothing to check.
4. **Two Phase 0 performance targets are unreachable with PGlite**, and the cause is boot time, which
   is a property of the engine rather than of the delivery. This is a new input to the engine trade and
   it was not visible before the second research pass.
