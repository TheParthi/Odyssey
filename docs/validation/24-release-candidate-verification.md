# 24 — Release-candidate verification

| | |
|---|---|
| **Date** | 2026-12-06 |
| **State verified** | The working tree at `main` / `6645708` **plus the uncommitted candidate set**. The first gate run and suite covered **237 paths**; the four owner decisions then added `COPYRIGHT.md`, `ADR-0016`, a `license` field in 15 manifests and the document corrections, taking it to **246**. The whole gate **and a second full browser suite** were re-run at that state — **679 tests in 36 files, 74.6 KiB, 877 passed / 14 skipped / 0 failed in 6.3 min** |
| **Machine** | Windows 11, Node 24.20.0, npm 11.19.0. One developer machine. Nothing here was measured on a second machine or on mid-range hardware |
| **Conditions** | The browser suite was run with **nothing else running** — no concurrent build, no second preview server, no vitest. A saturated run is recorded in [`21`](21-completion-sprint-2026-12-06.md) §7.1 and was discarded, which is why this sentence is here |
| **Result** | **Every command exit 0.** No test was skipped to get a green line, no timeout was raised, no retry was configured |

---

## 1. The commands, and what they returned

| Command | Exit | Output |
|---|---|---|
| `npm run typecheck` | **0** | — |
| `npm run typecheck:e2e` | **0** | — |
| `npm run lint:tokens` | **0** | `no hard-coded visual values outside tokens.css` |
| `npm run lint:provenance` | **0** | `mintReal confined; 4 permitted use(s)` |
| `npm run lint:timeouts` | **0** | `every assertion budget fits inside its 150000ms test` |
| `npm run lint:contrast` | **0** | `165 distinct pairs pass across 2 themes x 6 studios` |
| `npm run lint:deps:offline` | **0** | `16 direct dependencies pinned` · `149 locked packages carry an integrity hash` · `no dependency runs an install or postinstall script` · **`npm audit SKIPPED (--offline)`** — the offline form performs no advisory check, and says so |
| **`npm run check`** | **0** | The whole gate: two typechecks, five lints, **679 unit tests in 36 files, all passing** (9.7 s) |
| `npm audit` | **0** | `found 0 vulnerabilities` |
| `npm audit --omit=dev` | **0** | `found 0 vulnerabilities` |
| `npm run build` | **0** | **initial JS 74.6 KiB gzip** against a 180 KiB budget · 450.1 KiB on demand, not budgeted and disclosed before opt-in |
| `ODYSSEY_BASE=/Odyssey/ npm run build` | **0** | initial JS 74.6 KiB, on demand 450.2 KiB. The sub-path case is built and budget-checked, not assumed |
| **`npx playwright test`** | **0** | **877 passed, 14 skipped, 0 failed — 5.6 min**, 4 workers, `retries` unset |
| **`npx playwright test`**, again after the owner decisions | **0** | **877 passed, 14 skipped, 0 failed — 6.3 min.** Same counts, idle machine, no retries |

**The on-demand total varies by about ±0.2 KiB between builds** and that is not noise in the
measurement: chunk filenames are content hashes, and a chunk that imports another contains that
other chunk's filename, so a different hash compresses slightly differently. The initial figure —
the one that is budgeted — was **74.6 KiB in all three builds**.

---

## 2. What the browser suite actually is

| | |
|---|---|
| **Against** | The **production build**. `playwright.config.ts` runs `npm run build` and serves `apps/web/dist` with `vite preview` before the first test. There is no dev-server mode |
| **Viewports** | Three projects — 375 × 667, 768 × 1024, 1280 × 800 — so 891 test slots across 17 spec files |
| **Retries** | **Unset.** Nothing in this suite can pass on a second attempt |
| **Skips** | **14**, every one a viewport guard, counted from the run's own output: *shows one pane at a time and states that it is doing so* ×4 (`prog`, `dsa`), *engineering / system-design / lld shows one pane at a time and does not overflow* ×2 each, *at 768 with the schema open, no result row hides behind the schema panel* ×2, and *REGRESSION: the Inspector is actually visible beside the Cost panel* ×2. Each is an assertion about one layout, skipped on the two viewports it does not describe. **No skip hides a failure** |
| **Browsers** | **Chromium only.** Firefox and Safari have never been run — [`../DEPLOYMENT.md`](../DEPLOYMENT.md) §2.2 |
| **Accessibility** | **43 axe-core scans** — 42 in `accessibility.spec.ts` and one in `boot.spec.ts`, which covers the boot fallback: inline HTML outside the design system and outside the token lint, and therefore exactly the screen that could have failed contrast unnoticed. Target `wcag2a + wcag2aa + wcag21a + wcag21aa`, nothing disabled |
| **Worker lifecycle** | `e2e/lifecycle.spec.ts` and `e2e/reliability.spec.ts` — a worker that fails to start is reported rather than hanging, and navigation away terminates it |
| **Storage recovery** | `e2e/storage-corruption.spec.ts` plants each shape of damage in a real browser and proves the application still renders and leaves the damaged value in place |

---

## 3. The owner decisions, and the second suite run

The four owner decisions of 2026-12-06 — `D-A` proprietary, `D-B` no contributor agreement, `D-C`
local-only permanently, `D-D` English-only — changed documentation, added `COPYRIGHT.md` and
`ADR-0016`, and put `"license": "UNLICENSED"` in the root manifest and 14 workspace manifests.
**No application source changed.** The `license` field is npm metadata; nothing imports it and
nothing in the browser reads it.

The suite was nonetheless **run again in full** before publication, on an idle machine, and
returned the same **877 / 14 / 0** in 6.3 minutes. Two runs at two different states of the tree,
same result, is cheaper than an argument about whether the second was necessary.

## 4. What changed since the two runs recorded in `21` §7

One code change: `apps/web/src/app/browserStore.ts` now decodes the workspace snapshot and the
breadcrumb instead of casting `JSON.parse` output to them, with `apps/web/src/app/browserStore.test.ts`
added — this is why the unit suite moved from 673 in 35 files to **679 in 36**. Everything else was
documentation.

**The suite was re-run in full because code changed.** Re-using the earlier green runs would have
meant citing a result that predated the change it was supposed to cover.

---

## 5. What was not verified, and why

| Not done | Why |
|---|---|
| **Fresh-clone installation of this candidate set** | A clone can only fetch what has been pushed, and **nothing has been pushed**. The fresh-clone test in [`21`](21-completion-sprint-2026-12-06.md) §1 is real but it tested commit `6645708` — the *published* state, not the candidate. This check can only be repeated after the seven commits are pushed, and the publication plan's §4 ends with watching the CI run that the push starts |
| **Any run in Firefox or Safari** | No such run has ever been made |
| **Mid-range device timings** | `Q-G6` needs the device |
| **The online dependency advisory query inside CI** | CI runs `check`, whose `lint:deps:offline` performs **no** advisory lookup. `npm audit` was run here manually: 0 vulnerabilities |
| **That any of it teaches well** | `G-E`. 37 lessons, 0 reviewed. A green suite verifies that the numbers are the engine's, and nothing more |

---

## 6. Honest summary

Everything a machine can check about this candidate passes, from the state that would be
published, on a machine doing nothing else. Nothing a person has to check has been checked.
