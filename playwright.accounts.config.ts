import { defineConfig, devices } from '@playwright/test';

/**
 * The accounts suite, apart from the main one because it needs a build with accounts switched on and
 * the local Firebase Auth emulator. It uses its own dev server on 5176 and never the built site.
 *
 * `demo-odyssey` is a demo project id: Firebase's tools then refuse to touch anything live. The
 * settings below are placeholders, not keys.
 *
 * firebase-tools is not a dependency: npx fetches it into npm's cache on first use. Set
 * ODYSSEY_FIREBASE to the command of a copy you already have to skip that.
 */
const firebase = process.env.ODYSSEY_FIREBASE ?? 'npx -y firebase-tools@15.40.0';

export default defineConfig({
  testDir: './e2e-accounts',
  timeout: 90_000,
  workers: 1,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:5176', viewport: { width: 1493, height: 842 } },
  webServer: [
    {
      command: `${firebase} emulators:start --only auth --project demo-odyssey`,
      url: 'http://127.0.0.1:9099',
      cwd: 'e2e-accounts',
      timeout: 180_000,
    },
    { command: 'node firestore-stand-in.mjs', url: 'http://127.0.0.1:8099', cwd: 'e2e-accounts', timeout: 30_000 },
    {
      command: 'npx vite --config ../../e2e-accounts/vite.config.ts --port 5176 --strictPort --host 127.0.0.1',
      url: 'http://127.0.0.1:5176',
      cwd: 'apps/web',
      env: {
        VITE_FIREBASE_API_KEY: 'demo-key',
        VITE_FIREBASE_AUTH_DOMAIN: 'demo-odyssey.firebaseapp.com',
        VITE_FIREBASE_PROJECT_ID: 'demo-odyssey',
        VITE_FIREBASE_APP_ID: 'demo-app',
        ODYSSEY_ADMIN_EMAIL: 'admin@example.com',
        ODYSSEY_ADMIN_FOLDER: '../../node_modules/.vite-accounts/admin',
        VITE_FIREBASE_AUTH_EMULATOR: 'http://127.0.0.1:9099',
        VITE_FIRESTORE_EMULATOR: 'http://127.0.0.1:8099',
        // This suite covers progress sharing (ADR-0018), which is off unless a development build asks for it.
        VITE_PROGRESS_SHARING: 'on',
      },
      timeout: 120_000,
    },
  ],
});
