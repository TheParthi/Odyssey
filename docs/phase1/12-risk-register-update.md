# Phase 1 risk register update — evidence-based

| | |
|---|---|
| **Basis** | The eleven executed spikes. Every change below cites the record that justifies it. |
| **Rule applied** | **No risk is downgraded without evidence.** A risk whose *mitigation* improved but whose *severity* is unproven keeps its level. |
| **Source register** | `../phase0.5/09-risk-review.md` — **not replaced**; this document is the Phase 1 overlay |
| **Brief requirement** | §9 — attend specifically to `R5`, `R6`, `R14`, `R15`, `R18`, `R25` |

---

## 0. Summary of movements

| Direction | Count | Risks |
|---|---|---|
| **Downgraded** | **0** | — |
| **Raised** | **1** | `R16` (Low-medium → **Medium**) |
| **Worsened in substance, same level** | **1** | `R5` — brotli measured 16 s worse than derived; **plus a boot-time dimension no delivery change can mitigate** |
| **Scope widened** | **1** | `R26` — now covers the editor layer as well as the parser |
| Severity unchanged, mitigation **strengthened** by evidence | 3 | `R3`, `R14`, `R15` |
| Severity unchanged, mitigation **weakened** by evidence | 2 | `R15` (one item struck), `R18` |
| Unchanged, no valid new evidence | 2 | `R6`, `R25` |
| **New** | **2** | `R26`, `R27` |

`[CONSTRAINT]` **Not one risk was lowered.** Phase 1 produced a great deal of favourable evidence —
four of four provenance classes caught, zero replay divergence, all parsers covering the grammar —
and **none of it reduced a risk level.** That is the correct outcome, not a timid one: every
favourable finding strengthened a *mitigation*, and the severities rest on exposures Phase 1 did not
remove.

---

## 1. `R5` — WASM payload vs the beginner's laptop · 🟠 High → **🟠 High (unchanged)**

| | |
|---|---|
| **Gate** | `S1` — **now complete** |
| **What Phase 0.5 said** | *"Residual stays High pending `S1`."* |

**The evidence** (`01-s1-engine-benchmark.md`):

| Measured | |
|---|---|
| PGlite brotli payload | **3.66 MB** |
| Cold boot, assets local, no network | **9,019 ms** |
| Time to first content, 3G | **621 ms** — flat across a 22× bandwidth range |
| **Time to engine ready, 3G, uncompressed** | **330,793 ms — 5 min 31 s** |
| **Time to engine ready, 3G, brotli — MEASURED** | **95,929 ms — 1 min 36 s** |
| **Time to engine ready, warm cache, unthrottled** | **2,296 ms** |

**Verdict: High, confirmed, and arguably understated by the original wording.** Phase 0.5 said `R5`
decides "whether P1 is reachable at all". The measurement splits that question in two:

- **The reading path is reached.** 0.6 s to first content on 3G. Lazy loading works, and this is a
  genuine mitigation success.
- **The executing path is marginal at best.** ~80 s derived to a first query on 3G.

**No downgrade — and the risk is now measurably worse than the first pass reported.**

`[CONSTRAINT]` **The ≈80 s brotli figure was a derivation, and it was optimistic.** A compressing
server was built and the run repeated: **3G measures 95,929 ms**, 16 seconds worse than the
calculation, at a 3.45× speedup rather than the predicted 4×. **The number previously used to call
persona P1 "marginal" was too kind.**

**A second, larger finding.** With **every byte cached**, PGlite still needs **~2.3 s** before a query
can run. That is engine instantiation, not transfer, and **no cache, CDN or compression removes it**.
Consequence: **`NFR-102` (≤1.5 s repeat visit) and `NFR-103` (≤3 s engine ready) cannot be met with
PGlite at any network speed** — `20-nfr-validation.md` §2, §3. `R5` has therefore grown a second
dimension: it is no longer only a payload risk but **a boot-time risk that delivery engineering cannot
mitigate.**

Reasons there is still no downgrade:

1. ~~The compression improvement is derived.~~ **Measured, and worse than derived.**
2. **`AC-Q-C14-3` (streamed byte progress) is untested**, and at 80–330 s it is the item that decides
   whether a learner waits.
3. **One machine, emulated network.** No real phone, no real 3G, no packet loss.
4. **`R5`'s resolution now depends on `S8`**, which is blocked on the owner. Choosing sql.js would
   largely dissolve `R5` and would cost the product's differentiator.

**Mitigation status:** `Q-3`'s five-item floor — items 1, 2, 4 **demonstrated satisfiable**, item 5
**done** (`Q-G6` baseline set), **item 3 untested**.

---

## 2. `R6` — Content volume dwarfs engineering · 🔴 Critical → **🔴 Critical (unchanged)**

| | |
|---|---|
| **Gate** | `S5` cost measurement — **BLOCKED** |

**The evidence** (`04-s5-authoring.md` §6): two units were authored in **66 seconds of wall clock**
by this model.

`[CONSTRAINT]` **That number is not evidence about `R6` and must never be quoted as such.** `R6`
exists because *human* content estimates are optimistic. Doc 07's 4–8 h per unit is a human estimate
about human work; a model emitting YAML in a minute measures none of it — not the research, not the
pedagogical judgement, not the rewriting, not the fatigue at unit 9 of 12.

**The hypothesis "real per-unit cost exceeds 4–8 h" is neither supported nor falsified. It is
untested.**

**Unchanged. No downgrade, and specifically no downgrade on the strength of a fast machine.** What
*did* improve is unrelated to volume: content CI (§3 below) makes the units that do get written
safer, not cheaper.

**The one measurement that would move this risk** is a human author with a timer for one hour
(`00-research-execution-register.md` §2 item 1). It remains the highest-value unexecuted hour in the
programme.

---

## 3. `R14` — Incorrect educational explanations · 🔴 Critical → **🔴 Critical (unchanged)**

> **`D-3` SETTLED 2026-12-05 — this entry's open question now has an answer, and the severity
> still does not change.** The owner retained principle 11 and `Q-5` condition 5, kept human
> educational review **mandatory**, and **deferred `S15`** until two or three SQL-competent
> reviewers independent of authoring exist. `R14`'s two mitigations are therefore recorded as:
> content CI — **measured effective once** (`S5`); human review — **efficacy `UNVALIDATED`,
> not passed.** No claim that the review checklist is effective may be made until `S15`
> reports. Normative record: `../decisions/OWNER-DECISIONS-2026-12-05.md`. The text below is
> preserved as written.

**Mitigation materially strengthened, by demonstration rather than by argument.**

**The evidence** (`04-s5-authoring.md` §4): content CI caught a **real educational defect in the
second unit ever authored.** Unit 12 taught that an empty department yields one NULL row from a
`LEFT JOIN` so `count(*)` reports 1 — with an exercise requiring the learner to observe exactly
that — and **the dataset contained no empty department.** The lesson, exercise, hint and feedback
were all teaching something the learner could not observe. **Nothing about the prose looked wrong.**

Then the fix changed the join count from 4548 to 4537, and **CI immediately failed two places that
number had been hard-coded** — one in `unit.yaml`, one in prose in a different file that no exercise
validator would ever touch.

**This is `R14` caught in the act, by a machine.** It is the strongest `R14` evidence Phase 1
produced.

**Why the severity does not move:**

1. **CI checks only mechanically checkable claims.** It cannot judge whether this is the right way to
   teach fan-out, or whether the named misconceptions are ones learners actually hold.
2. **`S15` (review efficacy) is not authorised.** The question of whether review catches pedagogical
   error is entirely unexamined. **Nothing here validates educational correctness.**
3. **`S13`'s V6 is undetectable** (§6 below) — an author can call `mintReal()` on simulated data and
   no tool can tell.
4. One maintainer still means self-review.

**New exposure found, see `R27`:** `S17` run 3 showed a lesson's claim about *which operator the
engine chose* can become false from a settings change alone, with the author writing nothing wrong.

---

## 4. `R15` — Silent total data loss · 🟠 High → **🟠 High (unchanged)** · one mitigation **struck**

**The evidence** (`06-s7-persistence.md`):

| Probe | Result |
|---|---|
| `navigator.storage.persist()` | **`granted: false`, no prompt, `persisted()` still false** |
| `clear-site-data` → IndexedDB | **destroyed** |
| `clear-site-data` → **OPFS** | **also destroyed** |
| Fresh profile | empty — indistinguishable from a new learner |
| **Every loss mode reached** | **detectable on the next load** |
| Quota exhaustion | **NOT REACHED — untested** |
| `estimate().usage` after writing 60 MB | **reported 0.15 MB** |

### Two corrections to the mitigation list

`[CONSTRAINT]` **Phase 0.5 mitigation (d) — *"request persistent storage where the browser offers
it"* — is measured as ineffective on a first visit.** Chromium denies it silently on engagement
heuristics, which **persona P1 on day one does not meet.** The item is not wrong to attempt; it is
wrong to count as mitigation. It is hereby **struck as a mitigation and retained as an opportunistic
attempt.**

`[CONSTRAINT]` **OPFS is ruled out as a backup tier.** It dies with the same user action as
IndexedDB, so a two-tier local design provides no additional durability.

### What improved

Mitigations (b) export prompts and (c) honest first-run disclosure are **supported by measurement**:
every loss mode reached is **detectable on next load**, so the product can tell a cold start from a
new learner and say so. *Detectable* is not *recoverable* — the data is still gone — but it converts
a silent failure into an honest one, which Phase 0.5 identified as the actual requirement.

**No downgrade**, because the hazard Phase 0.5 names by name — **Safari's eviction window — was not
tested at all.** No Apple device is available. That is the single largest gap in `S7`.

**Firm conclusion carried forward:** **export must exist in v0.1**, justified by measurement rather
than by caution.

---

## 5. `R18` — Contributor onboarding never happens · 🟠 High → **🟠 High (unchanged)** · mitigation **weakened**

**No spike measured Odyssey's own onboarding.** `S16` measured *other people's* maintenance health,
which is `R17`, not `R18`.

`[CONSTRAINT]` **One `R18` mitigation is weakened by evidence.** Phase 0.5 leans on *"content as data
with no code change required"*. `S5` §5 found the authoring format splits into **two author roles**:

| Observation | Effect on `R18` |
|---|---|
| YAML + Markdown, no code in a unit | Supports the claim |
| Exercise validation needs a correct SQL query and knowledge of row sets | **Against** — programmer work |
| Prose must be *educationally* correct about engine behaviour (unit 12 requires understanding hash joins) | **Strongly against** — a non-programmer cannot author it |

So *"a non-programmer can contribute content"* is **unproven, and the evidence points against it for
the harder units.** `R18`'s residual was already **High** and already described as largely outside
engineering control, so the level does not move — but the mitigation needs rewriting in Phase 2 to
name two roles rather than one.

**`Q-G8`'s stranger test remains the only real measurement, and it needs a person. Not started.**

---

## 6. `R16` — Modelled content mistaken for real · 🟠 High, residual Low-medium → **residual 🟡 Medium ↑**

**This is the one upward movement, and it is evidence-based.**

Phase 0.5 set `R16`'s residual at *"Low-medium — and only because the mitigation is structural rather
than editorial."* `S13` tested that structure and found a hole.

| Class | Caught by |
|---|---|
| V1 missing provenance · V2 reasonless `modelled` · V3 render downgrade · V4 curated-into-real | **Type system, build time** ✅ |
| V5 `real` hand-minted via an `as`-cast | **Lint only** — `tsc` accepts it |
| **V6 `mintReal()` genuinely called, on modelled data** | **NOTHING. Undetectable mechanically.** |

The favourable half is real and discharges `Q-1` condition 5 for the enumerated classes. **But the
mitigation's claim to being *structural* is now qualified:** V5 depends on a CI lint step that can be
skipped, and **V6 cannot be caught by any tool**, because the minting function really was invoked —
no static analysis can know its input was simulated.

**Raised to Medium**, because the premise of the Low-medium rating — that the mitigation is structural
rather than editorial — **is now known to be only partly true.** The residual control for V6 is human
review of `mintReal()` call sites, which is editorial.

**The required new control has now been built and tested** (`08-s13-provenance.md` §6.1): only the
engine adapter may import `mintReal`, enforced by a rule on import paths. **3 of 3 illegal importers
caught — including an aliased import and a `require()` — with no false positives, and type-only
imports correctly ignored.**

`[CONSTRAINT]` **This does not reverse the upgrade to Medium.** The rule reduces the reviewed surface
from the whole codebase to **one file**, which is a large gain for a one-maintainer project. **It does
not detect V6**: inside that file, `mintReal()` can still be called on simulated data and no tool can
tell. The residual control remains **human review**, which is editorial — the exact reason the
Low-medium rating no longer holds.

---

## 7. `R3` — SQL honesty · 🟠 High → **🟠 High (unchanged)**, mitigation now mechanical

**The evidence** (`03-s4-decomposition.md`): 12 of 15 queries fully reconcilable; **3 divergences,
all at the pre-filter/pre-aggregation stage**, caused by filter pushdown and aggregate pushdown. The
refusal rule shows 22 of 25 stages and refuses 3, with no false positives or negatives on the corpus.

**Lowered in practice, not in level.** The mitigation moved from prose to a mechanical test. The
residual stays material for one stated reason: **the rule is self-referential** — it uses the plan's
`Actual Rows` both to detect divergence and to decide what to show, so a coincidental row-count match
would pass while still being a fiction. On this 25-stage corpus that did not occur; the corpus is too
small to bound how often it would.

---

## 8. `R17` — Dependency abandonment · 🟠 High → **🟠 High (unchanged)**

**The evidence** (`09-s16-dependencies.md`), against a bar committed at **15:00:53Z before any
scoring**:

| Package | Verdict |
|---|---|
| `@electric-sql/pglite` | **PASS** — 42 committers, funded organisation, active. **Pre-1.0**: 181 open issues, and it jumped 0.5.14 → 0.6.1 mid-programme |
| `sql.js` · `@sqlite.org/sqlite-wasm` | **PASS** — SQLite upstream |
| `node-sql-parser` | **CONDITIONAL** — 0 of 10 issues answered |
| `libpg-query` | Fails the bar's **intent** — 1 human + 1 bot, 98% concentration |
| **`pgsql-ast-parser`** | **FAIL** — bus factor 1, 100% concentration, **2 commits in 12 months**, 1 of 13 issues answered, **no licence text shipped** |

Phase 0.5's specific worry — *"the leading Postgres-in-WASM option is comparatively young and
effectively single-vendor"* — is **partly relieved**: PGlite has 42 committers and an organisation
behind it. **But `R17` is not downgraded**, because pre-1.0 status is itself the exposure Phase 0.5
named, and because the parser layer turned out to be the weaker link. See `R26`.

---

## 9. `R25` — Phase 0.5 inflates commitment, not just ambition · 🔴 Critical → **🔴 Critical (unchanged)**

**Phase 1 added no product scope.** No module, no curriculum unit, no acceptance criterion, no studio.
`Q-11`'s ~12-unit boundary is untouched, and the deferred content is preserved rather than deleted.

`[CONSTRAINT]` **But Phase 1 did produce named follow-on work, and that is exactly how `R25`
operates.** The honest list, so it cannot migrate into v0.1 unnoticed:

| Follow-on | Source | Rough size |
|---|---|---|
| `mintReal` import-restriction lint rule | `S13` §6 | hours |
| Streamed byte progress for `AC-Q-C14-3` | `S1` §5 | Phase 2 |
| Negative tests for the conformance suite | `S18` §7 | ~1 h |
| CodeMirror `aria-label`; Monaco `tabFocusMode` if chosen | `S6` §5, §3 | small |
| Re-run `S13`/`S18` in the chosen stack | `S8` §6 | ~2 h |
| Health-score CodeMirror and Monaco | `S16` §7.6 | ~30 min |
| A second domain with cardinality, to de-vacuate C6 | `S18` §6 | ~half a day |
| Human authoring-cost measurement | `S5` §6 | ~1 h of a person |
| Safari/iOS eviction test | `S7` §7 | needs a device |

**None of these is authorised, scheduled, or added to v0.1 by this document.** They are recorded as
candidates so the owner can refuse them deliberately. `R25`'s level does not move, because the
mechanism it warns about — reading a recommendation as a plan — is unchanged in kind.

**A note of discipline:** two candidate new risks were considered and **deliberately folded into
existing entries rather than added** — the `mintReal` V6 gap into `R16`, and the authoring-role split
into `R18`. Adding register entries for findings that belong inside existing ones is itself the
inflation `R25` describes.

---

## 10. New risks

### `R26` — The best-for-teaching packages are single-maintainer; the well-staffed ones have the wrong defaults · 🟠 **High**

| | |
|---|---|
| **Likelihood** | High — it is already the case · **Impact** Medium-High · **Owner** Owner decision, then Phase 2 |
| **Evidence** | `02-s3-parsers.md` §6, `09-s16-dependencies.md` §5 |
| **Risk** | The SQL front end must choose between (a) `pgsql-ast-parser` — best learner errors, **health FAIL**, one maintainer with 2 commits this year; (b) `libpg-query` — perfect fidelity and the deferred v0.15 grammar, but **no cursor position on errors at all**, so a learner cannot be shown a caret under their mistake; (c) `node-sql-parser` — middling health plus a **measured fidelity defect** (rejects `SELECT FROM employees`, which real PostgreSQL accepts). |
| **Scope widened after the editors were scored** | Originally a parser-only risk. `21-dependency-register.md` §5 shows the **same pattern in the editor layer**: `S6` recommends **CodeMirror** (7.4× smaller, no Tab trap, working schema completion) which **fails the health bar on bus factor 1** and whose `@codemirror/lang-sql` — the package supplying the winning feature — **has not been published since 2026-04-13**. The alternative, Monaco, is Microsoft-backed with 16 committers and **traps plain Tab** while answering **0 of 6 issues**. |
| **The pattern, named** | The packages best for a *teaching* product are small, precise about errors and schema-aware — and written by single authors with strong design opinions. The corporately-backed alternatives are built for *professional* tools and carry the wrong defaults. **The product's quality requirements and its supply-chain requirements pull in opposite directions.** |
| **Why it is not just `R17`** | `R17` is about a dependency dying. **`R26` is about there being no healthy option to move to**, in two layers at once. |
| **Mitigation** | **Isolate parser *and editor* behind interfaces from day one.** `S3` measured that all three parsers cover the v0.1 grammar 19/19, so substitution is roughly a day rather than a redesign — this is the mitigation that actually bounds the risk, and it now applies to two layers. Additionally: **watch `@codemirror/lang-sql`** — small and MIT, so vendoring or forking is viable if it stays unpublished; and compute error positions independently of the parser (unevaluated, `07-s8-stack.md` §5). |
| **Residual** | **Medium**, once the interface exists. **High until it does.** |

### `R27` — Environment-induced false teaching claims · 🟠 **High**

| | |
|---|---|
| **Likelihood** | Medium-High · **Impact** High · **Owner** Maintainer |
| **Evidence** | `10-s17-reproducibility.md` §5 — **run 3, measured** |
| **Risk** | A lesson states which operator the engine chose. **One setting changes and the statement becomes false, with identical rows and no authoring error.** Measured: with `enable_hashjoin = off`, the same query on the same data returned **byte-identical rows** (hash `16653b97fe423be4` both times) while the plan went from `Hash Join` to **`Merge Join` with two new `Sort` nodes**. A product replaying only *results* would show the learner no problem at all. |
| **Why it is distinct from `R14`** | `R14` is an author writing something wrong. **Here the author writes nothing wrong** — the environment moves underneath correct prose. The cause and the mitigation are different, which is why it is a separate entry rather than an `R14` sub-case. |
| **Why it is not covered by the envelope alone** | The envelope **detected** the change (`settings.enable_hashjoin: on → off`), which is why it is now proven as a detector. But detection only works if something **compares** envelopes in CI, and nothing does yet. |
| **Mitigation** | (a) **Never hand-write an operator name** — regenerate plan claims from real execution, as `S5`'s content CI already does for row counts; (b) **compare envelopes in CI** on every engine bump; (c) pin planner-relevant settings explicitly rather than inheriting defaults, since PGlite's own `jit` default flipped `on → off` between 0.5.14 and 0.6.1 **by itself**. |
| **Residual** | **Medium** with (a) and (b) implemented. **Neither is implemented.** |

---

## 11. Register state after Phase 1

| Severity | Risks |
|---|---|
| 🔴 **Critical (5)** | `R1` · `R2` · `R6` · `R14` · `R25` — **unchanged** |
| 🟠 **High (11)** | `R3` · `R4` · `R5` · `R10` · `R15` · `R16` · `R17` · `R18` · `R19` · **`R26` (new)** · **`R27` (new)** |

**Top three by urgency, after evidence:**

1. **`R6` content volume** — unchanged and still the most likely cause of failure, and the **only one
   of the three whose gating measurement is a single hour of a person's time.**
2. **`R5` / `S8`'s engine trade** — the decision that blocks the most downstream work, and the only
   risk whose resolution is currently in the owner's hands rather than in research.
3. **`R14` + `R27` together** — educational correctness now has **two** proven machine controls
   (content CI, and `S18`'s C6 shown to reject an unreconciled row-count claim), one unexamined human
   control (`S15`, unauthorised), and one newly measured environmental failure mode with no control at
   all.

**One change in the top three since the first pass:** `R5` is now the risk with the most *measured*
severity, because the second pass converted its worst figure from a derivation into a measurement and
added a boot-time cost that **cannot be engineered away**. It remains second in urgency only because
its resolution is a single owner decision rather than a programme of work.
