import { defineConfig, devices } from '@playwright/test';

// ADR-0011 §4 — rendered verification at the three breakpoints the design is drawn for.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173' },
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
