# Dependency register

| | |
|---|---|
| **Purpose** | **Phase 2 entry gate 3**: *"Dependency register complete, including health and licence obligations."* |
| **Method** | The `S16` seven-dimension bar, committed and timestamped **2026-12-04T15:00:53Z before any candidate was scored** (`evidence/s16-bar.md`) |
| **Data** | Live npm registry + GitHub REST API, 2026-12-04. **Curated** — other people's published facts, fetched live, not produced here |
| **Result** | **8 packages scored. 4 PASS · 2 CONDITIONAL · 2 FAIL.** One required a method correction (§3) |
| **Raw evidence** | `evidence/s16-output.txt`, `evidence/s16b-editors.txt` |

---

## 1. The register

**Load-bearing** = removing it would require redesigning a v0.1 feature.

| Package | Version | Licence | Licence text shipped? | Last publish | Commits/12 mo | People | Top committer | Issues answered | **Verdict** | Role |
|---|---|---|---|---|---|---|---|---|---|---|
| `@electric-sql/pglite` | 0.6.1 | Apache-2.0 | ✅ | 2026-11-27 | 186 | **42** | tdrz 51% | 2/4 | ✅ **PASS** | Engine (candidate A) |
| `sql.js` | 1.17.0 | MIT | ✅ | 2026-11-19 | 41 | **8** | lovasoa 71% | **3/3** | ✅ **PASS** | Engine (candidate B) |
| `@sqlite.org/sqlite-wasm` | 3.54.1-build1 | Apache-2.0 | ❌ **none** | 2026-10-19 | 64 | **7** | jurerotar 61% | 1/2 | ✅ **PASS** | Engine (candidate B′) |
| `monaco-editor` | 0.58.0 | MIT | ✅ | **2026-12-04** | 266 | **16** | dependabot 57% | **0/6** | ⚠️ **CONDITIONAL** | Editor (candidate B) |
| `node-sql-parser` | 5.4.0 | Apache-2.0 | ✅ | 2026-01-12 | 45 | **7** | taozhi 71% | **0/10** | ⚠️ **CONDITIONAL** | Parser (candidate C) |
| `codemirror` + `@codemirror/*` | 6.0.2 / view 6.44.2 | MIT | ✅ | **2026-11-26** | see §3 | see §3 | marijnh | **19/20** | ❗ **see §3** | **Editor (recommended)** |
| `libpg-query` | 18.3.0 | MIT | ✅ | 2026-11-26 | 196 | **2** (1 human + 1 bot) | pyramation **98%** | 0 open issues | ❌ **FAIL on intent** | Parser (candidate B) |
| `pgsql-ast-parser` | 12.0.2 | MIT | ❌ **none** | 2026-01-27 | **2** | **1** | oguimbal **100%** | **1/13** | ❌ **FAIL** | Parser (candidate A, `S3`-recommended) |

## 2. Licence obligations

| Licence | Packages | Obligation |
|---|---|---|
| **MIT** | `sql.js`, `libpg-query`, `pgsql-ast-parser`, `codemirror`, `@codemirror/lang-sql`, `monaco-editor` | Reproduce the copyright notice and licence text in distributed builds |
| **Apache-2.0** | `@electric-sql/pglite`, `@sqlite.org/sqlite-wasm`, `node-sql-parser` | Notice + licence text; state modifications if any are made; patent grant applies |

**No copyleft, no attribution-in-UI requirement, no commercial restriction. Nothing constrains the
content licence** (`17-owner-decision-sheet.md` item 7).

`[CONSTRAINT]` **Two packages ship no licence text** — `pgsql-ast-parser` and
`@sqlite.org/sqlite-wasm`. Their licence rests on a `package.json` field alone, and for
`pgsql-ast-parser` GitHub detects no licence in the repository either. **A NOTICE file assembled from
`package.json` metadata is weaker evidence than one assembled from shipped licence texts**, and that
should be known before publishing any third-party licence list.

A second discrepancy: GitHub reports `NOASSERTION` for `sql.js` and `@sqlite.org/sqlite-wasm`, both of
which **do** ship a licence file. **The shipped file is the better evidence; GitHub's classifier is
simply failing.**

## 3. CodeMirror — where the method itself broke

Scoring CodeMirror from GitHub produced this:

```
codemirror/dev          archived=True  pushedAt=2026-04-15  commits(12mo)=4   people=1  marijnh 100%
codemirror/lang-sql     archived=True  pushedAt=2026-04-15  commits(12mo)=6   people=1  marijnh 100%
codemirror/view         archived=True  pushedAt=2026-04-15
codemirror/state        archived=True  pushedAt=2026-04-15
codemirror/autocomplete archived=True  pushedAt=2026-04-15
```

**Every CodeMirror repository is archived on GitHub.** Taken at face value, that is dimension 1 and
dimension 3 failed — a **FAIL** under the pre-committed rule, for the editor `S6` recommends.

**It would have been the wrong answer.** The installed packages point somewhere else:

| Package | Installed version | `repository` field |
|---|---|---|
| `@codemirror/view` | **6.44.2** | `code.haverbeke.berlin/codemirror/view.git` |
| `@codemirror/state` | 6.7.6 | `code.haverbeke.berlin/codemirror/state.git` |
| `@codemirror/lang-sql` | 6.10.0 | `github.com/codemirror/lang-sql.git` *(still the archived repo)* |

**CodeMirror migrated off GitHub.** Host-independent evidence from npm:

| Package | Latest | Last publish | Versions published |
|---|---|---|---|
| **`@codemirror/view`** | **6.44.2** | **2026-11-26** | **263** |
| `@codemirror/language` | 6.13.1 | 2026-10-07 | — |
| `@codemirror/autocomplete` | 6.20.4 | 2026-10-19 | — |
| `@codemirror/state` | 6.7.6 | 2026-09-22 | — |

Release cadence of the core view package through 2026: `6.43.11` (3 Sep) → `6.43.15` (19 Oct) →
`6.44.0` (25 Nov) → `6.44.1` → **`6.44.2` (26 Nov)**. **Actively maintained, eight days before this
register was written.**

### Scored honestly

| Dimension | Result |
|---|---|
| 1 · Release cadence | ✅ **PASS** — core published 2026-11-26 |
| 2 · Concentration | ⚠️ **UNMEASURABLE by this method.** The GitHub mirror says marijnh 100%; the live repository is self-hosted and the bar has no way to read it |
| 3 · Bus factor | ❌ **1 on all available evidence.** Fatal under the pre-committed rule |
| 4 · Issue latency | ✅ **19 of 20 answered, 18 of 20 closed** — **the best triage of any package in this register** |
| 5 · Semver | ✅ **263 versions**, stable 6.x, clean patch cadence |
| 6 · Upstream size | ⚠️ No upstream — it *is* the upstream. 7,796 stars; one of two de-facto browser editors |
| 7 · Governance | ❌ A GitHub Organization in name, **one maintainer in practice** |

**Verdict: FAIL under the pre-committed rule (dimension 3), and the rule is measuring the wrong
thing here.** This is the **second** instance of the defect `S16` §4 already recorded for
`libpg-query`: the scoring rule makes bus factor fatal regardless of dimension 6, so a
single-maintainer project that is a global standard with excellent triage and a release eight days ago
scores the same as an abandoned one.

`[CONSTRAINT]` **The bar is not being rewritten after the fact.** Both readings are reported, the
defect is recorded for the second time, and the recommendation below states the risk plainly rather
than scoring around it.

### A sharper concern inside CodeMirror

**`@codemirror/lang-sql` was last published 2026-04-13 — nearly eight months ago — and its repository
is archived with no self-hosted replacement in its `repository` field.** While CodeMirror's *core*
moved and kept shipping, **the SQL language package did not follow.**

**That is the package `S6` depends on for the schema-aware completion that won it the recommendation.**
It is the single most specific dependency risk in this register, and it was invisible until the
editors were scored.

## 4. Verdicts against the pre-committed rule

> PASS = all seven · CONDITIONAL = fails 1–2 with a viable fallback named · **FAIL = fails 3 or more,
> *or* fails dimension 1 or 3.**

| Package | Fails | Verdict |
|---|---|---|
| `@electric-sql/pglite` | pre-1.0 only (dim 5 caveat, disclosed) | ✅ **PASS** |
| `sql.js` | none | ✅ **PASS** |
| `@sqlite.org/sqlite-wasm` | thin issue sample; no licence text | ✅ **PASS** |
| `monaco-editor` | **dim 4** (0/6 answered, 912 open issues) | ⚠️ **CONDITIONAL** |
| `node-sql-parser` | **dim 4** (0/10 answered) | ⚠️ **CONDITIONAL** |
| `codemirror` | **dim 3**, dim 7; dim 2 unmeasurable | ❌ **FAIL on the rule, disputed — §3** |
| `libpg-query` | **dim 2**; **dim 3 on intent** | ❌ **FAIL on intent — `S16` §4** |
| `pgsql-ast-parser` | **dims 2, 3, 4, 6, 7** | ❌ **FAIL, undisputed** |

## 5. The conflict this register makes unavoidable

**Every package the research recommended scores worse on health than the one it beat.**

| Layer | Research recommends | Why | Health |
|---|---|---|---|
| **Editor** | **CodeMirror** (`S6`) | 7.4× smaller, no Tab trap, schema completion works | ❌ **FAIL on the rule** · bus factor 1 · **`lang-sql` stale 8 months** |
| | *(beaten: Monaco)* | larger, traps Tab, no schema knowledge | ⚠️ **CONDITIONAL** — Microsoft, 16 committers, published today |
| **Parser** | **`pgsql-ast-parser`** (`S3`) | only candidate with positioned errors | ❌ **FAIL** · 2 commits in 12 months |
| | *(beaten: `libpg-query`)* | perfect fidelity, no cursor position | ❌ FAIL on intent, but **upstream is PostgreSQL itself** |

`[CONSTRAINT]` **This is a pattern, not a coincidence, and it should be named as one.** The packages
that are best for a *teaching* product — small, precise about errors, schema-aware — are written by
single authors with strong design opinions. The packages with corporate backing and many committers
are built for *professional* tools and carry the wrong defaults (Monaco's Tab trap, `libpg-query`'s
absent error positions). **The product's quality requirements and its supply-chain requirements pull
in opposite directions**, and no candidate resolves both.

**It does not change either recommendation**, because `S6`'s and `S3`'s findings are about measured
behaviour and this register is about maintenance risk. **It does change the mitigation**, and the
mitigation is the same in both layers: **isolate behind an interface.** `S3` measured that all three
parsers cover the v0.1 grammar 19/19, so a parser swap is ~a day. The same discipline applied to the
editor keeps CodeMirror's bus factor from being an existential risk.

## 6. Obligations and actions this register creates

| # | Action | Trigger |
|---|---|---|
| 1 | **Isolate parser and editor behind interfaces** | `R26`'s mitigation; now applies to the editor too |
| 2 | **Watch `@codemirror/lang-sql` specifically** — if it is still unpublished at Phase 2 entry, plan to vendor or fork it | §3. It is small and MIT, so forking is viable |
| 3 | Assemble the NOTICE file from **shipped licence texts**, flagging the two packages that ship none | §2 |
| 4 | Re-score on every major version bump, and **do not score CodeMirror from GitHub** | §3 |
| 5 | **Rewrite the bar's fatal rule** before reusing it: dimension 6 must be able to offset dimension 3 | §3, `S16` §4 — **the defect has now appeared twice** |

## 7. Limitations

1. **One day's snapshot.** Health is a trend; this is a reading.
2. **Issue samples are 0–20 items** and mix issues with pull requests. `libpg-query`'s zero open issues
   is ambiguous — excellent triage, or nobody filing.
3. **Bot commits are stripped only where they changed a verdict** (`libpg-query`). Monaco's 57% top
   committer is **dependabot**, and PGlite's includes 20% `github-actions[bot]`, so **their
   concentration figures are flattering and their human bus factors are lower than stated.**
4. **Dimension 5 was assessed from version sequences, not changelogs.** No breaking change was traced
   to a major bump.
5. **CodeMirror's self-hosted repository was not queried** — only its npm output. Concentration and
   governance for the live project are **unmeasured, not measured-as-bad**.
6. **The bar is this programme's own invention**, scored by its author, and now has one demonstrated
   defect that fired twice.
