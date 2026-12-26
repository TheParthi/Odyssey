import { createHash } from 'node:crypto';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import type { Db, Query } from './db.js';
import type { Verify, Who } from './auth.js';

export interface Limits {
  readonly keyPrefix: string;
  readonly keyLength: number;
  /** One saved value. */
  readonly valueBytes: number;
  /** Everything one person has saved. */
  readonly userBytes: number;
  /** Distinct keys one person may hold, removed ones included. */
  readonly userKeys: number;
  /** Everything everybody has saved, earlier copies included: the disk is small. */
  readonly totalBytes: number;
  /** How long the total may be remembered before it is counted again. */
  readonly totalEveryMs: number;
  /** Changes in one request. */
  readonly batch: number;
  /** A reply that carries saved values stops growing once it passes this. */
  readonly replyBytes: number;
  /** Earlier copies kept per key, and in all per person. */
  readonly historyPerKey: number;
  readonly historyBytes: number;
  /** An ordinary overwrite keeps the replaced copy only if the last kept copy is at least this old. */
  readonly historyEveryMs: number;
  /** Requests being answered at the same moment, in all and for one person: each may hold megabytes. */
  readonly atOnce: number;
  readonly atOncePerPerson: number;
}

export const LIMITS: Limits = {
  keyPrefix: 'odyssey:',
  keyLength: 200,
  valueBytes: 1024 * 1024,
  userBytes: 16 * 1024 * 1024,
  userKeys: 10_000,
  totalBytes: 500 * 1024 * 1024,
  totalEveryMs: 30_000,
  batch: 100,
  replyBytes: 2 * 1024 * 1024,
  historyPerKey: 5,
  historyBytes: 8 * 1024 * 1024,
  historyEveryMs: 10 * 60 * 1000,
  atOnce: 32,
  atOncePerPerson: 4,
};

/** What one earlier copy takes on the disk: its name and the row itself count, so many empty copies are not free. */
const COPY_BYTES = '(octet_length(value) + octet_length(key) + 200)';

export interface Options {
  readonly db: Db;
  readonly verify: Verify;
  /**
   * Who is allowed into /v1/admin: sign-in addresses, or `sha256:` followed by the SHA-256 of the
   * lower-case address in hex, so the settings need not spell the owner's address out. Either way
   * the address must also be verified with Firebase.
   */
  readonly adminEmails: readonly string[];
  readonly origins: readonly string[];
  /** Requests per minute for one signed-in person. */
  readonly ratePerMinute?: number;
  /** Requests per minute from one address, whoever is asking. A college or a home shares one address, so unless set it is ten times a person's. */
  readonly ipRatePerMinute?: number;
  /** Smaller limits, for tests. */
  readonly limits?: Partial<Limits>;
}

/** One change to one key. `value: null` removes it. `base` is the version the sender last saw, 0 for "never". */
export interface Change {
  readonly key: string;
  readonly value: string | null;
  readonly base: number;
  /** Keep the copy this replaces, whatever its age: the sender chose between two edits. */
  readonly keep: boolean;
}

export type Result =
  | { readonly key: string; readonly ok: true; readonly ver: number }
  | { readonly key: string; readonly ok: false; readonly why: 'conflict'; readonly ver: number; readonly gone: boolean }
  | { readonly key: string; readonly ok: false; readonly why: 'too-large' | 'full' | 'bad-key' | 'bad-value' };

interface Row {
  readonly key: string;
  readonly value: string;
  readonly ver: unknown;
  readonly gone: boolean;
  readonly updated_at: Date | string;
}

const bytes = (s: string): number => Buffer.byteLength(s, 'utf8');
/** Postgres text cannot hold this one character; anything carrying it is refused by name instead of failing the whole request. */
const NUL = '\u0000';
const storable = (s: string): boolean => !s.includes(NUL);
const num = (v: unknown): number => Number(v);
const iso = (v: Date | string): string => new Date(v).toISOString();

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function parseChange(raw: unknown): Change {
  const c = (typeof raw === 'object' && raw !== null ? raw : {}) as { key?: unknown; value?: unknown; base?: unknown; keep?: unknown };
  const baseOk = typeof c.base === 'number' && Number.isSafeInteger(c.base) && c.base >= 0;
  if (typeof c.key !== 'string' || !(typeof c.value === 'string' || c.value === null) || !baseOk) {
    throw new HttpError(400, 'Each change needs a key, a text value (or null to remove it) and the version it was based on.');
  }
  return { key: c.key, value: c.value, base: c.base as number, keep: c.keep === true };
}

export function buildApp(opts: Options): FastifyInstance {
  const L: Limits = { ...LIMITS, ...opts.limits };
  // A request that stops half way is dropped after two minutes; a slow phone sending a full one needs less.
  const app = Fastify({ logger: false, bodyLimit: 6 * 1024 * 1024, trustProxy: true, requestTimeout: 120_000 });
  const admins = new Set(opts.adminEmails.map((e) => e.trim().toLowerCase()).filter(Boolean));
  const rate = opts.ratePerMinute ?? 300;
  const ipRate = opts.ipRatePerMinute ?? rate * 10;
  const hits = new Map<string, { n: number; reset: number }>();

  void app.register(cors, {
    origin: (origin, cb) => cb(null, origin === undefined || opts.origins.includes(origin)),
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['authorization', 'content-type'],
    maxAge: 600,
  });

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof HttpError) return reply.code(err.status).send({ error: err.message });
    const status = (err as { statusCode?: number }).statusCode;
    if (typeof status === 'number' && status >= 400 && status < 500) return reply.code(status).send({ error: err instanceof Error ? err.message : 'Bad request.' });
    // The message may name a table or a query: it goes to the server's log, never to the browser.
    console.error('request failed:', err instanceof Error ? err.message : String(err));
    return reply.code(500).send({ error: 'Something went wrong on the server.' });
  });

  function limit(id: string, max: number): void {
    const now = Date.now();
    const h = hits.get(id);
    if (h === undefined || h.reset < now) {
      hits.set(id, { n: 1, reset: now + 60_000 });
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
      return;
    }
    h.n += 1;
    if (h.n > max) throw new HttpError(429, 'Too many requests. Wait a minute and try again.');
  }

  async function signedIn(req: FastifyRequest): Promise<Who> {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    let person: Who | null;
    try {
      person = token === '' ? null : await opts.verify(token);
    } catch (err) {
      // Google's keys could not be fetched. That says nothing about the person: they must not be told to sign in again.
      console.error('sign-in could not be checked:', err instanceof Error ? err.message : String(err));
      throw new HttpError(503, 'Sign-ins cannot be checked right now. Try again in a minute.');
    }
    if (person === null) throw new HttpError(401, 'Sign in again.');
    limit(`uid:${person.uid}`, rate);
    // Nothing is stored about somebody whose address is not confirmed.
    if (!person.emailVerified) return person;
    // The row is rewritten at most once a minute: a device that saves every few seconds
    // would otherwise write "seen just now" hundreds of times an hour.
    await opts.db.query(
      `INSERT INTO users (uid, email, name) VALUES ($1, $2, $3)
       ON CONFLICT (uid) DO UPDATE SET email = EXCLUDED.email,
         name = CASE WHEN EXCLUDED.name = '' THEN users.name ELSE EXCLUDED.name END, last_seen = now()
       WHERE users.email <> EXCLUDED.email
          OR (EXCLUDED.name <> '' AND users.name <> EXCLUDED.name)
          OR users.last_seen < now() - interval '1 minute'`,
      [person.uid, person.email.replaceAll(NUL, ''), person.name.replaceAll(NUL, '')],
    );
    return person;
  }

  const people = new WeakMap<FastifyRequest, Who>();
  const open = new Map<string, number>();
  /** Takes one of the places for `id`, and gives it back when the answer has gone or the caller has. */
  function place(id: string, max: number, reply: FastifyReply): void {
    const n = open.get(id) ?? 0;
    if (n >= max) throw new HttpError(503, 'The server is busy. Try again in a moment.');
    open.set(id, n + 1);
    let held = true;
    reply.raw.once('close', () => {
      if (!held) return;
      held = false;
      const left = (open.get(id) ?? 1) - 1;
      if (left <= 0) open.delete(id);
      else open.set(id, left);
    });
  }

  // Before the body is read: somebody who is not signed in must not be able to make the server hold
  // megabytes. Registered after CORS, so a refusal still reaches the page as an answer it may read.
  void app.register(async (_a, _o) => undefined).after(() => {
    app.addHook('onRequest', async (req, reply) => {
      if (req.method === 'OPTIONS') return;
      limit(`ip:${req.ip}`, ipRate);
      if (!req.url.startsWith('/v1/')) return;
      place('all', L.atOnce, reply);
      const person = await signedIn(req);
      place(`uid:${person.uid}`, L.atOncePerPerson, reply);
      people.set(req, person);
    });
  });

  function who(req: FastifyRequest): Who {
    const p = people.get(req);
    if (p === undefined) throw new HttpError(401, 'Sign in again.');
    return p;
  }

  /**
   * Which life of this database it is. Putting a backup back starts a new one, because version
   * numbers go back with it: a device that sees another value forgets what it thought was saved
   * and compares everything again. The name begins with when that life started: what was saved
   * since then is newer than anything a device remembers from before.
   */
  let life: string | null = null;
  async function epoch(): Promise<string> {
    if (life === null) {
      const [row] = await opts.db.query<{ value: string }>("SELECT value FROM meta WHERE name = 'epoch'");
      life = row?.value ?? '';
    }
    return life;
  }

  /**
   * Saved work is for people whose address is confirmed. The site already asks for that before
   * it opens; asking here too means a script cannot fill the disk from made-up addresses.
   */
  function learner(req: FastifyRequest): Who {
    const p = who(req);
    if (!p.emailVerified) throw new HttpError(403, 'Confirm your email address first.');
    return p;
  }

  const isAdmin = (p: Who): boolean => {
    if (!p.emailVerified || p.email === '') return false;
    const email = p.email.toLowerCase();
    return admins.has(email) || admins.has(`sha256:${createHash('sha256').update(email).digest('hex')}`);
  };

  function admin(req: FastifyRequest): Who {
    const p = who(req);
    if (!isAdmin(p)) throw new HttpError(403, 'This page is for the site owner.');
    return p;
  }

  const okKey = (k: string): boolean => k.startsWith(L.keyPrefix) && k.length <= L.keyLength && storable(k);
  const item = (r: Row): { key: string; ver: number; updatedAt: string; value?: string; gone?: true } =>
    r.gone ? { key: r.key, ver: num(r.ver), updatedAt: iso(r.updated_at), gone: true } : { key: r.key, ver: num(r.ver), updatedAt: iso(r.updated_at), value: r.value };

  let total = { at: 0, bytes: 0 };
  async function storeIsFull(): Promise<boolean> {
    if (Date.now() - total.at >= L.totalEveryMs) {
      const [row] = await opts.db.query<{ b: string }>(
        `SELECT ((SELECT coalesce(sum(octet_length(value) + octet_length(key)), 0) FROM kv) + (SELECT coalesce(sum(${COPY_BYTES}), 0) FROM kv_history))::text AS b`,
      );
      total = { at: Date.now(), bytes: num(row?.b ?? 0) };
    }
    return total.bytes > L.totalBytes;
  }

  app.get('/health', async () => {
    await opts.db.query('SELECT 1');
    return { ok: true };
  });

  app.get('/v1/me', async (req) => {
    // Refused, not answered "no", until the address is confirmed: a page that has just confirmed it
    // still holds the old token, and a refusal is what makes it fetch a new one.
    const p = learner(req);
    const [row] = await opts.db.query<{ n: string; b: string }>(
      'SELECT count(*)::text AS n, coalesce(sum(octet_length(value)), 0)::text AS b FROM kv WHERE uid = $1 AND NOT gone',
      [p.uid],
    );
    return { uid: p.uid, email: p.email, admin: isAdmin(p), keys: num(row?.n ?? 0), bytes: num(row?.b ?? 0) };
  });

  /**
   * Everything saved after version `since` (0 for everything), oldest change first. A long answer
   * comes in parts: `more` says to ask again from the last version received.
   */
  app.get('/v1/kv', async (req) => {
    const p = learner(req);
    const raw = (req.query as { since?: unknown }).since;
    const since = raw === undefined ? 0 : Number(raw);
    if (!Number.isSafeInteger(since) || since < 0) throw new HttpError(400, '"since" must be a version number.');
    const rows = await opts.db.query<Row>(
      `SELECT key, value, ver, gone, updated_at FROM (
         SELECT key, value, ver, gone, updated_at, sum(octet_length(value)) OVER (ORDER BY ver) AS run
         FROM kv WHERE uid = $1 AND ver > $2
       ) t WHERE run - octet_length(value) < $3 ORDER BY ver LIMIT 500`,
      [p.uid, since, L.replyBytes],
    );
    const last = rows.length === 0 ? since : num(rows[rows.length - 1]?.ver);
    const [rest] = await opts.db.query<{ n: string }>('SELECT count(*)::text AS n FROM kv WHERE uid = $1 AND ver > $2', [p.uid, last]);
    return { now: new Date().toISOString(), epoch: await epoch(), more: num(rest?.n ?? 0) > 0, items: rows.map(item) };
  });

  /** The saved state of the named keys, whatever version the asker has. `rest` names keys left for another request. */
  app.post('/v1/kv/read', async (req) => {
    const p = learner(req);
    const keys = (req.body as { keys?: unknown } | null)?.keys;
    if (!Array.isArray(keys) || keys.length === 0 || keys.length > L.batch || keys.some((k) => typeof k !== 'string')) {
      throw new HttpError(400, `Name between 1 and ${String(L.batch)} keys.`);
    }
    // A name that could never have been saved has nothing to read.
    const wanted = (keys as string[]).filter(okKey);
    if (wanted.length === 0) return { now: new Date().toISOString(), items: [], rest: [] };
    const rows = await opts.db.query<Row>(
      `SELECT key, value, ver, gone, updated_at FROM (
         SELECT key, value, ver, gone, updated_at, sum(octet_length(value)) OVER (ORDER BY key) AS run
         FROM kv WHERE uid = $1 AND key = ANY($2::text[])
       ) t WHERE run - octet_length(value) < $3 ORDER BY key`,
      [p.uid, wanted, L.replyBytes],
    );
    const sent = new Set(rows.map((r) => r.key));
    const all = await opts.db.query<{ key: string }>('SELECT key FROM kv WHERE uid = $1 AND key = ANY($2::text[])', [p.uid, wanted]);
    return { now: new Date().toISOString(), items: rows.map(item), rest: all.map((r) => r.key).filter((k) => !sent.has(k)) };
  });

  /**
   * Save changes. Each is judged on its own and answered in order: one that cannot be saved does
   * not hold up the rest. A change is saved only if `base` is the version saved now, so a device
   * that has not seen another device's edit cannot overwrite it by accident.
   */
  app.post('/v1/kv', async (req) => {
    const p = learner(req);
    const body = req.body as { changes?: unknown; aside?: unknown; epoch?: unknown } | null;
    // Version numbers from before a backup was put back mean nothing now: look first, then save.
    if (typeof body?.epoch === 'string' && body.epoch !== (await epoch())) throw new HttpError(409, 'A backup was put back on the server. Load your saved work again first.');
    const rawChanges = Array.isArray(body?.changes) ? body.changes : [];
    const rawAside = Array.isArray(body?.aside) ? body.aside : [];
    if (rawChanges.length + rawAside.length === 0) throw new HttpError(400, 'Nothing to save.');
    if (rawChanges.length + rawAside.length > L.batch) throw new HttpError(400, `At most ${String(L.batch)} changes at once.`);
    const changes = rawChanges.map(parseChange);
    if (new Set(changes.map((c) => c.key)).size !== changes.length) throw new HttpError(400, 'Each key once per request.');
    // Copies that lost a choice between two edits and were never the saved one: kept, not saved.
    const aside = rawAside
      .map((a) => a as { key?: unknown; value?: unknown } | null)
      .filter((a): a is { key: string; value: string } => typeof a?.key === 'string' && typeof a.value === 'string' && okKey(a.key) && storable(a.value) && bytes(a.value) <= L.valueBytes);
    const full = await storeIsFull();

    const results = await opts.db.tx(async (q) => {
      const [u] = (await q('SELECT seq FROM users WHERE uid = $1 FOR UPDATE', [p.uid])) as { seq: unknown }[];
      const start = num(u?.seq ?? 0);
      let seq = start;
      // Only names that could have been saved are looked up: a bad one is answered below without touching the database.
      const keys = changes.map((c) => c.key).filter(okKey);
      const rows = (await q('SELECT key, value, ver, gone, updated_at FROM kv WHERE uid = $1 AND key = ANY($2::text[])', [p.uid, keys])) as Row[];
      const saved = new Map(rows.map((r) => [r.key, r] as const));
      const [sum] = (await q(
        `SELECT coalesce(sum(octet_length(value) + octet_length(key)) FILTER (WHERE NOT gone), 0)::text AS b, count(*)::text AS n FROM kv WHERE uid = $1`,
        [p.uid],
      )) as { b: string; n: string }[];
      let used = num(sum?.b ?? 0);
      let count = num(sum?.n ?? 0);
      const ages = (await q(
        `SELECT key, (extract(epoch FROM (now() - max(kept_at))) * 1000)::text AS age FROM kv_history WHERE uid = $1 AND key = ANY($2::text[]) GROUP BY key`,
        [p.uid, keys],
      )) as { key: string; age: string }[];
      const lastKept = new Map(ages.map((a) => [a.key, num(a.age)] as const));
      const keptKeys = new Set<string>();
      const keepCopy = async (row: Row, why: string): Promise<void> => {
        await q('INSERT INTO kv_history (uid, key, value, ver, saved_at, why) VALUES ($1, $2, $3, $4, $5, $6)', [p.uid, row.key, row.value, num(row.ver), row.updated_at, why]);
        keptKeys.add(row.key);
      };

      const out: Result[] = [];
      for (const c of changes) {
        if (!okKey(c.key)) {
          out.push({ key: c.key, ok: false, why: 'bad-key' });
          continue;
        }
        const row = saved.get(c.key);
        const live = row !== undefined && !row.gone;
        const ver = row === undefined ? 0 : num(row.ver);

        if (c.value === null) {
          if (!live) {
            out.push({ key: c.key, ok: true, ver });
            continue;
          }
          if (c.base !== ver) {
            out.push({ key: c.key, ok: false, why: 'conflict', ver, gone: false });
            continue;
          }
          seq += 1;
          await keepCopy(row, 'removed');
          await q(`UPDATE kv SET value = '', gone = true, ver = $3, updated_at = now() WHERE uid = $1 AND key = $2`, [p.uid, c.key, seq]);
          used -= bytes(row.value) + bytes(row.key);
          out.push({ key: c.key, ok: true, ver: seq });
          continue;
        }

        if (!storable(c.value)) {
          out.push({ key: c.key, ok: false, why: 'bad-value' });
          continue;
        }
        if (bytes(c.value) > L.valueBytes) {
          out.push({ key: c.key, ok: false, why: 'too-large' });
          continue;
        }
        // Already what is saved (a retry after a lost answer, or two devices that agree): nothing to do.
        if (live && row.value === c.value) {
          out.push({ key: c.key, ok: true, ver });
          continue;
        }
        if (!(c.base === ver || (c.base === 0 && !live))) {
          out.push({ key: c.key, ok: false, why: 'conflict', ver, gone: !live });
          continue;
        }
        const before = live ? bytes(row.value) + bytes(row.key) : 0;
        const after = bytes(c.value) + bytes(c.key);
        const grows = after > before;
        if (grows && (full || used - before + after > L.userBytes || (row === undefined && count >= L.userKeys))) {
          out.push({ key: c.key, ok: false, why: 'full' });
          continue;
        }
        seq += 1;
        if (live && (c.keep || (lastKept.get(c.key) ?? Infinity) >= L.historyEveryMs)) await keepCopy(row, c.keep ? 'conflict' : 'replaced');
        await q(
          `INSERT INTO kv (uid, key, value, ver, gone, updated_at) VALUES ($1, $2, $3, $4, false, now())
           ON CONFLICT (uid, key) DO UPDATE SET value = EXCLUDED.value, ver = EXCLUDED.ver, gone = false, updated_at = now()`,
          [p.uid, c.key, c.value, seq],
        );
        used += after - before;
        if (row === undefined) count += 1;
        out.push({ key: c.key, ok: true, ver: seq });
      }

      if (seq !== start) await q('UPDATE users SET seq = $2 WHERE uid = $1', [p.uid, seq]);
      for (const a of aside) {
        await q(`INSERT INTO kv_history (uid, key, value, ver, saved_at, why) VALUES ($1, $2, $3, 0, now(), 'conflict')`, [p.uid, a.key, a.value]);
        keptKeys.add(a.key);
      }
      await prune(q, p.uid, keptKeys);
      return out;
    });
    return { now: new Date().toISOString(), results };
  });

  async function prune(q: Query, uid: string, keys: ReadonlySet<string>): Promise<void> {
    if (keys.size === 0) return;
    for (const key of keys) {
      await q(
        `DELETE FROM kv_history WHERE uid = $1 AND key = $2 AND id NOT IN (
           SELECT id FROM kv_history WHERE uid = $1 AND key = $2 ORDER BY id DESC LIMIT $3)`,
        [uid, key, L.historyPerKey],
      );
    }
    await q(
      `DELETE FROM kv_history WHERE id IN (
         SELECT id FROM (SELECT id, sum(${COPY_BYTES}) OVER (ORDER BY id DESC) AS run FROM kv_history WHERE uid = $1) t WHERE run > $2)`,
      [uid, L.historyBytes],
    );
  }

  /**
   * Erase everything this person has saved, earlier copies included. The keys stay as empty
   * "removed" rows so the person's other devices learn of it and drop their copies too.
   */
  app.delete('/v1/kv', async (req) => {
    const p = learner(req);
    const removed = await opts.db.tx(async (q) => {
      const [u] = (await q('SELECT seq FROM users WHERE uid = $1 FOR UPDATE', [p.uid])) as { seq: unknown }[];
      await q('DELETE FROM kv_history WHERE uid = $1', [p.uid]);
      const rows = await q(
        `UPDATE kv SET value = '', gone = true, updated_at = now(), ver = $2::bigint + r.n
         FROM (SELECT key, row_number() OVER (ORDER BY key) AS n FROM kv WHERE uid = $1 AND NOT gone) r
         WHERE kv.uid = $1 AND kv.key = r.key RETURNING kv.key`,
        [p.uid, num(u?.seq ?? 0)],
      );
      if (rows.length > 0) await q('UPDATE users SET seq = seq + $2 WHERE uid = $1', [p.uid, rows.length]);
      return rows.length;
    });
    return { removed };
  });

  /* ---------------------------------------------------------------- admin */

  app.get('/v1/admin/stats', async (req) => {
    admin(req);
    const [t] = await opts.db.query<{ users: string; active7: string; active30: string; keys: string; bytes: string; kept: string }>(
      `SELECT (SELECT count(*) FROM users)::text AS users,
              (SELECT count(*) FROM users WHERE last_seen > now() - interval '7 days')::text AS active7,
              (SELECT count(*) FROM users WHERE last_seen > now() - interval '30 days')::text AS active30,
              (SELECT count(*) FROM kv WHERE NOT gone)::text AS keys,
              (SELECT coalesce(sum(octet_length(value)), 0) FROM kv)::text AS bytes,
              (SELECT coalesce(sum(octet_length(value)), 0) FROM kv_history)::text AS kept`,
    );
    const days = await opts.db.query<{ day: string; n: string }>(
      `SELECT to_char(created_at, 'YYYY-MM-DD') AS day, count(*)::text AS n FROM users
       WHERE created_at > now() - interval '30 days' GROUP BY 1 ORDER BY 1`,
    );
    return {
      users: num(t?.users ?? 0),
      active7: num(t?.active7 ?? 0),
      active30: num(t?.active30 ?? 0),
      keys: num(t?.keys ?? 0),
      bytes: num(t?.bytes ?? 0),
      keptBytes: num(t?.kept ?? 0),
      signups: days.map((d) => ({ day: d.day, n: num(d.n) })),
    };
  });

  app.get('/v1/admin/users', async (req) => {
    admin(req);
    const rows = await opts.db.query<{ uid: string; email: string; name: string; created_at: Date | string; last_seen: Date | string; keys: string; bytes: string }>(
      `SELECT u.uid, u.email, u.name, u.created_at, u.last_seen,
              count(k.key) FILTER (WHERE NOT k.gone)::text AS keys, coalesce(sum(octet_length(k.value)), 0)::text AS bytes
       FROM users u LEFT JOIN kv k ON k.uid = u.uid
       GROUP BY u.uid ORDER BY u.last_seen DESC`,
    );
    return {
      users: rows.map((r) => ({
        uid: r.uid, email: r.email, name: r.name,
        createdAt: iso(r.created_at), lastSeen: iso(r.last_seen),
        keys: num(r.keys), bytes: num(r.bytes),
      })),
    };
  });

  /** One stored key for every person (for example their tries), to build the overview. */
  app.get('/v1/admin/key', async (req) => {
    admin(req);
    const { key, after = '' } = req.query as { key?: string; after?: string };
    if (typeof key !== 'string' || !okKey(key) || typeof after !== 'string' || !storable(after)) throw new HttpError(400, 'Name an odyssey: key.');
    // In parts, like a person's own work: ask again with `after` until it is null.
    const rows = await opts.db.query<{ uid: string; value: string }>(
      `SELECT uid, value FROM (
         SELECT uid, value, sum(octet_length(value)) OVER (ORDER BY uid) AS run FROM kv WHERE key = $1 AND NOT gone AND uid > $2
       ) t WHERE run - octet_length(value) < $3 ORDER BY uid LIMIT 500`,
      [key, after, L.replyBytes],
    );
    return { items: rows, after: rows.at(-1)?.uid ?? null };
  });

  app.get('/v1/admin/users/:uid', async (req) => {
    admin(req);
    const { uid } = req.params as { uid: string };
    if (!storable(uid)) throw new HttpError(404, 'No such person.');
    const [u] = await opts.db.query<{ uid: string; email: string; name: string; created_at: Date | string; last_seen: Date | string }>(
      'SELECT uid, email, name, created_at, last_seen FROM users WHERE uid = $1',
      [uid],
    );
    if (u === undefined) throw new HttpError(404, 'No such person.');
    const items = await opts.db.query<Row & { kept: string }>(
      `SELECT k.key, k.value, k.ver, k.gone, k.updated_at,
              (SELECT count(*) FROM kv_history h WHERE h.uid = k.uid AND h.key = k.key)::text AS kept
       FROM kv k WHERE k.uid = $1 ORDER BY k.key`,
      [uid],
    );
    return {
      user: { uid: u.uid, email: u.email, name: u.name, createdAt: iso(u.created_at), lastSeen: iso(u.last_seen) },
      items: items.filter((r) => !r.gone).map((r) => ({ key: r.key, value: r.value, updatedAt: iso(r.updated_at), kept: num(r.kept) })),
      // Removed keys that still have an earlier copy to look at.
      removed: items.filter((r) => r.gone && num(r.kept) > 0).map((r) => ({ key: r.key, removedAt: iso(r.updated_at), kept: num(r.kept) })),
    };
  });

  /** The earlier copies of one of a person's keys, newest first. */
  app.get('/v1/admin/users/:uid/history', async (req) => {
    admin(req);
    const { uid } = req.params as { uid: string };
    const { key } = req.query as { key?: string };
    if (typeof key !== 'string' || key === '' || !storable(key) || !storable(uid)) throw new HttpError(400, 'Name a key.');
    const rows = await opts.db.query<{ id: unknown; value: string; ver: unknown; saved_at: Date | string; kept_at: Date | string; why: string }>(
      'SELECT id, value, ver, saved_at, kept_at, why FROM kv_history WHERE uid = $1 AND key = $2 ORDER BY id DESC',
      [uid, key],
    );
    return { items: rows.map((r) => ({ id: num(r.id), value: r.value, savedAt: iso(r.saved_at), keptAt: iso(r.kept_at), why: r.why })) };
  });

  return app;
}
