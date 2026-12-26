import { PGlite } from '@electric-sql/pglite';
import { buildApp, type Limits } from './app.js';
import { migrate, type Db } from './db.js';
import type { Verify } from './auth.js';
import type { FastifyInstance } from 'fastify';

export interface TestServer {
  readonly app: FastifyInstance;
  readonly call: (uid: string, path: string, init?: RequestInit) => Promise<Response>;
  readonly query: (sql: string) => Promise<unknown[]>;
  /** The program started again on the same database, with other limits if named. */
  readonly again: (limits?: Partial<Limits>) => Promise<TestServer>;
  readonly close: () => Promise<void>;
}

/**
 * The real API on a database that lives in memory, for the website's saving tests. A sign-in
 * token is simply the account's name. Never part of the deployed bundle.
 */
export async function startTestServer(
  limits: Partial<Limits> = {},
  who: { readonly verify?: Verify; readonly adminEmails?: readonly string[]; readonly origins?: readonly string[] } = {},
): Promise<TestServer> {
  const pg = new PGlite();
  const db: Db = {
    async query(sql, params = []) {
      return (await pg.query(sql, params as unknown[])).rows as never[];
    },
    tx: (fn) => pg.transaction((t) => fn(async (sql, params = []) => (await t.query(sql, params as unknown[])).rows)),
    close: () => pg.close(),
  };
  const start = async (with_: Partial<Limits>, close: () => Promise<void>): Promise<TestServer> => {
    await migrate(db);
    const app = buildApp({
      db,
      verify: who.verify ?? (async (t) => ({ uid: t, email: `${t}@example.com`, emailVerified: true, name: t })),
      adminEmails: who.adminEmails ?? [],
      origins: who.origins ?? [],
      ratePerMinute: 1_000_000,
      limits: with_,
    });
    return {
      app,
      query: (sql) => db.query(sql),
      async call(uid, path, init = {}) {
        const r = await app.inject({
          method: (init.method ?? 'GET') as 'GET',
          url: path,
          headers: { authorization: `Bearer ${uid}`, ...(init.headers as Record<string, string> | undefined) },
          ...(typeof init.body === 'string' ? { payload: init.body } : {}),
        });
        return new Response(r.body, { status: r.statusCode, headers: { 'content-type': 'application/json' } });
      },
      again: (l = {}) => start(l, async () => undefined),
      async close() {
        await app.close();
        await close();
      },
    };
  };
  return start(limits, () => pg.close());
}
