/**
 * The learner's own C++/Java/Python code, traced and counted for real (design: STUDIO-DEPTH-PLAN,
 * "[B] Design: tracing and growth …").
 *
 * All three languages are live. Python runs the learner's code under `sys.settrace`. C++ and Java
 * go through the source rewriter (rewriter.ts), which puts a step call at the start of every
 * statement, on the statement's own line, so compiler line numbers do not move; the calls land in
 * the small `ody` / `Ody` runtime (ody-runtime.ts). In trace mode a step carries the watched
 * variables, in count mode it only counts.
 *
 * Output after the answer: `@@ODYSSEY-TRACE@@`, then (trace mode) one JSON line
 * `{ steps: [{ l, v: [[name, ShownValue]…] }], cut }`, then `@@ODYSSEY-STEPS@@ <count>`.
 */
import { seeded } from '../../inputs.js';
import type { AlgorithmDef } from '../../types.js';

type Raw = Readonly<Record<string, string>>;
import { compileCounted } from '../count.js';
import { fit, inputSize, type Fit } from '../growth.js';
import { DEFAULT_SIZES, SIZED_INPUTS } from '../sized/index.js';
import type { RecordedHeap } from '../learner-picture.js';
import type { AnyStyleStep, ShownValue } from '../trace-learner.js';
import { RESULT_MARKER, cppProgram, encodeInput, javaProgram, splitOutput, type Lang } from './harness.js';
import { foreignSupport, type ProgramRunner } from './judge-foreign.js';
import { pythonProgram } from './python.js';

type Def = AlgorithmDef<unknown, unknown>;

export const TRACE_MARKER = '@@ODYSSEY-TRACE@@';
export const STEPS_MARKER = '@@ODYSSEY-STEPS@@';
export const TRACE_CAP = 2000;

export type ForeignTrace =
  | { readonly kind: 'not-supported'; readonly reason: string }
  | { readonly kind: 'compile-error'; readonly message: string; readonly line: number | null }
  | {
      readonly kind: 'ok' | 'error';
      /** The answer JSON the program printed (ok), or null. */
      readonly answer: string | null;
      readonly message: string | null;
      readonly printed: string;
      readonly steps: ReadonlyArray<ForeignStep>;
      /** True when the trace stopped at TRACE_CAP steps (the run itself went on). */
      readonly cut: boolean;
      /** Executed lines of the learner's code. */
      readonly count: number | null;
    };

const program = (lang: Lang, sig: Parameters<typeof pythonProgram>[0], source: string, mode: 'trace' | 'count') =>
  lang === 'python' ? pythonProgram(sig, source, mode) : lang === 'java' ? javaProgram(sig, source, mode) : cppProgram(sig, source, mode);

/** Reads the trace block a trace/count-mode program printed. */
export interface ForeignStep extends AnyStyleStep {
  /** What happened: a statement ran, a function of the learner's was entered, or one returned. */
  readonly event: 'line' | 'call' | 'return';
  /** The function the step is in, as the learner named it ('solve' for the top call). */
  readonly func: string;
  /** How deep the call stack of the learner's own functions is: 1 inside solve, 2 one call down. */
  readonly depth: number;
  /** On a `call` step, the function's parameter names. */
  readonly params?: ReadonlyArray<string>;
  /** Set when the node picture could not be recorded here: the record is `full`, or memory the trace cannot read is `hidden`. */
  readonly unread?: 'full' | 'hidden';
  /** On a `return` step, the value returned. */
  readonly returned?: ShownValue;
}

/** A C++ run sends each step as it is recorded, on a line of its own (see `sync` in the runtime). */
export const PART_MARKER = '@@ODYSSEY-PART@@';
const PART = /\n@@ODYSSEY-PART@@([^\n]*)\n/g;

/** A program's output without the step parts a C++ run wrote into it. */
export function withoutParts(stdout: string): string {
  return stdout.includes(PART_MARKER) ? stdout.replace(/\r\n/g, '\n').replace(PART, '') : stdout;
}

type RawHeap = { r: RecordedHeap['refs']; g: RecordedHeap['groups']; c: boolean; n?: RecordedHeap['nodes'] };
type RawStep = { l: number; k?: string; f?: string; d?: number; r?: ShownValue; v: Array<[string, ShownValue?]>; h?: RawHeap; p?: string[]; x?: 'full' | 'hidden' };

function readSteps(raw: ReadonlyArray<RawStep>): ForeignStep[] {
  // Node records are sent only when they change; a step without `h` has none.
  let nodes: RecordedHeap['nodes'] = [];
  // A variable sent by name alone still holds what it held when it was last sent.
  const held = new Map<string, ShownValue>();
  const value = (name: string, sent: ShownValue | undefined): ShownValue => {
    if (sent !== undefined) held.set(name, sent);
    return sent ?? held.get(name) ?? { kind: 'primitive', text: '' };
  };
  return raw.map((s, index) => ({
    index,
    ...(s.h === undefined ? {} : { heap: { nodes: (nodes = s.h.n ?? nodes), refs: s.h.r, groups: s.h.g, cut: s.h.c } }),
    line: s.l,
    event: s.k === 'call' || s.k === 'return' ? s.k : 'line',
    func: s.f ?? 'solve',
    depth: s.d ?? 1,
    ...(s.r === undefined ? {} : { returned: s.r }),
    ...(s.p === undefined ? {} : { params: s.p }),
    ...(s.x === undefined ? {} : { unread: s.x }),
    vars: s.v.map(([k, v]) => [k, value(k, v)] as const),
  }));
}

/** The steps a run sent part by part. A last part cut off by the output limit is left out. */
function readParts(parts: string[]): { steps: ForeignStep[]; whole: boolean } {
  for (let keep = parts.length; keep > 0; keep--) {
    try {
      return { steps: readSteps(JSON.parse(`[${parts.slice(0, keep).join('')}]`) as RawStep[]), whole: keep === parts.length };
    } catch {
      // the last part kept is not whole: try without it
    }
  }
  return { steps: [], whole: parts.length === 0 };
}

export function readTrace(stdout: string): { steps: ForeignStep[]; cut: boolean; count: number | null } {
  const all = stdout.replace(/\r\n/g, '\n');
  const parts = [...all.matchAll(PART)].map((m) => m[1] ?? '');
  const sent = readParts(parts);
  const text = all.replace(PART, '');
  const at = text.lastIndexOf(TRACE_MARKER);
  // No end-of-run record: the run died (a C++ fault) or was stopped. What it had sent is what there is.
  if (at < 0) return { steps: sent.steps, cut: !sent.whole, count: null };
  const lines = text.slice(at + TRACE_MARKER.length).split('\n').filter((l) => l.length > 0);
  let steps: ForeignStep[] = sent.steps;
  let cut = !sent.whole;
  let count: number | null = null;
  for (const l of lines) {
    // Printing past the output limit cuts the record off mid-line: there is then nothing to read.
    if (l.startsWith('{') && !l.endsWith('}')) cut = true;
    else if (l.startsWith(STEPS_MARKER)) count = Number(l.slice(STEPS_MARKER.length).trim());
    else if (l.startsWith('{')) {
      const t = JSON.parse(l) as { steps: RawStep[]; cut: boolean; parts?: boolean };
      if (t.parts !== true) steps = readSteps(t.steps);
      cut = t.cut || (t.parts === true && !sent.whole);
    }
  }
  return { steps, cut, count };
}

/** Runs the learner's code on one raw input and returns every step it took. */
export async function traceForeign(def: Def, lang: Lang, source: string, runner: ProgramRunner, raw: Raw, opts: { readonly timeoutMs?: number } = {}): Promise<ForeignTrace> {
  const s = foreignSupport(def);
  if (!s.ok || !s.languages.includes(lang)) return { kind: 'not-supported', reason: s.ok ? `This problem is not offered in ${lang === 'cpp' ? 'C++' : lang === 'java' ? 'Java' : 'Python'}.` : s.reason };
  const p = def.parse(raw);
  if (!p.ok) return { kind: 'not-supported', reason: 'That input does not parse for this problem.' };
  const input = [encodeInput(s.signature, p.input as Record<string, unknown>, lang)];
  const limits = { timeoutMs: opts.timeoutMs ?? 5_000 };
  let res = await runner.run(program(lang, s.signature, source, 'trace'), input, limits);
  // The Java compiler itself broke on the recorded form of a correct program: record it the other way.
  if (lang === 'java' && res.kind === 'compile-error' && res.messages.some((m) => m.message.includes('internal exception'))) res = await runner.run(javaProgram(s.signature, source, 'trace', true), input, limits);
  if (res.kind === 'unavailable') return { kind: 'not-supported', reason: res.reason };
  if (res.kind === 'compile-error') {
    // A line number means something only in the learner's own file.
    const errors = res.messages.filter((m) => m.severity === 'error');
    const mine = errors.find((m) => m.file === s.solutionFile[lang]);
    const first = mine ?? errors[0];
    return { kind: 'compile-error', message: first?.message ?? 'The program did not compile.', line: mine !== undefined && mine.line > 0 ? mine.line : null };
  }
  const run = res.runs[0];
  if (run === undefined) return { kind: 'not-supported', reason: 'The runner returned no run.' };
  const t = readTrace(run.stdout);
  const own = withoutParts(run.stdout);
  const beforeTrace = own.includes(TRACE_MARKER) ? own.slice(0, own.lastIndexOf(TRACE_MARKER)) : own;
  const { printed, answer } = splitOutput(beforeTrace.includes(RESULT_MARKER) ? beforeTrace : `${beforeTrace}`);
  const failed = run.fault !== null || run.timedOut || (run.exitCode !== 0 && run.exitCode !== null);
  return {
    kind: failed ? 'error' : 'ok',
    answer: failed ? null : answer,
    message: run.fault ?? (run.timedOut ? 'Stopped: too slow for this input.' : failed ? run.stderr.trim().split('\n').pop() ?? 'The program failed.' : null),
    printed,
    steps: t.steps,
    cut: t.cut,
    count: t.count,
  };
}

export type ForeignGrowth =
  | { readonly kind: 'not-supported'; readonly reason: string }
  | { readonly kind: 'compile-error'; readonly message: string; readonly line: number | null }
  | { readonly kind: 'too-narrow'; readonly sizes: ReadonlyArray<number> }
  | {
      readonly kind: 'measured';
      readonly points: ReadonlyArray<{ readonly size: number; readonly learner: number | null; readonly optimal: number }>;
      readonly learner: Fit | null;
      /** The problem's own optimal listing (JavaScript), counted by the JS counter: compare shapes, not raw numbers. */
      readonly optimal: Fit | null;
      readonly verdict: string;
      readonly caveats: ReadonlyArray<string>;
    };

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
};

/** Counts the learner's executed lines over generated and sized inputs and fits their growth. */
export async function growthForeign(def: Def, lang: Lang, source: string, runner: ProgramRunner, opts: { readonly samples?: number; readonly seed?: number; readonly timeoutMs?: number } = {}): Promise<ForeignGrowth> {
  const s = foreignSupport(def);
  if (!s.ok || !s.languages.includes(lang)) return { kind: 'not-supported', reason: s.ok ? `This problem is not offered in ${lang === 'cpp' ? 'C++' : lang === 'java' ? 'Java' : 'Python'}.` : s.reason };
  const rand = seeded((opts.seed ?? 0x9a0) + def.id.length * 131);
  const inputs: unknown[] = [];
  for (let k = 0; k < (opts.samples ?? 40); k++) {
    const p = def.parse(def.generate(rand));
    if (p.ok) inputs.push(p.input);
  }
  const sized = SIZED_INPUTS.get(def.id);
  if (sized !== undefined) for (const n of sized.sizes ?? DEFAULT_SIZES) for (let k = 0; k < 2; k++) inputs.push(sized.make(rand, n));
  const optimal = compileCounted(def.listing);
  const budget = { steps: 5_000_000, ms: 2_000 };
  const res = await runner.run(program(lang, s.signature, source, 'count'), inputs.map((x) => encodeInput(s.signature, x as Record<string, unknown>, lang)), { timeoutMs: opts.timeoutMs ?? 5_000 });
  if (res.kind === 'unavailable') return { kind: 'not-supported', reason: res.reason };
  if (res.kind === 'compile-error') {
    const first = res.messages.find((m) => m.severity === 'error');
    return { kind: 'compile-error', message: first?.message ?? 'The program did not compile.', line: first?.line ?? null };
  }
  const bySize = new Map<number, { l: number[]; o: number[] }>();
  inputs.forEach((x, i) => {
    const run = res.runs[i];
    const o = optimal.run(structuredClone(x), budget);
    if (!o.ok) return;
    const size = inputSize(x);
    const slot = bySize.get(size) ?? { l: [], o: [] };
    slot.o.push(o.steps);
    const c = run === undefined || run.fault !== null || run.timedOut ? null : readTrace(run.stdout).count;
    if (c !== null && Number.isFinite(c)) slot.l.push(c);
    bySize.set(size, slot);
  });
  const sizes = [...bySize.keys()].sort((a, b) => a - b);
  const usable = sizes.filter((x) => x >= 1);
  if (usable.length < 3 || (usable[usable.length - 1] ?? 0) < 2 * (usable[0] ?? 1)) return { kind: 'too-narrow', sizes };
  const points = sizes.map((size) => {
    const v = bySize.get(size) ?? { l: [], o: [] };
    return { size, learner: v.l.length > 0 ? median(v.l) : null, optimal: median(v.o) };
  });
  const fl = fit(points.flatMap((p) => (p.learner === null ? [] : [{ size: p.size, steps: p.learner }])));
  const fo = fit(points.flatMap((p) => (p.learner === null ? [] : [{ size: p.size, steps: p.optimal }])));
  let verdict: string;
  if (fl === null) verdict = 'Your code did not finish on enough sizes to estimate its growth.';
  else if (fo === null) verdict = `Your executed lines grow ${fl.label}.`;
  else if (fl.shape === fo.shape && Math.abs(fl.exponent - fo.exponent) <= 0.35) verdict = `Your steps grow like the optimal solution's (${fl.label}).`;
  else if (fl.shape === 'exponential' || fl.exponent > fo.exponent) verdict = `Your steps grow faster than the optimal solution's (${fl.label} against ${fo.label}).`;
  else verdict = `Your counted steps grow more slowly than the optimal solution's (${fl.label} against ${fo.label}). Work inside built-ins (sorted, in on a list, slicing) is one line here, so check those before trusting it.`;
  return {
    kind: 'measured',
    points,
    learner: fl,
    optimal: fo,
    verdict,
    caveats: [
      lang === 'python'
        ? 'A step here is one executed line of your Python code (sys.settrace line events). A built-in call such as sorted() or x in list is one line however much work it does.'
        : `A step here is one statement of your ${lang === 'cpp' ? 'C++' : 'Java'} code. A library call such as ${lang === 'cpp' ? 'std::sort or a map lookup' : 'Arrays.sort or a HashMap lookup'} is one step however much work it does, and a statement the rewriter could not instrument is not counted.`,
      "The optimal numbers are the problem's own JavaScript listing counted by the JavaScript counter on the same inputs, so compare the shapes (the exponents), not the raw numbers.",
      sized === undefined ? "Inputs stay within this problem's limits." : 'Some inputs go past the limits, built only to measure growth.',
    ],
  };
}
