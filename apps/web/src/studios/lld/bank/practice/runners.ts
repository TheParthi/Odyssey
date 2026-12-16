import { LLD_HARNESS, toRunResult, type RunResult } from '@odyssey/engine-lld';
import { createCppRunner } from '../../../../ide/runners/cpp/cppRunner.js';
import { createJavaRunner } from '../../../../ide/runners/java/javaRunner.js';
import { createPythonRunner } from '../../../../ide/runners/python/pythonRunner.js';
import type { CompilerMessage, LanguageRunner, RunnerProgress, SourceFile } from '../../../../ide/runners/types.js';
import type { Observation, ScriptRun } from './jsRun.js';
import type { LldJsRequest, LldJsResponse } from './lld.worker.js';

/**
 * The page's two ways to run a learner's LLD program on a list of scripts. Both return one result
 * per script, in order, from a real run; judging stays with engine-lld's `judgeScenarios`.
 */

/** A whole JavaScript job (every script plus the watching run) may take this long; past it the worker is ended. */
export const JS_TIMEOUT_MS = 30_000;
/** Each compiled (C++ or Java) scenario's own time limit. Compiled code is fast; this catches endless loops. */
export const PER_SCRIPT_MS = 2_000;

export type Batch =
  | { readonly kind: 'ran'; readonly runs: ReadonlyArray<ScriptRun>; readonly observation: Observation | null; readonly compileMs?: number; readonly messages: ReadonlyArray<CompilerMessage> }
  | { readonly kind: 'compile-error'; readonly message: string; readonly line: number | null; readonly messages: ReadonlyArray<CompilerMessage> }
  | { readonly kind: 'stopped'; readonly reason: string };

let seq = 0;

/** Runs JavaScript in a fresh module worker; `cancel` ends it. */
export function runJsInWorker(source: string, scripts: ReadonlyArray<unknown>): { readonly done: Promise<Batch>; readonly cancel: () => void } {
  const w = new Worker(new URL('./lld.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-lld-run' });
  const id = ++seq;
  let settle: (b: Batch) => void = () => undefined;
  const done = new Promise<Batch>((resolve) => {
    settle = resolve;
  });
  let over = false;
  const finish = (b: Batch) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    w.terminate();
    settle(b);
  };
  const timer = setTimeout(
    () => finish({ kind: 'stopped', reason: `Stopped after ${String(JS_TIMEOUT_MS / 1000)} seconds and the worker was ended, so no result is shown. Look for a loop that never ends.` }),
    JS_TIMEOUT_MS,
  );
  w.onmessage = (e: MessageEvent<LldJsResponse>) => {
    const r = e.data;
    if (r.id !== id) return;
    if ('fault' in r) finish({ kind: 'stopped', reason: `Odyssey's runner failed, so no result is shown: ${r.fault}` });
    else if (r.job.kind === 'compile-error') finish({ kind: 'compile-error', message: r.job.message, line: r.job.line, messages: [] });
    else finish({ kind: 'ran', runs: r.job.runs, observation: r.job.observation, messages: [] });
  };
  w.onerror = (ev: ErrorEvent) => {
    ev.preventDefault();
    finish({ kind: 'stopped', reason: `The worker could not start: ${ev.message || 'unknown error'}.` });
  };
  w.postMessage({ id, source, scripts } satisfies LldJsRequest);
  return { done, cancel: () => finish({ kind: 'stopped', reason: 'Stopped.' }) };
}

/** The files the C++ program is compiled from: the learner's, the provided header, the hidden main. */
export function cppProgram(learner: ReadonlyArray<SourceFile>): SourceFile[] {
  const h = LLD_HARNESS.cpp;
  return [...learner, ...h.provided.map((f) => ({ name: f.name, content: f.content })), ...h.hidden.map((f) => ({ name: f.name, content: f.content }))];
}

/** The files the Java program is compiled from: the learner's, the provided classes, the hidden Main (it reads args[0]). */
export function javaProgram(learner: ReadonlyArray<SourceFile>): SourceFile[] {
  const h = LLD_HARNESS.java;
  return [...learner, ...h.provided.map((f) => ({ name: f.name, content: f.content })), ...h.hidden.map((f) => ({ name: f.name, content: f.content }))];
}

/**
 * The files the Python program is made of: the learner's, odyssey.py, and the hidden harness as
 * main.py (the Python runner runs main.py; C's harness reads sys.argv[1] and imports simulation).
 */
export function pythonProgram(learner: ReadonlyArray<SourceFile>): SourceFile[] {
  const h = LLD_HARNESS.python;
  const hidden = h.hidden.map((f, i) => ({ name: i === 0 ? 'main.py' : f.name, content: f.content }));
  return [...learner, ...h.provided.map((f) => ({ name: f.name, content: f.content })), ...hidden];
}

/** Compiles once and runs every script with a real in-browser compiler (A's C++ or Java runner). */
export async function runCompiled(
  lang: 'cpp' | 'java' | 'python',
  runner: LanguageRunner,
  learner: ReadonlyArray<SourceFile>,
  scripts: ReadonlyArray<unknown>,
  onProgress: (p: RunnerProgress) => void,
): Promise<Batch> {
  const res = await runner.run(
    lang === 'cpp' ? cppProgram(learner) : lang === 'java' ? javaProgram(learner) : pythonProgram(learner),
    scripts.map((s) => JSON.stringify(s)),
    { timeoutMs: PER_SCRIPT_MS, onProgress },
  );
  if (res.kind === 'unavailable') return { kind: 'stopped', reason: res.reason };
  if (res.kind === 'compile-error') {
    const first = res.messages.find((m) => m.severity === 'error');
    return { kind: 'compile-error', message: first === undefined ? 'The program did not compile.' : `${first.file}:${String(first.line)}: ${first.message}`, line: null, messages: res.messages };
  }
  const runs = scripts.map((_, i): ScriptRun => {
    const o = res.runs[i];
    if (o === undefined) return { ok: false, error: 'This scenario did not run.', printed: [] };
    const r = toRunResult(o);
    const { printed, ...rest } = r;
    return { ...(rest as RunResult), printed };
  });
  return { kind: 'ran', runs, observation: null, compileMs: res.compileMs, messages: res.messages };
}

export { createCppRunner, createJavaRunner, createPythonRunner };
