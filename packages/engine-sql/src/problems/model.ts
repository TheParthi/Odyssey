/**
 * The SQL problem model (SQL brief §4, §5, §6, §10, §11, §12).
 *
 * A problem is data, not a page: the schema and every test case are structured values, so the
 * same definition generates the DDL and seed PostgreSQL runs, the tables the page shows before
 * the engine has started, and the documented row counts the engine checks after seeding.
 *
 * What a definition must never contain is a number nobody measured. `expected` is written down
 * so the page can show it without the engine, and `problems.integration.test.ts` runs the
 * reference query on a real PGlite for every case and fails if a single cell differs. The same
 * test runs every alternative, every debugging query and every experiment, so the claims the
 * page makes about them are claims PostgreSQL has confirmed.
 */

export type Cell = string | number | boolean | null;

export interface ColumnDef {
  readonly name: string;
  /** A PostgreSQL type, written as it appears in the DDL: `integer`, `text`, `date`, `numeric(8,2)`. */
  readonly type: string;
  readonly nullable?: boolean;
  readonly primaryKey?: boolean;
  /** `table.column` this column refers to. Becomes a REFERENCES clause and a drawn relationship. */
  readonly references?: string;
  /** What the column means, in a sentence. */
  readonly meaning: string;
}

export interface TableDef {
  readonly name: string;
  readonly meaning: string;
  readonly columns: ReadonlyArray<ColumnDef>;
}

/** One dataset the reference query is run against. The first case is the sample. */
export interface CaseDef {
  readonly id: string;
  readonly name: string;
  /** What this case tests, and why it is here. */
  readonly why: string;
  /** Rows per table, each row in the table's column order. A table absent here is empty. */
  readonly rows: Readonly<Record<string, ReadonlyArray<ReadonlyArray<Cell>>>>;
}

export interface Relation {
  readonly columns: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<ReadonlyArray<Cell>>;
}

/**
 * The global line-by-line standard, in the SQL brief's own six parts. Every meaningful line of
 * the reference query has one; the test checks that each line that is not pure punctuation is
 * covered and that no part is a token gesture.
 */
export interface SqlLineNote {
  /** 1-based line of `reference`. */
  readonly line: number;
  readonly what: string;
  readonly why: string;
  readonly how: string;
  readonly alternatives: string;
  readonly tradeoff: string;
  readonly when: string;
}

export interface AlternativeDef {
  readonly name: string;
  readonly sql: string;
  /**
   * `equivalent`: returns the same rows as the reference on every case — checked.
   * `differs`: returns different rows on the cases named in `differsOn` and the same on the
   * rest — also checked, because a lesson about why two queries differ is only honest if they do.
   */
  readonly verdict: 'equivalent' | 'differs';
  readonly differsOn?: ReadonlyArray<string>;
  readonly explanation: string;
  readonly readability: string;
  readonly performance: string;
  readonly prefer: string;
}

/** A query that is wrong in a way PostgreSQL reports — or, for a logic bug, in a way it does not. */
export interface DebugDef {
  readonly name: string;
  readonly sql: string;
  /**
   * For an error: a regular expression the real PostgreSQL message must match (checked).
   * For a silent logic bug: null, and the query must RUN and return rows that differ from the
   * expected output on `differsOn` (checked).
   */
  readonly errorPattern: string | null;
  readonly differsOn?: ReadonlyArray<string>;
  readonly what: string;
  readonly where: string;
  readonly why: string;
  readonly diagnose: string;
  readonly fix: string;
  readonly prevent: string;
}

/** Change one thing, run both, see the difference (SQL brief §10). */
export interface ExperimentDef {
  readonly name: string;
  readonly hypothesis: string;
  /** The case both queries run against. */
  readonly caseId: string;
  readonly before: string;
  readonly after: string;
  /**
   * Statements run, one at a time, on the problem's lab (a writable copy of the SAMPLE case)
   * before `after` is queried, for experiments that change the data rather than the query.
   * `before` always runs on the untouched case. An experiment with a data change must use the
   * sample case, because that is what the lab is seeded from.
   */
  readonly dataChange?: ReadonlyArray<string>;
  /**
   * Whether the result changes. Some of the most useful experiments are the ones where it does
   * not — moving a condition between WHERE and HAVING, say — and the test checks either way.
   */
  readonly changesResult: boolean;
  readonly why: string;
  readonly conclusion: string;
}

/**
 * How a data-changing problem is checked (SQL brief §4, area 4).
 *
 * The reference and the learner's answer are INSERT, UPDATE or DELETE statements. Each is run on
 * a private writable copy of a case (`workDatasetId`), rebuilt from the seed immediately before
 * and immediately after, so no run can see another's changes and the read-only case the page
 * shows is never touched. What is compared is the STATE the statement leaves behind — the rows
 * `stateQuery` reads — and PostgreSQL's own count of affected rows, never the statement's text.
 */
export interface ChangeCheck {
  /** A SELECT over the changed table(s) with a full ORDER BY, so two states compare row by row. */
  readonly stateQuery: string;
  /** The affected-row count PostgreSQL reports for the reference statement, per case. Measured. */
  readonly affected: Readonly<Record<string, number>>;
}

export interface Teaching {
  readonly scenario: string;
  readonly statement: string;
  readonly objective: string;
  readonly assumptions: ReadonlyArray<string>;
  readonly intuition: string;
  readonly construction: ReadonlyArray<string>;
  /** How the clauses interact, in the logical processing order. */
  readonly processing: string;
  readonly complexity: string;
  readonly mistakes: ReadonlyArray<string>;
  readonly hints: ReadonlyArray<string>;
  readonly edgeCases: ReadonlyArray<string>;
  /**
   * Where PostgreSQL differs from the MySQL the source problem was written for (quoting, integer
   * division, ROUND, date functions, …), in Odyssey's own words. Optional; shown when present.
   */
  readonly postgresNotes?: ReadonlyArray<string>;
  readonly practice: string;
}

export interface SqlProblemDef {
  /** Odyssey's id: lowercase words and dashes. Used to name the PostgreSQL schemas. */
  readonly id: string;
  readonly title: string;
  /** Catalogue ids from the owner's checklist this problem implements (`lc182`, `tuf21`, …). */
  readonly catalogueIds: ReadonlyArray<string>;
  /**
   * True when the statement is Odyssey's reading of a title the checklist gives without a
   * statement. The page says so; source verification is a separate, human step.
   */
  readonly interpreted: boolean;
  /**
   * Set only on a workspace that implements no checklist row (`catalogueIds` is then empty). It is
   * reached from the page of the related row, never presented as that row's problem.
   * `extra-practice`: an Odyssey-written problem kept as further practice after its row moved to
   * a workspace that follows the row's source. `source-version`: the task one source poses for a
   * checklist row that pairs it with a different problem from another source; the row keeps the
   * other source's workspace.
   */
  readonly extra?: {
    readonly kind: 'extra-practice' | 'source-version';
    /** The checklist row whose page links here. */
    readonly row: string;
    /** Why this workspace exists, shown at the top of its page. */
    readonly note: string;
    /** The source page, for a `source-version`. */
    readonly link?: { readonly label: string; readonly url: string };
  };
  /** The curriculum area (1–14 of the SQL brief) this problem is filed under. */
  readonly area: number;
  readonly concepts: ReadonlyArray<string>;
  readonly tables: ReadonlyArray<TableDef>;
  readonly cases: ReadonlyArray<CaseDef>;
  /**
   * True when the reference is an aggregate with no GROUP BY, so PostgreSQL returns exactly one
   * row on every dataset — even an empty one. Such a problem cannot have an empty answer; instead
   * one case must have nothing to aggregate and return that single row with a NULL in it, which
   * the test checks in place of the empty-result case.
   */
  readonly singleRow?: boolean;
  /**
   * Set when the question fixes the answer's rows in advance — one row per named category, each
   * shown even with a count of 0 — so the answer has exactly this many rows on every dataset. Such
   * a problem cannot have an empty answer; instead one case must have every table empty and still
   * return all the rows, which the test checks in place of the empty-result case.
   */
  readonly fixedRows?: number;
  /** True when the expected output's row order is part of the answer. */
  readonly orderMatters: boolean;
  readonly reference: string;
  /**
   * Present for a data-changing problem. `reference` is then a single INSERT, UPDATE or DELETE,
   * and `expected[case]` is the state `change.stateQuery` reads after the reference ran.
   */
  readonly change?: ChangeCheck;
  /**
   * Present when the logical trace honestly refuses the reference (window functions, CTEs, set
   * operations, OFFSET, …): the start of the trace's own reason. The test requires the trace to
   * refuse with exactly that reason on every case, the page shows the refusal in place of a
   * picture, and the status says the visualization is not implemented. Never set to hide a trace
   * that could be drawn — the test fails if the trace succeeds.
   */
  readonly traceRefused?: string;
  /** The reference's result on each case, keyed by case id. Measured, then checked every run. */
  readonly expected: Readonly<Record<string, Relation>>;
  readonly notes: ReadonlyArray<SqlLineNote>;
  readonly alternatives: ReadonlyArray<AlternativeDef>;
  readonly debugging: ReadonlyArray<DebugDef>;
  readonly experiments: ReadonlyArray<ExperimentDef>;
  readonly teaching: Teaching;
}

// ---------------------------------------------------------------- SQL generation

/** A literal PostgreSQL will read back as exactly this value. */
export function literal(v: Cell): string {
  if (v === null) return 'null';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error(`Not a finite number: ${String(v)}`);
    return String(v);
  }
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return `'${v.replace(/'/g, "''")}'`;
}

export function tableDdl(t: TableDef): string {
  // Several key columns make one composite key, written as a table constraint.
  const keys = t.columns.filter((c) => c.primaryKey === true).map((c) => c.name);
  const cols = t.columns.map((c) => {
    const parts = [`  ${c.name} ${c.type}`];
    if (c.primaryKey === true && keys.length === 1) parts.push('primary key');
    else if (c.primaryKey === true || c.nullable !== true) parts.push('not null');
    if (c.references !== undefined) {
      const [table, column] = c.references.split('.');
      parts.push(`references ${table ?? ''}(${column ?? ''})`);
    }
    return parts.join(' ');
  });
  if (keys.length > 1) cols.push(`  primary key (${keys.join(', ')})`);
  return `create table ${t.name} (\n${cols.join(',\n')}\n);`;
}

/** The DDL for every table, in definition order (a referenced table must come first). */
export function schemaDdl(tables: ReadonlyArray<TableDef>): string {
  return tables.map(tableDdl).join('\n');
}

export function caseSeed(tables: ReadonlyArray<TableDef>, c: CaseDef): string {
  const out: string[] = [];
  for (const t of tables) {
    const rows = c.rows[t.name] ?? [];
    if (rows.length === 0) continue;
    const cols = t.columns.map((x) => x.name).join(', ');
    const values = rows.map((r) => {
      if (r.length !== t.columns.length) {
        throw new Error(`Case "${c.id}", table ${t.name}: a row has ${String(r.length)} values for ${String(t.columns.length)} columns.`);
      }
      return `(${r.map(literal).join(', ')})`;
    });
    out.push(`insert into ${t.name} (${cols}) values\n  ${values.join(',\n  ')};`);
  }
  return out.join('\n');
}

/** PostgreSQL schema name for a problem's case. Lowercase, `[a-z0-9_]` only. */
export function caseSchema(problemId: string, caseId: string): string {
  return `p_${problemId}_${caseId}`.replace(/-/g, '_');
}

export function labSchema(problemId: string): string {
  return `pl_${problemId}`.replace(/-/g, '_');
}

export const caseDatasetId = (problemId: string, caseId: string): string => `sqlp:${problemId}:${caseId}`;
export const labDatasetId = (problemId: string): string => `sqlp-lab:${problemId}`;

/** A data-changing problem's private, writable copy of one case, rebuilt around every check. */
export function workSchema(problemId: string, caseId: string): string {
  return `pw_${problemId}_${caseId}`.replace(/-/g, '_');
}
export const workDatasetId = (problemId: string, caseId: string): string => `sqlp-work:${problemId}:${caseId}`;

// ---------------------------------------------------------------- comparing results

function cellKey(v: Cell): string {
  if (v === null) return '\u0000null';
  if (typeof v === 'number') return `n:${String(v)}`;
  if (typeof v === 'boolean') return `b:${String(v)}`;
  // PostgreSQL hands numeric back as text; "2.50" and 2.5 are the same answer.
  const n = Number(v);
  if (v.trim() !== '' && /^-?\d+(\.\d+)?$/.test(v.trim()) && Number.isFinite(n)) return `n:${String(n)}`;
  return `s:${v}`;
}

export const rowKey = (r: ReadonlyArray<Cell>): string => r.map(cellKey).join('\u0001');

export interface Comparison {
  readonly matches: boolean;
  /** Why not, in a sentence the learner can act on. Null when it matches. */
  readonly reason: string | null;
  /** Indices of actual rows that have no partner in the expected output. */
  readonly extra: ReadonlyArray<number>;
  /** Indices of expected rows the actual output lacks. */
  readonly missing: ReadonlyArray<number>;
}

/**
 * Compare a result with the expected one. Column NAMES are not compared — a learner who calls
 * a column `total` instead of `sum` has the same answer — but the column COUNT is. Rows are
 * compared as a multiset unless the order is part of the answer.
 */
export function compareRelations(actual: Relation, expected: Relation, orderMatters: boolean): Comparison {
  if (actual.columns.length !== expected.columns.length) {
    return {
      matches: false,
      reason: `Your query returns ${String(actual.columns.length)} column${actual.columns.length === 1 ? '' : 's'}; the expected output has ${String(expected.columns.length)}.`,
      extra: [],
      missing: [],
    };
  }
  const a = actual.rows.map(rowKey);
  const e = expected.rows.map(rowKey);
  const pool = new Map<string, number[]>();
  e.forEach((k, i) => pool.set(k, [...(pool.get(k) ?? []), i]));
  const extra: number[] = [];
  a.forEach((k, i) => {
    const left = pool.get(k);
    if (left === undefined || left.length === 0) extra.push(i);
    else left.shift();
  });
  const missing = [...pool.values()].flat().sort((x, y) => x - y);
  if (extra.length > 0 || missing.length > 0) {
    return {
      matches: false,
      reason:
        a.length !== e.length
          ? `Your query returns ${String(a.length)} row${a.length === 1 ? '' : 's'}; the expected output has ${String(e.length)}.`
          : `The row counts agree (${String(a.length)}), but ${String(extra.length)} of your rows ${extra.length === 1 ? 'is' : 'are'} not in the expected output.`,
      extra,
      missing,
    };
  }
  if (orderMatters && a.some((k, i) => k !== e[i])) {
    return { matches: false, reason: 'The rows are right but in a different order, and this problem asks for an order.', extra: [], missing: [] };
  }
  return { matches: true, reason: null, extra: [], missing: [] };
}
