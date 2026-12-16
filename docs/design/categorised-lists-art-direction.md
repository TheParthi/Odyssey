# Art direction: categorised lists, the problem page, and SQL Studio

| | |
|---|---|
| **Status** | Direction only. Written before any code changes. Not yet built, not yet visually verified |
| **Date** | 2026-12-08 |
| **Governs** | App shell (sidebar, breadcrumbs); Odyssey Sheet, DSA bank, SQL bank, SD bank, LLD bank; the shared problem page (DSA, LLD, SD); the SQL Studio workspace; the screen audit in Part 4 |
| **Inherits** | `docs/design/01-art-direction.md` (Slate + Violet, IBM Plex, the lacuna, provenance as shape plus word) and every value in `packages/ui/src/tokens.css` |
| **Kind of work** | **Refinement, not redesign.** The structure (information architecture) changes. The identity stays. |

The owner asked for the *information architecture and alignment discipline* of a well-known DSA
sheet page: grouped navigation, a progress header, a toolbar, two-level accordions and dense,
column-aligned rows. He did not ask for its branding, colours, ads or upsells, and none of them
appear here. Nothing in this document was taken from that site's pages. It was written from the
brief alone.

---

# Part 0: The ten questions

1. **Product.** A free learning platform that runs in the browser. It has six studios. Its one
   difference from the others is that it never pretends: each result says whether the engine
   produced it or Odyssey built it.
2. **Users and their state of mind.** Students and people preparing for job interviews. They
   arrive with a goal like "what do I do next?" or "show me the binary search problems I haven't
   done". They scan more than they read.
3. **Primary journey.** Open a list, narrow it down, pick a problem, solve it in the split
   pane, come back and see the count go up.
4. **What they must notice in the first two seconds.** How far they've got (the big count), and
   that the list is grouped into steps they can open.
5. **Personality.** It is *exact, calm, candid*. It is **not** *gamified, salesy or cramped*.
6. **Hierarchy.** First: the list and its groups. Second: progress. Third: filters and links
   to sources.
7. **Interactions that mean something.** Ticking a problem done, starring it, opening and
   closing a group, filtering, Run / Simulate / Submit, and stepping through a simulation.
   Decoration: none.
8. **Motion that earns its cost.** Opening and closing groups, the chevron turning, and the
   simulation stepping. Nothing else.
9. **Accessibility floor.** WCAG 2.2 AA. 4.5:1 for body text, 3:1 for UI boundaries and bar
   fills. Everything keyboard-operable. Tap targets of at least 44 px. Every state designed.
   A designed state for reduced motion.
10. **What must survive.** All token names and values; `check-contrast.mjs` and
    `lint-tokens.mjs`; `bankStore` (marks are the learner's own claim, `passed` is the evidence);
    the honesty rules (Java is shown only once it is enabled, nothing is simulated); the code
    splitting per studio; the provenance key's content (only its label changes, see Part 3); and
    every route.

---

# Part 1: Categorised lists

## 1.1 Direction

```
PRODUCT        One list system for five catalogues (Sheet 495, DSA 1,594, SQL 377, SD ~N + 18 prompts,
               LLD ~35). Its one job: choose the next problem, and see what is done.
PERSONALITY    exact · calm · candid        NOT gamified · salesy · cramped
CONCEPT        "A ledger that shows its own gaps." Every count is a real tally. Where Odyssey has
               no workspace for a problem, the list shows a marked gap. It never pretends one is there.
TYPE           IBM Plex Sans only, at weights 400/500/600. Mono is NOT used for counts here: counts
               are our tally, not machine output (rule from 01 §4). Use tabular figures
               (font-variant-numeric: tabular-nums) so "n / m" columns line up. Scale = the existing
               12/14/16/20/26/34.
COLOUR         Existing roles. Add three graded difficulty colours (§1.3). The studio accent is used
               only for the main bar, the active sidebar item and the primary action.
LAYOUT         Sidebar | content. Content max 72rem, left-aligned. Every row sits on one 5-column
               grid, defined once and shared by step, section and problem rows.
HERO           The progress card: the solved / total count in large type, then the main bar,
               then three difficulty bars.
SURFACE        Flat ground (bg). Sidebar and card = surface with a 1px border. Only popovers and the
               drawer are raised (--e-2). No shadow on rows, cards or accordions.
MOTION         "Things open where you clicked." Height and chevron, 200 ms, nothing on load.
RESPONSIVE     1280 sidebar + 5 columns · 768 collapsed icon sidebar + 4 columns · 375 drawer + a
               two-line row
THE ONE THING  The coverage strip: a 4px line under the main bar. Solid where Odyssey has built a
               workspace, hatched (the lacuna pattern) where it has not. It answers "how much of this
               can I really do here?". No other product's progress card has that question to answer.
```

## 1.2 Type and spacing

| Role | Size token | Weight | Notes |
|---|---|---|---|
| Page title (bank name) | `--t-26` | 600 | one per page, `<h2>` (the shell owns `<h1>`) |
| Big count | `--t-34` | 600 | `tabular-nums`. "/ total" at `--t-20` 400 in text-secondary |
| Step row title | `--t-16` | 600 | |
| Section row title | `--t-16` | 500 | |
| Problem title | `--t-16` | 400 | body floor, never smaller |
| Counts, chips, meta | `--t-14` | 500 | tabular |
| Legend, tiny meta | `--t-12` | 400 | only for non-essential labels. Never the only place a fact appears |

There are no ALL-CAPS labels and no eyebrows. Sentence case everywhere.

Spacing uses only the existing scale `--s-1…--s-12`. Problem rows are `min-height: var(--tap-min)` (44px)
with `--s-2` vertical padding. Step rows are 52px (`--tap-min` + `--s-2`). Each level of indent is `--s-6`.
The gap between page blocks (header → toolbar → list) is `--s-6`. Inside the card the gap is `--s-4`.

## 1.3 New tokens (the only additions)

| Token | Light | Dark | Job |
|---|---|---|---|
| `--c-diff-1` | `#1e7f52` | `#4cc38a` | Tier 1 bar and glyph (Easy / Basic / Beginner) |
| `--c-diff-2` | `#a85d00` | `#eaa043` | Tier 2 (Medium / Core / Intermediate) |
| `--c-diff-3` | `#c42b4a` | `#f2788c` | Tier 3 (Hard / Pro / Advanced) |
| `--layout-rail-collapsed` | `4rem` | — | collapsed sidebar width |
| `--layout-list-max` | `72rem` | — | content measure for list pages |
| `--d-disclose` | `200ms` | — | accordion open/close (`--d-feedback` is too short for height, `--d-stage` too slow to repeat) |
| `--c-row-selected` | `#ece8f8` | `#2a2a40` | keyboard-selected row in the list (roving focus) |

Each one is added to `tokens.css` and to `check-contrast.mjs`. Measured with the WCAG 2.x formula
(script in the session scratchpad, results copied here):

| Pair | Light | Dark | Needs |
|---|---|---|---|
| diff-1 on track (`--c-surface-raised`) | 4.37 | 6.59 | ≥3 ✓ |
| diff-2 on track | 4.35 | 6.68 | ≥3 ✓ |
| diff-3 on track | 4.85 | 5.45 | ≥3 ✓ |
| diff-1/2/3 on surface (glyph in chip) | 4.98 / 4.96 / 5.54 | 7.66 / 7.76 / 6.33 | ≥3 ✓ |
| text on bg / surface / raised | 14.67 / 15.54 / 13.62 | 17.10 / 15.46 / 13.32 | ≥4.5 ✓ |
| text-secondary on bg / surface / raised | 5.87 / 6.22 / 5.45 | 10.59 / 9.58 / 8.25 | ≥4.5 ✓ |
| text-muted on bg / surface / raised | 4.93 / 5.22 / 4.58 | 6.46 / 5.84 / 5.03 | ≥4.5 ✓ |
| **text-muted on surface-hover** | 4.67 ✓ | **4.41 ✗** | **Rule: in a hovered row, meta switches to text-secondary.** Muted text never sits on hover in dark |
| border-control on track / surface | 3.02 / 3.45 | 3.02 / 3.51 | ≥3 ✓ (checkbox and input outlines) |
| lacuna hatch stroke on track | 4.58 | 5.03 | ≥3 ✓ |
| focus ring on bg / surface / raised | 5.38 / 5.70 / 4.99 | 10.16 / 9.19 / 7.91 | ≥3 ✓ |
| Accent fill on track: SQL / DSA / Prog / SD / LLD / Eng | 4.99 / 3.59 / 3.30 / 3.19 / 4.54 / 4.03 | 5.37 / 6.82 / 7.60 / 8.75 / 6.45 / 5.52 | ≥3 ✓ (SD light is the tightest at 3.19; do not lighten it) |
| text on accent-subtle (active sidebar item), all studios | ≥13.25 | ≥13.30 | ≥4.5 ✓ |
| accent-text on accent-subtle, all studios | ≥4.52 | ≥5.46 | ≥4.5 ✓ |

`--c-row-selected` carries only `--c-text`/`--c-text-secondary`. Check those pairs in the script when
adding it. The expected values are about 13:1 and 5.2:1.

**Colour is never alone.** Each difficulty shows a **tier glyph**: three small ascending bars, with 1, 2
or 3 filled. The tier's **printed word** sits next to it. In greyscale the glyph's shape still gives the tier.

**Difficulty is shown in the source's own words.** The banks use different vocabularies: DSA uses Basic/Core/Pro
or none, SQL mixes TUF Basic/Core/Pro with LeetCode Easy/Medium/Hard, SD uses Easy/Medium/Hard, and LLD uses
Beginner/Intermediate/Advanced. The components take a `tier: 1|2|3|null` for colour and glyph, plus
the `label` exactly as the source printed it. Odyssey never relabels "Basic" as "Easy". When a bank
maps two vocabularies onto one tier (SQL), the card's tier labels carry the hollow **derived**
provenance mark and a tooltip: "Odyssey groups TakeUForward's Basic with LeetCode's Easy." A
`null` tier counts in a fourth line, "Difficulty not given: n", as text with no bar.

## 1.4 Colour roles

| Role | Token | Where |
|---|---|---|
| Page ground | `--c-bg` | content area |
| Panels | `--c-surface` + 1px `--c-border` | sidebar, progress card, accordion container |
| Track | `--c-surface-raised` | every progress track |
| Row hover | `--c-surface-hover` | rows, sidebar items |
| Primary bar fill | `--c-accent` | main bar, and step/section bars |
| Difficulty fills | `--c-diff-1..3` | card bars, tier glyphs |
| Not built | `--c-lacuna` hatch, 45°, 1px stroke every 4px, no fill | coverage strip; the "No workspace yet" row label |
| Done check | `--c-accent-solid` fill, `--c-on-accent` tick | checkbox |
| Star on | `--c-diff-2`, filled star **plus** the label "Starred" (visually hidden) and `aria-pressed` | revision star |

Dark mode is the dark token set as already designed. Nothing is inverted, and no extra overrides are needed.

## 1.5 Radii

These are the existing three. `--r-sm` (3px) for chips, the tier glyph and bar ends. `--r-md` (6px) for
rows' focus rings, inputs, buttons and sidebar items. `--r-lg` (10px) for the card, the accordion
container, popovers and the drawer. Rows inside the accordion have **no radius**: they are lines in a
ledger, not cards.

## 1.6 Motion

| Event | What moves | Duration / easing | Reduced motion |
|---|---|---|---|
| Open/close a step or section | height via `grid-template-rows: 0fr → 1fr`; content opacity 0 → 1 | `--d-disclose`, `--ease-out` open, `--ease-in-out` close | Opens instantly (`--d-instant`). The header row keeps focus and is outlined by the focus ring, so the change is still shown. No height animation |
| Chevron | rotate 0 → 90° | `--d-feedback` | swaps instantly |
| Sections with more than 60 rows | **no** height animation even with motion on (too costly); just the chevron | — | — |
| Bar fill change (ticking a row) | width | `--d-feedback` | instant |
| Expand all / Collapse all | no animation at all, even with motion on | — | — |
| Page load | nothing | — | — |

Rows in a closed group are **not mounted**. Rows in an open group use
`content-visibility: auto; contain-intrinsic-size: auto 44px`, so "Expand all" on 1,594 DSA
rows stays responsive. Measure this in the browser before calling it done.

## 1.7 The row grid (the alignment rule everything follows)

Every row in a list (step, section, problem) is a CSS grid on the **same five tracks**. Define it
once as a custom property and use it everywhere:

```
--list-cols: [lead] 2.75rem [title] minmax(0,1fr) [meta] auto [bar] 8rem [count] 4.5rem;
```

| Track | Step row | Section row | Problem row |
|---|---|---|---|
| lead (44px) | chevron | chevron | done checkbox |
| title | "Step 3 · Arrays" | section name | title, 1 line, ellipsis + full title in `title` attr + tooltip |
| meta | (empty) | (empty) | difficulty chip + actions + star + language icons, in a **subgrid** (below) |
| bar (128px) | step progress bar | section bar | (empty) |
| count (72px) | "12 / 40" right-aligned | "3 / 9" right-aligned | (empty) |

Indentation is a `padding-inline-start` on the **title track**: step 0, section `--s-6`, problem
`--s-12`. The lead track does not move, so every chevron and every checkbox sits in one vertical
column. The **guide line** is a 1px `--c-border` rule at the section's chevron centre (x = 22px +
indent), running the height of the open content. It is drawn with a `::before` on the open group,
not with per-row borders.

The problem row's meta subgrid uses fixed widths, so the chips line up down the whole page:

```
[difficulty 7.5rem][practice 2.75rem][solution 2.75rem][notes 2.75rem][star 2.75rem][langs 5.25rem]
```

Language icons are three 20px slots (JS, C++, Java) with a fixed order. An unavailable language **keeps
its slot empty**, so JS never shifts into the C++ position. Counts are `tabular-nums`, right-aligned,
and padded by `--s-4` from the container edge.

## 1.8 Component specs

Every interactive element has: `:hover` → `--c-surface-hover`; `:focus-visible` → 2px `--c-focus` outline,
2px offset, `--r-md`; `:active` → `--c-surface-raised`; disabled → `opacity .5`, `cursor: not-allowed`,
with the reason in a tooltip. Only states that differ from this are listed below.

### Sidebar (`AppSidebar`, replaces the `.rail`)

```
┌ Odyssey ──────────────[«]┐   brand + collapse toggle (aria-expanded, aria-controls)
│ Studios                  │   group label, 12px text-muted, sentence case
│ ▸ ◇ DSA                  │   44px items: icon 18px in a 20px box, name 14px
│   ◇ SQL                  │   active: accent-subtle bg + 3px accent bar at inline-start + aria-current
│   ◇ System Design        │
│   ◇ LLD                  │
│ Practice                 │
│   ◇ Odyssey Sheet        │
│   ◇ Problem banks  ▾     │   expands to the 5 banks (disclosure, not a flyout)
│   ◇ Interview prompts    │
│ You                      │
│   ◇ Progress             │
│   ◇ Revision     3 due   │   count is real (bank revision due ≤ today), else hidden
│   ◇ Project Lab          │
├──────────────────────────┤
│ 142 of 2,850 done   ▬▬░░ │   user/progress area: across all banks, learner's own ticks
│ Theme  [System ▾]        │
└──────────────────────────┘
```

- **Collapsed (4rem):** icons only, names in a `Tooltip`. Group labels become a 1px divider. The progress area
  becomes a 32px ring whose `aria-label` is "142 of 2,850 problems marked done". The collapse choice is stored locally
  (`odyssey:ui:sidebar`).
- Planned studios stay disabled with "Not built yet" (current behaviour).
- **Loading:** the bottom count shows "Counting…" (no fake bar) until the banks' marks are read. **Error:** if
  the stored marks fail to decode, show "Your marks could not be read" in danger text, linked to the bank page that explains why.
- **Empty:** a new learner sees "Nothing marked done yet" in place of a 0/2,850 bar.
- **Mobile (<768):** the sidebar becomes a drawer opened from a 44px menu button in the top bar. The scrim is `--c-scrim`,
  focus is trapped, Escape closes it, focus returns to the button, and it is 85vw wide up to 20rem. **Tablet (768–1279):**
  collapsed by default. **≥1280:** expanded by default.

### Breadcrumbs

`Odyssey / DSA / Odyssey Sheet / Step 3: Arrays`. 14px, text-secondary; the current page is text with `aria-current="page"`;
separators are `/` with `aria-hidden`. Each ancestor is a link (44px tall hit area through padding). At 375 the
middle items collapse to "…", which is a button that opens the full trail as a list. This replaces the header
row's crumbs and keeps the studio dot.

### ProgressCard

```
┌───────────────────────────────────────────────────────────────┐
│ Overall progress                                  [?] what counts │
│ 143 / 495                                                       │  t-34 + t-20
│ ███████████░░░░░░░░░░░░░░░░░░░░░░░░░░░  29%                    │  main bar 8px, accent
│ ━━━━━━━━━━━━━━━━━━━━━━━╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱                          │  coverage strip 4px
│ 312 open an Odyssey workspace; 183 link to the source page.     │  12px legend, says both meanings
│                                                                 │
│ ▮▯▯ Easy     ██████░░░░░░░  40 / 131                            │  3 rows, same 3-col grid:
│ ▮▮▯ Medium   ███░░░░░░░░░░  71 / 240                            │  [label 8rem][bar 1fr][count 6rem]
│ ▮▮▮ Hard     █░░░░░░░░░░░░  32 / 124                            │
│ Difficulty not given: 0                                         │
└───────────────────────────────────────────────────────────────┘
```

- At ≥1280 the card sits **to the right of** the title and description (grid `1fr 26rem`). At 768 and 375 it sits below them.
- "What counts" opens a popover: "Done means you ticked it. Passed means every test ran green in this browser:
  n problems." The `passed` evidence is never merged into "done".
- **Loading:** the bars are tracks only, and the count reads "—" with `aria-busy`. **Empty (0 done):** the bars are empty
  tracks and the count is "0 / 495". There's no congratulation and no nagging. **Error (marks unreadable):** the card shows
  the existing fault `StateMessage` text. The bars are hidden, because they would show a false 0.

### ProgressBar (extend `@odyssey/ui` `Progress` with `tone` and `size`)

Props: `value`, `max`, `tone: 'accent'|'diff-1'|'diff-2'|'diff-3'`, `size: 'sm'(4px)|'md'(8px)`, `label` (required, used for
`aria-label`), `showValue`. Track = surface-raised, **no border** on sm (it measures 3:1 through the fill), 1px
`--c-border` on md. `role="progressbar"` with `aria-valuenow/min/max` set to the **counts** (not the %),
and `aria-valuetext="12 of 40 done"`. The indeterminate state is the existing shuttle. A coverage-strip variant
`pattern="lacuna"` draws the hatched segment.

### Toolbar

```
[🔍 Search titles……………………][Filters (2) ▾][Random][Expand all][⋯]      120 of 495 match
```
(The magnifier is an SVG icon. The emoji above is only an ASCII stand-in.)

- Grid: `[search minmax(12rem,1fr)][buttons auto…][count auto]`, 44px high, `--s-2` gaps, sticky under the
  top bar (`position: sticky; top: 0` within the main scroll area, background `--c-bg`, bottom border when stuck).
- **Search** filters as you type (debounced 120ms). Clearing it uses an `×` button inside the field.
  `/` focuses it (not while focus is in a text field).
- **Filters** opens a popover (`--r-lg`, `--e-2`, max 22rem) with fieldsets: Difficulty (checkboxes, each with its tier glyph),
  Status (Not done / Done / Starred / Due for revision / Has a workspace), Topic (searchable checkbox list),
  Language (JS / C++ / Java: shown only for DSA. Java is disabled with the reason "Not enabled yet" until
  `languages.ts` marks it available). The button label shows the active count. Active filters also appear
  as removable chips under the toolbar. "Clear all" is in the popover footer. Filters apply on change; there is no Apply button.
- **Random** opens a random problem from the *current filtered* set that is not done. If that set is empty, the button is disabled,
  with the tooltip "Every match is done".
- **Expand all / Collapse all** is one toggle button. Its label tells you what it will do.
- **More (⋯)** opens a menu (`role="menu"`, arrow keys, Escape) with items that really exist per bank: "Reset my ticks
  for this list…" (confirm dialog), "Export my marks (JSON)", "Open the source checklist" (when the bank has a source URL),
  and "About this list" (the provenance paragraph, moved out of the header). No item is shown that a bank can't
  back.
- The match count is `aria-live="polite"`.
- **Mobile:** the search is full-width on line 1. Line 2 holds Filters, Random and More, and Expand moves into the More menu.
- **Empty result:** `StateMessage kind="empty"`, "No problem matches these filters.", with a "Clear filters"
  button.

### Accordion (StepRow / SectionRow)

- The header is a `<button aria-expanded aria-controls>` inside an `<h3>` (step) or `<h4>` (section), on the shared grid.
- Title: "Step 3: Arrays". The step number is part of the title, because it **is** a real sequence (the sheet's order). In banks
  without an order (DSA topics, SQL sections), there is no number.
- Bar + count show done/total of the **whole** group, not just the filtered rows. While filtering, add "· 4 match" in the meta
  track in text-secondary.
- Open state: the bottom border is removed and the guide line appears. Hover: the whole row is the hit target.
- Default open: the step holding the learner's last-opened problem. If there is none, step 1. When filtering, every group with matches opens.
  Open state is stored per bank in session storage.
- **Loading** (the bank chunk is arriving): 6 skeleton rows of a fixed 44px height, static (no shimmer), `aria-busy`.
- **Single-level banks** (LLD, if it has no second level): section rows are left out. Odyssey never invents a hierarchy.

### ProblemRow

| Slot | Content | Rules |
|---|---|---|
| Checkbox | `<input type=checkbox>` custom-drawn, 20px inside a 44px target | label = "Mark {title} done". Toggling writes `bank.toggleDone`. If the save fails, the bank's existing "not saved" message shows and the box stays ticked for the session |
| Title | link to the Odyssey page if built, otherwise to the source page (external icon + "opens {site}") | done → title stays text colour. **No strikethrough** (that makes it hard to read) |
| Difficulty chip | tier glyph + printed label, `--r-sm`, 1px `--c-border`, transparent fill | null → "Not given" in text-muted, no glyph |
| Practice | code-brackets icon button → problem page, Code tab | only if a workspace exists; otherwise the slot holds a hatched 12px mark with tooltip "No workspace yet" |
| Solution | book icon → Solution tab | only if a reference solution exists (DSA def, SD problem, LLD problem, SQL built problem) |
| Notes | note icon → Notes tab. Filled dot if a note exists | always present (notes are local and work on any row) |
| Star | star icon, `aria-pressed`, label "Star for revision" / "Starred for revision" | toggles `bookmarked` (renamed in UI to Starred) |
| Languages | JS, C++, Java marks, 16px, monochrome text-secondary, each with a tooltip and `aria-label` | JS: any built DSA problem. C++: `foreignSupport(def).ok`. Java: only when `languageById('java').available` **and** foreignSupport ok. SQL/SD/LLD show their own: SQL shows a "PostgreSQL" mark; LLD shows JS and C++ (its runners); SD shows JS |

Icons: Odyssey draws its own stroke icons in the `StudioIcon` style (1.5 stroke, round caps, 20 viewBox), as a new
`packages/ui/src/Icon.tsx` with named glyphs: chevron, search, filter, shuffle, expand, collapse, more, code, book, note,
star, star-filled, external, check, menu, close, play, pause, step-back, step-forward, run, submit, simulate, copy, format,
reset, fullscreen, plus, js, cpp, java, postgres. The language marks are **wordmarks drawn as text in a rounded box**
("JS", "C++", "J") rather than copies of trademarked logos. This adds no dependency, which keeps `check-deps` and the budget
untouched. Emoji are never used.

**Row states:** hover = surface-hover on the full row. Keyboard: the list is a single tab stop with roving focus
(↑/↓ moves between rows, → opens a group, ← closes it or goes to the parent, Space ticks, `s` stars, Enter opens). Each icon
button is still reachable with Tab inside the focused row. Selected row = `--c-row-selected`. Done row: the checkbox is filled
and there is no other change. **Not built:** the Practice slot is hatched and the title shows the external icon. The row is
otherwise identical. That is the only place the gap shows.

## 1.9 Layouts

**1280**
```
┌──────────────┬──────────────────────────────────────────────────────────────────┐
│ Odyssey   [«]│ Odyssey / DSA / Odyssey Sheet                     [Provenance? ] │ top bar 52px
│ Studios      ├──────────────────────────────────────────────────────────────────┤
│ ◇ DSA  ▌     │ Odyssey Sheet                          ┌ Overall progress ─────┐ │
│ ◇ SQL        │ 495 positions in 18 steps, in the      │ 143 / 495             │ │
│ ◇ Sys design │ sheet's own order. Credit: ……          │ ██████░░░░░░░░  29%   │ │
│ ◇ LLD        │                                        │ ━━━━━━━━╱╱╱╱╱         │ │
│ Practice     │                                        │ ▮▯▯ Easy  ███░░ 40/131│ │
│ ◇ Sheet      │                                        │ ▮▮▯ Med   ██░░░ 71/240│ │
│ ◇ Banks ▾    │                                        │ ▮▮▮ Hard  █░░░░ 32/124│ │
│ You          │                                        └───────────────────────┘ │
│ ◇ Progress   │ [Search……………][Filters ▾][Random][Expand all][⋯]   495 positions │
│ ◇ Revision 3 │ ┌───────────────────────────────────────────────────────────────┐│
│              │ │ ▾  Step 1: Learn the basics              ███████░░   18 / 31  ││
│              │ │ │  ▾ Things to know in C++/Java/Python   █████░░░░    4 / 9   ││
│              │ │ │  │ ☐ User input / output   ▮▯▯ Easy  <> 📖 ✎ ☆  JS C++ ·  ││
│              │ │ │  │ ☑ Data types            ▮▯▯ Easy  <> 📖 ✎ ★  JS C++ ·  ││
│              │ │ │  ▸ Build-up logical thinking           ███░░░░░░    2 / 6   ││
│              │ │ ▸  Step 2: Sorting techniques             ██░░░░░░░    3 / 7   ││
├──────────────┤ └───────────────────────────────────────────────────────────────┘│
│143/2,850 ▬▬░ │                                                                  │
└──────────────┴──────────────────────────────────────────────────────────────────┘
```
(In the wireframe, pictograms stand in for the SVG icons.)

**768:** the sidebar is collapsed to 4rem. The card drops below the description at full width. The row loses its meta subgrid
labels: the difficulty chip shows the glyph + label, the actions compress to Practice + star, and Solution and Notes move into
a row overflow ⋯. Bar track 6rem.
```
┌────┬─────────────────────────────────────────────┐
│ ◇  │ Odyssey / DSA / Sheet                        │
│ ◇▌ │ Odyssey Sheet                                │
│ ◇  │ 495 positions in 18 steps……                  │
│ ◇  │ ┌ Overall progress ───────────────────────┐ │
│    │ │ 143 / 495  ██████░░░░░░  29%             │ │
│    │ │ ▮▯▯ Easy 40/131 ▮▮▯ Med 71/240 ▮▮▮ Hard … │ │  3 bars side by side
│    │ └─────────────────────────────────────────┘ │
│    │ [Search……………][Filters][Random][⋯]          │
│    │ ▾ Step 1: Learn the basics    ████░  18/31   │
│    │ │ ☐ User input / output  ▮▯▯ Easy  <> ☆ ⋯   │
└────┴─────────────────────────────────────────────┘
```

**375:** two-line rows. The count stays on the right of the group header; the group bar moves under the title.
```
┌───────────────────────────────┐
│ [☰]  Odyssey / … / Sheet       │
│ Odyssey Sheet                  │
│ 495 positions in 18 steps……   │
│ ┌ Overall progress ──────────┐│
│ │ 143 / 495             29%  ││
│ │ ██████░░░░░░░░░░░░░░░       ││
│ │ ━━━━━━━━╱╱╱╱╱╱╱             ││
│ │ ▮▯▯ Easy   ███░░░  40/131   ││
│ │ ▮▮▯ Medium ██░░░░  71/240   ││
│ │ ▮▮▮ Hard   █░░░░░  32/124   ││
│ └────────────────────────────┘│
│ [Search titles…………………………]   │
│ [Filters (0)] [Random] [⋯]     │
│ ▾ Step 1: Learn the basics 18/31│
│   ██████████░░░░░              │
│ │ ☐ User input / output    ☆  │  line 1: check, title, star
│ │    ▮▯▯ Easy  <>  JS C++      │  line 2: chip, practice, langs (48px row total ≥ 44 tap)
└───────────────────────────────┘
```
At 320px nothing overflows: titles wrap to 2 lines and then use an ellipsis, and chips never shrink below their label.

## 1.10 The data contract: what each bank supplies

One component set (`ListPage`, `ProgressCard`, `ListToolbar`, `ListAccordion`, `ProblemRow`) lives in
`apps/web/src/app/lists/`. Each bank passes in one adapter and owns no list UI of its own.

```ts
type Tier = 1 | 2 | 3 | null;
interface ListItem {
  id: string;                 // the bank's own id (catalogue id / row id)
  title: string;
  groupPath: [string] | [string, string];   // step[, section]
  order: number;              // the source's order; stable sort key
  difficulty: { tier: Tier; label: string | null; mapped: boolean };  // mapped=true → derived mark
  topics: ReadonlyArray<string>;
  open: { kind: 'odyssey'; route: string } | { kind: 'external'; url: string; site: string } | { kind: 'none' };
  practice: string | null;    // route to the Code tab, or null (no workspace)
  solution: string | null;    // route to the Solution tab, or null
  languages: ReadonlyArray<'js' | 'cpp' | 'java' | 'sql'>;  // computed from real runners only
}
interface ListSource {
  key: string;                       // bankStore key, e.g. 'odyssey:dsa-bank:v1'
  title: string; description: ReactNode; about: ReactNode;  // about → More menu
  groupLabels: { level1: 'Step' | 'Topic' | 'Area' | 'Level'; numbered: boolean };
  items: ReadonlyArray<ListItem>;
  tierLabels: [string, string, string];   // as printed, e.g. ['Basic','Core','Pro']
  tierMapped: boolean;
  sourceUrl?: string;
  filters: { topic: boolean; language: boolean };
}
```
The learner's marks come from `useBank(key)`, unchanged except for one additive field: `notes: Record<id, string>`
(the decoder accepts its absence; capped at 4,000 characters per note). "Done" and "Starred" are read by id.

| Bank | level 1 → level 2 | numbered | tiers (as printed) | open / practice | languages |
|---|---|---|---|---|---|
| Odyssey Sheet | step → section | yes | A2Z labels, mapped Easy/Medium/Hard → 1/2/3 | `builtTarget` or TUF link | JS (+C++ if foreignSupport) |
| DSA bank | topic → printed difficulty (Basic / Core / Pro / Not given) | no | Basic/Core/Pro | `ALGORITHM_FOR_PROBLEM` | same |
| SQL bank | curriculum scope (First release / Future / Not classified) → section | no | TUF+LC mixed, `mapped: true` | `PROBLEM_FOR_ENTRY` | `sql` |
| SD bank | "Implementation problems" / "Interview prompts" → checklist section | yes (checklist numbers) | Easy/Medium/Hard | `entry.problem` | `js` |
| LLD bank | level → origin | yes | Beginner/Intermediate/Advanced | every problem is built | `js`, `cpp` |

Paging (`PAGE = 40`) is removed. Grouping and closed-group unmounting replace it.

---

# Part 2: The problem page (DSA first, then LLD and SD)

## 2.1 Direction

```
PRODUCT        The one place a learner reads a problem, writes code, and watches either the reference
               or their own code run, step by step.
PERSONALITY    focused · legible · candid     NOT busy · gimmicky · cramped
CONCEPT        "A desk with two halves": the question you're reading on the left, the bench you're working at
               on the right. The simulation appears where the code is explained.
TYPE           Plex Sans for prose (max 54ch measure, from tokens). Plex Mono ONLY for code, input/output
               values, variables and verdict data (these are machine text).
LAYOUT         Split pane (left 42% default, 28–65% range) under a 52px problem bar. Bottom test panel
               inside the right pane.
HERO           Left: the statement. In the Solution tab: the simulation stage.
SURFACE        Panes = surface. The divider = 1px border with an 8px hit zone. The test panel = surface-raised
               header. Nothing has a shadow except menus.
MOTION         The simulation's step changes (current line highlight, value change pulse 120ms) and
               the panel/divider responding to drag. No entrance animations.
RESPONSIVE     ≥1024 split; 768–1023 split with the left pane limited to 40%, or tabs if the learner chooses; <768 tabs
               Problem | Code, with the test panel as a bottom sheet.
THE ONE THING  The simulation stage: code with the current line lit, the picture, and the variables, all
               aligned in one frame and driven by one player.
```

## 2.2 Frame

```
┌ Problem bar (52px) ───────────────────────────────────────────────────────────────────────────┐
│ ‹ Sheet  Two Sum   ▮▯▯ Easy  ☆   ☐ Done        ‹ prev  next ›          [Run][Simulate][Submit]│
├───────────────────────────────────┬┬──────────────────────────────────────────────────────────┤
│ [Problem][Solution][Submissions]  ││ [solution.js ×][+]          Language [JavaScript ▾]  ⤢   │
│ [Notes & revision]                ││ ┌────────────────────────────────────────────────────┐   │
│                                   ││ │ 1  function twoSum(nums, target) {                  │   │
│  left pane, scrolls on its own    ││ │ 2    …                                              │   │
│                                   ││ └────────────────────────────────────────────────────┘   │
│                                   ││ ── Tests ─ [Test case][Sample][Hidden results] ── [▾] ───│
│                                   ││  verdict / smallest failing input / expected vs got      │
│                                   ││  console                                                 │
│                                   ││ [Reset][Copy][Format]         Draft kept in this browser │
└───────────────────────────────────┴┴──────────────────────────────────────────────────────────┘
```
Run, Simulate and Submit live **in the problem bar's right end**, aligned to the right pane's edge. They are always visible,
whatever the left tab. Primary = Submit (accent-solid). Run and Simulate are default buttons.

## 2.3 Components and states

**SplitPane.** The divider is `role="separator"` with `aria-orientation="vertical"`, `aria-valuenow` (left %, rounded),
`aria-valuemin=28` and `aria-valuemax=65`, and `aria-controls` pointing at the left pane. It's focusable (tab stop): ←/→ moves 2%,
Shift+←/→ moves 10%, Home/End go to min/max, and Enter resets to 42%. Drag uses pointer events with `setPointerCapture`. While
dragging, the body has `cursor: col-resize` and `user-select: none`. Hover/focus: the 1px line becomes 2px `--c-focus`. The
split is stored per studio locally. Double-click resets it. Below the minimum width (left pane <22rem) the pane snaps
to the minimum and won't go further.

**Left tabs** (`role=tablist`, arrow keys, and the selected tab is in the URL: `#/dsa/problem-{id}/solution`, so list-row
icons can deep-link).

*Problem tab*, in this order:
1. Statement (prose, measure 54ch), then a meta line with the difficulty chip, topic and source credit link.
2. **Examples**: each a bordered block with `Input` / `Output` / `Explanation` as a `<dl>`. The labels are in a 7rem column,
   values in mono, and the labels are right-aligned to one edge.
3. **Constraints**: a `<ul>` from `def.limits`, plus "At most 20,000 recorded steps per run".
4. **Hints**: a ladder. "Show hint 1 of 4" reveals one at a time. Revealed hints stay numbered, because they are a real
   sequence. The count of revealed hints is stored per problem.
5. **Now your turn**: a predict-the-output quiz. It shows one input from `def.examples` that is **not** displayed above,
   or a generated one. The learner types an answer and presses Check. The correct answer is `def.format(def.oracle(input))`,
   **computed in the page and never hand-typed**. It's compared after trimming and collapsing whitespace. The feedback shows
   the computed answer with the **solid "real"** mark and the words "Computed by running the brute-force answer
   in your browser." States: idle; checked-right ("Correct."); checked-wrong ("Not quite. The answer is …", with "Try another");
   oracle error (fault message, the quiz is hidden).

*Solution tab.* Approach sub-tabs: Brute / Better / Optimal. Only approaches that exist are shown
(`def.approaches` + the optimal def). Each one has:

```
┌ Brute force · O(n²) time · O(1) space ─────────────────────────────┐
│ ┌ SIMULATION ──────────────────────────────────────────────────────┐│
│ │ input [nums = 2,7,11,15  target = 9  ▾ examples] [Run this input]││
│ │ ┌ code (mono, line numbers) ─┐ ┌ picture (VizView) ────────────┐ ││
│ │ │ 3   for (let i …           │ │  [2][7][11][15]               │ ││
│ │ │▶4     for (let j …   ←lit  │ │   i  j                        │ ││
│ │ │ 5       if (…)             │ ├ variables ────────────────────┤ ││
│ │ └────────────────────────────┘ │ i  0     j  1     sum  9      │ ││
│ │ step explanation, aria-live    └───────────────────────────────┘ ││
│ │ [|◀][◀][ ▶ Play ][▶][▶|]  ──●───────────  Step 5 of 12   [1× ▾] ││
│ └──────────────────────────────────────────────────────────────────┘│
│ Line by line (CodePanel notes, select a line to read its note)       │
│ Complexity: time, space, and the reason                              │
└─────────────────────────────────────────────────────────────────────┘
```
- Stage grid at ≥1280 (left pane ≥ 40rem): `[code minmax(0,1fr)][picture minmax(0,1fr)]`. Variables sit under the
  picture in a 2-column `<table>` (name right-aligned in text-secondary, value left-aligned in mono). When the pane is narrower:
  code, then picture, then variables, stacked. The player always spans the full width at the bottom of the frame.
- The current line has an `--c-accent-subtle` background and a 3px accent bar in the gutter, with `aria-current="step"`. A changed
  variable gets a 120ms background pulse in `--c-accent-subtle`. Under reduced motion it's static and bold for that step.
- Player = the existing `Player` (Reset / Back / Play / Next / End, slider, speed). Its keyboard: ←/→ step, Space play/pause
  when the stage has focus. Under reduced motion, Play still advances on its timer (that is the learner's own action), but
  the transitions between steps are instant.
- States: **loading** (trace computing: "Running on this input…" inside the stage frame, at the same height); **refused input**
  (the existing refusal `StateMessage` inside the frame); **truncated** (a banner above the player: "Stopped after 20,000
  steps. No answer is claimed."); **disagree** (the existing defect message, in danger).
- The footnote "Every step was recorded as it ran…" stays as one line under the frame.

*Submissions tab.* A local list, newest first: time (relative + absolute in a tooltip), language, verdict (Accepted / Wrong
answer / Error / Time limit), tests passed "38 / 43", and a "Load this code" button. It's a table with columns
`[when 9rem][lang 6rem][verdict 1fr][tests 6rem, right][action auto]`. It's stored in a new bank field
`submissions: Record<id, Array<{at, lang, verdict, passed, total, code}>>`, capped at 20 per problem and 200 overall.
The oldest entries drop first, and the tab says so. Empty state: "No submissions yet. Submit runs every sample and 40 hidden tests."
Error state: storage refused ("This browser didn't keep it").

*Notes & revision tab.* A textarea (16px, autosaved, debounced 400ms, with a "Saved in this browser" / "Not saved, storage
refused" status), the star toggle, the revision schedule (the existing `scheduleRevision`: "Reviewed, schedule the next one",
next due date and "Remove"), and "Mark done". This is the same data the list row's Notes icon and star use.

**Right pane, IDE.** This is the existing `IdeWorkspace` + `CodeEditor`, restyled, not rewritten.
- Header row (44px): file tabs (`role=tablist`, × closes with the existing confirm) and `+` (only where the studio allows several
  files: LLD yes, DSA no, SQL no). On the right: the language `Select` (JavaScript, C++, and Java only when `available`; when it's
  not available, Java is listed as disabled with its reason from `languages.ts`), then fullscreen (⤢, which toggles the right pane to fill
  the page; Escape exits).
- **Run** runs the samples (the existing Playground run). **Simulate** runs the learner's code through the existing learner-trace
  path (`JudgePanel` op `trace`) on the Test case input, and opens the result **in the bottom panel's Simulation view, using the same
  stage component** as the Solution tab. When the language is C++ or Java, Simulate stays enabled, but its tooltip and the
  panel say: "Step-by-step tracing works for JavaScript only. Compiled C++ and Java aren't instrumented, so this was a
  plain run." Then it does a plain run. It never fakes steps. **Submit** = judge (samples + 40 hidden, shrinking to the
  smallest failing input). It writes a submission and, if everything passed, `recordPassed`.
- All three buttons show `loading` while busy and are mutually exclusive. A second press of the busy one cancels it,
  where the runner supports cancel. Otherwise it is disabled.

**Bottom test panel.** Collapsible (header 40px always visible, chevron, `aria-expanded`). Its height can be resized with a
horizontal separator that uses the same keyboard rules as the split divider (20–70% of the right pane).
Tabs: **Test case** (the problem's input fields, prefilled from example 1, editable, with per-field errors under the field)
| **Sample** (each sample as a row: pass/fail icon + word, input, expected, got) | **Hidden results** (counts only plus
the smallest failing input, expected vs got; hidden inputs are otherwise never shown). Above the tabs is the verdict
line: icon + word + "38 of 43 tests passed" + time. Expected vs got is a two-column grid, mono, with differing tokens
underlined (not only coloured). Console: the existing console lines, with the stream label in text-muted, and a clear button.
Simulation view: appears as a fourth tab, "Simulation", only after Simulate has run.

**Footer tools** (36px row under the editor, quiet icon buttons with text labels at ≥1280 and icon + tooltip below that):
- **Reset**: back to the starter, with confirm. This is the existing `drafts.reset()`.
- **Copy**: copies to the clipboard and announces "Copied" for 2s through a live region. On failure: "Copy blocked by the browser".
- **Format**: Prettier for JavaScript, and clang-format (WASM, MIT) for C++ and Java. Both are installed, as the owner confirmed. The
  formatter is **lazy-loaded on first press** (it must not enter the entry chunk; check the `check-budget` result). On a parse
  error it leaves the code untouched and says "Couldn't format: line 12 has a syntax error". For a language with no
  formatter, the button is hidden, not disabled.
- **Save**: there is no Save button, because drafts are already saved on every change. A button that only repeats that would be a
  dead control. In its place, a status text sits at the right end: "Draft kept in this browser" / "Not kept: storage is
  blocked. Copy your code before leaving" (from `drafts.saved`).
- **Fullscreen**: in the IDE header (see above).

**Keyboard shortcuts.** Ctrl/Cmd+Enter = Run. Ctrl/Cmd+' = Submit. Ctrl/Cmd+Shift+Enter = Simulate. Alt+1…4 = left tabs.
They are listed in a "Keyboard shortcuts" item in the problem bar's ⋯ menu, and as `aria-keyshortcuts` on the buttons. They work
while in the editor. The editor's Escape-then-Tab exit is kept.

**Focus order:** skip link → sidebar toggle → breadcrumbs → problem bar (back, title, star, done, prev, next, Run,
Simulate, Submit) → left tablist → left tab content → split divider → file tabs → + → language → fullscreen
→ editor → footer tools → test panel toggle → test tabs → test content. This is a DOM order that matches it; no
positive `tabindex`.

**Not-built problem.** Same frame, but the right pane is replaced by the existing empty `StateMessage` ("This problem is
catalogued, and has no workspace yet"), with the built neighbours listed. Run/Simulate/Submit are **not rendered**, rather than shown disabled.

## 2.4 Layouts

**1280**: as in §2.2. Left pane 42%, right pane 58%, test panel open at 35% of the right pane.

**768**
```
┌──────────────────────────────────────────────┐
│ ‹ Two Sum  ▮▯▯ Easy ☆  [Run][Sim][Submit] ⋯  │
├──────────────────┬┬──────────────────────────┤
│ [Problem][Sol…▾] ││ [solution.js][JS ▾] ⤢    │   left tabs overflow into a "More" tab
│ statement…       ││ editor                   │
│                  ││ ── Tests ▾ ──────────────│
│                  ││ verdict                  │
└──────────────────┴┴──────────────────────────┘
```
The left pane is capped at 40%, and the Solution stage stacks vertically inside it. "Open the simulation wide" makes the
Solution tab take the full width temporarily, with "Back to the split" to return.

**375**
```
┌───────────────────────────────┐
│ ‹  Two Sum           ☆   ⋯    │
│ ▮▯▯ Easy  ☐ Done              │
│ [ Problem ][ Code ]           │  primary switch, 44px segmented
├───────────────────────────────┤
│ (Problem) [Problem|Solution|  │  secondary tabs scroll horizontally
│  Submissions|Notes]           │
│ statement…                    │
│                               │
│ (Code) [JS ▾] [Format][Copy]  │
│ editor (full width)           │
├───────────────────────────────┤
│ [Run] [Simulate] [Submit]     │  sticky action bar, 52px, above the keyboard
│ ▴ Tests: 3 of 4 passed        │  tap → bottom sheet (70vh)
└───────────────────────────────┘
```
The bottom sheet has a drag handle and a Close button, and Escape closes it. Focus is trapped while it's open.

## 2.5 Data contract: one `ProblemLayout` for DSA, LLD, SD (and SQL in Part 3)

```ts
interface ProblemLayoutProps {
  header: { title: string; difficulty: ListItem['difficulty']; back: { label: string; route: string };
            prev?: string; next?: string; id: string; bankKey: string };
  problemTab: { statement: ReactNode; examples: Example[]; constraints: ReactNode[];
                hints: string[]; quiz: null | { inputs: ReadonlyArray<Raw>; answer: (raw: Raw) => string; show: (raw: Raw) => ReactNode } };
  solutionTab: null | { approaches: Array<{ key: 'brute'|'better'|'optimal'; name: string;
                listing: string; notes: LineNote[]; complexity: Complexity;
                simulate: (raw: Raw) => SimResult /* steps with line, vars, viz, explain */ }> };
  extraTabs?: Array<{ id: string; label: string; render: () => ReactNode }>;   // LLD: Class design; SD: Trace
  ide: { languages: LanguageId[]; multiFile: boolean; starter: (lang) => SourceFile[];
         run: Runner; simulate: null | ((code, raw) => Promise<SimResult | { plainRun: RunResult; reason: string }>);
         submit: Judge; formatter: 'prettier' | 'clang-format' | null per language };
  testPanel: { fields: Field[]; samples: Sample[]; hiddenCount: number };
}
```

| Studio | Problem tab | Solution tab + simulation | Right-hand tools | Simulate | Submit |
|---|---|---|---|---|---|
| **DSA** | `def.teaching`, `def.examples`, `def.limits`, hints; quiz from `def.oracle` | `def.approaches` + optimal; `traceApproach` / `traceAlgorithm` → `VizView` | IDE single file; JS + C++ (`foreignSupport`) + Java when enabled | JS: learner trace; C++/Java: plain run with the stated reason | `judge` (samples + 40 hidden, shrinking) |
| **LLD** | statement, requirements, clarifying questions, entities; examples = scripts; quiz = "what does this script print" from the reference run | the reference classes as the listing; simulation = the "watching run" (`Observation`) stepping through the script's calls with the object picture; **extra tab "Class design"** (ClassDiagram, relationships, trade-offs) | IDE **multi-file** (+); JS and C++ runners | JS: watching run on the learner's code; C++: plain run with the reason | `judgeScenarios` over every script |
| **SD** | parts 1–8 (problem, scenario, requirements, I/O, concepts, intuition, algorithm, pseudocode); quiz from the reference run | the reference solution; simulation = the existing step-by-step trace (part 11); **extra tab "Cases & failure scenarios"** | IDE single file, JS | the trace on the learner's code where the engine supports it; otherwise a plain run with the reason | the cases (part 12) |

Interview prompts (SD) keep their own canvas page. They are not problems with a judge.

---

# Part 3: SQL Studio in the same layout

The owner's screenshot (DESIGN-BACKLOG §1) showed: no visible task, three cramped columns, a plain textarea, misaligned buttons,
jargon, a noisy schema panel and wordy empty states. The fix is the Part 2 frame, with SQL's own tools.

## 3.1 Direction (only the differences from Part 2)

```
CONCEPT        Same desk. The bench is a SQL editor that knows the tables.
HERO           The Task card at the top of the left pane: what to do now, in one or two sentences.
THE ONE THING  The execution spine (01 §6), now the Solution tab's simulation and Simulate's output.
               It keeps its lacuna break. That is still the one bold element in SQL Studio.
```

## 3.2 Left tabs

- **Task**: a card (surface, `--r-lg`, 1px border) with the heading "Your task" and the exercise statement (≤ 2 sentences in
  `--t-20` 500). Under it: "Tables used" as chips that open the schema drawer scrolled to that table; "Expected output" (the first 5
  rows of the expected result, as a real table, with "n rows in total"); hints as a ladder. Then the same quiz pattern as DSA
  ("How many rows will this return?"), whose answer is computed by running the reference query on PGlite.
- **Lesson**: the current lesson text, rewritten for scanning. Paragraphs of ≤ 4 sentences, measure 54ch (about 66 characters),
  `<h3>`/`<h4>` headings, key terms in `<strong>` (not colour), and each example as a code block with a **"Try it"**
  button that loads it into the editor (it doesn't run it by itself).
- **Solution**: approaches if there are several (for example "Subquery" / "Join"). Each has its query, a line-by-line explanation and
  the **execution spine** as the simulation: the stages in execution order, row-count bars, the provenance mark for each stage,
  and the lacuna break for steps the engine didn't take. The Player drives the spine stage by stage, and the plan node for the
  current stage is highlighted.
- **Submissions**: same as DSA (verdict = "Matches on every dataset" / "Different rows" / "Error").
- **Notes**: same as DSA.

## 3.3 Right pane

- The **editor is CodeMirror 6** with `@codemirror/lang-sql`. This is a **new dependency**: it isn't installed today (only cpp and
  javascript language packages are). It's pinned like the others, MIT-licensed, and maintained by the CodeMirror project. It's
  lazy-loaded with the SQL studio chunk, and the budget is measured after adding it. Completion is fed from the loaded schema: table names,
  then columns of the tables in `FROM`/`JOIN`. Line numbers, SQL highlighting with the existing `--c-code-*` tokens, 16px.
- Toolbar: **Run** (results only), **Simulate** (run + spine, opens the Plan/Spine view), **Submit** (compare with the expected
  result on every dataset). Same shortcuts as DSA.
- **Bottom panel tabs: Results | Expected | Plan | Console.** Results: a table with a sticky header, row count, and a "first 200 rows
  shown of n" note. Expected: the expected rows. Differences from Results are marked by a column on the row ("missing" /
  "extra"), never by colour alone. Plan: the spine (after Simulate) and the raw plan text in a disclosure. Console: engine
  messages. The error state keeps the plain voice from 01 §8 ("`salry` isn't a column in `employees`…").
- Empty result: "The query ran and returned no rows." One sentence, nothing more.
- Footer: Reset, Copy, Format (no SQL formatter is installed, so **Format is hidden for SQL**), and the draft status. Export
  and "Keep in my browser" move into the ⋯ menu. The privacy line sits once, at the footer's right ("Your work stays in this browser").

## 3.4 Schema drawer

It opens from a "Schema" button in the IDE header (and from table chips). It's a right-side drawer over the IDE at ≥768 (24rem),
and a bottom sheet at 375. Each table is a collapsible block:

```
employees                                   5,000 rows
  id          integer     primary key
  name        text        not null
  salary      integer     not null
  dept_id     integer     → departments.id
```
The grid is `[name 1fr][type 7rem][constraints 1fr]`. Names are in mono 14px (these are machine identifiers). Types are mono 14px in
text-secondary. Constraints are sans 14px in text-secondary, written out in full, and always shown (never faint). The row count is
14px text-muted, right-aligned in the table's header row and **not** large. Search filters tables and columns.

## 3.5 Plain labels (replace the jargon in the learner UI)

| Now | Becomes |
|---|---|
| "Provenance key" (header button) | "How we know" |
| "curated" (mark word) | "Written by a person" |
| "real" / "derived" / "modelled" | "From the engine" / "Worked out from the engine" / "Our model" (the marks' shapes stay) |
| "Refused" | "Not shown: the engine skipped this step" |
| "Exercises settled" | "Exercises done" |
| "0/42 exercises across the studio" | "0 of 42 exercises done" |

The internal type names (`real`, `derived`…) don't change, and neither does the provenance lint. Only the displayed words change.
Update the key dialog's titles to match.

## 3.6 SQL layouts

1280: Part 2's frame. Left Task 40%, right editor, bottom panel 40%, schema drawer closed. 768: the same as Part 2's 768.
375: Part 2's 375, with Problem | Code, where Code holds the editor, the sticky Run/Simulate/Submit bar and a bottom sheet with
Results/Expected/Plan/Console. Schema is a button in the Code view's header.

---

# Part 4: Audit checklist for every screen (DESIGN-BACKLOG §2)

Run it on: home/studio index, Sheet, the 5 banks, the DSA/LLD/SD/SQL problem pages, the SQL lesson, interview prompts, the SD canvas,
the LLD editor, Progress, the Project Lab and Settings/theme. Check each at **375 / 768 / 1280 × light / dark** in a real
browser, and record pass / fail / **unverified** per line. Log each fixed screen in STATUS under "## [A] UI redesign".

1. **What do I do here?** Within 2 seconds, one primary action or task is visible above the fold at 1280 and 375.
2. **Shell:** the sidebar and breadcrumbs are present and correct. The active item matches the page. The drawer works at 375 (open, trap,
   Escape, focus returns).
3. **Type scale:** only 12/14/16/20/26/34. Body and inputs are ≥16. One `<h1>`, with no skipped heading levels.
4. **Spacing:** only `--s-*` values (`lint-tokens` passes). Page blocks have a `--s-6` gap. Rows are ≥44px.
5. **Alignment:** list rows use `--list-cols`. Counts are right-aligned with tabular figures. Chips line up in a column. Buttons in a
   group share a baseline and height. Nothing is centred except empty states.
6. **Colour and contrast:** `check-contrast` passes, including the new tokens. Muted text is never on hover in dark mode. No meaning
   relies on colour alone.
7. **Plain labels:** none of "settled", "provenance key", "curated", "lacuna" or internal ids in visible text (Part 3.5).
8. **Honesty:** no control for a capability that doesn't exist (Java, formatter, solution, workspace). Each absence says why.
9. **States:** default, hover, focus-visible, active, disabled, loading, empty, error. Each one is triggered and seen.
10. **Keyboard:** full task without a mouse. The focus order matches §2.3. The split and panel separators work with arrows.
    Shortcuts work.
11. **Motion:** only the motions listed in §1.6 and §2.1. Reduced motion has been checked.
12. **Responsive:** no horizontal scroll at 320. 768 is designed, not just squeezed. Tap targets are ≥44.
13. **Performance:** entry chunk within the `check-budget` limit. Expand-all on the DSA bank stays responsive (measure it). Formatter and
    SQL language are lazy-loaded.
14. **Console:** no errors or warnings on load or interaction.
15. **Nothing lost:** every feature on the old screen is still reachable (resume, revision, export, source credit,
    status ladder, flags).

---

# Part 5: Build order

1. **Tokens**: add the 7 tokens from §1.3, extend `check-contrast.mjs` with every pair in the table, and run `npm run check`.
2. **`Icon.tsx`** in `@odyssey/ui` (the named glyphs in §1.8), and extend `Progress` with `tone/size/pattern`.
3. **`bankStore`**: add `notes` and `submissions` as optional fields, with decoder tests for old data that lacks them.
4. **Shell**: `AppSidebar` (expanded, collapsed, drawer) and `Breadcrumbs`, replacing the rail and header crumbs. Keep the theme selector.
5. **List components** in `app/lists/`: `ProgressCard`, `ListToolbar` (+ filter popover, more menu), `ListAccordion`, `ProblemRow`,
   and the roving-focus keyboard model. Test with a fixture adapter.
6. **Adapters + pages, in order**: Odyssey Sheet → DSA bank → SD → LLD → SQL (SQL last because of its mapped tiers and the AreaMap,
   which moves to the top of its page unchanged).
7. **ProblemLayout**: SplitPane, left tabs with URL deep-links, problem bar, test panel, footer tools, shortcuts. Port **DSA** first
   (Workspace → Solution stage, Playground/JudgePanel → IDE + test panel, ForeignPractice → language picker path).
8. **Formatters**: lazy Prettier (JS) and clang-format (C++/Java) behind Format. Check the budget.
9. **LLD** onto ProblemLayout (multi-file, Class design tab), then **SD** (Cases tab).
10. **SQL Studio**: add `@codemirror/lang-sql` (pinned, check-deps), the schema-aware completion, and the Task/Lesson/Solution tabs, with the
    spine as the simulation, the bottom panel, the schema drawer and the plain labels (§3.5, including the shell's key dialog).
11. **Audit**: Part 4 on every screen, in the browser, at 3 widths × 2 themes. Then an adversarial critic pass, fix, re-render.

---

# Part 6: Review against the brief

**Would a different but similar brief ("make our DSA list look like a popular sheet") have produced this?**

| Decision | Honest answer | Action |
|---|---|---|
| Sidebar, breadcrumbs, progress card, toolbar, two-level accordion | **Yes.** The owner asked for exactly this structure, by name | Kept. The brief's words win |
| Green/amber/red difficulty colours | **Yes, the default.** The first draft used them as fills with white text | **Revised:** they're now a graded *tier glyph + the source's own word*, with colour as reinforcement. The banks' real vocabularies (Basic/Core/Pro, Beginner…) are kept instead of relabelled to Easy/Medium/Hard. A generic brief would have relabelled them |
| Progress card with a big number and bars | **Yes, the default treatment** | **Revised:** added the coverage strip with the lacuna hatch, plus the "what counts" popover separating *ticked* from *passed*. Both come from Odyssey's honesty thesis, and no other product needs them |
| Icon set | The default would be to install an icon library | **Changed:** hand-drawn glyphs in the existing StudioIcon style, with no dependency, and language marks as wordmarks rather than copied logos |
| Language icons | The default shows every language on every row | **Changed:** a slot appears only where a real runner exists (`foreignSupport`, `languages.ts`). The slot stays fixed, so absence is visible without shifting the column |
| Split pane, Run/Submit, test panel | **Yes**, the owner asked for this layout | Kept. What is specific: Simulate on the learner's own code with a stated fallback, a quiz answer computed from the oracle, and no Save button because a duplicate one would be dead |
| SQL simulation | Would a generic brief invent a "visualizer"? Yes | **Not invented.** It reuses the existing execution spine and its lacuna break, so SQL's one bold element stays the same as in 01 |
| Mono for counts | This is a known tell (cluster 5) | **Removed** from the first draft. Counts are sans with tabular figures, and mono is kept for machine text only |

**What is still a default, on purpose:** the overall list layout. The owner asked for a familiar structure, so learners
coming from other sheets know where everything is at once. The design work is in the alignment discipline, the honesty
markers and the restraint. The structure itself is borrowed.

**Not visually verified.** This is a direction document. No code was changed and nothing was rendered.
