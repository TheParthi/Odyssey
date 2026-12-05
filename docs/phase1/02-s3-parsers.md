# `S3` · SQL parser evaluation — evidence record

| | |
|---|---|
| **Research question** | `RQ-04` — is there a parser with sufficient dialect fidelity at an acceptable bundle size? |
| **Status** | **COMPLETE** |
| **Result** | **Hypothesis FALSIFIED — in the favourable direction** |
| **Executed** | 2026-12-04, Node 24.20.0, win32 x64 |
| **Script** | `E:\odyssey-phase1-spikes\s3-parsers.mjs` · corpus `corpus.mjs` |
| **Raw evidence** | `evidence/s3-parsers.json` |

---

## 1. Hypothesis, as stated in Doc 14

> `libpg_query` (WASM) has the fidelity but not the size; the JavaScript parsers have the size but
> fail on recursive CTEs and window functions.

**Falsification condition:** false if a JavaScript parser covers the 12-unit curriculum's full grammar.

## 2. Method

Three parsers were **actually invoked** on a 37-query corpus: 19 queries covering the v0.1 curriculum
under owner decision `Q-11` (fundamentals → DDL/DML → joins → aggregation, terminating at the
duplicate-row join), 15 covering the rest of M04's module scope (deferred to v0.15), and 3
deliberately malformed queries for error-reporting quality.

Coverage was assessed **against the two tiers separately**, so v0.15 is not accidentally designed out.

## 3. Results — real

| Parser | Version | v0.1 coverage (19) | Full-module coverage (15) | Rejects malformed (3) | Error positions |
|---|---|---|---|---|---|
| `libpg-query` (WASM) | 18.3.0 | **19/19** | **15/15** | 2/3 | **0/3** |
| `pgsql-ast-parser` | 12.0.2 | **19/19** | 11/15 | 2/3 | 1/3 |
| `node-sql-parser` | 5.4.0 | **19/19** | 13/15 | 3/3 | 3/3 |

**Full-module failures:**

- `pgsql-ast-parser` — `WITH RECURSIVE`, window frame (`ROWS BETWEEN … PRECEDING`), `SET TRANSACTION ISOLATION LEVEL`, `EXPLAIN (ANALYZE, FORMAT JSON)`
- `node-sql-parser` — `SET TRANSACTION ISOLATION LEVEL`, `EXPLAIN (ANALYZE, FORMAT JSON)`

**Payload (measured, from `S1`'s payload run):** `libpg-query` WASM is **1.62 MB raw / 0.23 MB brotli**.
The two JavaScript parsers add no WASM at all.

**Licences, from the installed packages:** `libpg-query` MIT · `pgsql-ast-parser` MIT ·
`node-sql-parser` Apache-2.0. `[CONSTRAINT]` `pgsql-ast-parser` ships **no licence text** — the MIT
claim rests on a `package.json` field alone, and GitHub detects no licence in its repository. See
`09-s16-dependencies.md` §6.

## 4. The falsification condition was met

**All three parsers cover the v0.1 grammar completely — 19/19 each.** The hypothesis predicted the
JavaScript parsers would fail on recursive CTEs and window functions, and they do — but **both of
those concepts were moved to v0.15 by owner decision `Q-11`.**

This is the first measured instance of `Q-11` reducing *technical* risk rather than only content
volume. The curriculum reduction was made for product-quality reasons; it also removed the grammar
that would have forced the expensive parser.

## 5. An error in this spike's own test, found by the engine

The corpus classified `SELECT FROM employees` as malformed. **It is valid PostgreSQL** — a
zero-column select — and `S1`'s engine run confirms it:

| Engine | `SELECT FROM employees` |
|---|---|
| PGlite 0.6.1 (PostgreSQL 19.0) | **accepted** |
| sql.js 1.17.0 (SQLite 3.54.1) | rejected: `near "FROM": syntax error` |

So `libpg-query` and `pgsql-ast-parser` were **right** to accept it, and `node-sql-parser`'s
rejection is a **fidelity defect, not a strength**. Its apparent 3/3 on malformed input is really
2/3 plus one false positive.

`[CONSTRAINT]` The "rejects malformed" column in §3 is therefore **not a quality ranking**. A parser
that rejects more is not better; a parser that matches PostgreSQL is better.

## 6. The finding that changes a product decision

**`libpg-query` 18.3.0 exposes no cursor position on a syntax error.** Its error object carries only
`message`, `sqlDetails`, `name` and `stack`:

```
keys: [ 'stack', 'message', 'sqlDetails', 'name' ]
cursorPosition: undefined   cursorpos: undefined   position: undefined
message: 'syntax error at or near "SELCT"'
```

For a teaching product this matters more than grammar coverage. *"Syntax error at or near SELCT"*
cannot be rendered as a caret under the offending token. `pgsql-ast-parser` produces a positioned,
rendered error:

```
Syntax error at line 1 col 7:
1  SELCT * FROM employees
         ^
```

So the parser with perfect fidelity has the **worst** learner-facing errors, and a parser that is
weaker on grammar the product no longer teaches has the best. That inversion is not something any
document anticipated.

## 7. Limitations

- **37 queries, hand-written by this model.** They cover the curriculum's *concepts*, not the long
  tail of syntax a learner will actually type. A real learner's typos are the harder input.
- **Grammar coverage only.** Whether each parser's AST is *shaped usefully* for `S4`'s decomposition
  was not scored here — `S4` answered it indirectly by using `pgsql-ast-parser` successfully.
- **No malformed-input corpus worth the name.** Three queries is a smoke test.
- **Error positions were detected heuristically** by regex over the serialised error. A parser could
  expose a position in a form the heuristic missed.

## 8. What the evidence supports

| Decision | Support |
|---|---|
| `RQ-04` | **Answered for v0.1.** Any of the three works; the choice turns on error quality and bundle, not coverage. |
| **Recommendation** | `pgsql-ast-parser` for v0.1 — full v0.1 coverage, positioned errors, no WASM payload. **Conditional on `S16`, which fails it** (see `09-s16-dependencies.md`): bus factor 1. |
| `S4`'s feasibility | Confirmed — `pgsql-ast-parser` parsed every query `S4` needed. |
| `S8`'s bundle budget | A JavaScript parser costs ~0 MB against `S1`'s payload problem. |
| **v0.15 readiness** | `libpg-query` remains the only candidate covering the deferred grammar. **Do not design it out.** |

`[OPEN]` The parser recommendation and the dependency-health finding **point in opposite
directions**. Resolution is in `07-s8-stack.md` §5 and the owner decision sheet, not here.
