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

/**
 * The subset of PGlite this adapter uses.
 *
 * Narrowing it to four members is what lets the SAME adapter run against a real `PGlite`
 * instance in Node (integration tests) and a real `PGliteWorker` in the browser. Neither is a
 * mock: both are PostgreSQL. The tests that claim to verify real SQL execution use this
 * interface with a real engine behind it, never a stub.
 */
export interface PGliteLike {
  query(sql: string, params?: ReadonlyArray<unknown>): Promise<{
    rows: ReadonlyArray<Record<string, unknown>>;
    fields: ReadonlyArray<{ name: string; dataTypeID?: number }>;
  }>;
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
  constructor(message: string, offset?: number, remedy?: string) {
    super(message);
    this.name = 'SqlFault';
    this.offset = offset;
    this.remedy = remedy;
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

function toCell(v: unknown): string | number | boolean | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return v;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'bigint') return Number(v);
  return JSON.stringify(v);
}

function relationFrom(result: {
  rows: ReadonlyArray<Record<string, unknown>>;
  fields: ReadonlyArray<{ name: string }>;
}): SqlRelation {
  const columns = result.fields.map((f) => f.name);
  return {
    columns,
    rows: result.rows.map((row) => columns.map((c) => toCell(row[c]))),
  };
}

/** PostgreSQL error objects carry `position` as a 1-based character offset, as a string. */
function asFault(err: unknown): SqlFault {
  if (err instanceof SqlFault) return err;
  const e = err as { message?: unknown; position?: unknown; hint?: unknown; detail?: unknown };
  const message = typeof e.message === 'string' ? e.message : String(err);
  const pos = typeof e.position === 'string' ? Number.parseInt(e.position, 10) : Number.NaN;
  const hint = typeof e.hint === 'string' ? e.hint : typeof e.detail === 'string' ? e.detail : undefined;
  return new SqlFault(
    message,
    Number.isFinite(pos) && pos > 0 ? pos - 1 : undefined,
    hint,
  );
}

export interface PGliteEngineOptions {
  readonly datasetId: string;
  readonly datasetHash: string;
  readonly contentVersion: string;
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
      if (program.datasetId !== this.#options.datasetId) {
        throw new Error(
          `This engine holds dataset "${this.#options.datasetId}" and was asked for ` +
            `"${program.datasetId}". Odyssey does not swap datasets inside a live engine.`,
        );
      }
      const version = await db.query('select version() as v');
      const v = version.rows[0]?.['v'];
      this.#serverVersion = typeof v === 'string' ? v : null;

      await db.exec(SCHEMA_SQL);
      await db.exec(SEED_SQL);

      const integrity: DatasetIntegrity[] = [];
      for (const { table, rows } of DOCUMENTED_COUNTS) {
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
    const sql = normaliseSql(program.sql);
    if (sql.length === 0) {
      throw new SqlFault('There is no SQL to run yet.', undefined, 'Write a SELECT statement.');
    }
    assertReadOnly(sql);

    const executedAt = new Date().toISOString();
    const started = performance.now();
    let raw;
    try {
      raw = await db.query(sql);
    } catch (err) {
      throw asFault(err);
    }
    const queryMs = performance.now() - started;
    const output = relationFrom(raw);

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

    const clauses = decompose(sql);
    if (clauses === null) {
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
    steps.push({
      index: steps.length,
      label: 'RESULT',
      state: mintReal(
        {
          description: `${output.rows.length.toLocaleString()} ${
            output.rows.length === 1 ? 'row' : 'rows'
          } returned in ${queryMs.toFixed(1)} ms.`,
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
      datasetId: this.#options.datasetId,
      datasetHash: `${this.#options.datasetHash}+${SEED_VERSION}`,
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
      metrics: { queryMs, planExecutionMs, planningMs, planFromSeparateRun: planRan },
    };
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
