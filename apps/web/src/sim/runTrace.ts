import { foreignStacks, problemShape, shownText, structurePictures, traceForeign, type AlgorithmDef, type LearnerTrace } from '@odyssey/engine-dsa/algo';
import { createCppRunner } from '../ide/runners/cpp/cppRunner.js';
import { createJavaRunner } from '../ide/runners/java/javaRunner.js';
import { createPythonRunner } from '../ide/runners/python/pythonRunner.js';
import type { LanguageRunner } from '../ide/runners/types.js';
import type { JudgeRequest, JudgeResponse } from '../studios/dsa/bank/judge.worker.js';
import type { SimLang } from './model.js';
import type { StructStep } from './structure.js';

export type TraceOutcome =
  | {
      readonly ok: true;
      /** The text the step line numbers point into. */
      readonly source: string;
      /** The input this run was given. */
      readonly raw: Raw;
      readonly steps: ReadonlyArray<StructStep>;
      /** Set when the run did not reach its end: it threw an error, or it was too long and was cut. */
      readonly end: { readonly kind: 'error' | 'cut'; readonly text: string } | null;
      /** What the code returned, as text, when it finished. */
      readonly answer: string | null;
    }
  | { readonly ok: false; readonly heading: string; readonly message: string; /** The line of the code at fault, when it is known. */ readonly line?: number | null; /** True when the fault is not in the code: a toolchain that could not start, a run that cannot be recorded. */ readonly notTheCode?: boolean };

type Def = AlgorithmDef<never, never>;
type Raw = Readonly<Record<string, string>>;

/** What is said when a run is cut for length. An endless loop is the usual cause in a learner's own code. */
const cutText = (steps: number): string => `Only the first ${steps.toLocaleString('en')} steps are shown. If the code should have finished by now, look for a loop that never ends.`;

/** A JavaScript source the tracer would not take: a syntax error (with its line), or a line it cannot step through. */
function refusal(refused: string, line: number | null): TraceOutcome {
  const syntax = /^Your code could not be prepared for tracing: (.*?)(?: \(line (\d+)\))?$/s.exec(refused);
  if (syntax !== null) {
    const at = syntax[2] === undefined ? line : Number(syntax[2]);
    return { ok: false, heading: at === null ? 'The code has a syntax error.' : `The code has a syntax error on line ${String(at)}.`, message: syntax[1] ?? refused, line: at };
  }
  return { ok: false, heading: line === null ? 'This code cannot be simulated step by step.' : `Line ${String(line)} cannot be simulated step by step.`, message: refused.replace(/^Line \d+ cannot be traced step by step: /, ''), line };
}

const JS_LIMIT_MS = 8_000;
/** A first C++ compile downloads and starts the compiler; the run itself is short. */
const RUN_LIMIT_MS = 5_000;

/**
 * Runs code for real and returns its recorded steps. JavaScript goes to the judge's worker;
 * Java, C++ and Python go to their in-browser toolchains through the engine's tracer. Nothing
 * runs on the page's own thread, and nothing leaves the browser.
 */
export class TraceRunner {
  private worker: Worker | null = null;
  private readonly runners = new Map<string, LanguageRunner>();
  private seq = 0;

  cancel(): void {
    this.seq++;
    this.worker?.terminate();
    this.worker = null;
    for (const r of this.runners.values()) r.cancel();
  }

  async run(def: Def, lang: SimLang, source: string, raw: Raw): Promise<TraceOutcome | null> {
    this.cancel();
    const mine = this.seq;
    const outcome = lang === 'javascript' ? await this.runJs(def, source, raw) : await this.runCompiled(def, lang, source, raw);
    // A newer request replaced this one: its answer is not wanted.
    return mine === this.seq ? outcome : null;
  }

  private runJs(def: Def, source: string, raw: Raw): Promise<TraceOutcome> {
    return new Promise((resolve) => {
      const w = new Worker(new URL('../studios/dsa/bank/judge.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-sim-trace' });
      this.worker = w;
      const stop = (o: TraceOutcome) => {
        clearTimeout(timer);
        w.terminate();
        if (this.worker === w) this.worker = null;
        resolve(o);
      };
      const timer = setTimeout(() => stop({ ok: false, heading: 'The run did not finish.', message: 'It was stopped after 8 seconds. Look for a loop that never ends.' }), JS_LIMIT_MS);
      w.onerror = (e) => {
        e.preventDefault();
        stop({ ok: false, heading: 'The run could not start.', message: e.message || 'The worker failed.' });
      };
      w.onmessage = (e: MessageEvent<JudgeResponse>) => {
        const r = e.data;
        if (r.op === 'started') return;
        if (r.op === 'fault') return stop({ ok: false, heading: 'The run did not finish.', message: r.message });
        if (r.op !== 'trace') return;
        const t: LearnerTrace = r.trace;
        if (!t.ok && !('refused' in t)) return stop({ ok: false, heading: 'That input is not valid.', message: t.errors.map((x) => x.message).join(' ') });
        if (!t.ok) return stop(refusal(t.refused, t.line));
        stop({
          ok: true,
          source: t.listing,
          raw,
          steps: t.trace.steps.map((s) => ({ line: s.line, vars: s.vars, viz: s.viz, ...(s.stack === undefined ? {} : { stack: s.stack }) })),
          answer: t.threw === null && !t.trace.truncated ? shownAnswer(def, t.trace.output) : null,
          end: t.threw !== null ? { kind: 'error', text: t.threw } : t.trace.truncated ? { kind: 'cut', text: cutText(t.trace.steps.length) } : null,
        });
      };
      w.postMessage({ id: 1, op: 'trace', problem: def.id, source, raw, together: true } satisfies JudgeRequest);
    });
  }

  private async runCompiled(def: Def, lang: Exclude<SimLang, 'javascript'>, source: string, raw: Raw): Promise<TraceOutcome> {
    let runner = this.runners.get(lang);
    if (runner === undefined) {
      runner = lang === 'java' ? createJavaRunner() : lang === 'cpp' ? createCppRunner() : createPythonRunner();
      this.runners.set(lang, runner);
    }
    const r = runner;
    const t = await traceForeign(def as unknown as AlgorithmDef<unknown, unknown>, lang, source, { run: (files, inputs, opts) => r.run(files, inputs, opts) }, raw, { timeoutMs: RUN_LIMIT_MS });
    if (t.kind === 'not-supported') return { ok: false, heading: 'This run cannot be simulated.', message: t.reason, notTheCode: true };
    if (t.kind === 'compile-error') return { ok: false, heading: t.line === null ? 'The code did not compile.' : `The code did not compile: line ${String(t.line)} has an error.`, message: t.message, line: t.line };
    if (t.steps.length === 0) return { ok: false, heading: t.kind === 'error' ? 'The code stopped before its first step.' : 'The run recorded no steps.', message: t.message ?? 'There is nothing to show.' };
    // Calls and returns are told on the line that made them; only executed lines become steps.
    const stacks = foreignStacks(t.steps.map((s) => ({ ...s, vars: s.vars.map(([k, v]) => [k, shownText(v)] as const) })));
    let returned: StructStep['returned'];
    const kept: Array<{ at: number; returned: StructStep['returned'] }> = [];
    t.steps.forEach((s, at) => {
      if (s.event === 'return' && s.returned !== undefined) returned = { func: s.func, value: shownText(s.returned) };
      if (s.event !== 'line') return;
      kept.push({ at, returned });
      returned = undefined;
    });
    const lineSteps = kept.map((k) => t.steps[k.at]!);
    const parsed = def.parse(raw);
    const pictures = structurePictures(source, lineSteps, parsed.ok ? problemShape(parsed.input) : {}, { together: true });
    return {
      ok: true,
      source,
      raw,
      steps: kept.map((k, i): StructStep => {
        const s = lineSteps[i]!;
        const stack = stacks[k.at];
        return { line: s.line, vars: s.vars.map(([name, v]) => [name, shownText(v)] as const), viz: pictures[i] ?? null, ...(stack === undefined ? {} : { stack }), ...(k.returned === undefined ? {} : { returned: k.returned }) };
      }),
      answer: t.kind === 'ok' ? t.answer : null,
      end: t.kind === 'error' ? { kind: 'error', text: t.message ?? 'It failed without a message.' } : t.cut ? { kind: 'cut', text: cutText(kept.length) } : null,
    };
  }
}

/**
 * The learner's answer in words. A problem's own formatter expects the right kind of value; code
 * that returns nothing, or the wrong kind, must still end the simulation with what it returned.
 */
function shownAnswer(def: { format: (o: never) => string }, output: unknown): string {
  if (output === undefined) return 'nothing (the code did not return a value)';
  try {
    return def.format(output as never);
  } catch {
    try {
      return JSON.stringify(output) ?? String(output);
    } catch {
      return String(output);
    }
  }
}
