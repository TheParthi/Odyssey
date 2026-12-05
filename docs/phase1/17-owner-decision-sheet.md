# Owner decision sheet — after Phase 1

| | |
|---|---|
| **Status** | **Nothing here has been decided, assumed or implemented.** Each item gives options, consequences, urgency and a recommendation. |
| **Rule** | §6 of the Phase 1 brief: *"You MUST NOT silently choose, approve or implement an owner decision."* |
| **Supersedes nothing** | `../phase0.5/16-open-owner-choices.md` remains the Phase 0.5 record. This sheet **adds** Phase 1's evidence to it and adds four new items. |
| **Count** | **Twelve open items. Zero resolved.** Item 12 is new, forced by the second research pass. |
| **Decision instrument** | **`25-owner-decision-package.md`** — the same twelve items with nine fields each (statement, necessity, options, benefits and disadvantages, cost and risk, dependencies, latest responsible point, recommendation, consequences of postponing). **This sheet holds the Phase 1 evidence trail; `25` is what to decide from.** |

---

## 0. The one item that blocks the most work

| | |
|---|---|
| **Item 1 — the engine trade** | It blocks `S8`, and `S8` blocks the clean re-run of `S13` and `S18`, the framework choice, and the whole Phase 2 architecture gate. |

Everything else on this sheet can wait longer than item 1 can.

---

## 1. The engine trade — PGlite or SQLite · **NEW, from Phase 1** 🔴 **Urgent**

**The question:** is the product's differentiator worth excluding or badly serving persona P1 at first
execution?

**The evidence** (`01-s1-engine-benchmark.md`, `13-technical-feasibility.md` §2):

| | PGlite | sql.js / SQLite-WASM |
|---|---|---|
| `EXPLAIN (ANALYZE, FORMAT JSON)`, per-node actual rows | **Yes** | **No** |
| `S4`'s refusal rule — the honesty machinery | **Implementable** | **Impossible** |
| Brotli payload | **3.66 MB** | **0.30–0.47 MB** |
| Cold boot | **9,019 ms** | **86 ms** |
| **3G time to first query** | **95.9 s — MEASURED with brotli** (331 s uncompressed) | seconds |
| **Engine ready with every byte cached** | **~2.3 s** | ~0.1 s |
| **Phase 0 performance targets met** | **`NFR-102` and `NFR-103` CANNOT be met at any network speed** | both met |
| Dependency health | **PASS**, pre-1.0 | **PASS** |

| Option | Consequence |
|---|---|
| **A · PGlite** | Keeps the differentiator. **`R5` stays High**, persona P1 can read in 0.6 s and executes in ~80 s on 3G. Accepts a pre-1.0 dependency. |
| **B · sql.js / SQLite-WASM** | Payload problem largely dissolves. **The product's thesis goes with it** — no actual row counts means no `S4`, no honest pipeline, no "see what the engine really did". `Q-11` makes this cheaper than it once was: a 12-unit curriculum needs no window functions. |
| **C · Both — SQLite for reading, PGlite on demand** | **Unevaluated.** Doubles the engine surface, the contract surface and the content-CI surface. Not measured, not costed. |

`[CONSTRAINT]` **The second research pass raised this item's price, and the recommendation is
unchanged with the price stated.** Two things moved: the 3G figure was a derivation of ≈80 s and
**measures 95.9 s**; and with a perfect cache **PGlite still needs ~2.3 s to boot**, which makes
`NFR-102` (≤1.5 s) and `NFR-103` (≤3 s) **unachievable at any network speed** (`20-nfr-validation.md`
§2, §3). **Boot time, not payload, is the binding constraint** — and unlike payload it cannot be
engineered around.

**Recommendation:** **A — PGlite**, and treat `R5` as **partly a delivery problem and partly an
accepted cost**: brotli at the edge (now measured at 3.15–3.45×, not the predicted 4×), streamed byte
progress (`AC-Q-C14-3`, still untested), honest copy about what is loading — **and an explicit
acceptance that two Phase 0 performance targets are forfeited.** The reason is unchanged: **option B
does not build a smaller version of this product, it builds a different one**, and the thesis is the
only thing distinguishing it from every free SQL tutorial. **Not a decision this document can make**,
and it should now be made knowing the cost is higher than it looked.

## 2. The parser position — and now the editor too · **NEW, from Phase 1** 🟠 **Soon**

`S3` recommends the parser `S16` fails. `09-s16-dependencies.md` §5, `07-s8-stack.md` §5, risk `R26`.

| Option | Cost accepted |
|---|---|
| **A · `pgsql-ast-parser`** | Best learner errors (positioned caret). **One maintainer, 2 commits in 12 months, 1 of 13 issues answered, no licence text shipped.** |
| **B · `libpg-query`** | Perfect fidelity, covers the deferred v0.15 grammar, upstream is PostgreSQL itself. **No cursor position on errors at all** — a learner cannot be shown where the mistake is. |
| **C · `node-sql-parser`** | Middling health (0 of 10 issues answered) plus a **measured fidelity defect**: it rejects `SELECT FROM employees`, which real PostgreSQL accepts. |
| **D · Defer behind an interface** | Decide later. `S3` measured all three at 19/19 on the v0.1 grammar, so substitution is ~a day's work. |

**Recommendation: D, then A.** Build the interface first — that is `R26`'s actual mitigation and it is
cheap. Then take `pgsql-ast-parser` for its learner-facing errors, with the health risk bounded by
the interface rather than by hope. **A teaching product that cannot show a learner where their error
is has a worse daily defect than a slow issue tracker.**

### 2.1 The same decision now applies to the editor

Scoring the editors (`21-dependency-register.md` §3, §5) found the identical shape of problem:

| | CodeMirror — **`S6` recommends** | Monaco |
|---|---|---|
| Measured behaviour | **0.121 MiB, clean keyboard path, schema completion works, lays out at 375 px** | 0.894 MiB, **traps plain Tab**, no schema knowledge |
| Health | **FAIL on the bar** (bus factor 1) — though **best issue triage in the register**, 19 of 20 answered | **CONDITIONAL** — Microsoft, 16 committers, **0 of 6 issues answered** |
| Specific hazard | **`@codemirror/lang-sql` unpublished since 2026-04-13** — the package that supplies the winning feature | 912 open issues |

`[CONSTRAINT]` **This is a pattern, not two coincidences.** The packages best for a *teaching* product
are small, precise about errors and schema-aware — and single-author. The well-staffed alternatives
are built for *professional* tools and carry the wrong defaults. **Quality and supply-chain safety
pull in opposite directions in both layers.**

**Recommendation: keep CodeMirror, behind an interface, and watch `@codemirror/lang-sql`.** It is
small and MIT, so vendoring or forking is a realistic fallback rather than a theoretical one. **The
measured behaviour is about the product a learner uses; the health score is about maintenance risk,
and an interface is what converts the second into a bounded cost.**

## 3. The `S15` conflict — `Q-5` condition 5 vs `Q-8` 🟠 **Soon**

> **RESOLVED 2026-12-05 — conditional deferral.** The owner retained `Q-5` condition 5 and
> principle 11, kept human educational review mandatory, and **deferred `S15` on reviewer
> availability** rather than dropping the condition. Review-process efficacy is recorded as
> `UNVALIDATED`, not passed. **Option (b) was explicitly refused.** Normative record:
> `../decisions/OWNER-DECISIONS-2026-12-05.md`. The text below is preserved as it was written
> before the decision.

`Q-5` required educational-review efficacy to be scheduled. `Q-8` did not authorise `S15`.
**The conflict is live and unresolved.** `../phase0.5/16-open-owner-choices.md` §2 holds the four
options; Phase 1 adds one piece of evidence to the weighing:

**`S5`'s content CI caught a real educational defect in the second unit ever authored** — an
unsatisfiable exercise whose prose read perfectly. **That is a machine control that works.** It does
not substitute for `S15`, because CI cannot judge whether an explanation is pedagogically sound.

| Option | Consequence |
|---|---|
| **A · Authorise `S15`** | `R14`'s human control gets measured. The honest objection stands: it measures *the maintainer's own detection rate on defects the maintainer planted*, which cannot separate "the checklist works" from "I remember what I hid". |
| **B · Formally drop `Q-5` condition 5** | Honest, and **gate `G-E` stays a process gate, not an efficacy gate** — v0.1 can prove the checklist was run, not that running it helps. |
| **C · Replace `S15` with a reviewer who is not the author** | Needs a person. Measures something real. |
| **D · Leave the conflict open** | **This is the status quo and it is the only option with no argument for it.** |

**Recommendation: B now, C later.** Drop the condition explicitly rather than leaving it unmet, and
record that educational-correctness efficacy is unmeasured. Then, when a domain-expert contributor
exists, run C — the one version of this experiment that is not self-refuting.

## 4. `S12` — measurement vs privacy 🟠 **Soon**

Unauthorised, and the consequence is specific: **6 of Phase 0 §8's 8 success criteria become
unmeasurable, including both competency measures in aggregate.**
`../phase0.5/16-open-owner-choices.md` §3 holds the three positions.

**Phase 1 adds nothing to this item** — no spike touched telemetry, correctly.

**Recommendation:** decide the *position*, not the mechanism: **local-only, learner-visible metrics
with no transmission** satisfies the privacy instinct and still lets a moderated session read real
numbers off a learner's own screen. It leaves aggregate criteria unmeasurable, which should then be
**written into Phase 0's success criteria as a stated limitation** rather than left as a silent gap.

## 5. `S2` — participant research 🔴 **Urgent in substance, not in calendar**

`S2`, `S5`'s reader trial and `S11` are **held on participants, and none has started.** `Q-G8` needs a
**fourth** participant for the authoring test. Doc 14 §3.3 holds the six-step preparation plan.

**What Phase 1 changes:** `S4` built the refusal rule and measured it — **22 stages shown, 3
refused.** So there is now a concrete thing to put in front of a learner, and one specific question
worth more than the rest:

> **Does *"we cannot show you this step, because the engine did not take it"* read as rigour or as a
> broken feature?**

**That single question is the hinge of the product's thesis**, and `S4` has made it testable with a
working prototype rather than a description.

**Recommendation:** start participant recruitment now, and make that question `S2`'s first task.
**Phase 1 produced no evidence for or against the premise, and no amount of further machine research
will.**

## 6. `AC-MVP-13` vs `Q-11` 🟡 **Can wait, must not be forgotten**

`Q-11` sets v0.1 at ~12 units ending at duplicate-row join behaviour. `AC-MVP-13` states a broader
curriculum. **The conflict is recorded as `[OPEN]` in `../phase0.5/12-acceptance-criteria.md` §2.0 and
Phase 1 neither resolved nor obscured it.**

| Option | Consequence |
|---|---|
| **A · Amend `AC-MVP-13` to match `Q-11`** | Honest. v0.1's acceptance criteria become self-consistent. The deferred content stays documented for v0.15. |
| **B · Keep `AC-MVP-13` and treat v0.1 as not meeting it** | Also honest, and it means **v0.1 ships knowingly failing one of its own acceptance criteria.** |
| **C · Expand v0.1 back toward `AC-MVP-13`** | **Directly against `Q-11`** and against `R6`. Phase 1 found two measured reasons `Q-11` helps: it removed the grammar forcing the expensive parser, and it cheapens the sql.js branch. |

**Recommendation: A.** `Q-11` was a deliberate owner decision made for quality reasons and Phase 1
found it paying off technically. An acceptance criterion that contradicts a later owner decision
should be amended, not quietly failed.

## 7. Content licence 🟡 **Can wait**

`../phase0.5/16-open-owner-choices.md` §1.1. **Nothing assumed.**

**Phase 1 adds one relevant fact:** every dependency in the measured set is **MIT or Apache-2.0**, so
no dependency constrains the content licence. **But two packages ship no licence text at all** —
`pgsql-ast-parser` and `@sqlite.org/sqlite-wasm` — where the claim rests on a `package.json` field
(`09` §6). That is worth knowing before publishing anything that enumerates third-party licences.

**Recommendation:** decide it before the first unit is published, not before Phase 2 begins.

## 8. Contributor agreement / CLA 🟡 **Can wait**

`../phase0.5/16-open-owner-choices.md` §1.2. **Nothing assumed.**

**Phase 1 adds pressure from an unexpected direction:** `S5` §5 found authoring is probably a
**two-role job** — a prose/pedagogy author and a SQL-correct technical author. A contributor position
written for one role will not fit. `R18`'s mitigation needs rewriting on the same finding.

**Recommendation:** settle it with the content licence (item 7), as one decision about contributions.

## 9. Data-retention statement 🟡 **Can wait — but Phase 1 changed what it must say**

`../phase0.5/16-open-owner-choices.md` §1.3. **Nothing assumed.**

**`S7` makes this concrete** (`06-s7-persistence.md`):

| Measured | Consequence for the statement |
|---|---|
| `navigator.storage.persist()` **denied, silently, no prompt** | **"Your progress is saved" is an overstatement on measured behaviour** unless it says *where* |
| IndexedDB **and OPFS** both destroyed by `clear-site-data` | A two-tier local design is not a backup |
| A fresh profile is indistinguishable from a new learner | A cold start can be **detected and acknowledged** |
| `estimate().usage` reported **0.15 MB after 60 MB written** | The product cannot warn a learner that they are near a limit |

**Recommendation:** the statement should say the work lives in this browser, that clearing site data
or switching device loses it, and that export exists. **Export is not optional in v0.1** — that is
now a measured conclusion rather than a cautious one.

## 10. Internationalisation position 🟢 **Can wait longest**

`../phase0.5/16-open-owner-choices.md` §1.4. **Nothing assumed. Phase 1 adds nothing.**

**Recommendation:** state the v0.1 position as English-only with no i18n scaffolding, and record it as
a decision rather than an omission. The cost of retrofitting is real but is not the largest cost on
this sheet, and `R25` argues against adding scaffolding for a need that does not exist yet.

## 11. Git backup 🔴 **Urgent, and the cheapest item here**

| | |
|---|---|
| **Observed** | The repository at `E:\odyssey` is on branch `main` at baseline commit `a7bcada`, with **no git remote configured.** |
| **Observed, and worse** | **`a7bcada` contains Phase 0 only.** The owner-decision register, the corrected Phase 0.5 baseline, the ADR revisions, Docs 15 and 16, and the whole of Phase 1 are **untracked working-tree files** — `git status` lists them as `??`. |
| **Exposure** | **Everything produced since Phase 0 is uncommitted, untracked and unmirrored on one drive.** The spike scripts can be re-run; the decisions and the research narrative cannot be regenerated from them. |
| **Relation to `R15`** | `R15` is about a *learner* losing work. **This is the same failure mode applied to the project's own record**, and nothing in the register mitigates it. |

| Option | Consequence |
|---|---|
| **A · Commit, then push to a private remote** | Standard, free, off-machine. Needs a decision about whether the research record is private for now. **Committing is the first half and is useful even without a remote.** |
| **B · Local mirror to a second drive** | No account, no third party. Does not survive loss of the machine. |
| **C · Both** | ~10 minutes. |

**Recommendation: C, and commit before anything else** — an untracked file is not protected even by a
remote that exists. `[CONSTRAINT]` **This cannot be executed here** — §12 of the brief forbids
creating a Git remote, and the project's standing rule is that Git state is the owner's to change.
**The exact commands are the owner's to run**, and I will provide them on request.

## 12. The NFR revisions forced by measurement · **NEW, from the second research pass** 🟠 **Soon**

Gate 2 required every `[UNVALIDATED]` NFR target to be *"confirmed or revised against measurement,
with conditions recorded."* All six have now been assessed (`20-nfr-validation.md`). **Two fail, one
is ambiguous, one cannot be measured yet.** The revisions are the owner's to approve.

| NFR | Target | Measured | Needed |
|---|---|---|---|
| `NFR-101` | TTI first visit ≤ 5 s | 202 ms read · 3,788 ms execute · **18 s Fast 4G** | **Split** into `time-to-first-content` and `time-to-engine-ready`, each with a stated network condition. The NFR is currently behind its own acceptance criterion, `AC-Q-C14-5`. |
| `NFR-102` | Repeat visit ≤ 1.5 s | **2,325 ms execute** (29 ms read) | **Raise to ≈2.5 s for executing, keep ≤1.5 s for reading** — or accept it as an engine-selection criterion |
| `NFR-103` | Engine ready ≤ 3 s | **3,788 ms first visit** (2,296 ms warm) | **Qualify with a cache condition** — or accept it as an engine-selection criterion |
| `NFR-104` | ≤ 8 MB compressed | **4.47 MiB** | **None — confirmed.** Note the headroom is ~3.5 MiB at realistic brotli quality, not ~4.2 MiB |
| `NFR-105` | ≤ 200 ms for ≤ 10k rows | **72 ms max** | **None — confirmed with margin** |
| `NFR-106` | Visualisation ≤ 300 ms | none | **Defer explicitly to Phase 2**, since §12 forbids building the thing it measures |

| Option | Consequence |
|---|---|
| **A · Approve the revisions as proposed** | Gate 2 passes. The targets become achievable statements about a product that exists. |
| **B · Keep the targets and accept that v0.1 misses two** | Honest, and it means **shipping against two knowingly-failed NFRs** — the same shape as the `AC-MVP-13` problem in item 6. |
| **C · Treat `NFR-102`/`NFR-103` as engine-selection criteria** | Most accurate to the evidence: they are **properties of PGlite**, not tuning targets. Folds them into item 1 rather than leaving them as performance work someone will later try and fail to do. |

**Recommendation: C for `NFR-102` and `NFR-103`, A for `NFR-101` and `NFR-106`.** The two failures are
not engineering debt — **they are the engine's boot time**, and no cache, CDN or compression removes
them. Recording them as performance targets would send a future maintainer to optimise something that
cannot be optimised. `NFR-101` genuinely is just imprecise and should be split; `NFR-106` genuinely
cannot be measured yet and should say so.

`[CONSTRAINT]` **Nothing has been revised.** The targets still read as Phase 0 wrote them; this item
records what measurement says about each and what revision each would need.

---

## 13. Register

| # | Item | Urgency | Blocks | Assumed meanwhile |
|---|---|---|---|---|
| 1 | **Engine trade** | 🔴 | `S8`, the framework, Phase 2 architecture, clean `S13`/`S18` | **Nothing** |
| 2 | Parser position | 🟠 | The SQL front end; `R26`'s mitigation | **Nothing** |
| 3 | `S15` conflict | 🟠 | Gate `G-E`'s character; `R14`'s human control | **Nothing** |
| 4 | `S12` / `RQ-09` | 🟠 | 6 of 8 Phase 0 success criteria | **Nothing** |
| 5 | `S2` participants | 🔴 | **The premise itself** | **Nothing** |
| 6 | `AC-MVP-13` vs `Q-11` | 🟡 | v0.1's internal consistency | **Nothing** |
| 7 | Content licence | 🟡 | First publication | **Nothing** |
| 8 | Contributor / CLA | 🟡 | `R18`'s mitigation wording | **Nothing** |
| 9 | Data retention | 🟡 | First-run copy; export scope | **Nothing** |
| 10 | Internationalisation | 🟢 | Nothing yet | **Nothing** |
| 11 | **Git backup** | 🔴 | Nothing — **and that is why it keeps being postponed** | **Nothing** |
| **12** | **NFR revisions forced by measurement** | 🟠 | **Phase 2 gate 2** | **Nothing — the targets still read as Phase 0 wrote them** |

**Twelve open. Zero resolved. Zero assumed.**

`[CONSTRAINT]` Items 1, 5 and 11 are the three where delay has a cost that compounds: item 1 blocks
work, item 5 blocks the only evidence that matters, and item 11 risks everything already produced.
