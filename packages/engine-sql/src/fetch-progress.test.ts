import { describe, expect, it, vi } from 'vitest';
import { fetchWithProgress } from './fetch-progress.js';

function response(chunks: ReadonlyArray<Uint8Array>, headers: Record<string, string>) {
  let i = 0;
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: { get: (k: string) => headers[k.toLowerCase()] ?? null },
    body: {
      getReader: () => ({
        read: async () =>
          i < chunks.length ? { done: false, value: chunks[i++] } : { done: true, value: undefined },
      }),
    },
    arrayBuffer: async () => new Uint8Array(0).buffer,
  } as unknown as Response;
}

const chunk = (n: number) => new Uint8Array(n).fill(1);

describe('fetchWithProgress', () => {
  it('reports a total when the response is not content-encoded', async () => {
    vi.stubGlobal('fetch', async () => response([chunk(4), chunk(6)], { 'content-length': '10' }));
    const seen: Array<[number, number | null]> = [];
    const buf = await fetchWithProgress('/x.wasm', (l, t) => seen.push([l, t]));
    expect(buf.byteLength).toBe(10);
    expect(seen).toEqual([
      [4, 10],
      [10, 10],
    ]);
    vi.unstubAllGlobals();
  });

  // The honesty rule: Content-Length is wire bytes, the stream yields decompressed bytes, and
  // dividing one by the other gives a bar that races past 100%. So there is no total.
  it('reports NO total when the response is compressed, rather than a wrong one', async () => {
    vi.stubGlobal('fetch', async () =>
      response([chunk(9)], { 'content-length': '3', 'content-encoding': 'br' }),
    );
    const seen: Array<[number, number | null]> = [];
    await fetchWithProgress('/x.wasm', (l, t) => seen.push([l, t]));
    expect(seen).toEqual([[9, null]]);
    vi.unstubAllGlobals();
  });

  it('treats identity encoding as not encoded', async () => {
    vi.stubGlobal('fetch', async () =>
      response([chunk(5)], { 'content-length': '5', 'content-encoding': 'identity' }),
    );
    const seen: Array<number | null> = [];
    await fetchWithProgress('/x.wasm', (_l, t) => seen.push(t));
    expect(seen).toEqual([5]);
    vi.unstubAllGlobals();
  });

  it('names the URL and the status when the download fails', async () => {
    vi.stubGlobal('fetch', async () => ({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      headers: { get: () => null },
    }) as unknown as Response);
    await expect(fetchWithProgress('/pglite.wasm', () => {})).rejects.toThrow(
      /Could not download \/pglite\.wasm: 503 Service Unavailable/,
    );
    vi.unstubAllGlobals();
  });

  it('reassembles the chunks in order', async () => {
    const a = new Uint8Array([1, 2]);
    const b = new Uint8Array([3, 4, 5]);
    vi.stubGlobal('fetch', async () => response([a, b], { 'content-length': '5' }));
    const buf = await fetchWithProgress('/x', () => {});
    expect([...new Uint8Array(buf)]).toEqual([1, 2, 3, 4, 5]);
    vi.unstubAllGlobals();
  });
});
