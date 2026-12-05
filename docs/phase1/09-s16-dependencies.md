# `S16` · Dependency health assessment — evidence record

| | |
|---|---|
| **Research question** | Which load-bearing dependencies are healthy enough to build a multi-year product on? |
| **Status** | **COMPLETE** |
| **Result** | **Two candidates FAIL the bar, and both are ones the research recommended** — the parser (`S3`) and, once the editors were added, the editor (`S6`). Four pass; two are conditional. |
| **Risk addressed** | `R18`-adjacent (maintenance burden); new risk candidate in §7 |
| **Executed** | 2026-12-04 · live npm registry + GitHub REST API |
| **Bar committed** | **2026-12-04T15:00:53Z**, before any candidate was scored |
| **Raw evidence** | `evidence/s16-bar.md`, `s16-bar.timestamp`, `s16-output.txt`, **`s16b-editors.txt`** |

---

## 1. The method, and why the order of operations is the point

The seven-dimension bar was written to `evidence/s16-bar.md` and **timestamped at 15:00:53Z**. The
scoring script first ran at **15:03**. **No candidate had been scored when the bar was set.**

This matters because a dependency-health bar set *after* seeing the numbers is not a bar — it is a
rationalisation. The timestamp file exists so that claim is checkable rather than asserted.

The bar, in brief: (1) a release within 12 months · (2) top committer < 90% · (3) **≥ 2 people with
commits** · (4) issues answered within ~30 days or demonstrably triaged · (5) semver respected or
pre-1.0 disclosed · (6) a maintained upstream, or large enough to survive one maintainer leaving ·
(7) a named organisation or ≥ 3 maintainers.

**Scoring rule, pre-committed:** PASS = all seven · CONDITIONAL = fails 1–2 with a viable fallback
named · **FAIL = fails 3 or more, *or* fails dimension 1 or dimension 3.**

## 2. The live data — real, fetched 2026-12-04

| Package | Latest | Last publish | Commits/12 mo | People | Top committer | Issues sampled | Answered | Owner type |
|---|---|---|---|---|---|---|---|---|
| `@electric-sql/pglite` | 0.6.1 | 2026-11-27 | 186 | **42** | tdrz 51% | 4 | 2/4 | **Organization** |
| `sql.js` | 1.17.0 | 2026-11-19 | 41 | **8** | lovasoa 71% | 3 | **3/3** | **Organization** |
| `@sqlite.org/sqlite-wasm` | 3.54.1-build1 | 2026-10-19 | 64 | **7** | jurerotar 61% | 2 | 1/2 | User |
| `node-sql-parser` | 5.4.0 | 2026-01-12 | 45 | **7** | taozhi 71% | 10 | **0/10** | User |
| `libpg-query` | 18.3.0 | 2026-11-26 | 196 | **2** | pyramation **98%** | 0 (0 open) | n/a | **Organization** |
| `pgsql-ast-parser` | 12.0.2 | 2026-01-27 | **2** | **1** | oguimbal **100%** | 13 | **1/13** | User |

## 3. Scored against the bar

| | 1 cadence | 2 concentration | 3 bus factor | 4 issues | 5 semver | 6 upstream | 7 governance | **Verdict** |
|---|---|---|---|---|---|---|---|---|
| `@electric-sql/pglite` | ✅ | ✅ 51% | ✅ 42 | ✅ | ⚠️ pre-1.0, disclosed | ✅ PostgreSQL + funded org | ✅ | **PASS** |
| `sql.js` | ✅ | ✅ 71% | ✅ 8 | ✅ 3/3 | ✅ | ✅ SQLite upstream | ✅ | **PASS** |
| `@sqlite.org/sqlite-wasm` | ✅ | ✅ 61% | ✅ 7 | ⚠️ 1/2, thin sample | ✅ build-suffix disclosed | ✅ SQLite upstream | ✅ 7 committers | **PASS** |
| `node-sql-parser` | ✅ | ✅ 71% | ✅ 7 | **❌ 0/10 answered** | ✅ | ⚠️ no upstream, 248 forks | ✅ 7 committers | **CONDITIONAL** |
| `libpg-query` | ✅ | **❌ 98%** | **see §4** | ⚠️ 0 open issues | ✅ | ✅ **is** PostgreSQL's parser | ✅ org | **see §4** |
| `pgsql-ast-parser` | ⚠️ 10 mo | **❌ 100%** | **❌ 1** | **❌ 1/13 answered** | ✅ | **❌ no upstream, small** | **❌ 1 maintainer** | **FAIL** |

## 4. `libpg-query` — where the bar itself turned out to be imprecise

Its two committers in 12 months are **`pyramation` (193 commits, 98%)** and
**`devin-ai-integration[bot]` (3 commits, 2%)**.

| Reading | Dimension 3 | Verdict under the pre-committed rule |
|---|---|---|
| **Letter** — "≥ 2 people with commits" | 2 committers → **pass** | Fails only dimension 2 → **CONDITIONAL** |
| **Intent** — could the project survive the maintainer leaving? | **1 human** → **fail** | Fails dimension 3 → **FAIL** |

`[CONSTRAINT]` **Both readings are reported rather than one being chosen**, because choosing would be
exactly the manipulation the pre-committed bar exists to prevent. **A bot does not reduce bus factor**,
so the intent reading is the honest one for risk purposes; the letter reading is what the bar
literally says.

**And the bar has a defect this exposed.** Dimension 6 was written to rescue precisely this case —
`libpg-query` is a **WASM binding of PostgreSQL's own parser**, so the grammar it implements is
maintained by the PostgreSQL project, not by one person. What one person maintains is the *binding*.
But the scoring rule makes dimension 3 **fatal regardless of dimension 6**, so a thin wrapper over an
extremely well-maintained upstream scores the same as an abandoned original. **That is a flaw in the
bar, recorded rather than silently corrected.** The bar is not being rewritten after the fact; the
flaw is now a documented limitation of the instrument.

## 5. The finding that collides with `S3`

**`S3` recommended `pgsql-ast-parser` for v0.1** — full v0.1 grammar coverage, positioned errors with
a rendered caret, no WASM payload.

**`S16` fails it on five of seven dimensions**, including both fatal ones: **bus factor 1**, top
committer **100%**, **2 commits in twelve months**, **1 of 13 recent issues answered**, no upstream,
single-maintainer governance.

| Candidate | `S3` grammar | `S3` error quality | `S16` health | Net |
|---|---|---|---|---|
| `pgsql-ast-parser` | 19/19 v0.1 | **Best** — positioned caret | **FAIL** | Best teaching errors, worst health |
| `libpg-query` | 19/19 v0.1, 15/15 v0.15 | **Worst** — no cursor position | CONDITIONAL / FAIL (§4) | Best fidelity, unusable errors |
| `node-sql-parser` | 19/19 v0.1 | Positions present | **CONDITIONAL** | Middling, plus a **fidelity defect** (rejects valid `SELECT FROM`) |

`[OPEN]` **There is no candidate that is simultaneously healthy, faithful, and good at errors.**
Resolution belongs in `07-s8-stack.md` §5 and the owner decision sheet. It is not resolved here, and
it must not be resolved by quietly preferring whichever criterion makes the conflict disappear.

## 6. Licences — verified from the installed packages, with two gaps

| Package | `package.json` | **Licence text shipped?** | GitHub detection |
|---|---|---|---|
| `sql.js` | MIT | ✅ `LICENSE` — "MIT license" | **NOASSERTION** |
| `libpg-query` | MIT | ✅ `LICENSE` — "The MIT License (MIT)" | MIT |
| `node-sql-parser` | Apache-2.0 | ✅ `LICENSE` — Apache License | Apache-2.0 |
| `@electric-sql/pglite` | Apache-2.0 | ✅ `LICENSE` — Apache License | Apache-2.0 |
| **`pgsql-ast-parser`** | MIT | **❌ none shipped** | **None detected** |
| **`@sqlite.org/sqlite-wasm`** | Apache-2.0 | **❌ none shipped** | NOASSERTION |
| `codemirror`, `@codemirror/lang-sql`, `monaco-editor` | MIT | ✅ all three | — |

`[CONSTRAINT]` **For two packages the licence rests on a metadata field alone**, with no licence text
in the published tarball and, for `pgsql-ast-parser`, none detected in the repository either. That is
a weaker basis than a shipped licence file, and it is reported as such. Where GitHub reports
`NOASSERTION` for packages that *do* ship a licence file (`sql.js`, `@sqlite.org/sqlite-wasm`), the
shipped file is the better evidence and GitHub's classifier is simply failing.

## 7. Limitations

1. **Snapshot, one day.** Health is a trend. A single reading cannot distinguish a quiet month from
   decline — `pgsql-ast-parser`'s 2 commits in 12 months is suggestive, not conclusive.
2. **Issue samples are small** — 20 items requested, 0–13 actually issues rather than pull requests.
   `libpg-query` has **zero open issues**, which is ambiguous: excellent triage, or nobody filing.
3. **Commit counts include bots** in the raw data; the bot is separated only for `libpg-query`, where
   it changed the verdict. Other candidates' bot commits (`github-actions[bot]`, 20% of PGlite's) are
   **not** stripped from their percentages, so their concentration figures are slightly flattering.
4. **Dimension 5 was assessed from version sequences, not from changelogs.** No breaking change was
   actually traced to a major bump.
5. **The bar is this programme's own invention**, scored by its author. Dimension 6's interaction with
   the fatal rule (§4) is a demonstrated flaw; there may be others.
6. ~~CodeMirror and Monaco were not scored against the bar.~~ **CLOSED.** Both are now scored in
   `21-dependency-register.md`. **The result required a method correction and exposed the bar's defect
   a second time**: every CodeMirror repository is archived on GitHub, because the project **migrated
   to `code.haverbeke.berlin`** — `@codemirror/view` 6.44.2 was published 2026-11-26 with 263 versions
   behind it. Scoring it from GitHub would have produced a **false FAIL** for an actively maintained
   global standard. Monaco scores **CONDITIONAL** (0 of 6 issues answered, 912 open). **CodeMirror
   fails dimension 3 on the rule** (bus factor 1) while having **the best issue triage in the
   register** (19 of 20 answered). Separately, **`@codemirror/lang-sql` has not been published since
   2026-04-13** — and it is the package that supplies `S6`'s winning feature.

## 8. What the evidence supports

| Decision | Support |
|---|---|
| PGlite as the engine (if `S1`'s trade goes that way) | **Health-supported.** 42 committers, funded organisation, active. **Pre-1.0 remains a real exposure** — 181 open issues and a `0.5 → 0.6` jump mid-programme. |
| sql.js / SQLite-WASM as a fallback | **Health-supported** on both counts. |
| **`pgsql-ast-parser`** | **Health-rejected.** Adopting it means accepting that **one person who has made 2 commits this year** is the entire maintenance base for the product's SQL front end. |
| `node-sql-parser` | **Usable with a condition** — unanswered issues mean no upstream support path, and `S3` found a fidelity defect. |
| `libpg-query` | **Fidelity is unmatched and the upstream is PostgreSQL itself.** The binding is one human deep, and its errors carry **no cursor position** (`S3` §6). |
| **New risk candidate** | **`R26` — single-maintainer exposure in the layers that matter most.** Originally scoped to the parser; **the editor scoring widened it**, and `21-dependency-register.md` §5 shows the pattern: the packages best for a *teaching* product are single-author, and the corporately-backed alternatives carry the wrong defaults. Proposed in `12-risk-register-update.md`. |
| `R18` | **Unchanged.** This spike measured *other people's* maintenance, not Odyssey's contributor onboarding. |
