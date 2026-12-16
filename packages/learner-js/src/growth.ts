/**
 * A growth rate fitted to counted steps.
 *
 * Given (n, steps) pairs measured by running code, the slope of the least-squares line through
 * (log n, log steps) is the exponent k in steps ≈ c·n^k over the sizes that were run. It is a
 * measurement of these runs, not a proof of complexity: a log factor shows up as a slope a little
 * above the whole number, and small n is dominated by constant work. The interface prints the
 * points beside the fitted number so a learner can judge the fit themselves.
 */
export interface GrowthFit {
  /** The fitted exponent k. */
  readonly exponent: number;
  /** How well a straight line fits the log–log points, 0–1 (the square of the correlation). */
  readonly r2: number;
  readonly points: ReadonlyArray<{ readonly n: number; readonly steps: number }>;
}

/** Points with n ≥ 2 and steps ≥ 1 are used; fewer than 3 distinct sizes gives no fit. */
export function fitGrowth(points: ReadonlyArray<{ readonly n: number; readonly steps: number }>): GrowthFit | null {
  const usable = points.filter((p) => p.n >= 2 && p.steps >= 1);
  if (new Set(usable.map((p) => p.n)).size < 3) return null;
  const xs = usable.map((p) => Math.log(p.n));
  const ys = usable.map((p) => Math.log(p.steps));
  const mean = (a: number[]): number => a.reduce((s, v) => s + v, 0) / a.length;
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < xs.length; i++) {
    const dx = (xs[i] ?? 0) - mx;
    const dy = (ys[i] ?? 0) - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0) return null;
  const exponent = sxy / sxx;
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  return { exponent, r2, points: usable };
}

/** The exponent in words, never stronger than the measurement: "close to n²" rather than "O(n²)". */
export function describeGrowth(fit: GrowthFit): string {
  const k = fit.exponent;
  const near = [
    { k: 0, words: 'about constant' },
    { k: 0.5, words: 'close to √n' },
    { k: 1, words: 'close to linear (n¹)' },
    { k: 1.5, words: 'between linear and quadratic' },
    { k: 2, words: 'close to quadratic (n²)' },
    { k: 3, words: 'close to cubic (n³)' },
  ].reduce((best, c) => (Math.abs(c.k - k) < Math.abs(best.k - k) ? c : best));
  return `Measured growth exponent ${k.toFixed(2)}: ${near.words} over n = ${String(Math.min(...fit.points.map((p) => p.n)))}–${String(Math.max(...fit.points.map((p) => p.n)))}.`;
}
