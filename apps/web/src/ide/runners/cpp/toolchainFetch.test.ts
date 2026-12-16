import { describe, expect, it } from 'vitest';
import { makeToolchainFetch, resolveAsset, TOOLCHAIN_CACHE, type FetchStats, type ToolchainAsset } from './toolchainFetch.js';

const BASE = 'https://example.test/Odyssey/assets/cpp.worker-abc.js';
const ASSETS: ToolchainAsset[] = [
  { name: 'llvm.core.wasm', url: '/Odyssey/assets/llvm.core-AbC123_x.wasm' },
  { name: 'llvm.core2.wasm', url: '/Odyssey/assets/llvm.core2-Zz9.wasm' },
  { name: 'llvm.core4.wasm', url: 'data:application/wasm;base64,AGFzbQ==' },
  { name: 'llvm-resources.tar', url: '/Odyssey/assets/llvm-resources-Q1.tar' },
];

/** An in-memory CacheStorage with just what toolchainFetch uses. */
function fakeCaches() {
  const store = new Map<string, Map<string, Response>>();
  const opened: string[] = [];
  const storage = {
    async open(name: string) {
      opened.push(name);
      let m = store.get(name);
      if (m === undefined) store.set(name, (m = new Map()));
      const map = m;
      return {
        async match(url: string) {
          return map.get(url)?.clone();
        },
        async put(url: string, res: Response) {
          map.set(url, new Response(await res.arrayBuffer(), { headers: res.headers }));
        },
        async keys() {
          return [...map.keys()].map((u) => new Request(u));
        },
        async delete(req: Request) {
          return map.delete(req.url);
        },
      };
    },
  };
  return { storage: storage as unknown as CacheStorage, store, opened };
}

const settle = () => new Promise((r) => setTimeout(r, 10));

describe('resolveAsset', () => {
  it('maps the bundle\'s own request (plain or hashed name, any folder) to this build\'s URL', () => {
    const want = 'https://example.test/Odyssey/assets/llvm.core-AbC123_x.wasm';
    expect(resolveAsset('https://example.test/somewhere/llvm.core.wasm', ASSETS, BASE)).toBe(want);
    expect(resolveAsset('https://example.test/Odyssey/assets/llvm.core-Other.wasm', ASSETS, BASE)).toBe(want);
    expect(resolveAsset(want, ASSETS, BASE)).toBe(want);
    expect(resolveAsset('https://example.test/x/llvm.core2.wasm', ASSETS, BASE)).toBe('https://example.test/Odyssey/assets/llvm.core2-Zz9.wasm');
  });

  it('does not confuse llvm.core.wasm with llvm.core2.wasm, and refuses anything else', () => {
    expect(resolveAsset('https://example.test/a/llvm.core3.wasm', ASSETS, BASE)).toBeNull();
    expect(resolveAsset('https://evil.test/steal', ASSETS, BASE)).toBeNull();
  });
});

describe('makeToolchainFetch', () => {
  it('downloads once, stores in Cache Storage, then serves from the cache with no network', async () => {
    const { storage, store, opened } = fakeCaches();
    const calls: string[] = [];
    const realFetch = (async (u: RequestInfo | URL) => {
      calls.push(String(u));
      return new Response(new Uint8Array([0, 97, 115, 109]), { headers: { 'content-type': 'application/octet-stream' } });
    }) as typeof fetch;
    const stats: FetchStats = { hits: 0, misses: 0 };
    const f = makeToolchainFetch({ assets: ASSETS, base: BASE, realFetch, caches: storage, stats });

    const first = await f(new URL('https://example.test/Odyssey/assets/llvm.core.wasm'));
    expect(first.headers.get('content-type')).toBe('application/wasm');
    expect(new Uint8Array(await first.arrayBuffer())).toEqual(new Uint8Array([0, 97, 115, 109]));
    await settle();
    expect(calls).toEqual(['https://example.test/Odyssey/assets/llvm.core-AbC123_x.wasm']);
    expect(stats).toEqual({ hits: 0, misses: 1 });
    expect(opened[0]).toBe(TOOLCHAIN_CACHE);
    expect([...(store.get(TOOLCHAIN_CACHE)?.keys() ?? [])]).toEqual(['https://example.test/Odyssey/assets/llvm.core-AbC123_x.wasm']);

    const second = await f(new URL('https://example.test/Odyssey/assets/llvm.core.wasm'));
    expect(new Uint8Array(await second.arrayBuffer())).toEqual(new Uint8Array([0, 97, 115, 109]));
    expect(calls).toHaveLength(1);
    expect(stats).toEqual({ hits: 1, misses: 1 });
  });

  it('removes an older build\'s entries and refuses non-toolchain URLs', async () => {
    const { storage, store } = fakeCaches();
    const old = await storage.open(TOOLCHAIN_CACHE);
    await old.put('https://example.test/Odyssey/assets/llvm.core-OLDHASH.wasm', new Response('old'));
    const f = makeToolchainFetch({
      assets: ASSETS,
      base: BASE,
      realFetch: (async () => new Response('tar')) as typeof fetch,
      caches: storage,
      stats: { hits: 0, misses: 0 },
    });
    expect(await (await f('https://example.test/x/llvm-resources.tar')).text()).toBe('tar'); // stored once fully read
    await settle();
    expect([...(store.get(TOOLCHAIN_CACHE)?.keys() ?? [])]).toEqual(['https://example.test/Odyssey/assets/llvm-resources-Q1.tar']);
    await expect(f('https://example.test/api/secret')).rejects.toThrow(/switched off/);
  });

  it('works without Cache Storage, and fails loudly on an HTTP error', async () => {
    let n = 0;
    const f = makeToolchainFetch({
      assets: ASSETS,
      base: BASE,
      realFetch: (async () => (++n === 1 ? new Response('ok') : new Response('nope', { status: 404 }))) as typeof fetch,
      caches: null,
      stats: { hits: 0, misses: 0 },
    });
    expect(await (await f('https://example.test/llvm-resources.tar')).text()).toBe('ok');
    await expect(f('https://example.test/llvm-resources.tar')).rejects.toThrow(/HTTP 404/);
  });
});
