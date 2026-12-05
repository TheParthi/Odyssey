/**
 * A clause scanner, not a SQL parser.
 *
 * Its only job is to split a single SELECT into the prefixes needed to measure each pipeline
 * stage. It scans at paren depth zero and outside string literals, so a subquery or a quoted
 * keyword does not fool it.
 *
 * When it cannot confidently split a statement it returns `null`, and the adapter then reports
 * a timeline with only the stages it has real evidence for. Guessing is not an option here:
 * a wrong split would produce a stage count that happened to reconcile with a plan node and
 * would be shown as evidence of something that never happened.
 */
export interface Clauses {
  readonly select: string;
  readonly from: string;
  readonly where: string | null;
  readonly groupBy: string | null;
  readonly having: string | null;
  readonly orderBy: string | null;
  readonly limit: string | null;
}

const KEYWORDS = ['from', 'where', 'group by', 'having', 'order by', 'limit', 'offset'] as const;
type Keyword = (typeof KEYWORDS)[number];

interface Found {
  readonly keyword: Keyword;
  readonly start: number;
  readonly end: number;
}

/** Strip trailing semicolons and comments so the scanner sees only the statement. */
export function normaliseSql(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .trim()
    .replace(/;+\s*$/, '')
    .trim();
}

function scanTopLevel(sql: string): ReadonlyArray<Found> {
  const lower = sql.toLowerCase();
  const found: Found[] = [];
  let depth = 0;
  let quote: string | null = null;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i] ?? '';
    if (quote !== null) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (depth !== 0) continue;

    for (const kw of KEYWORDS) {
      if (!lower.startsWith(kw, i)) continue;
      const before = i === 0 ? ' ' : (lower[i - 1] ?? ' ');
      const after = lower[i + kw.length] ?? ' ';
      if (/[a-z0-9_]/.test(before) || /[a-z0-9_]/.test(after)) continue;
      found.push({ keyword: kw, start: i, end: i + kw.length });
      i += kw.length - 1;
      break;
    }
  }
  return found;
}

export function decompose(rawSql: string): Clauses | null {
  const sql = normaliseSql(rawSql);
  const lower = sql.toLowerCase();
  if (!lower.startsWith('select ') && !lower.startsWith('select\n')) return null;
  // A set operation changes what "a stage" means; this scanner does not claim to handle it.
  if (/\b(union|intersect|except|with)\b/i.test(sql)) return null;

  const found = scanTopLevel(sql);
  const from = found.find((f) => f.keyword === 'from');
  if (from === undefined) return null;
  // More than one top-level FROM means something this scanner does not understand.
  if (found.filter((f) => f.keyword === 'from').length > 1) return null;

  const after = found.filter((f) => f.start > from.start);
  const sliceTo = (f: Found): number => {
    const nextClause = after.find((o) => o.start > f.start);
    return nextClause?.start ?? sql.length;
  };
  const body = (keyword: Keyword): string | null => {
    const f = after.find((o) => o.keyword === keyword);
    return f === undefined ? null : sql.slice(f.end, sliceTo(f)).trim();
  };

  const firstAfterFrom = after[0]?.start ?? sql.length;
  return {
    select: sql.slice('select'.length, from.start).trim(),
    from: sql.slice(from.end, firstAfterFrom).trim(),
    where: body('where'),
    groupBy: body('group by'),
    having: body('having'),
    orderBy: body('order by'),
    limit: body('limit'),
  };
}

export interface StagePlan {
  readonly label: string;
  /** A countable query whose row count is this stage's cardinality. */
  readonly countSql: string;
}

/**
 * The ladder of sub-queries that measures each stage.
 *
 * ORDER BY and LIMIT are deliberately absent. ORDER BY does not change cardinality, and LIMIT's
 * effect is already visible in the final result — measuring them would add stages that say
 * nothing.
 */
export function stageLadder(c: Clauses): ReadonlyArray<StagePlan> {
  const stages: StagePlan[] = [{ label: 'FROM', countSql: `select count(*) from ${c.from}` }];
  if (c.where !== null) {
    stages.push({ label: 'WHERE', countSql: `select count(*) from ${c.from} where ${c.where}` });
  }
  if (c.groupBy !== null) {
    const inner =
      `select ${c.groupBy} from ${c.from}` +
      (c.where === null ? '' : ` where ${c.where}`) +
      ` group by ${c.groupBy}` +
      (c.having === null ? '' : ` having ${c.having}`);
    stages.push({ label: 'GROUP BY', countSql: `select count(*) from (${inner}) as odyssey_stage` });
  }
  return stages;
}
