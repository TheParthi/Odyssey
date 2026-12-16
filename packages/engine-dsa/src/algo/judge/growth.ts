import { seeded } from '../inputs.js';
import type { AlgorithmDef } from '../types.js';
import { CompileError, compileCounted, type Budget, type Counted } from './count.js';
import { DEFAULT_SIZES, SIZED_INPUTS, type SizedInput } from './sized/index.js';

type Def = AlgorithmDef<unknown, unknown>;

/**
 * An honest growth estimate: how the number of steps grows as the input grows, for the learner's
 * code beside the problem's own brute-force and optimal listings, all counted the same way
 * (see `count.ts`) on the same inputs.
 *
 * What it can and cannot say is part of the result (`caveats`): inputs stay within the problem's
 * stated limits, which are small so traces stay watchable; built-in methods count as one step;
 * and an exponent fitted over a short range of sizes is an estimate, not a proof.
 */

export interface GrowthPoint {
  /** Input size: total elements of the arrays and strings in the input; or the number itself when the input is only numbers. */
  readonly size: number;
  /** Median steps at this size. null when the code did not finish on any input of this size. */
  readonly learner: number | null;
  readonly brute: number | null;
  readonly optimal: number;
  /** How many inputs of this size were measured. */
  readonly samples: number;
}

export interface Fit {
  /** Fitted exponent k in steps ≈ c · size^k. */
  readonly exponent: number;
  /** Fitted growth factor per extra unit of size, from ln(steps) ≈ a + b · size; `Math.exp(b)`. */
  readonly factor: number;
  /** Which model fits better. */
  readonly shape: 'polynomial' | 'exponential';
  /** Plain-words label, e.g. "about n²". */
  readonly label: string;
}

export type GrowthReport =
  | { readonly kind: 'compile-error'; readonly message: string; readonly line: number | null }
  | { readonly kind: 'too-narrow'; readonly sizes: ReadonlyArray<number>; readonly caveats: ReadonlyArray<string> }
  | {
      readonly kind: 'measured';
      readonly points: ReadonlyArray<GrowthPoint>;
      readonly learner: Fit | null;
      readonly brute: Fit | null;
      readonly optimal: Fit;
      /** The learner's steps over the optimal's at the largest size both finished. */
      readonly ratioAtLargest: number | null;
      /** The optimal listing fitted over only the sizes your code finished, so the two fits compare like for like. */
      readonly optimalOnYourSizes: Fit | null;
      /** The first larger size where your code ran out of budget and the optimal did not, with the optimal's steps there. */
      readonly outOfBudgetAt: { readonly size: number; readonly optimalSteps: number } | null;
      readonly verdict: string;
      readonly caveats: ReadonlyArray<string>;
    };

/** The input's size, as described on `GrowthPoint.size`. */
export function inputSize(input: unknown): number {
  let total = 0;
  let sawCollection = false;
  let maxNumber = 0;
  const seen = new Set<object>();
  const walk = (v: unknown, depth: number): void => {
    if (depth > 64) return;
    if (typeof v === 'string') {
      sawCollection = true;
      total += v.length;
    } else if (typeof v === 'number') {
      maxNumber = Math.max(maxNumber, Math.abs(v));
    } else if (Array.isArray(v)) {
      sawCollection = true;
      if (v.every((x) => !Array.isArray(x))) total += v.length;
      for (const x of v) if (typeof x === 'object' && x !== null) walk(x, depth + 1);
    } else if (v !== null && typeof v === 'object') {
      if (seen.has(v)) return;
      seen.add(v);
      const isNode = 'val' in v || 'next' in v || 'left' in v || 'right' in v || 'children' in v;
      if (isNode) {
        sawCollection = true;
        total++;
      }
      for (const x of Object.values(v as Record<string, unknown>)) {
        if (isNode && typeof x === 'number') continue;
        walk(x, depth + 1);
      }
    }
  };
  walk(input, 0);
  return sawCollection ? total : Math.round(maxNumber);
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
}

function lsq(xs: ReadonlyArray<number>, ys: ReadonlyArray<number>): { slope: number; r2: number } {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let k = 0; k < n; k++) {
    const dx = (xs[k] ?? 0) - mx;
    const dy = (ys[k] ?? 0) - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  const slope = sxx === 0 ? 0 : sxy / sxx;
  const r2 = sxx === 0 || syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  return { slope, r2 };
}

const SUPER = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶'];

/** Fits steps against size. Needs at least three sizes ≥ 1 with a positive step count. */
export function fit(points: ReadonlyArray<{ readonly size: number; readonly steps: number }>): Fit | null {
  const ps = points.filter((p) => p.size >= 1 && p.steps > 0);
  if (ps.length < 3) return null;
  const poly = lsq(ps.map((p) => Math.log(p.size)), ps.map((p) => Math.log(p.steps)));
  const expo = lsq(ps.map((p) => p.size), ps.map((p) => Math.log(p.steps)));
  const k = Math.max(0, poly.slope);
  const exponential = expo.slope > 0.25 && expo.r2 > poly.r2 + 0.02 && k > 2.5;
  let label: string;
  if (exponential) label = `exponential, about ×${Math.exp(expo.slope).toFixed(2)} per extra item`;
  else if (k < 0.35) label = 'about flat (constant or logarithmic)';
  else {
    const whole = Math.round(k);
    const near = Math.abs(k - whole) <= 0.3 && whole >= 1 && whole < SUPER.length;
    label = near ? `about n${whole === 1 ? '' : (SUPER[whole] ?? '')}` : `between n${k < 1 ? '⁰' : SUPER[Math.floor(k)] ?? ''} and n${SUPER[Math.ceil(k)] ?? ''} (exponent ${k.toFixed(2)})`;
    if (label === 'about n¹') label = 'about n';
  }
  return { exponent: Number(k.toFixed(2)), factor: Number(Math.exp(expo.slope).toFixed(3)), shape: exponential ? 'exponential' : 'polynomial', label };
}

function countedOrNull(src: string): Counted | null {
  try {
    return compileCounted(src);
  } catch {
    return null;
  }
}

export interface GrowthOptions {
  /** Generated inputs to measure. Default 80. */
  readonly samples?: number;
  readonly seed?: number;
  readonly budget?: Budget;
  /** Inputs past the limits, for growth only. Default: the problem's entry in SIZED_INPUTS; null for none. */
  readonly sized?: SizedInput | null;
}

/** Measures `source` against the problem's own brute-force and optimal listings. */
export function measureGrowth(def: Def, source: string, opts: GrowthOptions = {}): GrowthReport {
  let learner: Counted;
  try {
    learner = compileCounted(source);
  } catch (e) {
    if (e instanceof CompileError) return { kind: 'compile-error', message: e.message, line: e.line };
    throw e;
  }
  const optimal = compileCounted(def.listing);
  const bruteListing = def.approaches?.find((a) => a.key === 'brute')?.listing;
  const brute = bruteListing === undefined ? null : countedOrNull(bruteListing);
  const budget = opts.budget ?? { steps: 500_000, ms: 1_000 };
  const rand = seeded((opts.seed ?? 0x9a0) + def.id.length * 131);
  const bySize = new Map<number, { l: number[]; b: number[]; o: number[]; n: number }>();
  const samples = opts.samples ?? 80;
  // Past the limits, a listing that ran out of budget at one size is not run again at a larger one.
  let learnerGaveUp = false;
  let outOfBudgetAt: { size: number; optimalSteps: number } | null = null;
  let bruteGaveUp = false;
  const measure = (input: unknown, larger = false): boolean => {
    const size = inputSize(input);
    const o = optimal.run(structuredClone(input), budget);
    if (!o.ok) return false;
    const l = learnerGaveUp ? null : learner.run(structuredClone(input), budget);
    const b = bruteGaveUp ? undefined : brute?.run(structuredClone(input), budget);
    if (larger && l !== null && !l.ok) {
      learnerGaveUp = true;
      // Evidence only when the step count (not the clock) stopped it and the optimal used a tenth of the budget or less.
      if (l.kind === 'limit' && l.reason === 'steps' && o.steps * 10 <= budget.steps) outOfBudgetAt ??= { size, optimalSteps: o.steps };
    }
    if (larger && b !== undefined && !b.ok) bruteGaveUp = true;
    const slot = bySize.get(size) ?? { l: [], b: [], o: [], n: 0 };
    slot.n++;
    slot.o.push(o.steps);
    if (l?.ok === true) slot.l.push(l.steps);
    if (b?.ok === true) slot.b.push(b.steps);
    bySize.set(size, slot);
    return true;
  };
  for (let k = 0; k < samples; k++) {
    const parsed = def.parse(def.generate(rand));
    if (!parsed.ok) continue;
    measure(parsed.input);
  }
  const withinLimits = [...bySize.keys()].sort((a, b) => a - b);
  // Past the limits: the problem's sized inputs, when it has them (growth only; never judged).
  const sized = opts.sized === undefined ? SIZED_INPUTS.get(def.id) : (opts.sized ?? undefined);
  let sizedUsed = 0;
  if (sized !== undefined) {
    for (const n of sized.sizes ?? DEFAULT_SIZES) {
      for (let k = 0; k < 3; k++) if (measure(sized.make(rand, n), true)) sizedUsed++;
    }
  }
  const sizes = [...bySize.keys()].sort((a, b) => a - b);
  const caveats = [
    sizedUsed === 0
      ? `Inputs stay within this problem's limits (sizes ${String(sizes[0] ?? 0)}–${String(sizes[sizes.length - 1] ?? 0)} here), which are small so every trace stays watchable; the fitted exponent is an estimate over that range, not a proof.`
      : `Sizes ${String(withinLimits[0] ?? 0)}–${String(withinLimits[withinLimits.length - 1] ?? 0)} come from this problem's own limits; ${String(sizedUsed)} larger inputs, up to size ${String(sizes[sizes.length - 1] ?? 0)}, were built only to measure growth (they go past the limits, so they are never judged or traced). The fitted exponent is an estimate over that range, not a proof.`,
    'A step is one loop test, one item of a for…of / for…in, or one call of a function with a { … } body; built-in array and string methods that walk their length (sort as n·log n, includes, indexOf, slice, map, split …) are charged that length. Map and Set operations and spreads like [...a] or Math.max(...a) count as one step, so code that leans on them looks cheaper here than it is.',
    'The brute-force and optimal numbers are this problem\'s own listings, counted the same way on the same inputs.',
  ];
  const usable = sizes.filter((s) => s >= 1);
  if (usable.length < 3 || (usable[usable.length - 1] ?? 0) < 2 * (usable[0] ?? 1)) return { kind: 'too-narrow', sizes, caveats };
  const points: GrowthPoint[] = sizes.map((size) => {
    const s = bySize.get(size) ?? { l: [], b: [], o: [], n: 0 };
    return { size, learner: s.l.length > 0 ? median(s.l) : null, brute: s.b.length > 0 ? median(s.b) : null, optimal: median(s.o), samples: s.n };
  });
  const fitOf = (pick: (p: GrowthPoint) => number | null): Fit | null =>
    fit(points.flatMap((p) => {
      const v = pick(p);
      return v === null ? [] : [{ size: p.size, steps: v }];
    }));
  const fl = fitOf((p) => p.learner);
  const fb = brute === null ? null : fitOf((p) => p.brute);
  const fo = fitOf((p) => p.optimal) ?? { exponent: 0, factor: 1, shape: 'polynomial' as const, label: 'about flat (constant or logarithmic)' };
  // Like for like: the optimal over the sizes the learner's code finished.
  const foL = fitOf((p) => (p.learner === null ? null : p.optimal));
  const fc = foL ?? fo;
  const both = points.filter((p) => p.learner !== null && p.optimal > 0);
  const last = both[both.length - 1];
  const ratio = last === undefined || last.learner === null ? null : Number((last.learner / last.optimal).toFixed(2));
  // Assigned inside `measure`; read through a typed copy (TypeScript does not track closure writes).
  const oob = outOfBudgetAt as { size: number; optimalSteps: number } | null;
  let verdict: string;
  if (fl === null) verdict = 'Your code did not finish on enough sizes to estimate its growth.';
  else {
    const close = (a: Fit, b: Fit): boolean => a.shape === b.shape && Math.abs(a.exponent - b.exponent) <= 0.35;
    if (oob !== null) verdict = `Your code ran out of the step budget (${budget.steps.toLocaleString('en-US')}) at size ${String(oob.size)}, where the optimal solution needed ${oob.optimalSteps.toLocaleString('en-US')} steps: it grows faster than the optimal (${fl.label} over the sizes it finished, against ${fc.label}).`;
    else if (close(fl, fc)) verdict = `Your steps grow like the optimal solution's (${fl.label}).`;
    else if (fl.shape === 'polynomial' && (fc.shape === 'exponential' || fl.exponent < fc.exponent)) verdict = `Your counted steps grow more slowly than the optimal solution's (${fl.label} against ${fc.label}). Over these small sizes that can be real, or it can be work hidden in uncounted operations (Map/Set, spreads); check them before trusting it.`;
    else if (fb !== null && close(fl, fb)) verdict = `Your steps grow like the brute force (${fl.label}), not like the optimal solution (${fc.label}).`;
    else verdict = `Your steps grow ${fl.label}; the optimal solution grows ${fo.label}${fb === null ? '' : ` and the brute force ${fb.label}`}.`;
  }
  return { kind: 'measured', points, learner: fl, brute: fb, optimal: fo, ratioAtLargest: ratio, optimalOnYourSizes: foL, outOfBudgetAt: oob, verdict, caveats };
}
