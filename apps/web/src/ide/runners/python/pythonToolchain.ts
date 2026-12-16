import { PYODIDE_VERSION, PYTHON_TOOLCHAIN_FILES, type PythonToolchainFileName } from './pythonCore.js';

/**
 * How the Python worker gets Pyodide's four files (13.5 MB raw, from the pinned npm package, emitted
 * by Vite with `?url` imports in the worker) once and then keeps them. Nothing is loaded from a CDN.
 *
 * Like the Java layer: the worker asks for each file here and hands the bytes to Pyodide itself
 * (through a fetch that only serves these bytes; see python.worker.ts). Each file is looked up in
 * Cache Storage first; a hit costs no network. A miss is downloaded and stored.
 *
 * Its own cache (`odyssey-pyodide-<version>`), not the C++ one, which deletes every entry that is
 * not one of its own files. The URLs carry Vite's content hashes, so a changed file is a new entry;
 * a new Pyodide version is a new cache name, and older `odyssey-pyodide-*` caches are deleted once
 * the new one is complete.
 *
 * Where Cache Storage is missing (an insecure http: origin, some private modes) the files are
 * fetched normally and the browser's HTTP cache is all there is.
 */

export const PYTHON_CACHE_PREFIX = 'odyssey-pyodide-';
export const PYTHON_CACHE = `${PYTHON_CACHE_PREFIX}${PYODIDE_VERSION}`;

export interface PythonFetchStats {
  hits: number;
  misses: number;
}

export interface PythonDownload {
  readonly loadedBytes: number;
  readonly totalBytes: number;
  readonly fromCache: boolean;
}

export type PythonToolchainUrls = Readonly<Record<PythonToolchainFileName, string>>;
export type PythonToolchainFiles = Readonly<Record<PythonToolchainFileName, Uint8Array>>;

/** Fetches all four files (absolute URLs), Cache Storage first. Progress counts decoded bytes against the known sizes. */
export async function fetchPythonToolchain(opts: {
  readonly urls: PythonToolchainUrls;
  readonly realFetch: typeof fetch;
  readonly caches: CacheStorage | null;
  readonly stats: PythonFetchStats;
  readonly onProgress?: (d: PythonDownload) => void;
}): Promise<PythonToolchainFiles> {
  const { urls, realFetch, caches, stats, onProgress } = opts;
  const total = PYTHON_TOOLCHAIN_FILES.reduce((n, f) => n + f.bytes, 0);
  let cache: Cache | null = null;
  if (caches !== null) {
    try {
      cache = await caches.open(PYTHON_CACHE);
    } catch {
      cache = null; // storage refused: carry on without it
    }
  }
  const loaded = new Map<string, number>();
  const report = () => {
    let sum = 0;
    for (const n of loaded.values()) sum += n;
    onProgress?.({ loadedBytes: Math.min(sum, total), totalBytes: total, fromCache: stats.misses === 0 });
  };

  const one = async (name: PythonToolchainFileName): Promise<Uint8Array> => {
    const url = urls[name];
    if (cache !== null) {
      try {
        const hit = await cache.match(url);
        if (hit !== undefined) {
          stats.hits++;
          const bytes = new Uint8Array(await hit.arrayBuffer());
          loaded.set(name, bytes.byteLength);
          report();
          return bytes;
        }
      } catch {
        // an unreadable entry: download it again
      }
    }
    stats.misses++;
    const res = await realFetch(url);
    if (!res.ok) throw new Error(`Could not download the Python runtime file ${url}: HTTP ${res.status}.`);
    const chunks: Uint8Array[] = [];
    let got = 0;
    if (res.body !== null) {
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.byteLength;
        loaded.set(name, got);
        report();
      }
    } else {
      const b = new Uint8Array(await res.arrayBuffer());
      chunks.push(b);
      got = b.byteLength;
    }
    const bytes = new Uint8Array(got);
    let at = 0;
    for (const c of chunks) {
      bytes.set(c, at);
      at += c.byteLength;
    }
    loaded.set(name, got);
    report();
    if (cache !== null) {
      const type = name.endsWith('.mjs') ? 'text/javascript' : name.endsWith('.wasm') ? 'application/wasm' : name.endsWith('.json') ? 'application/json' : 'application/zip';
      await cache.put(url, new Response(bytes.slice(), { status: 200, headers: { 'content-type': type } })).catch(() => undefined); // not stored: downloaded again next time
    }
    return bytes;
  };

  const entries = await Promise.all(PYTHON_TOOLCHAIN_FILES.map(async (f) => [f.name, await one(f.name)] as const));
  if (caches !== null && cache !== null) {
    try {
      // Older versions' caches, and entries of this one that this build no longer uses (other hashes).
      for (const name of await caches.keys()) if (name.startsWith(PYTHON_CACHE_PREFIX) && name !== PYTHON_CACHE) await caches.delete(name);
      if (stats.misses > 0) {
        const current = new Set(Object.values(urls));
        for (const req of await cache.keys()) if (!current.has(req.url)) await cache.delete(req);
      }
    } catch {
      // nothing worse than an old copy left on disk
    }
  }
  return Object.fromEntries(entries) as PythonToolchainFiles;
}
