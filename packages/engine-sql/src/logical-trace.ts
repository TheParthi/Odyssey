/**
 * The logical-processing trace: how a SELECT turns its input tables into its result, drawn
 * from rows PostgreSQL itself produced (SQL brief §8 and §9).
 *
 * **What it is.** For a query this module understands, it asks the engine a short series of
 * real questions — the rows of each input table, which row pairs each JOIN's ON condition kept,
 * what the WHERE predicate evaluated to on every row (true, false or NULL), which rows fell into
 * which group, what HAVING decided per group, and the result before and after DISTINCT, ORDER
 * BY and LIMIT. Every number and every cell in the trace is a value one of those queries
 * returned. Nothing is computed in JavaScript that PostgreSQL could have got differently: no
 * predicate is evaluated here, no grouping is done here, no NULL is compared here.
 *
 * **What it is not.** It is the LOGICAL model — FROM, JOIN, WHERE, GROUP BY, HAVING, SELECT,
 * DISTINCT, ORDER BY, LIMIT — which is how the SQL standard defines a query's meaning. The
 * engine's physical plan is something else, and the page shows it separately from EXPLAIN.
 *
 * **When it refuses.** A query it does not understand — a subquery in FROM, a CTE, a set
 * operation, a window, OFFSET, a comma join, USING — or a dataset too large to draw clearly,
 * gets a stated reason instead of a guessed picture. The result above it is still the engine's.
 *
 * Internally it numbers each table's rows with `row_number() over (order by ctid)` — physical
 * insertion order, which for the small, freshly seeded problem tables is the order the case
 * lists them. That is an implementation device, not something the lesson teaches.
 */
import { decompose, normaliseSql, type Clauses } from './decompose.js';

export type TraceCell = string | number | boolean | null;

/** Row identity inside the trace: one row number per input table, null where an outer join had no partner. */
export type RowId = ReadonlyArray<number | null>;

export interface TraceTable {
  readonly name: string;
  readonly alias: string;
  readonly columns: ReadonlyArray<string>;
  /** Each row's values, in the table's column order. Row n of this list is row number n + 1. */
  readonly rows: ReadonlyArray<ReadonlyArray<TraceCell>>;
}

export type JoinKind = 'inner' | 'left' | 'right' | 'full' | 'cross';

export interface JoinStage {
  readonly kind: 'join';
  readonly joinKind: JoinKind;
  /** Index of the table being joined, in `tables`. */
  readonly table: number;
  readonly on: string | null;
  /**
   * The ON condition's value for every candidate pair (rows so far × the new table's rows), or
   * null when there were too many pairs to evaluate one by one. `verdict` is PostgreSQL's
   * answer: true, false, or null when a NULL made the comparison unknown.
   */
  readonly candidates: ReadonlyArray<{ readonly left: RowId; readonly right: number; readonly verdict: boolean | null }> | null;
  /** The rows this join produced. */
  readonly rows: ReadonlyArray<RowId>;
}

export interface FilterStage {
  readonly kind: 'where';
  readonly predicate: string;
  readonly rows: ReadonlyArray<{ readonly id: RowId; readonly verdict: boolean | null }>;
}

export interface GroupStage {
  readonly kind: 'group';
  /** The GROUP BY expressions, or empty for an aggregate over the whole input. */
  readonly keys: ReadonlyArray<string>;
  readonly selectLabels: ReadonlyArray<string>;
  readonly having: string | null;
  readonly groups: ReadonlyArray<{
    readonly key: ReadonlyArray<TraceCell>;
    readonly members: ReadonlyArray<RowId>;
    /** The SELECT list's values for this group, as PostgreSQL printed them. */
    readonly values: ReadonlyArray<TraceCell>;
    /** HAVING's verdict; true when there is no HAVING. */
    readonly kept: boolean | null;
  }>;
}

export interface ProjectStage {
  readonly kind: 'select';
  readonly labels: ReadonlyArray<string>;
  /** Each output row with the input row it came from, when the trace could follow it. */
  readonly rows: ReadonlyArray<{ readonly from: RowId | null; readonly values: ReadonlyArray<TraceCell> }>;
}

export interface RelationStage {
  readonly kind: 'distinct' | 'order' | 'limit' | 'result';
  readonly clause: string | null;
  readonly columns: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<ReadonlyArray<TraceCell>>;
  /** For `distinct`, `order`, `limit`: the rows the clause received. */
  readonly input: ReadonlyArray<ReadonlyArray<TraceCell>> | null;
}

export type TraceStage = JoinStage | FilterStage | GroupStage | ProjectStage | RelationStage;

export type LogicalTrace =
  | { readonly ok: true; readonly tables: ReadonlyArray<TraceTable>; readonly stages: ReadonlyArray<TraceStage> }
  | { readonly ok: false; readonly reason: string };

/** How the trace reaches PostgreSQL: one read query at a time, rows as arrays. */
export type TraceQuery = (sql: string) => Promise<{
  readonly columns: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<ReadonlyArray<TraceCell>>;
}>;

export const TRACE_LIMITS = { tableRows: 40, intermediateRows: 200, candidatePairs: 400 } as const;

// ------------------------------------------------------------------------- parsing

/** Split on a separator at paren depth zero, outside string literals. */
export function splitTopLevel(text: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote !== null) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0 && text.startsWith(sep, i)) {
      out.push(text.slice(start, i));
      start = i + sep.length;
    }
  }
  out.push(text.slice(start));
  return out.map((s) => s.trim());
}

export interface SelectItem {
  readonly expr: string;
  readonly alias: string | null;
  /** The alias exactly as written, quotes kept, for re-running the SELECT list. */
  readonly aliasSql?: string;
  readonly label: string;
}

export function parseSelectList(select: string): { distinct: boolean; items: SelectItem[] } | null {
  let body = select.trim();
  let distinct = false;
  if (/^distinct\s+on\b/i.test(body)) return null;
  if (/^distinct\b/i.test(body)) {
    distinct = true;
    body = body.replace(/^distinct\s+/i, '');
  } else if (/^all\b/i.test(body)) body = body.replace(/^all\s+/i, '');
  const items = splitTopLevel(body, ',').map((raw) => {
    const m = /^([\s\S]+?)\s+as\s+("[^"]+"|[a-z_][a-z0-9_]*)$/i.exec(raw);
    if (m !== null) {
      const aliasSql = m[2] ?? '';
      const alias = aliasSql.replace(/^"|"$/g, '');
      return { expr: (m[1] ?? '').trim(), alias, aliasSql, label: alias };
    }
    return { expr: raw, alias: null, label: raw.replace(/\s+/g, ' ') };
  });
  if (items.some((i) => i.expr === '')) return null;
  return { distinct, items };
}

export interface FromItem {
  readonly table: string;
  /** The name the query uses for it: the alias, or the table name. */
  readonly name: string;
  readonly join: JoinKind | null;
  readonly on: string | null;
}

const IDENT = '[a-z_][a-z0-9_]*';
const JOIN_RE = /\b(?:(inner|left(?:\s+outer)?|right(?:\s+outer)?|full(?:\s+outer)?|cross)\s+)?join\b/gi;

export function parseFrom(from: string): FromItem[] | { refused: string } {
  // Brackets inside an ON condition (`abs(a.x - b.x) = 1`, `t.id in (m.a, m.b)`) are fine: the
  // condition is handed to PostgreSQL as written. A comma between tables, a subquery, or a
  // bracket or function call in a table's place is not something this trace takes apart.
  const tablePlaceBracket = new RegExp(`(^|\\bjoin)\\s*(${IDENT}\\s*)?\\(`, 'i');
  if (splitTopLevel(from, ',').length > 1 || /\(\s*select\b/i.test(from) || tablePlaceBracket.test(from)) {
    return { refused: 'The FROM clause has a comma join, a subquery or a function call, which this trace does not take apart.' };
  }
  if (/\b(natural|using|lateral)\b/i.test(from)) {
    return { refused: 'NATURAL, USING and LATERAL joins are not drawn by this trace.' };
  }
  const marks: Array<{ at: number; end: number; kind: JoinKind }> = [];
  for (const m of from.matchAll(JOIN_RE)) {
    const word = (m[1] ?? 'inner').toLowerCase().split(/\s+/)[0] as JoinKind;
    marks.push({ at: m.index, end: m.index + m[0].length, kind: word });
  }
  const pieces = [{ text: from.slice(0, marks[0]?.at ?? from.length), kind: null as JoinKind | null }];
  marks.forEach((mk, i) => pieces.push({ text: from.slice(mk.end, marks[i + 1]?.at ?? from.length), kind: mk.kind }));
  const items: FromItem[] = [];
  for (const p of pieces) {
    const text = p.text.trim();
    const withOn = new RegExp(`^(${IDENT})(?:\\s+(?:as\\s+)?(?!on\\b)(${IDENT}))?\\s+on\\s+([\\s\\S]+)$`, 'i').exec(text);
    const bare = new RegExp(`^(${IDENT})(?:\\s+(?:as\\s+)?(${IDENT}))?$`, 'i').exec(text);
    if (p.kind === null || p.kind === 'cross') {
      if (bare === null) return { refused: `Could not read "${text}" as a table and an optional alias.` };
      const table = (bare[1] ?? '').toLowerCase();
      items.push({ table, name: (bare[2] ?? table).toLowerCase(), join: p.kind, on: null });
    } else {
      if (withOn === null) return { refused: `Could not read "${text}" as a table, an optional alias and an ON condition.` };
      const table = (withOn[1] ?? '').toLowerCase();
      items.push({ table, name: (withOn[2] ?? table).toLowerCase(), join: p.kind, on: (withOn[3] ?? '').trim() });
    }
  }
  if (new Set(items.map((i) => i.name)).size !== items.length) {
    return { refused: 'Two tables share a name in this FROM clause; give each its own alias.' };
  }
  return items;
}

/** A call to an aggregate function: a SELECT made only of these (with no GROUP BY) is one group. */
export const AGGREGATE =
  /\b(count|sum|avg|min|max|bool_and|bool_or|every|bit_and|bit_or|bit_xor|string_agg|array_agg|json_agg|jsonb_agg|stddev|stddev_pop|stddev_samp|variance|var_pop|var_samp)\s*\(/i;

/** Index just past the string literal that starts at `i` ('' inside it is an escaped quote). */
function pastLiteral(s: string, i: number): number {
  let j = i + 1;
  while (j < s.length) {
    if (s[j] === "'") {
      if (s[j + 1] === "'") j += 2;
      else return j + 1;
    } else j += 1;
  }
  return j;
}

/**
 * The expression with every bracketed subquery — `(select …)` — shown as `(…)` and every string
 * literal emptied. An aggregate inside a subquery (`(select sum(x) from t where …)`) belongs to
 * that subquery, not to the outer SELECT, so it must not make the outer query look grouped.
 */
export function withoutSubqueries(expr: string): string {
  let out = '';
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i] ?? '';
    if (ch === "'") {
      i = pastLiteral(expr, i);
      out += "''";
    } else if (ch === '(' && /^\(\s*select\b/i.test(expr.slice(i))) {
      let depth = 0;
      while (i < expr.length) {
        const c = expr[i];
        if (c === "'") {
          i = pastLiteral(expr, i);
          continue;
        }
        if (c === '(') depth += 1;
        else if (c === ')') {
          depth -= 1;
          if (depth === 0) break;
        }
        i += 1;
      }
      i += 1;
      out += '(…)';
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

// ------------------------------------------------------------------------- tracing

function rowId(cells: ReadonlyArray<TraceCell>): RowId {
  return cells.map((c) => (c === null ? null : Number(c)));
}

/** Numeric order of two row ids, NULL (no partner) last. */
export function compareIds(a: RowId, b: RowId): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? null;
    const y = b[i] ?? null;
    if (x === y) continue;
    if (x === null) return 1;
    if (y === null) return -1;
    return x - y;
  }
  return 0;
}

function asVerdict(c: TraceCell): boolean | null {
  if (c === null) return null;
  if (typeof c === 'boolean') return c;
  return c === 't' || c === 'true';
}

function jsonCells(c: TraceCell): ReadonlyArray<TraceCell> {
  if (c === null) return [];
  const v: unknown = typeof c === 'string' ? JSON.parse(c) : c;
  return Array.isArray(v) ? (v as TraceCell[]) : [];
}

function jsonIds(c: TraceCell): RowId[] {
  if (c === null) return [];
  const v: unknown = typeof c === 'string' ? JSON.parse(c) : c;
  return Array.isArray(v) ? (v as unknown[]).map((r) => rowId(r as TraceCell[])) : [];
}

/**
 * Build the trace. `query` must run read statements against the dataset the learner's query
 * ran against. Any query that fails ends the trace with the reason, not with a partial guess.
 */
export async function traceQuery(rawSql: string, query: TraceQuery): Promise<LogicalTrace> {
  const sql = normaliseSql(rawSql);
  if (/\boffset\b/i.test(sql)) return { ok: false, reason: 'OFFSET is not drawn by this trace.' };
  if (/\bover\s*\(/i.test(sql)) return { ok: false, reason: 'Window functions are outside the first-release curriculum and are not drawn.' };
  const clauses: Clauses | null = decompose(sql);
  if (clauses === null) {
    return { ok: false, reason: 'This statement is not a single SELECT this trace can take apart (CTEs, set operations and statements that change data are not drawn).' };
  }
  const list = parseSelectList(clauses.select);
  if (list === null) return { ok: false, reason: 'DISTINCT ON is not drawn by this trace.' };
  const from = parseFrom(clauses.from);
  if (!Array.isArray(from)) return { ok: false, reason: from.refused };

  try {
    return await build(clauses, list, from, query);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, reason: `PostgreSQL could not run one of the trace's own questions about this query, so no picture is drawn: ${message}` };
  }
}

async function build(
  c: Clauses,
  list: { distinct: boolean; items: SelectItem[] },
  from: FromItem[],
  query: TraceQuery,
): Promise<LogicalTrace> {
  const ctes = from
    .map((f) => `${f.name} as (select row_number() over (order by ctid) as __rn, * from ${f.table})`)
    .join(', ');
  const withClause = `with ${ctes} `;
  const rewrite = (upto: number): string =>
    from
      .slice(0, upto + 1)
      .map((f, i) => {
        if (i === 0) return f.name;
        const kw = f.join === 'cross' ? 'cross join' : `${f.join ?? 'inner'} join`;
        return `${kw} ${f.name}${f.on === null ? '' : ` on ${f.on}`}`;
      })
      .join(' ');
  const ids = (upto: number): string => from.slice(0, upto + 1).map((f, i) => `${f.name}.__rn as __r${String(i)}`).join(', ');
  const idOrder = (upto: number): string => from.slice(0, upto + 1).map((_, i) => `__r${String(i)} nulls last`).join(', ');
  const idArray = (upto: number): string => `json_build_array(${from.slice(0, upto + 1).map((f) => `${f.name}.__rn`).join(', ')})`;

  // 1. Every input table, numbered.
  const tables: TraceTable[] = [];
  for (const f of from) {
    const r = await query(`${withClause}select * from ${f.name} order by __rn`);
    if (r.rows.length > TRACE_LIMITS.tableRows) {
      return { ok: false, reason: `${f.table} has ${String(r.rows.length)} rows; the trace draws tables of up to ${String(TRACE_LIMITS.tableRows)} rows so each one stays readable.` };
    }
    tables.push({ name: f.table, alias: f.name, columns: r.columns.slice(1), rows: r.rows.map((row) => row.slice(1)) });
  }

  const stages: TraceStage[] = [];
  const last = from.length - 1;

  // 2. Each join: the candidates and what the ON condition said about each, then what survived.
  for (let k = 1; k <= last; k++) {
    const f = from[k];
    if (f === undefined) continue;
    const produced = await query(`${withClause}select ${ids(k)} from ${rewrite(k)} order by ${idOrder(k)}`);
    if (produced.rows.length > TRACE_LIMITS.intermediateRows) {
      return { ok: false, reason: `The join with ${f.table} produces ${String(produced.rows.length)} rows, more than the ${String(TRACE_LIMITS.intermediateRows)} this trace draws.` };
    }
    let candidates: JoinStage['candidates'] = null;
    if (f.on !== null) {
      const leftCount = await query(`${withClause}select count(*) from ${rewrite(k - 1)}`);
      const pairs = Number(leftCount.rows[0]?.[0] ?? 0) * (tables[k]?.rows.length ?? 0);
      if (pairs <= TRACE_LIMITS.candidatePairs) {
        const r = await query(
          `${withClause}select * from (select ${idArray(k - 1)} as __l, ${f.name}.__rn as __r, (${f.on}) as __v ` +
            `from ${rewrite(k - 1)} cross join ${f.name}) as __pairs order by __l::text, __r`,
        );
        // Ordered here, numerically, for reading; the order is presentation, not a result.
        candidates = r.rows
          .map((row) => ({
            left: jsonCells(row[0] ?? null).map((x) => (x === null ? null : Number(x))),
            right: Number(row[1]),
            verdict: asVerdict(row[2] ?? null),
          }))
          .sort((a, b) => compareIds(a.left, b.left) || a.right - b.right);
      }
    }
    stages.push({ kind: 'join', joinKind: f.join ?? 'inner', table: k, on: f.on, candidates, rows: produced.rows.map(rowId) });
  }

  const fullFrom = rewrite(last);

  // 3. WHERE: the predicate's value on every row that reached it.
  if (c.where !== null) {
    const r = await query(`${withClause}select ${ids(last)}, (${c.where}) as __v from ${fullFrom} order by ${idOrder(last)}`);
    if (r.rows.length > TRACE_LIMITS.intermediateRows) {
      return { ok: false, reason: `${String(r.rows.length)} rows reach WHERE, more than the ${String(TRACE_LIMITS.intermediateRows)} this trace draws.` };
    }
    stages.push({
      kind: 'where',
      predicate: c.where,
      rows: r.rows.map((row) => ({ id: rowId(row.slice(0, from.length)), verdict: asVerdict(row[from.length] ?? null) })),
    });
  }
  const whereSql = c.where === null ? '' : ` where ${c.where}`;
  const hasStar = list.items.some((i) => /(^|\.)\*$/.test(i.expr.trim()));
  const grouped = c.groupBy !== null || list.items.some((i) => AGGREGATE.test(withoutSubqueries(i.expr))) || c.having !== null;

  // 4. GROUP BY and HAVING, or the projection with each output row's source row.
  if (grouped) {
    if (hasStar) return { ok: false, reason: 'SELECT * with GROUP BY is not drawn by this trace.' };
    const keys =
      c.groupBy === null
        ? []
        : splitTopLevel(c.groupBy, ',').map((g) => {
            // GROUP BY 1 and GROUP BY <alias> name a SELECT item; the trace needs its expression.
            if (/^\d+$/.test(g)) return list.items[Number(g) - 1]?.expr ?? g;
            const byAlias = list.items.find((i) => i.alias !== null && i.alias.toLowerCase() === g.toLowerCase());
            return byAlias?.expr ?? g;
          });
    const text = (e: string): string => `(${e})::text`;
    // Wrapped so the groups can be ordered by their key's text: an output alias cannot be used
    // inside an ORDER BY expression at the same level.
    const r = await query(
      `${withClause}select * from (select json_build_array(${keys.map(text).join(', ')}) as __k, ` +
        `json_agg(${idArray(last)} order by ${from.map((f) => `${f.name}.__rn`).join(', ')}) as __m, ` +
        `json_build_array(${list.items.map((i) => text(i.expr)).join(', ')}) as __vals, ` +
        `(${c.having ?? 'true'}) as __v from ${fullFrom}${whereSql}` +
        (keys.length === 0 ? '' : ` group by ${keys.join(', ')}`) +
        `) as __groups order by __k::text`,
    );
    stages.push({
      kind: 'group',
      keys,
      selectLabels: list.items.map((i) => i.label),
      having: c.having,
      groups: r.rows.map((row) => ({
        key: jsonCells(row[0] ?? null),
        members: jsonIds(row[1] ?? null),
        values: jsonCells(row[2] ?? null),
        kept: asVerdict(row[3] ?? null),
      })),
    });
  } else if (!hasStar) {
    const r = await query(
      `${withClause}select ${ids(last)}, json_build_array(${list.items.map((i) => `(${i.expr})::text`).join(', ')}) as __vals ` +
        `from ${fullFrom}${whereSql} order by ${idOrder(last)}`,
    );
    stages.push({
      kind: 'select',
      labels: list.items.map((i) => i.label),
      rows: r.rows.map((row) => ({ from: rowId(row.slice(0, from.length)), values: jsonCells(row[from.length] ?? null) })),
    });
  }

  // 5. DISTINCT, ORDER BY, LIMIT — each from a real run of the query cut at that clause.
  const tail = `${whereSql}${c.groupBy === null ? '' : ` group by ${c.groupBy}`}${c.having === null ? '' : ` having ${c.having}`}`;
  const plainSelect = list.items.map((i) => (i.alias === null ? i.expr : `${i.expr} as ${i.aliasSql ?? i.alias}`)).join(', ');
  const asTable = async (s: string) => query(s);
  let previous: Awaited<ReturnType<TraceQuery>> | null = null;
  if (list.distinct) {
    previous = await asTable(`select ${plainSelect} from ${c.from}${tail}`);
    const after = await asTable(`select distinct ${plainSelect} from ${c.from}${tail}`);
    stages.push({ kind: 'distinct', clause: 'DISTINCT', columns: after.columns, rows: after.rows, input: previous.rows });
    previous = after;
  }
  const head = `select ${list.distinct ? 'distinct ' : ''}${plainSelect} from ${c.from}${tail}`;
  if (c.orderBy !== null) {
    const before = previous ?? (await asTable(head));
    const after = await asTable(`${head} order by ${c.orderBy}`);
    stages.push({ kind: 'order', clause: c.orderBy, columns: after.columns, rows: after.rows, input: before.rows });
    previous = after;
  }
  if (c.limit !== null) {
    const before = previous ?? (await asTable(head));
    const after = await asTable(`${head}${c.orderBy === null ? '' : ` order by ${c.orderBy}`} limit ${c.limit}`);
    stages.push({ kind: 'limit', clause: c.limit, columns: after.columns, rows: after.rows, input: before.rows });
    previous = after;
  }
  const final = await asTable(`${head}${c.orderBy === null ? '' : ` order by ${c.orderBy}`}${c.limit === null ? '' : ` limit ${c.limit}`}`);
  stages.push({ kind: 'result', clause: null, columns: final.columns, rows: final.rows, input: null });
  return { ok: true, tables, stages };
}
