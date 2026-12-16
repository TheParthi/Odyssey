import type { AlgorithmDef } from '../../types.js';
import { judgeTests } from '../judge.js';
import { rawSize, shrinkCandidates } from '../shrink.js';
import { PYTHON_SOLUTION_FILE, pythonProgram, pythonStarter } from './python.js';
import { CPP_SOLUTION_FILE, JAVA_SOLUTION_FILE, cppProgram, cppStarter, encodeInput, javaProgram, javaStarter, splitOutput, type Lang } from './harness.js';
import { jsonSignatureOf, signatureOf, type Signature } from './signature.js';

type Raw = Readonly<Record<string, string>>;
type Def = AlgorithmDef<unknown, unknown>;

/**
 * Judging C++ and Java. The problem side is unchanged (the same tests, oracle and `format` as for
 * JavaScript); only running the learner's code differs. It goes through a `ProgramRunner`: the web
 * app's compiled-language runner (apps/web/src/ide/runners/types.ts), restated here structurally so
 * engine-dsa does not depend on the web app.
 *
 * There is no step counter for compiled code, so a test that runs too long is reported by the
 * runner's clock. Growth and the own-code trace are separate, explicit runs (trace-foreign.ts); the
 * report says so (`NOT_COUNTED`).
 */

export const NOT_COUNTED = 'Submit does not count steps in Java, C++ or Python: each test is held to the clock instead. To see how your code grows, open Growth and press Measure growth; to watch it run on one input, press Simulate.';

export interface ForeignFile {
  readonly name: string;
  readonly content: string;
}

export interface ForeignMessage {
  readonly file: string;
  readonly line: number;
  readonly column: number;
  readonly severity: 'error' | 'warning' | 'note';
  readonly message: string;
}

export interface ForeignRun {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number | null;
  readonly ms: number;
  readonly timedOut: boolean;
  readonly fault: string | null;
}

export type ForeignProgramResult =
  | { readonly kind: 'compile-error'; readonly messages: ReadonlyArray<ForeignMessage>; readonly compileMs: number }
  | { readonly kind: 'ran'; readonly messages: ReadonlyArray<ForeignMessage>; readonly compileMs: number; readonly runs: ReadonlyArray<ForeignRun> }
  | { readonly kind: 'unavailable'; readonly reason: string };

/** The runner the judge needs: compile `files`, run once per input, one result per input in order. */
export interface ProgramRunner {
  run(files: ReadonlyArray<ForeignFile>, inputs: ReadonlyArray<string>, opts: { readonly timeoutMs: number }): Promise<ForeignProgramResult>;
}

/** Whether a problem can be offered in C++ and Java, with its starter code, or why not. */
export type ForeignSupport =
  | {
      readonly ok: true;
      readonly signature: Signature;
      /** The languages offered. All three, or only Python for a problem over arbitrary JSON values. */
      readonly languages: ReadonlyArray<Lang>;
      /** '' for a language not offered. */
      readonly starter: Readonly<Record<Lang, string>>;
      readonly solutionFile: Readonly<Record<Lang, string>>;
    }
  | { readonly ok: false; readonly reason: string };

const supportCache = new Map<string, ForeignSupport>();

export function foreignSupport(def: Def): ForeignSupport {
  const hit = supportCache.get(def.id);
  if (hit !== undefined) return hit;
  const s = signatureOf(def);
  const files = { cpp: CPP_SOLUTION_FILE, java: JAVA_SOLUTION_FILE, python: PYTHON_SOLUTION_FILE };
  let r: ForeignSupport;
  if (s.ok) r = { ok: true, signature: s.signature, languages: ['cpp', 'java', 'python'], starter: { cpp: cppStarter(s.signature), java: javaStarter(s.signature), python: pythonStarter(s.signature) }, solutionFile: files };
  else {
    const j = jsonSignatureOf(def);
    r = j.ok
      ? { ok: true, signature: j.signature, languages: ['cpp', 'java', 'python'], starter: { cpp: cppStarter(j.signature), java: javaStarter(j.signature), python: pythonStarter(j.signature) }, solutionFile: files }
      : { ok: false, reason: `Only JavaScript for this problem: ${s.reason}.` };
  }
  supportCache.set(def.id, r);
  return r;
}

/** The program files for one language, around the learner's code. */
export function foreignProgram(lang: Lang, sig: Signature, source: string): ReadonlyArray<ForeignFile> {
  return lang === 'cpp' ? cppProgram(sig, source) : lang === 'java' ? javaProgram(sig, source) : pythonProgram(sig, source);
}

export interface ForeignOutcome {
  readonly name: string;
  readonly visible: boolean;
  readonly raw: Raw;
  readonly status: 'pass' | 'wrong' | 'error' | 'limit';
  /** Always null: compiled code is not step-counted. */
  readonly steps: null;
  readonly ms: number;
  readonly expected: string;
  readonly got: string | null;
  readonly message: string | null;
  /** What the learner's program printed itself (before the answer), and its stderr; both capped. */
  readonly printed: string;
  readonly stderr: string;
}

export type ForeignJudgeReport =
  | { readonly kind: 'not-supported'; readonly reason: string }
  | { readonly kind: 'unavailable'; readonly reason: string }
  | { readonly kind: 'compile-error'; readonly message: string; readonly line: number | null; readonly messages: ReadonlyArray<ForeignMessage> }
  | {
      readonly kind: 'judged';
      readonly passed: number;
      readonly ran: number;
      readonly total: number;
      readonly outcomes: ReadonlyArray<ForeignOutcome>;
      readonly failure: { readonly first: ForeignOutcome; readonly shrunk: ForeignOutcome; readonly shrinkTries: number; readonly shrinkRounds: number } | null;
      readonly timeoutMs: number;
      readonly compileMs: number;
      readonly compileWarnings: ReadonlyArray<ForeignMessage>;
      readonly notCounted: string;
    };

export interface ForeignJudgeOptions {
  readonly hidden?: number;
  readonly seed?: number;
  /** Per test. Default 2,000 ms, the JavaScript judge's clock limit. */
  readonly timeoutMs?: number;
  /** Each shrink round compiles again, so rounds are few. Default 6. */
  readonly shrinkRounds?: number;
  /** Candidates tried per round. Default 40. */
  readonly perRound?: number;
  /** The learner's own inputs, run as visible tests after the examples. One that does not parse is left out. */
  readonly extra?: ReadonlyArray<{ readonly name: string; readonly raw: Raw }>;
}

const CAP = 4_000;
const cap = (s: string): string => (s.length > CAP ? `${s.slice(0, CAP)}\n… (${String(s.length - CAP)} more characters not shown)` : s);

function printed(def: Def, v: unknown): string {
  try {
    return def.format(v);
  } catch {
    return JSON.stringify(v) ?? String(v);
  }
}

function outcome(def: Def, test: { readonly name: string; readonly visible: boolean; readonly raw: Raw }, run: ForeignRun | undefined, timeoutMs: number): ForeignOutcome {
  const parsed = def.parse(test.raw);
  if (!parsed.ok) throw new Error(`judge test "${test.name}" does not parse for ${def.id}`);
  const expected = def.format(def.oracle(structuredClone(parsed.input)));
  const base = { name: test.name, visible: test.visible, raw: test.raw, steps: null, expected };
  if (run === undefined) return { ...base, ms: 0, status: 'error', got: null, message: 'The runner returned no result for this test.', printed: '', stderr: '' };
  const { printed: own, answer } = splitOutput(run.stdout);
  const io = { ms: run.ms, printed: cap(own), stderr: cap(run.stderr) };
  if (run.timedOut) return { ...base, ...io, status: 'limit', got: null, message: `Stopped after ${String(timeoutMs)} ms: too slow for this input, or a loop that never ends.` };
  if (run.fault !== null) return { ...base, ...io, status: 'error', got: null, message: run.fault };
  if (run.exitCode !== 0) return { ...base, ...io, status: 'error', got: null, message: `The program exited with code ${String(run.exitCode)}${run.stderr.trim() === '' ? '' : `: ${run.stderr.trim().split('\n').slice(-3).join(' ')}`}` };
  if (answer === null) return { ...base, ...io, status: 'error', got: null, message: 'The program ended without returning an answer from solve.' };
  let value: unknown;
  try {
    value = JSON.parse(answer) as unknown;
  } catch {
    return { ...base, ...io, status: 'error', got: null, message: `The answer could not be read: ${answer.slice(0, 120)}` };
  }
  const got = printed(def, value);
  return { ...base, ...io, status: got === expected ? 'pass' : 'wrong', got, message: null };
}

/** Judges C++ or Java `source` for `def` through `runner`. */
export async function judgeForeign(def: Def, lang: Lang, source: string, runner: ProgramRunner, opts: ForeignJudgeOptions = {}): Promise<ForeignJudgeReport> {
  const support = foreignSupport(def);
  if (!support.ok) return { kind: 'not-supported', reason: support.reason };
  if (!support.languages.includes(lang)) return { kind: 'not-supported', reason: `Only Python and JavaScript for this problem: its values are arbitrary JSON, which ${lang === 'cpp' ? 'C++' : 'Java'} has no type for.` };
  const sig = support.signature;
  const files = foreignProgram(lang, sig, source);
  const timeoutMs = opts.timeoutMs ?? 2_000;
  const encode = (raw: Raw): string => {
    const p = def.parse(raw);
    if (!p.ok) throw new Error(`input does not parse for ${def.id}`);
    return encodeInput(sig, p.input as Record<string, unknown>, lang);
  };
  /** A shrunk input the program cannot be given (a design-mode filler argument changed) is not a candidate. */
  const encodes = (raw: Raw): boolean => {
    try {
      encode(raw);
      return true;
    } catch {
      return false;
    }
  };
  const planned = judgeTests(def, opts.hidden ?? 40, opts.seed);
  const mine = (opts.extra ?? []).filter((t) => def.parse(t.raw).ok && encodes(t.raw)).map((t) => ({ name: t.name, visible: true, raw: t.raw }));
  const shown = planned.filter((t) => t.visible);
  const tests = mine.length === 0 ? planned : [...shown, ...mine, ...planned.filter((t) => !t.visible)];
  const res = await runner.run(files, tests.map((t) => encode(t.raw)), { timeoutMs });
  if (res.kind === 'unavailable') return { kind: 'unavailable', reason: res.reason };
  const solutionFile = support.solutionFile[lang];
  if (res.kind === 'compile-error') {
    const own = res.messages.filter((m) => m.severity === 'error');
    const first = own.find((m) => m.file === solutionFile) ?? own[0];
    return {
      kind: 'compile-error',
      message: first === undefined ? 'The program did not compile.' : first.message,
      line: first !== undefined && first.file === solutionFile && first.line > 0 ? first.line : null,
      messages: res.messages,
    };
  }
  const outcomes = tests.map((t, i) => outcome(def, t, res.runs[i], timeoutMs));
  const firstFail = outcomes.find((o) => o.status !== 'pass') ?? null;
  let failure: Extract<ForeignJudgeReport, { kind: 'judged' }>['failure'] = null;
  if (firstFail !== null) {
    let cur: Raw = firstFail.raw;
    let curOutcome = firstFail;
    let tries = 0;
    let rounds = 0;
    const maxRounds = opts.shrinkRounds ?? 6;
    const perRound = opts.perRound ?? 40;
    // A slow failure costs the whole clock per try, so it gets one round.
    const roundsAllowed = firstFail.status === 'limit' ? Math.min(1, maxRounds) : maxRounds;
    while (rounds < roundsAllowed) {
      const seen = new Set<string>();
      const cands = shrinkCandidates(cur)
        .filter((c) => rawSize(c) <= rawSize(cur) && def.parse(c).ok && encodes(c))
        .filter((c) => {
          const k = JSON.stringify(c);
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .slice(0, perRound);
      if (cands.length === 0) break;
      rounds++;
      const r = await runner.run(files, cands.map(encode), { timeoutMs });
      if (r.kind !== 'ran') break;
      tries += cands.length;
      const idx = cands.findIndex((c, i) => outcome(def, { name: 'shrink', visible: false, raw: c }, r.runs[i], timeoutMs).status !== 'pass');
      const next = cands[idx];
      if (idx < 0 || next === undefined) break;
      cur = next;
      curOutcome = outcome(def, { name: 'Smallest failing input', visible: true, raw: next }, r.runs[idx], timeoutMs);
    }
    failure = { first: firstFail, shrunk: curOutcome === firstFail ? { ...firstFail, name: 'Smallest failing input', visible: true } : curOutcome, shrinkTries: tries, shrinkRounds: rounds };
  }
  return {
    kind: 'judged',
    passed: outcomes.filter((o) => o.status === 'pass').length,
    ran: outcomes.length,
    total: tests.length,
    outcomes,
    failure,
    timeoutMs,
    compileMs: res.compileMs,
    compileWarnings: res.messages.filter((m) => m.severity !== 'error'),
    notCounted: NOT_COUNTED,
  };
}

/**
 * For a page that wires its own Submit: the program around the learner's code, the starter, and how
 * to read an answer back. `program(source)` returns the files to compile (for C++ one main.cpp with
 * the learner's code inside under `#line 1 "solution.cpp"`, so messages name their lines).
 */
export type LanguageHarness =
  | { readonly refused: string }
  | {
      readonly refused?: undefined;
      readonly lang: Lang;
      readonly starter: string;
      readonly solutionFile: string;
      readonly signature: Signature;
      readonly program: (source: string) => ReadonlyArray<ForeignFile>;
      /** The stdin text (C++) or input text (Java, args[0]) for one raw input; null when the problem refuses it. */
      readonly input: (raw: Raw) => string | null;
    };

export function languageHarness(def: Def, lang: Lang): LanguageHarness {
  const s = foreignSupport(def);
  if (!s.ok) return { refused: s.reason };
  if (!s.languages.includes(lang)) return { refused: `Only Python and JavaScript for this problem: its values are arbitrary JSON, which ${lang === 'cpp' ? 'C++' : 'Java'} has no type for.` };
  const sig = s.signature;
  return {
    lang,
    starter: s.starter[lang],
    solutionFile: s.solutionFile[lang],
    signature: sig,
    program: (source) => foreignProgram(lang, sig, source),
    input: (raw) => {
      const p = def.parse(raw);
      return p.ok ? encodeInput(sig, p.input as Record<string, unknown>, lang) : null;
    },
  };
}

export const cppHarness = (def: Def): LanguageHarness => languageHarness(def, 'cpp');
export const javaHarness = (def: Def): LanguageHarness => languageHarness(def, 'java');
export const pythonHarness = (def: Def): LanguageHarness => languageHarness(def, 'python');

/** Reads a program's stdout: the learner's own printed text, and the answer value for `def.format` (or why there is none). */
export function readAnswer(stdout: string): { readonly printed: string } & ({ readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly message: string }) {
  const { printed, answer } = splitOutput(stdout);
  if (answer === null) return { printed, ok: false, message: 'The program ended without returning an answer from solve.' };
  try {
    return { printed, ok: true, value: JSON.parse(answer) as unknown };
  } catch {
    return { printed, ok: false, message: `The answer could not be read: ${answer.slice(0, 120)}` };
  }
}
