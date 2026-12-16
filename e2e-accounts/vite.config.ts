import { defineConfig, mergeConfig } from 'vite';
import web from '../apps/web/vite.config.ts';

/**
 * The app's own configuration with a cache folder of its own, so this suite's dev server never
 * shares, or fights over, the cache of one you already have open.
 *
 * Firebase is prepared before the first page: found later, it would reload the page mid-test.
 */
export default defineConfig((env) =>
  mergeConfig(web(env), {
    cacheDir: '../../node_modules/.vite-accounts',
    optimizeDeps: { include: ['firebase/app', 'firebase/auth'] },
  }),
);
