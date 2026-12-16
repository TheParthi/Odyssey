/// <reference lib="webworker" />
import { runJs, type JsJob } from './jsRun.js';

/**
 * Runs the learner's JavaScript LLD program off the main thread (see jsRun.ts for what runs).
 *
 * As in the DSA judge worker, network and storage are switched off to make accidents loud. It is
 * not a security sandbox: the learner is running their own code in their own browser. What stops a
 * program that never ends is the page, which terminates this worker after a hard time limit.
 */

export interface LldJsRequest {
  readonly id: number;
  readonly source: string;
  readonly scripts: ReadonlyArray<unknown>;
}

export type LldJsResponse = { readonly id: number; readonly job: JsJob } | { readonly id: number; readonly fault: string };

const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches']) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      get() {
        throw new Error(`${name} is switched off while your design runs: it runs without network or storage access.`);
      },
    });
  } catch {
    // A property the platform will not let us redefine stays as it is; nothing claims otherwise.
  }
}

scope.onmessage = (e: MessageEvent<LldJsRequest>) => {
  const { id, source, scripts } = e.data;
  try {
    scope.postMessage({ id, job: runJs(source, scripts) } satisfies LldJsResponse);
  } catch (err) {
    scope.postMessage({ id, fault: err instanceof Error ? `${err.name}: ${err.message}` : String(err) } satisfies LldJsResponse);
  }
};
