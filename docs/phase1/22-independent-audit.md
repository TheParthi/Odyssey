# Phase 1 — independent audit of the research record

| | |
|---|---|
| **Purpose** | Re-verify Phase 1's reported figures and conclusions **against the raw evidence**, not against the final report |
| **Method** | Every quoted number recomputed from the evidence JSON or the spike script; every cross-document count re-tallied; every named reproduction script checked for existence |
| **Stance** | Adversarial. The brief's instruction was **"do not blindly trust your own previous report"**, and the report was written by the same agent that ran the spikes |
| **Audited** | 2026-12-04 · 23 Phase 1 documents · 11 evidence JSON files · 21 reproduction scripts |
| **Result** | **No fabricated evidence found. No conclusion overturned.** **Eleven defects found, five material** — all in how figures are labelled, counted and carried between documents |

---

## 1. What was actually re-verified

This audit did not re-read the report and agree with it. Each number was recomputed from the bytes
or rows underneath it.

| Check | Method | Outcome |
|---|---|---|
| `S1` payload, all five artefacts | Byte counts re-divided by 1,048,576 from `s1-payload.json` | ✅ **All match** — PGlite 15.03 / 5.31 / 3.55; +initdb 15.32 / 5.44 / **3.66**; sql.js 0.72 / 0.34 / **0.30**; libpg-query 1.62 / 0.32 / 0.23; SQLite-WASM 1.46 / 0.56 / 0.47 MiB |
| The 12.01× and 20.96× ratios | Recomputed from those bytes | ✅ **Both correct** |
| `S1` runtime medians and maxima | Re-derived from the per-query array in `s1-runtime.json` | ✅ `medianALL=72.0`, `maxALL=5549.0` (`u09-multi-join`, 227,280 rows), `coldBoot=9019.2`; sql.js `116.8 / 1393.3 / 85.5` |
| `S4` counts | Recounted from `s4-decomposition.json` | ✅ 15 queries / 25 stages / **3** divergences / **12 of 15** reconcilable; **all three at `FROM`**, all `NO_PLAN_NODE_WITH_THIS_ROW_COUNT`; `engineHadSeparateFilterNode: NONE` |
| `u12` plan string in `03` §3 | Compared character-for-character with the JSON | ✅ **Verbatim** |
| `S4b` refusal counts | Recounted from `s4b-refusal.json` | ✅ 25 stages, **22 SHOW / 3 REFUSE**, refusals exactly `u03-where`, `u03-where-and`, `u12-dup-fanout` |
| `S3` coverage | Recounted | ✅ 19/19 for all three parsers |
| Spike tally "11 of 11 — 7 complete, 3 partial, 1 blocked" | Counted the status column | ✅ **7 COMPLETE + 3 PARTIALLY COMPLETE + `S8` BLOCKED = 11** |
| `Q-8`'s "8 not touched" | `S2`, `S5` reader trial, `S9`, `S10`, `S11`, `S12`, `S14`, `S15` | ✅ **Exactly 8** |
| Risk IDs `R26` / `R27` | Checked the Phase 0.5 register's highest ID | ✅ **Free** — Phase 0.5 stops at `R25`, no collision |
| "🟠 High (11)" | Counted the list beneath it | ✅ **Exactly 11** |
| §C's "twelve proven capabilities" | Counted the list | ✅ **Exactly 12** |
| All 21 scripts named in reproduction instructions | `test -f` on each path | ✅ **All 21 present** |
| Repository integrity | `git status`, file-extension sweep | ✅ No non-`.md`/`.pdf` file anywhere under `docs/`; no commit, no remote, no history change |

**Nothing in the above was wrong.** The defects are all in the layer above the measurements.

---

## 2. Findings

### `A1` — **MATERIAL** · Three datasets, two sets of figures, and no record saying so

`s4-decompose.mjs` **builds its own tables inline** (lines 10–13, with the comment *"smaller dataset:
`S4` is about structure, not speed"*). It does **not** import `dataset.mjs`. `S5`, `S17` and `S18` do
import `dataset.mjs`, which was later changed — in `S5` §4 — to add an empty department and four
orphaned employees.

The consequence:

| Figure | `S4`'s inline fixture | `dataset.mjs` v2 |
|---|---|---|
| `u12` fan-out rows | **22,740** | **22,685** |
| Inner `Hash Join` row count | **4,548** | **4,537** |

**Six documents quote 22,740 and 4,548. One quotes 22,685 and 4,537. No document states that these
come from different datasets** — a reader comparing `03-s4-decomposition.md` with
`04-s5-authoring.md` sees two different numbers for what reads like the same query.

**Does it change a conclusion? No.** The mechanism `S4` demonstrated — aggregate pushdown means the
fan-out is never materialised — is identical under both datasets, and `S5`'s CI caught the change in
both places it was hard-coded, which is itself the strongest `R14` evidence in the programme.

**But the figures are not interchangeable**, and a future author who quotes 22,740 against a
`dataset.mjs` run will produce a wrong number that looks sourced. **Corrected** by adding a dataset
provenance note to `03`, `04` and `00`.

### `A2` — minor · A stale label inside raw evidence

`s5-validation.json` contains a check whose **label** reads *"prose claim: plan has a Hash Join
reporting 4548"* while the assertion it performs is `Hash Join: 4537`, and it passes. The assertion is
right; the label was not updated when the dataset changed.

**Not corrected.** Raw evidence is not rewritten after the fact — that is the point of raw evidence.
Recorded here so the label is not mistaken for a contradiction.

### `A3` — clarity · Two different medians that collide at 72.0 ms

- `01-s1-engine-benchmark.md` reports **"median query 72 ms"** — the median over **all 15** corpus queries.
- `20-nfr-validation.md` reports **"median 35.5 ms / max 72.0 ms"** — over the **≤10,000-row subset** (n=8).

Both are correct and both were recomputed. The collision at 72.0 is coincidence: it is the *median of
all queries* and the *maximum of the small subset*. Nothing says so, and a reader is entitled to think
one of them is a typo. **Corrected** by naming the population in both places.

### `A4` — units · `MiB` and `MB` used for the same quantity inside one document

`01` line 101 writes **"4.47 MiB"**; `01` line 167 and `19` line 165 write **"4.47 MB"** for the same
measurement. The document set carries a `[CONSTRAINT]` stating every "MB" is a binary megabyte, so no
figure is wrong — but using both spellings for one number inside one file defeats the constraint's
purpose. **Corrected** to `MiB` at the point of measurement.

### `A5` — verified correct · the capability count

Checked because round numbers in summaries are where padding hides. §C enumerates **exactly twelve**
capabilities. No finding.

### `A6` — **MATERIAL** · A summary line that cannot be reconstructed from its own table

`16-traceability.md` §1 ends: *"**Answered: 7 of 15. Partially: 3. Unanswered: 5.**"*

Re-tallying the table it summarises:

| Marking in the table | Rows | Which |
|---|---|---|
| ✅ | **9** | `RQ-01`, `02`, `03`, `04`, `05`, `21`, `22`, `23`, `26` |
| ⚠️ partial | **2** | `RQ-07`, `RQ-20` |
| ❌ / ⛔ | **4** | `RQ-09`, `RQ-12`, `RQ-24`, `RQ-25` |

`7 + 3 + 5 = 15` is arithmetically sound, but **no grouping of the fifteen rows yields 3 partial and
5 unanswered.** Two separate problems produced it:

1. **The column is labelled "Executed?" but was tallied as "Answered?"** They are not the same thing.
2. **Two ✅ rows do not record answers.** `RQ-01` resolves to *"a forced trade — owner-level call"* and
   `RQ-04` to *"choice turns on error quality and health"*. Both spikes executed; neither question is
   decided.

The defensible partition is **7 answered · 2 executed but referred to the owner · 2 partial ·
4 unanswered**. The headline figure "7 answered" happens to be right; **the rest of the line is not,
and it is the line a reader quotes.** **Corrected**, with the two categories separated.

### `A7` — **MATERIAL** · A superseded count still circulating in three places

The second research pass raised Doc 15's evidenced-criteria count from three to four — `Q-G5` moved to
*partially evidenced* when CodeMirror was measured at 375 / 360 / 768 px. `14` §3's own table shows
four: `Q-G2` supported, `Q-G5` partial, `Q-G6` baseline set, `Q-G9` prototype.

**"3 of 10 criteria have evidence" survived in four places** — `14`:171, `15`:40, `16`:43 and
`19`:186 — including in the same document whose own table says four, fifty lines above it.

**And the fourth instance carried a second, worse error.** `19`:186 read: *"3 of 10 criteria have
evidence (`Q-G2`, `Q-G6`, `Q-G9`). **`Q-G5` (mobile) has none**"* — which directly contradicts
`05` §5.1, where CodeMirror was **measured** at 375 / 360 / 768 px with no overflow and working
tap-to-type. **The final report denied the existence of evidence the programme had collected.** Not a
fabrication — the opposite — but the same mechanism: a summary left behind by its own research pass.

`[CONSTRAINT]` **There is a second, unrelated "3 of 10" that is correct and must not be touched:**
Doc 15 records that only **3 of 10 criteria are fully automatable**. The two figures are about
different things and appear within three lines of each other in `14` and `18`. **Corrected**, with the
automatability figure left exactly as it was.

### `A8` — **MATERIAL** · A derived estimate still presented where a measurement exists

`19-phase1-final-report.md` line 102 — the `S1` row of the spike-by-spike table — reads:

> engine-ready hits **330,793 ms on 3G** uncompressed, `[DERIVED]` ≈80 s with brotli.

Line 119 of **the same document** reports the measured figure: **95,929 ms**, and notes the derivation
was **optimistic by 16 seconds**.

This is the one finding that touches research integrity rather than bookkeeping. A `[DERIVED]`
estimate is correctly labelled, so nothing is falsely claimed as real — but leaving it in the summary
row means **the table a reader scans carries the optimistic estimate while the measurement sits
seventeen lines below it.** Under the programme's own provenance rules, a measurement supersedes a
derivation. **Corrected.**

### `A9` — presentation · The `Q-G6` baseline condensed without its qualifier

`01` §6 lists the engine-ready baseline as **"330,793 ms, 3G, uncompressed"** and lists the brotli
measurement (95,929 ms) and the transferred payload (4.47 MiB) as separate rows.

`14`:116 and `16`:62 condense that baseline to *"621 ms / 330,793 ms / 9,019 ms / 3.66 MB"* — dropping
the word **uncompressed** and omitting the realistic figures entirely. Both summaries therefore quote
the **worst** number as the baseline without saying it is not the one a real deployment would see.
**Corrected** by adding the brotli figure to both.

### `A11` — minor · A fourth stale count, same mechanism

`18` §3 recorded *"Owner decisions prepared, none taken — **11 open**"* while `17`, `19`, `README.md`
and `17` §13 all say **twelve**. Item 12 was added by the second research pass and `18`'s condition
table was not updated with it.

**Found by grepping every count in the document set rather than by reading** — which is the method
that works for this defect class and the reason `A7`, `A8`, `A9` and `A11` were all found while `A10`
was not. **Corrected.**

### `A10` — **MATERIAL** · A measurement reported as a gate closure with an unexplained result inside it

Found while writing `23-technical-blockers.md` §4, not during the figure-by-figure pass — which is
itself worth recording: **re-tallying numbers does not find a missing question.**

`20-nfr-validation.md` §2 reports the warm-cache run and closes Phase 2 entry gate 2 with it. The
run's own table shows:

| Visit | Bytes transferred | Disk-cache hits |
|---|---|---|
| 1 — cold, cache disabled | 15,892,299 | 0 |
| **2 — warm, cache enabled** | **9,469,526** | **4** |

**A warm visit with correct `Cache-Control: immutable` and `ETag` headers still transferred 9.47 MB.**
The document records the figure, draws the correct conclusion about the *residual boot time*, and
**never asks why two-thirds of the payload was re-fetched.** Four cache hits on a payload of that size
is a number that should have stopped the author.

**Does it invalidate the gate?** No. `NFR-102`'s failure is caused by the 2,296 ms boot residual, which
the run measured correctly, and a *better* cache would only make the boot residual a larger share of
the failure. **But it means the warm-visit payload is not understood**, and any plan that assumes a
repeat visit is nearly free rests on an unexamined number.

**Not corrected — escalated.** Proposed as investigation **`P-2`** in `23` §8; the measurement itself
stands as recorded.

---

## 3. What the audit specifically looked for and did **not** find

A clean result is only informative if the search was real. These were hunted deliberately:

| Hunted for | Found? |
|---|---|
| A number in a document with no corresponding value in any evidence file | **No.** Every quoted measurement traced to a JSON field or a script's stdout |
| A `real` provenance label on something modelled, derived or curated | **No.** `07` §3's enforceability scores are marked `[MODELLED]`; `S5`'s 66-second authoring figure is explicitly fenced as unusable |
| An experiment described as executed that produced no evidence file | **No.** The eleven unexecuted sub-objectives are listed as unexecuted in `00` §2 with reproduction procedures |
| A reproduction instruction naming a script that does not exist | **No.** All 21 exist |
| A risk downgraded without evidence | **No.** `12` §0 records **0 downgrades**, 1 raised, 1 worsened, 1 widened, 2 new |
| A gate passed on the strength of "research finished" | **No.** `18` passes 2 of 7 and fails the other five on named missing evidence |
| A limitation deleted rather than closed | **No.** Two closed limitations in `01` are struck through and annotated, not removed |
| A claim that `S15` validated educational correctness | **No.** `04` §4's `[CONSTRAINT]` states the opposite explicitly |
| A claim the product premise was validated | **No.** `14` §1 opens by stating it was **not** |
| The stale `docs/README.md` quietly fixed | **No — and that is deliberate.** `00` §4.1 records it as left unfixed because the repository-hygiene decision belongs to the owner |

## 4. The audit's own limitations

1. **Same-agent audit.** This audit was performed by the agent that produced the work. It can
   recompute a number and re-tally a table; it cannot notice an assumption it does not know it holds.
   `15` §6 already records this for the research; it applies to the audit identically. **An independent
   reviewer remains unsubstituted.**
2. **Evidence files were re-read, not re-generated.** The spikes were not re-run. If a script wrote a
   wrong number to its JSON, this audit would re-verify the document against the wrong number and pass
   it. `S17`'s reproducibility envelope is the only protection, and it covers execution, not metrics.
3. **Prose was not audited for pedagogical correctness.** Out of scope, and `S15` is unauthorised.
4. **Only figures with a traceable source were checkable.** A judgement — *"systematic rather than
   random"*, *"the most important spike"* — cannot be audited this way. Those remain the author's
   assessment.

## 5. Verdict

| | |
|---|---|
| **Fabricated evidence** | **None found** |
| **Conclusions overturned** | **None** |
| **Material defects** | **5** — `A1` dataset provenance, `A6` an unreconstructible tally, `A7` a superseded count in **four** places plus a denial of collected evidence, `A8` a derived estimate standing where a measurement exists, `A10` a gate closed over an unexplained 9.47 MB warm-visit transfer |
| **Minor / clarity defects** | **6** |
| **Corrections applied** | `A1`, `A3`, `A4`, `A6`, `A7`, `A8`, `A9`, `A11`. `A2` recorded, not rewritten — raw evidence stays as recorded. `A5` was clean |
| **What this does not establish** | That the research is correct. It establishes that **the documents say what the evidence says** |

`[CONSTRAINT]` **Five material defects in 45,000 words, none of which changed a conclusion, is a
reasonable error rate for a single-pass research programme — and it is also the argument for the
independent reviewer this audit could not be.** **Four** of the eleven were *stale figures that survived a
second research pass*: the pass updated the evidence and the detailed tables, and left summaries
pointing at the old numbers. That is a predictable failure mode of revising long documents, and it
will recur in Phase 2 unless summary figures are generated rather than typed.
