/**
 * How a problem becomes PostgreSQL schemas the engine can seed.
 *
 * Each case is its own schema (`p_<problem>_<case>`), read-only like every lesson dataset. Each
 * problem also has one writable lab schema (`pl_<problem>`), seeded from the sample case, where
 * a learner may change the data to run an experiment — and which a reset rebuilds from the seed.
 *
 * The search path while a statement runs is that schema ALONE. The lesson tables in `public` and
 * every other problem's tables do not resolve, so nothing typed in a problem can read or change
 * them by an unqualified name. A qualified name to another problem's schema is refused in the lab.
 */
import { caseDatasetId, caseSchema, caseSeed, labDatasetId, labSchema, schemaDdl, workDatasetId, workSchema, type SqlProblemDef } from './model.js';

export interface ProblemDatasetSpec {
  readonly id: string;
  readonly schema: string;
  readonly ddl: string;
  readonly seed: string;
  readonly seedVersion: string;
  readonly counts: ReadonlyArray<{ table: string; rows: number }>;
  readonly searchPath: string;
  readonly writable: boolean;
  readonly problemId: string;
}

/** The seed version a problem's datasets carry in the envelope: changes when its content does. */
export const PROBLEM_SEED_VERSION = 'sqlp.seed.1';

export function problemDatasets(p: SqlProblemDef): ProblemDatasetSpec[] {
  const ddl = schemaDdl(p.tables);
  const make = (id: string, schema: string, caseIndex: number, writable: boolean): ProblemDatasetSpec => {
    const c = p.cases[caseIndex];
    if (c === undefined) throw new Error(`Problem ${p.id} has no case ${String(caseIndex)}.`);
    return {
      id,
      schema,
      // Created and seeded with the schema alone on the path, then the path is put back, so an
      // unqualified CREATE TABLE in the problem's own DDL can only land in its own schema.
      ddl: `create schema if not exists ${schema};\nset search_path = ${schema};\n${ddl}\nset search_path = public;`,
      seed: `set search_path = ${schema};\n${caseSeed(p.tables, c)}\nset search_path = public;`,
      seedVersion: `${PROBLEM_SEED_VERSION}:${c.id}`,
      counts: p.tables.map((t) => ({ table: `${schema}.${t.name}`, rows: (c.rows[t.name] ?? []).length })),
      searchPath: schema,
      writable,
      problemId: p.id,
    };
  };
  return [
    ...p.cases.map((c, i) => make(caseDatasetId(p.id, c.id), caseSchema(p.id, c.id), i, false)),
    make(labDatasetId(p.id), labSchema(p.id), 0, true),
    // A data-changing problem checks every statement on a private copy of each case.
    ...(p.change === undefined ? [] : p.cases.map((c, i) => make(workDatasetId(p.id, c.id), workSchema(p.id, c.id), i, true))),
  ];
}

export interface LabRefusal {
  readonly reason: string;
  readonly remedy: string;
}

const SESSION = ['begin', 'start', 'commit', 'rollback', 'savepoint', 'release', 'set', 'reset', 'discard'];
const OUTSIDE = ['grant', 'revoke', 'copy', 'vacuum', 'reindex', 'cluster', 'listen', 'notify', 'do', 'call', 'import', 'security', 'prepare', 'execute', 'deallocate', 'lock'];

/** Decide whether a statement may run in a problem's writable lab. */
export function assertLabSafe(sql: string): LabRefusal | null {
  const head = sql.toLowerCase().split(/[\s(;]/)[0] ?? '';
  if (/\b(public|library|scratch|pg_catalog|information_schema|p[lw]?_[a-z0-9_]+)\s*\./i.test(sql)) {
    return {
      reason: 'This statement names a schema.',
      remedy: 'The lab holds this problem’s tables and nothing else, and they already resolve by their plain names. Drop the schema prefix.',
    };
  }
  if (SESSION.includes(head)) {
    return {
      reason: 'This statement controls the transaction or the session, rather than the data.',
      remedy: 'Odyssey runs one statement at a time and owns the session settings. Transactions are outside the first-release curriculum.',
    };
  }
  if (OUTSIDE.includes(head)) {
    return {
      reason: 'This statement is outside what the lab runs.',
      remedy: 'The lab runs SELECT, INSERT, UPDATE, DELETE and CREATE/DROP TABLE — the statements the curriculum teaches.',
    };
  }
  if (head === 'drop' && /\bdrop\s+schema\b/i.test(sql)) {
    return {
      reason: 'This statement would drop the lab itself.',
      remedy: 'Use “Reset data” to put the lab back to the sample case instead.',
    };
  }
  return null;
}
