# Full verification — 2026-12-06

| | |
|---|---|
| **Tree** | Branch `main`, HEAD `664570850bc47501dd98cdd08032726856dce067`, 0 ahead / 0 behind `origin/main`, index empty. **Nothing committed, staged or pushed** |
| **What changed since the last record** | The Data Structures Studio ([`12-dsa-studio-build.md`](12-dsa-studio-build.md)), the platform changes it needed, and the two consequences of code-splitting |
| **How these were run** | `CI=1`, so each browser run built the app fresh and started its own preview server. Never against a reused server |

---

## 1. Every command, and its real result

| Command | Exit | Result |
|---|---|---|
| `npm run check` | **0** | Solution typecheck, `e2e/` typecheck, `lint:tokens`, `lint:provenance`, `lint:timeouts`, `lint:contrast`, then **285 unit tests in 19 test files** |
| `npm run build` | **0** | Production build |
| `node scripts/check-budget.mjs` | **0** | **initial JS 73.2 KiB gzip against a 180 KiB budget** |
| `CI=1 npx playwright test` — **run 1** | **0** | **450 passed, 6 skipped, 456 total**, 4.0 min |
| `CI=1 npx playwright test` — **run 2** | **0** | **450 passed, 6 skipped, 456 total**, 4.1 min |

`retries` is not configured and nothing is quarantined, so every pass above is a first-attempt
pass. No test reported flaky in either run.

### 1.1 The six skips, each deliberate

| Skipped test | Runs only on | Why |
|---|---|---|
| `at 768 with the schema open, no result row hides behind the schema panel` | `tablet-768` | It is about the tablet layout specifically |
| `REGRESSION: the Inspector is actually visible beside the Cost panel` | `desktop-1280` | It is about the three-column layout; there is one column below 1280 |
| `shows one pane at a time and states that it is doing so` | `mobile-375` | It is about the narrow layout |

Three tests × two non-applicable viewports each = six. Nothing is skipped for being unreliable.

### 1.2 Growth, and where it came from

| | Before this session | After |
|---|---|---|
| Unit tests | 179 in 15 files | **285 in 19 files** |
| Browser tests | 354 (352 run) | **456 (450 run)** |
| Accessibility scans | 87 | **114** |
| Initial JS | 101.5 KiB gzip | **73.2 KiB gzip** |
| Studios `available` | 1 | **2** |

The bundle got **smaller while a studio was added**, because the studios are now code-split: the
entry chunk is the shell and the registry, `SqlStudio` is a 28.3 KiB chunk and `DsaStudio` a
19.5 KiB chunk, each fetched only when opened.

---

## 2. What the runs are evidence of, and what they are not

**They are evidence that:** the DSA engine's measurements are reproducible; every figure printed
in both curricula still matches what the engines actually report; both studios obey the shared
assessment rules; the accessibility audit is clean across 114 scans at three viewports in both
themes; and nothing regressed in SQL Studio.

**They are not evidence that:**

- **Any lesson is correct.** All **fourteen** carry `reviewedBy: null`. A test can check that a
  number matches the engine; nothing automated can check that a lesson teaches.
- **Any asymptotic bound is right.** Every one is `curated`, cited, and unreviewed.
- **The product works on a real device.** `Q-G6` needs hardware.
- **A stranger can use the authoring guide.** `Q-G8` needs a stranger.
- **The visualisations work for a screen-reader user.** `AC-MVP-24` clause (i) needs a person.
- **CI agrees.** Nothing has been pushed, so the Linux evidence is the older run's.

---

## 3. The correction this session owes

Three defects were shipped-and-fixed within the session, and one of them had been live in SQL
Studio since it shipped:

| | What was wrong | How it was found |
|---|---|---|
| 1 | Lesson prose printed `**bold**` and `` `code` `` literally, **in SQL Studio as well as the new one** | Looking at a rendered page. No test caught it, because every test asserted on the source string — which was being displayed faithfully, just not as intended |
| 2 | The DSA Inspector was **0px tall** at desktop widths; the Cost panel took its natural height and squeezed it out | Measuring element boxes in a browser |
| 3 | The step buttons closed over a stale index, so rapid clicks advanced one step | Clicking Forward quickly |

All three were live while the unit suite was entirely green. That is the argument for rendered
verification being a required step rather than a courtesy, and it is why each now has a
regression test.

A fourth, introduced and closed in the same session: code-splitting made a failed studio download
a state with no next action — a `Suspense` fallback that never resolves. `Q-G2` forbids it, and
[`StudioBoundary.tsx`](../../apps/web/src/app/StudioBoundary.tsx) closes it. Had the offline test
not existed, splitting would have shipped as a regression dressed as an optimisation.
