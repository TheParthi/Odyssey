/**
 * Running the learner's `solve` for a System Design problem. Judging is not done here: the engine's
 * `judgeSolve` compares; this file only runs the learner's code on a list of inputs and reports what
 * each run really did. JavaScript runs in `sd.worker.ts`; Java, C++ and Python run through the
 * shared IDE runners with the engine's own harness (`SD_HARNESS`), the one its ports are tested with.
 */

import { SD_HARNESS, stringifyInput, toSdRunResult, type SdHarnessLanguage } from '@odyssey/engine-sysdesign';
import type { LanguageRunner, RunnerProgress, SourceFile } from '../../../ide/runners/types.js';
import type { SdBatch } from './sdJs.js';

export * from './sdJs.js';

/** Compiled languages: each input's own limit. */
export const SD_PER_RUN_MS = 2000;

/** The learner's file plus the harness, as the language's runner expects them. */
export function harnessFiles(language: SdHarnessLanguage, code: string): SourceFile[] {
  const h = SD_HARNESS[language];
  return [
    { name: h.entryFile, content: code },
    ...h.provided,
    // The browser's Python runner runs `main.py` when a program has several files.
    ...h.hidden.map((f) => (language === 'python' ? { name: 'main.py', content: f.content } : f)),
  ];
}

export async function runSdCompiled(runner: LanguageRunner, language: SdHarnessLanguage, code: string, inputs: ReadonlyArray<unknown>, onProgress: (p: RunnerProgress) => void): Promise<SdBatch> {
  const result = await runner.run(harnessFiles(language, code), inputs.map(stringifyInput), { timeoutMs: SD_PER_RUN_MS, onProgress });
  if (result.kind === 'unavailable') return { kind: 'unavailable', reason: result.reason };
  if (result.kind === 'compile-error') {
    const first = result.messages.find((m) => m.severity === 'error') ?? result.messages[0];
    const where = first === undefined ? '' : `${first.file}${first.line > 0 ? `, line ${String(first.line)}` : ''}: `;
    return { kind: 'compile-error', message: first === undefined ? 'The compiler gave no message.' : `${where}${first.message}`, messages: result.messages };
  }
  if (result.runs.length < inputs.length) return { kind: 'stopped', message: 'The run was stopped before every input had run, so no result is shown.' };
  return { kind: 'ran', runs: result.runs.map((r) => toSdRunResult(r)), messages: result.messages };
}
