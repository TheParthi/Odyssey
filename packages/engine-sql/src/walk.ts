/**
 * A whole query, opened part by part.
 *
 * `traceQuery` follows one plain SELECT. Most real questions are several of them: helper tables in
 * a WITH clause, a query in the FROM clause, two results stacked by UNION, a window function. A
 * walk opens each part in the order it is needed and keeps its result as a temporary table, so the
 * next part can be traced as a plain SELECT over real rows.
 *
 * Every row in a walk is one PostgreSQL returned. A part this module cannot open is run whole and
 * shown as its result; it is never guessed at.
 */

import { splitTopLevel, parseSelectList, traceQuery, withoutSubqueries, type LogicalTrace, type TraceCell } from './logical-trace.js';

export interface WalkRelation {
  readonly columns: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<ReadonlyArray<TraceCell>>;
}

export interface WalkWindow {
  /** The function as written, without its OVER clause: `row_number()`, `sum(salary)`. */
  readonly call: string;
  readonly label: string;
  readonly partition: ReadonlyArray<string>;
  readonly order: string | null;
  /** The rows in the order the function reads them. The last column is the function's value. */
  readonly result: WalkRelation;
  /** The partition each row belongs to, counted from 1. */
  readonly group: ReadonlyArray<number>;
}

interface Placed {
  /** What this part makes: a helper table's name, `part 2` of a set operation, or the answer. */
  readonly name: string;
  readonly role: 'helper' | 'inner' | 'arm' | 'answer';
  /** 1-based lines of the query this part is written on. */
  readonly from: number;
  readonly to: number;
}
export type WalkPart = Placed &
  (
    | { readonly kind: 'trace'; readonly text: string; readonly trace: Extract<LogicalTrace, { ok: true }>; /** More happens to these rows before the part is complete. */ readonly unfinished: boolean }
    | { readonly kind: 'window'; readonly windows: ReadonlyArray<WalkWindow>; readonly result: WalkRelation }
    | { readonly kind: 'stack'; readonly words: ReadonlyArray<string>; readonly arms: ReadonlyArray<WalkRelation>; readonly result: WalkRelation }
    | { readonly kind: 'rounds'; readonly rounds: ReadonlyArray<WalkRelation>; readonly result: WalkRelation }
    | { readonly kind: 'whole'; readonly reason: string; readonly result: WalkRelation }
  );

export interface WalkAccess {
  query(sql: string): Promise<WalkRelation>;
  exec(sql: string): Promise<unknown>;
}

const ROUNDS = 60;

/** Comments become spaces, so every position still points at the same line. */
const blankComments = (sql: string) => sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const newlines = (s: string) => s.replace(/[^\n]/g, '');

/** Calls `see` for every character outside quotes, with the bracket depth it stands at. Return true to stop. */
function scan(text: string, see: (i: number, depth: number) => boolean | void, from = 0): void {
  let depth = 0;
  let quote: string | null = null;
  for (let i = from; i < text.length; i++) {
    const c = text[i]!;
    if (quote !== null) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      continue;
    }
    if (c === ')') depth--;
    if (see(i, depth) === true) return;
    if (c === '(') depth++;
  }
}

/** The position of the bracket that closes the one at `open`. */
function closing(text: string, open: number): number {
  let at = -1;
  scan(text, (i, d) => {
    if (d === 0 && text[i] === ')' && i > open) {
      at = i;
      return true;
    }
    return false;
  }, open);
  return at;
}

const wordAt = (text: string, i: number, re: RegExp): RegExpExecArray | null => (/\w/.test(text[i - 1] ?? ' ') ? null : re.exec(text.slice(i)));

/** Where the top-level keywords of a SELECT stand. */
function marks(text: string): Array<{ readonly word: string; readonly at: number; readonly end: number }> {
  const out: Array<{ word: string; at: number; end: number }> = [];
  let skip = 0;
  scan(text, (i, d) => {
    if (d !== 0 || i < skip) return;
    const m = wordAt(text, i, /^(select|from|where|group\s+by|having|window|order\s+by|limit|offset)\b/i);
    if (m === null) return;
    out.push({ word: m[1]!.toLowerCase().replace(/\s+/g, ' '), at: i, end: i + m[0].length });
    skip = i + m[0].length;
  });
  return out;
}

function setCuts(text: string): Array<{ at: number; end: number; word: string }> {
  const cuts: Array<{ at: number; end: number; word: string }> = [];
  scan(text, (i, d) => {
    if (d !== 0) return;
    const m = wordAt(text, i, /^(union|intersect|except)(\s+all)?\b/i);
    if (m !== null) cuts.push({ at: i, end: i + m[0].length, word: m[0].toUpperCase().replace(/\s+/g, ' ') });
  });
  return cuts;
}

export async function walkQuery(rawSql: string, db: WalkAccess): Promise<ReadonlyArray<WalkPart>> {
  const whole = blankComments(rawSql).replace(/[;\s]+$/, '');
  const parts: WalkPart[] = [];
  const made: string[] = [];
  let inner = 0;

  const lineOf = (at: number) => whole.slice(0, at).split('\n').length;
  /** Lines of a stretch of the original text: every nested text keeps the offset it started at. */
  const span = (text: string, at: number) => {
    const lead = text.length - text.trimStart().length;
    return { from: lineOf(at + lead), to: lineOf(at + Math.max(lead, text.trimEnd().length - 1)) };
  };
  const keep = async (name: string, columns: string, body: string) => {
    await db.exec(`drop table if exists pg_temp.${name}`);
    await db.exec(`create temp table ${name}${columns} as ${body}`);
    if (!made.includes(name)) made.push(name);
  };

  /** Opens one query. `at` is where its text starts in the original. */
  const open = async (text: string, at: number, name: string, role: Placed['role']): Promise<void> => {
    const lead = text.length - text.trimStart().length;
    if (text[lead] === '(' && closing(text, lead) === text.trimEnd().length - 1) return open(text.slice(lead + 1, text.trimEnd().length - 1), at + lead + 1, name, role);

    // ---- helper tables
    const head = /^\s*with\s+(recursive\s+)?/i.exec(text);
    if (head !== null) {
      let i = head[0].length;
      for (;;) {
        const m = /^\s*(\w+)\s*(\([^)]*\))?\s*as\s*(?:not\s+materialized\s*|materialized\s*)?\(/i.exec(text.slice(i));
        if (m === null) return plain(text, at, name, role, 'This WITH clause is written in a way the walk does not read.');
        const start = i + m[0].length;
        const end = closing(text, start - 1);
        if (end < 0) return plain(text, at, name, role, 'A bracket is missing.');
        const helper = m[1]!.toLowerCase();
        const body = text.slice(start, end);
        if (head[1] !== undefined && new RegExp(`\\b${helper}\\b`, 'i').test(body)) await rounds(body, at + start, helper, m[2] ?? '');
        else {
          await open(body, at + start, helper, 'helper');
          await keep(helper, m[2] ?? '', body);
        }
        i = end + 1;
        const comma = /^\s*,/.exec(text.slice(i));
        if (comma === null) break;
        i += comma[0].length;
      }
      return open(text.slice(i), at + i, name, role);
    }

    // ---- UNION, INTERSECT, EXCEPT
    const cuts = setCuts(text);
    if (cuts.length > 0) {
      const edges = [0, ...cuts.flatMap((c) => [c.at, c.end]), text.length];
      const arms: WalkRelation[] = [];
      for (let k = 0; k < edges.length; k += 2) {
        let arm = text.slice(edges[k]!, edges[k + 1]!);
        // A sort or a limit after the last part belongs to the whole.
        if (k === edges.length - 2 && !arm.trimStart().startsWith('(')) arm = arm.slice(0, marks(arm).find((m) => m.word === 'order by' || m.word === 'limit')?.at ?? arm.length);
        const bare = /^\s*\(/.test(arm) ? arm.slice(0, closing(arm, arm.indexOf('(')) + 1) : arm;
        await open(bare, at + edges[k]!, `part ${String(k / 2 + 1)}`, 'arm');
        arms.push(await db.query(bare));
      }
      parts.push({ name, role, ...span(text, at), kind: 'stack', words: cuts.map((c) => c.word), arms, result: await db.query(text) });
      return;
    }
    return select(text, at, name, role);
  };

  /** A helper table that reads itself: the first rows, then round after round until one adds nothing. */
  const rounds = async (body: string, at: number, name: string, columns: string): Promise<void> => {
    const place = { name, role: 'helper' as const, ...span(body, at) };
    const cut = setCuts(body)[0];
    if (cut === undefined) throw new Error('A recursive WITH needs a UNION.');
    const step = body.slice(cut.end);
    const repeats = cut.word.endsWith('ALL');
    const seen: WalkRelation[] = [];
    const now = `${name}`;
    const all = `__all_${name}`;
    const next = `__next_${name}`;
    await keep(now, columns, body.slice(0, cut.at));
    await keep(all, '', `select * from ${now}`);
    seen.push(await db.query(`select * from ${now}`));
    for (let k = 0; k < ROUNDS; k++) {
      await db.exec(`drop table if exists pg_temp.${next}`);
      await db.exec(`create temp table ${next} (like ${now})`);
      if (!made.includes(next)) made.push(next);
      await db.exec(`insert into ${next} ${step}${repeats ? '' : ` except select * from ${all}`}`);
      const got = await db.query(`select * from ${next}`);
      if (got.rows.length === 0) break;
      seen.push(got);
      await db.exec(`insert into ${all} select * from ${next}`);
      await db.exec(`truncate ${now}`);
      await db.exec(`insert into ${now} select * from ${next}`);
    }
    await db.exec(`truncate ${now}`);
    await db.exec(`insert into ${now} select * from ${all}`);
    parts.push({ ...place, kind: 'rounds', rounds: seen, result: await db.query(`select * from ${now}`) });
  };

  /** One SELECT: its FROM queries and free-standing inner questions first, then its own rows. */
  const select = async (written: string, at: number, name: string, role: Placed['role']): Promise<void> => {
    let text = written;
    const from = marks(text).find((m) => m.word === 'from');

    // Inner questions that stand on their own are answered first. One that asks about the outer row cannot run alone.
    const outside: Array<{ start: number; end: number }> = [];
    scan(text, (i) => {
      if (text[i] === '(' && /^\(\s*select\b/i.test(text.slice(i)) && !outside.some((o) => i < o.end)) outside.push({ start: i, end: closing(text, i) + 1 });
    });
    const fromEnd = from === undefined ? 0 : (marks(text).find((m) => m.at > from.at)?.at ?? text.length);
    const told = new Set<string>();
    for (const o of outside) {
      if (from !== undefined && o.start > from.at && o.end <= fromEnd && !/\bon\b[^()]*$/i.test(text.slice(from.end, o.start))) continue;
      const body = text.slice(o.start + 1, o.end - 1);
      const key = body.replace(/\s+/g, ' ').trim();
      if (told.has(key)) continue;
      told.add(key);
      try {
        await db.query(body);
      } catch {
        continue;
      }
      await open(body, at + o.start + 1, `inner question${++inner === 1 ? '' : ` ${String(inner)}`}`, 'inner');
    }

    // ---- queries, lists and number series standing where a table would
    if (from !== undefined) {
      let clause = text.slice(from.end, fromEnd);
      const before = from.end;
      let moved = 0;
      for (let guard = 0; guard < 12; guard++) {
        const hit = derived(clause);
        if (hit === null) break;
        const source = clause.slice(hit.start, hit.end);
        // Text already replaced keeps its line breaks, not its length: lines are found from the original.
        const original = written.indexOf(hit.body, 0);
        // One that looks at the row beside it cannot stand alone; the FROM clause is then shown whole.
        try {
          await db.query(hit.query ? hit.body : `select * from ${hit.body} as ${hit.alias}${hit.columns}`);
        } catch {
          break;
        }
        if (hit.query) await open(hit.body, at + Math.max(0, original), hit.alias, 'helper');
        await keep(hit.alias, hit.query ? hit.columns : '', hit.query ? hit.body : `select * from ${hit.body} as ${hit.alias}${hit.columns}`);
        if (!hit.query) parts.push({ name: hit.alias, role: 'helper', ...span(hit.body, at + Math.max(0, original)), kind: 'whole', reason: 'list', result: await db.query(`select * from ${hit.alias}`) });
        clause = `${clause.slice(0, hit.start)}${hit.alias} ${newlines(source)}${clause.slice(hit.end)}`;
        moved++;
      }
      const commas = splitTopLevel(clause, ',');
      if (commas.length > 1) clause = clause.replace(/[\s\S]+/, () => joinCommas(clause));
      if (moved > 0 || commas.length > 1) text = `${text.slice(0, before)}${clause}${text.slice(fromEnd)}`;
    }

    const place = { name, role, ...span(written, at) };
    const found = marks(text);
    const start = found[0];
    const fromAt = found.find((m) => m.word === 'from');
    const list = fromAt === undefined || start === undefined ? null : parseSelectList(text.slice(start.end, fromAt.at));
    const isWindow = (e: string) => /\bover\s*\(/i.test(withoutSubqueries(e));
    if (list !== null && fromAt !== undefined && list.items.some((i) => isWindow(i.expr))) {
      const tail = found.find((m) => m.word === 'order by' || m.word === 'limit')?.at ?? text.length;
      const body = text.slice(fromAt.at, tail);
      const item = (i: { expr: string; alias: string | null; aliasSql?: string }) => (i.alias === null ? i.expr : `${i.expr} as ${i.aliasSql ?? i.alias}`);
      const plainItems = list.items.filter((i) => !isWindow(i.expr));
      const specs = list.items.filter((i) => isWindow(i.expr)).map((i) => ({ label: i.alias ?? i.label, ...windowOf(i.expr) }));
      const bare = (e: string) => e.replace(/\s+(asc|desc)\b/gi, '').replace(/\s+nulls\s+(first|last)\b/gi, '').trim();
      const keys = [...new Set(specs.flatMap((s) => [...s.partition, ...(s.order === null ? [] : splitTopLevel(s.order, ',').map(bare))]))];
      const has = (e: string) => plainItems.some((i) => i.expr.replace(/\s+/g, '') === e.replace(/\s+/g, '') || i.expr.endsWith(`.${e}`) || /(^|\.)\*$/.test(i.expr));
      const shown = [...keys.filter((k) => !has(k)).map((k) => (/^[\w.]+$/.test(k) ? k : `${k} as "${k.replace(/"/g, '').slice(0, 40)}"`)), ...plainItems.map(item)].join(', ');
      // The rows the functions will read: the same query without them, traced like any other.
      const base = `select ${shown} ${body}`;
      const line = newlines(text.slice(start!.at, fromAt.at));
      const traced = await traceQuery(`select ${shown}${line === '' ? ' ' : line}${body}`, (q) => db.query(q));
      if (traced.ok) parts.push({ ...place, kind: 'trace', text: `${text.slice(0, start!.at)}select ${shown}${line === '' ? ' ' : line}${body}`, trace: traced, unfinished: true });
      else parts.push({ ...place, kind: 'whole', reason: traced.reason, result: await db.query(base) });
      const windows: WalkWindow[] = [];
      const items = list.items.filter((i) => isWindow(i.expr));
      for (const [k, s] of specs.entries()) {
        const turn = [...s.partition, ...(s.order === null ? [] : [s.order])].join(', ');
        const part = s.partition.length === 0 ? '1' : `dense_rank() over (order by ${s.partition.join(', ')})`;
        const r = await db.query(`select ${part} as __group, ${shown}, ${items[k]!.expr} as __value ${body}${turn === '' ? '' : ` order by ${turn}`}`);
        windows.push({ call: s.call, label: s.label, partition: s.partition, order: s.order, group: r.rows.map((row) => Number(row[0])), result: { columns: [...r.columns.slice(1, -1), s.label], rows: r.rows.map((row) => row.slice(1)) } });
      }
      parts.push({ ...place, kind: 'window', windows, result: await db.query(text) });
      return;
    }

    // Skipping rows and DISTINCT ON come last: the rows they work on are traced, then what is left is shown.
    const skip = found.find((m) => m.word === 'offset');
    const on = start === undefined ? null : /^\s*distinct\s+on\s*(?=\()/i.exec(text.slice(start.end));
    if (skip !== undefined || on !== null) {
      let base = text;
      if (skip !== undefined) base = base.slice(0, found.find((m) => m.word === 'limit')?.at ?? skip.at);
      if (on !== null && start !== undefined) base = `${base.slice(0, start.end)} ${base.slice(closing(base, start.end + on[0].length) + 1)}`;
      const first = await traceQuery(base, (q) => db.query(q));
      if (first.ok) parts.push({ ...place, kind: 'trace', text: base, trace: first, unfinished: true });
      return plain(text, at, name, role, on !== null ? 'distinct on' : 'offset', written);
    }
    if (fromAt !== undefined && /\b(natural|using|lateral)\b/i.test(text.slice(fromAt.end, found.find((m) => m.at > fromAt.at)?.at ?? text.length))) {
      const clause = text.slice(fromAt.end, found.find((m) => m.at > fromAt.at)?.at ?? text.length);
      parts.push({ name: 'joined rows', role: 'helper', ...span(clause, at + fromAt.end), kind: 'whole', reason: 'join', result: await db.query(`select * from ${clause}`) });
      return plain(text, at, name, role, 'joined', written);
    }
    const traced = await traceQuery(text, (q) => db.query(q));
    if (traced.ok) parts.push({ ...place, kind: 'trace', text, trace: traced, unfinished: false });
    else await plain(text, at, name, role, traced.reason, written);
  };

  const plain = async (text: string, at: number, name: string, role: Placed['role'], reason: string, written = text): Promise<void> => {
    parts.push({ name, role, ...span(written, at), kind: 'whole', reason, result: await db.query(text) });
  };

  try {
    // Asked before any helper table exists: this is the query's own answer, and the walk must end in it.
    const answer = await db.query(whole);
    await open(whole, 0, 'answer', 'answer');
    const last = parts.at(-1)!;
    const end = last.kind === 'trace' ? last.trace.stages.at(-1)! : last.result;
    const same = (rows: WalkRelation['rows']) => rows.map((r) => JSON.stringify(r)).sort().join('\n');
    if (!('rows' in end) || same(end.rows as WalkRelation['rows']) !== same(answer.rows)) return [{ name: 'answer', role: 'answer', from: 1, to: lineOf(whole.length), kind: 'whole', reason: 'The parts did not add up to the query’s answer, so only the answer is shown.', result: answer }];
    // Without ORDER BY the same rows may come back in another order; the answer's own order is shown.
    parts[parts.length - 1] = last.kind === 'trace' ? { ...last, trace: { ...last.trace, stages: [...last.trace.stages.slice(0, -1), { kind: 'result', clause: null, columns: answer.columns, rows: answer.rows, input: null }] } } : { ...last, result: answer };
    return parts;
  } finally {
    for (const t of made) await db.exec(`drop table if exists pg_temp.${t}`);
  }
}

/** `a, b` in FROM means every row of one with every row of the other: the same as CROSS JOIN. */
function joinCommas(clause: string): string {
  let out = '';
  let last = 0;
  scan(clause, (i, d) => {
    if (d === 0 && clause[i] === ',') {
      out += `${clause.slice(last, i)} cross join `;
      last = i + 1;
    }
  });
  return out + clause.slice(last);
}

interface Derived {
  readonly start: number;
  readonly end: number;
  readonly body: string;
  readonly alias: string;
  readonly columns: string;
  readonly query: boolean;
}
const NOT_ALIAS = /^(on|join|inner|left|right|full|cross|natural|where|using|lateral|with)$/i;

/** The first thing in a FROM clause that is not a table's name: a bracketed query, VALUES, or a function. */
function derived(clause: string): Derived | null {
  let found: Derived | null = null;
  scan(clause, (i, d) => {
    if (d !== 0 || clause[i] !== '(') return false;
    const before = /(\w+)\s*$/.exec(clause.slice(0, i))?.[1];
    const series = before !== undefined && /^(generate_series|unnest|regexp_split_to_table)$/i.test(before);
    const opens = series || ((before === undefined || /^join$/i.test(before) || /,\s*$/.test(clause.slice(0, i))) && /^\(\s*(select|with|values|\()/i.test(clause.slice(i)));
    if (!opens || /\blateral\s*(\w+\s*)?$/i.test(clause.slice(0, i))) return false;
    const close = closing(clause, i);
    const alias = /^\s*(?:as\s+)?(\w+)\s*(\([^)]*\))?/i.exec(clause.slice(close + 1));
    if (close < 0 || alias === null || NOT_ALIAS.test(alias[1]!)) return false;
    const start = series ? clause.slice(0, i).search(/\w+\s*$/) : i;
    const isQuery = !series && /^\(\s*(select|with|\()/i.test(clause.slice(i));
    found = { start, end: close + 1 + alias[0].length, body: series ? clause.slice(start, close + 1) : isQuery ? clause.slice(i + 1, close) : clause.slice(i, close + 1), alias: alias[1]!.toLowerCase(), columns: alias[2] ?? '', query: isQuery };
    return true;
  });
  return found;
}

/** The first window function of an expression: what it calls, and over which rows in which order. */
function windowOf(expr: string): { call: string; partition: string[]; order: string | null } {
  const m = /\bover\s*\(/i.exec(expr)!;
  const open = m.index + m[0].length - 1;
  const spec = expr.slice(open + 1, closing(expr, open));
  const by = (re: RegExp): number => {
    let at = -1;
    scan(spec, (i, d) => {
      if (d === 0 && wordAt(spec, i, re) !== null) {
        at = i;
        return true;
      }
      return false;
    });
    return at;
  };
  const order = by(/^order\s+by\b/i);
  const frame = by(/^(rows|range|groups)\b/i);
  const cut = spec.length;
  const part = /^\s*partition\s+by\b/i.exec(spec);
  const orderText = order < 0 ? null : spec.slice(order, frame < 0 ? cut : frame).replace(/^order\s+by\s+/i, '').replace(/\s+/g, ' ').trim();
  // The call itself: the bracketed arguments just before OVER, and the name before them.
  const head = expr.slice(0, m.index).replace(/\s+filter\s*\([^)]*\)\s*$/i, '').trimEnd();
  let depth = 0;
  let i = head.length - 1;
  for (; i >= 0; i--) {
    if (head[i] === ')') depth++;
    else if (head[i] === '(' && --depth === 0) break;
  }
  const name = /(\w+)\s*$/.exec(head.slice(0, i));
  return {
    call: (name === null ? head : head.slice(name.index)).replace(/\s+/g, ' '),
    partition: part === null ? [] : splitTopLevel(spec.slice(part[0].length, order >= 0 ? order : frame >= 0 ? frame : cut), ',').map((p) => p.replace(/\s+/g, ' ').trim()),
    order: orderText,
  };
}
