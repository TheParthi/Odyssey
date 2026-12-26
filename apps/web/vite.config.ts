import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { adminServer } from './admin/server.ts';
import { hostAssets } from './build/hostAssets.ts';
import { withServer } from './build/withServer.mjs';

/** What the live host must send with every file. Sent here too, so the browser suite runs under the same rules. */
const baseHeaders = JSON.parse(readFileSync(new URL('../../deploy/headers.json', import.meta.url), 'utf8')) as Record<string, string>;

// ADR-0010: the reading path and the executing path are separate build products. The engine
// must not appear in the entry chunk; `scripts/check-budget.mjs` fails the build if it does.
export default defineConfig(({ mode }) => {
  /** The server that keeps saved work; empty for a build that keeps everything in the browser. */
  const apiBase = loadEnv(mode, import.meta.dirname, 'VITE_')['VITE_API_BASE'] ?? '';
  const headers = withServer(baseHeaders, apiBase);
  return {
  // A constant even when it is not set, so a build without a server leaves its code out.
  define: { 'import.meta.env.VITE_API_BASE': JSON.stringify(apiBase) },
  /**
   * Where the application will be served from.
   *
   * `/` covers localhost, a domain root, and any host that serves the directory as the site.
   * A sub-path — `https://example.com/odyssey/`, which is what GitHub Pages gives a project
   * repository — needs it set, or every asset URL in the built `index.html` points one level
   * too high and the page loads nothing. It is an environment variable rather than a literal
   * because the same build has to serve both, and because `docs/DEPLOYMENT.md` used to tell
   * people to edit this file, which is not a thing a deployment should require.
   *
   *   ODYSSEY_BASE=/Odyssey/ npm run build
   *
   * Hash routing means no server rewrite rule is needed either way.
   */
  base: process.env.ODYSSEY_BASE ?? '/',
  plugins: [react(), adminServer(), hostAssets(headers)],
  preview: { headers },
  /**
   * Workers are ES modules (every `new Worker` here passes `type: 'module'`), which lets a worker
   * split its code: the DSA judge worker loads only the batch that defines the problem it judges
   * instead of all 1,511 problems a second time (see judge-sources.test.ts).
   */
  worker: { format: 'es' },
  /**
   * @yowasp/clang (the in-browser C++ compiler) loads its WebAssembly files relative to its own
   * module. Vite's dev-server pre-bundling moves that module and breaks the import, so it is left
   * out of pre-bundling. Production builds are not affected.
   */
  optimizeDeps: { exclude: ['@yowasp/clang', 'pyodide'] },
  build: {
    target: 'es2022',
    // The live site does not carry the source (ADR-0016). `npm run build:live` reads `.env.live.local`.
    sourcemap: mode !== 'live',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react')) return 'framework';
          return undefined;
        },
      },
    },
  },
  };
});
