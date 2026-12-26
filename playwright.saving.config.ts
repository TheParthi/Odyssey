import { defineConfig, devices } from '@playwright/test';

/**
 * Saving to the account, end to end: the site built to use a server, the real server code
 * (apps/api) on a database in memory, and the local Firebase Auth emulator. Everything runs on
 * this computer; nothing live is reached. Kept apart from the accounts suite, whose build has no server.
 */
const firebase = process.env.ODYSSEY_FIREBASE ?? 'npx -y firebase-tools@15.40.0';

export default defineConfig({
  testDir: './e2e-saving',
  timeout: 90_000,
  workers: 1,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:5177', viewport: { width: 1493, height: 842 } },
  webServer: [
    { command: `${firebase} emulators:start --only auth --project demo-odyssey`, url: 'http://127.0.0.1:9099', cwd: 'e2e-accounts', timeout: 180_000 },
    { command: 'npx tsc -p apps/api --outDir apps/api/dist-e2e --tsBuildInfoFile apps/api/dist-e2e/info.json && node e2e-saving/api.mjs', url: 'http://127.0.0.1:5188/health', timeout: 120_000 },
    {
      command: 'npx vite --config ../../e2e-accounts/vite.config.ts --port 5177 --strictPort --host 127.0.0.1',
      url: 'http://127.0.0.1:5177',
      cwd: 'apps/web',
      env: {
        VITE_FIREBASE_API_KEY: 'demo-key',
        VITE_FIREBASE_AUTH_DOMAIN: 'demo-odyssey.firebaseapp.com',
        VITE_FIREBASE_PROJECT_ID: 'demo-odyssey',
        VITE_FIREBASE_APP_ID: 'demo-app',
        VITE_FIREBASE_AUTH_EMULATOR: 'http://127.0.0.1:9099',
        VITE_API_BASE: 'http://127.0.0.1:5188',
      },
      timeout: 120_000,
    },
  ],
});
