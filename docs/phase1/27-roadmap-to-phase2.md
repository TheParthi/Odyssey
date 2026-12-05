# Repository protection and the prioritised roadmap to a Phase 2 decision

| | |
|---|---|
| **Purpose** | §1 reports the repository's state and what protecting it requires. §2–§6 order every open item by what it unblocks per hour spent |
| **Git boundary** | **No Git state was changed and none will be.** No commit, no staging, no remote, no push, no branch change, no history rewrite. §1.4 gives the exact commands **for the owner to run** |
| **Authorisation boundary** | **Phase 2 is not authorised and is not requested here.** Nothing below designs, architects or implements the application |
| **Date** | 2026-12-04 |

---

## 1. Repository protection

### 1.1 Observed state

Read-only inspection, performed today:

| | |
|---|---|
| Repository | `E:\odyssey` |
| Branch | **`main`** |
| HEAD | **`a7bcada`** — *"Add Phase 0 product discovery for Odyssey"* |
| Commits after it | **None** |
| **Remotes** | **None configured.** `git remote -v` returns nothing |
| Tracked files | **15** — `README.md`, `docs/README.md`, 4 files in `docs/decisions/`, 9 in `docs/phase0/` |
| Tracked files modified | **None.** `git diff --stat HEAD` is empty |
| **Untracked files** | **64** — 59 Markdown, 5 PDF |
| **Untracked words** | **~143,700** across 59 Markdown files |
| Non-`.md`/`.pdf` files anywhere under `docs/` | **None.** `Q-9` repository hygiene intact |

### 1.2 Phase 0 and the approved baseline — preserved

| | |
|---|---|
| **Phase 0** | **Intact and unmodified.** All 9 `docs/phase0/` files are tracked at `a7bcada` and show no working-tree changes |
| **The commit** | **Unchanged.** No amend, no rebase, no reset, no history rewrite at any point in Phase 0.5 or Phase 1 |
| **The approved Phase 0.5 baseline** | **Preserved.** Doc 14's approved research scope was **not replaced** — execution results were added below an `[ADDED AFTER APPROVAL]` marker as Annexe A |
| **Spike code** | **Outside the repository**, at `E:\odyssey-phase1-spikes\`. This is why §1.1's hygiene line is clean |

### 1.3 What is at risk, precisely

| Untracked | Files | Contents |
|---|---|---|
| `docs/decisions/` | **4** | **ADR-0004** (shared contracts and provenance — the ADR `S13` validated), **ADR-0005**, the corrections document, **and the owner-decisions record of 2026-12-04** |
| `docs/phase0.5/` | **17** | The approved Phase 0.5 baseline, **including Doc 14, Doc 15 and Doc 16** |
| `docs/phase0.5-owner-review/` | **9** | The owner review that produced `Q-1`…`Q-11` |
| `docs/phase1/` | **29** | **Every Phase 1 deliverable** — 11 spike records, risk register, both feasibility documents, limitations, traceability, decision sheet, readiness, the A–J final report, NFR validation, dependency register, the audit, the blocker analysis, the human-validation plan, the decision package, this document and the exit assessment |
| `docs/pdf/` | **5** | Generated reports, reproducible from the Markdown |

`[CONSTRAINT]` **Every owner decision ever recorded for this project — `Q-1` through `Q-11` and the
twelve still open — lives in untracked files on one disk, in a repository whose only commit predates
all of them.** The code is safe because there is none. **The decisions are not.**

### 1.4 Backup recommendation, with the commands for the owner to run

**Recommended: commit, then back up off this disk.** Roughly ten minutes. **The owner runs every
command below; none has been run.**

**Step 1 — look before changing anything.** Run in `E:\odyssey`:

```
git status
```

*What it does:* reports the branch and lists modified and untracked files. **Changes nothing.**
*Expect:* `On branch main`, nothing to commit except untracked directories, and the five directories
from §1.3.

**Step 2 — stage the documentation directories by name.** Four commands, deliberately not `git add .`:

```
git add docs/decisions
git add docs/phase0.5
git add docs/phase0.5-owner-review
git add docs/phase1
```

*What it does:* marks those files to go into the next commit. **Changes no file contents and no
history.** `docs/pdf` is left out on purpose — the PDFs regenerate from the Markdown, and committing
binaries that regenerate is how repositories get heavy. **Add it if you would rather have it.**

**Step 3 — read exactly what is staged, before committing.**

```
git diff --staged --stat
```

*What it does:* lists every staged file with its line count. **Changes nothing.**
*Expect:* about **59 files**, all `.md`, totalling roughly 143,700 words — and **no `.js`, `.mjs`,
`.ts` or `.json` file.** If a code file appears, stop: spike code belongs outside this repository.

**Step 4 — commit.**

```
git commit -m "Add Phase 0.5 baseline, owner review, and Phase 1 research record"
```

*What it does:* writes a new commit on `main`. **Changes history by adding to it; rewrites nothing.**
*Expect:* a one-line summary with the new commit's short hash and the file count.

**Step 5 — verify, before trusting it.**

```
git log --oneline -n 2
git status
```

*Expect:* the new commit above `a7bcada`, and a `git status` with **nothing left untracked except
`docs/pdf`**. **A commit is not a backup — it is still one disk.** Step 6 is the backup.

**Step 6 — get it off the disk. Two options; the owner chooses.**

*(a) A private remote.* Create an **empty private** repository on the host of your choice, then — with
the real URL substituted:

```
git remote add origin <the-url-you-created>
git remote -v
git push -u origin main
```

*What it does:* `remote add` records the URL locally and **contacts nothing**; `remote -v` confirms it
and changes nothing; **`push` sends your commits to that server** — this is the step that puts the
work somewhere else, and **the step that makes it visible to whoever can read that repository.**
*Expect:* `push` reports branch `main` set up to track `origin/main`.

`[CONSTRAINT]` **Verify the repository is private before pushing**, and check it is the right account:
memory records that this machine's Git pushes are pinned to a specific GitHub account.

*(b) A local mirror on separate physical media.* No remote, nothing leaves your control:

```
git clone --mirror E:\odyssey D:\backups\odyssey.git
```

*What it does:* writes a complete copy of the repository and all its history to that path. **Changes
nothing in `E:\odyssey`.** *Expect:* `Cloning into bare repository...` then `done`.
**It must be a different physical disk — a second folder on `E:` protects against deleting a file and
against nothing else.**

### 1.5 What was deliberately not done

| | |
|---|---|
| **No commit, staging, push, pull, merge, rebase, branch change or history rewrite** | Git state is the owner's. Only read-only commands were run |
| **No remote created** | Pushing documentation off this machine is a disclosure decision, not a housekeeping one |
| **`docs/README.md` left stale** | It describes the repository as Phase 0 only. **Not fixed, on purpose** — `00` §4.1 records it as an owner call about repository presentation |
| **`docs/pdf` left untracked** | Regenerable; recommended out of the commit, not out of the backup |

---

## 2. The roadmap — ordered by what each hour unblocks

### Tier 0 — today, ten minutes, irreversible if skipped

| | Action | Effort | Unblocks |
|---|---|---|---|
| **1** | **`D-11` — commit and back up** (§1.4) | **~10 min** | **Nothing. It protects everything** |

**It is the only item on this roadmap whose failure mode is total and whose cost is trivial.** Every
other item assumes the research still exists.

### Tier 1 — cheap work that changes what the owner knows

Ordered by **answer per hour**, not by size:

| | Action | Effort | What it decides | Needs |
|---|---|---|---|---|
| **2** | **`H-1` — one person authors one unit, timed** | **~2 h of their time** | **Gate 4**, the only hard gate failure no machine can close. Validates or falsifies `R6`'s 4–8 h estimate, and feeds `D-6` and `D-10` | One literate adult. **No authorisation needed** |
| **3** | **`H-4` — five people, one screenshot of a refusal, one question** | **~1 afternoon** | **The product's central claim.** Does *"we cannot show you this step"* read as honesty or as broken? Needs **no software, no engine, no interface** | **`S2` authorisation** (`D-5`) |
| **4** | **`P-1` — decompose the 2,296 ms warm residual** | **~2 h** | **Whether Blocker 1 is addressable at all.** Every startup option targets one component and none can be ranked without the split | **Investigation authorisation** |
| **5** | **`H-8` — one real mid-range Android phone** | **~1 h** | `Q-G5`, `NFR-101`'s "mid-range" clause, and whether the mobile story is honest about its own cost. **Emulation cannot substitute: it resizes viewports, it does not emulate CPU-bound WASM compilation** | A phone |
| **6** | **`H-12` — one independent reviewer reproduces two spikes** | **~4 h** | **The only check on everything above.** `22`'s audit was same-agent, and the one material defect it missed surfaced only when a different document asked a different question | One reviewer |
| **7** | **`P-2` — why did a warm visit still transfer 9.47 MB?** | **~1 h** | Whether HTTP caching suffices or a service worker is needed. **An unexamined number inside a closed gate** (`22` `A10`) | Investigation authorisation |
| **8** | **`P-6` — is `@codemirror/lang-sql` maintained?** | **~1 h** | `D-2`: adopt-and-watch versus vendor | — |

`[CONSTRAINT]` **Items 2, 3, 5 and 6 need people and devices, not authorisation to think.** They are
the cheapest items on this list and the most likely to be deferred, because **nothing mechanical
fails while they are undone.** `00` §7 flagged four participant-dependent items as "none started" when
Phase 1 closed. **They are still none started.**

### Tier 2 — the decisions

| | Action | Depends on | Notes |
|---|---|---|---|
| **9** | **`D-1` — the engine trade** | Items 4 and ideally **`P-5`** | **The decision that keeps Phase 2 closed.** `23` §2 evaluates seven options on ten dimensions. **Do not decide it on performance alone**: SQLite's 12× size advantage costs the actual-row plan detail the refusal rule is built on, and **choosing SQLite on performance grounds silently chooses a different product** |
| **10** | **`D-12` — the NFR revisions** | **`D-1`** | Split `NFR-101` now; **hold `NFR-102`/`NFR-103` unrevised until the engine is chosen**, so they keep constraining it. `R25` is the risk: revising a target because it was missed is how a specification stops meaning anything |
| **11** | **`D-9` — the data-retention statement** | — | **Required before any human session, including items 2 and 3.** `S7`'s measurements determine what it can honestly say: "saved" is an overstatement unless it says **where** |
| **12** | **`D-4` — `S12` measurement versus privacy** | `D-9` | **6 of Phase 0's 8 success criteria are unmeasurable without it** |
| **13** | **`D-3` — the `S15` conflict** | — | ~~`Q-5` and `Q-8` cannot both stand. **Leaving it open is the one outcome with no argument for it**~~ **SETTLED 2026-12-05: conditional deferral.** `Q-5` condition 5 retained, human review stays mandatory, `S15` deferred on reviewer availability, efficacy recorded `UNVALIDATED`. `../decisions/OWNER-DECISIONS-2026-12-05.md` |
| **14** | **`D-2` — parser and editor** | Item 8 | And **`E-5` regardless**: put both behind interfaces, which makes this decision reversible |
| **15** | **`D-6`, `D-7`, `D-8`, `D-10`** | `D-6` improves with item 2 | Cheap now, monotonically more expensive. **`D-10` is cheapest today and never cheaper** — two units authored |

### Tier 3 — long lead, start the clock early

| | Action | Why early |
|---|---|---|
| **16** | **`H-9` — iOS/Safari eviction** | **A multi-day waiting period that cannot be compressed.** If it will run, start it and let it sit |
| **17** | **`H-3` — full `S2` cohort** | **Weeks of recruitment**, and it needs `D-9` and something to show |
| **18** | **`H-6` — planted-error review** | ~~Needs `D-3` and~~ **`D-3` is settled; `H-6` now needs only** reviewers — two or three, SQL-competent, independent of authoring. Protocol, planted-error methodology and pre-registered thresholds are **prepared**: `../content/sql-review-pack.md` §§7–9. **Must happen before content production scales** — testing the review process after twelve units are written tests nothing useful |
| **19** | **`H-2` — stranger authoring** | **After item 2's complaints are fixed.** The participant is **single-use**: once someone has read the format they can never take this test again |

### Tier 4 — only after the engine decision

| | Action |
|---|---|
| **20** | **Re-run `S13` and `S18` inside the chosen stack's real build pipeline** (~2 h). Both passed against a research harness; **neither has run against a production build**, and `S18`'s three vacuous passes were repaired by negative tests, not by production evidence |
| **21** | **`P-4`** — does a pre-initialised datadir cut boot time? Depends on `P-1` |
| **22** | **`H-7`** — screen-reader testing, once there is an interface. **`05` §6: no AT test was possible — NVDA and VoiceOver are not scriptable here and Playwright's accessibility API is removed in the installed version** |

---

## 3. What would have to be true to open Phase 2

Not a prediction — the conditions, taken from `26`'s classifications:

| | Condition | Currently |
|---|---|---|
| **1** | **Gate 4 closed** — a real per-unit authoring cost exists | ❌ **FAIL.** Needs item 2: one person, ~2 h |
| **2** | **`D-1` decided** — the engine chosen, with `NFR-102`/`NFR-103` either met or explicitly revised | ⚠️ Evidence complete, **decision open** |
| **3** | **Gate 2 resolved** — `NFR-101` split, the two failures confirmed or revised **with the revision recorded as a revision** | ❌ **FAIL** |
| **4** | **`RQ-07`'s second half answered** | ❌ **FAIL** — same as condition 1 |
| **5** | **The premise no longer entirely unvalidated** — at minimum, item 3: five people and a screenshot | ⬜ **NOT VERIFIED** |
| **6** | **The research backed up** | ❌ **FAIL.** Item 1, ten minutes |
| **7** | **Owner review complete** | ⬜ **NOT VERIFIED.** The package is ready |

**Six of these seven are closable with: ten minutes of Git, about two hours of one person's time, one
afternoon with five people, and two decisions.** None of it is more research by this agent.

`[CONSTRAINT]` **Condition 5 is the one that cannot be closed by effort alone, and it is the one most
likely to be skipped.** Items 1, 2 and 4 are mechanical. **Item 3 risks finding out that beginners do
not hold the misconception the terminal unit of the curriculum exists to correct** — and that is
precisely why it is worth an afternoon before Phase 2 spends a month.

## 4. Where this roadmap stops

| | |
|---|---|
| **No Phase 2 work** | No architecture, no schema, no UX, no studio, no stack installation, no application code. **None was done and none is proposed here** |
| **No decision taken** | Twelve open in `25`, six investigations proposed in `23` §8, twelve human-validation items in `24`. **All open** |
| **No Git state changed** | §1.4's commands are for the owner. **The repository is exactly as it was found** |
