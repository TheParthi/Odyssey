# `S8` · Technology stack decision — evidence record

| | |
|---|---|
| **Research question** | `RQ-06` — which frontend/runtime stack should v0.1 be built on? |
| **Status** | **BLOCKED ON OWNER INPUT.** Not failed, not deferred, not quietly answered. |
| **Result** | **No decision made.** Every input a spike could supply has been supplied; the remaining input is the owner's and cannot be inferred. |
| **Depends on** | `S1` ✅ · `S4` ✅ · `S6` ✅ — **all three complete** |
| **Blocks** | `S13` and `S18`, which both ran outside the chosen stack as a documented deviation |
| **Raw evidence** | Inherited from `S1`, `S3`, `S4`, `S6`, `S16`. No `S8`-specific execution. |

---

## 1. Why this record exists in this form

Doc 14 authorised `S8` and it was sequenced after `S1`, `S4` and `S6`. **Those three are done**, so
the dependency is satisfied and `S8` was reached. It is recorded as **blocked** rather than complete
because the decision turns on a weighting **only the owner holds**, and §6 of the Phase 1 brief
forbids silently choosing an owner decision.

`[CONSTRAINT]` **Nothing in this document chooses a stack**, and no other Phase 1 artefact assumes
one. `S13` and `S18` were deliberately run in **plain TypeScript** so that no stack was implied by
their having run.

## 2. What the spikes settled, so the owner is not asked to weigh unknowns

| Input | Settled by | Finding |
|---|---|---|
| Engine payload and capability | `S1` | PGlite **3.66 MB brotli / 9.0 s cold boot**, has `EXPLAIN (ANALYZE, FORMAT JSON)`. sql.js **0.30 MB / 86 ms**, does not. **A forced trade; no third option.** |
| Lazy loading | `S1` | Reading path flat at **0.2–0.6 s** across a 22× bandwidth range. Engine path **331 s on 3G uncompressed** (`[DERIVED]` ≈80 s brotli). |
| Decomposition feasibility | `S4` | **GO** with a mandatory refusal rule. 22 of 25 stages showable, 3 refused. |
| Editor | `S6` | **CodeMirror 6**, 0.121 MB brotli, clean keyboard path, schema-aware completion works. Monaco 0.894 MB and **traps plain Tab by default**. |
| Parser grammar | `S3` | All three candidates cover the v0.1 grammar **19/19**. The choice turns on error quality and health, not coverage. |
| Dependency health | `S16` | PGlite **PASS** · sql.js **PASS** · SQLite-WASM **PASS** · `node-sql-parser` **CONDITIONAL** · **`pgsql-ast-parser` FAIL** · `libpg-query` fails the bar's intent (§4 of that record). |
| Provenance enforceability | `S13` | **All four** ADR-0004 violation classes catch at build time in TypeScript `strict`; one more needs lint; one is undetectable. |

**The bundle arithmetic, assembled from measured figures:**

| Component | Brotli |
|---|---|
| PGlite engine | 3.66 MB |
| CodeMirror 6 + `lang-sql` | 0.121 MB |
| `pgsql-ast-parser` or `node-sql-parser` | ~0 MB (no WASM) |
| *(alternative)* `libpg-query` WASM | 0.23 MB |
| **Engine-bearing total, before any app framework** | **≈ 3.8 MB** |

`[DERIVED]` Framework and application code are **not** in that figure; no framework has been chosen,
so no measurement exists. The number is a floor, not a budget.

## 3. The enforceability criterion — scored as Doc 14 §5.1 requires

Doc 14 resolved the `S8`/`S13` circularity by making enforceability an **explicit `S8` criterion**
scored as a design judgement, with a reversal rule committed in advance.

`[MODELLED]` The scores below are **design judgements, not measurements.** They are labelled as such
because `S13` was executed in TypeScript only, so only the first row has supporting evidence.

| Candidate runtime | Type-system expressiveness | Build-time assertion capability | Lint extensibility | **Predicted violation classes caught at build time** |
|---|---|---|---|---|
| **TypeScript** (`strict`, branded types, discriminated unions) | High — `unique symbol` brands, exhaustive unions | High — `tsc` in CI, `@ts-expect-error` as a proof device | High — ESLint AST rules, typed rules | **4 of 4** — **and this is now MEASURED, not predicted (`S13`)** |
| JavaScript + JSDoc types | Medium — brands are not expressible without tooling gymnastics | Medium — `tsc --checkJs`, weaker guarantees | High | `[MODELLED]` 2–3 of 4 |
| Rust → WASM for the core | Very high — newtypes, no structural typing | Very high — the compiler is the gate | Low on the JS side | `[MODELLED]` 4 of 4, at a large cost in iteration speed and contributor accessibility (`R18`) |

### 3.1 The pre-committed reversal rule, and its current state

Doc 14's rule, verbatim in substance:

> *If `S13` finds the chosen stack catches **fewer** violation classes than `S8` predicted, and a
> runner-up was scored as plausibly catching **more**, `S8`'s ADR is reopened.*

| | |
|---|---|
| Was the rule committed before `S13` ran? | **Yes** — it is in Doc 14 §5.1, written during Phase 0.5 |
| Did `S13` run in the chosen stack? | **No** — no stack is chosen. `S13` ran in TypeScript. |
| Did `S13` catch fewer than predicted for TypeScript? | **No — it caught 4 of 4, the maximum predicted.** |
| **Is the reversal rule triggered?** | **No.** |

`[CONSTRAINT]` **The rule has not been satisfied so much as not yet properly tested.** It was designed
to protect a *chosen* stack's decision from motivated reasoning. Since no stack was chosen, the rule
was never the live control it was meant to be. **If the owner chooses a stack other than TypeScript,
`S13` must be re-run in it and the rule applied then.** It must not be treated as discharged by this
record.

## 4. Exactly what owner input is required

Four inputs. Each is stated so it can be answered without reading the rest of the programme.

### 4.1 The engine trade — the only one that is genuinely load-bearing

| | PGlite | sql.js / SQLite-WASM |
|---|---|---|
| The "see what the engine really did" thesis | **Possible** | **Impossible** — no per-node actual rows |
| `S4`'s refusal rule | Works | Cannot be implemented |
| Brotli payload | 3.66 MB | 0.30–0.47 MB |
| Cold boot | 9.0 s | 0.09 s |
| 3G time to first query | ~80 s `[DERIVED]` | a few seconds |
| Persona P1 (weak laptop, weak connection) | **Reading fine, executing marginal** | Fine |

**The question for the owner:** *is the product's differentiator worth excluding or badly serving
persona P1 at first execution?* **This is a product-identity question, not a technical one**, which is
why no spike can answer it.

### 4.2 Familiarity weighting

`R18` (contributor onboarding) and the owner's own velocity both depend on **who will write this
code**. A stack the owner cannot debug alone is a different risk from one they can. **No document
records the owner's own stack fluency**, and this record will not guess it.

### 4.3 Framework choice, and whether it needs deciding now

`S8` was scoped to the stack. **No framework comparison was executed** — not blocked, simply not
reached, and arguably correctly: §12 of the brief forbids installing or configuring the production
stack, and `S1`/`S6` already produced the measurements that constrain the choice. **The owner may
reasonably defer the framework to Phase 2 entry** and settle only the engine now.

### 4.4 The parser, which is where two findings collide

See §5.

## 5. The parser conflict, stated without resolving it

| Candidate | `S3` grammar (v0.1) | `S3` error quality | `S16` health | Payload |
|---|---|---|---|---|
| **`pgsql-ast-parser`** | **19/19** | **Best** — positioned, rendered caret | **FAIL** — bus factor 1, top committer 100%, **2 commits in 12 months**, 1 of 13 issues answered, no licence text shipped | 0 MB |
| **`libpg-query`** | **19/19** + **15/15 v0.15** | **Worst** — **no cursor position at all** | Fails the bar's **intent** — 1 human + 1 bot, 98% concentration — but **is a binding of PostgreSQL's own parser** | 0.23 MB |
| **`node-sql-parser`** | **19/19** | Positions present | **CONDITIONAL** — **0 of 10 issues answered**, otherwise healthy | 0 MB |

**The collision, precisely:** `S3` recommends the parser `S16` rejects, and `S16`'s least-bad
candidate is the one `S3` found cannot show a learner where their error is.

**Three positions, each with its real cost:**

| Position | Cost accepted |
|---|---|
| **A · Take `pgsql-ast-parser`** | One maintainer who made **2 commits this year** is the whole maintenance base for the SQL front end. Mitigated by the fact that it is **replaceable behind an interface** — `S3` showed all three cover the grammar, so a swap is a day's work, not a redesign. |
| **B · Take `libpg-query`** | Perfect fidelity and the deferred v0.15 grammar, but **learner errors cannot carry a caret**. For a teaching product this is a visible, daily quality loss. Could be paired with a second parser used **only** for positioning. |
| **C · Take `node-sql-parser`** | No upstream support path, plus a measured **fidelity defect** — it rejects `SELECT FROM employees`, which real PostgreSQL accepts (`S3` §5). A teaching product that disagrees with the engine it teaches is a worse defect than a slow issue tracker. |

`[OPEN]` **A fourth position exists and was not evaluated:** use `libpg-query` for fidelity and
compute error positions independently from the token stream. That is a design option, not a
dependency choice, and it belongs to Phase 2. **No position is recommended here**, because the choice
depends on §4.2's familiarity weighting and on how much the owner values the deferred v0.15 grammar.

## 6. What would unblock this, and how long it takes

| Owner input | Then |
|---|---|
| **The engine trade (§4.1)** | Everything else follows quickly. This is the single decision that matters. |
| Familiarity weighting (§4.2) | Lets the enforceability table in §3 be scored against reality rather than `[MODELLED]` |
| Parser position (§5) | A, B or C — or an instruction to defer behind an interface |
| Framework scope (§4.3) | Decide now, or explicitly defer to Phase 2 entry |

**Once the engine is settled:** re-running `S13` and `S18` inside the real toolchain is **~2 hours
total**, and it converts both records' `[DEVIATION]` notes into clean evidence.

## 7. Limitations

1. **No `S8` execution happened.** This record is a synthesis of other spikes plus labelled design
   judgement. It contains **no new measurements**, and §3's table is `[MODELLED]`.
2. **No framework was measured.** The ≈3.8 MB floor excludes all application and framework code.
3. **No build-pipeline work was done** — correctly, since §12 of the brief forbids installing the
   production stack.
4. **The enforceability criterion was scored for three candidates**, chosen by this model. A stack the
   owner favours may not be among them.
5. **CodeMirror and Monaco were never scored for dependency health** (`S16` §7.6), so `S6`'s
   recommendation rests on measurement of *behaviour* only. ~30 minutes to close.

## 8. What the evidence supports

| Decision | Support |
|---|---|
| `RQ-06` | **UNANSWERED — blocked on owner input.** Every spike input is in place. |
| **Phase 2 entry** | **This is a gate failure.** A Phase 2 that begins architecture without the engine settled would be building on an unresolved trade. See `18-phase2-readiness.md`. |
| `S13` / `S18` deviations | **Caused by this block.** Both documented; neither hidden; ~2 hours to clear once unblocked. |
| ADR-0004 | Unaffected — `S13` validated it independently of the stack. |
| ADR-0002 (SQL as the anchor domain) | **Unaffected.** The anchor stands; only its engine is open. |
| `Q-11` | **Reduces the cost of the sql.js branch** — a 12-unit curriculum does not need window functions, so a SQLite fallback loses less than it would have at 30 units. This **widens** the owner's options. |
| `R5` | The engine choice **is** the `R5` decision. Choosing PGlite accepts a High residual with lazy loading as the only mitigation measured. |
