# 07 — Content Platform & Authoring Strategy (X3)

Phase 0.5 · Odyssey · 2026-12-03 · `[RECOMMENDED]` — elevated to a first-class subsystem

---

## 1. Correcting a Phase 0 contradiction

Phase 0 named content volume (`R6`) as one of three **critical** risks and wrote: *"the content
authoring format is not a convenience feature… it should be designed with as much care as the
visualisation engine."*

It then specified that mitigation as a single functional requirement (FR-410, "content as data,
not code") and one research question about file format.

**That is an internal contradiction.** The mitigation for the risk most likely to kill the
project was specified more thinly than the join visualiser. Phase 0.5 resolves it by treating
content as a **subsystem** with a model, a workflow, validation, review and a maintenance
cadence.

Evidence for the elevation, from Phase 0's own inventory: curriculum and curated animations are
the only `XL`/`XXL` items in the product. **Content is not a support function. It is the
majority of the work.**

---

## 2. Content model `[RECOMMENDED]`

### Entities

| Entity | Role |
|---|---|
| **Concept** | An atomic idea with a stable id. The node in the knowledge graph. |
| **Learning unit** | A teachable chunk addressing one or more concepts |
| **Explanation** | Prose, with inline executable examples |
| **Interactive** | A visualisation or manipulable model, with its provenance |
| **Exercise** | A task with validation |
| **Assessment item** | A graded item, tagged with the competency level it establishes |
| **Dataset** | A named, versioned starting state (schema + rows; or files; or a repository) |
| **Hint** | Ordered, progressive, usage-tracked |
| **Reference solution** | The worked answer, with its own rationale |
| **Project** | M10's twelve-part structure (Document 04) |

### Required metadata per learning unit

| Field | Why it is mandatory |
|---|---|
| Stable id | Deep links (FR-408) must never break |
| Concepts addressed | Powers the graph and competency rollup |
| Learning objectives | Phase 0 FR-402 |
| Prerequisites, typed | Advisory, per FR-409 |
| Target competency level | Document 03 — an item must know what it establishes |
| Difficulty | Navigation and recommendation |
| Module | |
| Engine + dialect requirements | A unit may be invalid on a different engine |
| Provenance declarations | Document 06 §4 — **non-defaulting** |
| Accessibility metadata | Alt representations, motion sensitivity |
| **Review status** | §5 — the field that makes correctness reviewable |
| Content version | Reproducibility (Document 06 §5) |
| Language variant | Where a unit exists per programming language |
| Last-reviewed date | Drives the ageing cadence (`R19`) |
| External references | Authoritative docs, per FR-412 |

**Non-negotiable:** an exercise carries a **validation specification** — expected real result,
order-sensitivity, tolerance — never an expected *query string* (FR-404, NFR-206).

---

## 3. Authoring format `[OPEN]` `RQ-07` *(carried from Phase 0, refined)*

Phase 0's decision rule stands and is sharpened:

> Favour the most boring format a non-programmer can edit in a text editor and that a schema
> can validate in CI.

Phase 0.5 adds three requirements learned from this review:

1. **Prose and structure must be separable.** Prose wants to be Markdown. Validation specs,
   metadata and provenance want to be schema-checked structured data. One file may hold both
   (frontmatter + body), but the structured part must be machine-validated.
2. **No executable content.** Content is data (AC-6). A format allowing arbitrary code in a
   lesson re-introduces code review for every lesson and ends contributor authoring.
3. **Templates are first-class**, not a convenience — see §4.

`[REJECTED]` A bespoke DSL or custom editor as the *primary* authoring path. It raises the
contributor barrier at exactly the point `R6` requires it to be lowest. A visual editor may
later sit *on top of* the text format; it may not replace it.

---

## 4. Templates and reuse — how `R6` is survived

`XXL` content cost is only survivable if the *n*-th item is dramatically cheaper than the
first. That requires templates per domain.

| Domain | Reusable template | What it removes |
|---|---|---|
| **SQL** (M04) | Query visualisation definition: stages, highlight rules, dataset reference | Hand-authoring a visual per query |
| **DSA System A** (M03) | **Animation templates by data structure**: array-with-pointers, linked-list-with-refs, tree-traversal, graph-visit, DP-table, call-stack, decision-tree | The dominant cost in the product. Without this, every problem is bespoke and M03 is unaffordable. |
| **DSA problems** | Problem shell: statement, cases, reference solutions, complexity, external link | Repetitive scaffolding |
| **LLD** (M05) | Scenario definition: entities, relationships, requirements, UML target | |
| **HLD** (M06) | Case-study shell: requirements → architecture → trade-offs → failure modes | |
| **M07** | Scenario definition: topology, traffic profile, failure injection, **seed** | |
| **M09** | Exercise environment: repository state, failing test, broken pipeline | |
| **M10** | The twelve-part project structure (Document 04 §5) | |

**The DSA animation template library is the highest-leverage item in this document.** Phase 0
priced System A as `XXL` precisely because it assumed per-problem authoring. If seven to ten
structural templates cover most problems, the marginal cost per problem drops from *authoring
an animation* to *declaring data and highlight steps* — which is the difference between M03
being affordable and not.

`[OPEN]` `RQ-19` — do a small number of templates genuinely cover the problem space, or does
the long tail defeat them? **Must be tested on real problems before M03 is scheduled.**

---

## 5. Educational correctness review — the gap Phase 0 missed

**This is the most serious omission found in Phase 0.5.**

Phase 0 built NFR-207: automated reconciliation proving a visualisation matches real engine
output. That is excellent and it proves **technical** correctness only. It says nothing about
whether the lesson *explains the thing correctly*.

A unit can pass every automated check while teaching something false: that `DISTINCT` fixes a
fan-out join, that an index always speeds up a query, that `LEFT JOIN` cannot produce duplicate
rows. **Nothing in Phase 0 would catch any of these.**

A learner confidently misled by an honest visualisation is worse off than one shown a labelled
cartoon — they have no way to detect the error, and the product's visible rigour makes them
trust it more. This defeats the product's purpose more completely than a faked animation would.

`[RECOMMENDED]` Principle 11 (Document 01 §6) and a review workflow:

| Status | Meaning | Gate |
|---|---|---|
| `draft` | Being written | Not published |
| `technically-validated` | Automated checks pass: exercises execute, expected results verified, provenance correct, schema valid | **Automatic** — CI |
| `educationally-reviewed` | A human has checked that the explanation is *correct and pedagogically sound* | **Required to publish** |
| `published` | Live | |
| `needs-review` | Aged past its cadence, or its engine/dependency changed | Still live, flagged |
| `deprecated` | Superseded | |

### Review checklist `[RECOMMENDED]`

1. Is every factual claim true for the stated engine and version?
2. Is every technical term defined before first use (FR-403)?
3. Does the explanation match what the interactive actually shows?
4. Is provenance correct and are limits stated?
5. Are the stated edge cases real, and is anything important missing?
6. Does the exercise test the concept, or something incidental?
7. Does the reference solution exhibit practice we would endorse?
8. **Could a learner draw a reasonable-but-wrong conclusion from this?** ← the question that catches the `DISTINCT` class of error
9. Does it avoid teaching a habit that will not transfer (`R20`)?

`[CONSTRAINT]` **With one maintainer, educational review is self-review.** That is weak, and
pretending otherwise would be dishonest. Mitigations: the checklist makes self-review
systematic rather than impressionistic; review is a separate pass on a separate day, not part
of authoring; and it is the **first responsibility delegated** to any contributor with domain
expertise. Risk `R14`, residual **medium-high**, owner: maintainer.

---

## 6. Authoring cost — estimated, and to be measured

`[UNVALIDATED]` These are reasoned estimates. Phase 0 risk `R6` exists because estimates here
are habitually optimistic — including, probably, these.

| Content item | First of its kind | With template | Notes |
|---|---|---|---|
| SQL unit (explanation + example + exercise + validation) | 4–8 h | 2–4 h | `[OWNER-APPROVED Q-11]` **~12 units for v0.1 → ~24–48 h.** The former figure, *~30 units → 60–120 h*, now describes **v0.1 + v0.15 combined**. |
| SQL query visualisation | 3–6 h | 0.5–1 h | Template-dependent |
| Assessment item L1–L3 | 20–40 min | 15 min | |
| Assessment item L5 (unseen) | 1–2 h | 45 min | Needs a reserve pool |
| **Assessment item L6 (transfer)** | **2–4 h** | **not templatable** | The most expensive and most valuable content |
| DSA problem + curated animation | 8–16 h | **2–4 h** | Entirely dependent on `RQ-19` |
| M09 practice exercise with environment | 6–12 h | 3–5 h | |
| M10 project (twelve parts) | **40–80 h** | 25–40 h | Why only 2–3 projects at v1.0 |
| Educational review pass | 0.5–1.5 h | — | **Per unit, every unit, forever** |

**MVP content estimate: `[OWNER-APPROVED Q-11]` ~55–135 hours**, excluding engineering —
restated from *100–200 hours* after the v0.1 curriculum was reduced from ~30 units to ~12. The
reduction removes **40–60 h** of unit authoring and **9–27 h** of educational review; the remaining
spread still reflects assessment items, visualisations and the review pass, which do not scale down
linearly. *(The former 100–200 h figure remains correct for **v0.1 + v0.15** together.)*

`[UNVALIDATED]` Both figures are reasoned estimates, and the reduction is subject to the same
optimism `R6` exists to name: **a smaller curriculum does not make the per-unit estimate more
reliable.** That is still `S5`'s job.

Even reduced, this is the real shape of the project and the reason `R6` outranks every technical
risk. **`R6` is not downgraded by Q-11** — see Doc 09.

`[CONFIRMED]` Phase 0's mitigation stands: **measure the real time for the first five units and
extrapolate from measurement, not optimism** (Phase 1 spike S5).

---

## 7. Maintenance and ageing

| Trigger | Action |
|---|---|
| Engine version change | Re-run content CI; units whose results shift → `needs-review` |
| Dependency or tool change | Affected units → `needs-review` (hits M09 hardest) |
| Review cadence elapsed | M09 **annual**; M02/M04 **18 months**; M01/M03/M05/M06/M08 **3 years**; M07 as models change |
| Learner-reported error | Triage; reproduce via the execution record (Document 06 §5) |
| Repeated failure on one item | Flag for pedagogical review — may be the *item* that is wrong, not the learners |

The last row matters: **an item that most learners fail is evidence about the item.** Phase 0
tracked learner failure only as a learner signal. It is also a content signal.

`R19` is unavoidable and permanent. M09 ages fastest; this is an accepted ongoing cost, not a
problem to be solved once.

---

## 8. Contributor path `[RECOMMENDED]`

The practical test of this whole document, and the main mitigation for `R10` (bus factor 1).

1. Clone, run in ≤ 15 minutes (Phase 0 NFR-705).
2. Find the content directory from `docs/` without reading application source.
3. Copy a template; author in a text editor.
4. Run content validation locally — same checks as CI.
5. Submit; CI reaches `technically-validated` automatically.
6. Maintainer performs educational review.
7. Publish.

`[CONFIRMED]` **No step requires modifying application code.** If authoring a lesson ever
requires a code change, this document has failed and `R6` has no mitigation.

---

## 9. What v0.1 needs

| Required at v0.1 | Deferred |
|---|---|
| Content format + schema (`RQ-07`) | Visual authoring tool |
| Local + CI validation | Contribution workflow at scale |
| Content CI: every exercise executed against the shipped engine | Automated ageing detection |
| Review-status field and the checklist (used, even if self-review) | Multi-reviewer workflow |
| SQL visualisation template | Other domains' templates |
| Measured authoring cost for the first five units | Full cost model |
| Stable ids + concept ids | Knowledge graph |
