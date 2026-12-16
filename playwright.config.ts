import { defineConfig, devices } from '@playwright/test';

// ADR-0011 §4 — rendered verification at the three breakpoints the design is drawn for.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  /**
   * 150s, not Playwright's 30s default.
   *
   * Twenty-six assertions across this suite wait 60-120s for the engine to download, compile
   * WASM, run initdb and seed 40,833 rows. Under a 30s TEST timeout none of those budgets was
   * reachable: the test died at 30s first, so the suite passed only while the machine was idle
   * and failed under load for a reason that looked like a product defect. Five accessibility
   * tests failed exactly that way before this line existed.
   *
   * 150s is the largest assertion budget (120s) plus headroom for navigation and setup.
   * `scripts/lint-test-timeouts.mjs` fails the build if any assertion ever asks for longer.
   */
  timeout: 150_000,
  /**
   * Four workers, not Playwright's default of half the logical cores (8 here).
   *
   * **This is a measurement, not a preference.** Every worker drives its own Chromium, and the
   * heaviest tests boot PGlite — a WASM PostgreSQL that compiles, runs `initdb` and seeds
   * 40,833 rows — so eight workers can hold eight Postgres heaps at once. Free physical memory
   * was sampled every 5 s through four full runs on a 15,773 MB machine and reached a floor of
   * **1 MB**, with the headless browsers alone peaking at 6.4 GB.
   *
   * What that cost: two of those four runs failed, each once, each in `accessibility.spec.ts`
   * (the spec with the most concurrent engine boots), and each in a shape that is not a product
   * defect — `locator.focus: Target page, context or browser has been closed` on a locator that
   * had *already resolved*, and a `page.evaluate` in the animation-settle helper that never
   * returned inside 150 s. A browser that is killed and a browser that stops answering are the
   * two things memory exhaustion looks like.
   *
   * The alternatives were considered and rejected: `retries` would turn exactly these events
   * into silent passes, and a larger `timeout` would turn the second one into a slower pass
   * while leaving the first untouched. Neither addresses a machine that has run out of memory.
   * `--workers=N` on the command line still overrides this for a deliberate experiment.
   */
  workers: 4,
  reporter: [['list']],
  /**
   * Tracing is off by default and one environment variable away.
   *
   * Two 150s hangs on `mobile-375` were diagnosable only from the `list` reporter's call log,
   * and the second one's error context was overwritten by the next run before it could be read,
   * so `trace: 'retain-on-failure'` was the obvious answer. **Measured, it is not:** the same
   * 354-test suite on the same tree ran in 3.9 min with tracing off and 9.6-10.7 min with
   * retain-on-failure, a 2.6x cost paid on every green run to serve the rare red one. Playwright
   * discards the trace when a test passes, but it records it first, and eight workers all
   * recording at once is what the 2.6x is.
   *
   * So: off by default, and `ODYSSEY_TRACE=1 npx playwright test` when something is being
   * chased. Playwright still writes an error context for a failure without this.
   */
  use: {
    baseURL: 'http://localhost:4173',
    trace: process.env.ODYSSEY_TRACE === undefined ? 'off' : 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    // Locally, reuse a preview server that is already up — it makes an iteration loop
    // bearable. In CI there is never one to reuse, and silently reusing a stale server is how
    // a suite passes against the wrong build, which happened once during development.
    reuseExistingServer: process.env.CI === undefined,
    cwd: 'apps/web',
    timeout: 180_000,
  },
  projects: [
    { name: 'mobile-375', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 667 } } },
    { name: 'tablet-768', use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } } },
    { name: 'desktop-1280', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
});
