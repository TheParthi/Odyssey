# DSA problem bank — coverage and verification report, 2026-12-07

This is the report for workstream 1 of the queue in `26-work-queue-and-ledger.md`. It covers what
is built, what was checked and what remains, from the two uploaded PDFs (Striver A2Z sheet,
TakeUForward problem list). Every number below was computed from the repository on 2026-12-07,
not estimated. Nothing has been committed, pushed or tagged.

## 1. Catalogue (brief §1)

| Measure | Value |
|---|---|
| TUF rows extracted | 1,476 (Basic 299 / Core 861 / Pro 316, matching the PDF) |
| A2Z entries extracted | 474 of the 495 the PDF declares (the 21-entry gap is in the PDF's own text layer, see `catalogue.test.ts`) |
| Canonical records after merging the two lists | 1,520 |
| Record kinds | problem 1,481 · theory 35 · bundle 3 · heading 1 |
| Topics | 36 |
| Source-verified records (an official statement link checked by a person) | **0 of 1,520** |

Every record keeps its names, numbering, difficulty labels and positions as printed in the
sources. Records that could not be matched carry flags (`title-number-differs`, possible
duplicates and so on) instead of guesses. No problem statement from either source was copied; no
URL was invented.

## 2. Algorithms that really run (brief §4–§7)

21 problems have a working trace: the learner's own input is parsed, validated, executed by the
engine, recorded step by step, drawn, and checked against an independent brute-force answer.

| Family (catalogue's suggestion) | Records | Running | Which |
|---|---|---|---|
| dp | 169 | 2 | Climbing stairs, Longest common subsequence |
| array | 167 | 2 | Two Sum, Kadane's Algorithm |
| math | 134 | 1 | Print all primes till N (sieve) |
| tree | 131 | 1 | Level order traversal |
| graph | 115 | 3 | Number of islands, Dijkstra, Disjoint set |
| string | 106 | 1 | KMP / LPS array |
| hashing | 104 | 0 | — (Two Sum uses a hash map but is filed under array) |
| search-sort | 85 | 2 | Search X in sorted array, Insertion sort |
| unassigned | 85 | 0 | — |
| greedy | 83 | 1 | N meetings in one room |
| recursion | 75 | 1 | Subsets I |
| linked-list | 68 | 1 | Reverse a linked list |
| stack-queue | 68 | 1 | Next greater element |
| bits | 48 | 1 | Single Number I |
| heap | 38 | 1 | Implement min heap |
| trie | 16 | 1 | Trie implementation and operations |
| range-tree | 15 | 1 | Hotel Queries (segment tree) |
| two-pointer | 13 | 1 | Max consecutive ones III |
| **Total** | **1,520** | **21** | |

The other 1,499 records are **catalogued only**: searchable, filterable, bookmarkable and
trackable, and their page says plainly that no workspace exists yet. No empty section is shown as
content.

### Statements written by Odyssey, not checked against a source

Six titles were interpreted, because the PDFs give a title only. The statement on each page is
Odyssey's own wording and is labelled unverified: Subsets I (taken as the power set), Hotel Queries,
N meetings in one room (strict "start after end" rule), KMP (the LPS array only), Single Number I,
Trie operations. A human must check each against its source before it is marked source-verified.

## 3. Verification

| Check | Result |
|---|---|
| Algorithm conformance (`algo.conformance.test.ts`) | 148 tests pass: every example plus 150 generated inputs per algorithm agree across trace, JavaScript listing and oracle; runs are deterministic; every step points at an explained line; every explained line is reached |
| `npm run check` (typecheck, lints, unit tests) | green, 895 tests (722 before this workstream) |
| Bank e2e (`e2e/dsa-bank.spec.ts`) | 84 / 84 across mobile-375, tablet-768, desktop-1280 |
| Full e2e regression, all six studios | 991 passed, 0 failed, 14 skipped by design (viewport-only tests), 1,005 slots, 9.7 min |
| Build | initial JS 74.7 KiB of the 180 KiB budget; the bank is a separate on-demand chunk (137.5 KiB gzip, almost all catalogue) |
| Visual inspection in a browser | done for Dijkstra, heap, trie, segment tree, subsets, DSU, islands, linked list. Intervals, stack, bits, sieve, text and window were checked only through the DOM (render, no overflow, no console errors) |

"Visualization verified" in the app means: it renders the real run, steps both ways, and agrees
with the brute force. It does **not** mean an educator has judged that the picture teaches well.
`status.test.ts` keeps the app's list of browser-verified problems equal to what the e2e file
actually drives, and keeps "source-verified" and "released" false for every problem.

## 4. Honest limits

- **Only JavaScript runs.** The playground runs the learner's JavaScript in a worker with a
  3-second stop. Java, Python, C and C++ are not executable yet; that is workstream 4 (the IDE
  platform brief).
- **No 3D.** None of the 21 pictures is clearer in 3D; arrays, trees, grids and graphs read better
  flat. The brief allows 3D only where it helps, so none was added.
- **No lesson is reviewed.** All 21 are at "implemented, browser-verified"; "reviewed" needs a
  human.
- **Copyright of the compilation** (using the two sheets' ordering and selection) is an owner
  decision, recorded in the ledger as open.

## 5. Remaining work by topic (problems only, running / total)

| Topic | Running / total | Next family work |
|---|---|---|
| Dynamic Programming | 2 / 168 | 1-D and 2-D table viz exist; add knapsack, LIS, partition, DP on strings/grids |
| Arrays | 3 / 146 | array + window viz exist; prefix sums, rotation, matrix problems |
| Mathematics | 1 / 134 | number-theory viz beyond the sieve (gcd, modular power, factorisation) |
| Graphs | 3 / 113 | graph + grid + DSU viz exist; topological sort, MST, bridges, flows |
| Strings | 1 / 110 | text viz exists; Z-function, hashing, palindromes |
| Hashing | 0 / 87 | needs a hash-table bucket view |
| Greedy Algorithms | 1 / 83 | intervals viz exists |
| Recursion & Backtracking | 1 / 74 | call-tree viz exists; N-queens, permutations, sudoku need a board view |
| Binary Search | 1 / 72 | binary search on the answer |
| Binary Trees | 1 / 69 | traversals, views, LCA on the tree viz |
| Stack & Queues | 1 / 67 | stack viz exists; queue, deque, monotonic queue |
| Linked List | 1 / 61 (+4 under "Linked-List") | list viz exists; cycles, merge, copy with random pointer |
| Programming Fundamentals | 0 / 55 | mostly single-function exercises; a plain trace view suffices |
| Bit Manipulation | 1 / 47 | bits viz exists |
| Heaps | 1 / 37 | heap viz exists; k-way merge, median stream |
| General & N-ary Trees | 0 / 32 | generalise the tree viz to n children |
| Binary Search Trees | 0 / 28 | the older `dsa-ref@1` BST engine can be bridged to the trace contract |
| Pattern Printing | 0 / 22 | needs a character-grid output view |
| Sorting | 1 / 18 | merge, quick, heap sort on the array viz |
| Ordered Sets & Maps | 0 / 16 | needs a balanced-tree or sorted-map view |
| Tries | 1 / 15 | trie viz exists |
| Range Data Structures | 1 / 15 | segment-tree viz exists; Fenwick tree, lazy propagation |
| Single-row topics (8, including one "Not shown in export") | 0 / 8 | one each; group with their nearest family |

Source research (§2) has not started: 0 of 1,520 statements checked against an official page.
