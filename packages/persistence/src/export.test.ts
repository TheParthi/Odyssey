import { describe, expect, it } from 'vitest';
import { MemoryStore } from './store.js';
import {
  collectExport,
  exportFilename,
  persistMessage,
  requestPersistentStorage,
  toExportText,
  type PersistOutcome,
} from './export.js';

describe('export', () => {
  it('collects every saved lesson, oldest first', async () => {
    const store = new MemoryStore();
    await store.write({ lessonId: 'sql-02-where', sql: 'select 2', savedAt: '2026-12-05T10:00:00.000Z' });
    await store.write({ lessonId: 'sql-01-select', sql: 'select 1', savedAt: '2026-12-04T10:00:00.000Z' });

    const bundle = await collectExport(store, () => '2026-12-05T12:00:00.000Z');
    expect(bundle.snapshots.map((s) => s.lessonId)).toEqual(['sql-01-select', 'sql-02-where']);
    expect(bundle.exportedAt).toBe('2026-12-05T12:00:00.000Z');
  });

  it('writes the lesson, the save time and runnable SQL', async () => {
    const store = new MemoryStore();
    await store.write({ lessonId: 'sql-01-select', sql: 'select name from employees', savedAt: '2026-12-04T10:00:00.000Z' });
    const text = toExportText(await collectExport(store, () => '2026-12-05T12:00:00.000Z'));

    expect(text).toContain('-- sql-01-select — last saved 2026-12-04T10:00:00.000Z');
    expect(text).toContain('select name from employees\n;');
    // The learner is told what the file is for, because the product never says "saved" alone.
    expect(text).toContain('Odyssey keeps work in this browser only');
  });

  it('an empty export explains itself rather than being a zero-byte file', async () => {
    const text = toExportText(await collectExport(new MemoryStore(), () => '2026-12-05T12:00:00.000Z'));
    expect(text).toContain('Nothing has been saved yet');
    expect(text.length).toBeGreaterThan(100);
  });

  it('names the file by the day it was exported', () => {
    expect(exportFilename('2026-12-05T12:00:00.000Z')).toBe('odyssey-queries-2026-12-05.sql');
  });
});

describe('the persistent-storage request', () => {
  it('reports what the browser actually answered', async () => {
    expect(await requestPersistentStorage({ persist: async () => true })).toBe('granted');
    expect(await requestPersistentStorage({ persist: async () => false })).toBe('refused');
    expect(await requestPersistentStorage(undefined)).toBe('unsupported');
    expect(await requestPersistentStorage({})).toBe('unsupported');
    expect(
      await requestPersistentStorage({
        persist: () => {
          throw new Error('nope');
        },
      }),
    ).toBe('error');
  });

  it('never dresses a refusal as a success, and always names the next action', () => {
    const outcomes: ReadonlyArray<PersistOutcome> = ['granted', 'refused', 'unsupported', 'error'];
    for (const o of outcomes) {
      const m = persistMessage(o);
      expect(m.length).toBeGreaterThan(20);
      if (o !== 'granted') expect(m.toLowerCase()).toContain('export');
    }
    expect(persistMessage('refused')).toContain('said no');
  });
});
