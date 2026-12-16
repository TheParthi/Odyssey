import { JAVA_TOOLCHAIN_FILES, type JavaToolchainFileName } from './javaCore.js';

/**
 * How the Java worker gets TeaVM javac's four files (7.5 MB, self-hosted under
 * public/toolchains/teavm-javac) once and then keeps them.
 *
 * Unlike the C++ toolchain, nothing inside TeaVM fetches by itself: the worker asks for each file
 * here and hands the bytes over. Each file is looked up in Cache Storage first; a hit costs no
 * network. A miss is downloaded and stored.
 *
 * Its own cache, not the C++ one: the C++ layer deletes every entry of `odyssey-toolchains-v1` that
 * is not one of its own files. The files keep the same URL when they are replaced, so the cache name
 * carries the compiler's checksum prefix (PROVENANCE.md): a new toolchain means a new name, and the
 * older `odyssey-teavm-javac-*` caches are deleted once the new one is complete.
 *
 * Where Cache Storage is missing (an insecure http: origin, some private modes) the files are
 * fetched normally and the browser's HTTP cache is all there is.
 */

export const JAVA_CACHE_PREFIX = 'odyssey-teavm-javac-';
/** First 8 hex digits of compiler.wasm's SHA-256 (PROVENANCE.md). Change it when the files change. */
export const JAVA_CACHE = `${JAVA_CACHE_PREFIX}f266a674`;

export interface JavaFetchStats {
  hits: number;
  misses: number;
}

export interface JavaDownload {
  readonly loadedBytes: number;
  readonly totalBytes: number;
  readonly fromCache: boolean;
}

export type JavaToolchainFiles = Readonly<Record<JavaToolchainFileName, Uint8Array>>;

/**
 * Fetches all four files from `base` (an absolute URL ending in '/'), Cache Storage first. Progress
 * counts decoded bytes against the files' known sizes.
 */
export async function fetchJavaToolchain(opts: {
  readonly base: string;
  readonly realFetch: typeof fetch;
  readonly caches: CacheStorage | null;
  readonly stats: JavaFetchStats;
  readonly onProgress?: (d: JavaDownload) => void;
  /** Only these files (default: all four). */
  readonly only?: ReadonlyArray<JavaToolchainFileName>;
}): Promise<Partial<JavaToolchainFiles>> {
  const { base, realFetch, caches, stats, onProgress } = opts;
  const wanted = JAVA_TOOLCHAIN_FILES.filter((f) => opts.only === undefined || opts.only.includes(f.name));
  const total = wanted.reduce((n, f) => n + f.bytes, 0);
  let cache: Cache | null = null;
  if (caches !== null) {
    try {
      cache = await caches.open(JAVA_CACHE);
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

  const one = async (name: JavaToolchainFileName): Promise<Uint8Array> => {
    const url = new URL(name, base).href;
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
    if (!res.ok) throw new Error(`Could not download the Java toolchain file ${url}: HTTP ${res.status}.`);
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
      const type = name.endsWith('.js') ? 'text/javascript' : name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
      await cache.put(url, new Response(bytes.slice(), { status: 200, headers: { 'content-type': type } })).catch(() => undefined); // not stored: downloaded again next time
    }
    return bytes;
  };

  const entries = await Promise.all(wanted.map(async (f) => [f.name, await one(f.name)] as const));
  if (caches !== null && stats.misses > 0 && wanted.length === JAVA_TOOLCHAIN_FILES.length) {
    // A complete new set is stored: older toolchains' caches can go.
    try {
      for (const name of await caches.keys()) if (name.startsWith(JAVA_CACHE_PREFIX) && name !== JAVA_CACHE) await caches.delete(name);
    } catch {
      // nothing worse than an old copy left on disk
    }
  }
  return Object.fromEntries(entries) as Partial<JavaToolchainFiles>;
}
