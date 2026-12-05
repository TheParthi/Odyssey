# Art direction — Odyssey SQL Studio

| | |
|---|---|
| **Status** | Working direction for v0.1. Written before implementation, per the design workflow |
| **Date** | 2026-12-05 |
| **Governs** | `packages/ui` tokens and the SQL Studio surface |
| **Bound by** | ADR-0013 (tokens, scales, nine states) · `Q-10` · `phase0.5/15` · `Q-2` provenance semantics |

---

## 1. The subject, stated before any visual decision

**Odyssey's differentiator is that it refuses to lie about execution.** `S4` measured the mechanism:
of 25 pipeline stages across the v0.1 corpus, **22 reconcile with a real plan node and 3 do not** —
and for those 3 the product says *"we cannot show you this step, because the engine did not take it."*

So the subject is not "learning SQL". **The subject is evidence, and the honest marking of its
absence.**

| | |
|---|---|
| **Audience** | Beginners who are about to discover that their mental model of query execution is wrong. Persona P1: modest laptop, slow connection |
| **Primary job** | Make the difference between *what you predicted*, *what we inferred*, and *what the engine actually reported* legible at a glance, continuously, without the learner having to ask |

## 2. The governing idea: a critical apparatus, not a dashboard

The vernacular of this subject already exists and it is **the query plan** — a tree of nodes carrying
actual row counts, with gaps where the engine took a different route.

The nearest honest analogue outside software is a **critical edition of a text**: a clean reading
column, a narrow apparatus that records the authority for each reading, and — where the source fails —
a **lacuna**, a gap that is *marked* rather than filled in.

That is precisely what a refusal is. **The product's hardest interaction already has a 500-year-old
visual convention, and it is not the one a dashboard would reach for.**

What this rules out, deliberately:

| Not | Because |
|---|---|
| A card grid | Evidence is not a set of equal tiles. A refusal is not a card with less in it |
| A dashboard of metrics | The learner is reading and doing, not monitoring |
| Newspaper columns and hairline rules | The apparatus idea is used for **provenance only**, not as a page layout. This is a workspace with a code editor in it |

## 3. Palette — SLATE + VIOLET (approved by the owner, 2026-12-05)

> **Supersedes the cool grey-green palette this document first proposed.** The owner selected
> Slate + Violet as Odyssey's global direction; everything else in this document — the
> critical-apparatus idea, the lacuna, the type system, the three-column layout, the execution
> spine — is unchanged and still governs. The authoritative values live in
> `packages/ui/src/tokens.css`; this section records the intent behind them.

**Light is still the default**, for the same reason: the learner reads prose for minutes at a
time and `S6` measured the editor's default text at 13 px, already too small to compound with a
dark ground. The dark theme is designed separately, not inverted.

| Role | Light | Dark |
|---|---|---|
| `bg` | `#F8F8FC` | `#11111B` |
| `surface` | `#FFFFFF` | `#1B1B2B` |
| `surface-raised` | `#F0EFF8` | `#27273A` |
| `surface-hover` | `#F3F1FA` | `#303047` |
| `text` | `#242139` | `#F5F3FF` |
| `text-secondary` | `#625E75` | `#C4C0D6` |
| `primary` | `#7C3AED` | `#A78BFA` |

**Studio accents — one interface, six identities.** A studio changes exactly one token,
`--c-accent`. Background, surfaces, typography, spacing, borders and every component are shared,
so moving between studios is moving inside one product, not between six websites.

| Studio | Light | Dark |
|---|---|---|
| SQL | `#7C3AED` | `#A78BFA` |
| Data Structures | `#0284C7` | `#38BDF8` |
| Programming | `#059669` | `#34D399` |
| System Design | `#B7791F` | `#FBBF24` |
| Low-Level Design | `#C2410C` | `#FB923C` |
| Engineering Practice | `#DB2777` | `#F472B6` |

The accent appears in exactly six places: the active rail item, the studio dot in the
breadcrumb, the primary action, the selected tab, the focused input border, and the table marker
in the schema explorer. Nowhere else.

**Provenance** keeps its own hues, deliberately outside the brand and accent families, because
it answers a different question — *how do we know this?* — and must not read as a studio's
identity or as a status colour.

| Provenance | Light | Means | Shape |
|---|---|---|---|
| `real` | `#0F766E` | The engine did this, and we recorded it | **Solid** marker |
| `derived` | `#1D4ED8` | We reasoned this, and it reconciles with a plan node | **Hollow** marker |
| `modelled` | `#BE185D` | Our construction, with a stated reason | **Dashed** marker |
| `curated` | `#9C5F07` | A human wrote it | **Underscored** marker |
| `lacuna` | *no fill* | **The engine did not take this step** | **Hatched gap** |

`[CONSTRAINT]` **Every provenance value carries a text label and a distinct shape.** Colour is
reinforcement only. The in-product key, opened from the header, states this in the interface
itself rather than leaving it to documentation.

`[MEASURED]` `scripts/check-contrast.mjs` asserts **165 distinct pairs across both themes and
all six studios** and fails the build on any shortfall. Where an approved value could not meet a
threshold it was adjusted, never the threshold — each adjustment is marked `[RAISED]` in
`tokens.css` with the measurement that forced it.

## 4. Type — one family, two voices

**IBM Plex Sans** for prose and interface; **IBM Plex Mono** for SQL, row counts and plan nodes.

| | |
|---|---|
| **Why Plex** | Designed for technical documentation, with a **true mono sibling** — so this is one family in two voices rather than two typefaces that fight. Its slightly mechanical forms suit a product about machine behaviour. Open-licensed and **self-hostable**, which ADR-0003 requires and a CDN would not satisfy |
| **Why not Inter / Geist** | They are the current default reach. The axis is free, so it is not spent there |
| **Mono discipline** | Mono appears **only where the content is machine text** — queries, row counts, plan nodes, engine versions. **Never for interface labels.** Monospaced small labels are a known tell and, worse here, they would blur the line between what the machine said and what we said |

**Scale** — a bounded ramp, each step a visible jump, not three sizes within 8 px:

`12 · 14 · 16 · 20 · 26 · 34 px`, with line heights `1.3` for display and `1.6` for prose.

**Body and every text input are ≥ 16 px.** `S6` measured CodeMirror's 13 px default; the editor is
overridden explicitly, not inherited. Reading measure caps at **66 characters**.

No ALL-CAPS labels. No single accented word in a heading. No eyebrow above every section.

## 5. Layout — three columns that are three different kinds of thing

```
 1280px
┌─────────────────────────────────────────────────────────────────────┐
│ Odyssey    SQL  /  Unit 03 · Filtering rows            ▓▓▓▓░░ 4/7   │  28px bar
├──────────────────┬──────────────────────────────┬───────────────────┤
│ READ             │ WORK                         │ REFERENCE         │
│                  │                              │                   │
│ lesson prose     │  ┌ editor ─────────────────┐ │  employees  5000  │
│ max 66ch         │  │ select * from employees │ │   id      int     │
│                  │  │ where salary > 50000    │ │   salary  int     │
│ predict ▸        │  └─────────────────────────┘ │   dept_id int     │
│   [locked]       │     Run query                │                   │
│                  │ ┌ results ─────────────────┐ │  departments  40  │
│                  │ │ 2143 rows      ● real    │ │   id      int     │
│                  │ ├ execution ───────────────┤ │   name    text    │
│                  │ │ ● FROM      ▓▓▓▓▓▓ 5000  │ │                   │
│                  │ │ ╱╱ WHERE    ╱╱╱╱╱╱ —     │ │                   │
│                  │ │    the engine filtered   │ │                   │
│                  │ │    while reading         │ │                   │
│                  │ │ ○ result    ▓▓ 2143      │ │                   │
│                  │ └──────────────────────────┘ │                   │
└──────────────────┴──────────────────────────────┴───────────────────┘
   fixed 34%              fluid                      fixed 22%
```

**Left-aligned throughout.** No centred body copy anywhere.

| Breakpoint | Behaviour — **designed, not squeezed** |
|---|---|
| **1280** | Three columns as above |
| **768** | Read over Work; Reference becomes a drawer opened from the schema name in the header |
| **375** | One column, four tabs: **Read · Write · Result · Schema**. The editor gets full width because `S6` measured tap-to-type working at 375 px and the soft keyboard is the unmeasured risk (`H-8`) |

Tap targets ≥ 44 px. `S6` measured unstyled defaults at **21 px**, so the floor is a token.

## 6. Where the boldness is spent: the execution spine

**One memorable element. Everything around it stays quiet.**

The execution timeline is a **vertical spine** of stages, each carrying a label, a row-count bar scaled
to the largest cardinality in the run, and a provenance marker. Where `S4`'s refusal rule fires, **the
bar is replaced by a hatched gap and the spine visibly breaks**, with the reason stated inline in
prose.

```
 ● FROM        ▓▓▓▓▓▓▓▓▓▓▓▓  5000   real      engine reported this node
 ╱╱ WHERE      ╱╱╱╱╱╱╱╱╱╱╱╱    —   refused   no plan node produced 5000 rows:
                                             PostgreSQL filtered while reading
 ○ GROUP BY    ▓▓▓               40   derived   reconciles with Aggregate: 40
```

That break is the product's thesis in one glyph. **Nothing else on the page competes with it.**

## 7. Motion — one orchestrated moment, and it is informational

| | |
|---|---|
| **The one moment** | On a completed run, the spine draws **stage by stage, in execution order**. It shows the shape of what happened; it is the only non-user-triggered motion in the product |
| **Everything else** | Responds to an action and shows what changed: a panel opening, a prediction locking, an error appearing |
| **Not present** | Fade-and-slide-up on sections · lift-and-shadow on hover · scroll-triggered replays · anything to make it feel premium |
| **Reduced motion** | `prefers-reduced-motion` gets a **designed** state: the spine appears complete, in one step. Not a disabled animation — a different, deliberate presentation |
| **Durations** | Two: `120 ms` for state feedback, `320 ms` for the spine's per-stage step. A chip and a sheet do not share a duration |

## 8. Voice

Plain, active, specific. The interface explains; it does not apologise or sell.

| Situation | Says | Not |
|---|---|---|
| Engine not loaded | *"Running a query needs the database engine — about 4 MB. On a slow connection this takes a while."* | *"Initialising environment…"* |
| Refusal | *"We can't show this step. The engine filtered while reading the table, so the 5,000-row stage never existed."* | *"Step unavailable"* |
| Query error | *"`salry` isn't a column in `employees`. The columns are id, name, salary, dept_id."* | *"An error occurred"* |
| Storage loss | *"Your work was removed by the browser. Here's how to keep it next time."* | *"No data found"* |
| Empty result | *"That query ran and matched no rows."* | *(a blank panel)* |

`S7` measured that "saved" is an overstatement the product cannot back, so first-run copy says **where**
work lives, not merely that it was saved.

## 9. Self-review against the brief

**Would a different brief in this category have produced this?**

| Decision | Honest answer |
|---|---|
| Three-column workspace | **Yes, partly.** It is the right convention for an editor-centred tool and borrowing it is correct, not lazy. Kept |
| Slate + violet ground | **Owner's decision**, not mine, and it is now the approved direction. What remained a design judgement was *where the accent is allowed to appear* — six places, listed above — and keeping provenance outside the brand family |
| IBM Plex, one family two voices | **No.** Chosen for the true mono sibling and self-hosting, both of which this brief requires specifically |
| **The execution spine with marked lacunae** | **No.** No other product refuses to show a step, so no other brief produces this element |
| **Provenance as shape-plus-label, four roles** | **No.** It exists because `Q-2` defines four values and ADR-0013 forbids colour-only |
| Mono restricted to machine text | **No.** A direct consequence of the honesty thesis: the typeface marks who is speaking |

**What was revised during this review:** the first draft used a dark ground with a single accent —
a recognised default, and wrong here because the learner reads prose for minutes. It was changed to
a light paper with a dark theme designed separately rather than inverted, and that structure
survived the move to Slate + Violet unchanged.

**What changed on 2026-12-05:** the owner approved Slate + Violet, and the cool grey-green palette
in §3 was replaced wholesale. The risk a single brand hue creates — six studios that all look
identical — is answered by the accent system, and the opposite risk — six studios that look like
six products — is answered by confining the accent to six named places.
