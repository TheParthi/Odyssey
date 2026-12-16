/// <reference lib="webworker" />
import { runTraced, type TracedRun } from '@odyssey/learner-js';
import { recordObjects, type ObjectsRun } from './objects.js';

/**
 * Runs System Design and Low-Level Design programs for the simulation workspace, off the page's
 * thread and without network or storage access.
 */

export type SimRequest = { readonly op: 'solve'; readonly source: string; readonly input: unknown } | { readonly op: 'objects'; readonly source: string; readonly script: unknown };
export type SimResponse = { readonly op: 'solve'; readonly run: TracedRun } | { readonly op: 'objects'; readonly run: ObjectsRun } | { readonly op: 'fault'; readonly message: string };

const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB']) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      get() {
        throw new Error(`${name} is switched off while code is simulated: it runs without network or storage access.`);
      },
    });
  } catch {
    // Already locked down by the browser.
  }
}

scope.onmessage = (e: MessageEvent<SimRequest>) => {
  const req = e.data;
  try {
    scope.postMessage((req.op === 'solve' ? { op: 'solve', run: runTraced(req.source, 'solve', [req.input]) } : { op: 'objects', run: recordObjects(req.source, req.script) }) satisfies SimResponse);
  } catch (err) {
    scope.postMessage({ op: 'fault', message: err instanceof Error ? err.message : String(err) } satisfies SimResponse);
  }
};
