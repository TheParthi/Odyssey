# `S4` · Intermediate-rows prototype — evidence record

| | |
|---|---|
| **Research question** | `RQ-02` — can query decomposition be made **honest**? |
| **Status** | **COMPLETE** |
| **Result** | **Hypothesis SUPPORTED.** Divergence is systematic, predictable, and mechanically detectable. **Go on the derived pipeline, with a refusal rule.** |
| **Risk addressed** | `R3` — the engine may not have executed the query the way our teaching model says |
| **Executed** | 2026-12-04, PGlite 0.6.1 (PostgreSQL 19.0), 5,000 employees / 40 departments / 200 projects |
| **Scripts** | `s4-decompose.mjs`, `s4b-refusal.mjs` |
| **Raw evidence** | `evidence/s4-decomposition.json`, `evidence/s4b-refusal.json` |

**This was the most important spike in Phase 1.** The product's differentiator depends on its answer.

---

## 1. Hypothesis, as stated in Doc 14

> Decomposition diverges from the real plan on a minority of queries, the divergences are systematic
> rather than random, and a refusal boundary can be drawn such that we decompose only where the
> derived stage is defensible.

## 2. Method

For each of the 15 SELECT-shaped v0.1 queries:

1. **Decompose** into a logical pipeline — `FROM` → `WHERE` → `GROUP BY` → `HAVING` → `ORDER BY` → `LIMIT`.
2. **Execute every stage** as a real query against PGlite, recording its row count. This is what our
   teaching model *claims* flows between operators.
3. **Capture the real plan** via `EXPLAIN (ANALYZE, FORMAT JSON)` and walk every node's `Actual Rows`.
4. **Compare**: does the engine's plan contain *any* node reporting the stage's row count?

A stage with no matching plan node is a stage **the engine never produced**.

## 3. Results — real

| | |
|---|---|
| Queries attempted | **15** |
| Stages executed | **25** |
| Stages that failed to execute | **0** |
| Queries fully reconcilable | **12 of 15** |
| Queries with a divergence | **3** |
| Total divergences | **3** |

**Every one of the three divergences is the same stage: the pre-filter / pre-aggregation `FROM` stage.**

| Query | Our model says | The engine's plan | Divergence |
|---|---|---|---|
| `u03-where` | FROM → **5000**, WHERE → 2143 | `Seq Scan: 2143` — one node | The 5000-row stage **never existed** |
| `u03-where-and` | FROM → **5000**, WHERE → 49 | `Seq Scan: 49` — one node | same |
| `u12-dup-fanout` | FROM → **22740**, GROUP BY → 40 | `Aggregate:40 > Hash Join:200 > Seq Scan:200 > Hash:40 > Aggregate:40 > Hash Join:4548 > Seq Scan:5000 > Hash:40 > Seq Scan:40` | The **22,740-row fan-out never existed** |

`[CONSTRAINT]` **Dataset provenance — `S4`'s figures are not interchangeable with `S5`'s.**
`s4-decompose.mjs` builds its **own tables inline**; it does not use the shared `dataset.mjs`. The
shared dataset was later amended in `S5` §4 to add an empty department and four orphaned employees,
which changes the same query's fan-out to **22,685** and the inner `Hash Join` to **4,537**. So
**22,740 / 4,548 are correct for `S4`'s fixture and wrong for any `dataset.mjs` run**, and the
reverse. The mechanism — aggregate pushdown means the fan-out is never materialised — is identical
under both. Audited in `22-independent-audit.md` `A1`.

## 4. The two causes, isolated

### Cause 1 — filter pushdown

PostgreSQL applies the predicate **while reading the table**. It never materialises the unfiltered set.

| Probe | Separate `Filter` node? | Plan |
|---|---|---|
| `WHERE salary > 50000` | **No** | `Seq Scan: 2143` |
| `WHERE` over a join | **No** | `Hash Join:1949 > Seq Scan:2143 > Hash:40 > Seq Scan:40` |
| Non-sargable `WHERE salary::text LIKE '9%'` | **No** | `Seq Scan: 0` |

In all three cases the filtered count appears **on the scan node itself**. A pipeline drawing
"5000 rows in, 2143 rows out" is drawing a step the engine did not take.

### Cause 2 — aggregate pushdown, and it lands on the teaching-critical query

`u12-dup-fanout` is the double-`LEFT JOIN`-then-`SUM` query — **the exact misconception the curriculum
exists to teach.** Our model says: join fans out to 22,740 rows, then grouping collapses to 40.

The engine **rewrote it**: it aggregated employees *first* (`Aggregate: 40` beneath the hash), then
joined projects. It reached the same wrong answer by a different route, and **the fan-out that is the
whole point of the lesson was never computed.**

### The number is obtainable honestly — by a different execution

Executing the join **alone** really does produce it:

```
SELECT d.name, e.salary FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
LEFT JOIN projects   p ON p.dept_id = d.id
→ 22,740 rows;  plan: Hash Join:22740 > Seq Scan:5000 > Hash:200 > ...
```

**This is owner decision `Q-2` demonstrated empirically.** The 22,740 is `real` as the result of *that*
query, and `derived` as a claim about the *original* query. Same number, two provenance values,
because provenance describes the **claim**, not the mechanism.

## 5. The refusal rule, and its measured behaviour

> **A derived stage may be shown only if the engine's plan contains a node whose `Actual Rows` equals
> the stage's row count. Otherwise the stage is refused, or labelled `modelled` with a reason —
> never `real`, never `derived`.**

Applied to all 25 stages of the v0.1 corpus:

| Outcome | Stages |
|---|---|
| **SHOW as `derived`** (reconciles with a plan node) | **22** |
| **REFUSE or label `modelled`** (no matching node) | **3** |

The three refusals are exactly the three divergences in §3. **The rule has no false positives and no
false negatives on this corpus**, because it is defined in terms of the same evidence the divergence
was detected with — which is also its chief limitation (§7).

## 6. Answer to `RQ-02`

**Yes, decomposition can be made honest — by refusing to decompose where it would not be.**

| | |
|---|---|
| **Go / no-go on the derived pipeline** | **GO**, with the refusal rule mandatory, not optional |
| Divergence rate | **3 of 25 stages (12%)**, 3 of 15 queries (20%) |
| Divergence character | **Systematic.** Two causes, both well-understood query-planner behaviour. Not random. |
| Detectability | **Mechanical.** One comparison against the plan the engine already gives us. |
| Residual honesty cost | A learner sometimes sees *"we cannot show you this step, because the engine did not take it"* — which is **the product's thesis working**, not a defect. |

## 7. Limitations — and one is serious

1. **The rule is self-referential.** It uses the plan's `Actual Rows` both to detect divergence and to
   decide what to show. A coincidental row-count match would pass the rule while still being a
   fiction — e.g. a stage that happens to produce the same count as an unrelated node. **On this
   corpus that did not occur, and the corpus is too small to say how often it would.**
2. **15 queries, one engine, one dataset, one scale.** Plans change with data volume and statistics.
   The 5,000-row dataset produced seq-scan-dominated plans; at 50,000 rows with indexes, more plan
   shapes appear and the divergence profile may differ.
3. **Row counts only.** The rule compares cardinality, not *which* rows. Two stages can agree on count
   and disagree on content, and nothing here would catch it.
4. **`ORDER BY` / `LIMIT` stages are weakly tested** — few corpus queries use them.
5. **No learner has seen a refusal.** Whether *"we cannot show you this step"* reads as honesty or as
   a broken feature is an `S2` question, and **`S2` is held.**

## 8. What the evidence supports

| Decision | Support |
|---|---|
| `RQ-02` | **Answered: go, with refusal.** |
| `R3` residual | **Lowered but not cleared** — mitigation is now mechanical rather than prose. Residual stays material because of limitation 1. |
| Owner decision `Q-2` | **Empirically confirmed.** The six-case table in Doc 06 §4 survives contact with a real engine. |
| `C-12`'s premise | Partly — the product *can* show `derived` and `real` side by side honestly. Whether a learner **distinguishes** them is `S2`. |
| `S17`'s envelope | A refused stage must record *why* it was refused, so a replay can tell refusal from absence. |
| `Q-G2` | A refusal is a state that must name a next action. |
| **FR-315 refusal boundary** | **Drafted from measurement rather than judgement** — the rule in §5 is the candidate text. |
