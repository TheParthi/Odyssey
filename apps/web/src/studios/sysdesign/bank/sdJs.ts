/**
 * The JavaScript side of running a System Design `solve`. The worker imports this file alone, so it
 * carries the parser and tracer and none of the problem bank.
 */

import type { sdBank } from '@odyssey/engine-sysdesign';
import { runTraced, type TracedRun } from '@odyssey/learner-js';
import type { CompilerMessage } from '../../../ide/runners/types.js';

/** One run of the learner's code on one input. */
export type SdCaseRun = sdBank.SdRunResult & { readonly printed: ReadonlyArray<string> };

export type SdBatch =
  | { readonly kind: 'ran'; readonly runs: ReadonlyArray<SdCaseRun>; readonly messages: ReadonlyArray<CompilerMessage> }
  | { readonly kind: 'compile-error'; readonly message: string; readonly messages: ReadonlyArray<CompilerMessage> }
  /** The whole batch was ended: nothing is known about any input. */
  | { readonly kind: 'stopped'; readonly message: string }
  | { readonly kind: 'unavailable'; readonly reason: string };

/** JavaScript: all inputs together get this long before the worker is ended. */
export const SD_JS_TIMEOUT_MS = 3000;
const describe = (e: unknown): string => (e instanceof Error ? `${e.name}: ${e.message}` : String(e));

/** Runs JavaScript in the calling thread. The page calls it only inside a worker it can end. */
export function runSdJs(source: string, inputs: ReadonlyArray<unknown>): SdBatch {
  let solve: (input: unknown) => unknown;
  const printed: string[] = [];
  const console_ = {
    log: (...args: unknown[]) => {
      if (printed.length < 200) printed.push(args.map((a) => (typeof a === 'string' ? a : (JSON.stringify(a) ?? String(a)))).join(' '));
    },
  };
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const made: unknown = new Function('console', `"use strict";\n${source}\n;return typeof solve === 'function' ? solve : undefined;`)({ ...console_, info: console_.log, warn: console_.log, error: console_.log });
    if (typeof made !== 'function') {
      return { kind: 'compile-error', message: 'There is no function named solve. Keep the line `function solve(input) {` and write your answer inside it.', messages: [] };
    }
    solve = made as (input: unknown) => unknown;
  } catch (e) {
    return { kind: 'compile-error', message: describe(e), messages: [] };
  }
  const runs: SdCaseRun[] = [];
  for (const input of inputs) {
    const from = printed.length;
    try {
      const value = solve(structuredClone(input));
      // Output is data: something that cannot be written down (a cycle, a function) is not an answer.
      JSON.stringify(value);
      runs.push({ ok: true, output: structuredClone(value), printed: printed.slice(from) });
    } catch (e) {
      // The refusal rule looks for a text inside the message, so the message is kept as thrown.
      runs.push({ ok: false, error: e instanceof Error ? e.message || e.name : String(e), printed: printed.slice(from) });
    }
  }
  return { kind: 'ran', runs, messages: [] };
}

export const traceSdJs = (source: string, input: unknown): TracedRun => runTraced(source, 'solve', [structuredClone(input)]);

export type SdWorkerRequest = { readonly id: number; readonly source: string } & ({ readonly op: 'run'; readonly inputs: ReadonlyArray<unknown> } | { readonly op: 'trace'; readonly input: unknown });
export type SdWorkerResponse = { readonly id: number } & ({ readonly op: 'run'; readonly batch: SdBatch } | { readonly op: 'trace'; readonly run: TracedRun } | { readonly op: 'fault'; readonly message: string });
