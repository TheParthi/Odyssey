// @vitest-environment jsdom
import { SqlFault } from '@odyssey/engine-sql';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPGliteEngine, onEngineStopped, QUERY_LIMIT_MS, STOPPED_MESSAGE } from './loader.js';

/** A worker that answers everything except a statement containing "forever". */
class FakeWorker extends EventTarget {
  static terminated = 0;
  postMessage(m: { id: number; sql?: string }) {
    if (m.sql?.includes('forever') === true) return;
    const value = m.sql === undefined ? null : { rows: [{ v: 'PostgreSQL 17', n: 0 }], fields: [] };
    queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', { data: { kind: 'ok', id: m.id, value } })));
  }
  terminate() {
    FakeWorker.terminated += 1;
  }
}

describe('a statement that never ends', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('is stopped after the limit, in Odyssey’s name, and the dead engine answers at once', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const stopped = vi.fn();
    const engine = await loadPGliteEngine(() => undefined, new AbortController().signal);
    onEngineStopped(stopped);
    vi.useFakeTimers();
    const run = engine.execute({ sql: 'select forever', datasetId: 'staffing-v2' }).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(QUERY_LIMIT_MS + 1);
    const fault = await run;
    expect(fault).toBeInstanceOf(SqlFault);
    expect((fault as SqlFault).message).toBe(STOPPED_MESSAGE);
    expect((fault as SqlFault).fromDatabase).toBe(false);
    expect(FakeWorker.terminated).toBe(1);
    expect(stopped).toHaveBeenCalledOnce();
    await expect(engine.execute({ sql: 'select 1', datasetId: 'staffing-v2' })).rejects.toThrow(STOPPED_MESSAGE);
  });
});
