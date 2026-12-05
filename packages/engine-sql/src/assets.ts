/**
 * The measured size of the engine, so the opt-in panel can state a real number.
 *
 * These are not estimates. They are `stat` and compression runs over the three asset files
 * shipped in `@electric-sql/pglite@0.6.1`, taken on 5 December 2026:
 *
 *   dist/pglite.wasm   9,465,583 B raw · 3,384,163 B gzip -9 · 2,652,516 B brotli
 *   dist/pglite.data   6,298,042 B raw · 1,874,677 B gzip -9 · 1,073,607 B brotli
 *   dist/initdb.wasm     299,102 B raw ·   129,025 B gzip -9 ·   108,291 B brotli
 *
 * plus the engine's own JavaScript, measured over the on-demand chunks of a production build:
 *
 *   engine JS + worker 1,089,082 B raw ·   296,061 B gzip -9 ·   184,499 B brotli
 *
 * What a learner actually transfers depends on what their server negotiates, which is why all
 * three columns are kept rather than one headline figure. The UI must say which column it is
 * quoting.
 */
export interface AssetSize {
  readonly name: string;
  readonly rawBytes: number;
  readonly gzipBytes: number;
  readonly brotliBytes: number;
}

export const ENGINE_ASSETS: ReadonlyArray<AssetSize> = [
  { name: 'pglite.wasm', rawBytes: 9_465_583, gzipBytes: 3_384_163, brotliBytes: 2_652_516 },
  { name: 'pglite.data', rawBytes: 6_298_042, gzipBytes: 1_874_677, brotliBytes: 1_073_607 },
  { name: 'initdb.wasm', rawBytes: 299_102, gzipBytes: 129_025, brotliBytes: 108_291 },
  // The JavaScript that drives all three, plus the worker, measured over the on-demand chunks
  // of a production build on the same date. It belongs in the disclosed total: a learner who
  // opts in downloads it too, and quoting only the WASM would understate the cost.
  { name: 'engine JavaScript and worker', rawBytes: 1_089_082, gzipBytes: 296_061, brotliBytes: 184_499 },
];

const sum = (pick: (a: AssetSize) => number): number =>
  ENGINE_ASSETS.reduce((t, a) => t + pick(a), 0);

export const ENGINE_SIZE = {
  rawBytes: sum((a) => a.rawBytes),
  gzipBytes: sum((a) => a.gzipBytes),
  brotliBytes: sum((a) => a.brotliBytes),
  /** When these figures were taken, so a stale number can be spotted. */
  measuredOn: '2026-12-05',
  packageVersion: '0.6.1',
} as const;

export function formatMiB(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
