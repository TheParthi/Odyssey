import type { LogicalTrace, TraceCell, TraceTable, WalkPart, WalkWindow } from '@odyssey/engine-sql';
import { ask, called, sortedBy, workedOut } from './sqlWords.js';
import type { View, ViewFrame } from './view.js';
import { flow, framing, type Bounds, type Obj, type Role, type Title, type World } from './world.js';
import { WorldScene } from './WorldScene.js';

/**
 * A query as rows on the move: tables stand on stage, rows meet their partners, are asked the
 * WHERE question one by one, gather into groups, and line up as the answer.
 *
 * Every row, every yes or no and every value is one PostgreSQL returned (see the engine's
 * logical trace). This module decides only where things stand and what is said about them.
 */

type Cells = ReadonlyArray<TraceCell>;
/** A column's name as a reader sees it: no table short name, and no bare formula. */
const plainName = (label: string) => (/^"?[\w ]+"?$/.test(label) ? label.replace(/"/g, '') : /^\w+\.\w+$/.test(label) ? label.replace(/^\w+\./, '') : 'result');
const capital = (t: string) => (/^(?:the|result|what|all)\b/.test(t) ? t[0]!.toUpperCase() + t.slice(1) : t);
export interface Rel {
  readonly columns: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<Cells>;
}

interface Line {
  readonly key: string;
  readonly cells: Cells;
  readonly role?: Role;
  readonly dim?: boolean;
  readonly lift?: boolean;
}
/** One table on stage. The same `id` is the same table from step to step. */
interface Sheet {
  readonly id: string;
  readonly title: string;
  readonly note?: string;
  readonly columns: ReadonlyArray<string>;
  readonly lines: ReadonlyArray<Line>;
}
interface Step {
  readonly sheets: ReadonlyArray<Sheet>;
  readonly lines: ReadonlyArray<number>;
  readonly word: string;
  readonly what: string;
  readonly why?: string;
  readonly mark?: boolean;
}

const SHOWN = 12;
/** Up to this many rows are taken one at a time; more are handled together. */
const ONE_BY_ONE = 12;
const ROW = 0.62;

const cell = (v: TraceCell): string => (v === null ? 'NULL' : typeof v === 'object' ? JSON.stringify(v) : String(v));
const cut = (t: string, n = 16) => {
  const one = t.replace(/\s+/g, ' ').trim();
  return one.length > n ? `${one.slice(0, n - 1)}…` : one;
};
const rowsWord = (n: number) => `${String(n)} ${n === 1 ? 'row' : 'rows'}`;

// ---------------------------------------------------------------------- which lines a clause is on

const CLAUSE = /^(select|from|where|group\s+by|having|order\s+by|limit|(?:(?:inner|left|right|full|cross)\s+(?:outer\s+)?)?join)\b/i;

/** Where each top-level clause starts, and where its own text starts after the keyword. */
function clausesOf(sql: string): Array<{ readonly clause: string; readonly at: number; readonly body: number }> {
  const found: Array<{ clause: string; at: number; body: number }> = [];
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i] as string;
    if (quote !== null) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === '-' && sql[i + 1] === '-') {
      while (i < sql.length && sql[i] !== '\n') i++;
      continue;
    }
    if (c === "'" || c === '"') quote = c;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && /[a-z]/i.test(c) && !/\w/.test(sql[i - 1] ?? ' ')) {
      const m = CLAUSE.exec(sql.slice(i));
      if (m !== null) {
        const word = (m[1] as string).toLowerCase().replace(/\s+/g, ' ');
        found.push({ clause: word.endsWith('join') ? 'join' : word, at: i, body: i + m[0].length });
        i += m[0].length - 1;
      }
    }
  }
  return found;
}

/** The pieces of a list, split at the commas that are not inside brackets or quotes. */
function pieces(list: string): string[] {
  const out = [''];
  let depth = 0;
  let quoted = false;
  for (const c of list) {
    if (c === "'") quoted = !quoted;
    if (!quoted && c === '(') depth++;
    if (!quoted && c === ')') depth--;
    if (!quoted && depth === 0 && c === ',') out.push('');
    else out[out.length - 1] += c;
  }
  return out.map((x) => x.trim());
}

/** What the SELECT asks for, one expression per answer column, without the names given to them. */
export function selectItems(sql: string): ReadonlyArray<string> {
  const found = clausesOf(sql);
  const k = found.findIndex((c) => c.clause === 'select');
  if (k < 0) return [];
  const text = sql.slice(found[k]!.body, found[k + 1]?.at ?? sql.length).replace(/--[^\n]*/g, '').replace(/;\s*$/, '');
  return pieces(text.replace(/^\s*distinct\b(?!\s+on\b)/i, '')).map((x) => x.replace(/\s+as\s+("[^"]+"|\w+)$/i, '').trim());
}

/** The lines of each top-level clause, in the order written. */
export function clauseLines(sql: string): Array<{ readonly clause: string; readonly lines: ReadonlyArray<number> }> {
  const found = clausesOf(sql);
  const lineOf = (at: number) => sql.slice(0, at).split('\n').length;
  return found.map((f, k) => {
    const end = found[k + 1]?.at ?? sql.length;
    const text = sql.slice(f.at, end);
    const from = lineOf(f.at);
    const to = lineOf(f.at + Math.max(0, text.trimEnd().length - 1));
    return { clause: f.clause, lines: Array.from({ length: to - from + 1 }, (_, i) => from + i) };
  });
}

// ---------------------------------------------------------------------- drawing

function draw(steps: ReadonlyArray<Step>): { worlds: World[]; bounds: Bounds; views: Bounds[] } {
  const width = (texts: ReadonlyArray<string>) => Math.min(2.7, Math.max(0.8, 0.36 + Math.max(0, ...texts.map((t) => t.length)) * 0.17));
  const widths = (s: Sheet) => s.columns.map((c, j) => width([cut(c, 14), ...s.lines.slice(0, SHOWN).map((l) => cut(cell(l.cells[j] ?? null)))]));
  const sizes = new Map<string, { w: number; h: number }>();
  for (const s of steps.flatMap((x) => x.sheets)) {
    const w = widths(s).reduce((a, b) => a + b + 0.06, 0);
    const had = sizes.get(s.id) ?? { w: 2, h: 1.5 };
    sizes.set(s.id, { w: Math.max(had.w, w), h: Math.max(had.h, 1.75 + Math.min(SHOWN, Math.max(1, s.lines.length)) * ROW) });
  }
  const { bounds } = flow(sizes, 1.8, 1.1);
  // Each group of tables that shares the stage has a layout of its own, so few tables stand large.
  const layouts = new Map<string, ReturnType<typeof flow>['at']>();
  const layoutOf = (step: Step) => {
    const ids = [...new Set(step.sheets.map((s) => s.id))];
    const key = ids.join('\n');
    let found = layouts.get(key);
    if (found === undefined) layouts.set(key, (found = flow(new Map(ids.map((id) => [id, sizes.get(id)!])), 1.8, 1.1).at));
    return found;
  };
  const worlds = steps.map((step): World => {
    const objs: Obj[] = [];
    const titles: Title[] = [];
    const at = layoutOf(step);
    for (const s of step.sheets) {
      const size = sizes.get(s.id)!;
      const o = at.get(s.id)!;
      const top = o.y + size.h;
      const ws = widths(s);
      const total = ws.reduce((a, b) => a + b + 0.06, -0.06);
      const more = s.lines.length - SHOWN;
      const note = more > 0 ? `${s.note === undefined ? '' : `${s.note}; `}${String(more)} more not drawn` : s.note;
      titles.push({ key: `${s.id}#t`, x: o.x, y: top - 0.3, text: s.title, ...(note === undefined ? {} : { note }) });
      let x = o.x - total / 2;
      s.columns.forEach((c, j) => {
        const w = ws[j] as number;
        const cx = x + w / 2;
        titles.push({ key: `${s.id}#c${String(j)}`, x: cx, y: top - 1.2, text: cut(c, 14), max: w * 0.94 });
        s.lines.slice(0, SHOWN).forEach((l, i) => {
          objs.push({
            key: `${s.id}/${l.key}/${String(j)}`,
            shape: 'block',
            x: cx,
            y: top - 1.5 - (i + 1) * ROW,
            w,
            h: ROW - 0.08,
            d: 0.34,
            label: cut(cell(l.cells[j] ?? null)),
            role: l.role ?? (l.cells[j] === null || l.cells[j] === undefined ? 'muted' : 'idle'),
            enter: 'fromLeft',
            ...(l.dim === true ? { dim: true } : {}),
            ...(l.lift === true ? { lift: true } : {}),
          });
        });
        x += w + 0.06;
      });
      if (s.lines.length === 0) titles.push({ key: `${s.id}#none`, x: o.x, y: top - 1.85, text: 'no rows' });
    }
    return { objs, links: [], tags: [], titles };
  });
  return { worlds, bounds, views: framing(worlds, bounds, 3) };
}

/**
 * A table wider than the stage can show legibly keeps the columns that hold something, up to
 * `WIDE`, and says how many it leaves out. The choice is the same on every step of that table.
 */
const WIDE = 9;
function narrowed(steps: ReadonlyArray<Step>): ReadonlyArray<Step> {
  const key = (s: Sheet) => `${s.id}\n${s.columns.join('\n')}`;
  const filled = new Map<string, Set<number>>();
  for (const s of steps.flatMap((x) => x.sheets).filter((x) => x.columns.length > WIDE)) {
    const had = filled.get(key(s)) ?? new Set<number>();
    for (const l of s.lines) l.cells.forEach((c, j) => void (c !== null && c !== '' && had.add(j)));
    filled.set(key(s), had);
  }
  return steps.map((step) => ({
    ...step,
    sheets: step.sheets.map((s): Sheet => {
      const has = filled.get(key(s));
      if (has === undefined) return s;
      const order = s.columns.map((_, j) => j).sort((a, b) => Number(has.has(b)) - Number(has.has(a)) || a - b);
      const show = order.slice(0, WIDE).sort((a, b) => a - b);
      const note = `${String(s.columns.length - WIDE)} more columns not drawn`;
      return { ...s, columns: show.map((j) => s.columns[j]!), lines: s.lines.map((l) => ({ ...l, cells: show.map((j) => l.cells[j] ?? null) })), note: s.note === undefined ? note : `${s.note}; ${note}` };
    }),
  }));
}

function toView(told: ReadonlyArray<Step>): View {
  const steps = narrowed(told);
  const { worlds, bounds, views } = draw(steps);
  const frames = steps.map((s, i): ViewFrame => {
    const working = s.sheets[s.sheets.length - 1];
    const next = steps[i + 1];
    return {
      line: s.lines[0] ?? 1,
      lines: s.lines,
      vars: [],
      word: s.word,
      stats: working === undefined ? [] : [['Rows', String(working.lines.filter((l) => l.dim !== true).length)]],
      pointers: [],
      mark: s.mark === true ? 'pass' : null,
      caption: { what: s.what, why: s.why ?? '', next: next === undefined || next.word === s.word ? '' : `Next: ${next.what}` },
      summary: s.sheets.map((x) => `${x.title}: ${rowsWord(x.lines.length)}`).join('; '),
    };
  });
  return {
    frames,
    legend: [['compare', 'Being asked'], ['fixed', 'Yes, it stays'], ['bad', 'No, it leaves']],
    scene: (canvas) => {
      const s = new WorldScene(canvas, bounds);
      return { show: (at, ms) => s.setWorld(worlds[at]!, ms, views[at]!), refreshTheme: () => s.refreshTheme(), destroy: () => s.destroy() };
    },
  };
}

// ---------------------------------------------------------------------- the steps of a traced query

const idKey = (id: ReadonlyArray<number | null>) => id.map((n) => (n === null ? '-' : String(n))).join('.');

/** Keys for rows that were only reordered or thinned out: each takes the key of an equal row before it. */
function carry(before: ReadonlyArray<Line>, rows: ReadonlyArray<Cells>): Line[] {
  const pool = new Map<string, string[]>();
  for (const l of before) {
    const k = JSON.stringify(l.cells);
    pool.set(k, [...(pool.get(k) ?? []), l.key]);
  }
  return rows.map((cells, i) => ({ key: pool.get(JSON.stringify(cells))?.shift() ?? `new${String(i)}`, cells }));
}

/** Where a traced SELECT stands in the whole query, and what its rows are for. */
interface Use {
  /** Lines of the whole query above this part. */
  readonly above: number;
  /** Keeps this part's tables apart from every other part's. */
  readonly id: string;
  readonly opening: { readonly what: string; readonly why: string } | null;
  /** The last sentence, or null when more happens to these rows. */
  readonly closing: ((rows: ReadonlyArray<Cells>) => { readonly title: string; readonly what: string; readonly why?: string }) | null;
}

function traceSteps(sql: string, trace: Extract<LogicalTrace, { ok: true }>, use: Use): Step[] {
  const { tables, stages } = trace;
  const clauses = clauseLines(sql).map((c) => ({ ...c, lines: c.lines.map((n) => n + use.above) }));
  const linesFor = (clause: string, nth = 0) => clauses.filter((c) => c.clause === clause)[nth]?.lines ?? clauses[0]?.lines ?? [use.above + 1];
  const steps: Step[] = [];
  // A short name the query gives a table is for the query's writer. A reader gets the table's own
  // name, unless the table is there twice and only the short name tells the copies apart.
  const twice = (t: TraceTable) => tables.filter((x) => x.name === t.name).length > 1;
  const name = (t: TraceTable) => (twice(t) ? `${t.name} (${t.alias})` : t.name);
  const shared = (c: string) => tables.filter((t) => t.columns.includes(c)).length > 1;
  const full = (t: TraceTable, c: string) => (shared(c) ? `${twice(t) ? t.alias : t.name}.${c}` : c);
  const renamed = (expr: string) =>
      expr.replace(/'(?:[^']|'')*'|\b([a-z_]\w*)\.([a-z_]\w*)\b/gi, (m, alias: string | undefined, c: string) => {
        const t = alias === undefined ? undefined : tables.find((x) => x.alias === alias.toLowerCase());
        return t === undefined ? m : full(t, c.toLowerCase());
      });
  const say = (expr: string) => ask(renamed(expr));
  const joins = stages.some((s) => s.kind === 'join');
  /** The values of one row that a question looks at: "Here salary is 900." */
  const here = (expr: string, names: ReadonlyArray<string>, cells: Cells, upto = tables.length): string => {
    const bare = expr.replace(/'(?:[^']|'')*'/g, "''").replace(/\(\s*select\b[\s\S]*\)/gi, '');
    const seen = new Map<string, string>();
    for (const t of tables.slice(0, upto))
      for (const c of t.columns) {
        const at = names.indexOf(full(t, c));
        const own = new RegExp(`\\b${t.alias}\\.${c}\\b`, 'i').test(bare) || (!shared(c) && new RegExp(`(?<![\\w.])${c}(?![\\w.(])`, 'i').test(bare));
        if (own && at >= 0) seen.set(full(t, c), cells[at] === null || cells[at] === undefined ? 'empty' : cut(cell(cells[at]), 30));
      }
    return seen.size === 0 || seen.size > 4 ? '' : `Here ${[...seen].map(([c, v]) => `${c} is ${v}`).join(' and ')}.`;
  };
  // What each answer column is made from, when the SELECT can be read column by column.
  const items = selectItems(sql);
  const made = (labels: ReadonlyArray<string>): ReadonlyArray<{ readonly at: number; readonly label: string; readonly from: string | null }> =>
    items.length !== labels.length ? [] : labels.flatMap((label, at) => (/^(?:\w+\.)?"?\w+"?$/.test(items[at]!) ? [] : [{ at, label: plainName(label), from: workedOut(items[at]!, renamed) }]));
  /** What a group is gathered by: a column, or the name the answer gives to something worked out. */
  const keyName = (key: string, labels: ReadonlyArray<string>): string => {
    const flat = (x: string) => x.replace(/\s+/g, ' ').trim().toLowerCase();
    const at = /^\d+$/.test(key.trim()) ? Number(key) - 1 : items.findIndex((x) => flat(x) === flat(key));
    const text = say(/^\d+$/.test(key.trim()) ? (items[at] ?? key) : key);
    return /\s|\(/.test(text) && labels[at] !== undefined && /^\w+$/.test(labels[at]) ? labels[at] : text;
  };

  // ---- FROM
  const stage = `${use.id}work`;
  const source = (t: TraceTable, i: number, look: (row: number) => Partial<Line> = () => ({})): Sheet => ({ id: joins ? `${use.id}t${String(i)}` : stage, title: name(t), columns: t.columns, lines: t.rows.map((cells, n) => ({ key: String(n + 1), cells, ...look(n + 1) })) });
  steps.push({
    sheets: tables.map((t, i) => source(t, i)),
    lines: linesFor('from'),
    word: 'Reading',
    what: use.opening?.what ?? (tables.length === 1 ? `We start with the table ${tables[0]!.name}: ${rowsWord(tables[0]!.rows.length)}.` : `We start with ${String(tables.length)} tables: ${tables.map(name).join(', ')}.`),
    why: use.opening?.why ?? 'Each line across is one row. The names on top say what each column holds.',
  });

  const columnsOf = (upto: number) => tables.slice(0, upto + 1).flatMap((t) => t.columns.map((c) => full(t, c)));
  const cellsOf = (id: ReadonlyArray<number | null>): TraceCell[] => id.flatMap((n, i) => (n === null ? (tables[i]?.columns ?? []).map(() => null) : [...(tables[i]?.rows[n - 1] ?? [])]));
  let work: Line[] = joins ? [] : (tables[0]?.rows ?? []).map((cells, n) => ({ key: String(n + 1), cells }));
  let columns: ReadonlyArray<string> = joins ? [] : (tables[0]?.columns ?? []);
  let reached = 0;
  let joinNo = 0;
  const sheet = (title: string, lines: ReadonlyArray<Line>, note?: string): Sheet => ({ id: stage, title, columns, lines, ...(note === undefined ? {} : { note }) });

  for (const s of stages) {
    switch (s.kind) {
      case 'join': {
        const t = tables[s.table]!;
        const at = linesFor('join', joinNo++);
                columns = columnsOf(s.table);
        const first = s.table === 1;
        const paired = s.rows.map((id) => ({ key: idKey(id), cells: cellsOf(id) }));
        const left = tables[0]!;
        if (first && s.candidates !== null && left.rows.length <= ONE_BY_ONE && t.rows.length <= SHOWN) {
          const keeps = s.joinKind === 'left' || s.joinKind === 'full';
          for (let n = 1; n <= left.rows.length; n++) {
            const pairs = s.candidates.filter((c) => c.left[0] === n);
            const yes = new Set(pairs.filter((c) => c.verdict === true).map((c) => c.right));
            const unknown = pairs.length > 0 && pairs.every((c) => c.verdict === null);
            const sofar = s.rows.flatMap((id, i) => (id[0] !== null && id[0] !== undefined && id[0] <= n ? [{ ...paired[i]!, ...(id[0] === n ? { role: 'changed' as Role } : {}) }] : []));
            steps.push({
              sheets: [source(left, 0, (r) => (r === n ? { role: 'active', lift: true } : {})), source(t, s.table, (r) => (yes.has(r) ? { role: 'done', lift: true } : {})), sheet('joined rows', sofar)],
              lines: at,
              word: 'Matching',
              what: yes.size > 0 ? `Row ${String(n)} of ${name(left)} finds ${yes.size === 1 ? 'a partner' : `${String(yes.size)} partners`} in ${name(t)}.` : keeps ? `Row ${String(n)} of ${name(left)} finds no partner, but it is kept anyway.` : `Row ${String(n)} of ${name(left)} finds no partner, so it is left out.`,
              why: s.on === null ? 'Here every row is paired with every row.' : yes.size > 0 ? `Partners are rows where ${cut(say(s.on), 190)}. ${here(s.on, left.columns.map((c) => full(left, c)), left.rows[n - 1]!, 1)}`.trim() : keeps ? `The boxes that would come from ${t.name} stay empty (NULL).` : unknown ? 'A missing value (NULL) is never equal to anything, so it cannot match.' : `Partners are rows where ${cut(say(s.on), 190)}.`,
            });
          }
          const lone = s.rows.filter((id) => id[0] === null).length;
          if (lone > 0) steps.push({ sheets: [source(left, 0), source(t, s.table), sheet('joined rows', paired.map((m, i) => (s.rows[i]?.[0] === null ? { ...m, role: 'changed' } : m)))], lines: at, word: 'Matching', what: `${rowsWord(lone)} of ${t.name} had no partner, but ${lone === 1 ? 'it is' : 'they are'} kept anyway.`, why: `The boxes that would come from ${left.name} stay empty (NULL).` });
        }
        work = paired;
        steps.push({
          sheets: [sheet('joined rows', work)],
          lines: at,
          word: 'Joined',
          what: first ? `Side by side, that makes ${rowsWord(work.length)}. From here on, only these matter.` : `The columns of ${t.name} are added in the same way. Now there ${work.length === 1 ? 'is' : 'are'} ${rowsWord(work.length)}.`,
          why: first || s.on === null ? '' : `Partners are rows where ${cut(say(s.on), 190)}.`,
          mark: true,
        });
        reached = s.table;
        break;
      }
      case 'where': {
        const at = linesFor('where');
        const verdict = new Map(s.rows.map((r) => [idKey(r.id), r.verdict]));
        const keyed: Line[] = s.rows.map((r) => ({ key: idKey(r.id), cells: cellsOf(r.id) }));
        const title = joins ? 'joined rows' : name(tables[0]!);
        const question = cut(say(s.predicate), 190);
        if (keyed.length <= ONE_BY_ONE)
          keyed.forEach((row, n) => {
            const v = verdict.get(row.key) ?? null;
            steps.push({
              sheets: [sheet(title, keyed.map((l, i) => (i > n ? l : i === n ? { ...l, role: v === true ? 'done' : 'bad', lift: true } : verdict.get(l.key) === true ? { ...l, role: 'done' } : { ...l, dim: true })))],
              lines: at,
              word: 'Filtering',
              what: `Row ${String(n + 1)}: ${v === true ? 'yes, it stays.' : v === false ? 'no, it leaves.' : 'nobody can say, so it leaves.'}`,
              why: v === null ? 'An empty value (NULL) took part, and that means "not known". A row stays only for a clear yes.' : `A row stays only when ${question}. ${here(s.predicate, columns, row.cells)}`.trim(),
            });
          });
        work = keyed.filter((l) => verdict.get(l.key) === true);
        steps.push({ sheets: [sheet(title, work)], lines: at, word: 'Filtered', what: `${rowsWord(work.length)} of ${String(keyed.length)} stayed.`, why: `These are the rows where ${question}.`, mark: true });
        break;
      }
      case 'group': {
        const at = linesFor('group by');
        const whole = s.keys.length === 0;
        const byKey = new Map(work.map((l) => [l.key, l]));
        const shades: Role[] = ['wait', 'idle'];
        const gathered = s.groups.flatMap((g, i) => g.members.map((m): Line => ({ ...(byKey.get(idKey(m)) ?? { key: idKey(m), cells: cellsOf(m) }), role: shades[i % 2] as Role })));
        steps.push({
          sheets: [sheet(whole ? 'all rows, as one group' : 'rows, gathered into groups', gathered)],
          lines: whole ? linesFor('select') : at,
          word: 'Grouping',
          what: whole ? 'All the rows are treated as one group.' : `Rows with the same ${s.keys.map((k) => keyName(k, s.selectLabels)).join(' and ')} stand together: ${String(s.groups.length)} ${s.groups.length === 1 ? 'group' : 'groups'}.`,
          why: whole ? 'We want one result for all of them, not one for each row.' : 'Neighbouring groups are drawn in two shades so you can tell them apart.',
        });
        const keyOf = (g: (typeof s.groups)[number], i: number) => (g.members[0] === undefined ? `g${String(i)}` : idKey(g.members[0]));
        // A key the SELECT also asks for is drawn once, as the answer's own column.
        const keys = whole ? [] : s.keys.flatMap((k, i) => (s.selectLabels.some((l, j) => (plainName(l) === plainName(k) || l === keyName(k, s.selectLabels)) && s.groups.every((g) => cell(g.key[i] ?? null) === cell(g.values[j] ?? null))) ? [] : [i]));
        const asked = s.selectLabels.map(plainName);
        const before = columns;
        const extra = made(s.selectLabels);
        const size = extra.some((e) => /^count\(\*\)$/i.test(items[e.at]!)) ? [] : ['rows'];
        columns = [...keys.map((i) => cut(keyName(s.keys[i]!, s.selectLabels).replace(/^\w+\./, ''), 24)), ...size, ...asked];
        const rows: Line[] = s.groups.map((g, i) => ({ key: keyOf(g, i), cells: [...keys.map((k) => g.key[k] ?? null), ...size.map(() => g.members.length), ...g.values] }));
        const beside = gathered.length <= SHOWN && before.length + columns.length <= 12;
        const results = (g: (typeof s.groups)[number]) => [...extra].sort((a, b) => Number(g.values[a.at] === null) - Number(g.values[b.at] === null)).slice(0, 2).flatMap((e) => (e.from === null ? [] : [capital(`${e.label} is ${e.from}: ${g.values[e.at] === null ? 'empty' : cut(cell(g.values[e.at] ?? null), 30)}.`)])).join(' ');
        if (rows.length <= ONE_BY_ONE && !whole)
          rows.forEach((r, n) => {
            const g = s.groups[n]!;
            const mine = new Set(g.members.map(idKey));
            const out = sheet('one row per group', rows.slice(0, n + 1).map((l, i) => (i === n ? { ...l, role: 'changed', lift: true } : l)));
            steps.push({
              sheets: beside ? [{ id: `${use.id}from`, title: 'groups', columns: before, lines: gathered.map((l) => (mine.has(l.key) ? { ...l, role: 'active', lift: true } : l)) }, out] : [out],
              lines: at,
              word: 'Counting',
              what: `The group ${g.key.map(cell).join(', ')} has ${rowsWord(g.members.length)} and becomes one row.`,
              why: results(g) || (n === 0 ? 'A whole group is squeezed into one line.' : ''),
            });
          });
        else steps.push({ sheets: [sheet('one row per group', rows)], lines: at, word: 'Counting', what: whole ? 'The whole group becomes one row.' : 'Each group becomes one row.', why: (whole && s.groups[0] !== undefined ? results(s.groups[0]) : '') || 'A whole group is squeezed into one line.' });
        if (s.having !== null) {
          const h = linesFor('having');
          steps.push({ sheets: [sheet('one row per group', rows.map((l, i) => ({ ...l, role: s.groups[i]?.kept === true ? 'done' : 'bad' })))], lines: h, word: 'Filtering', what: `A group stays only when ${cut(say(s.having), 190)}.`, why: 'This question is asked of whole groups, not of single rows.' });
        }
        columns = asked;
        work = s.groups.flatMap((g, i) => (g.kept === true ? [{ key: keyOf(g, i), cells: g.values }] : []));
        steps.push({ sheets: [sheet('selected columns', work)], lines: linesFor('select'), word: 'Selecting', what: `Only the columns we asked for are kept: ${cut(asked.join(', '), 80)}.`, mark: true });
        break;
      }
      case 'select': {
        const named = new Set(work.map((l) => l.key));
        const source = { columns, lines: work };
        const labels = s.labels.map(plainName);
        const extra = made(s.labels);
        work = s.rows.map((r, i) => ({ key: r.from !== null && named.has(idKey(r.from)) ? idKey(r.from) : `s${String(i)}`, cells: r.values }));
        columns = labels;
        // New values are worked out in front of the reader, one row at a time.
        if (extra.length > 0 && work.length <= ONE_BY_ONE && work.every((l) => named.has(l.key)))
          work.forEach((l, n) => {
            const out = sheet('answer columns', work.slice(0, n + 1).map((x, i) => (i === n ? { ...x, role: 'changed', lift: true } : x)));
            const shown = extra.slice(0, 2);
            steps.push({
              sheets: source.columns.length + labels.length <= 12 ? [{ id: `${use.id}from`, title: 'rows so far', columns: source.columns, lines: source.lines.map((x) => (x.key === l.key ? { ...x, role: 'active', lift: true } : x)) }, out] : [out],
              lines: linesFor('select'),
              word: 'Working out',
              what: `Row ${String(n + 1)}: ${shown.map((e) => `${e.label} is ${l.cells[e.at] === null ? 'empty' : cut(cell(l.cells[e.at] ?? null), 30)}`).join(' and ')}.`,
              why: shown.map((e) => capital(e.from === null ? `${e.label} is worked out from the values in this row.` : `${e.label} is ${e.from}.`)).join(' '),
            });
          });
        steps.push({ sheets: [sheet('selected columns', work)], lines: linesFor('select'), word: 'Selecting', what: `Only the columns we asked for are kept: ${cut(labels.join(', '), 80)}.`, why: 'Each row keeps its place; the other columns drop away.', mark: true });
        break;
      }
      case 'distinct':
      case 'order':
      case 'limit':
      case 'result': {
        if (s.kind === 'result' && use.closing === null) break;
        const from = s.input !== null && s.input.length === work.length ? work : s.input !== null ? carry(work, s.input) : work;
        const next = carry(from, s.rows);
        columns = s.columns.map(plainName);
        const gone = Math.max(0, from.length - next.length);
        if (s.kind === 'result') {
          const end = use.closing!(s.rows);
          steps.push({ sheets: [sheet(end.title, next.map((l) => ({ ...l, role: 'done' })))], lines: clauses.flatMap((c) => c.lines), word: end.title === 'answer' ? 'Finished' : 'Ready', what: end.what, why: end.why ?? '', mark: true });
        } else if (s.kind === 'distinct') {
          steps.push({ sheets: [sheet('without repeats', next)], lines: linesFor('select'), word: 'Removing repeats', what: gone === 0 ? 'We look for repeated rows and find none.' : `${rowsWord(gone)} said the same as another row, so ${gone === 1 ? 'it is' : 'they are'} dropped.`, mark: true });
        } else if (s.kind === 'order') {
          steps.push({ sheets: [sheet('in order', next)], lines: linesFor('order by'), word: 'Sorting', what: `The rows line up by ${cut(sortedBy((s.clause ?? '').replace(/^order by /i, '').replace(/\b[a-z_]\w*\.(?=[a-z_])/gi, '')), 90)}.`, why: 'The rows themselves do not change, only their order.', mark: true });
        } else {
          steps.push({ sheets: [sheet('first rows only', next)], lines: linesFor('limit'), word: 'Cutting', what: gone === 0 ? `We may keep only so many rows, and ${rowsWord(next.length)} ${next.length === 1 ? 'fits' : 'fit'}.` : `Only the first ${next.length === 1 ? 'row is' : `${String(next.length)} rows are`} kept. ${rowsWord(gone)} ${gone === 1 ? 'drops' : 'drop'} away.`, mark: true });
        }
        work = next;
        break;
      }
    }
  }
  void reached;
  return steps;
}

// ---------------------------------------------------------------------- a query of several parts

const asLines = (rows: ReadonlyArray<Cells>, look: (i: number) => Partial<Line> = () => ({})): Line[] => rows.map((cells, i) => ({ key: String(i + 1), cells, ...look(i) }));
const newlinesIn = (s: string) => s.split('\n').length - 1;
const SET_WORD: Readonly<Record<string, string>> = {
  UNION: 'The parts go on top of each other, and repeated rows are dropped.',
  'UNION ALL': 'The parts go on top of each other. Repeated rows are kept.',
  INTERSECT: 'Only rows found in both parts stay.',
  EXCEPT: 'Rows of the first part stay only if the second part does not have them.',
};
const WHY_WHOLE: Readonly<Record<string, string>> = {
  list: 'This small table is written inside the query itself.',
  join: 'Each row is put beside the rows it belongs with.',
  joined: 'The rows put together above are narrowed down to what was asked for.',
  offset: 'Some rows are skipped from the top, and then only so many are taken.',
  'distinct on': 'Only the first row of each group is kept, in the order the rows stand.',
};

/** A query opened part by part: each helper is built, then the question that uses it. */
export function walkView(sql: string, parts: ReadonlyArray<WalkPart>, tables: ReadonlyArray<{ readonly name: string } & Rel>): View {
  const written = sql.split('\n');
  const all = written.map((_, i) => i + 1);
  const steps: Step[] = [];
  const ready = new Map<string, Rel>();
  const several = parts.some((p) => p.role !== 'answer');
  let opened = '';
  const met = { helper: 0, inner: 0 };

  parts.forEach((p, n) => {
    const lines = Array.from({ length: p.to - p.from + 1 }, (_, i) => p.from + i);
    const id = `${String(n)}:`;
    const first = opened !== `${p.name}@${String(p.from)}`;
    opened = `${p.name}@${String(p.from)}`;
    const nth = first && (p.role === 'helper' || p.role === 'inner') ? met[p.role]++ : 0;
    const opening =
      !several || !first
        ? null
        : p.role === 'helper'
          ? nth === 0 ? { what: `First we make a helper table: ${p.name}.`, why: 'It holds an in-between result, so the next step is easier.' } : { what: `Next, another helper table: ${p.name}.`, why: '' }
          : p.role === 'inner'
            ? { what: nth === 0 ? 'First, a smaller question has to be answered.' : 'Next, another smaller question.', why: 'The main question needs its answer.' }
            : p.role === 'arm'
              ? { what: `Now ${p.name}, worked out on its own.`, why: 'The parts are put together at the end.' }
              : { what: 'Now the main question.', why: 'Everything it needs is ready.' };
    const closing = (rows: ReadonlyArray<Cells>): { title: string; what: string; why?: string } => {
      if (p.role === 'answer') return { title: 'answer', what: rows.length === 1 && rows[0]!.length === 1 ? `The answer is ${cell(rows[0]![0]!)}.` : `This is the answer: ${rowsWord(rows.length)}.` };
      if (p.role === 'helper') return { title: p.name, what: `The helper table ${p.name} is ready: ${rowsWord(rows.length)}.` };
      if (p.role === 'arm') return { title: p.name, what: `Part ${p.name.slice(5)} gives ${rowsWord(rows.length)}.` };
      const only = rows.length === 1 && rows[0]!.length === 1 ? cell(rows[0]![0]!) : null;
      return { title: 'its answer', what: only === null ? `The smaller question gives ${rowsWord(rows.length)}.` : `The smaller question's answer is ${only}.`, why: 'The main question will use it.' };
    };
    const finish = (r: Rel, beside: ReadonlyArray<Sheet> = [], why = '') => {
      const end = closing(r.rows);
      steps.push({
        sheets: [...beside, { id: `${id}end`, title: end.title, columns: r.columns, lines: asLines(r.rows, () => ({ role: 'done' })) }],
        lines: p.role === 'answer' ? all : lines,
        word: p.role === 'answer' ? 'Finished' : 'Ready',
        what: end.what,
        why: why === '' ? (end.why ?? '') : why,
        mark: true,
      });
    };

    switch (p.kind) {
      case 'trace': {
        const lead = newlinesIn(p.text.slice(0, p.text.length - p.text.trimStart().length));
        steps.push(...traceSteps(p.text, p.trace, { above: p.from - 1 - lead, id, opening, closing: p.unfinished ? null : closing }));
        const end = p.trace.stages.at(-1);
        if (!p.unfinished && end !== undefined && 'columns' in end) ready.set(p.name, { columns: end.columns, rows: end.rows });
        return;
      }
      case 'window': {
        for (const [k, w] of p.windows.entries()) steps.push(...windowSteps(w, `${id}w${String(k)}`, lines));
        finish(p.result, [], p.role === 'answer' ? '' : 'The new column can now be used like any other.');
        break;
      }
      case 'stack': {
        const kinds = [...new Set(p.words)];
        const arms = p.arms.map((a, i): Sheet => ({ id: `${id}a${String(i)}`, title: `part ${String(i + 1)}`, columns: p.result.columns, lines: asLines(a.rows) }));
        steps.push({ sheets: arms, lines, word: 'Combining', what: 'The parts are ready. Now they become one table.', why: kinds.map((w) => SET_WORD[w] ?? '').join(' ') });
        // Plain stacking is shown as it happens: one part at a time goes onto the pile.
        const total = p.arms.reduce((sum, a) => sum + a.rows.length, 0);
        if (kinds.every((w) => w === 'UNION ALL') && total <= SHOWN)
          p.arms.forEach((arm, upto) => {
            const pile = p.arms.slice(0, upto + 1).flatMap((a, i) => a.rows.map((cells, r): Line => ({ key: `${String(i)}.${String(r)}`, cells, role: i === upto ? 'changed' : 'idle' })));
            steps.push({ sheets: [{ id: `${id}pile`, title: 'one table', columns: p.result.columns, lines: pile }], lines, word: 'Combining', what: `Part ${String(upto + 1)} goes ${upto === 0 ? 'in first' : 'underneath'}: ${rowsWord(arm.rows.length)}.` });
          });
        finish(p.result);
        break;
      }
      case 'rounds': {
        const before: Line[] = [];
        p.rounds.forEach((r, i) => {
          const fresh = r.rows.map((cells, k): Line => ({ key: `${String(i)}.${String(k)}`, cells, role: 'changed', lift: true }));
          steps.push({
            sheets: [{ id: `${id}r`, title: p.name, columns: p.result.columns, lines: [...before, ...fresh] }],
            lines,
            word: i === 0 ? 'Starting' : `Round ${String(i)}`,
            what: i === 0 ? `The helper table ${p.name} starts with ${rowsWord(fresh.length)}.` : `Round ${String(i)}: the rows just added lead to ${String(fresh.length)} more.`,
            why: i === 0 ? 'It grows by itself: each round uses the rows the last round added.' : i === p.rounds.length - 1 ? 'The next round finds nothing new, so it stops here.' : '',
            mark: true,
          });
          before.push(...fresh.map((l): Line => ({ key: l.key, cells: l.cells })));
        });
        finish(p.result);
        break;
      }
      case 'whole': {
        const text = lines.map((l) => written[l - 1] ?? '').join('\n').toLowerCase();
        const read = [...tables.map((t) => [t.name, t] as const), ...ready].filter(([name]) => name !== p.name && new RegExp(`(^|\\W)${name.toLowerCase().replace(/\W/g, '\\$&')}($|\\W)`).test(text));
        const beside = read.slice(-4).map(([name, t], i): Sheet => ({ id: `${id}s${String(i)}`, title: name, columns: t.columns, lines: asLines(t.rows) }));
        if (p.reason !== 'list' && beside.length > 0 && first) steps.push({ sheets: beside, lines, word: 'Reading', what: opening?.what ?? `We start with ${read.map(([name]) => name).join(', ')}.`, why: opening?.why ?? '' });
        finish(p.result, p.reason === 'offset' || p.reason === 'distinct on' ? [] : beside, WHY_WHOLE[p.reason] ?? '');
        break;
      }
    }
    ready.set(p.name, p.result);
  });
  return toView(steps);
}

/** A window function at work: rows line up in their groups, then each gets its value in turn. */
function windowSteps(w: WalkWindow, id: string, lines: ReadonlyArray<number>): Step[] {
  const last = w.result.columns.length - 1;
  const { rows } = w.result;
  const shade = (i: number): Role => ((w.group[i] ?? 0) % 2 === 0 ? 'idle' : 'wait');
  const groups = new Set(w.group).size;
  const apart = w.partition.length > 0;
  const blank = (cells: Cells): TraceCell[] => cells.map((c, j) => (j === last ? '' : c));
  const { does, means } = called(w.call, w.order !== null);
  const sheet = (made: ReadonlyArray<Line>): Sheet => ({ id, title: apart ? 'rows in line, group by group' : 'rows in line', columns: w.result.columns, lines: made });
  const inOrder = w.order === null ? '' : ` by ${cut(sortedBy(w.order), 80)}`;
  const steps: Step[] = [
    {
      sheets: [sheet(asLines(rows.map(blank), (i) => ({ role: shade(i) })))],
      lines,
      word: 'Lining up',
      what: apart ? `Rows with the same ${cut(w.partition.map((k) => ask(k.replace(/^\w+\.(?=\w+$)/, ''))).join(' and '), 90)} stand together${inOrder === '' ? '' : `, lined up${inOrder}`}.` : `The rows line up${inOrder}.`,
      why: apart ? `That makes ${String(groups)} ${groups === 1 ? 'group' : 'groups'}, drawn in two shades. The new column, ${cut(w.label, 24)}, starts again in each.` : `A new column, ${cut(w.label, 24)}, will be filled in from top to bottom.`,
    },
  ];
  if (rows.length > ONE_BY_ONE) return [...steps, { sheets: [sheet(asLines(rows, () => ({ role: 'changed' })))], lines, word: 'Filling in', what: `Every row gets its own value: ${does}.`, why: means }];
  rows.forEach((row, n) => {
    const value = cell(row[last] ?? null);
    steps.push({
      sheets: [sheet(asLines(rows.map((r, i) => (i <= n ? r : blank(r))), (i) => (i === n ? { role: 'changed', lift: true } : { role: shade(i) })))],
      lines,
      word: 'Filling in',
      what: `Row ${String(n + 1)} gets ${value === 'NULL' ? 'an empty value' : value}: ${does}.`,
      why: apart && n > 0 && w.group[n] !== w.group[n - 1] ? 'A new group begins, so it starts again.' : n < 3 ? means : '',
    });
  });
  return steps;
}

/** A data-changing statement: the table before and after, with what differs lit. */
export function changeView(sql: string, name: string, before: Rel, after: Rel): View {
  const all = sql.split('\n').map((_, i) => i + 1);
  // The first column tells rows apart when its values are unique; otherwise whole rows are compared.
  const unique = new Set(before.rows.map((r) => JSON.stringify(r[0]))).size === before.rows.length && new Set(after.rows.map((r) => JSON.stringify(r[0]))).size === after.rows.length;
  const same = (a: Cells, b: Cells) => JSON.stringify(a) === JSON.stringify(b);
  const id = (r: Cells) => (unique ? JSON.stringify(r[0]) : JSON.stringify(r));
  const was = new Map(before.rows.map((r) => [id(r), r]));
  const kept = new Set(after.rows.map(id));
  const key = (r: Cells) => `k${id(r)}`;
  const start: Sheet = { id: 'work', title: name, columns: before.columns, lines: before.rows.map((r) => ({ key: key(r), cells: r })) };
  const removed = before.rows.filter((r) => !kept.has(id(r))).length;
  const added = after.rows.filter((r) => !was.has(id(r))).length;
  const edited = after.rows.filter((r) => was.has(id(r)) && !same(was.get(id(r)) as Cells, r)).length;
  const parts = [added > 0 ? `${rowsWord(added)} added` : '', edited > 0 ? `${rowsWord(edited)} changed` : '', removed > 0 ? `${rowsWord(removed)} removed` : ''].filter((x) => x !== '');
  const steps: Step[] = [{ sheets: [start], lines: all, word: 'Reading', what: `${name} before the change: ${rowsWord(before.rows.length)}.` }];
  const called = (r: Cells) => (unique ? `${before.columns[0] ?? ''} ${cell(r[0] ?? null)}` : r.map(cell).join(', '));
  const goes = before.rows.filter((r) => !kept.has(id(r)));
  if (removed > 0)
    (removed <= ONE_BY_ONE ? goes.map((_, n) => n) : [goes.length - 1]).forEach((n) => {
      const out = new Set(goes.slice(0, n + 1).map(id));
      steps.push({
        sheets: [{ ...start, lines: start.lines.map((l, i) => (out.has(id(before.rows[i] as Cells)) ? { ...l, role: 'bad', lift: true } : l)) }],
        lines: all,
        word: 'Removing',
        what: removed <= ONE_BY_ONE ? `The row with ${cut(called(goes[n]!), 60)} has to go.` : `${rowsWord(removed)} will be removed.`,
      });
    });
  const edits = after.rows.filter((r) => was.has(id(r)) && !same(was.get(id(r)) as Cells, r));
  if (edited > 0 && edited <= ONE_BY_ONE)
    edits.forEach((r, n) => {
      const old = was.get(id(r)) as Cells;
      const done = new Set(edits.slice(0, n + 1).map(id));
      const now = new Map(edits.map((e) => [id(e), e]));
      const says = r.flatMap((v, j) => (cell(v) === cell(old[j] ?? null) ? [] : [`${after.columns[j] ?? ''} was ${cut(cell(old[j] ?? null), 30)} and becomes ${cut(cell(v), 30)}`]));
      steps.push({
        sheets: [{ ...start, lines: before.rows.filter((b) => kept.has(id(b))).map((b) => ({ key: key(b), cells: done.has(id(b)) ? (now.get(id(b)) as Cells) : b, ...(id(b) === id(r) ? { role: 'changed' as Role, lift: true } : {}) })) }],
        lines: all,
        word: 'Changing',
        what: `${cut(called(r), 40)}: ${says.slice(0, 3).join(', ')}.`,
      });
    });
  steps.push({ sheets: [{ id: 'work', title: name, columns: after.columns, lines: after.rows.map((r) => ({ key: key(r), cells: r, ...(!was.has(id(r)) || !same(was.get(id(r)) as Cells, r) ? { role: 'changed' as Role, lift: true } : {}) })) }], lines: all, word: 'Changed', what: parts.length === 0 ? 'Nothing in the table changed.' : `${parts.join(', ')}.`, why: 'This is the table after the change.', mark: true });
  steps.push({ sheets: [{ id: 'work', title: name, columns: after.columns, lines: after.rows.map((r) => ({ key: key(r), cells: r, role: 'done' })) }], lines: all, word: 'Finished', what: `${name} now has ${rowsWord(after.rows.length)}.`, mark: true });
  return toView(steps);
}
