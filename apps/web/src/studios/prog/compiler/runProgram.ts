import { parseLearner } from '@odyssey/learner-js';
import type { CompilerMessage, LanguageRunner, ProgramResult, RunnerProgress, SourceFile } from '../../../ide/runners/types.js';
import { typedInput, type TapeReels } from '../../../ide/runners/typed.js';
import { joinFiles } from '../../lld/bank/practice/files.js';
import { withInput, withInputs } from './javaInput.js';
import type { JsOut } from './jsRun.worker.js';
import { COMPILER_LANGUAGES, type CompilerLanguage } from './languages.js';

/** One run of the learner's whole program, whatever the language. */
export interface Ran {
  readonly out: string;
  readonly err: string;
  readonly problems: ReadonlyArray<CompilerMessage>;
  readonly end: 'finished' | 'failed' | 'compile-error' | 'too-long' | 'stopped' | 'unavailable';
  /** What went wrong, in words, when something did. */
  readonly why: string | null;
  readonly ms: number;
}

/** The same for a program being typed into: it may also be waiting for the next line. */
export type TypedRan = Omit<Ran, 'end'> & { readonly end: Ran['end'] | 'waiting' };

const LIMIT_MS = 10_000;
const runners = new Map<CompilerLanguage, LanguageRunner>();
let stopJs: (() => void) | null = null;
let stopped = false;

async function runnerFor(language: Exclude<CompilerLanguage, 'javascript'>): Promise<LanguageRunner> {
  const had = runners.get(language);
  if (had !== undefined) return had;
  const made =
    language === 'python'
      ? (await import('../../../ide/runners/python/pythonRunner.js')).createPythonRunner()
      : language === 'java'
        ? (await import('../../../ide/runners/java/javaRunner.js')).createJavaRunner()
        : (await import('../../../ide/runners/cpp/cppRunner.js')).createCppRunner();
  runners.set(language, made);
  return made;
}

export function stopProgram(): void {
  stopped = true;
  stopJs?.();
  for (const r of runners.values()) r.cancel();
}
/** Ends every worker: the page is being left. */
export function closeCompiler(): void {
  stopProgram();
  runners.clear();
}

let jsTape: TapeReels | undefined;
function runJs(source: string, input: string, tape?: TapeReels): Promise<TypedRan> {
  const parsed = parseLearner(`async () => {${source}\n}`);
  if (!parsed.ok) {
    const column = parsed.line === 1 ? Math.max(1, parsed.column - 'async () => {'.length) : parsed.column;
    return Promise.resolve({ out: '', err: '', problems: [{ file: 'main.js', line: Math.min(parsed.line, source.split('\n').length), column, severity: 'error', message: parsed.message }], end: 'compile-error', why: null, ms: 0 });
  }
  return new Promise((resolve) => {
    const w = new Worker(new URL('./jsRun.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-js' });
    const t0 = performance.now();
    let out = '';
    let err = '';
    const done = (end: TypedRan['end'], why: string | null, ms = Math.round(performance.now() - t0)) => {
      clearTimeout(timer);
      w.terminate();
      stopJs = null;
      resolve({ out, err, problems: [], end, why, ms });
    };
    const timer = setTimeout(() => done('too-long', null), LIMIT_MS);
    stopJs = () => done('stopped', null);
    w.onmessage = (e: MessageEvent<JsOut>) => {
      const m = e.data;
      if (m.type === 'end') {
        jsTape = m.tape;
        done(m.waiting === true ? 'waiting' : m.fault === null ? 'finished' : 'failed', m.fault, m.ms);
      }
      else if (out.length + err.length > 1_000_000) done('too-long', 'It printed more than a million characters.');
      else if (m.type === 'out') out += m.text;
      else err += m.text;
    };
    w.onerror = (e) => {
      e.preventDefault();
      done('failed', e.message || 'The program stopped.');
    };
    w.postMessage({ source, input, ...(tape === undefined ? {} : { tape }) });
  });
}

export async function runProgram(language: CompilerLanguage, source: string, input: string, onProgress: (p: RunnerProgress) => void): Promise<Ran> {
  stopped = false;
  if (language === 'javascript') return runJs(source, input) as Promise<Ran>;
  const runner = await runnerFor(language);
  const file = COMPILER_LANGUAGES.find((l) => l.id === language)!.file;
  const files = language === 'java' ? withInput(source) : [{ name: file, content: source }];
  const r = await runner.run(files, [input], { timeoutMs: LIMIT_MS, onProgress });
  return told(r) as Ran;
}

function told(r: ProgramResult): TypedRan {
  const nothing = { out: '', err: '', problems: [], ms: 0 };
  if (r.kind === 'unavailable') return { ...nothing, end: stopped ? 'stopped' : 'unavailable', why: stopped ? null : r.reason };
  if (r.kind === 'compile-error') return { ...nothing, problems: r.messages, end: 'compile-error', why: null };
  const one = r.runs.at(-1);
  if (one === undefined) return { ...nothing, end: 'stopped', why: null };
  const failed = one.waiting !== true && (one.fault !== null || (one.exitCode ?? 0) !== 0);
  return { out: one.stdout, err: one.stderr, problems: r.messages.filter((m) => m.severity === 'error'), end: one.waiting === true ? 'waiting' : one.timedOut ? 'too-long' : failed ? 'failed' : 'finished', why: one.fault ?? (failed && one.stderr.trim() === '' ? `The program ended with code ${String(one.exitCode)}.` : null), ms: one.ms };
}

/**
 * Runs a program of any number of files on the lines typed so far. The first call compiles it;
 * a later one for the same files (`again`) repeats the compiled program with one line more.
 */
export async function runTyped(language: CompilerLanguage, files: ReadonlyArray<SourceFile>, typed: { readonly text: string; readonly over: boolean; readonly again: boolean }, onProgress: (p: RunnerProgress) => void): Promise<TypedRan> {
  stopped = false;
  const input = typedInput(typed.text, typed.over);
  if (language === 'javascript') {
    const joined = joinFiles(files, 'main.js');
    const r = await runJs(joined.source, input, typed.again ? (jsTape ?? {}) : undefined);
    return {
      ...r,
      problems: r.problems.map((p) => {
        const at = joined.locate(p.line);
        return at === null ? p : { ...p, ...at };
      }),
    };
  }
  const runner = await runnerFor(language);
  return told(await runner.run(language === 'java' ? withInputs(files) : files, [input], { timeoutMs: LIMIT_MS, onProgress, again: typed.again }));
}
