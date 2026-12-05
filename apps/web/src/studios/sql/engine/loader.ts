import {
  ENGINE_TAG,
  PGliteSqlEngine,
  fromWireError,
  type EngineLoader,
  type PGliteLike,
  type WorkerRequest,
  type WorkerResponse,
} from '@odyssey/engine-sql';
import { DATASET } from '../../../content/dataset.js';
import { CONTENT_VERSION } from '../../../content/sql-curriculum.js';

/** `Omit` over a union collapses it; this distributes, so `sql` survives. */
type Unaddressed<T> = T extends unknown ? Omit<T, 'id'> : never;

/** Where execution actually happened. Shown to the learner; never guessed. */
export type ExecutionHost = 'worker' | 'main-thread';

let lastHost: ExecutionHost | null = null;
export function executionHost(): ExecutionHost | null {
  return lastHost;
}

/** A `PGliteLike` backed by the worker. One channel, one request id per call. */
class WorkerBackedDb implements PGliteLike {
  #next = 1;
  readonly #pending = new Map<
    number,
    { resolve: (v: unknown) => void; reject: (e: unknown) => void }
  >();

  constructor(
    private readonly worker: Worker,
    private readonly onProgress: (asset: string, loaded: number, total: number | null) => void,
  ) {
    worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.kind === 'progress') {
        this.onProgress(message.asset, message.bytesLoaded, message.bytesTotal);
        return;
      }
      const pending = this.#pending.get(message.id);
      if (pending === undefined) return;
      this.#pending.delete(message.id);
      if (message.kind === 'ok') pending.resolve(message.value);
      else pending.reject(fromWireError(message.error));
    });
    worker.addEventListener('error', (event) => {
      this.fail(new Error(`The engine worker stopped: ${event.message}`));
    });
  }

  /**
   * Reject everything still in flight.
   *
   * Terminating a worker does not settle the promises waiting on it, so without this a
   * cancelled download leaves `request()` pending forever and the interface sits on
   * "Downloading" for good. Found by the cancellation end-to-end test.
   */
  fail(reason: Error): void {
    for (const [, p] of this.#pending) p.reject(reason);
    this.#pending.clear();
  }

  #send(request: Unaddressed<WorkerRequest>): Promise<unknown> {
    const id = this.#next++;
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
      this.worker.postMessage({ ...request, id } as WorkerRequest);
    });
  }

  init(): Promise<unknown> {
    return this.#send({ kind: 'init' });
  }

  async query(sql: string): Promise<{
    rows: ReadonlyArray<Record<string, unknown>>;
    fields: ReadonlyArray<{ name: string }>;
  }> {
    return (await this.#send({ kind: 'query', sql })) as {
      rows: ReadonlyArray<Record<string, unknown>>;
      fields: ReadonlyArray<{ name: string }>;
    };
  }

  async exec(sql: string): Promise<unknown> {
    return this.#send({ kind: 'exec', sql });
  }

  async close(): Promise<void> {
    try {
      await this.#send({ kind: 'close' });
    } catch {
      // A worker that cannot answer is a worker we terminate anyway.
    } finally {
      this.worker.terminate();
      this.fail(new Error('The engine was shut down before this finished.'));
    }
  }
}

function workersAvailable(): boolean {
  return typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined';
}

/**
 * Load the engine.
 *
 * Every import below is dynamic, so none of it is in the entry chunk: reading a lesson never
 * downloads PGlite (`scripts/check-budget.mjs` enforces this).
 */
export const loadPGliteEngine: EngineLoader = async (onProgress, signal) => {
  // Bytes are reported per asset; the panel needs one running total.
  const perAsset = new Map<string, { loaded: number; total: number | null }>();
  const report = (asset: string, loaded: number, total: number | null): void => {
    perAsset.set(asset, { loaded, total });
    let sumLoaded = 0;
    let sumTotal: number | null = 0;
    for (const [, v] of perAsset) {
      sumLoaded += v.loaded;
      if (v.total === null) sumTotal = null;
      else if (sumTotal !== null) sumTotal += v.total;
    }
    onProgress(sumLoaded, sumTotal);
  };

  let db: PGliteLike;
  if (workersAvailable()) {
    const worker = new Worker(new URL('./pglite.worker.ts', import.meta.url), {
      type: 'module',
      name: 'odyssey-sql-engine',
    });
    const backed = new WorkerBackedDb(worker, report);
    const abort = (): void => {
      // Settle the in-flight init FIRST, then tear down. The other order leaves the caller
      // waiting on a promise whose worker no longer exists.
      backed.fail(new Error('cancelled'));
      worker.terminate();
    };
    signal.addEventListener('abort', abort, { once: true });
    try {
      // This is the lifecycle validation: the worker must answer `init` before we call it
      // ready. A worker that fails to spawn, fails to import PGlite, or cannot fetch the
      // assets rejects here, and we fall back rather than reporting a ready engine.
      await backed.init();
      db = backed;
      lastHost = 'worker';
    } catch (workerError) {
      signal.removeEventListener('abort', abort);
      worker.terminate();
      // A cancelled load is not a failed one, and must not fall back to starting the engine
      // on the main thread — the learner asked for it to stop.
      if (signal.aborted) throw workerError;
      const { PGlite } = await import('@electric-sql/pglite');
      db = (await PGlite.create()) as unknown as PGliteLike;
      lastHost = 'main-thread';
    }
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    db = (await PGlite.create()) as unknown as PGliteLike;
    lastHost = 'main-thread';
  }

  if (signal.aborted) {
    await db.close();
    throw new Error('cancelled');
  }

  const engine = new PGliteSqlEngine(db, {
    datasetId: DATASET.id,
    datasetHash: DATASET.contentHash,
    contentVersion: CONTENT_VERSION,
  });
  await engine.prepare({ sql: 'select 1', datasetId: DATASET.id });
  if (signal.aborted) {
    await engine.dispose();
    throw new Error('cancelled');
  }
  void ENGINE_TAG;
  return engine;
};
