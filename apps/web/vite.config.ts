import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// ADR-0010: the reading path and the executing path are separate build products. The engine
// must not appear in the entry chunk; `scripts/check-budget.mjs` fails the build if it does.
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react')) return 'framework';
          return undefined;
        },
      },
    },
  },
});
