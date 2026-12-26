/**
 * The database, behind one small interface so tests can run on PGlite (real Postgres in
 * process) and production runs on a real Postgres server through `pg`.
 */
export type Query = (sql: string, params?: readonly unknown[]) => Promise<unknown[]>;

export interface Db {
  query<R = Record<string, unknown>>(sql: string, params?: readonly unknown[]): Promise<R[]>;
  /** Runs `fn` in one transaction on one connection; rolls back if it throws. */
  tx<T>(fn: (q: Query) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/**
 * The schema, as steps. A step is never edited once a server has run it: a change is a new step
 * at the end. `meta.schema` records how many have run, so a restart runs only the new ones.
 */
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE users (
    uid         text PRIMARY KEY,
    email       text NOT NULL DEFAULT '',
    name        text NOT NULL DEFAULT '',
    created_at  timestamptz NOT NULL DEFAULT now(),
    last_seen   timestamptz NOT NULL DEFAULT now(),
    -- The last version number given out for this person. Every saved change takes the next one.
    seq         bigint NOT NULL DEFAULT 0
  );
  -- Every piece of learner data the web app keeps, one row per stored key.
  CREATE TABLE kv (
    uid         text NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    key         text NOT NULL,
    value       text NOT NULL,
    -- users.seq at the moment this row was last written: unique per person, always rising.
    ver         bigint NOT NULL,
    -- A removed key stays as an empty row, so other devices can learn it was removed.
    gone        boolean NOT NULL DEFAULT false,
    updated_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (uid, key)
  );
  CREATE INDEX kv_ver ON kv (uid, ver);
  -- Copies that were replaced or removed, a few per key, so a mistake can be put right.
  CREATE TABLE kv_history (
    id          bigserial PRIMARY KEY,
    uid         text NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    key         text NOT NULL,
    value       text NOT NULL,
    -- The version the copy had while it was the saved one; 0 for a copy that never was.
    ver         bigint NOT NULL,
    saved_at    timestamptz NOT NULL,
    kept_at     timestamptz NOT NULL DEFAULT now(),
    -- replaced | removed | conflict | erased
    why         text NOT NULL
  );
  CREATE INDEX kv_history_key ON kv_history (uid, key, id)
  `,
];

const statements = (sql: string): string[] =>
  sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

/** Brings the database up to date. Safe to run on every start. */
export async function migrate(db: Db): Promise<void> {
  await db.query('CREATE TABLE IF NOT EXISTS meta (name text PRIMARY KEY, value text NOT NULL)');
  const [row] = await db.query<{ value: string }>("SELECT value FROM meta WHERE name = 'schema'");
  const done = Number(row?.value ?? 0);
  for (let i = done; i < MIGRATIONS.length; i++) {
    const step = MIGRATIONS[i];
    if (step === undefined) continue;
    await db.tx(async (q) => {
      for (const stmt of statements(step)) await q(stmt);
      await q(
        "INSERT INTO meta (name, value) VALUES ('schema', $1) ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value",
        [String(i + 1)],
      );
    });
  }
  // Which life of this database it is (see app.ts), beginning with when it started, in milliseconds.
  // restore.sh removes the row; the next start writes a new one.
  await db.query(
    "INSERT INTO meta (name, value) VALUES ('epoch', (extract(epoch FROM now()) * 1000)::bigint::text || '-' || gen_random_uuid()::text) ON CONFLICT (name) DO NOTHING",
  );
}

export async function pgDb(connectionString: string): Promise<Db> {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 10_000, statement_timeout: 20_000 });
  // A dropped idle connection must not take the server down with an unhandled error.
  pool.on('error', (err) => console.error('database connection lost:', err.message));
  return {
    async query(sql, params = []) {
      const r = await pool.query(sql, params as unknown[]);
      return r.rows;
    },
    async tx(fn) {
      const c = await pool.connect();
      // While a connection is lent out the pool does not listen for its errors, and an error nobody hears stops Node.
      const lost = (err: Error): void => console.error('database connection lost:', err.message);
      c.on('error', lost);
      try {
        await c.query('BEGIN');
        const out = await fn(async (sql, params = []) => (await c.query(sql, params as unknown[])).rows);
        await c.query('COMMIT');
        return out;
      } catch (err) {
        await c.query('ROLLBACK').catch(() => undefined);
        throw err;
      } finally {
        c.off('error', lost);
        c.release();
      }
    },
    close: () => pool.end(),
  };
}
