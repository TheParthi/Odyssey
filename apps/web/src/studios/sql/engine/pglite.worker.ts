/// <reference lib="webworker" />
/**
 * The engine worker.
 *
 * PGlite is instantiated HERE, not on the page, so that a 1.5-second WASM start and a
 * multi-second query cannot freeze scrolling, the lesson text or the Cancel button. The brief
 * requires a Web Worker where one is supported and its lifecycle validated; `loader.ts` owns
 * the validation and falls back to in-page execution, honestly labelled, when a worker cannot
 * be created.
 *
 * PGlite ships its own worker wrapper. It is not used: that wrapper elects a leader tab and
 * shares one database between tabs, and it owns the message channel, which would leave no room
 * for the measured byte progress the opt-in panel is required to show.
 */
import { PGlite } from '@electric-sql/pglite';
import pgliteWasmUrl from '@electric-sql/pglite/pglite.wasm?url';
import pgliteDataUrl from '@electric-sql/pglite/pglite.data?url';
import initdbWasmUrl from '@electric-sql/pglite/initdb.wasm?url';
import {
  PGLITE_PARSERS,
  fetchWithProgress,
  toWireError,
  type WorkerRequest,
  type WorkerResponse,
} from '@odyssey/engine-sql';

let db: PGlite | null = null;
let starting: Promise<PGlite> | null = null;

const post = (message: WorkerResponse): void => {
  self.postMessage(message);
};

async function start(): Promise<PGlite> {
  // Fetch the three assets ourselves so the progress the learner sees is measured bytes
  // rather than a spinner. PGlite accepts pre-fetched modules, so nothing is downloaded twice.
  const report = (asset: string) => (bytesLoaded: number, bytesTotal: number | null) =>
    post({ kind: 'progress', asset, bytesLoaded, bytesTotal });

  const [pgliteBytes, initdbBytes, dataBytes] = await Promise.all([
    fetchWithProgress(pgliteWasmUrl, report('pglite.wasm')),
    fetchWithProgress(initdbWasmUrl, report('initdb.wasm')),
    fetchWithProgress(pgliteDataUrl, report('pglite.data')),
  ]);

  const [pgliteWasmModule, initdbWasmModule] = await Promise.all([
    WebAssembly.compile(pgliteBytes),
    WebAssembly.compile(initdbBytes),
  ]);

  const instance = await PGlite.create({
    pgliteWasmModule,
    initdbWasmModule,
    fsBundle: new Blob([dataBytes]),
    relaxedDurability: true,
    parsers: PGLITE_PARSERS,
  });
  await instance.waitReady;
  return instance;
}

function live(): PGlite {
  if (db === null) throw new Error('The engine worker has no database. Initialise it first.');
  return db;
}

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  const handle = async (): Promise<unknown> => {
    switch (request.kind) {
      case 'init': {
        // One start, however many times the page asks.
        starting ??= start().then((instance) => {
          db = instance;
          return instance;
        });
        await starting;
        return null;
      }
      case 'query': {
        const r = await live().query(request.sql, [], { rowMode: request.rowMode ?? 'object' });
        // Only what crosses the boundary: rows, field names and PostgreSQL's own count of
        // what the statement changed — all structured-cloneable.
        return {
          rows: r.rows,
          fields: r.fields.map((f) => ({ name: f.name })),
          ...(typeof r.affectedRows === 'number' ? { affectedRows: r.affectedRows } : {}),
        };
      }
      case 'exec': {
        await live().exec(request.sql);
        return null;
      }
      case 'close': {
        const instance = db;
        db = null;
        starting = null;
        if (instance !== null) await instance.close();
        return null;
      }
    }
  };

  handle().then(
    (value) => post({ kind: 'ok', id: request.id, value }),
    (err: unknown) => post({ kind: 'error', id: request.id, error: toWireError(err) }),
  );
});
