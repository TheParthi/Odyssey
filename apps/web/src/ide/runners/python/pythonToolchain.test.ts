import { describe, expect, it } from 'vitest';
import { PYTHON_TOOLCHAIN_BYTES } from './pythonCore.js';
import { PYTHON_CACHE, fetchPythonToolchain, type PythonDownload, type PythonFetchStats, type PythonToolchainUrls } from './pythonToolchain.js';

const URLS: PythonToolchainUrls = {
  'pyodide.asm.mjs': 'https://example.test/Odyssey/assets/pyodide.asm-A1.mjs',
  'pyodide.asm.wasm': 'https://example.test/Odyssey/assets/pyodide.asm-B2.wasm',
  'python_stdlib.zip': 'https://example.test/Odyssey/assets/python_stdlib-C3.zip',
  'pyodide-lock.json': 'https://example.test/Odyssey/assets/pyodide-lock-D4.json',
};

/** An in-memory CacheStorage with what fetchPythonToolchain uses. */
function fakeCaches() {
  const store = new Map<string, Map<string, Uint8Array>>();
  const storage = {
    async open(name: string) {
      let m = store.get(name);
      if (m === undefined) store.set(name, (m = new Map()));
      const map = m;
      return {
        async match(url: string) {
          const b = map.get(url);
          return b === undefined ? undefined : new Response(b.slice());
        },
        async put(url: string, res: Response) {
          map.set(url, new Uint8Array(await res.arrayBuffer()));
        },
        async keys() {
          return [...map.keys()].map((u) => new Request(u));
        },
        async delete(req: Request) {
          return map.delete(req.url);
        },
      };
    },
    async keys() {
      return [...store.keys()];
    },
    async delete(name: string) {
      return store.delete(name);
    },
  };
  return { storage: storage as unknown as CacheStorage, store };
}

function fakeFetch(status = 200) {
  const asked: string[] = [];
  const f = (async (url: string) => {
    asked.push(url);
    return new Response(new TextEncoder().encode(`bytes of ${url.split('/').pop() ?? ''}`), { status });
  }) as unknown as typeof fetch;
  return { f, asked };
}

describe('fetchPythonToolchain', () => {
  it('downloads the four files once, then serves them from its own Cache Storage with no network', async () => {
    const caches = fakeCaches();
    caches.store.set('odyssey-pyodide-0.0.1', new Map()); // an older version's cache
    caches.store.set('odyssey-toolchains-v1', new Map()); // the C++ cache is not ours to touch
    caches.store.set(PYTHON_CACHE, new Map([['https://example.test/Odyssey/assets/pyodide.asm-OLD.wasm', new Uint8Array([1])]]));
    const net = fakeFetch();
    const s1: PythonFetchStats = { hits: 0, misses: 0 };
    const seen: PythonDownload[] = [];
    const first = await fetchPythonToolchain({ urls: URLS, realFetch: net.f, caches: caches.storage, stats: s1, onProgress: (d) => seen.push(d) });
    expect(net.asked.sort()).toEqual(Object.values(URLS).sort());
    expect(new TextDecoder().decode(first['pyodide.asm.wasm'])).toBe('bytes of pyodide.asm-B2.wasm');
    expect(s1).toEqual({ hits: 0, misses: 4 });
    expect(seen.at(-1)).toMatchObject({ totalBytes: PYTHON_TOOLCHAIN_BYTES, fromCache: false });
    expect([...caches.store.keys()].sort()).toEqual([PYTHON_CACHE, 'odyssey-toolchains-v1'].sort());
    expect([...(caches.store.get(PYTHON_CACHE)?.keys() ?? [])].sort()).toEqual(Object.values(URLS).sort());

    const s2: PythonFetchStats = { hits: 0, misses: 0 };
    const seen2: PythonDownload[] = [];
    const again = await fetchPythonToolchain({ urls: URLS, realFetch: net.f, caches: caches.storage, stats: s2, onProgress: (d) => seen2.push(d) });
    expect(net.asked).toHaveLength(4);
    expect(s2).toEqual({ hits: 4, misses: 0 });
    expect(seen2.at(-1)).toMatchObject({ fromCache: true });
    expect(new TextDecoder().decode(again['pyodide-lock.json'])).toBe('bytes of pyodide-lock-D4.json');
  });

  it('works without Cache Storage, and says which file failed', async () => {
    const net = fakeFetch();
    const files = await fetchPythonToolchain({ urls: URLS, realFetch: net.f, caches: null, stats: { hits: 0, misses: 0 } });
    expect(Object.keys(files).sort()).toEqual(Object.keys(URLS).sort());
    await expect(fetchPythonToolchain({ urls: URLS, realFetch: fakeFetch(404).f, caches: null, stats: { hits: 0, misses: 0 } })).rejects.toThrow(/Python runtime file .*HTTP 404/);
  });
});
