// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { BrowserStore } from './browserStore.js';

// The one read path that used to cast `JSON.parse` output straight to `WorkspaceSnapshot`
// (15-security… §8 item 4). These tests are the reason the cast is gone: each plants a shape
// that type-checked but was not true, and asserts the store reports absence rather than
// handing a damaged object to the editor.
describe('BrowserStore reads nothing it has not validated', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const KEY = 'odyssey:workspace:sql-01-select';

  it('restores a snapshot that decodes', async () => {
    const store = new BrowserStore();
    await store.write({ lessonId: 'sql-01-select', sql: 'SELECT 1;', savedAt: '2026-12-06T00:00:00.000Z' });
    expect(await store.read('sql-01-select')).toEqual({
      lessonId: 'sql-01-select',
      sql: 'SELECT 1;',
      savedAt: '2026-12-06T00:00:00.000Z',
    });
  });

  it('reports absence for a snapshot that is not JSON, and leaves the value in place', async () => {
    localStorage.setItem(KEY, '{"lessonId"');
    expect(await new BrowserStore().read('sql-01-select')).toBeNull();
    expect(localStorage.getItem(KEY)).toBe('{"lessonId"');
  });

  it('reports absence for a snapshot whose fields are the wrong type', async () => {
    localStorage.setItem(KEY, JSON.stringify({ lessonId: 'sql-01-select', sql: 42, savedAt: null }));
    expect(await new BrowserStore().read('sql-01-select')).toBeNull();
  });

  it('reports absence for a snapshot that is an array', async () => {
    localStorage.setItem(KEY, JSON.stringify(['SELECT 1;']));
    expect(await new BrowserStore().read('sql-01-select')).toBeNull();
  });

  it('refuses stored text over the cap this build keeps', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ lessonId: 'sql-01-select', sql: 'x'.repeat(20_001), savedAt: '2026-12-06T00:00:00.000Z' }),
    );
    expect(await new BrowserStore().read('sql-01-select')).toBeNull();
  });

  it('validates the breadcrumb too', async () => {
    const store = new BrowserStore();
    localStorage.setItem('odyssey:breadcrumb:sql-01-select', JSON.stringify({ lessonId: 'sql-01-select' }));
    expect(await store.readBreadcrumb('sql-01-select')).toBeNull();
    localStorage.setItem(
      'odyssey:breadcrumb:sql-01-select',
      JSON.stringify({ lessonId: 'sql-01-select', lastSeenAt: '2026-12-06T00:00:00.000Z' }),
    );
    expect(await store.readBreadcrumb('sql-01-select')).toEqual({
      lessonId: 'sql-01-select',
      lastSeenAt: '2026-12-06T00:00:00.000Z',
    });
  });
});
