# DSA source dataset

`dsa-sources.jsonl` has one JSON object per line: the 1,520 catalogue records (1,481 problems),
plus 73 rows `x001`–`x073` flagged `added-from-TUF-check` (see below), 1,593 lines in all. It records **facts only** about where each problem in the owner's
DSA list (the Striver A2Z and TakeUForward PDFs, see `../source/`) is published for free. No
statement, example or editorial text from any site is copied. Odyssey writes its own problem text
later, and credits these links.

The file is not imported by the app. It is the working list that the problem-bank builders build from.

## Fields

| Field | Meaning |
|---|---|
| `id`, `title`, `kind`, `topic`, `a2z[]`, `tufRow`, `difficulty` | Copied from `../catalogue.generated.ts`. `difficulty` is the checklist's label (Basic/Core/Pro). |
| `duplicateOf[]`, `catalogueFlags[]` | The catalogue's own duplicate and flag notes. |
| `status` | `verified`: at least one **free** page with an **exact** title match was found (and, where `basis` says so, opened). `partial`: a similar problem was found, but there is no exact free match. `not-found`: nothing found yet. `not-checked`: not searched yet. `not-applicable`: theory, bundle or heading rows. |
| `leetcode` | `{id, title, url, difficulty, paidOnly}` when the same-titled LeetCode problem exists. |
| `access` | `free` or `locked`, as LeetCode reports it (only set when there is a LeetCode match). |
| `best` | `{url, site, basis}`: the best free source, chosen in this order: TUF article, free LeetCode page, doocs for LeetCode-locked problems, then GFG. |
| `platforms[]` | `{site, url, difficulty_there, match: exact\|similar, free, basis}`: every platform found. |
| `learning[]` | `{kind: article\|visualisation\|video, url}`: links only. |
| `facts` | `{technique[], io, constraints[], edgeCases, complexity, basis}`. Short facts needed to build the problem later, produced **by rule**, never copied (see below). |
| `facts.io` | One line: `Input: <type> <name>, … Output: <type>.` (or `Design a class X. Operations: …`). Built from the Java function signature on the TUF page, else the doocs Java solution, else the GfG Java stub. Types and names only. `not stated` when none was opened. |
| `facts.edgeCases` | Short list derived by fixed rules from the stated numeric constraints and the input types (smallest size, empty input, negatives, 32-bit overflow risk, large n, guaranteed single answer, distinct values, single-node tree or list, disconnected graph). `not stated` when there are no usable constraints. |
| `facts.complexity` | `{brute, optimal, better?, basis}`, each `{time, space}` as Big-O tokens or `not stated`. Sources, in order: the TUF article's Brute/Better/Optimal approach headings, then doocs "Solution 1" complexity line, then the GfG "Expected Time Complexity" line. Nothing is inferred: a missing value stays `not stated`. |
| `checkFlags` | `needs-login-check` when a TUF page returned no problem title (none so far). `chrome-check` on rows that end `partial` or `not-found`, for the owner's logged-in Chrome pass. |
| `note` | Anything uncertain, in plain words. |
| `checked` | The date the row was last checked (YYYY-MM-DD). |

## How rows were filled

1. **Seed.** Every catalogue record was copied in with `status: not-checked`.
2. **LeetCode index.** Titles were matched, normalised and exactly, against the MIT-licensed
   index `kaysss/leetcode-problem-set` on Hugging Face (`data.csv`, retrieved 2026-12-07). This
   gave 601 exact title matches. LeetCode's own API refused automated access (Cloudflare), so it
   was not used.
3. **doocs pages.** For each LeetCode match, `https://leetcode.doocs.org/en/lc/<id>/` was
   fetched at about one page per 2.5 s, with a pause every 50 pages. The page title was checked
   against the LeetCode number and title, and the constraint lines and solution-technique
   headings were recorded as facts. doocs is CC BY-SA 4.0. Nothing from it is copied into Odyssey
   beyond these facts and the link.
4. **TUF.** The live A2Z sheet (syllabus tree) and the TUF sitemap (1,551 practice pages, 536 DSA articles). Practice pages were opened at about one every 3–4 s to check the title and record the constraints and starter signature. A2Z articles were opened for the complexity headings.
5. **GfG.** The Practice list API (2,880 problems), then the problem API for each title match (title, tags, constraints, Java stub, article link).
6. **Other free lists.** CSES, the Codeforces API, AtCoder Problems, the HackerRank challenge API (1,127 challenges across 7 tracks; the regex and fp tracks returned HTTP 500) and the Code360 sitemap (3,368 problem URLs). Matches from these are recorded as `similar`: same title, statement not compared.
7. **Blocked or no free list (logged, skipped).** LeetCode's own API (Cloudflare 403), SPOJ (HTTP 403), InterviewBit (sitemap HTTP 500), HackerEarth (no practice list in its sitemap), CodeChef (the list API works, but its titles rarely match).
8. **Web search** for rows still unresolved after the above.

## Hand-off

Collection is complete (2026-12-07): 1,548 rows are `verified` and 45 are `not-applicable`. No row
is `partial` or `not-found`, so no row needs the owner's Chrome pass. An optional spot check: the 16
rows whose TUF page slug differs from the title only by spelling (basis "judged by hand"). Building
resumes from `verified` rows, with the Odyssey Sheet order first.

## Odyssey Sheet (`odyssey-sheet.json`)

> Odyssey Sheet — sequence based on Striver's A2Z DSA Sheet by takeUforward
> (https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/); problem statements are Odyssey's own.

The order, steps, sections and choice of items are Striver's work. The credit is kept in the file
and must be shown wherever the sheet is shown. It is named and linked, never hidden.

- **Source**: the live sheet at `takeuforward.org/prep-hub/strivers-a2z-dsa-sheet` (the old URL
  redirects there), read on 2026-12-07 from the page's own syllabus tree.
- **Contents**: 495 positions in the live order, across 20 steps: 453 problems and 42 learning
  items. "Basic Hashing" appears twice on the sheet, so 494 are unique. The 16 step contests are
  listed in `contestsOmitted` and not included as items.
- **Per item**: `position`, `step`, `section`, `title`, `tufSlug`, `kind` (problem/learning),
  `tufDifficulty`, `tufPremium`, `catalogueIds`, `status` (from `dsa-sources.jsonl`), `access`,
  and `links` (`tuf`, `tufArticle`, `video`, `leetcodeFromSheet`, `leetcode`, `doocs`, `gfg`, each
  only when known).
- **Frozen**: this is the A2Z baseline (`frozen: true`). Change it only by re-reading the live
  sheet and logging the difference in `E:\odyssey-status\STATUS.md` under [B].
- The 22 "Pattern N" items are catalogue rows t0896… that had no `a2z` field in the PDF export.
  They are linked here by exact title, and the sheet slug is `pattern-N`.
- Row `x001` ("Theory with examples") was added to `dsa-sources.jsonl` by the TUF completeness
  check. It is on the live sheet but not in the owner's PDF export.

## TUF completeness check (2026-12-07)

- The live A2Z sheet was compared with the catalogue: 1 item was missing, the lesson "Theory with
  examples" (`x001`).
- All 1,551 TUF practice pages in the sitemap were compared with the catalogue. The ones no row
  linked were opened: every problem page is already a row, and the other 75 pages are company
  question lists.
- The 536 TUF DSA articles: every article not yet linked to a row was opened and its practice
  links read.
  - 127 articles map to existing rows and were added as learning links.
  - 72 explain a named problem that is not in the owner's PDF list (mostly well-known LeetCode
    problems such as "Product of Array Except Self"). These became rows `x002`–`x073`, flagged
    `added-from-TUF-check`, with the TUF article as their TUF source.
  - 124 teach a concept or a beginner exercise. They are listed, title and URL only, in
    `tuf-articles-unlisted.json` and are not rows.
