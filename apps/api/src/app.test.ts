import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { buildApp, LIMITS, type Limits, type Result } from './app.js';
import { migrate, MIGRATIONS, type Db } from './db.js';
import type { Who } from './auth.js';

function pgliteDb(pg: PGlite): Db {
  return {
    async query(sql, params = []) {
      return (await pg.query(sql, params as unknown[])).rows as never[];
    },
    tx: (fn) => pg.transaction((t) => fn(async (sql, params = []) => (await t.query(sql, params as unknown[])).rows)),
    close: () => pg.close(),
  };
}

const PEOPLE: Record<string, Who> = {
  'tok-ana': { uid: 'ana', email: 'ana@example.com', emailVerified: true, name: 'Ana' },
  'tok-ben': { uid: 'ben', email: 'ben@example.com', emailVerified: true, name: 'Ben' },
  'tok-cy': { uid: 'cy', email: 'cy@example.com', emailVerified: true, name: 'Cy' },
  'tok-dee': { uid: 'dee', email: 'dee@example.com', emailVerified: true, name: 'Dee' },
  'tok-eli': { uid: 'eli', email: 'eli@example.com', emailVerified: true, name: 'Eli' },
  'tok-new': { uid: 'new', email: 'new@example.com', emailVerified: false, name: 'New' },
  'tok-owner': { uid: 'own', email: 'Owner@Example.com', emailVerified: true, name: 'Owner' },
  'tok-fake-owner': { uid: 'fak', email: 'owner@example.com', emailVerified: false, name: 'Fake' },
};

type App = ReturnType<typeof buildApp>;
interface Item { key: string; ver: number; value?: string; gone?: true; updatedAt: string }

let db: Db;
let app: App;
const as = (token: string | null) => (token === null ? {} : { authorization: `Bearer ${token}` });
const make = (limits: Partial<Limits> = {}, ratePerMinute = 100_000): App =>
  buildApp({ db, verify: async (t) => PEOPLE[t] ?? null, adminEmails: ['owner@example.com'], origins: ['https://odyssey-tech.pages.dev'], ratePerMinute, limits });

/** Send changes and return the per-change answers. */
async function save(token: string, changes: unknown[], on: App = app, aside?: unknown[]): Promise<Result[]> {
  const r = await on.inject({ method: 'POST', url: '/v1/kv', headers: as(token), payload: { changes, ...(aside ? { aside } : {}) } });
  expect(r.statusCode).toBe(200);
  return (r.json() as { results: Result[] }).results;
}
const status = async (token: string, payload: unknown, on: App = app): Promise<number> =>
  (await on.inject({ method: 'POST', url: '/v1/kv', headers: as(token), payload: payload as object })).statusCode;

/** Everything after `since`, following `more` to the end. */
async function load(token: string, since = 0, on: App = app): Promise<Item[]> {
  const out: Item[] = [];
  let from = since;
  for (;;) {
    const r = await on.inject({ method: 'GET', url: `/v1/kv?since=${String(from)}`, headers: as(token) });
    expect(r.statusCode).toBe(200);
    const body = r.json() as { more: boolean; items: Item[] };
    out.push(...body.items);
    if (!body.more) return out;
    expect(body.items.length).toBeGreaterThan(0);
    from = body.items[body.items.length - 1]?.ver ?? from;
  }
}
const live = (items: Item[]): [string, string][] => items.filter((i) => i.gone !== true).map((i) => [i.key, i.value ?? '']);
const verOf = (r: Result | undefined): number => {
  if (r === undefined || !r.ok) throw new Error(`expected a saved change, got ${JSON.stringify(r)}`);
  return r.ver;
};

beforeAll(async () => {
  db = pgliteDb(new PGlite());
  await migrate(db);
  await migrate(db); // a restart runs nothing twice
  app = make();
});
afterAll(async () => {
  await app.close();
  await db.close();
});

describe('database', () => {
  it('records how many schema steps have run', async () => {
    const [row] = await db.query<{ value: string }>("SELECT value FROM meta WHERE name = 'schema'");
    expect(row?.value).toBe(String(MIGRATIONS.length));
  });
});

describe('sign-in', () => {
  it('refuses requests without a valid token', async () => {
    expect((await app.inject({ method: 'GET', url: '/v1/kv' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: '/v1/kv', headers: as('nope') })).statusCode).toBe(401);
    expect(await status('nope', { changes: [{ key: 'odyssey:x', value: 'v', base: 0 }] })).toBe(401);
  });
  it('creates the person on first contact', async () => {
    const r = await app.inject({ method: 'GET', url: '/v1/me', headers: as('tok-ana') });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ uid: 'ana', admin: false, keys: 0 });
  });
  it('keeps saved work closed until the email address is confirmed', async () => {
    expect((await app.inject({ method: 'GET', url: '/v1/me', headers: as('tok-new') })).statusCode).toBe(403);
    expect((await app.inject({ method: 'GET', url: '/v1/kv', headers: as('tok-new') })).statusCode).toBe(403);
    expect(await status('tok-new', { changes: [{ key: 'odyssey:x', value: 'v', base: 0 }] })).toBe(403);
    expect((await app.inject({ method: 'POST', url: '/v1/kv/read', headers: as('tok-new'), payload: { keys: ['odyssey:x'] } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'DELETE', url: '/v1/kv', headers: as('tok-new') })).statusCode).toBe(403);
  });
});

describe('saved work', () => {
  it('saves, reads back, and gives every change a higher version', async () => {
    const [a, b] = await save('tok-ana', [
      { key: 'odyssey:progress', value: '{"a":1}', base: 0 },
      { key: 'odyssey:workspace:sql-01', value: 'SELECT 1;', base: 0 },
    ]);
    expect(verOf(b)).toBeGreaterThan(verOf(a));
    const all = await load('tok-ana');
    expect(live(all)).toEqual([
      ['odyssey:progress', '{"a":1}'],
      ['odyssey:workspace:sql-01', 'SELECT 1;'],
    ]);
    const [c] = await save('tok-ana', [{ key: 'odyssey:progress', value: '{"a":2}', base: verOf(a) }]);
    expect(verOf(c)).toBeGreaterThan(verOf(b));
    // Asking from a version returns only what changed after it.
    expect(live(await load('tok-ana', verOf(b)))).toEqual([['odyssey:progress', '{"a":2}']]);
    expect(await load('tok-ana', verOf(c))).toEqual([]);
  });

  it('refuses a change based on a version that is no longer the saved one', async () => {
    const [first] = await save('tok-cy', [{ key: 'odyssey:notes', value: 'one', base: 0 }]);
    const [second] = await save('tok-cy', [{ key: 'odyssey:notes', value: 'two', base: verOf(first) }]);
    // Another device still on the first version tries to overwrite.
    const [stale] = await save('tok-cy', [{ key: 'odyssey:notes', value: 'from the other device', base: verOf(first) }]);
    expect(stale).toEqual({ key: 'odyssey:notes', ok: false, why: 'conflict', ver: verOf(second), gone: false });
    // A device that never saw the key cannot overwrite it either.
    const [blind] = await save('tok-cy', [{ key: 'odyssey:notes', value: 'blind', base: 0 }]);
    expect(blind).toMatchObject({ ok: false, why: 'conflict' });
    expect(live(await load('tok-cy'))).toEqual([['odyssey:notes', 'two']]);
    // Having read the saved version, the same device can now save.
    const [third] = await save('tok-cy', [{ key: 'odyssey:notes', value: 'three', base: verOf(second) }]);
    expect(verOf(third)).toBeGreaterThan(verOf(second));
  });

  it('accepts a change that is already what is saved, whatever version it names', async () => {
    const [saved] = await save('tok-cy', [{ key: 'odyssey:same', value: 'v', base: 0 }]);
    // The answer was lost and the device sends the same change again.
    const [again] = await save('tok-cy', [{ key: 'odyssey:same', value: 'v', base: 0 }]);
    expect(again).toEqual({ key: 'odyssey:same', ok: true, ver: verOf(saved) });
  });

  it('removes a key, tells other devices, and lets it be saved again', async () => {
    const [made] = await save('tok-cy', [{ key: 'odyssey:draft', value: 'text', base: 0 }]);
    const [staleRemove] = await save('tok-cy', [{ key: 'odyssey:draft', value: null, base: verOf(made) + 100 }]);
    expect(staleRemove).toMatchObject({ ok: false, why: 'conflict', gone: false });
    const [removed] = await save('tok-cy', [{ key: 'odyssey:draft', value: null, base: verOf(made) }]);
    expect(verOf(removed)).toBeGreaterThan(verOf(made));
    // A device that last saw the key alive learns it was removed.
    const news = await load('tok-cy', verOf(made));
    expect(news.find((i) => i.key === 'odyssey:draft')).toMatchObject({ gone: true, ver: verOf(removed) });
    expect(news.find((i) => i.key === 'odyssey:draft')?.value).toBeUndefined();
    // Removing what is not there is fine and changes nothing.
    expect(await save('tok-cy', [{ key: 'odyssey:draft', value: null, base: 0 }, { key: 'odyssey:never', value: null, base: 0 }])).toEqual([
      { key: 'odyssey:draft', ok: true, ver: verOf(removed) },
      { key: 'odyssey:never', ok: true, ver: 0 },
    ]);
    // An edit made on a device that still had the old copy is refused, and says the key is gone.
    const [late] = await save('tok-cy', [{ key: 'odyssey:draft', value: 'edited offline', base: verOf(made) }]);
    expect(late).toEqual({ key: 'odyssey:draft', ok: false, why: 'conflict', ver: verOf(removed), gone: true });
    // Saving it afresh works, from "never seen" or from the removal's version.
    const [back] = await save('tok-cy', [{ key: 'odyssey:draft', value: 'again', base: 0 }]);
    expect(verOf(back)).toBeGreaterThan(verOf(removed));
    expect(live(await load('tok-cy')).find(([k]) => k === 'odyssey:draft')).toEqual(['odyssey:draft', 'again']);
  });

  it('keeps each person to their own data', async () => {
    await save('tok-ben', [{ key: 'odyssey:progress', value: 'ben', base: 0 }]);
    expect(live(await load('tok-ana')).find(([k]) => k === 'odyssey:progress')).toEqual(['odyssey:progress', '{"a":2}']);
    expect(live(await load('tok-ben'))).toEqual([['odyssey:progress', 'ben']]);
  });

  it('answers each change on its own, so one that cannot be saved does not hold up the rest', async () => {
    const results = await save('tok-ben', [
      { key: 'firebase:x', value: 'v', base: 0 },
      { key: `odyssey:${'k'.repeat(LIMITS.keyLength)}`, value: 'v', base: 0 },
      { key: 'odyssey:big', value: 'x'.repeat(LIMITS.valueBytes + 1), base: 0 },
      // The one character the database cannot hold, in a value and in a name.
      { key: 'odyssey:nul', value: 'a\u0000b', base: 0 },
      { key: 'odyssey:k\u0000', value: 'v', base: 0 },
      { key: 'odyssey:fine', value: 'ok', base: 0 },
    ]);
    expect(results.map((r) => (r.ok ? 'saved' : r.why))).toEqual(['bad-key', 'bad-key', 'too-large', 'bad-value', 'bad-key', 'saved']);
    expect(live(await load('tok-ben')).map(([k]) => k)).toEqual(['odyssey:progress', 'odyssey:fine']);
  });

  it('refuses a malformed request whole', async () => {
    expect(await status('tok-ana', { changes: [] })).toBe(400);
    expect(await status('tok-ana', {})).toBe(400);
    expect(await status('tok-ana', { changes: [{ key: 'odyssey:x', value: 5, base: 0 }] })).toBe(400);
    expect(await status('tok-ana', { changes: [{ key: 'odyssey:x', value: 'v' }] })).toBe(400);
    expect(await status('tok-ana', { changes: [{ key: 'odyssey:x', value: 'v', base: -1 }] })).toBe(400);
    expect(await status('tok-ana', { changes: [{ key: 'odyssey:x', value: 'v', base: 1.5 }] })).toBe(400);
    expect(await status('tok-ana', { changes: [{ key: 7, value: 'v', base: 0 }] })).toBe(400);
    expect(await status('tok-ana', { changes: ['odyssey:x'] })).toBe(400);
    expect(await status('tok-ana', { changes: [{ key: 'odyssey:x', value: 'a', base: 0 }, { key: 'odyssey:x', value: 'b', base: 0 }] })).toBe(400);
    const many = Array.from({ length: LIMITS.batch + 1 }, (_, i) => ({ key: `odyssey:m:${String(i)}`, value: 'v', base: 0 }));
    expect(await status('tok-ana', { changes: many })).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/v1/kv?since=abc', headers: as('tok-ana') })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/v1/kv?since=-3', headers: as('tok-ana') })).statusCode).toBe(400);
    // Nothing above was written.
    expect(live(await load('tok-ana')).map(([k]) => k)).toEqual(['odyssey:workspace:sql-01', 'odyssey:progress']);
  });

  it('caps what one person may store, and still lets them shrink it', async () => {
    const small = make({ userBytes: 1000, userKeys: 4 });
    const big = 'y'.repeat(600);
    const [one, two] = await save('tok-dee', [
      { key: 'odyssey:a', value: big, base: 0 },
      { key: 'odyssey:b', value: big, base: 0 },
    ], small);
    expect(one).toMatchObject({ ok: true });
    expect(two).toEqual({ key: 'odyssey:b', ok: false, why: 'full' });
    // Growing the first is refused; shrinking it is not.
    const [grow] = await save('tok-dee', [{ key: 'odyssey:a', value: 'y'.repeat(1200), base: verOf(one) }], small);
    expect(grow).toMatchObject({ ok: false, why: 'full' });
    const [shrink] = await save('tok-dee', [{ key: 'odyssey:a', value: 'tiny', base: verOf(one) }], small);
    expect(shrink).toMatchObject({ ok: true });
    // Room again: and the count of keys is capped too, removed ones included.
    const fill = await save('tok-dee', ['b', 'c', 'd', 'e'].map((k) => ({ key: `odyssey:${k}`, value: 'v', base: 0 })), small);
    expect(fill.map((r) => (r.ok ? 'saved' : r.why))).toEqual(['saved', 'saved', 'saved', 'full']);
    await small.close();
  });

  it('stops growing when the whole store is full, without losing what is there', async () => {
    const full = make({ totalBytes: 1, totalEveryMs: 0 });
    const [grow] = await save('tok-dee', [{ key: 'odyssey:new-when-full', value: 'v', base: 0 }], full);
    expect(grow).toMatchObject({ ok: false, why: 'full' });
    expect(live(await load('tok-dee', 0, full)).map(([k]) => k).sort()).toEqual(['odyssey:a', 'odyssey:b', 'odyssey:c', 'odyssey:d']);
    await full.close();
  });

  it('sends a long answer in parts that together hold everything once', async () => {
    const paged = make({ replyBytes: 250 });
    const changes = Array.from({ length: 12 }, (_, i) => ({ key: `odyssey:page:${String(i).padStart(2, '0')}`, value: `${String(i)}-${'z'.repeat(100)}`, base: 0 }));
    expect((await save('tok-eli', changes, paged)).every((r) => r.ok)).toBe(true);
    const first = (await paged.inject({ method: 'GET', url: '/v1/kv?since=0', headers: as('tok-eli') })).json() as { more: boolean; items: Item[] };
    expect(first.more).toBe(true);
    expect(first.items.length).toBeGreaterThan(0);
    expect(first.items.length).toBeLessThan(12);
    const all = await load('tok-eli', 0, paged);
    expect(all.map((i) => i.key)).toEqual(changes.map((c) => c.key));
    expect(all.map((i) => i.value)).toEqual(changes.map((c) => c.value));
    await paged.close();
  });

  it('reads named keys, whatever version the asker has', async () => {
    const r = await app.inject({ method: 'POST', url: '/v1/kv/read', headers: as('tok-cy'), payload: { keys: ['odyssey:notes', 'odyssey:draft', 'odyssey:absent'] } });
    expect(r.statusCode).toBe(200);
    const body = r.json() as { items: Item[]; rest: string[] };
    expect(body.items.map((i) => [i.key, i.value, i.gone])).toEqual([
      ['odyssey:draft', 'again', undefined],
      ['odyssey:notes', 'three', undefined],
    ]);
    expect(body.rest).toEqual([]);
    // Another person's key of the same name is not theirs to read.
    const other = (await app.inject({ method: 'POST', url: '/v1/kv/read', headers: as('tok-ben'), payload: { keys: ['odyssey:notes'] } })).json() as { items: Item[] };
    expect(other.items).toEqual([]);
    // Over the size of one answer, the rest are named so they can be asked for next.
    const paged = make({ replyBytes: 150 });
    const keys = Array.from({ length: 12 }, (_, i) => `odyssey:page:${String(i).padStart(2, '0')}`);
    const part = (await paged.inject({ method: 'POST', url: '/v1/kv/read', headers: as('tok-eli'), payload: { keys } })).json() as { items: Item[]; rest: string[] };
    expect(part.items.length).toBeGreaterThan(0);
    expect([...part.items.map((i) => i.key), ...part.rest].sort()).toEqual(keys);
    await paged.close();
    for (const bad of [{}, { keys: [] }, { keys: [5] }, { keys: 'odyssey:x' }]) {
      expect((await app.inject({ method: 'POST', url: '/v1/kv/read', headers: as('tok-cy'), payload: bad })).statusCode).toBe(400);
    }
    // A name that could never have been saved reads as nothing, not as a failure.
    const odd = await app.inject({ method: 'POST', url: '/v1/kv/read', headers: as('tok-cy'), payload: { keys: ['odyssey:a\u0000', 'elsewhere:x'] } });
    expect(odd.statusCode).toBe(200);
    expect(odd.json()).toMatchObject({ items: [], rest: [] });
  });
});

describe('earlier copies', () => {
  const history = async (uid: string, key: string): Promise<{ value: string; why: string }[]> => {
    const r = await app.inject({ method: 'GET', url: `/v1/admin/users/${uid}/history?key=${encodeURIComponent(key)}`, headers: as('tok-owner') });
    expect(r.statusCode).toBe(200);
    return (r.json() as { items: { value: string; why: string }[] }).items;
  };

  it('keeps the replaced copy once, not on every keystroke', async () => {
    const [a] = await save('tok-ana', [{ key: 'odyssey:code', value: 'v1', base: 0 }]);
    const [b] = await save('tok-ana', [{ key: 'odyssey:code', value: 'v2', base: verOf(a) }]);
    const [c] = await save('tok-ana', [{ key: 'odyssey:code', value: 'v3', base: verOf(b) }]);
    await save('tok-ana', [{ key: 'odyssey:code', value: 'v4', base: verOf(c) }]);
    // v1 was kept when it was first replaced; v2 and v3 were replaced within minutes of that.
    expect(await history('ana', 'odyssey:code')).toEqual([{ value: 'v1', why: 'replaced' }].map((x) => expect.objectContaining(x)));
  });

  it('always keeps a copy the device chose to overwrite, a copy set aside, and a removed copy', async () => {
    const [a] = await save('tok-ana', [{ key: 'odyssey:essay', value: 'mine', base: 0 }]);
    const [b] = await save('tok-ana', [{ key: 'odyssey:essay', value: 'theirs', base: verOf(a) }]);
    const [c] = await save('tok-ana', [{ key: 'odyssey:essay', value: 'chosen', base: verOf(b), keep: true }]);
    await save('tok-ana', [{ key: 'odyssey:essay', value: null, base: verOf(c) }], app, [{ key: 'odyssey:essay', value: 'the edit that lost' }]);
    const kept = await history('ana', 'odyssey:essay');
    expect(kept.map((k) => [k.value, k.why])).toEqual([
      ['the edit that lost', 'conflict'],
      ['chosen', 'removed'],
      ['theirs', 'conflict'],
      ['mine', 'replaced'],
    ]);
  });

  it('keeps only the newest few copies of a key, and only so many bytes per person', async () => {
    const few = make({ historyPerKey: 2, historyEveryMs: 0 });
    let base = 0;
    for (const v of ['a', 'b', 'c', 'd', 'e']) base = verOf((await save('tok-ben', [{ key: 'odyssey:roll', value: v, base }], few))[0]);
    expect((await history('ben', 'odyssey:roll')).map((k) => k.value)).toEqual(['d', 'c']);
    await few.close();

    const tight = make({ historyBytes: 700, historyEveryMs: 0, historyPerKey: 50 });
    let at = 0;
    for (const v of ['1', '2', '3', '4', '5']) at = verOf((await save('tok-ben', [{ key: 'odyssey:heavy', value: v.repeat(100), base: at }], tight))[0]);
    const left = await db.query<{ value: string }>("SELECT value FROM kv_history WHERE uid = 'ben' ORDER BY id DESC");
    // Each copy counts as its text, its name and 200 bytes for the row. Newest first: only what fits in 700 is left, and the newest copies are the ones kept.
    expect(left.map((r) => r.value.slice(0, 1))).toEqual(['4', '3']);
    await tight.close();
  });

  it('erases everything a person saved, earlier copies included, and tells their other devices', async () => {
    const before = await load('tok-ana');
    const lastSeen = Math.max(...before.map((i) => i.ver));
    expect(live(before).length).toBeGreaterThan(0);
    const r = await app.inject({ method: 'DELETE', url: '/v1/kv', headers: as('tok-ana') });
    expect(r.statusCode).toBe(200);
    expect((r.json() as { removed: number }).removed).toBe(live(before).length);
    expect(live(await load('tok-ana'))).toEqual([]);
    // Another device that was up to date now hears that each key is gone, each with its own version.
    const news = await load('tok-ana', lastSeen);
    expect(news.every((i) => i.gone === true)).toBe(true);
    expect(news.map((i) => i.key).sort()).toEqual(live(before).map(([k]) => k).sort());
    expect(new Set(news.map((i) => i.ver)).size).toBe(news.length);
    const kept = await db.query("SELECT 1 FROM kv_history WHERE uid = 'ana'");
    expect(kept).toEqual([]);
    const stored = await db.query<{ value: string }>("SELECT value FROM kv WHERE uid = 'ana'");
    expect(stored.every((s) => s.value === '')).toBe(true);
    // Other people are untouched, and erasing nothing is fine.
    expect(live(await load('tok-ben')).length).toBeGreaterThan(0);
    expect(((await app.inject({ method: 'DELETE', url: '/v1/kv', headers: as('tok-ana') })).json() as { removed: number }).removed).toBe(0);
    // Work saved afterwards starts above every earlier version.
    const [fresh] = await save('tok-ana', [{ key: 'odyssey:progress', value: 'new start', base: 0 }]);
    expect(verOf(fresh)).toBeGreaterThan(Math.max(...news.map((i) => i.ver)));
  });
});

describe('admin', () => {
  it('is closed to learners and to an unverified owner email', async () => {
    for (const url of ['/v1/admin/users', '/v1/admin/stats', '/v1/admin/users/ana', '/v1/admin/users/ana/history?key=odyssey:code', '/v1/admin/key?key=odyssey:progress']) {
      expect((await app.inject({ method: 'GET', url, headers: as('tok-ana') })).statusCode).toBe(403);
      expect((await app.inject({ method: 'GET', url, headers: as('tok-fake-owner') })).statusCode).toBe(403);
      expect((await app.inject({ method: 'GET', url })).statusCode).toBe(401);
    }
  });
  it('lets the owner see every person, their saved work and its earlier copies', async () => {
    const me = (await app.inject({ method: 'GET', url: '/v1/me', headers: as('tok-owner') })).json() as { admin: boolean };
    expect(me.admin).toBe(true);
    const users = (await app.inject({ method: 'GET', url: '/v1/admin/users', headers: as('tok-owner') })).json() as { users: { uid: string; keys: number }[] };
    // Removed keys are not counted.
    expect(users.users.find((u) => u.uid === 'ana')?.keys).toBe(1);
    expect(users.users.find((u) => u.uid === 'cy')?.keys).toBe(3);
    const cy = (await app.inject({ method: 'GET', url: '/v1/admin/users/cy', headers: as('tok-owner') })).json() as { items: { key: string; kept: number }[]; removed: { key: string }[] };
    expect(cy.items.map((i) => i.key)).toEqual(['odyssey:draft', 'odyssey:notes', 'odyssey:same']);
    expect(cy.items.find((i) => i.key === 'odyssey:draft')?.kept).toBe(1);
    expect(cy.removed).toEqual([]);
    expect((await app.inject({ method: 'GET', url: '/v1/admin/users/nobody', headers: as('tok-owner') })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/v1/admin/users/cy/history', headers: as('tok-owner') })).statusCode).toBe(400);
    const one = (await app.inject({ method: 'GET', url: '/v1/admin/key?key=odyssey:progress', headers: as('tok-owner') })).json() as { items: { uid: string }[] };
    expect(one.items.map((i) => i.uid).sort()).toEqual(['ana', 'ben']);
    const stats = (await app.inject({ method: 'GET', url: '/v1/admin/stats', headers: as('tok-owner') })).json() as { users: number; keys: number };
    expect(stats.users).toBeGreaterThanOrEqual(6);
    expect(stats.keys).toBeGreaterThan(0);
  });
  it('knows the owner by a fingerprint of the address as well', async () => {
    const mark = `sha256:${createHash('sha256').update('owner@example.com').digest('hex')}`;
    // Written in capitals here: the setting is read without regard to case.
    const hidden = buildApp({ db, verify: async (t) => PEOPLE[t] ?? null, adminEmails: [` ${mark.toUpperCase()} `], origins: [] });
    const admin = async (token: string): Promise<boolean> =>
      ((await hidden.inject({ method: 'GET', url: '/v1/me', headers: as(token) })).json() as { admin: boolean }).admin;
    expect(await admin('tok-owner')).toBe(true);
    // The right address, not confirmed: not even told whether it would be the owner's.
    expect((await hidden.inject({ method: 'GET', url: '/v1/me', headers: as('tok-fake-owner') })).statusCode).toBe(403);
    expect(await admin('tok-ana')).toBe(false);
    expect((await hidden.inject({ method: 'GET', url: '/v1/admin/stats', headers: as('tok-owner') })).statusCode).toBe(200);
    expect((await hidden.inject({ method: 'GET', url: '/v1/admin/stats', headers: as('tok-ana') })).statusCode).toBe(403);
    // The fingerprint of "no address" opens nothing, even when somebody lists it.
    const empty = `sha256:${createHash('sha256').update('').digest('hex')}`;
    const odd = buildApp({ db, verify: async () => ({ uid: 'x', email: '', emailVerified: true, name: '' }), adminEmails: [empty], origins: [] });
    expect(((await odd.inject({ method: 'GET', url: '/v1/me', headers: as('any') })).json() as { admin: boolean }).admin).toBe(false);
    await hidden.close();
    await odd.close();
  });
  it('lists a removed key that still has an earlier copy', async () => {
    const [made] = await save('tok-eli', [{ key: 'odyssey:gone-soon', value: 'keep me', base: 0 }]);
    await save('tok-eli', [{ key: 'odyssey:gone-soon', value: null, base: verOf(made) }]);
    const eli = (await app.inject({ method: 'GET', url: '/v1/admin/users/eli', headers: as('tok-owner') })).json() as { items: { key: string }[]; removed: { key: string; kept: number }[] };
    expect(eli.items.some((i) => i.key === 'odyssey:gone-soon')).toBe(false);
    expect(eli.removed).toEqual([expect.objectContaining({ key: 'odyssey:gone-soon', kept: 1 })]);
  });
});

describe('browser access', () => {
  it('answers CORS only for the Odyssey site', async () => {
    for (const method of ['POST', 'DELETE']) {
      const ok = await app.inject({ method: 'OPTIONS', url: '/v1/kv', headers: { origin: 'https://odyssey-tech.pages.dev', 'access-control-request-method': method } });
      expect(ok.headers['access-control-allow-origin']).toBe('https://odyssey-tech.pages.dev');
      expect(String(ok.headers['access-control-allow-methods'])).toContain(method);
    }
    const no = await app.inject({ method: 'OPTIONS', url: '/v1/kv', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' } });
    expect(no.headers['access-control-allow-origin']).toBeUndefined();
  });
  it('lets many people share one address before it slows the address down', async () => {
    const shared = buildApp({ db, verify: async (t) => PEOPLE[t] ?? null, adminEmails: [], origins: [], ratePerMinute: 100, ipRatePerMinute: 4 });
    const codes: number[] = [];
    for (const token of ['tok-ana', 'tok-ben', 'tok-cy', 'tok-dee', 'tok-eli']) codes.push((await shared.inject({ method: 'GET', url: '/v1/me', headers: as(token) })).statusCode);
    expect(codes).toEqual([200, 200, 200, 200, 429]);
    await shared.close();
    // Unless set, an address gets ten times what one person gets.
    const usual = make({}, 2);
    const seen: number[] = [];
    for (const token of ['tok-ana', 'tok-ana', 'tok-ana', 'tok-ben', 'tok-ben', 'tok-cy']) seen.push((await usual.inject({ method: 'GET', url: '/v1/me', headers: as(token) })).statusCode);
    expect(seen).toEqual([200, 200, 429, 200, 200, 200]);
    await usual.close();
  });
  it('rate-limits a flood', async () => {
    const small = make({}, 3);
    const codes: number[] = [];
    for (let i = 0; i < 5; i++) codes.push((await small.inject({ method: 'GET', url: '/v1/me', headers: as('tok-ana') })).statusCode);
    expect(codes).toEqual([200, 200, 200, 429, 429]);
    await small.close();
  });
  it('says nothing about the database when a request fails inside it', async () => {
    const broken = buildApp({
      db: { ...db, query: async () => { throw new Error('relation "kv" does not exist at character 15'); } },
      verify: async (t) => PEOPLE[t] ?? null, adminEmails: [], origins: [],
    });
    const r = await broken.inject({ method: 'GET', url: '/health' });
    expect(r.statusCode).toBe(500);
    expect(r.body).not.toContain('relation');
    expect(r.json()).toEqual({ error: 'Something went wrong on the server.' });
    await broken.close();
  });
});

describe('a small machine', () => {
  it('turns away somebody who is not signed in before reading what they send', async () => {
    // A body no parser would accept: were it read first, the answer would be 400.
    const r = await app.inject({ method: 'POST', url: '/v1/kv', headers: { 'content-type': 'application/json', origin: 'https://odyssey-tech.pages.dev' }, payload: '{"changes":' });
    expect(r.statusCode).toBe(401);
    expect(r.headers['access-control-allow-origin']).toBe('https://odyssey-tech.pages.dev');
  });

  it('stores nothing about an address that is not confirmed', async () => {
    expect((await app.inject({ method: 'GET', url: '/v1/me', headers: as('tok-new') })).statusCode).toBe(403);
    expect(await db.query("SELECT 1 FROM users WHERE uid = 'new'")).toEqual([]);
  });

  it('answers only so many requests at once, and frees the place afterwards', async () => {
    const one = make({ atOncePerPerson: 1 });
    const both = await Promise.all([1, 2].map(() => one.inject({ method: 'GET', url: '/v1/me', headers: as('tok-ana') })));
    expect(both.map((r) => r.statusCode).sort()).toEqual([200, 503]);
    expect((await one.inject({ method: 'GET', url: '/v1/me', headers: as('tok-ana') })).statusCode).toBe(200);
    // Somebody refused halfway gives back the place they did get.
    for (let i = 0; i < 3; i++) expect((await one.inject({ method: 'GET', url: '/v1/me' })).statusCode).toBe(401);
    expect((await one.inject({ method: 'GET', url: '/v1/me', headers: as('tok-ben') })).statusCode).toBe(200);
  });

  it('counts empty copies set aside, so they cannot fill the disk', async () => {
    const tight = make({ historyBytes: 3000 });
    for (let i = 0; i < 5; i++) await save('tok-eli', [], tight, Array.from({ length: 20 }, (_, k) => ({ key: `odyssey:x${String(i)}-${String(k)}`, value: '' })));
    const [row] = await db.query<{ n: string }>("SELECT count(*)::text AS n FROM kv_history WHERE uid = 'eli'");
    expect(Number(row?.n)).toBeLessThan(15);
  });

  it('does not tell people to sign in again when the sign-in could not be checked', async () => {
    const away = buildApp({ db, verify: async () => { throw new TypeError('fetch failed'); }, adminEmails: [], origins: [] });
    expect((await away.inject({ method: 'GET', url: '/v1/me', headers: as('tok-ana') })).statusCode).toBe(503);
  });

  it('gives the owner one key of everybody in parts', async () => {
    const key = 'odyssey:parts';
    for (const t of ['tok-ana', 'tok-ben', 'tok-cy']) await save(t, [{ key, value: 'v'.repeat(60), base: 0 }]);
    const small = make({ replyBytes: 100 });
    const seen: string[] = [];
    let parts = 0;
    for (let after: string | null = ''; after !== null; parts++) {
      const r: { items: { uid: string }[]; after: string | null } = (await small.inject({ method: 'GET', url: `/v1/admin/key?key=${key}&after=${after}`, headers: as('tok-owner') })).json();
      seen.push(...r.items.map((i) => i.uid));
      after = r.after;
    }
    expect(seen).toEqual(['ana', 'ben', 'cy']);
    expect(parts).toBeGreaterThan(2);
  });

  it('refuses a save that names an earlier life of the database', async () => {
    const epoch = async (on: App) => ((await on.inject({ method: 'GET', url: '/v1/kv', headers: as('tok-ana') })).json() as { epoch: string }).epoch;
    const before = await epoch(app);
    expect(before).not.toBe('');
    const change = { changes: [{ key: 'odyssey:epoch', value: 'x', base: 0 }] };
    expect(await status('tok-ana', { ...change, epoch: before })).toBe(200);
    // What restore.sh does, and then the start that follows it.
    await db.query("DELETE FROM meta WHERE name = 'epoch'");
    await migrate(db);
    const restarted = make();
    expect(await epoch(restarted)).not.toBe(before);
    expect(await status('tok-ana', { ...change, epoch: before }, restarted)).toBe(409);
  });
});
