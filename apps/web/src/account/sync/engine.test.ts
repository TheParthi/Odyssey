/** The saving engine against the real server code, on a database in memory. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { attemptsOf, attemptsText } from './merge.js';
import { createEngine, SyncFailed, type Engine } from './engine.js';
import { accept, claim, clearOwn, hasWork, leftJustNow, refuse, wipe } from './owner.js';
import { heldKey, OWNER_KEY, stateKey } from './keys.js';
import type { SyncStatus } from './status.js';

type Call = (uid: string, path: string, init?: RequestInit) => Promise<Response>;
interface Server { readonly call: Call; readonly query: (sql: string) => Promise<unknown[]>; readonly again: (limits?: Record<string, number>) => Promise<Server>; readonly close: () => Promise<void> }
// The server is another project with its own types; only these two functions are used here.
const SERVER = '../../../../api/src/testServer.js';

let server: Server;
let small: Server;
beforeAll(async () => {
  const { startTestServer } = (await import(/* @vite-ignore */ SERVER)) as { startTestServer: (limits?: Record<string, number>) => Promise<Server> };
  server = await startTestServer();
  // The same database with less room: each test is a person of its own.
  small = await server.again({ userBytes: 2000, replyBytes: 200 });
});
afterAll(async () => {
  await small.close();
  await server.close();
});

class Shelf implements Storage {
  map = new Map<string, string>();
  room = Infinity;
  get length(): number { return this.map.size; }
  key(i: number): string | null { return [...this.map.keys()][i] ?? null; }
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void {
    const used = [...this.map].reduce((n, [a, b]) => n + (a === k ? 0 : a.length + b.length), 0);
    if (used + k.length + v.length > this.room) throw new Error('QuotaExceededError');
    this.map.set(k, v);
  }
  removeItem(k: string): void { this.map.delete(k); }
  clear(): void { this.map.clear(); }
}

interface Device {
  readonly store: Shelf;
  readonly engine: Engine;
  readonly arrived: string[];
  readonly status: Partial<SyncStatus>;
  readonly sent: { path: string; body: string }[];
  before: ((path: string) => void | Promise<void>) | null;
}
let person = '';
let n = 0;
beforeEach(() => {
  n += 1;
  person = `p${String(n)}`;
});

function device(on: Server = server, store = new Shelf(), uid = person): Device {
  store.setItem(OWNER_KEY, uid);
  const d: Device = { store, arrived: [], status: {}, sent: [], before: null, engine: undefined as unknown as Engine };
  const engine = createEngine({
    uid,
    store,
    call: async (path, init) => {
      d.sent.push({ path, body: String(init?.body ?? '') });
      await d.before?.(path);
      return on.call(uid, path, init);
    },
    report: (p) => Object.assign(d.status, p),
    arrived: (keys) => d.arrived.push(...keys),
  });
  return Object.assign(d, { engine });
}
const sync = (d: Device) => d.engine.round({ pull: true });
const get = (d: Device, k: string) => d.store.getItem(k);
const bank = (o: object) => JSON.stringify({ done: [], bookmarked: [], revision: {}, passed: {}, code: {}, lastOpened: null, notes: {}, submissions: {}, submissionsDropped: 0, submissionsDroppedBy: {}, hints: {}, ...o });
const DSA = 'odyssey:dsa-bank:v1';
const DRAFT = 'odyssey:draft:two-sum';

describe('one person on two devices', () => {
  it('finds everything again on a new device, and after the browser was cleared', async () => {
    const a = device();
    a.store.setItem(DSA, bank({ done: ['two-sum'], code: { 'two-sum': 'return []' } }));
    a.store.setItem(DRAFT, '"x = 1"');
    a.store.setItem('odyssey:theme', 'dark');
    a.store.setItem('odyssey:ui:sidebar', '200');
    await sync(a);
    expect(a.status.saving).toBe('saved');

    const b = device();
    await sync(b);
    expect(get(b, DSA)).toBe(get(a, DSA));
    expect(get(b, DRAFT)).toBe('"x = 1"');
    expect(get(b, 'odyssey:theme')).toBe('dark');
    expect(get(b, 'odyssey:ui:sidebar')).toBeNull();
    expect(b.arrived).toContain(DSA);

    a.store.clear();
    a.store.setItem(OWNER_KEY, person);
    await sync(a);
    expect(get(a, DRAFT)).toBe('"x = 1"');
  });

  it('keeps both devices\' ticks made while apart, and an untick stays unticked', async () => {
    const a = device();
    const b = device();
    a.store.setItem(DSA, bank({ done: ['p', 'q'] }));
    await sync(a);
    await sync(b);
    a.store.setItem(DSA, bank({ done: ['p', 'q', 'a'] }));
    b.store.setItem(DSA, bank({ done: ['q', 'b'] }));
    await b.engine.round();
    await a.engine.round();
    await sync(b);
    const done = (d: Device) => (JSON.parse(get(d, DSA) ?? '{}') as { done: string[] }).done.sort();
    expect(done(a)).toEqual(['a', 'b', 'q']);
    expect(done(b)).toEqual(['a', 'b', 'q']);
  });

  it('settles: once both agree, a round sends nothing', async () => {
    const a = device();
    const b = device();
    a.store.setItem(DSA, bank({ done: ['a'] }));
    b.store.setItem(DSA, bank({ done: ['b'] }));
    for (const d of [a, b, a, b]) await sync(d);
    a.sent.length = 0;
    b.sent.length = 0;
    await sync(a);
    await sync(b);
    expect([...a.sent, ...b.sent].map((s) => s.path.split('?')[0])).toEqual(['/v1/kv', '/v1/kv']);
    expect([...a.sent, ...b.sent].every((s) => s.body === '')).toBe(true);
    expect(get(a, DSA)).toBe(get(b, DSA));
  });

  it('carries a removal over, but an edit beats a removal', async () => {
    const a = device();
    const b = device();
    a.store.setItem(DRAFT, '"one"');
    a.store.setItem('odyssey:draft:other', '"one"');
    await sync(a);
    await sync(b);
    a.store.removeItem(DRAFT);
    a.store.removeItem('odyssey:draft:other');
    b.store.setItem('odyssey:draft:other', '"edited"');
    await sync(a);
    await sync(b);
    await sync(a);
    expect(get(b, DRAFT)).toBeNull();
    expect(get(a, 'odyssey:draft:other')).toBe('"edited"');
  });

  it('keeps the copy that lost when both edited one draft', async () => {
    const a = device();
    const b = device();
    a.store.setItem(DRAFT, '"base"');
    await sync(a);
    await sync(b);
    a.store.setItem(DRAFT, '"from a"');
    b.store.setItem(DRAFT, '"from b"');
    await sync(a);
    await sync(b);
    await sync(a);
    expect(get(a, DRAFT)).toBe('"from b"');
    expect(b.sent.some((s) => s.body.includes('"keep":true'))).toBe(true);
  });

  it('takes the later save of a workspace and sets the other aside', async () => {
    const W = 'odyssey:workspace:joins';
    const ws = (sql: string, savedAt: string) => JSON.stringify({ lessonId: 'joins', sql, savedAt });
    const a = device();
    const b = device();
    a.store.setItem(W, ws('later', '2026-12-02T00:00:00.000Z'));
    b.store.setItem(W, ws('earlier', '2026-12-01T00:00:00.000Z'));
    await sync(a);
    await sync(b);
    expect(get(b, W)).toContain('later');
    expect(b.sent.some((s) => s.body.includes('"aside"') && s.body.includes('earlier'))).toBe(true);
    expect(b.status.saving).toBe('saved');
  });

  it('gives a new browser the settled theme instead of taking its own', async () => {
    const a = device();
    a.store.setItem('odyssey:theme', 'dark');
    await sync(a);
    const b = device();
    b.store.setItem('odyssey:theme', 'light');
    await sync(b);
    expect(get(b, 'odyssey:theme')).toBe('dark');
  });
});

describe('when things go wrong', () => {
  it('keeps an edit made while a save was on its way', async () => {
    const a = device();
    a.store.setItem(DRAFT, '"one"');
    a.before = () => { a.before = null; a.store.setItem(DRAFT, '"two"'); };
    await a.engine.round();
    expect(a.status.saving).toBe('pending');
    await a.engine.round();
    const b = device();
    await sync(b);
    expect(get(b, DRAFT)).toBe('"two"');
  });

  it('keeps work here while the server is away, and sends it afterwards', async () => {
    const a = device();
    a.store.setItem(DRAFT, '"one"');
    a.before = () => { throw new TypeError('Failed to fetch'); };
    await expect(a.engine.round()).rejects.toMatchObject({ kind: 'offline' } satisfies Partial<SyncFailed>);
    expect(a.status.saving).toBe('offline');
    expect(await a.engine.finish(1000)).toBe(false);
    a.before = null;
    expect(await a.engine.finish(5000)).toBe(true);
  });

  it('is not confused when a save arrived but its answer was lost', async () => {
    const a = device();
    a.store.setItem(DRAFT, '"one"');
    await server.call(person, '/v1/kv', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ changes: [{ key: DRAFT, value: '"one"', base: 0 }] }) });
    await a.engine.round();
    expect(a.status.saving).toBe('saved');
  });

  it('never replaces or deletes the server\'s copy because this browser\'s is damaged', async () => {
    const a = device();
    a.store.setItem(DSA, bank({ done: ['a'] }));
    await sync(a);
    a.store.setItem(DSA, '{"done":');
    await sync(a);
    expect(a.status.problems?.unreadable).toEqual([DSA]);
    expect(get(a, DSA)).toBe('{"done":');
    a.store.removeItem(DSA);
    await sync(a);
    expect(get(a, DSA)).toBe(bank({ done: ['a'] }));
    expect(a.status.problems?.unreadable).toEqual([]);
  });

  it('leaves alone a value saved by a newer version', async () => {
    const a = device();
    const newer = JSON.stringify({ v: 9, data: {} });
    await server.call(person, '/v1/kv', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ changes: [{ key: 'odyssey:problem:notes', value: newer, base: 0 }] }) });
    const mine = JSON.stringify({ v: 1, data: { a: { text: 'x', hints: 0, updatedAt: 1 } } });
    a.store.setItem('odyssey:problem:notes', mine);
    await sync(a);
    expect(get(a, 'odyssey:problem:notes')).toBe(mine);
    expect(a.status.problems?.unreadable).toEqual(['odyssey:problem:notes']);
    expect(a.sent.some((s) => s.body.includes('"changes":[{'))).toBe(false);
    expect(await a.engine.finish(1000)).toBe(false);
  });

  it('says so when the browser has no room, and brings the work in later', async () => {
    const a = device();
    a.store.setItem(DRAFT, JSON.stringify('x'.repeat(3000)));
    await sync(a);
    const b = device();
    b.store.room = 1500;
    await sync(b);
    expect(b.status.problems?.noRoom).toBe(true);
    b.store.room = Infinity;
    await sync(b);
    expect(get(b, DRAFT)).toBe(get(a, DRAFT));
    expect(b.status.problems?.noRoom).toBe(false);
  });

  it('saves the rest when one item is too large or the space is used up, and does not resend them', async () => {
    const a = device();
    a.store.setItem('odyssey:draft:big', JSON.stringify('x'.repeat(1_100_000)));
    a.store.setItem(DRAFT, '"small"');
    await sync(a);
    expect(a.status.problems?.tooLarge).toEqual(['odyssey:draft:big']);
    expect(await a.engine.finish(1000)).toBe(false);

    const c = device(small);
    c.store.setItem(DRAFT, JSON.stringify('y'.repeat(3000)));
    c.store.setItem('odyssey:draft:z', '"fits"');
    await sync(c);
    expect(c.status.problems?.full).toBe(true);
    c.sent.length = 0;
    await c.engine.round();
    expect(c.sent).toEqual([]);
    const d = device(small);
    await sync(d);
    expect(get(d, 'odyssey:draft:z')).toBe('"fits"');
  });

  it('reads an answer that comes in several parts', async () => {
    const a = device(small);
    for (let i = 0; i < 8; i++) a.store.setItem(`odyssey:draft:k${String(i)}`, JSON.stringify('v'.repeat(90)));
    await sync(a);
    const b = device(small);
    await sync(b);
    expect([...b.store.map.keys()].filter((k) => k.startsWith('odyssey:draft:'))).toHaveLength(8);
  });

  it('sends more than a hundred changes', async () => {
    const a = device();
    for (let i = 0; i < 230; i++) a.store.setItem(`odyssey:draft:k${String(i)}`, '"v"');
    await sync(a);
    const b = device();
    await sync(b);
    expect([...b.store.map.keys()].filter((k) => k.startsWith('odyssey:draft:'))).toHaveLength(230);
  });

  it('stops at once when the browser changes hands, and takes no emptying browser for a deletion', async () => {
    const a = device();
    a.store.setItem(DRAFT, '"one"');
    await sync(a);
    const tab = device(server, a.store);
    wipe(a.store, person, Date.now());
    await expect(tab.engine.round()).rejects.toMatchObject({ kind: 'signed-out' });
    const b = device();
    await sync(b);
    expect(get(b, DRAFT)).toBe('"one"');
  });

  it('erases on the server, and the other device follows', async () => {
    const a = device();
    const b = device();
    a.store.setItem(DRAFT, '"one"');
    await sync(a);
    await sync(b);
    a.before = () => { throw new TypeError('Failed to fetch'); };
    await expect(a.engine.erase(() => a.store.removeItem(DRAFT))).rejects.toMatchObject({ kind: 'offline' });
    expect(get(a, DRAFT)).toBe('"one"');
    a.before = null;
    await a.engine.erase(() => a.store.removeItem(DRAFT));
    await sync(a);
    await sync(b);
    expect(get(b, DRAFT)).toBeNull();
  });
});

describe('a deletion, and a backup put back', () => {
  const try_ = (id: string, at: string) => ({ studio: 'dsa' as const, problemId: id, language: null, at, timeMs: 1, hintsUsed: 0, verdict: 'passed' as const, mode: 'untimed' as const, by: person });
  const LOG = 'odyssey:attempts';
  const OLD = '2020-01-01T00:00:00.000Z';
  const NEW = '2099-01-01T00:00:00.000Z';

  it('is not undone by one new try on another device', async () => {
    const a = device();
    const b = device();
    const lesson = (lastOpenedAt: string) => ({ lessonId: 'l', firstOpenedAt: OLD, lastOpenedAt, firstExecutedAt: null, exercises: {} });
    const sub = (at: string) => ({ at, lang: 'java', verdict: 'accepted', passed: 1, total: 1, code: 'c' });
    a.store.setItem(LOG, attemptsText([try_('old', OLD)]));
    a.store.setItem('odyssey:progress', JSON.stringify({ version: 1, lessons: { gone: { ...lesson(OLD), lessonId: 'gone' }, l: lesson(OLD) } }));
    a.store.setItem('odyssey:problem:notes', JSON.stringify({ v: 1, data: { old: { text: 'x', hints: 0, updatedAt: 1 } } }));
    a.store.setItem(DSA, bank({ done: ['old'], submissions: { p: [sub(OLD)] } }));
    await sync(a);
    await sync(b);
    expect(get(b, LOG)).not.toBeNull();
    await a.engine.erase(() => clearOwn(a.store, person));

    b.store.setItem(LOG, attemptsText([try_('old', OLD), try_('new', NEW)]));
    b.store.setItem('odyssey:progress', JSON.stringify({ version: 1, lessons: { gone: { ...lesson(OLD), lessonId: 'gone' }, l: lesson(NEW) } }));
    b.store.setItem('odyssey:problem:notes', JSON.stringify({ v: 1, data: { old: { text: 'x', hints: 1, updatedAt: 1 } } }));
    b.store.setItem(DSA, bank({ done: ['old', 'new'], submissions: { p: [sub(OLD), sub(NEW)] } }));
    await b.engine.round();
    const c = device();
    await sync(c);
    expect(attemptsOf(get(c, LOG) ?? '')?.map((x) => x.problemId)).toEqual(['new']);
    expect(Object.keys((JSON.parse(get(c, 'odyssey:progress') ?? '{}') as { lessons: object }).lessons)).toEqual(['l']);
    expect(get(c, 'odyssey:problem:notes')).toBeNull();
    const marks = JSON.parse(get(c, DSA) ?? '{}') as { done: string[]; submissions: Record<string, unknown[]> };
    expect(marks.done).toEqual(['new']);
    expect(marks.submissions['p']).toHaveLength(1);
    expect(get(b, LOG)).toBe(get(c, LOG));
  });

  it('sends again what a restored backup no longer has, and does not get stuck', async () => {
    // The server as it was at the backup, then as it is after one was put back: its versions are lower.
    const on: { now: Server } = { now: server };
    const lives: Server = { call: async (uid, path, init) => on.now.call(uid, path, init), query: server.query, again: server.again, close: async () => undefined };
    try {
      const a = device(lives);
      const b = device(lives);
      for (const v of ['"1"', '"2"', '"3"']) {
        a.store.setItem(DRAFT, v);
        await sync(a);
      }
      a.store.setItem('odyssey:draft:late', '"only on the devices"');
      await sync(a);
      await sync(b);
      const old = new Shelf();
      old.map = new Map(b.store.map);
      // What restore.sh does, for this person: the rows and the version number of then, and a new life.
      await server.query(`DELETE FROM kv WHERE uid = '${person}' AND key <> '${DRAFT}'`);
      await server.query(`UPDATE kv SET value = '"1"', ver = 1, updated_at = '2020-01-01' WHERE uid = '${person}'`);
      await server.query(`UPDATE users SET seq = 1 WHERE uid = '${person}'`);
      await server.query("DELETE FROM meta WHERE name = 'epoch'");
      on.now = await server.again();
      // A push alone, with no look first, must notice too.
      a.store.setItem(DRAFT, '"4"');
      await a.engine.round();
      expect(a.status.saving).toBe('saved');
      await sync(b);
      const c = device(lives);
      await sync(c);
      expect(get(c, DRAFT)).toBe('"4"');
      expect(get(c, 'odyssey:draft:late')).toBe('"only on the devices"');

      // Deleting everything after the backup was put back holds, whoever comes by with old copies.
      const d = device(lives, old);
      await c.engine.erase(() => clearOwn(c.store, person));
      await sync(d);
      const e = device(lives);
      await sync(e);
      expect(get(d, DRAFT)).toBeNull();
      expect(get(e, DRAFT)).toBeNull();
    } finally {
      if (on.now !== server) await on.now.close();
    }
  });

  it('keeps a text that gives way even when the browser has no room to remember it', async () => {
    const W = 'odyssey:workspace:joins';
    const ws = (sql: string, savedAt: string) => JSON.stringify({ lessonId: 'joins', sql, savedAt });
    const a = device();
    a.store.setItem(W, ws('later', '2026-12-02T00:00:00.000Z'));
    await sync(a);
    const b = device();
    const mine = ws('x'.repeat(1000), '2026-12-01T00:00:00.000Z');
    b.store.setItem(W, mine);
    b.store.room = 1400;
    await sync(b).catch(() => undefined);
    expect(get(b, W)).toBe(mine);
    expect(b.status.problems?.noRoom).toBe(true);
    // A save of something else does not hide it.
    b.store.setItem(DRAFT, '"s"');
    await b.engine.round().catch(() => undefined);
    expect(b.status.problems?.noRoom).toBe(true);
    b.store.room = Infinity;
    await sync(b);
    expect(get(b, W)).toContain('later');
    expect(b.sent.some((s) => s.body.includes('"aside"') && s.body.includes('xxxx'))).toBe(true);
  });
});

describe('two people in one browser', () => {
  const rec = (by: string | undefined, id: string) => ({ studio: 'dsa' as const, problemId: id, language: null, at: '2026-12-01T00:00:00.000Z', timeMs: 1, hintsUsed: 0, verdict: 'passed' as const, mode: 'untimed' as const, ...(by === undefined ? {} : { by }) });

  it('asks before taking work that was here first, and takes it after a yes', () => {
    const s = new Shelf();
    s.setItem(DRAFT, '"old"');
    expect(claim(s, 'ann')).toBe('asking');
    expect(s.getItem(OWNER_KEY)).toBeNull();
    expect(accept(s, 'ann')).toBe(true);
    expect(claim(s, 'ann')).toBe('mine');
  });

  it('does not ask in an empty browser, or about the profile just filled in', () => {
    const s = new Shelf();
    s.setItem('odyssey:profile:ann', '{}');
    s.setItem('odyssey:theme', 'dark');
    expect(claim(s, 'ann')).toBe('mine');
  });

  it('sets unsaved work aside for its owner and gives it back', () => {
    const s = new Shelf();
    s.setItem(OWNER_KEY, 'ann');
    s.setItem(DRAFT, '"ann\'s"');
    expect(claim(s, 'bob')).toBe('mine');
    expect(s.getItem(DRAFT)).toBeNull();
    expect(s.getItem(heldKey('ann', DRAFT))).toBe('"ann\'s"');
    expect(claim(s, 'ann')).toBe('mine');
    expect(s.getItem(DRAFT)).toBe('"ann\'s"');
  });

  it('sends only a person\'s own attempts, and wipes only theirs', async () => {
    const a = device();
    a.store.setItem('odyssey:attempts', attemptsText([rec('someone', 'x'), rec(person, 'y')]));
    await sync(a);
    expect(a.sent.some((s) => s.body.includes('someone'))).toBe(false);
    wipe(a.store, person, 5000);
    expect(attemptsOf(a.store.getItem('odyssey:attempts') ?? '')).toEqual([rec('someone', 'x')]);
    expect(a.store.getItem(stateKey(person))).toBeNull();
    expect(leftJustNow(a.store, 6000)).toBe(true);
    expect(leftJustNow(a.store, 60_000)).toBe(false);
  });

  it('deletes one person\'s everything and leaves the other\'s', async () => {
    const s = new Shelf();
    const ann = device(server, s, `ann-${person}`);
    const annId = `ann-${person}`;
    s.setItem('odyssey:attempts', attemptsText([rec(annId, 'x')]));
    s.setItem(`odyssey:profile:${annId}`, JSON.stringify({ status: 'college' }));
    await sync(ann);
    const bobId = `bob-${person}`;
    expect(claim(s, bobId)).toBe('mine');
    const bob = device(server, s, bobId);
    s.setItem('odyssey:attempts', attemptsText([rec(annId, 'x'), rec(bobId, 'y')]));
    s.setItem(DRAFT, '"bob"');
    await sync(bob);
    await bob.engine.erase(() => clearOwn(s, bobId));
    expect(s.getItem(DRAFT)).toBeNull();
    expect(attemptsOf(s.getItem('odyssey:attempts') ?? '')).toEqual([rec(annId, 'x')]);
    expect(s.getItem(`odyssey:profile:${annId}`)).not.toBeNull();
    // And when she comes back, nothing of hers is taken for deleted.
    expect(claim(s, annId)).toBe('mine');
    const back = device(server, s, annId);
    await sync(back);
    expect(back.sent.some((x) => x.body.includes('"value":null'))).toBe(false);
  });

  it('puts a name on old tries when they are accepted, so the next person is not given them', () => {
    const s = new Shelf();
    s.setItem('odyssey:attempts', attemptsText([rec(undefined, 'old')]));
    expect(claim(s, 'ann')).toBe('asking');
    accept(s, 'ann');
    expect(claim(s, 'bob')).toBe('mine');
    expect(attemptsOf(s.getItem('odyssey:attempts') ?? '')).toEqual([rec('ann', 'old')]);
  });

  it('keeps work that is not theirs out of the way, and offers it to the next new person', () => {
    const s = new Shelf();
    s.setItem(DRAFT, '"whose?"');
    s.setItem('odyssey:attempts', attemptsText([rec(undefined, 'old')]));
    expect(claim(s, 'ann')).toBe('asking');
    expect(refuse(s, 'ann')).toBe(true);
    expect(hasWork(s, 'ann')).toBe(false);
    wipe(s, 'ann', 1);
    expect(claim(s, 'ann')).toBe('mine');
    expect(hasWork(s, 'ann')).toBe(false);
    wipe(s, 'ann', 1);
    expect(claim(s, 'bob')).toBe('asking');
    expect(s.getItem(DRAFT)).toBe('"whose?"');
    accept(s, 'bob');
    expect(attemptsOf(s.getItem('odyssey:attempts') ?? '')).toEqual([rec('bob', 'old')]);
  });

  it('does not open when the browser is too full to bring somebody\'s work back', () => {
    const s = new Shelf();
    s.setItem(OWNER_KEY, 'ann');
    s.setItem(DRAFT, JSON.stringify('x'.repeat(500)));
    expect(claim(s, 'bob')).toBe('mine');
    s.room = 700;
    expect(claim(s, 'ann')).toBe('no-room');
    s.room = Infinity;
    expect(claim(s, 'ann')).toBe('mine');
    expect(s.getItem(DRAFT)).toBe(JSON.stringify('x'.repeat(500)));
  });
});
