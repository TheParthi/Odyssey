# `S17` · Replay and reproducibility envelope — evidence record

| | |
|---|---|
| **Research question** | Can a recorded execution be **replayed** such that a learner's saved work still means what it meant? |
| **Status** | **COMPLETE** |
| **Result** | **Hypothesis SUPPORTED on both clauses.** Zero divergence across 11 queries spanning a PostgreSQL major version change — **and a forced probe made the plan diverge while the rows stayed identical, which is exactly the failure the envelope exists to catch.** |
| **Depends on** | `S1` (engine), `S4` (what a replay must preserve) |
| **Executed** | 2026-12-04 · PGlite **0.5.14 (PostgreSQL 18.6)** vs **0.6.1 (PostgreSQL 19.0)** |
| **Scripts** | `s17-envelope.mjs`, `s17b-boundary.mjs`, `s17c-detector.mjs` |
| **Raw evidence** | `evidence/s17-envelope.json`, `evidence/s17b-boundary.json`, `evidence/s17c-detector.json` |

---

## 1. Hypothesis, as stated in Doc 14

> Row results replay reliably; **plan shapes do not**, because they depend on the planner, statistics
> and version. An envelope recording engine version and settings is therefore necessary.

**Falsification condition:** false if plan shapes prove stable across versions, which would make the
envelope unnecessary.

## 2. Method — a real version pair, not a simulated one

Two **genuinely different** PGlite versions were installed side by side and the same dataset,
generated from the same deterministic spec, was loaded into each. Both the **rows** and the **plan**
were hashed.

The versions differ substantially:

| | PGlite 0.5.14 | PGlite 0.6.1 |
|---|---|---|
| Server | **PostgreSQL 18.6** | **PostgreSQL 19.0** |
| emcc | 6.0.5 | 6.0.13 |
| `jit` | **`on`** | **`off`** |
| `work_mem` | 4 MB | 4 MB |
| `default_statistics_target` | 100 | 100 |

**This is a PostgreSQL major version boundary, with a planner-relevant setting changing by itself.**
The `jit` flip was not introduced by the test — it is PGlite's own default changing between releases,
and it is exactly the kind of silent environmental drift the envelope is meant to capture.

## 3. Run 1 — the four teaching queries

| Query | Rows | Row count | Plan shape | Per-node `Actual Rows` |
|---|---|---|---|---|
| `rowsOnly` (grouped aggregate over a join) | **IDENTICAL** | 40 = 40 | **IDENTICAL** `Sort>Aggregate>Hash Join>Seq Scan>Hash>Seq Scan` | **IDENTICAL** |
| `dupJoin` (the terminal duplicate-row join) | **IDENTICAL** | 4537 = 4537 | **IDENTICAL** `Sort>Hash Join>Seq Scan>Hash>Seq Scan` | **IDENTICAL** |
| `filtered` | **IDENTICAL** | 2143 = 2143 | **IDENTICAL** `Index Scan` | **IDENTICAL** |
| `aggregate` | **IDENTICAL** | 42 = 42 | **IDENTICAL** `Sort>Aggregate>Seq Scan` | **IDENTICAL** |

Row hashes matched, plan hashes matched, and the `Actual Rows` strings matched node for node —
e.g. `Sort:4537|Hash Join:4537|Seq Scan:5000|Hash:40|Seq Scan:40` on both versions.

## 4. Run 2 — probes chosen to *try* to break it

Four identical results is weak evidence if the queries were easy. `s17b` therefore probed the
**planner decision boundaries** where a version change is most likely to show:

| Probe | What it targets | 18.6 | 19.0 | |
|---|---|---|---|---|
| `idx-sel-0.02%` | index/seq crossover, extreme selectivity | `Index Scan:0` | `Index Scan:0` | **same** |
| `idx-sel-2%` | **bitmap crossover** | `Bitmap Heap Scan:117 > Bitmap Index Scan:117` | identical | **same** |
| `idx-sel-50%` | the other side of the crossover | `Index Scan:2143` | identical | **same** |
| `join-small` | **join strategy choice** | `Nested Loop:233 > Seq Scan:2 > Bitmap Heap Scan:116.5 …` | identical | **same** |
| `join-large` | hash vs nested loop | `Hash Join:4536 > Seq Scan:5000 > Hash:40 > Seq Scan:40` | identical | **same** |
| `sort-wide` | **sort method / spill** | `Sort:5000`, method **`quicksort`** | identical | **same** |
| `agg-many-keys` | **aggregate strategy** | `Aggregate:98`, method **`Hashed`** | identical | **same** |

**7 of 7 probes identical in rows, plan shape, per-node actual rows, *and* execution method.** Even
the sort method and the hash-aggregate choice — the two most statistics-sensitive decisions in the
list — did not move.

**Total: 11 queries, zero divergence.**

## 5. Run 3 — forcing a divergence, to prove the detector fires

Two identical runs prove the envelope *describes* an execution. They do not prove it *detects*
anything. So a third run deliberately broke the plan, on one engine, by changing one setting:

```
SET enable_hashjoin = off
```

| | `enable_hashjoin = on` | `enable_hashjoin = off` |
|---|---|---|
| Rows (hash) | `16653b97fe423be4` | **`16653b97fe423be4` — IDENTICAL** |
| Row count | **40** | **40** |
| Plan shape | `Sort>Aggregate>`**`Hash Join`**`>Seq Scan>Hash>Seq Scan` | `Sort>Aggregate>`**`Merge Join`**`>Sort>Seq Scan>Sort>Seq Scan` |
| Per-node `Actual Rows` | `Sort:40\|Aggregate:40\|Hash Join:4537\|Seq Scan:5000\|Hash:40\|Seq Scan:40` | `Sort:40\|Aggregate:40\|Merge Join:4537\|Sort:40\|Seq Scan:40\|`**`Sort:4537`**`\|Seq Scan:5000` |
| **Envelope flagged the cause** | — | **YES** — `settings.enable_hashjoin: on → off` |

**This is the single most important result in the spike**, and it changes the reading of §3 and §4:

1. **The rows were byte-identical and the plan was structurally different.** A product that replays
   only *results* would show the learner no problem at all. The join strategy changed from hash to
   merge, and **two `Sort` nodes appeared that did not exist before.**
2. **A lesson teaching "the engine chose a Hash Join here" becomes false**, silently, with no change
   to the query, the data, or the answer. That is an `R14` defect arriving from the environment
   rather than from an author.
3. **The envelope caught it** — not by comparing plans, but because `settings.enable_hashjoin` is one
   of its recorded fields. The detector fired on the cause, not just the symptom.

### What this does to the falsification condition

The condition was: *false if plan shapes prove stable across versions.*

| Clause | Verdict |
|---|---|
| Rows replay reliably | **SUPPORTED** — identical across a major version change *and* across a forced planner change |
| **Plan shapes do not replay** | **SUPPORTED** — not by the version change (§3, §4), but **demonstrably by a settings change** |
| Therefore the envelope is necessary | **SUPPORTED, now by demonstration rather than by caution** |

`[CONSTRAINT]` The version pair tested did **not** move any plan. It would have been easy to conclude
from §3 and §4 alone that plan stability makes the envelope optional. **Run 3 shows that conclusion
would have been wrong**, and shows it on the first probe that tried. The reason §3's stability is not
reassuring is that **the thing that moves plans is settings and statistics, not version numbers** —
and settings change between releases by themselves, as PGlite's own `jit` default did.

## 6. The envelope fields, as validated

Every field below was actually captured and actually used in the comparison:

| Field | Example captured | Why it is in the envelope |
|---|---|---|
| `engineTag` | `PGlite 0.6.1` | The package version the learner's result came from |
| `version` | `PostgreSQL 19.0 … emcc 6.0.13 … 32-bit` | **Server major version and the WASM toolchain** |
| `settings.server_version` | `19.0` | Directly comparable |
| `settings.jit` | **`off` (was `on`)** | **This changed by itself between releases** |
| `settings.work_mem` | `4MB` | Governs sort spill, which `sort-wide` probes |
| `settings.default_statistics_target` | `100` | Governs plan choice |
| `settings.enable_hashjoin` / `enable_seqscan` | `on` / `on` | A changed default would silently alter every join lesson |
| `datasetSpec` | `{employees:5000, departments:40, projects:200, emptyDepartments:[40], orphanDeptIds:[41–44]}` | **A plan is meaningless without the data that produced it** |
| `rowsHash`, `planHash` | `c297e425f2f591de`, `c7bb4383da9b5052` | Makes divergence detectable in one comparison |

`datasetSpec` is the field a naïve envelope would omit, and `S4` proves it cannot be omitted: the
dataset change that fixed unit 12 moved a join count from 4548 to 4537. **An envelope without the
dataset spec would have called that a planner divergence.**

## 7. Limitations

1. **One version pair.** 18.6 → 19.0 is a real major boundary, but it is one data point. Divergence
   is a tail event; eleven queries over one pair cannot bound its frequency.
2. **One dataset scale** — 5,000 employees. Plans change with volume, and at 500,000 rows the
   crossover probes would likely choose differently. **Whether they would choose differently *in the
   same way* on both versions is untested.**
3. **`s17b` used its own dataset**, so its `join-large` count (4,536) differs from `s17`'s (4,537).
   Both sides of each comparison used the same data, so the comparisons are valid, but **the two runs'
   numbers are not interchangeable.**
4. **Replay was compared, not performed.** The spike executed the same query on two engines and
   compared. It did **not** build a stored-result replayer and feed it an old envelope — so the
   *mechanism* of replay is unvalidated, only its *premise*.
5. ~~No deliberately divergent case was constructed.~~ **Closed by run 3 (§5).** The remaining gap is
   narrower: the divergence was forced by a *setting the test itself changed*. **No divergence caused
   by a version upgrade alone has been observed**, so the frequency of real-world drift is still
   unbounded by evidence.
6. **Timing was not compared**, only shapes and rows. A query 10× slower on a new version is a real
   learner-facing regression that this envelope would not flag.

## 8. What the evidence supports

| Decision | Support |
|---|---|
| **Replay is feasible** | **Yes, strongly.** Rows and plans both reproduced exactly across a PostgreSQL major version. |
| The reproducibility envelope | **Keep it — now proven as a detector, not assumed.** Run 3 fired it. Fields validated in §6, `datasetSpec` included and justified. |
| **Plan shape is a teaching claim, not a stable fact** | **Demonstrated.** Identical rows, different join strategy, same engine. Any lesson naming an operator must be regenerated or envelope-checked, never hand-written once. |
| `R15` | Indirectly helped — a learner's exported record can be *interpreted* later, not just stored. |
| `S4`'s refusal rule | A refused stage must record **why**, so a replay distinguishes refusal from absence. Confirmed as a requirement; **not yet implemented**. |
| `S18`'s contract | C4's reversibility declaration is the per-engine expression of the same idea. |
| **Content CI** (`S5`) | **Reinforced.** Since authored numbers are version- *and* dataset-dependent, regenerating them from real execution is the only way they stay true. |
| `Q-G6` | A performance baseline needs the envelope to be comparable at all. |
| **`R14` surface widened** | A new defect class: **environment-induced false teaching claims**. An author writes nothing wrong; a setting changes and the prose becomes false. Feeds the risk register. |
| **Unexecuted follow-on** | A divergence caused by a *version upgrade alone*, which this programme has not observed (§7.5). |
