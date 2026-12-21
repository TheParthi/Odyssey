/**
 * How the C++ worker gets the compiler's big files (≈104 MB raw; 27.0 MB transferred with gzip in our measurement) once and then
 * keeps them.
 *
 * @yowasp/clang fetches its resources itself — `fetch(new URL('./llvm.core.wasm', import.meta.url))`
 * and friends inside its bundle — with no option to hand it bytes or URLs. What it does use is the
 * global `fetch`, read once when its module is evaluated (`fetch2 = globalThis.fetch`). So the
 * worker installs `toolchainFetch` as the global `fetch` BEFORE importing @yowasp/clang, and every
 * resource request goes through here:
 *
 *   1. The request is matched to one of the five toolchain files by name (`llvm.core.wasm`, or the
 *      hashed `llvm.core-<hash>.wasm` if Vite rewrote the bundle's URL) and redirected to the URL
 *      Vite emitted for that file (`?url` imports in the worker), so the base path and hashes are
 *      whatever this build has, never a hard-coded '/'.
 *   2. That URL is looked up in Cache Storage (`odyssey-toolchains-v1`). A hit is served from disk
 *      with no network at all. A miss is fetched and, if it succeeded, stored for next time.
 *   3. Entries in the cache that are not one of this build's URLs (an older build's hashes) are
 *      deleted once the new ones are stored, so updates do not pile up 100 MB at a time.
 *
 * Anything that is not a toolchain file is refused: the worker has no other reason to touch the
 * network. Where Cache Storage is missing (an insecure http: origin, some private modes), the
 * files are fetched normally and the browser's HTTP cache is all there is.
 */

import { fetchJoined } from './toolchainParts.js';

export const TOOLCHAIN_CACHE = 'odyssey-toolchains-v1';

export interface ToolchainAsset {
  /** The file name inside @yowasp/clang/gen, e.g. "llvm.core.wasm". */
  readonly name: string;
  /** The URL this build serves it at (Vite's `?url`), possibly relative to the worker or a data: URL. */
  readonly url: string;
  /** Served in parts beside a manifest (production builds; see toolchainParts.ts), and put back together here. */
  readonly parts?: boolean;
}

export interface FetchStats {
  hits: number;
  misses: number;
}

function matcher(name: string): RegExp {
  const dot = name.lastIndexOf('.');
  const stem = name.slice(0, dot).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ext = name.slice(dot).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // "llvm.core.wasm" or "llvm.core-AbC_12-x.wasm", but not "llvm.core2.wasm".
  return new RegExp(`^${stem}(?:-[A-Za-z0-9_-]+)?${ext}$`);
}

function basename(u: URL): string {
  const parts = u.pathname.split('/');
  return decodeURIComponent(parts[parts.length - 1] ?? '');
}

/** Which asset a request is for, if any. Exported for its test. */
export function resolveAsset(requested: string, assets: ReadonlyArray<ToolchainAsset>, base: string): string | null {
  let u: URL;
  try {
    u = new URL(requested, base);
  } catch {
    return null;
  }
  const absoluteOf = (a: ToolchainAsset) => new URL(a.url, base).href;
  for (const a of assets) if (absoluteOf(a) === u.href) return u.href;
  if (u.protocol === 'data:') return null;
  const file = basename(u);
  for (const a of assets) if (matcher(a.name).test(file)) return absoluteOf(a);
  return null;
}

function asWasmIfNeeded(url: string, res: Response): Response {
  // WebAssembly.compileStreaming insists on this exact type; a host that serves .wasm as
  // application/octet-stream would otherwise break compilation for no reason of ours.
  if (!/\.wasm(?:$|\?)/.test(new URL(url).pathname) || res.headers.get('content-type') === 'application/wasm') return res;
  const headers = new Headers(res.headers);
  headers.set('content-type', 'application/wasm');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export function makeToolchainFetch(opts: {
  readonly assets: ReadonlyArray<ToolchainAsset>;
  readonly base: string;
  readonly realFetch: typeof fetch;
  readonly caches: CacheStorage | null;
  readonly stats: FetchStats;
}): typeof fetch {
  const { assets, base, realFetch, caches, stats } = opts;
  const current = new Set(assets.map((a) => new URL(a.url, base).href).filter((h) => !h.startsWith('data:')));
  const inParts = new Set(assets.filter((a) => a.parts === true).map((a) => new URL(a.url, base).href));
  let pruned = false;

  const prune = async (cache: Cache) => {
    if (pruned) return;
    pruned = true;
    for (const req of await cache.keys()) if (!current.has(req.url)) await cache.delete(req);
  };

  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const requested = input instanceof Request ? input.url : String(input);
    if (requested.startsWith('data:')) return realFetch(requested, init);
    const url = resolveAsset(requested, assets, base);
    if (url === null) {
      throw new Error(`Network access is switched off in the C++ worker (asked for ${requested}).`);
    }
    if (url.startsWith('data:')) return realFetch(url, init);

    let cache: Cache | null = null;
    if (caches !== null) {
      try {
        cache = await caches.open(TOOLCHAIN_CACHE);
        const hit = await cache.match(url);
        if (hit !== undefined) {
          stats.hits++;
          void prune(cache).catch(() => undefined);
          return asWasmIfNeeded(url, hit);
        }
      } catch {
        cache = null; // storage refused (quota, private mode): carry on without it
      }
    }

    stats.misses++;
    // The whole file, either way: a part that fails its checksum ends this body with an error.
    const res = inParts.has(url) ? await fetchJoined(url, realFetch) : await realFetch(url, init);
    if (!res.ok) throw new Error(`Could not download the C++ toolchain file ${url}: HTTP ${res.status}.`);
    if (cache === null || res.body === null) return asWasmIfNeeded(url, res);

    // The bytes are passed on to the compiler as they arrive (so download progress and streaming
    // compilation still work) and kept; when the download ends they are stored as a Blob. Storing
    // `res.clone()` instead looked simpler but was not reliable: a cloned stream is pumped by this
    // worker's event loop, which the synchronous compiler then blocks, and in testing (Vite dev
    // server, headless Chromium) the two large files never finished storing.
    const c = cache;
    const headers = new Headers(res.headers);
    headers.delete('content-encoding'); // the body below is already decoded
    headers.delete('content-length');
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    const reader = res.body.getReader();
    const body = new ReadableStream<Uint8Array>({
      async pull(ctrl) {
        const { done, value } = await reader.read();
        if (done) {
          ctrl.close();
          void c
            .put(url, new Response(new Blob(chunks), { status: 200, headers }))
            .then(() => prune(c))
            .catch(() => undefined); // not stored: the next visit downloads it again, nothing worse
          chunks.length = 0;
          return;
        }
        chunks.push(value as Uint8Array<ArrayBuffer>);
        ctrl.enqueue(value);
      },
      cancel(reason) {
        chunks.length = 0;
        return reader.cancel(reason);
      },
    });
    return asWasmIfNeeded(url, new Response(body, { status: res.status, statusText: res.statusText, headers }));
  };
}
