/**
 * `scratch-v1` — the one dataset a learner is allowed to change.
 *
 * **Why it exists.** Writing data is in `M04`'s module scope (`02-module-architecture.md` §3:
 * *fundamentals → DDL/DML → joins …*), and the lessons had none of it: the engine refused it —
 * `assertReadOnly` rejects any statement starting with INSERT, UPDATE, DELETE or CREATE. Whether
 * it belongs in **v0.1** is contested between two documents; see
 * `docs/validation/25-sql-changing-data-2026-12-06.md` §1. The refusal was right for the reason
 * it gave: `staffing-v2` is generated deterministically and every answer key in
 * the SQL lessons is measured against it, so one stray UPDATE would silently invalidate the
 * rest of a learner's session.
 *
 * So the rule is kept and a second, deliberately writable dataset is added beside it. The
 * protection is structural rather than trusted:
 *
 * 1. Writes are permitted **only** when the active dataset is `scratch-v1`.
 * 2. A statement against it runs with `search_path = scratch` — `public` is **not** on the
 *    path, so `employees`, `departments` and `budgets` do not resolve at all. An `update
 *    employees …` typed here earns PostgreSQL's own *relation "employees" does not exist*.
 * 3. A statement that names any schema explicitly is refused, so `public.employees` cannot
 *    get around point 2. That check is `assertScratchSafe` below.
 *
 * **Why eight rows.** Small enough to hold in your head and to print whole in a lesson, which
 * is what makes a change visible: a learner who updates one row can see which one. Three
 * cohorts of uneven size, two mentors, and three rows whose `mentor` is NULL — because the
 * first thing an UPDATE exercise has to be able to say is *change only the ones that have
 * none*, and that needs rows that have none.
 *
 * Every row is written out literally rather than generated. `dataset.ts` computes 22,685 rows
 * from their ids because no human can check 22,685 rows; the opposite argument applies to
 * eight.
 */

export const SCRATCH_DATASET_ID = 'scratch-v1';
export const SCRATCH_SCHEMA = 'scratch';
export const SCRATCH_SEED_VERSION = 'scratch-v1.seed.1';

/** Rows the table starts with, and returns to after every exercise check. */
export const SCRATCH_SIGNUP_ROWS = 8;

export const SCRATCH_SCHEMA_SQL = `
create schema if not exists scratch;
create table scratch.signups (
  id        integer primary key,
  name      text    not null,
  cohort    text    not null,
  joined_on date    not null,
  mentor    text
);
`;

export const SCRATCH_SEED_SQL = `
insert into scratch.signups (id, name, cohort, joined_on, mentor) values
  (1, 'Asha Anand',      '2026-A', date '2026-01-12', 'Meera Iyer'),
  (2, 'Brian Baptiste',  '2026-A', date '2026-01-12', 'Meera Iyer'),
  (3, 'Chitra Chen',     '2026-A', date '2026-02-03', null),
  (4, 'Daniel Dlamini',  '2026-B', date '2026-03-09', 'Hari Rao'),
  (5, 'Esha Edwards',    '2026-B', date '2026-03-09', null),
  (6, 'Farid Ferreira',  '2026-B', date '2026-04-01', 'Hari Rao'),
  (7, 'Gita Gupta',      '2026-C', date '2026-05-18', null),
  (8, 'Hari Haddad',     '2026-C', date '2026-05-18', 'Meera Iyer');
`;

/** What the manifest claims. Counted after seeding, never assumed — see `DatasetIntegrity`. */
export const SCRATCH_COUNTS: ReadonlyArray<{ table: string; rows: number }> = [
  { table: 'scratch.signups', rows: SCRATCH_SIGNUP_ROWS },
];

/** The schema a learner reads in the explorer while a write lesson is open. */
export const SCRATCH_TABLES: ReadonlyArray<{
  readonly name: string;
  readonly columns: ReadonlyArray<{
    readonly name: string;
    readonly type: string;
    readonly note?: string;
  }>;
}> = [
  {
    name: 'signups',
    columns: [
      { name: 'id', type: 'integer', note: 'Primary key. You supply it; reusing one is refused.' },
      { name: 'name', type: 'text', note: 'NOT NULL. An insert that omits it is refused.' },
      { name: 'cohort', type: 'text', note: "NOT NULL. Three of them: 2026-A, 2026-B, 2026-C." },
      { name: 'joined_on', type: 'date', note: 'NOT NULL.' },
      { name: 'mentor', type: 'text, nullable', note: 'NULL means nobody is assigned yet. Three rows are.' },
    ],
  },
];

/**
 * Statements refused even in the writable dataset, and why each one.
 *
 * This is not a security boundary — there is no server, no other user and no secret here, and
 * saying otherwise would be the kind of claim this product exists not to make. It is a
 * correctness boundary with two jobs: keep the lesson dataset exactly as every answer key
 * measured it, and keep the engine in a state the next statement can rely on.
 *
 * `qualified` is the one that does the first job. `search_path = scratch` already hides the
 * lesson tables, and a schema-qualified name is the only way round it.
 */
const SCRATCH_REFUSALS: ReadonlyArray<{
  readonly test: (head: string, sql: string) => boolean;
  readonly reason: string;
  readonly remedy: string;
}> = [
  {
    test: (_head, sql) => /\b(public|library|pg_catalog|information_schema)\s*\./i.test(sql),
    reason: 'This statement names another schema.',
    remedy:
      'The writable workspace is the `scratch` schema and nothing else. The lesson tables — ' +
      'employees, departments and budgets — are read-only for every learner, because every ' +
      "answer key in this studio was measured against them. Drop the schema name: `signups` " +
      'already resolves here.',
  },
  {
    test: (head) =>
      ['begin', 'start', 'commit', 'rollback', 'savepoint', 'release', 'set', 'reset', 'discard'].includes(
        head,
      ),
    reason: 'This statement controls the transaction or the session, rather than the data.',
    remedy:
      'Odyssey runs one statement at a time and owns the session settings, so there is no ' +
      'transaction here for you to open or undo. Transactions are a later lesson, and this ' +
      'workspace is not pretending to teach them yet.',
  },
  {
    test: (head) =>
      ['grant', 'revoke', 'copy', 'vacuum', 'reindex', 'cluster', 'listen', 'notify', 'do', 'call', 'import', 'security'].includes(
        head,
      ),
    reason: 'This statement is outside what the workspace runs.',
    remedy:
      'Permissions, bulk loading, maintenance and procedural blocks all need a server, a ' +
      'filesystem or a role system, and none of those exists in a browser. The workspace runs ' +
      'the statements the lesson teaches: SELECT, CREATE TABLE, INSERT, UPDATE and DELETE.',
  },
  {
    test: (head, sql) => head === 'drop' && /\bdrop\s+schema\b/i.test(sql),
    reason: 'This statement would drop the workspace schema itself.',
    remedy:
      'Dropping `scratch` would take the table the lesson checks against with it. Drop a ' +
      'table if you want to start over — `drop table …` is allowed — or press Check, which ' +
      'rebuilds the workspace from its eight starting rows.',
  },
];

/** What `assertScratchSafe` found, or `null` when the statement may run. */
export interface ScratchRefusal {
  readonly reason: string;
  readonly remedy: string;
}

/**
 * Decide whether a statement may run against the writable dataset.
 *
 * Returns the refusal rather than throwing, so the engine owns how a refusal reaches the
 * learner and this module stays free of the fault type.
 */
export function assertScratchSafe(sql: string): ScratchRefusal | null {
  const head = sql.toLowerCase().split(/[\s(;]/)[0] ?? '';
  for (const rule of SCRATCH_REFUSALS) {
    if (rule.test(head, sql)) return { reason: rule.reason, remedy: rule.remedy };
  }
  return null;
}

/** Statement heads that change data or schema rather than reading it. */
const MUTATING = new Set(['insert', 'update', 'delete', 'merge', 'truncate', 'create', 'alter', 'drop']);

/** True when a statement changes something, which is what decides whether a plan may be asked for. */
export function isMutating(sql: string): boolean {
  const head = sql.toLowerCase().split(/[\s(;]/)[0] ?? '';
  return MUTATING.has(head);
}
