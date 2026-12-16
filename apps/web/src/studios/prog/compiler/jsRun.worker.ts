/// <reference lib="webworker" />
import { createTape, readTyped, type TapeReels } from '../../../ide/runners/typed.js';
import { printed } from './printed.js';

/** Runs a JavaScript program: what it prints is sent line by line, so a stopped program keeps its output. */
export type JsOut = { readonly type: 'out' | 'err'; readonly text: string } | { readonly type: 'end'; readonly ms: number; readonly fault: string | null; readonly waiting?: true; readonly tape?: TapeReels };

const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches']) {
  try {
    Object.defineProperty(scope, name, { configurable: false, get: () => undefined });
  } catch {
    // Left as it is where the platform will not allow the change.
  }
}
/** Thrown where the program asks for a line that is not typed yet (ide/runners/typed.ts). */
class Waiting extends Error {}
const tape = createTape();
const post = scope.postMessage.bind(scope) as (m: JsOut) => void;

scope.onmessage = async (e: MessageEvent<{ source: string; input: string; tape?: TapeReels }>) => {
  const typed = readTyped(e.data.input);
  const given = typed?.text ?? e.data.input;
  let waiting = false;
  const lines = given === '' ? [] : given.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  const say = (type: 'out' | 'err') => (...a: unknown[]) => post({ type, text: `${a.map((x) => printed(x)).join(' ')}\n` });
  const out = say('out');
  const err = say('err');
  const con = { ...console, log: out, info: out, debug: out, dir: out, table: out, warn: err, error: err };
  const read = (ask?: unknown): string | null => {
    if (ask !== undefined) post({ type: 'out', text: String(ask) });
    const line = lines.shift();
    if (line === undefined && typed !== null && !typed.over) {
      waiting = true;
      throw new Waiting();
    }
    if (ask !== undefined && typed === null) post({ type: 'out', text: '\n' });
    return line ?? null;
  };
  const t0 = performance.now();
  let fault: string | null = null;
  try {
    const Async = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (...a: unknown[]) => Promise<unknown>;
    const body = () => new Async('console', 'prompt', 'readline', e.data.source)(con, read, read);
    if (typed === null) await body();
    else {
      if (e.data.tape !== undefined) tape.load(e.data.tape);
      await tape.during(e.data.tape !== undefined, body);
    }
  } catch (x) {
    fault = x instanceof Error ? `${x.name}: ${x.message}` : `Uncaught ${printed(x)}`;
  }
  post({ type: 'end', ms: Math.round(performance.now() - t0), fault: waiting ? null : fault, ...(waiting ? { waiting } : {}), ...(typed === null ? {} : { tape: tape.save() }) });
};
