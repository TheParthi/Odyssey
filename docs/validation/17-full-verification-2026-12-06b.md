# Full verification — 2026-12-06, second record

| | |
|---|---|
| **Tree** | Branch `main`, HEAD `664570850bc47501dd98cdd08032726856dce067`, 0 ahead / 0 behind `origin/main`, index empty. **Nothing committed, staged or pushed** |
| **What changed since [`13`](13-full-verification-2026-12-06.md)** | Four more studios (Programming, Engineering Practice, System Design, Low-Level Design), the Project Lab, the progress dashboard, and the platform changes all of that needed |
| **How these were run** | `CI=1`, so each browser run built the application fresh and started its own preview server. Never against a reused server |
| **Honest headline** | **Every automated check passes. Two of the six browser runs taken today failed, both for the same environmental reason, and that reason was found and acted on rather than retried away** |

---

## 1. Every command, and its real result

| Command | Exit | Result |
|---|---|---|
| `npm run check` | **0** | Solution typecheck, `e2e/` typecheck, `lint:tokens`, `lint:provenance`, `lint:timeouts`, `lint:contrast`, then **551 unit tests in 27 files** |
| `npm run build` | **0** | Production build |
| `node scripts/check-budget.mjs` | **0** | **initial JS 74.0 KiB gzip against a 180 KiB budget**; 430.6 KiB on demand, not budgeted and disclosed before the opt-in |
| `CI=1 npx playwright test` — **run A** | **0** | **673 passed, 14 skipped, 687 total**, 5.0 min |
| `CI=1 npx playwright test` — **run B** | **0** | **673 passed, 14 skipped, 687 total**, 4.8 min |

`retries` is not configured and nothing is quarantined, so **every pass above is a first-attempt
pass**. Neither run reported a flaky test. Runs A and B are the two required clean runs after the
final change, and they are the last two runs of the day — not a selected pair.

### 1.1 The fourteen skips, each deliberate

Every skip is a viewport guard: a test about one breakpoint does not run at the other two.

| Skipped test | Runs only on | Count |
|---|---|---|
| `at 768 with the schema open, no result row hides behind the schema panel` | `tablet-768` | 2 |
| `REGRESSION: the Inspector is actually visible beside the Cost panel` | `desktop-1280` | 2 |
| `shows one pane at a time and states that it is doing so` (DSA, Programming) | `mobile-375` | 4 |
| `<studio> shows one pane at a time and does not overflow` (engineering, system-design, lld) | `mobile-375` | 6 |

**Nothing is skipped for being unreliable, and nothing is quarantined.** The list was taken from
the run output, not from the test sources.

### 1.2 Growth since [`13`](13-full-verification-2026-12-06.md), earlier the same day

| | At record 13 | Now |
|---|---|---|
| Unit tests | 285 in 19 files | **551 in 27 files** |
| Browser tests | 456 (450 run) | **687 (673 run)** |
| Axe scans per full run | 114 | **228** (76 per viewport × 3) |
| Studios `available` | 2 | **6**, plus the Project Lab and the dashboard |
| Initial JS | 73.2 KiB gzip | **74.0 KiB gzip** |

**+0.8 KiB of entry chunk for four studios, a project lab and a dashboard**, because each is a
`React.lazy` chunk and the dashboard — which imports all six curricula — is lazy too. Importing
those curricula eagerly was measured at **+52 KiB** (73.7 → 125.8), which is every learner
downloading every lesson to see the front page; that measurement is why `app/curricula.ts`
carries a comment forbidding an eager import of itself.

---

## 2. The one coverage gap found by reading the audit against the route list

The axe suite scanned 37 lessons, six studio workspaces, the rail, the provenance dialog and the
project lab — **and not the progress dashboard**, the single screen reachable from all of them.
It was the last screen built and the scan list is hand-written, which is a real weakness of a
hand-written list.

It is now scanned in **three states**, because they share almost no markup: empty
(`StateMessage`), populated (a `<dl>` of figures plus a bar drawn from a CSS custom property),
and after a deletion (a `role="status"` that exists in no other state). **All three were already
clean at all three viewports** — so the defect was in the coverage, not in the dashboard, and
saying so is the point. Recorded as `D-039`.

---

## 3. The two failures, and why neither was retried away

Six full browser runs were taken today. Four at the default worker count; **two of those four
failed**, each with exactly one failing test, each in `accessibility.spec.ts` — the spec with the
most concurrent engine boots.

| Run | Failure | Shape |
|---|---|---|
| 8 workers, run 1 | `the editor is reachable and runnable by keyboard alone, in the dark theme too` | `locator.focus: Target page, context or browser has been closed`, 1.1 s in, **after the locator had already resolved** the correct `<textarea>` with the correct content. The page existed, then ceased to |
| 8 workers, run 4 | `real execution results, the plan and the execution spine are clean` | `page.evaluate` inside the animation-settle helper **never returned inside 150 s** |

Nothing in either test closes a context, and no product code is implicated: in the first the
element had been found and was correct.

### 3.1 The investigation, including the part that was wrong

The first reading pointed **away** from memory, and is recorded because a reader should be able
to see what nearly closed this incorrectly:

1. The suite re-ran clean: 670 passed, 0 failed.
2. The heaviest spec was re-run at `--repeat-each 2` — **deliberately worse** than the conditions
   that produced the failure — and passed **312 of 312**, including that exact test twice per
   viewport.

On that evidence the conclusion written down was *do not cap workers*. **A sampler overturned
it.** Free physical memory, taken every 5 s by `Get-CimInstance Win32_OperatingSystem` through
every run:

| Condition | Free-memory floor, of 15,773 MB | Headless browsers at peak |
|---|---|---|
| 8 workers, `--repeat-each 2` on one spec | 1,146 MB | **6,387 MB** |
| 8 workers, two full runs | **1 MB** | 4,393 MB |
| **4 workers, run A** | 131 MB | 3,151 MB |
| **4 workers, run B** | 4,102 MB | 3,790 MB |

**1 MB free.** A browser that is killed and a browser that stops answering are the two shapes
memory exhaustion takes, and both appeared. The Windows application log holds no termination
record for the headless shell, which is consistent with Playwright managing its own browsers.

### 3.2 What is actually using the memory — measured, not assumed

Taken mid-run, because the obvious story (*"the test browsers"*) is **not** the main one:

| Process group | Processes | Working set |
|---|---|---|
| **Antigravity IDE** | 17 | **4,853 MB** |
| `chrome-headless-shell` (the suite, at 4 workers) | 16 | 2,148 MB |
| `node` | 19 | 1,597 MB |
| `chrome` (the owner's own browser) | 19 | 1,007 MB |
| `claude` | 6 | 755 MB |

The largest consumer on this machine is **the editor, at nearly a third of physical memory** —
roughly twice the suite's own footprint at four workers. The suite's demand is real but it is not
the cause on its own: it is the last few gigabytes on a machine that is already carrying eight or
nine, and `workers` is the only one of those numbers this repository controls.

Per worker the suite is ~525 MB — a Chromium plus a compiled WASM PostgreSQL that has run
`initdb` and seeded 40,833 rows. **No growth across the run was observed**, so there is no
evidence of a leak; this is a level, not a slope.

### 3.3 The fix, and the two non-fixes

`playwright.config.ts` now sets **`workers: 4`**, with the measurements in a comment beside it.

| Rejected | Why |
|---|---|
| `retries: 1` | It would convert **exactly these two events into silent passes**. The directive forbids hiding a flaky test behind a retry, and this is the case it was written for |
| A larger `timeout` | It would turn the hung `page.evaluate` into a *slower* pass and would not touch the killed browser at all. Neither addresses a machine with no memory left |

**The cap cost almost nothing in time:** 5.0 and 4.8 min at four workers, against 4.5 and 5.4 min
at eight. The suite was memory-bound, not CPU-bound, so halving the browsers halved the footprint
and changed the wall clock by less than the run-to-run spread. `--workers=N` on the command line
still overrides the config for a deliberate experiment.

---

## 4. What these runs are evidence of

**They are evidence that:** every figure printed in all six curricula matches what the engines
actually report, re-measured on every run; all six studios obey the shared assessment rules; the
six workspaces share no prose, no id prefixes and no exercise vocabulary (asserted, not claimed);
228 axe scans across three viewports and both themes are clean; the ten core flows log nothing to
the console; and the entry bundle is inside budget.

---

## 5. What they are **not** evidence of

- **That any lesson is correct.** All **37** carry `reviewedBy: null`. A test can check that a
  number matches the engine. Nothing automated can check that a lesson teaches.
- **That the product is accessible.** 228 clean axe scans are the automated third-to-a-half.
  `AC-MVP-24` clause (i) needs a screen-reader user and has not been run.
- **That it performs on real hardware.** Every figure here was taken on one developer machine.
  `Q-G6` needs a mid-range device.
- **That a stranger can contribute.** `Q-G8` needs a stranger.
- **That it survives a reviewer looking for planted defects.** `H-6` needs 2–3 reviewers.

Each of those five is in [`18-external-validation-register.md`](18-external-validation-register.md),
with its participant requirement and its ready-to-run instrument. All five are `NOT STARTED`.

---

## 6. The honest status of Phase 6 (testing)

**Complete, for the half a machine can do.** The other half is in §5 and is not an engineering
task: no further test, lint or budget will close any of it.
