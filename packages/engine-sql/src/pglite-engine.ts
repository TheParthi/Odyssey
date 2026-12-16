import type { Envelope, Refusal, Step, Tagged } from '@odyssey/contracts';
import { derived, reconcile } from '@odyssey/provenance';
import { mintReal } from '@odyssey/provenance/mint';
import type { SqlEngine, SqlExecution, SqlProgram, SqlRelation, SqlStageState } from './program.js';
import { decompose, normaliseSql, stageLadder } from './decompose.js';
import { describeNode, parsePlan, planDigest, type PlanNode } from './plan.js';
import {
  DOCUMENTED_COUNTS,
  SCHEMA_SQL,
  SEED_SQL,
  SEED_VERSION,
  type DatasetIntegrity,
} from './dataset.js';
import {
  SCRATCH_COUNTS,
  SCRATCH_DATASET_ID,
  SCRATCH_SCHEMA,
  SCRATCH_SCHEMA_SQL,
  SCRATCH_SEED_SQL,
  SCRATCH_SEED_VERSION,
  assertScratchSafe,
  isMutating,
} from './scratch.js';
import {
  LIBRARY_COUNTS,
  LIBRARY_DATASET_ID,
  LIBRARY_SCHEMA,
  LIBRARY_SCHEMA_SQL,
  LIBRARY_SEED_SQL,
  LIBRARY_SEED_VERSION,
} from './library.js';
import { traceQuery, type LogicalTrace } from './logical-trace.js';
import { walkQuery, type WalkPart } from './walk.js';
import { assertLabSafe, problemDatasets } from './problems/datasets.js';
import { SQL_PROBLEMS } from './problems/registry.js';

/** What every query result carries besides its rows. */
interface QueryFields {
  fields: ReadonlyArray<{ name: string; dataTypeID?: number }>;
  /**
   * How many rows the statement changed, as PostgreSQL reported it. Present for INSERT,
   * UPDATE and DELETE, absent for a SELECT — which is why it is optional here rather than
   * defaulted to zero. A statement that changed nothing and a statement that cannot change
   * anything are different facts, and the interface says which one it has.
   */
  affectedRows?: number;
}

/**
 * The subset of PGlite this adapter uses.
 *
 * Narrowing it to four members is what lets the SAME adapter run against a real `PGlite`
 * instance in Node (integration tests) and a real `PGliteWorker` in the browser. Neither is a
 * mock: both are PostgreSQL. The tests that claim to verify real SQL execution use this
 * interface with a real engine behind it, never a stub.
 */
export interface PGliteLike {
  query(sql: string, params?: ReadonlyArray<unknown>, options?: { rowMode?: 'object' }): Promise<
    QueryFields & { rows: ReadonlyArray<Record<string, unknown>> }
  >;
  /**
   * `rowMode: 'array'` returns each row as an array in column order. The learner's own query
   * runs that way, because an object keyed by column name keeps only the LAST of two columns
   * with the same name — `select e.name, m.name` would show the manager's name twice. Measured
   * on PGlite 0.6.1; the regression test is in `pglite-engine.integration.test.ts`.
   */
  query(sql: string, params: ReadonlyArray<unknown>, options: { rowMode: 'array' }): Promise<
    QueryFields & { rows: ReadonlyArray<ReadonlyArray<unknown>> }
  >;
  exec(sql: string): Promise<unknown>;
  close(): Promise<void>;
  waitReady?: Promise<unknown>;
}

export const PGLITE_VERSION = '0.6.1';
export const ENGINE_TAG = `pglite@${PGLITE_VERSION}`;

/** A fault PostgreSQL reported about the learner's SQL. Not a product error. */
export class SqlFault extends Error {
  readonly offset: number | undefined;
  readonly remedy: string | undefined;
  /** True only when `message` is PostgreSQL's own. Odyssey's refusals and stops leave it false. */
  readonly fromDatabase: boolean;
  constructor(message: string, offset?: number, remedy?: string, fromDatabase = false) {
    super(message);
    this.name = 'SqlFault';
    this.offset = offset;
    this.remedy = remedy;
    this.fromDatabase = fromDatabase;
  }
}

/** Raised when the engine has been disposed, so a stale caller cannot read dead state. */
export class EngineDisposed extends Error {
  constructor() {
    super('The SQL engine was shut down. Start it again to run queries.');
    this.name = 'EngineDisposed';
  }
}

/**
 * Statements that change data or schema. Everything NOT on this list is handed to
 * PostgreSQL, which is better at explaining a typo than we are: `SELCT 1` should earn
 * PostgreSQL's own `syntax error at or near "selct"`, not a lecture from Odyssey.
 *
 * Blocking writes is a correctness requirement, not a security one: the dataset is generated
 * deterministically and the lessons' answer keys are computed against it, so a stray UPDATE
 * would silently invalidate every later exercise in the session.
 */
const WRITE_KEYWORDS = new Set([
  'insert', 'update', 'delete', 'merge', 'truncate', 'drop', 'create', 'alter',
  'grant', 'revoke', 'copy', 'vacuum', 'reindex', 'cluster', 'comment', 'lock',
  'begin', 'commit', 'rollback', 'savepoint', 'set', 'reset', 'call', 'do',
  'listen', 'notify', 'prepare', 'execute', 'deallocate', 'discard', 'refresh',
  'import', 'security',
]);

function assertReadOnly(sql: string): void {
  const head = normaliseSql(sql).toLowerCase().split(/[\s(;]/)[0] ?? '';
  if (WRITE_KEYWORDS.has(head)) {
    throw new SqlFault(
      `Odyssey runs read statements only, and this one starts with "${head.toUpperCase()}".`,
      undefined,
      'The lessons are built around reading data, and the dataset has to stay identical for ' +
        'every learner so the answer keys mean something. Start your statement with SELECT.',
    );
  }
}

/**
 * Parsers to pass to `PGlite.create({ parsers })` wherever Odyssey creates a database.
 *
 * By default PGlite turns date and time values into JavaScript Dates. A `timestamp` (no time
 * zone) is then read in the computer's own time zone, so on a machine in India
 * '2020-12-30 00:00:00' came back as 29 December. Keeping PostgreSQL's own text for these types
 * shows exactly what the database holds: '2020-12-30', '2020-12-30 15:16:17', and for
 * timestamptz the instant in the session's time zone (UTC).
 */
export const PGLITE_PARSERS: Readonly<Record<number, (value: string) => string>> = {
  1082: (v) => v, // date
  1114: (v) => v, // timestamp
  1184: (v) => v, // timestamptz
};

function toCell(v: unknown): string | number | boolean | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return v;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'bigint') return Number(v);
  return JSON.stringify(v);
}

export function relationFrom(result: {
  rows: ReadonlyArray<Record<string, unknown> | ReadonlyArray<unknown>>;
  fields: ReadonlyArray<{ name: string }>;
}): SqlRelation {
  const columns = result.fields.map((f) => f.name);
  return {
    columns,
    rows: result.rows.map((row) =>
      Array.isArray(row)
        ? columns.map((_, i) => toCell((row as ReadonlyArray<unknown>)[i]))
        : columns.map((c) => toCell((row as Record<string, unknown>)[c])),
    ),
  };
}

/** PostgreSQL error objects carry `position` as a 1-based character offset, as a string. */
function asFault(err: unknown): SqlFault {
  if (err instanceof SqlFault) return err;
  const e = err as { message?: unknown; position?: unknown; hint?: unknown; detail?: unknown; code?: unknown };
  const message = typeof e.message === 'string' ? e.message : String(err);
  const pos = typeof e.position === 'string' ? Number.parseInt(e.position, 10) : Number.NaN;
  const hint = typeof e.hint === 'string' ? e.hint : typeof e.detail === 'string' ? e.detail : undefined;
  return new SqlFault(
    message,
    Number.isFinite(pos) && pos > 0 ? pos - 1 : undefined,
    hint,
    // PostgreSQL stamps every error it raises with a five-character SQLSTATE code.
    typeof e.code === 'string' && /^[0-9A-Z]{5}$/.test(e.code),
  );
}

export interface PGliteEngineOptions {
  readonly datasetId: string;
  readonly datasetHash: string;
  readonly contentVersion: string;
}

/**
 * A dataset the engine can seed BESIDE its primary one, in its own PostgreSQL schema.
 *
 * `prepare` still refuses to swap the primary dataset inside a live engine — that rule has not
 * moved. What is new is that a caller may ask for an auxiliary dataset by name, and queries
 * naming it run with that schema first on the search path and are stamped with its id and
 * hash in their envelope. Nothing is shared with the primary dataset but the process.
 *
 * The list is closed, here, in engine code. A caller cannot name a schema of its own.
 */
interface AuxDataset {
  readonly schema: string;
  readonly ddl: string;
  readonly seed: string;
  readonly seedVersion: string;
  readonly counts: ReadonlyArray<{ table: string; rows: number }>;
  /**
   * What `search_path` is set to while a statement runs against this dataset.
   *
   * The library dataset keeps `public` on the path because its project queries read nothing
   * from it but lose nothing by resolving a function there. The writable dataset deliberately
   * does NOT: with `public` off the path, the lesson tables do not resolve at all, so no
   * statement typed in a write lesson can reach them. That is the whole protection, and it is
   * structural rather than a promise.
   */
  readonly searchPath: string;
  /** True for a dataset where a learner may change data. See `scratch.ts` and `problems/datasets.ts`. */
  readonly writable?: boolean;
  /** Set for a problem's datasets: its writes are checked by the lab's rules, not the scratch ones. */
  readonly problemId?: string;
}

const AUX_DATASETS: ReadonlyMap<string, AuxDataset> = new Map<string, AuxDataset>([
  [
    LIBRARY_DATASET_ID,
    {
      schema: LIBRARY_SCHEMA,
      ddl: LIBRARY_SCHEMA_SQL,
      seed: LIBRARY_SEED_SQL,
      seedVersion: LIBRARY_SEED_VERSION,
      counts: LIBRARY_COUNTS,
      searchPath: `${LIBRARY_SCHEMA}, public`,
    },
  ],
  [
    SCRATCH_DATASET_ID,
    {
      schema: SCRATCH_SCHEMA,
      ddl: SCRATCH_SCHEMA_SQL,
      seed: SCRATCH_SEED_SQL,
      seedVersion: SCRATCH_SEED_VERSION,
      counts: SCRATCH_COUNTS,
      // `public` is absent on purpose. See `searchPath` above.
      searchPath: SCRATCH_SCHEMA,
      writable: true,
    },
  ],
  // Every problem's case datasets and its lab — built from the problem definitions, still a
  // closed list: an id that no problem defines is refused by `prepare` like any other.
  ...SQL_PROBLEMS.flatMap((p) =>
    problemDatasets(p).map(
      (d) =>
        [
          d.id,
          {
            schema: d.schema,
            ddl: d.ddl,
            seed: d.seed,
            seedVersion: d.seedVersion,
            counts: d.counts,
            searchPath: d.searchPath,
            writable: d.writable,
            problemId: d.problemId,
          },
        ] satisfies [string, AuxDataset],
    ),
  ),
]);

export const AUXILIARY_DATASET_IDS: ReadonlyArray<string> = [...AUX_DATASETS.keys()];

/** A data-changing statement to check, and the query that reads the state it leaves. */
export interface ChangeRequest {
  readonly sql: string;
  /** A `sqlp-work:` dataset — a private writable copy of one case. */
  readonly datasetId: string;
  readonly stateQuery: string;
}

/** What PostgreSQL did: the state before and after, its own affected-row count, any RETURNING rows. */
export interface ChangeOutcome {
  readonly affectedRows: number | null;
  readonly before: SqlRelation;
  readonly after: SqlRelation;
  readonly returned: SqlRelation;
}

export class PGliteSqlEngine implements SqlEngine {
  readonly id = ENGINE_TAG;
  readonly domain = 'sql';
  /** This engine may mint `real` and may reason to `derived`. It never emits `modelled`. */
  readonly ownedProvenance = ['real', 'derived'] as const;

  #db: PGliteLike | null;
  #prepared = new Set<string>();
  #integrity: ReadonlyArray<DatasetIntegrity> = [];
  #serverVersion: string | null = null;
  /**
   * True once a statement has changed the writable dataset since it was last seeded.
   *
   * The envelope names a dataset hash, and that hash is a claim: *this result came from that
   * data*. After a learner's INSERT it is no longer the seeded data, so the envelope says so
   * instead of quietly naming a seed the rows no longer match.
   */
  #scratchModified = false;
  /** Writable datasets changed since their last seed, by id. Generalises `#scratchModified`. */
  #modified = new Set<string>();
  /** Serialises every engine operation. PGlite is one connection; two overlapping
   *  statements would interleave results and could attribute rows to the wrong query. */
  #queue: Promise<unknown> = Promise.resolve();
  readonly #options: PGliteEngineOptions;

  constructor(db: PGliteLike, options: PGliteEngineOptions) {
    this.#db = db;
    this.#options = options;
  }

  get integrity(): ReadonlyArray<DatasetIntegrity> {
    return this.#integrity;
  }
  get serverVersion(): string | null {
    return this.#serverVersion;
  }
  get disposed(): boolean {
    return this.#db === null;
  }

  #live(): PGliteLike {
    if (this.#db === null) throw new EngineDisposed();
    return this.#db;
  }

  /** Run `fn` with exclusive access, in call order. */
  #serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.#queue.then(fn, fn);
    // Keep the chain alive after a rejection so one failed query cannot wedge the session.
    this.#queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  /**
   * Create the schema and seed the data, once per dataset per engine instance.
   *
   * Idempotent by the `#prepared` set AND serialised by the queue, so two components calling
   * `prepare()` in the same tick cannot both seed and produce doubled rows.
   */
  async prepare(program: SqlProgram): Promise<void> {
    await this.#serial(async () => {
      const db = this.#live();
      if (this.#prepared.has(program.datasetId)) return;

      const aux = AUX_DATASETS.get(program.datasetId);
      if (aux === undefined && program.datasetId !== this.#options.datasetId) {
        throw new Error(
          `This engine holds dataset "${this.#options.datasetId}" and was asked for ` +
            `"${program.datasetId}". Odyssey does not swap datasets inside a live engine.`,
        );
      }

      const version = await db.query('select version() as v');
      const v = version.rows[0]?.['v'];
      this.#serverVersion = typeof v === 'string' ? v : null;

      const ddl = aux === undefined ? SCHEMA_SQL : aux.ddl;
      const seed = aux === undefined ? SEED_SQL : aux.seed;
      const counts = aux === undefined ? DOCUMENTED_COUNTS : aux.counts;

      await db.exec(ddl);
      await db.exec(seed);

      // Counted, not assumed, for the auxiliary dataset too: the same S22/A1 discipline. An
      // auxiliary dataset's integrity is appended rather than replacing the primary's, so a
      // session that seeded both reports on both.
      const integrity: DatasetIntegrity[] = [...this.#integrity];
      for (const { table, rows } of counts) {
        const r = await db.query(`select count(*)::int as n from ${table}`);
        const counted = Number(r.rows[0]?.['n'] ?? -1);
        integrity.push({ table, documented: rows, counted, agrees: counted === rows });
      }
      this.#integrity = integrity;
      this.#prepared.add(program.datasetId);
    });
  }

  async #count(sql: string): Promise<number | null> {
    try {
      const r = await this.#live().query(sql);
      const first = r.rows[0];
      if (first === undefined) return null;
      const value = Object.values(first)[0];
      const n = Number(value);
      return Number.isFinite(n) ? n : null;
    } catch {
      // A stage sub-query that will not run is a stage we cannot measure. That is a
      // refusal, not an error to surface — the learner's own query may still be fine.
      return null;
    }
  }

  async execute(program: SqlProgram): Promise<SqlExecution> {
    await this.prepare(program);
    return this.#serial(() => this.#executeNow(program));
  }

  async #executeNow(program: SqlProgram): Promise<SqlExecution> {
    const db = this.#live();
    const aux = AUX_DATASETS.get(program.datasetId);
    // Set by the engine, never by the learner: `assertReadOnly` refuses a learner statement
    // that starts with SET, and this is the engine putting the asked-for dataset in scope.
    // Reset in the `finally` below so a later query against the primary dataset cannot
    // accidentally resolve an unqualified table name to the auxiliary schema.
    if (aux !== undefined) await db.exec(`set search_path = ${aux.searchPath}`);
    try {
      return await this.#executeIn(program, aux);
    } finally {
      if (aux !== undefined) await db.exec('set search_path = public');
    }
  }

  async #executeIn(program: SqlProgram, aux: AuxDataset | undefined): Promise<SqlExecution> {
    const db = this.#live();
    const sql = normaliseSql(program.sql);
    if (sql.length === 0) {
      throw new SqlFault('There is no SQL to run yet.', undefined, 'Write a SELECT statement.');
    }
    // Two different rules, and which one applies is decided by the dataset rather than by the
    // statement. Everything but `scratch-v1` is read-only for the reason `assertReadOnly`
    // states; `scratch-v1` permits writes with the narrower refusals in `scratch.ts`.
    if (aux?.writable === true) {
      const refusal = aux.problemId === undefined ? assertScratchSafe(sql) : assertLabSafe(sql);
      if (refusal !== null) throw new SqlFault(refusal.reason, undefined, refusal.remedy);
    } else {
      assertReadOnly(sql);
    }

    const executedAt = new Date().toISOString();
    const started = performance.now();
    let raw;
    try {
      raw = await db.query(sql, [], { rowMode: 'array' });
    } catch (err) {
      throw asFault(err);
    }
    const queryMs = performance.now() - started;
    const output = relationFrom(raw);
    // PostgreSQL's own count of what the statement changed, carried through rather than
    // inferred from the rows that came back: an UPDATE without RETURNING changes rows and
    // returns none, and those two numbers must not be confused with each other.
    //
    // Decided by the statement, not by the driver: PGlite reports `affectedRows: 0` for a
    // SELECT too, and "0 rows changed" under every query a learner ever ran would be a false
    // statement about what a read did. Measured, by `scratch.integration.test.ts`.
    const changes = isMutating(sql);
    const affectedRows = changes && typeof raw.affectedRows === 'number' ? raw.affectedRows : null;
    const mutating = aux?.writable === true && changes;
    if (mutating) {
      this.#modified.add(program.datasetId);
      if (aux?.problemId === undefined) this.#scratchModified = true;
    }

    // --- The engine's own account of the run. A second execution: see planFromSeparateRun.
    let planNodes: ReadonlyArray<PlanNode> = [];
    let planExecutionMs: number | null = null;
    let planningMs: number | null = null;
    let enginePlan: Tagged<unknown> | undefined;
    let planRan = false;
    if (/^(select|with|table|values)\b/i.test(sql)) {
      try {
        const p = await db.query(`explain (analyze, verbose, buffers, format json) ${sql}`);
        const queryPlan = p.rows[0]?.['QUERY PLAN'];
        const parsed = parsePlan(typeof queryPlan === 'string' ? JSON.parse(queryPlan) : queryPlan);
        planNodes = parsed.nodes;
        planExecutionMs = parsed.executionMs;
        planningMs = parsed.planningMs;
        enginePlan = mintReal(queryPlan, ENGINE_TAG, executedAt);
        planRan = true;
      } catch {
        // No plan is a limitation to show, not a stage to invent.
        planNodes = [];
      }
    }

    // --- Stage reconciliation. S4's rule, unchanged: a stage is shown only when a plan node
    //     reports its exact row count.
    const steps: Step<SqlStageState>[] = [];
    const refusals: Refusal[] = [];
    let timelineLimitation: string | null = null;

    const clauses = mutating ? null : decompose(sql);
    if (mutating) {
      timelineLimitation =
        'This statement changed data, so there is no stage ladder and no plan below. Asking ' +
        'PostgreSQL for an EXPLAIN ANALYZE of it would have run it a second time — inserting ' +
        'the rows twice — and Odyssey will not do that behind your back. What you have instead ' +
        'is the engine’s own count of the rows it changed.';
    } else if (clauses === null) {
      timelineLimitation =
        'Odyssey could not split this statement into stages it knows how to measure, so the ' +
        'timeline below shows only the result. The plan above is still the engine’s own.';
    } else {
      for (const stage of stageLadder(clauses)) {
        const index = steps.length;
        const stageRows = await this.#count(stage.countSql);
        if (stageRows === null) {
          refusals.push({
            step: index,
            label: stage.label,
            reason:
              `Odyssey could not measure the ${stage.label} stage on its own, so it will not ` +
              `claim a row count for it.`,
          });
          continue;
        }
        const outcome = reconcile({ stageLabel: stage.label, stageRows, planNodes });
        if (outcome.decision === 'refuse') {
          refusals.push({ step: index, label: stage.label, reason: outcome.reason });
          continue;
        }
        const match = planNodes.find((n) => n.actualRows === stageRows);
        steps.push({
          index,
          label: stage.label,
          state: derived(
            {
              description:
                match === undefined
                  ? `${stage.label} produced ${stageRows.toLocaleString()} rows.`
                  : `${stage.label} produced ${stageRows.toLocaleString()} rows, matching ` +
                    `${describeNode(match)} in the engine’s plan.`,
            },
            `the ${stage.label} stage of your query`,
            match === undefined ? undefined : `${describeNode(match)}: ${String(match.actualRows)}`,
          ),
          rowsOut: outcome.rows,
        });
      }
    }

    // The result row count is not derived from anything: the engine handed us these rows.
    const returned = `${output.rows.length.toLocaleString()} ${
      output.rows.length === 1 ? 'row' : 'rows'
    } returned in ${queryMs.toFixed(1)} ms.`;
    // A statement that changed rows says so, and says it separately from what it returned.
    // `insert … returning` does both; a bare `insert` changes three rows and returns none,
    // and "0 rows returned" on its own would read as "nothing happened".
    const changed =
      affectedRows === null
        ? returned
        : `${affectedRows.toLocaleString()} ${affectedRows === 1 ? 'row' : 'rows'} changed. ${returned}`;

    steps.push({
      index: steps.length,
      label: 'RESULT',
      state: mintReal(
        {
          description: changed,
          sample: { columns: output.columns, rows: output.rows.slice(0, 5) },
        },
        ENGINE_TAG,
        executedAt,
      ),
      rowsOut: mintReal(output.rows.length, ENGINE_TAG, executedAt),
    });

    const envelope: Envelope = {
      engineTag: ENGINE_TAG,
      engineVersion: PGLITE_VERSION,
      serverVersion: this.#serverVersion,
      datasetId: program.datasetId,
      datasetHash:
        aux === undefined
          ? `${this.#options.datasetHash}+${SEED_VERSION}`
          : `${program.datasetId}+${aux.seedVersion}${
              aux.writable === true && this.#modified.has(program.datasetId) ? '+modified-since-seed' : ''
            }`,
      contentVersion: this.#options.contentVersion,
      executedAt,
      planDigest: planNodes.length === 0 ? null : planDigest(planNodes),
      refusalCount: refusals.length,
    };

    return {
      output: mintReal(output, ENGINE_TAG, executedAt),
      timeline: { steps, reversible: true },
      ...(enginePlan === undefined ? {} : { enginePlan }),
      refusals,
      planNodes,
      timelineLimitation,
      envelope,
      metrics: { queryMs, planExecutionMs, planningMs, planFromSeparateRun: planRan, affectedRows },
    };
  }

  /**
   * Put the writable workspace back to its eight starting rows.
   *
   * Checking a write exercise needs a known starting state, which is the one thing a workspace
   * a learner has been changing does not have. So a check resets first, runs the reference
   * statement, reads the result, resets again and runs the learner's — and the lesson says
   * that out loud rather than letting their own experiments vanish unexplained.
   *
   * It drops and rebuilds the schema rather than deleting rows, because a learner who created
   * their own table during the lesson leaves it behind otherwise, and the next check would run
   * against a state no answer key was measured on.
   */
  async resetScratch(): Promise<void> {
    await this.resetDataset(SCRATCH_DATASET_ID);
    this.#scratchModified = false;
  }

  /**
   * Rebuild a writable dataset — the scratch workspace or a problem's lab — from its seed.
   * Refused for a read-only dataset, which nothing can have changed.
   */
  async resetDataset(datasetId: string): Promise<void> {
    const aux = AUX_DATASETS.get(datasetId);
    if (aux?.writable !== true) throw new Error(`Dataset "${datasetId}" is read-only; there is nothing to reset.`);
    // Never seeded yet: seeding IS the reset, and `prepare` records the integrity counts.
    // Checked outside the queue because `prepare` takes the queue itself.
    if (!this.#prepared.has(datasetId)) {
      await this.prepare({ sql: 'select 1', datasetId });
      return;
    }
    await this.#serial(async () => {
      const db = this.#live();
      await db.exec(`drop schema if exists ${aux.schema} cascade`);
      await db.exec(aux.ddl);
      await db.exec(aux.seed);
      this.#modified.delete(datasetId);
    });
  }

  /**
   * Check a data-changing statement against one case of a data-changing problem.
   *
   * Everything happens inside ONE turn of the queue, so nothing else can run in between:
   * rebuild the case's private writable copy from its seed, read the state, run the statement,
   * take PostgreSQL's affected-row count, read the state again, and rebuild the copy once more
   * — in a `finally`, so a statement that fails (a constraint, a typo) leaves nothing behind
   * either. The reference state and every other dataset are never touched.
   */
  async checkChange(request: ChangeRequest): Promise<ChangeOutcome> {
    const aux = AUX_DATASETS.get(request.datasetId);
    if (aux?.writable !== true || aux.problemId === undefined || !request.datasetId.startsWith('sqlp-work:')) {
      throw new Error(`Dataset "${request.datasetId}" is not a data-changing problem's working copy.`);
    }
    const sql = normaliseSql(request.sql);
    if (sql.length === 0) throw new SqlFault('There is no SQL to run yet.', undefined, 'Write an INSERT, UPDATE or DELETE statement.');
    const refusal = assertLabSafe(sql);
    if (refusal !== null) throw new SqlFault(refusal.reason, undefined, refusal.remedy);
    const stateQuery = normaliseSql(request.stateQuery);
    assertReadOnly(stateQuery);
    await this.prepare({ sql: 'select 1', datasetId: request.datasetId });
    return this.#serial(async () => {
      const db = this.#live();
      const rebuild = async () => {
        await db.exec(`drop schema if exists ${aux.schema} cascade`);
        await db.exec(aux.ddl);
        await db.exec(aux.seed);
      };
      const read = async () => relationFrom(await db.query(stateQuery, [], { rowMode: 'array' }));
      await rebuild();
      await db.exec(`set search_path = ${aux.searchPath}`);
      try {
        const before = await read();
        let raw;
        try {
          raw = await db.query(sql, [], { rowMode: 'array' });
        } catch (err) {
          throw asFault(err);
        }
        const affectedRows = isMutating(sql) && typeof raw.affectedRows === 'number' ? raw.affectedRows : null;
        const returned = relationFrom(raw);
        const after = await read();
        return { affectedRows, before, after, returned };
      } finally {
        await db.exec('set search_path = public');
        await rebuild();
        this.#modified.delete(request.datasetId);
      }
    });
  }

  /**
   * The logical-processing trace of a read query, from PostgreSQL's own answers to a series of
   * questions about it (`logical-trace.ts`). Read statements only, on any dataset.
   */
  async trace(program: SqlProgram): Promise<LogicalTrace> {
    await this.prepare(program);
    const sql = normaliseSql(program.sql);
    assertReadOnly(sql);
    return this.#serial(async () => {
      const db = this.#live();
      const aux = AUX_DATASETS.get(program.datasetId);
      if (aux !== undefined) await db.exec(`set search_path = ${aux.searchPath}`);
      try {
        return await traceQuery(sql, async (q) => {
          const r = await db.query(q, [], { rowMode: 'array' });
          return relationFrom(r);
        });
      } finally {
        if (aux !== undefined) await db.exec('set search_path = public');
      }
    });
  }

  /**
   * The query opened part by part (`walk.ts`). The learner's text is checked as a read first; the
   * temporary tables the walk keeps between parts are its own, and are dropped before it returns.
   */
  async walk(program: SqlProgram): Promise<ReadonlyArray<WalkPart>> {
    await this.prepare(program);
    assertReadOnly(normaliseSql(program.sql));
    return this.#serial(async () => {
      const db = this.#live();
      const aux = AUX_DATASETS.get(program.datasetId);
      if (aux !== undefined) await db.exec(`set search_path = ${aux.searchPath}`);
      try {
        return await walkQuery(program.sql, { query: async (q) => relationFrom(await db.query(q, [], { rowMode: 'array' })), exec: (q) => db.exec(q) });
      } finally {
        if (aux !== undefined) await db.exec('set search_path = public');
      }
    });
  }

  /**
   * Shut the engine down and release the WASM instance.
   *
   * KNOWN LIMITATION, not papered over: PGlite 0.6.1 exposes no way to cancel a statement
   * that is already running. Disposal is therefore the only way to stop a long query, and it
   * ends the session — the next run starts a fresh engine and re-seeds. The UI says this
   * rather than offering a Cancel button that silently does nothing.
   */
  async dispose(): Promise<void> {
    const db = this.#db;
    this.#db = null;
    this.#prepared.clear();
    if (db !== null) await db.close();
  }
}
