import { defineConfig } from 'vitest/config';

/**
 * One environment, and a docblock where a file needs another.
 *
 * This config used to carry `environmentMatchGlobs: [['apps/web/src/**', 'jsdom']]`, which
 * Vitest 5 **ignores** — the option was removed, and removed options are not errors. No test
 * had needed a DOM until now, so nothing failed and the dead line sat here looking like it
 * worked. The first test to touch `localStorage` got `localStorage is not defined` from a
 * project whose configuration said it would not.
 *
 * So: node by default, because almost everything here is pure logic, and a file that needs a
 * browser says so in its own first line with `// @vitest-environment jsdom`. That is per-file,
 * visible at the top of the file that depends on it, and cannot silently stop working.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'packages/*/src/**/*.test.ts',
      'apps/web/src/**/*.test.ts',
      'apps/web/src/**/*.test.tsx',
      'apps/api/src/**/*.test.ts',
    ],
    setupFiles: ['./vitest.setup.ts'],
  },
});
