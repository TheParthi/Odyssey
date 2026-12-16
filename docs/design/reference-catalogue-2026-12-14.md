# Reference catalogue — home, dashboard and shell (2026-12-14)

Ordered by the owner before the design was settled. Principles only: no asset, copy, logo or
layout is taken from any site below, and no brand name appears in the product.

## How each site was actually seen (read this first)

Every page below was read as **extracted text and structure** (a fetch tool that returns the
page's words and headings). **None was seen as pixels**, so nothing here is a claim about a
colour, a font or a spacing value on those sites. Where a page returned nothing useful, it says so.

| Could not be seen | Why | What was used instead |
|---|---|---|
| LeetCode problem list | HTTP 403 to the fetch tool | Secondhand search snippets only; marked as such |
| NeetCode roadmap / practice | Page is drawn by script; fetch returned the title only | One search snippet of its per-topic counts |
| freeCodeCamp `/learn` | Fetch returned an empty body | An old announcement found by search |
| Brilliant courses | Fetch returned the title only | Its own help page on streaks, via search |
| GeeksforGeeks problem page | Returned an error page | Its Explore list (text) and the owner's own description of the dark theme |
| GeeksforGeeks dark theme | Not visible in text | **The owner's description**: neutral black, green on the buttons |

---

## A. Coding practice and learning products

### 1. AlgoMaster — home and the "DSA patterns" practice list (text seen)
- Seen: a top bar of Learn / Practice / Interview; a "Start with" row offering three entry points;
  course cards (thumbnail, title, one line, a "Free" tag); practice lists as rows **with problem
  counts**; on the list, "0 of 300 solved", then Easy 0/48, Medium 0/196, Hard 0/56; every pattern
  heading carries "0 / 8"; subgroups carry their own count.
- Taken: (1) progress is a **count of a known total** at every level (overall, group, subgroup),
  never a bare percentage; (2) a new learner is offered a short, explicit place to start before the
  catalogue; (3) every way in states its size.
- Not taken: photo thumbnails, the "loved by N engineers" proof line, the upgrade button as the
  primary action, external-site link columns.

### 2. GeeksforGeeks — Explore problem list (text seen; dark theme from the owner)
- Seen: header Courses / Tutorials / Practice / Jobs; shortcut buttons to tracks; "All Problems"
  with its total (2562); controls Topic, Difficulty, Company, Sort; columns Status, Problem,
  Companies, Submissions, Accuracy; topics listed with counts.
- Taken: (1) neutral black ground with green kept for the action (owner's stated preference,
  already in `tokens.css`); (2) a list announces its total; (3) status is the first column, so a
  learner scans what is done before reading titles.
- Not taken: the promo banner, company columns, anything about other learners' accuracy (Odyssey
  has no server and no such figure).

### 3. LeetCode — profile and problem list (NOT seen; secondhand)
- Reported by third parties: solved counts split Easy / Medium / Hard against totals; a yearly
  submission calendar.
- Taken, as a category convention only: a **day-by-day activity calendar** and a solved-of-total
  split. Odyssey can draw the calendar honestly because every stored attempt has a timestamp.
- Not taken: rankings, badges, acceptance rates, anything comparative.

### 4. NeetCode — practice (NOT seen beyond one snippet)
- Snippet: per-topic "Easy 0/4, Med 0/12, Hard 0/4".
- Taken: the count sits **beside the thing it counts**, on the same row.
- Not taken: nothing else could be observed.

### 5. HackerRank — SQL domain list (text seen)
- Seen: breadcrumb Prepare > SQL; each challenge is one clickable card: title, "Easy, SQL (Basic)",
  max score, success rate, a Solve button; filters by status, skill, difficulty, subdomain.
- Taken: (1) one row is one destination; (2) difficulty is a word, not only a colour.
- Not taken: points, success rate, a button on every row (Odyssey's rows are the link themselves).

### 6. Codecademy — dashboard announcement (text seen)
- Seen: the dashboard was rebuilt as a **home base** that puts in-progress courses first (a
  "Today" view), past courses behind a second tab, and a starter kit for new users.
- Taken: (1) a returning learner sees **what they were in the middle of** before anything else;
  (2) a new learner gets a different first block, not an empty version of the returning one.
- Not taken: badges in the header, a "new and noteworthy" feed.

### 7. Exercism — tracks index and one track page (text seen)
- Seen: "146 exercises", "17 concepts" stated in the track header; one primary button ("Join");
  exercise cards of icon, title, one line and a chevron, the whole card a link.
- Taken: (1) a track tile is **icon, name, one line, its counts, a chevron**, all one link;
  (2) one primary button per page, everything else a text link.
- Not taken: contributor avatars, the six-card "key features" grid (the three-card feature grid
  is a generic tell).

### 8. boot.dev — landing page (text seen; dashboard not visible)
- Seen: course cards stating lesson counts (179, 188); one call to action repeated; "XP earned".
- Taken: a course states how many lessons it has.
- Not taken: XP, game framing, an all-caps call to action. Odyssey presents a streak as a plain
  fact, never a reward (already the rule in `attempts.ts`).

### 9. Frontend Mentor — challenge list (text seen)
- Seen: search, Filter, a sort menu and "Showing 134 of 134"; each card is a single link with
  title, technology tags, a difficulty word and two lines of description.
- Taken: the whole card is the link; difficulty as a word.
- Not taken: thumbnails, access-tier labels, the upgrade panel above the list.

### 10. freeCodeCamp, 11. Brilliant (NOT seen)
- freeCodeCamp (old announcement): sign-in lands on progress statistics. Brilliant (help page):
  the streak count lives on the home page, with a stated rule for what counts as a day.
- Taken: a streak is shown **with its rule in plain words** ("days in a row with an attempt").
- Not taken: streak-saving mechanics, quotes, anything that pressures.

## B. Dark product interfaces known for craft

### 12. Linear — "How we redesigned the Linear UI" (text seen)
- Seen: chrome noise reduced in sidebar, tabs and headers while **navigation density and
  hierarchy went up**; labels, icons and buttons aligned on both axes; surfaces layered by
  elevation; the accent limited for a neutral appearance; a display cut for headings only.
- Taken: (1) a tighter, quieter sidebar with a clear order of importance; (2) one icon column and
  one text column, aligned through every group; (3) the header carries only what the page needs.
- Not taken: the typeface, the three-variable theme generator.

### 13. Vercel Geist — colour documentation (text seen)
- Seen: two background levels, the second "sparingly"; a ten-step grey where steps are **jobs**:
  component background, hover, active, three border strengths, secondary text, primary text.
  "Draw each border once."
- Taken: (1) Odyssey's surfaces get jobs: page, data well, raised action, hover; (2) one edge per
  object: a background change **or** a hairline, not both; (3) hover is the next surface step.
- Not taken: the scale itself (Odyssey's tokens are fixed).

### 14. GitHub Primer — colour usage, navigation, contribution calendar docs (text seen)
- Seen: default and muted backgrounds; **green is the role for primary buttons and success**,
  a separate accent for selection; sidebars stay visible on wide screens and give way to a
  back link or menu on narrow ones; the calendar is one square per day under a line stating the
  total for the period.
- Taken: (1) green means "act" and "passed", nothing else; (2) the activity calendar always has
  its total in words above it, so the grid is never the only carrier; (3) the sidebar becomes a
  drawer below 768.
- Not taken: selecting a range on the calendar, the year picker.

### 15. Supabase design system — colour usage (text seen)
- Seen: app background, then surface 100 / 200 / 300 for nesting; the brand green **restricted**
  to branded surfaces and the primary button; accent colours "sparingly".
- Taken: nesting is expressed by the next surface step; green is rationed.
- Not taken: token names.

### 16. Stripe docs home, 17. Raycast manual (text seen)
- Seen: "Start here" (a short list of first steps), then "Browse by product" (grouped plain
  links); Raycast groups its sidebar under short labels and shows the search shortcut.
- Taken: the home page order **start, then browse**; short group labels in the sidebar.
- Not taken: Stripe's product grouping, Raycast's command bar.

---

## What Odyssey does — the synthesis

### The eight principles that changed the design
1. **In-progress work first** (6, 3). The home page opens on the one thing the learner was
   doing, with one green button. A new learner gets a different block: one first step.
2. **Counts of a known total, beside the thing counted** (1, 4, 7, 8). Every studio tile states
   its lessons and problems, and what the learner has done of them.
3. **The whole tile is the link** (7, 9, 5). No per-row "Open" button, so no row of six buttons.
4. **Green is rationed** (2, 14, 15). The primary button, a passed mark, a filled progress bar
   and the activity squares. A studio keeps only a small icon tile in its own colour.
5. **Surfaces have jobs; one edge per object** (13, 12, 15). Page `--c-bg`; data wells
   `--c-surface` with no border; the one block to act on `--c-surface-raised` with a shadow;
   hover is the next step up. Hairlines only inside a well, between rows.
6. **A denser, quieter sidebar with an order** (12, 14, 17). The learner's own places first
   (Home, Progress, Revision), then Studios, then Practice; settings at the foot. 36px rows with
   a pointer, 44px on touch. One icon column, one text column.
7. **An activity calendar, with its total in words** (3, 14). One square per day for the last
   weeks, drawn only from stored attempt timestamps; the sentence above it carries the same
   facts, so colour is never alone.
8. **Start, then browse** (16, 1). Page order: what to do now, then the six studios, then other
   ways to practise.

### Where Odyssey deliberately differs from all of them
- **No comparison and no reward.** No rank, XP, badge, acceptance rate or "N learners" line:
  there is no server, so any such number would be invented. A streak is a plain count with its rule.
- **Two kinds of "done" stay apart.** The dashboard draws "checked by Odyssey" solid and
  "marked by you" hatched in one bar. None of the references separates evidence from self-report.
- **No thumbnails or illustration.** The studios are told apart by a drawn icon and a count.

### Home (`#/`)
```
one line: what Odyssey is                                     (14, secondary)
┌ RAISED ─────────────────────────────────┐ ┌ well ─────────────────────┐
│ Continue where you left off             │ │ Your progress             │
│ <real title>                    26 / 34 │ │ 4 passed   2 due   3 days │
│ studio · last attempt, verdict          │ │ activity, last 12 weeks   │
│ [Continue]   Open the list              │ │ ▪▪▫▪▫▫▪ …                 │
└─────────────────────────────────────────┘ └───────────────────────────┘
Studios                                                              (20)
[tile][tile][tile]     icon · name · one line · counts · your progress
[tile][tile][tile]
More ways to practise: sheet · interview prompts · revision · project lab
```
New learner: the raised block says "Solve your first problem" with one button; the right well
says where work is kept instead of showing zeros. 375: one column, the raised block first.
1840: the column is capped at 72rem and centred in the space beside the sidebar.

### Dashboard (`#/progress`)
```
Where you are                                                       (26)
┌ well: lesson exercises ─────────────────┐ ┌ well: practice ───────────┐
│ 12 of 148 done                          │ │ activity calendar         │
│ ████▒▒░░░░  checked 9 · marked 3        │ │ streak · due · passed     │
└─────────────────────────────────────────┘ └───────────────────────────┘
Studios        rows in one well: icon · name · x of y lessons · bar · action
Practice record (the existing table and recent attempts)
Your data      export · delete          What is running (quiet)
```

### Navigation
Sidebar: brand mark in the action green; Home / Progress / Revision; Studios; Practice;
Settings, Credits and theme at the foot. Active item: neutral raised background, medium weight,
a 3px mark (green, or the studio's colour on a studio). Header: breadcrumb and the provenance
key only, on the page ground with no rule; on a problem page it is still the problem's own bar.

### Type and spacing
- Type: IBM Plex Sans throughout (unchanged). Ramp **26 page title / 20 section / 16 body and
  row titles / 14 supporting / 12 labels**; the hero title alone steps to 34 from 1280.
  Numbers use tabular figures; mono stays reserved for machine text.
- Spacing: `--s-12` between page sections on wide screens (`--s-8` on a phone), `--s-6` inside a
  block, `--s-3` between a heading and its content, `--s-2` between related lines.
- Radius: `--r-lg` for wells and the raised block, `--r-md` for controls and icon tiles.
