/**
 * Keeps this browser and the account's saved work in step.
 *
 * One round is two steps, each safe to stop half way:
 *
 *  1. `absorb`: bring what the server has into the browser, merging where this browser also
 *     changed. Afterwards the state says exactly what the server holds.
 *  2. `push`: send every value that differs from what the state says the server holds. The
 *     server saves a change only if it was made on top of the version it has; if another device
 *     was quicker it says "conflict", and the round reads that value and starts again from 1.
 *
 * The state is written after the values it speaks for, so a page closed at the wrong moment
 * repeats work and never skips any.
 */
import { ATTEMPTS_KEY } from '../../practice/model/attempts.js';
import { isCrumb, isSaved, OWNER_KEY, PREFIX, ruleFor, stateKey, writeOrder } from './keys.js';
import { digestOf, fp, isMerged, merge, ownAttempts, readable, savedAtOf, withOwnAttempts, type Digest } from './merge.js';
import { takenBy } from './owner.js';
import { NO_PROBLEMS, type Problems, type SyncStatus } from './status.js';

/* ------------------------------------------------------------------ what is remembered */

interface Known {
  /** The server's version of this key. */
  readonly v: number;
  /** Fingerprint of the value the server holds. */
  readonly f: string;
  /** For the kinds merged three ways: the parts of that value. */
  readonly d?: Digest;
  /** The next save replaces another device's writing: ask the server to keep that copy. */
  readonly k?: 1;
}

interface Aside {
  readonly key: string;
  readonly value: string;
}

export interface State {
  readonly v: 2;
  /** Which life of the server's database the versions below belong to: a backup put back starts another. */
  epoch?: string;
  /** Set while everything is compared again: when the present life started. What the server got since is newer than what is here. */
  from?: number;
  /** Every server change up to this version has been brought in. */
  cursor: number;
  keys: Record<string, Known>;
  /** Keys that could not be brought in (unreadable, or no room): asked for again, not sent until then. */
  again: string[];
  /** Writing from this browser that gave way to a later one, on its way to the server's history. */
  aside: Aside[];
}

const emptyState = (): State => ({ v: 2, cursor: 0, keys: Object.create(null) as Record<string, Known>, again: [], aside: [] });

function parseState(raw: string | null): State {
  if (raw === null) return emptyState();
  try {
    const s = JSON.parse(raw) as Partial<State> | null;
    if (s?.v !== 2 || typeof s.cursor !== 'number' || typeof s.keys !== 'object' || s.keys === null) return emptyState();
    return { v: 2, ...(typeof s.epoch === 'string' ? { epoch: s.epoch } : {}), ...(typeof s.from === 'number' ? { from: s.from } : {}), cursor: s.cursor, keys: Object.assign(Object.create(null) as Record<string, Known>, s.keys), again: s.again ?? [], aside: s.aside ?? [] };
  } catch {
    // Nothing is lost by forgetting it: the next round reads everything and merges.
    return emptyState();
  }
}

/* ------------------------------------------------------------------ the server's side */

interface Item {
  readonly key: string;
  readonly ver: number;
  readonly value?: string;
  readonly gone?: true;
  readonly updatedAt?: string;
}

interface Change {
  readonly key: string;
  readonly value: string | null;
  readonly base: number;
  readonly keep?: true;
}

type Result =
  | { readonly key: string; readonly ok: true; readonly ver: number }
  | { readonly key: string; readonly ok: false; readonly why: 'conflict' | 'too-large' | 'full' | 'bad-key' | 'bad-value' };

export type FailKind = 'offline' | 'error' | 'signed-out';

export class SyncFailed extends Error {
  constructor(readonly kind: FailKind, message: string) {
    super(message);
  }
}

/** The server's versions went back (a backup was put back): everything is compared again before saving. */
class Moved extends Error {}

const VALUE_BYTES = 1024 * 1024;
const BATCH = 100;
const BATCH_BYTES = 3 * 1024 * 1024;
/** Browsers refuse a farewell request larger than 64 KB. */
const KEEPALIVE_BYTES = 60 * 1024;
const REQUEST_MS = 15_000;

const byteLength = (s: string): number => new TextEncoder().encode(s).length;

/* ------------------------------------------------------------------ the engine */

export interface Deps {
  readonly uid: string;
  readonly store: Storage;
  /** Calls the API as this person. Rejects when the server cannot be reached. */
  readonly call: (path: string, init?: RequestInit) => Promise<Response>;
  readonly report: (patch: Partial<SyncStatus>) => void;
  /** Values that other devices changed were written into this browser. */
  readonly arrived: (keys: ReadonlyArray<string>) => void;
  readonly now?: () => number;
  /** Runs one round at a time across this browser's tabs. */
  readonly lock?: <T>(fn: () => Promise<T>) => Promise<T>;
}

export interface Engine {
  /** Bring in what is new (when `pull`) and send what changed. Rejects with SyncFailed. */
  round(opts?: { readonly pull?: boolean; readonly farewell?: boolean }): Promise<void>;
  /** What differs from the server now: a mark that changes whenever the unsent work does, or null. */
  unsent(): string | null;
  /** Send everything. True only when all of this person's work is known to be on the server. */
  finish(ms: number): Promise<boolean>;
  /**
   * Delete everything saved on the server and then, in the same turn so that nothing is sent
   * back in between, whatever `clear` removes here. Rejects, having removed nothing, if it could not.
   */
  erase<T>(clear: () => T): Promise<T>;
  /** Nothing more is read or written after this. */
  stop(): void;
}

export function createEngine(deps: Deps): Engine {
  const { uid, store } = deps;
  const now = deps.now ?? Date.now;
  let stopped = false;
  let changedByOthers = 0;
  /** Values the server would not take, by fingerprint, so the same one is not sent every few seconds. */
  const refused = new Map<string, { readonly f: string; readonly why: 'too-large' | 'full' | 'bad' }>();
  /** Documents replaced under an open page: if that page saves over one, the server keeps the copy. */
  const replaced = new Set<string>();
  let unreadable = new Set<string>();
  let noRoom = false;

  let chain: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = chain.then(fn, fn);
    chain = run.catch(() => undefined);
    return run;
  };
  const lock = deps.lock ?? inTurn;

  /* ---------------------------------------------------------------- reading the browser */

  interface View {
    readonly raw: string;
    readonly taken: string | null;
    /** The text that is saved for this person; undefined when it cannot be read. */
    readonly text: string | null | undefined;
    readonly f: string;
  }
  const views = new Map<string, View>();

  /** What this browser holds for a key, as it is saved. null: nothing. undefined: something unreadable. */
  function local(key: string): { readonly text: string | null | undefined; readonly f: string } {
    const raw = store.getItem(key);
    if (raw === null) return { text: null, f: '' };
    const taken = key === ATTEMPTS_KEY ? takenBy(store) : null;
    const seen = views.get(key);
    if (seen !== undefined && seen.raw === raw && seen.taken === taken) return seen;
    const kind = ruleFor(key, uid)?.kind ?? 'doc';
    const text = key === ATTEMPTS_KEY ? ownAttempts(raw, uid, taken) : readable(kind, raw) ? raw : undefined;
    const view: View = { raw, taken, text, f: typeof text === 'string' ? fp(text) : '' };
    views.set(key, view);
    return view;
  }

  function put(key: string, value: string | null): boolean {
    const whole = key === ATTEMPTS_KEY ? withOwnAttempts(store.getItem(key), value, uid, takenBy(store)) : value;
    if (whole === undefined) return false;
    if (whole === null) {
      store.removeItem(key);
      return true;
    }
    try {
      store.setItem(key, whole);
      return true;
    } catch {
      noRoom = true;
      return false;
    }
  }

  let parsed: { raw: string | null; state: State } | null = null;
  function readState(): State {
    const raw = store.getItem(stateKey(uid));
    if (parsed === null || parsed.raw !== raw) parsed = { raw, state: parseState(raw) };
    return parsed.state;
  }
  function writeState(s: State): boolean {
    const raw = JSON.stringify(s);
    try {
      store.setItem(stateKey(uid), raw);
      parsed = { raw, state: s };
      return true;
    } catch {
      noRoom = true;
      parsed = null;
      return false;
    }
  }

  /** The browser is still this person's, and this engine is still wanted. */
  const mine = (): boolean => !stopped && store.getItem(OWNER_KEY) === uid;
  function mustBeMine(): void {
    if (!mine()) throw new SyncFailed('signed-out', 'This browser is no longer in use by this account.');
  }

  function savedKeys(): string[] {
    const out: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k !== null && k.startsWith(PREFIX) && isSaved(k, uid)) out.push(k);
    }
    return out;
  }

  const known = (key: string, ver: number, value: string, keep: boolean): Known => {
    const d = digestOf(ruleFor(key, uid)?.kind ?? 'doc', value);
    return { v: ver, f: fp(value), ...(d === undefined ? {} : { d }), ...(keep ? { k: 1 as const } : {}) };
  };

  /* ---------------------------------------------------------------- step 1 */

  /** Bring the server's values into the browser. Synchronous: no edit can slip in between. */
  function absorb(s: State, items: ReadonlyArray<Item>): void {
    const came: string[] = [];
    const later = (key: string): void => {
      if (!s.again.includes(key)) s.again.push(key);
    };
    const sorted = [...items].sort((a, b) => (a.gone === true && b.gone === true ? writeOrder(b.key, a.key) : writeOrder(a.key, b.key)));
    for (const item of sorted) {
      const { key } = item;
      if (!isSaved(key, uid)) continue;
      const rule = ruleFor(key, uid);
      if (rule === null) continue;
      const base = s.keys[key];
      // Our own save coming back.
      if (base !== undefined && base.v >= item.ver) {
        s.again = s.again.filter((k) => k !== key);
        continue;
      }
      const here = local(key);
      if (here.text === undefined) {
        delete s.keys[key];
        unreadable.add(key);
        later(key);
        continue;
      }
      const mineText = here.text;
      const newer = base === undefined && s.from !== undefined && Date.parse(item.updatedAt ?? '') >= s.from;
      const changedHere = base === undefined ? mineText !== null : mineText === null || here.f !== base.f;
      const write = (value: string | null): boolean => {
        if (value === mineText) return true;
        if (!put(key, value)) {
          later(key);
          return false;
        }
        if (rule.kind === 'doc' || rule.kind === 'clocked') replaced.add(key);
        came.push(key);
        return true;
      };
      /** Remember the writing that is about to give way, before it does: a page closed in between must not lose it. */
      const setAside = (value: string): boolean => {
        if (s.aside.some((a) => a.key === key && a.value === value)) return true;
        s.aside.push({ key, value });
        if (writeState(s)) return true;
        s.aside.pop();
        later(key);
        return false;
      };
      const settled = (): void => {
        s.again = s.again.filter((k) => k !== key);
        unreadable.delete(key);
      };

      if (item.gone === true || item.value === undefined) {
        if (mineText !== null) {
          if (!changedHere || newer) {
            if (!write(null)) continue;
          } else if (base !== undefined && isMerged(rule.kind)) {
            const m = merge(rule.kind, mineText, null, base.d, item.updatedAt === undefined ? undefined : Date.parse(item.updatedAt));
            if (m === null) {
              unreadable.add(key);
              later(key);
              continue;
            }
            if (!write(m.value)) continue;
          }
        }
        // What is left here is new to the server, and goes to it as such.
        delete s.keys[key];
        settled();
        continue;
      }

      const theirs = item.value;
      if (!readable(rule.kind, theirs)) {
        // Saved by a newer version of the page. Neither copy is touched until this one can read it.
        unreadable.add(key);
        later(key);
        continue;
      }
      let keep = false;
      if (theirs !== mineText) {
        if (mineText === null) {
          // Removed here while the server's copy stayed the same: the removal still has to be sent.
          const removedHere = base !== undefined && base.f === fp(theirs);
          if (!removedHere && !write(theirs)) continue;
        } else if (!changedHere) {
          if (!write(theirs)) continue;
        } else if (isMerged(rule.kind)) {
          const m = merge(rule.kind, mineText, theirs, base?.d);
          if (m === null) {
            unreadable.add(key);
            later(key);
            continue;
          }
          if (m.lost && !setAside(mineText)) continue;
          if (!write(m.value)) continue;
          keep = m.lossy;
        } else if (newer) {
          if (!setAside(mineText) || !write(theirs)) continue;
        } else if (rule.kind === 'clocked' && (savedAtOf(theirs) ?? 0) > (savedAtOf(mineText) ?? 0)) {
          if (!setAside(mineText) || !write(theirs)) continue;
        } else if (rule.scope === 'pref' && base === undefined) {
          // A new browser takes the person's settled taste rather than imposing its own.
          if (!write(theirs)) continue;
        } else {
          keep = !isCrumb(key);
        }
      }
      s.keys[key] = known(key, item.ver, theirs, keep);
      settled();
    }
    if (came.length > 0) {
      changedByOthers += came.filter((k) => !isCrumb(k)).length;
      deps.arrived(came);
    }
  }

  /* ---------------------------------------------------------------- step 2 */

  /** Every value that differs from the server's, work before its crumb (and the reverse for removals). */
  function changes(s: State): { readonly change: Change; readonly f: string }[] {
    const out: { change: Change; f: string }[] = [];
    const held = new Set(s.again);
    const bad = new Set<string>();
    for (const key of new Set([...savedKeys(), ...Object.keys(s.keys)])) {
      const base = s.keys[key];
      const here = local(key);
      if (here.text === undefined) {
        bad.add(key);
        // When the damaged value is discarded the server's copy comes back; it is not removed there.
        delete s.keys[key];
        if (!held.has(key)) s.again.push(key);
        continue;
      }
      if (held.has(key)) {
        if (unreadable.has(key)) bad.add(key);
        continue;
      }
      if (here.text === null) {
        if (base !== undefined) out.push({ change: { key, value: null, base: base.v }, f: '' });
        continue;
      }
      if (base !== undefined && base.f === here.f) {
        refused.delete(key);
        continue;
      }
      if (refused.get(key)?.f === here.f) continue;
      if (byteLength(here.text) > VALUE_BYTES) {
        refused.set(key, { f: here.f, why: 'too-large' });
        continue;
      }
      const keep = base?.k === 1 || replaced.has(key);
      out.push({ change: { key, value: here.text, base: base?.v ?? 0, ...(keep ? { keep: true as const } : {}) }, f: here.f });
    }
    for (const key of refused.keys()) if (store.getItem(key) === null) refused.delete(key);
    unreadable = bad;
    return out.sort((a, b) => {
      const removal = Number(b.change.value === null) - Number(a.change.value === null);
      if (removal !== 0) return -removal;
      return a.change.value === null ? writeOrder(b.change.key, a.change.key) : writeOrder(a.change.key, b.change.key);
    });
  }

  const problems = (): Problems => {
    const why = (w: string): string[] => [...refused].filter(([, r]) => r.why === w).map(([k]) => k);
    const p: Problems = { tooLarge: why('too-large'), full: why('full').length > 0, unreadable: [...unreadable, ...why('bad')], noRoom };
    return p.tooLarge.length === 0 && !p.full && p.unreadable.length === 0 && !p.noRoom ? NO_PROBLEMS : p;
  };

  /* ---------------------------------------------------------------- requests */

  async function ask<T>(path: string, init: RequestInit = {}): Promise<T> {
    mustBeMine();
    let r: Response;
    try {
      r = await deps.call(path, { signal: AbortSignal.timeout(REQUEST_MS), ...init });
    } catch (err) {
      if (err instanceof SyncFailed) throw err;
      throw new SyncFailed('offline', 'The server could not be reached.');
    }
    if (r.status === 401) throw new SyncFailed('signed-out', 'The server did not accept this sign-in.');
    if (r.status === 409) throw new Moved();
    if (!r.ok) throw new SyncFailed('error', `The server answered ${String(r.status)}.`);
    let body: T;
    try {
      body = (await r.json()) as T;
    } catch {
      throw new SyncFailed('offline', 'The answer did not arrive whole.');
    }
    // Signed out, or stopped, while the request was on its way: its answer is nobody's business now.
    mustBeMine();
    return body;
  }
  const post = <T>(path: string, body: string, keepalive = false): Promise<T> =>
    ask<T>(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body, ...(keepalive ? { keepalive } : {}) });

  async function pull(): Promise<void> {
    for (;;) {
      const s = readState();
      const page = await ask<{ epoch?: string; more: boolean; items: Item[] }>(`/v1/kv?since=${String(s.cursor)}`);
      if (page.epoch !== undefined && s.epoch !== undefined && page.epoch !== s.epoch) {
        // What this browser knew was saved may not be any more. Forget it, read everything, merge.
        if (!writeState({ ...emptyState(), epoch: page.epoch, from: Number(page.epoch.split('-')[0]) || Infinity, aside: s.aside })) throw new SyncFailed('error', 'This browser has no room to start again.');
        continue;
      }
      if (page.epoch !== undefined) s.epoch = page.epoch;
      absorb(s, page.items);
      s.cursor = Math.max(s.cursor, page.items[page.items.length - 1]?.ver ?? 0);
      const kept = writeState(s);
      if (!page.more || page.items.length === 0) break;
      // Without the state the same part would be asked for again, for ever.
      if (!kept) throw new SyncFailed('error', 'This browser has no room to remember what it has.');
    }
    const s = readState();
    if (s.from !== undefined) {
      delete s.from;
      writeState(s);
    }
    const again = s.again.filter((k) => local(k).text !== undefined);
    if (again.length > 0) await fetchKeys(again);
  }

  /** Bring in the named keys as the server has them now. */
  async function fetchKeys(keys: ReadonlyArray<string>): Promise<void> {
    let left = [...keys];
    while (left.length > 0) {
      const part = left.slice(0, BATCH);
      const r = await post<{ items: Item[]; rest: string[] }>('/v1/kv/read', JSON.stringify({ keys: part }));
      const s = readState();
      absorb(s, r.items);
      const answered = new Set([...r.items.map((i) => i.key), ...r.rest]);
      for (const key of part) {
        if (answered.has(key)) continue;
        // The server has never heard of it.
        delete s.keys[key];
        s.again = s.again.filter((k) => k !== key);
      }
      writeState(s);
      const next = [...r.rest, ...left.slice(BATCH)];
      if (next.length >= left.length) break;
      left = next;
    }
  }

  async function push(farewell: boolean): Promise<void> {
    for (let tries = 0; tries < 4; tries++) {
      const s = readState();
      const waiting = changes(s);
      if (waiting.length === 0 && s.aside.length === 0) return;
      const conflicts: string[] = [];
      const queue = [...waiting];
      const aside = [...s.aside];
      while (queue.length > 0 || aside.length > 0) {
        const part: { change: Change; f: string }[] = [];
        const extra: Aside[] = [];
        let size = 0;
        const fits = (x: unknown): boolean => {
          const n = byteLength(JSON.stringify(x));
          if (size > 0 && size + n > BATCH_BYTES) return false;
          size += n;
          return true;
        };
        while (aside[0] !== undefined && extra.length < BATCH && fits(aside[0])) extra.push(aside.shift() as Aside);
        while (queue[0] !== undefined && part.length + extra.length < BATCH && fits(queue[0].change)) part.push(queue.shift() as { change: Change; f: string });
        const body = JSON.stringify({ ...(s.epoch === undefined ? {} : { epoch: s.epoch }), changes: part.map((p) => p.change), ...(extra.length > 0 ? { aside: extra } : {}) });
        const { results } = await post<{ results: Result[] }>('/v1/kv', body, farewell && byteLength(body) <= KEEPALIVE_BYTES);
        const st = readState();
        st.aside = st.aside.filter((a) => !extra.some((e) => e.key === a.key && e.value === a.value));
        results.forEach((r, i) => {
          const sent = part[i];
          if (sent === undefined) return;
          const { key, value } = sent.change;
          if (r.ok) {
            replaced.delete(key);
            refused.delete(key);
            if (value === null) delete st.keys[key];
            else st.keys[key] = known(key, r.ver, value, false);
            // Nothing by another device lies between: no need to read our own save back.
            if (r.ver === st.cursor + 1) st.cursor = r.ver;
          } else if (r.why === 'conflict') {
            conflicts.push(key);
          } else {
            refused.set(key, { f: sent.f, why: r.why === 'too-large' || r.why === 'full' ? r.why : 'bad' });
          }
        });
        writeState(st);
      }
      if (conflicts.length === 0) return;
      await fetchKeys(conflicts);
    }
  }

  /* ---------------------------------------------------------------- the outside */

  function tell(): void {
    if (stopped) return;
    const left = unsent();
    deps.report({ saving: left === null ? 'saved' : 'pending', problems: problems(), fromElsewhere: changedByOthers, ...(left === null ? { savedAt: now() } : {}) });
  }

  function unsent(): string | null {
    if (!mine()) return null;
    const s = readState();
    const all = changes(s);
    if (all.length === 0 && s.aside.length === 0) return null;
    return fp(all.map((c) => `${c.change.key} ${c.f}`).join('\n') + String(s.aside.length));
  }

  async function round(opts: { readonly pull?: boolean; readonly farewell?: boolean } = {}): Promise<void> {
    await lock(async () => {
      mustBeMine();
      try {
        if (opts.pull === true) {
          // Only a pull tries again what did not fit, so only a pull may say that it does now.
          noRoom = false;
          // Space may have been freed since the server last said there was none.
          for (const [k, r] of refused) if (r.why === 'full') refused.delete(k);
          await pull();
        }
        try {
          await push(opts.farewell === true);
        } catch (err) {
          if (!(err instanceof Moved)) throw err;
          await pull();
          await push(false).catch((again: unknown) => {
            throw again instanceof Moved ? new SyncFailed('error', 'The server changed again.') : again;
          });
        }
      } catch (err) {
        if (err instanceof SyncFailed && !stopped) deps.report({ saving: err.kind, problems: problems(), fromElsewhere: changedByOthers });
        throw err;
      }
      tell();
    });
  }

  async function finish(ms: number): Promise<boolean> {
    const clean = (): boolean => mine() && unsent() === null && refused.size === 0 && unreadable.size === 0 && readState().again.length === 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<false>((done) => {
      timer = setTimeout(() => done(false), ms);
    });
    try {
      return await Promise.race([round({ pull: readState().again.length > 0 }).then(clean, () => false), late]);
    } finally {
      clearTimeout(timer);
    }
  }

  const erase = <T>(clear: () => T): Promise<T> =>
    lock(async () => {
      await ask('/v1/kv', { method: 'DELETE' });
      refused.clear();
      replaced.clear();
      unreadable.clear();
      const cleared = clear();
      writeState(emptyState());
      tell();
      return cleared;
    });

  return {
    round,
    unsent,
    finish,
    erase,
    stop: () => {
      stopped = true;
    },
  };
}
