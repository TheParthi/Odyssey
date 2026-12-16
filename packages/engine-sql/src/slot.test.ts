import { describe, expect, it, vi } from 'vitest';
import { EngineSlot } from './slot.js';
import type { SqlEngine } from './program.js';

const fakeEngine = (): SqlEngine => ({
  id: 'test-double@0',
  domain: 'sql',
  ownedProvenance: ['real'],
  prepare: async () => {},
  execute: async () => {
    throw new Error('this test double never returns rows, by design');
  },
  integrity: [],
  serverVersion: null,
  disposed: false,
  resetScratch: async () => {},
  resetDataset: async () => {},
  trace: () => Promise.reject(new Error('not used')),
  walk: () => Promise.reject(new Error('not used')),
  checkChange: () => Promise.reject(new Error('not used')),
  dispose: async () => {},
});

describe('EngineSlot', () => {
  it('starts absent, not loading and not ready', () => {
    const s = new EngineSlot().state;
    expect(s.kind).toBe('absent');
    if (s.kind !== 'absent') throw new Error('unreachable');
    expect(s.reason.kind).toBe('not-requested');
  });

  it('with no loader, says so instead of pretending', async () => {
    const s = await new EngineSlot().request();
    expect(s.kind).toBe('absent');
    if (s.kind !== 'absent' || s.reason.kind !== 'failed') throw new Error('unreachable');
    expect(s.reason.detail).toMatch(/no engine loader registered/);
    expect(s.reason.detail).toMatch(/will invent results/);
  });

  it('negative pair: WITH a loader it does become ready, so the branch above is real', async () => {
    const slot = new EngineSlot(async () => fakeEngine());
    const s = await slot.request();
    expect(s.kind).toBe('ready');
  });

  it('reports real byte progress to subscribers while loading', async () => {
    const seen: Array<[number, number | null]> = [];
    const slot = new EngineSlot(async (onProgress) => {
      onProgress(1024, 3840000);
      return fakeEngine();
    });
    slot.subscribe((s) => {
      if (s.kind === 'absent' && s.reason.kind === 'loading') {
        seen.push([s.reason.bytesLoaded, s.reason.bytesTotal]);
      }
    });
    await slot.request();
    expect(seen).toContainEqual([1024, 3840000]);
  });

  it('a failing loader surfaces the real message, not a generic one', async () => {
    const slot = new EngineSlot(async () => {
      throw new Error('WebAssembly.instantiate: out of memory');
    });
    const s = await slot.request();
    if (s.kind !== 'absent' || s.reason.kind !== 'failed') throw new Error('unreachable');
    expect(s.reason.detail).toBe('WebAssembly.instantiate: out of memory');
  });

  it('cancelling reports cancelled, not failed', async () => {
    const slot = new EngineSlot(
      (_onProgress, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );
    const p = slot.request();
    slot.cancel();
    const s = await p;
    if (s.kind !== 'absent') throw new Error('unreachable');
    expect(s.reason.kind).toBe('cancelled');
  });

  it('does not re-request once ready', async () => {
    const loader = vi.fn(async () => fakeEngine());
    const slot = new EngineSlot(loader);
    await slot.request();
    await slot.request();
    expect(loader).toHaveBeenCalledTimes(1);
  });
});
