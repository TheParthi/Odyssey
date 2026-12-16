/// <reference lib="webworker" />
import { runSdJs, traceSdJs, type SdWorkerRequest, type SdWorkerResponse } from './sdJs.js';

/**
 * The learner's JavaScript for one System Design problem, off the main thread, so the page can end
 * a run that does not finish. As in the DSA workers, network and storage are switched off to make
 * accidents loud; it is not a security sandbox.
 */
const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB']) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      get() {
        throw new Error(`${name} is switched off while your code runs: it has no network or storage access.`);
      },
    });
  } catch {
    // A property the platform will not let us redefine stays as it is.
  }
}

scope.onmessage = (e: MessageEvent<SdWorkerRequest>) => {
  const req = e.data;
  try {
    scope.postMessage((req.op === 'run' ? { id: req.id, op: 'run', batch: runSdJs(req.source, req.inputs) } : { id: req.id, op: 'trace', run: traceSdJs(req.source, req.input) }) satisfies SdWorkerResponse);
  } catch (err) {
    scope.postMessage({ id: req.id, op: 'fault', message: err instanceof Error ? `${err.name}: ${err.message}` : String(err) } satisfies SdWorkerResponse);
  }
};
