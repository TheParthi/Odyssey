import { defineConfig, devices } from '@playwright/test';

/**
 * Accounts on, progress sharing off: the launch configuration (owner, 2026-12-21: Firebase
 * Authentication only, no Firestore, progress kept in the browser). `npm run test:local-only`.
 *
 * Two copies of the site, against the same Auth emulator:
 *
 *  - `production`: a real production build (`vite build`, so `import.meta.env.DEV` is false),
 *    built with VITE_PROGRESS_SHARING=on and a Firestore stand-in address on purpose, to show that
 *    production ignores both. A production build talks to Google's own Auth addresses; the spec
 *    hands those requests to the emulator (see `toEmulator`), so no real Firebase project is used.
 *  - `development`: the dev server with accounts on and the sharing setting left out.
 *
 * Nothing listens on the Firestore stand-in's port here: a request to it would fail, and the spec
 * fails on any request that even tries.
 */
const firebase = process.env.ODYSSEY_FIREBASE ?? 'npx -y firebase-tools@15.40.0';
const ACCOUNT_ENV = {
  VITE_FIREBASE_API_KEY: 'demo-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo-odyssey.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'demo-odyssey',
  VITE_FIREBASE_APP_ID: 'demo-app',
};
const OUT = '../../node_modules/.vite-accounts/dist-local-only';

export default defineConfig({
  testDir: './e2e-local-only',
  timeout: 120_000,
  workers: 1,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], viewport: { width: 1493, height: 842 } },
  projects: [
    { name: 'production', use: { baseURL: 'http://127.0.0.1:5178' } },
    { name: 'development', use: { baseURL: 'http://127.0.0.1:5177' } },
  ],
  webServer: [
    {
      command: `${firebase} emulators:start --only auth --project demo-odyssey`,
      url: 'http://127.0.0.1:9099',
      cwd: 'e2e-accounts',
      timeout: 180_000,
    },
    {
      command: `npx vite build --outDir ${OUT} --emptyOutDir && npx vite preview --outDir ${OUT} --port 5178 --strictPort --host 127.0.0.1`,
      url: 'http://127.0.0.1:5178',
      cwd: 'apps/web',
      env: { ...ACCOUNT_ENV, VITE_PROGRESS_SHARING: 'on', VITE_FIRESTORE_EMULATOR: 'http://127.0.0.1:8099' },
      timeout: 900_000,
    },
    {
      command: 'npx vite --config ../../e2e-accounts/vite.config.ts --port 5177 --strictPort --host 127.0.0.1',
      url: 'http://127.0.0.1:5177',
      cwd: 'apps/web',
      env: { ...ACCOUNT_ENV, VITE_FIREBASE_AUTH_EMULATOR: 'http://127.0.0.1:9099' },
      timeout: 120_000,
    },
  ],
});
