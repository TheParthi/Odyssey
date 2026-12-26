// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { savingWords, notSaving } from '../savingWords.js';
import { OWNER_KEY, stateKey } from './keys.js';
import { startSaving, sweep, type Saver } from './run.js';
import { NO_PROBLEMS, onOutsideChange, resetSyncStatus, setSyncStatus, syncStatus } from './status.js';

/** Just enough of the server for the timing: what it answers is proved in engine.test.ts. */
class Server {
  ver = 0;
  rows = new Map<string, { value: string; ver: number }>();
  away = false;
  hang = false;
  calls: string[] = [];
  call = async (path: string, init: RequestInit = {}): Promise<Response> => {
    this.calls.push(`${init.method ?? 'GET'} ${path.split('?')[0] ?? ''}`);
    if (this.hang) return new Promise(() => undefined);
    if (this.away) throw new TypeError('Failed to fetch');
    if (init.method === 'POST' && path === '/v1/kv') {
      const { changes } = JSON.parse(String(init.body)) as { changes: { key: string; value: string | null }[] };
      const results = changes.map(({ key, value }) => {
        this.ver += 1;
        if (value === null) this.rows.delete(key);
        else this.rows.set(key, { value, ver: this.ver });
        return { key, ok: true, ver: this.ver };
      });
      return Response.json({ results });
    }
    if (init.method === 'DELETE') {
      this.rows.clear();
      return Response.json({ removed: 1 });
    }
    const since = Number(new URLSearchParams(path.split('?')[1]).get('since'));
    const items = [...this.rows].map(([key, r]) => ({ key, ...r })).filter((i) => i.ver > since).sort((a, b) => a.ver - b.ver);
    return Response.json({ more: false, items });
  };
}

const DRAFT = 'odyssey:draft:v1:two-sum';
let server: Server;
let saver: Saver | null = null;
const start = (): Saver => (saver = startSaving('ann', server.call));

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  resetSyncStatus();
  server = new Server();
});
afterEach(() => {
  saver?.stop();
  saver = null;
  vi.useRealTimers();
});

describe('opening', () => {
  it('waits for the saved work in a browser that has none, then opens the pages', async () => {
    server.rows.set(DRAFT, { value: '"mine"', ver: 1 });
    server.ver = 1;
    start();
    expect(syncStatus().phase).toBe('loading');
    await vi.advanceTimersByTimeAsync(0);
    expect(syncStatus().phase).toBe('ready');
    expect(localStorage.getItem(DRAFT)).toBe('"mine"');
  });

  it('says so when the saved work cannot be loaded, and offers both ways on', async () => {
    server.away = true;
    const s = start();
    await vi.advanceTimersByTimeAsync(0);
    expect(syncStatus()).toMatchObject({ phase: 'failed', saving: 'offline' });
    s.goOn();
    expect(syncStatus().phase).toBe('ready');
    server.away = false;
    localStorage.setItem(DRAFT, '"later"');
    await vi.advanceTimersByTimeAsync(70_000);
    expect(server.rows.get(DRAFT)?.value).toBe('"later"');
    expect(syncStatus().saving).toBe('saved');
  });

  it('opens a browser that already has the work within a few seconds, server or no server', async () => {
    localStorage.setItem(OWNER_KEY, 'ann');
    localStorage.setItem(stateKey('ann'), JSON.stringify({ v: 2, cursor: 0, keys: {} }));
    server.hang = true;
    start();
    await vi.advanceTimersByTimeAsync(2400);
    expect(syncStatus().phase).toBe('loading');
    await vi.advanceTimersByTimeAsync(200);
    expect(syncStatus().phase).toBe('ready');
  });

  it('sends nothing of what was here first until the person says it is theirs', async () => {
    localStorage.setItem(DRAFT, '"old"');
    const s = start();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(syncStatus().phase).toBe('asking');
    expect(server.calls).toEqual([]);
    s.accept();
    await vi.advanceTimersByTimeAsync(0);
    expect(syncStatus().phase).toBe('ready');
    expect(server.rows.get(DRAFT)?.value).toBe('"old"');
  });

  it('leaves that work alone when they sign out instead', async () => {
    localStorage.setItem(DRAFT, '"old"');
    await start().leave();
    expect(localStorage.getItem(DRAFT)).toBe('"old"');
    expect(server.calls).toEqual([]);
  });
});

describe('while working', () => {
  it('saves a few seconds after a change, and keeps saving somebody who never pauses', async () => {
    start();
    await vi.advanceTimersByTimeAsync(0);
    localStorage.setItem(DRAFT, '"a"');
    await vi.advanceTimersByTimeAsync(3000);
    expect(syncStatus().saving).toBe('pending');
    await vi.advanceTimersByTimeAsync(3000);
    expect(server.rows.get(DRAFT)?.value).toBe('"a"');
    expect(syncStatus().saving).toBe('saved');
    for (let i = 0; i < 20; i++) {
      localStorage.setItem(DRAFT, `"typing ${String(i)}"`);
      await vi.advanceTimersByTimeAsync(1000);
    }
    expect(server.rows.get(DRAFT)?.value).toMatch(/typing/);
  });

  it('is quiet when nothing changes', async () => {
    start();
    await vi.advanceTimersByTimeAsync(0);
    server.calls.length = 0;
    await vi.advanceTimersByTimeAsync(120_000);
    expect(server.calls).toEqual([]);
  });

  it('starts again when this site\'s data is cleared under the open page, instead of saying all is saved', async () => {
    server.rows.set(DRAFT, { value: '"mine"', ver: 1 });
    server.ver = 1;
    start();
    await vi.advanceTimersByTimeAsync(100);
    localStorage.clear();
    localStorage.setItem('odyssey:draft:v1:after', '"after"');
    await vi.advanceTimersByTimeAsync(15_000);
    expect(localStorage.getItem(OWNER_KEY)).toBe('ann');
    expect(localStorage.getItem(DRAFT)).toBe('"mine"');
    expect(server.rows.get('odyssey:draft:v1:after')?.value).toBe('"after"');
  });

  it('lets go of what open pages hold when everything is deleted', async () => {
    const s = start();
    await vi.advanceTimersByTimeAsync(100);
    localStorage.setItem(DRAFT, '"x"');
    const heard = vi.fn();
    const off = onOutsideChange((k) => k === DRAFT, heard);
    const report = await s.erase();
    off();
    expect(report.removed).toContain(DRAFT);
    expect(heard).toHaveBeenCalled();
  });

  it('tells an open page that what it holds was changed elsewhere', async () => {
    const heard = vi.fn();
    const off = onOutsideChange((k) => k === DRAFT, heard);
    server.rows.set(DRAFT, { value: '"new"', ver: 1 });
    server.ver = 1;
    start();
    await vi.advanceTimersByTimeAsync(0);
    off();
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe('signing out', () => {
  it('saves what is left, then clears the work and keeps the look', async () => {
    const s = start();
    await vi.advanceTimersByTimeAsync(0);
    localStorage.setItem(DRAFT, '"last words"');
    localStorage.setItem('odyssey:theme', 'dark');
    const left = s.leave();
    await vi.advanceTimersByTimeAsync(600);
    await left;
    expect(server.rows.get(DRAFT)?.value).toBe('"last words"');
    expect(localStorage.getItem(DRAFT)).toBeNull();
    expect(localStorage.getItem('odyssey:theme')).toBe('dark');
    expect(localStorage.getItem(OWNER_KEY)).toBeNull();
    // A page closing late writes once more; the sweep takes it.
    localStorage.setItem(DRAFT, '"late"');
    sweep('ann');
    expect(localStorage.getItem(DRAFT)).toBeNull();
  });

  it('keeps the work here when the server cannot take it', async () => {
    const s = start();
    await vi.advanceTimersByTimeAsync(0);
    localStorage.setItem(DRAFT, '"unsaved"');
    server.hang = true;
    const left = s.leave();
    await vi.advanceTimersByTimeAsync(9000);
    await left;
    expect(localStorage.getItem(DRAFT)).toBe('"unsaved"');
    expect(localStorage.getItem(OWNER_KEY)).toBe('ann');
    sweep('ann');
    expect(localStorage.getItem(DRAFT)).toBe('"unsaved"');
  });
});

describe('the words for it', () => {
  it('never says everything is saved when something is not', () => {
    setSyncStatus({ phase: 'ready', saving: 'saved' });
    expect(savingWords(syncStatus())).toEqual({ ok: true, now: 'Everything is saved', more: [] });
    expect(notSaving(syncStatus())).toBe(false);
    setSyncStatus({ problems: { ...NO_PROBLEMS, tooLarge: ['odyssey:x'] } });
    expect(savingWords(syncStatus())).toMatchObject({ ok: false, now: 'Saved, except what is listed here' });
    expect(notSaving(syncStatus())).toBe(true);
    setSyncStatus({ problems: NO_PROBLEMS, saving: 'offline' });
    expect(savingWords(syncStatus()).ok).toBe(false);
    expect(notSaving(syncStatus())).toBe(true);
  });
});
