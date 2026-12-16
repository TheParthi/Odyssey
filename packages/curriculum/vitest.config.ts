import { defineConfig } from 'vitest/config';

/**
 * Run from this folder, Vitest does not find the repo-root config, so it fell back to its
 * defaults and also ran the compiled copies in dist/. A stale dist test can pass while the
 * src it came from is broken (a false green), so only src is tested here. Same environment
 * and setup file as the root config.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['dist/**', 'node_modules/**'],
    setupFiles: ['../../vitest.setup.ts'],
  },
});
