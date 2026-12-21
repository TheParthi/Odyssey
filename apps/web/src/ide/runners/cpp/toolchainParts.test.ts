import { describe, expect, it } from 'vitest';
import { makeToolchainFetch, type FetchStats } from './toolchainFetch.js';
import { MANIFEST_SUFFIX, fetchJoined, parseManifest, partName, sha256Hex, splitBytes, type PartsManifest } from './toolchainParts.js';

const DIR = 'https://example.test/assets/';
const FILE = 'llvm.core-AbC.wasm';
const URL_ = `${DIR}${FILE}`;

/** Bytes that differ at every position, so a part out of order or shifted by one is caught. */
const sample = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 31 + 7) % 251);

/** A static host serving a split file, recording each request. */
async function host(bytes: Uint8Array, partBytes: number, tamper?: (files: Map<string, Uint8Array | string>) => void) {
  const { manifest, parts } = await splitBytes(FILE, bytes, partBytes);
  const files = new Map<string, Uint8Array | string>([[`${URL_}${MANIFEST_SUFFIX}`, JSON.stringify(manifest)]]);
  for (const p of parts) files.set(`${DIR}${p.name}`, p.bytes);
  tamper?.(files);
  const asked: string[] = [];
  const realFetch = ((input: RequestInfo | URL) => {
    const u = String(input);
    asked.push(u);
    const f = files.get(u);
    // Like Cloudflare Pages without a 404.html: an unknown path gets the page itself.
    if (f === undefined) return Promise.resolve(new Response('<!doctype html><title>Odyssey</title>', { status: 200, headers: { 'content-type': 'text/html' } }));
    return Promise.resolve(new Response(typeof f === 'string' ? f : (f.slice() as Uint8Array<ArrayBuffer>)));
  }) as typeof fetch;
  return { manifest, parts, realFetch, asked, files };
}

describe('splitting', () => {
  it('cuts into parts of the given size, keeping the extension, and describes them', async () => {
    const bytes = sample(2500);
    const { manifest, parts } = await splitBytes(FILE, bytes, 1000);
    expect(parts.map((p) => p.name)).toEqual(['llvm.core-AbC.part0.wasm', 'llvm.core-AbC.part1.wasm', 'llvm.core-AbC.part2.wasm']);
    expect(parts.map((p) => p.bytes.length)).toEqual([1000, 1000, 500]);
    expect(manifest).toMatchObject({ version: 1, file: FILE, size: 2500, sha256: await sha256Hex(bytes) });
    expect(manifest.parts.map((p) => p.size)).toEqual([1000, 1000, 500]);
    expect(partName('llvm-resources-Q1.tar', 0)).toBe('llvm-resources-Q1.part0.tar');
  });

  it('makes one part for a small file, and one empty part for an empty one', async () => {
    expect((await splitBytes(FILE, sample(10), 1000)).parts).toHaveLength(1);
    expect((await splitBytes(FILE, new Uint8Array(0), 1000)).manifest.parts).toEqual([{ name: 'llvm.core-AbC.part0.wasm', size: 0, sha256: await sha256Hex(new Uint8Array(0)) }]);
  });
});

describe('reading a manifest', () => {
  const good = async (): Promise<PartsManifest> => (await splitBytes(FILE, sample(2500), 1000)).manifest;

  it('accepts what the build writes', async () => {
    const m = await good();
    expect(parseManifest(JSON.stringify(m), FILE)).toEqual(m);
  });

  it('refuses a page served in its place, another file, misnamed parts, wrong totals and missing checksums', async () => {
    const m = await good();
    expect(() => parseManifest('<!doctype html>', FILE)).toThrow(/not there/);
    expect(() => parseManifest(JSON.stringify({ ...m, file: 'other.wasm' }), FILE)).toThrow(/describes other\.wasm/);
    expect(() => parseManifest(JSON.stringify({ ...m, parts: [m.parts[1], m.parts[0], m.parts[2]] }), FILE)).toThrow(/misnamed/);
    expect(() => parseManifest(JSON.stringify({ ...m, parts: [{ ...m.parts[0], name: '../../evil.wasm' }, ...m.parts.slice(1)] }), FILE)).toThrow(/misnamed/);
    expect(() => parseManifest(JSON.stringify({ ...m, size: 2501 }), FILE)).toThrow(/add up/);
    expect(() => parseManifest(JSON.stringify({ ...m, parts: [{ ...m.parts[0], sha256: 'x' }, ...m.parts.slice(1)] }), FILE)).toThrow(/checksum/);
    expect(() => parseManifest(JSON.stringify({ ...m, version: 2 }), FILE)).toThrow(/format/);
  });
});

describe('fetchJoined', () => {
  it('gives back the exact original bytes, typed as the original, with its full length', async () => {
    const bytes = sample(2500);
    const { realFetch, asked } = await host(bytes, 1000);
    const res = await fetchJoined(URL_, realFetch);
    expect(res.headers.get('content-type')).toBe('application/wasm');
    expect(res.headers.get('content-length')).toBe('2500');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
    expect(asked).toEqual([`${URL_}${MANIFEST_SUFFIX}`, `${DIR}llvm.core-AbC.part0.wasm`, `${DIR}llvm.core-AbC.part1.wasm`, `${DIR}llvm.core-AbC.part2.wasm`]);
  });

  it('fails, with nothing passed on from the bad part, when a part is damaged, short or missing', async () => {
    const damaged = await host(sample(2500), 1000, (f) => {
      const p = f.get(`${DIR}llvm.core-AbC.part1.wasm`) as Uint8Array;
      const copy = p.slice();
      copy[5] = (copy[5] ?? 0) ^ 1;
      f.set(`${DIR}llvm.core-AbC.part1.wasm`, copy);
    });
    await expect((await fetchJoined(URL_, damaged.realFetch)).arrayBuffer()).rejects.toThrow(/part1\.wasm does not match its checksum/);

    const short = await host(sample(2500), 1000, (f) => f.set(`${DIR}llvm.core-AbC.part2.wasm`, sample(499)));
    await expect((await fetchJoined(URL_, short.realFetch)).arrayBuffer()).rejects.toThrow(/part2\.wasm is 499 bytes, not 500/);

    const missing = await host(sample(2500), 1000, (f) => f.delete(`${DIR}llvm.core-AbC.part0.wasm`));
    await expect((await fetchJoined(URL_, missing.realFetch)).arrayBuffer()).rejects.toThrow(/part0\.wasm is \d+ bytes|checksum/);
  });

  it('fails clearly when the manifest itself is missing', async () => {
    const none = await host(sample(10), 1000, (f) => f.delete(`${URL_}${MANIFEST_SUFFIX}`));
    await expect(fetchJoined(URL_, none.realFetch)).rejects.toThrow(/parts list for llvm\.core-AbC\.wasm is not there/);
  });

  it('streams: the first part reaches the reader before the last is downloaded', async () => {
    const { realFetch, asked } = await host(sample(2500), 1000);
    const reader = (await fetchJoined(URL_, realFetch)).body?.getReader();
    const first = await reader?.read();
    expect(first?.value?.length).toBe(1000);
    expect(asked.some((u) => u.endsWith('part2.wasm'))).toBe(false);
    await reader?.cancel();
  });
});

describe('toolchainFetch with parts', () => {
  it('joins the parts for the library, keeps the whole file in Cache Storage, and serves it from there next time', async () => {
    const bytes = sample(2500);
    const { realFetch, asked } = await host(bytes, 1000);
    const store = new Map<string, Response>();
    const caches = {
      open: () =>
        Promise.resolve({
          match: (u: string) => Promise.resolve(store.get(u)?.clone()),
          put: async (u: string, r: Response) => void store.set(u, new Response(await r.arrayBuffer(), { headers: r.headers })),
          keys: () => Promise.resolve([...store.keys()].map((u) => new Request(u))),
          delete: () => Promise.resolve(true),
        }),
    } as unknown as CacheStorage;
    const stats: FetchStats = { hits: 0, misses: 0 };
    const tf = makeToolchainFetch({ assets: [{ name: 'llvm.core.wasm', url: `/assets/${FILE}`, parts: true }], base: `${DIR}cpp.worker.js`, realFetch, caches, stats });
    // The library asks for its own name; it gets the joined file.
    const first = await tf('https://example.test/node_modules/llvm.core.wasm');
    expect(first.headers.get('content-type')).toBe('application/wasm');
    expect(new Uint8Array(await first.arrayBuffer())).toEqual(bytes);
    await new Promise((r) => setTimeout(r, 20));
    expect(store.has(URL_)).toBe(true);
    const before = asked.length;
    const again = await tf('https://example.test/node_modules/llvm.core.wasm');
    expect(new Uint8Array(await again.arrayBuffer())).toEqual(bytes);
    expect(asked.length).toBe(before);
    expect(stats).toEqual({ hits: 1, misses: 1 });
  });

  it('never stores a file whose part failed its checksum', async () => {
    const { realFetch } = await host(sample(2500), 1000, (f) => f.set(`${DIR}llvm.core-AbC.part2.wasm`, sample(500)));
    const store = new Map<string, Response>();
    const caches = {
      open: () => Promise.resolve({ match: () => Promise.resolve(undefined), put: (u: string, r: Response) => Promise.resolve(void store.set(u, r)), keys: () => Promise.resolve([]), delete: () => Promise.resolve(true) }),
    } as unknown as CacheStorage;
    const tf = makeToolchainFetch({ assets: [{ name: 'llvm.core.wasm', url: `/assets/${FILE}`, parts: true }], base: `${DIR}w.js`, realFetch, caches, stats: { hits: 0, misses: 0 } });
    await expect((await tf(URL_)).arrayBuffer()).rejects.toThrow(/checksum/);
    await new Promise((r) => setTimeout(r, 20));
    expect(store.size).toBe(0);
  });
});
