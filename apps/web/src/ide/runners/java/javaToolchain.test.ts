import { describe, expect, it } from 'vitest';
import { JAVA_TOOLCHAIN_BYTES, checkFiles, launcherSource, toCompilerMessage } from './javaCore.js';
import { JAVA_CACHE, fetchJavaToolchain, type JavaDownload, type JavaFetchStats } from './javaToolchain.js';

const BASE = 'https://example.test/Odyssey/toolchains/teavm-javac/';

/** An in-memory CacheStorage with what fetchJavaToolchain uses. */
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

function fakeFetch() {
  const asked: string[] = [];
  const f = (async (url: string) => {
    asked.push(url);
    return new Response(new TextEncoder().encode(`bytes of ${url.split('/').pop() ?? ''}`));
  }) as unknown as typeof fetch;
  return { f, asked };
}

describe('fetchJavaToolchain', () => {
  it('downloads the four files once from the given base, then serves them from Cache Storage', async () => {
    const caches = fakeCaches();
    caches.store.set('odyssey-teavm-javac-00000000', new Map()); // an older toolchain's cache
    const net = fakeFetch();
    const s1: JavaFetchStats = { hits: 0, misses: 0 };
    const seen: JavaDownload[] = [];
    const first = await fetchJavaToolchain({ base: BASE, realFetch: net.f, caches: caches.storage, stats: s1, onProgress: (d) => seen.push(d) });
    expect(net.asked.sort()).toEqual([`${BASE}compile-classlib-teavm.bin`, `${BASE}compiler.wasm`, `${BASE}compiler.wasm-runtime.js`, `${BASE}runtime-classlib-teavm.bin`]);
    expect(new TextDecoder().decode(first['compiler.wasm'])).toBe('bytes of compiler.wasm');
    expect(s1).toEqual({ hits: 0, misses: 4 });
    expect(seen.at(-1)).toMatchObject({ totalBytes: JAVA_TOOLCHAIN_BYTES, fromCache: false });
    expect([...caches.store.keys()]).toEqual([JAVA_CACHE]);

    const s2: JavaFetchStats = { hits: 0, misses: 0 };
    const seen2: JavaDownload[] = [];
    const again = await fetchJavaToolchain({ base: BASE, realFetch: net.f, caches: caches.storage, stats: s2, onProgress: (d) => seen2.push(d) });
    expect(net.asked).toHaveLength(4);
    expect(s2).toEqual({ hits: 4, misses: 0 });
    expect(seen2.at(-1)?.fromCache).toBe(true);
    expect(new TextDecoder().decode(again['compiler.wasm-runtime.js'])).toBe('bytes of compiler.wasm-runtime.js');
  });

  it('can fetch only some files, works without Cache Storage, and fails loudly on an HTTP error', async () => {
    const net = fakeFetch();
    const only = await fetchJavaToolchain({ base: BASE, realFetch: net.f, caches: null, stats: { hits: 0, misses: 0 }, only: ['compiler.wasm-runtime.js'] });
    expect(Object.keys(only)).toEqual(['compiler.wasm-runtime.js']);
    const failing = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
    await expect(fetchJavaToolchain({ base: BASE, realFetch: failing, caches: null, stats: { hits: 0, misses: 0 } })).rejects.toThrow(/HTTP 404/);
  });
});

describe('Java compiler messages and file checks', () => {
  it('maps javac and TeaVM diagnostics to file, line and column', () => {
    expect(toCompilerMessage({ type: 'javac', severity: 'ERROR', fileName: '/src/Helper.java', lineNumber: 3, columnNumber: 13, message: 'incompatible types' })).toEqual({
      file: 'Helper.java',
      line: 3,
      column: 13,
      severity: 'error',
      message: 'incompatible types',
    });
    expect(toCompilerMessage({ type: 'javac', severity: 'MANDATORY_WARNING', fileName: 'A.java', lineNumber: 1, columnNumber: 1, message: 'w' }).severity).toBe('warning');
    expect(toCompilerMessage({ type: 'teavm', severity: 'error', fileName: null, lineNumber: -1, message: 'Method not found' })).toEqual({
      file: '',
      line: 0,
      column: 0,
      severity: 'error',
      message: 'While generating WebAssembly (TeaVM): Method not found',
    });
  });

  it('refuses unusable names and package lines, and an empty program', () => {
    expect(checkFiles([{ name: 'dir/Main.java', content: '' }])[0]?.message).toMatch(/not a usable Java file name/);
    expect(checkFiles([{ name: 'main.cpp', content: '' }])).toHaveLength(1);
    expect(checkFiles([{ name: 'Main.java', content: 'import x;\n  package a.b;\n' }])[0]).toMatchObject({ file: 'Main.java', line: 2 });
    expect(checkFiles([])[0]?.message).toMatch(/no \.java file/);
    expect(checkFiles([{ name: 'Main.java', content: 'class Main {}' }])).toEqual([]);
  });

  it('accepts a foldered file only when its package line names that folder', () => {
    expect(checkFiles([{ name: 'club/entity/Member.java', content: 'package club.entity;\npublic class Member {}' }])).toEqual([]);
    expect(checkFiles([{ name: 'club/Member.java', content: '\npackage other;\n' }])[0]).toMatchObject({ line: 2, message: expect.stringContaining('package club;') });
  });

  it('wraps the learner main class in the launcher', () => {
    expect(launcherSource('Main')).toContain('Main.main(args);');
  });
});
