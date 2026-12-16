import type { DataPanel, Viz } from '../types.js';
import type { ShownValue } from './trace-learner.js';

/**
 * The learner's plain data at each step: arrays, strings and tables, drawn from the values the run
 * recorded. What a picture claims about them (a pointer, a named cell) is read from how the
 * learner's own code uses the variable, never from the variable's name alone. A value that was cut
 * short says so; anything that cannot be read is left to the variable table.
 */

export interface DataStep {
  readonly line?: number;
  readonly vars: ReadonlyArray<readonly [string, ShownValue]>;
}

/** The most panels, rows and columns drawn at one step. */
const PANELS_SHOWN = 6;
const GRID_SHOWN = 24;
const ROW_SHOWN = 48;
const MAP_SHOWN = 24;

const esc = (s: string): string => s.replace(/[.$]/g, '\\$&');

const isPython = (source: string): boolean => /^\s*def \w+\s*\(.*\)\s*(->.*)?:\s*(#.*)?$/m.test(source);

/** The code with comments and string contents blanked, line numbers kept, so a mention in prose counts for nothing. */
export function codeOnly(source: string): string {
  const python = isPython(source);
  const re = python ? /("""[\s\S]*?"""|'''[\s\S]*?''')|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#.*)/g : /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\/\/.*)/g;
  return source.replace(re, (all: string) => all.replace(/[^\n]/g, ' '));
}

/** The variable an index expression stands at: `i`, `i - 1`, `head++`. A sum or a remainder stands at none of its parts. */
function standsAt(expression: string): string | null {
  const m = /^\s*(?:\+\+|--)?\s*([A-Za-z_]\w*)\s*(?:\+\+|--)?\s*(?:[+-]\s*\d+)?\s*$/.exec(expression) ?? /^\s*\d+\s*\+\s*([A-Za-z_]\w*)\s*$/.exec(expression);
  return m?.[1] ?? null;
}

/**
 * The names the code uses as a position in `name` (`name[i]`, `name.charAt(i - 1)`), plus the names
 * those are copied from or are halfway between. Only this variable's own subscripts count.
 */
export function positionNames(code: string, name: string): ReadonlySet<string> {
  const out = new Set<string>();
  const uses = new RegExp(`(?<![\\w$.])${esc(name)}\\s*(?:\\[([^\\[\\]]*)\\]|\\.\\s*(?:charAt|charCodeAt|codePointAt|at)\\s*\\(([^()]*)\\))`, 'g');
  for (const m of code.matchAll(uses)) {
    const at = standsAt(m[1] ?? m[2] ?? '');
    if (at !== null) out.add(at);
  }
  for (let size = -1; size !== out.size; ) {
    size = out.size;
    for (const n of [...out]) {
      for (const m of code.matchAll(new RegExp(`(?<![\\w$.])${esc(n)}\\s*=(?![=>])([^;\\n{}]*)`, 'g'))) {
        const value = m[1] ?? '';
        // `mid = (lo + hi) >> 1` makes `lo` and `hi` positions too.
        if (/(?:>>>?\s*1|\/\/?\s*2)(?![\w.])/.test(value)) for (const id of value.matchAll(/(?<![.\w$])[A-Za-z_]\w*(?![\w$]|\s*[([.])/g)) out.add(id[0]);
        else {
          // A plain copy (`j = start`) stands where it was copied from; `last = size - 1` says nothing about `size`.
          const from = /^\s*([A-Za-z_]\w*)\s*(?:,|$)/.exec(value)?.[1];
          if (from !== undefined) out.add(from);
        }
      }
    }
  }
  return out;
}

const primitive = (s: ShownValue): string | null => (s.kind === 'primitive' ? s.text : null);

/** A recorded value as it reads in a cell: strings without their quotes, Infinity as its sign. */
export function cellText(s: ShownValue): string {
  const t = s.kind === 'primitive' || s.kind === 'seen' ? s.text : '…';
  if (t === 'Infinity') return '∞';
  if (t === '-Infinity') return '−∞';
  if (t.length > 2 && t.startsWith('"') && t.endsWith('"')) {
    try {
      const plain = JSON.parse(t) as string;
      if (plain.trim() !== '') return plain.length > 12 ? `${plain.slice(0, 11)}…` : plain;
    } catch {
      return t;
    }
  }
  return t.length > 14 ? `${t.slice(0, 13)}…` : t;
}

const intOf = (s: ShownValue | undefined): number | null => (s?.kind === 'primitive' && /^-?\d+$/.test(s.text) ? Number(s.text) : null);

/** A string the code reads a character at a time. */
const readsCharacters = (code: string, name: string): boolean =>
  new RegExp(`(?<![\\w$.])${esc(name)}\\s*(?:\\[|\\.\\s*(?:charAt|charCodeAt|codePointAt|toCharArray|at)\\s*\\()|\\b(?:of|in)\\s+${esc(name)}(?![\\w$.\\[(])|:\\s*${esc(name)}\\s*\\)`).test(code);

/** A set, going by how the code made it: its items have no positions. */
const declaredSet = (code: string, name: string): boolean =>
  new RegExp(`(?<![\\w$.])${esc(name)}\\s*=\\s*(?:set\\s*\\(|new\\s+\\w*Set\\b)|Set\\s*<[^;=()]*>\\s*&?\\s*${esc(name)}(?![\\w$])|\\b(?:unordered_)?(?:multi)?set\\s*<[^;=()]*>\\s*&?\\s*${esc(name)}(?![\\w$])`).test(code);

/** A plain object or dictionary the code looks things up in; a record such as `{type: 'pop'}` is not. */
const usedAsMap = (code: string, name: string): boolean =>
  new RegExp(
    `(?<![\\w$.])${esc(name)}\\s*(?:\\[|\\.\\s*(?:get|put|containsKey|getOrDefault|count|find|items|keys|values)\\b|=\\s*(?:\\{\\s*\\}|dict\\s*\\(|defaultdict\\s*\\(|Counter\\s*\\(|Object\\.create\\b))|\\bin\\s+${esc(name)}(?![\\w$.\\[(])|(?:Map|map)\\s*<[^;=()]*>\\s*&?\\s*${esc(name)}(?![\\w$])`,
  ).test(code);

type End = 'start' | 'end';

/**
 * How the code adds to and removes from `name`, read from the calls it makes on it. Which end a
 * call works on depends on the declared type: `push` on a Java deque adds at the front.
 */
export function endsUsed(code: string, name: string): { readonly use: 'stack' | 'queue' | 'deque'; readonly out: End } | null {
  const n = esc(name);
  const javaDeque = new RegExp(`(?:Deque|LinkedList)\\s*<[^;=()]*>\\s*${n}(?![\\w$])|(?<![\\w$.])${n}\\s*=\\s*new\\s+(?:ArrayDeque|LinkedList)\\b`).test(code);
  const cppQueue = new RegExp(`(?<![\\w$])queue\\s*<[^;()]*>\\s*&?\\s*${n}(?![\\w$])`).test(code);
  const adds = new Set<End>();
  const takes = new Set<End>();
  for (const m of code.matchAll(new RegExp(`(?<![\\w$.])${n}\\s*(?:\\.|->)\\s*(\\w+)\\s*\\(\\s*(0\\s*[,)]|\\))?`, 'g'))) {
    const call = m[1]!;
    const first = m[2]?.startsWith('0') === true;
    if (call === 'push') adds.add(javaDeque ? 'start' : 'end');
    else if (['push_back', 'emplace_back', 'append', 'add', 'addLast', 'offer', 'offerLast'].includes(call)) adds.add('end');
    else if (['unshift', 'addFirst', 'offerFirst', 'push_front', 'appendleft'].includes(call) || (call === 'insert' && first)) adds.add('start');
    else if (call === 'pop') takes.add(javaDeque || cppQueue || first ? 'start' : 'end');
    else if (['shift', 'popleft', 'poll', 'pollFirst', 'remove_first', 'removeFirst', 'pop_front'].includes(call)) takes.add('start');
    else if (['pop_back', 'pollLast', 'removeLast'].includes(call)) takes.add('end');
    else if (call === 'emplace') adds.add('end');
  }
  const [out] = takes;
  if (out === undefined || adds.size === 0) return null;
  if (takes.size > 1 || adds.size > 1) return { use: 'deque', out };
  return { use: adds.has(out) ? 'stack' : 'queue', out };
}

/**
 * Whether `name` is a binary tree by position, going by the code: a library heap, or index
 * arithmetic that reaches both children of a node (or a node's parent) in this array.
 */
export function treeLayout(code: string, name: string): { readonly root: 0 | 1; readonly by: 'library' | 'code' } | null {
  const n = esc(name);
  const library = new RegExp(`\\bheap(?:push|pop|ify|replace|pushpop)\\s*\\(\\s*${n}(?![\\w$.\\[])|(?:PriorityQueue|priority_queue)\\s*<[^;()]*>\\s*&?\\s*${n}(?![\\w$])|(?<![\\w$.])${n}\\s*=\\s*new\\s+PriorityQueue\\b`);
  if (library.test(code)) return { root: 0, by: 'library' };

  // Every expression used as an index of this array, following index variables to what they were set to.
  const subscripts = [...code.matchAll(new RegExp(`(?<![\\w$.])${n}\\s*\\[([^\\[\\]]*)\\]`, 'g'))].map((m) => m[1]!);
  if (subscripts.length === 0) return null;
  const expressions = new Set(subscripts.map((e) => e.replace(/\s+/g, '')));
  const followed = new Set<string>();
  const queue = [...expressions];
  for (const e of queue) {
    for (const [word] of e.matchAll(/(?<![.\w$])[A-Za-z_]\w*/g)) {
      if (followed.has(word)) continue;
      followed.add(word);
      for (const m of code.matchAll(new RegExp(`(?<![\\w$.])${word}\\s*=(?![=>])([^;,\\n{}]*)`, 'g'))) {
        const value = m[1]!.replace(/\s+/g, '').replace(/Math\.floor|^int\b/g, '');
        expressions.add(value);
        expressions.add(`${word}:=${value}`);
        queue.push(value);
      }
    }
  }
  const all = [...expressions];
  const some = (re: RegExp) => all.some((e) => re.test(e));
  const twice = String.raw`(?:\(*(?:2\*[\w.]+|[\w.]+\*2|[\w.]+<<1)\)*)`;
  const left0 = all.flatMap((e) => new RegExp(`^([\\w.]+):=${twice}[+|]1$`).exec(e)?.[1] ?? []);
  const has0Left = some(new RegExp(`^${twice}[+|]1$`));
  const has0Right = some(new RegExp(`^${twice}\\+2$`)) || left0.some((l) => some(new RegExp(`^(?:${esc(l)}\\+1|\\+\\+${esc(l)}|${esc(l)}\\+\\+)$`)) || code.includes(`${l}++`));
  const parent0 = some(/\([\w.]+-1\)\)*(?:>>>?1|\/\/?2)/);
  if (has0Left && (has0Right || parent0)) return { root: 0, by: 'code' };
  const evenChild = some(new RegExp(`^${twice}$`));
  const oddChild = has0Left || some(new RegExp(`^${twice}\\^1$`));
  return evenChild && oddChild ? { root: 1, by: 'code' } : null;
}

/** An array the code walks by the lowest set bit of its index. */
export function isFenwick(code: string, name: string): boolean {
  const lowbit = [...code.matchAll(/(?<![.\w$])([A-Za-z_]\w*)\s*&\s*\(?\s*(?:-\s*\1(?![\w$])|~\s*\1\s*\+\s*1)/g)].map((m) => m[1]!);
  return lowbit.some((i) => new RegExp(`(?<![\\w$.])${esc(name)}\\s*\\[\\s*${i}\\s*\\]`).test(code));
}

/**
 * The names whose bits the code works with: operands of `^ & | ~`, the value being shifted, and
 * what is set from such an expression. Empty unless the code really has a bit operator; halving an
 * index with `>> 1` alone is not one, and `&&`, `||` and a C++ reference are not either.
 */
export function bitNames(code: string): ReadonlySet<string> {
  const bare = code.replace(/&&|\|\|/g, ' @@ ').replace(/(\b(?:int|long|auto|bool|char|double|float|string|size_t)|>)\s*&/g, '$1 ');
  const binary = /\^|~|<<|(?<=[\w\])]\s*)[&|]|\b(?:bitCount|__builtin_popcount\w*|popcount)\s*\(/;
  const names = new Set<string>();
  if (!binary.test(bare)) return names;
  const add = (re: RegExp) => {
    for (const m of bare.matchAll(re)) names.add(m[1]!);
  };
  // `a[i] & x`, `f(y) | 1`: only a plain name next to the operator is taken.
  add(/(?<![.\w$])([A-Za-z_]\w*)\s*(?=[\^&|]|<<|>>)/g);
  add(/(?:[\^|~]=?|(?<=[\w\])]\s*)&=?)\s*(?:\(\s*)?-?\s*([A-Za-z_]\w*)(?![\w$]|\s*[([.])/g);
  add(/(?<![.\w$])([A-Za-z_]\w*)\s*=(?![=>])[^;\n,]*(?:\^|~|<<|(?<=[\w\])]\s*)[&|])/g);
  add(/\b(?:bitCount|__builtin_popcount\w*|popcount)\s*\(\s*([A-Za-z_]\w*)\s*\)/g);
  return names;
}

/** Binary rows for those names that hold a 32-bit whole number at this step. */
function bitsPanel(ctx: Context, names: ReadonlySet<string>): DataPanel | null {
  const rows: Array<{ label: string; value: number }> = [];
  for (const [label, v] of ctx.vars) {
    const value = intOf(v);
    if (names.has(label) && value !== null && value >= -(2 ** 31) && value < 2 ** 32 && rows.length < 8) rows.push({ label, value });
  }
  if (rows.length === 0) return null;
  const now = new Map(rows.map((r) => [r.label, String(r.value)]));
  const changed = changedKeys(ctx.seen.get('bit patterns'), now);
  ctx.seen.set('bit patterns', { cells: now });
  // A negative number is shown as its 32-bit two's complement, so it needs all 32 places.
  const width = rows.some((r) => r.value < 0) ? 32 : Math.max(8, ...rows.map((r) => r.value.toString(2).length));
  return { type: 'bits', name: 'bit patterns', width, rows, changed };
}

/** What the problem itself says about its input, beyond what the code shows. */
export interface ProblemShape {
  /** Every endpoint of the input, when the problem's input is a list of intervals. */
  readonly endpoints?: ReadonlySet<number>;
}

/** `intervals` is the problem's own input field, so the pairs in it are intervals by the statement, not by a guess. */
export function problemShape(input: unknown): ProblemShape {
  if (typeof input !== 'object' || input === null || !Array.isArray((input as { intervals?: unknown }).intervals)) return {};
  const endpoints = new Set<number>();
  const collect = (v: unknown): void => {
    if (typeof v === 'number') endpoints.add(v);
    else if (Array.isArray(v)) v.forEach(collect);
  };
  for (const [field, v] of Object.entries(input)) if (/interval|removed/i.test(field)) collect(v);
  return { endpoints };
}

/** The pairs as intervals, when every one is [start, end] made of the input's own endpoints. */
function spans(ctx: Context, name: string, items: ReadonlyArray<ShownValue>, more: number): DataPanel | null {
  const { endpoints } = ctx.shape;
  if (endpoints === undefined || items.length === 0) return null;
  const pairs: Array<readonly [number, number]> = [];
  for (const item of items) {
    if (item.kind !== 'array' || item.items.length !== 2 || item.more > 0) return null;
    const a = intOf(item.items[0]);
    const b = intOf(item.items[1]);
    if (a === null || b === null || a > b || !endpoints.has(a) || !endpoints.has(b)) return null;
    pairs.push([a, b]);
  }
  const shown = pairs.slice(0, GRID_SHOWN);
  const now = new Map(shown.map((p, i) => [String(i), p.join()]));
  const changed = changedKeys(ctx.seen.get(name), now).map(Number);
  ctx.seen.set(name, { cells: now });
  // One scale for every panel and step: the input's own range.
  return { type: 'spans', name, spans: shown, marks: pointers(ctx, name, shown.length), lo: Math.min(...endpoints), hi: Math.max(...endpoints), changed, more: more + pairs.length - shown.length };
}

/** The most union-find elements drawn as a forest. */
const FOREST_SHOWN = 32;

/**
 * Whether the code treats `name` as parent links: it both tests an element against its own entry
 * (a root points at itself) and follows the entry onwards. A cycle sort does the first only.
 */
export function isParentArray(code: string, name: string): boolean {
  const n = esc(name);
  const before = `(?<![\\w$.])${n}\\s*`;
  const self = new RegExp(`${before}\\[\\s*(\\w+)\\s*\\]\\s*(?:!==?|===?|is(?:\\s+not)?\\b)\\s*\\1(?![\\w$\\[])|(?<![\\w$.\\[])(\\w+)\\s*(?:!==?|===?)\\s*${n}\\s*\\[\\s*\\2\\s*\\]`);
  const follows = new RegExp(`(?<![\\w$.])(\\w+)\\s*=\\s*${n}\\s*\\[\\s*\\1\\s*\\]|(?:find|root|Find|Root)\\w*\\s*\\(\\s*${n}\\s*\\[|${before}\\[\\s*(\\w+)\\s*\\]\\s*=\\s*${n}\\s*\\[\\s*${n}\\s*\\[\\s*\\2\\s*\\]`);
  return self.test(code) && follows.test(code);
}

function forest(ctx: Context, name: string, items: ReadonlyArray<ShownValue>, more: number): DataPanel | null {
  if (more > 0 || items.length === 0 || items.length > FOREST_SHOWN) return null;
  const parent = items.map(intOf);
  if (parent.some((p) => p === null || p < 0 || p >= items.length)) return null;
  const now = new Map(parent.map((p, i) => [String(i), String(p)]));
  const changed = changedKeys(ctx.seen.get(name), now).map(Number);
  ctx.seen.set(name, { cells: now });
  return { type: 'forest', name, parent: parent as number[], marks: pointers(ctx, name, items.length), changed };
}

/** A map key recorded as a value of its own (C++ keys that are not strings) reads as that value. */
function keyLabel(key: string): string {
  if (!key.startsWith('{"kind":')) return key;
  try {
    return inline(JSON.parse(key) as ShownValue);
  } catch {
    return key;
  }
}

/** A value on one line, short enough for a table cell. */
function inline(s: ShownValue): string {
  const text =
    s.kind === 'array'
      ? `[${[...s.items.map(inline), ...(s.more > 0 ? ['…'] : [])].join(', ')}]`
      : s.kind === 'object'
        ? `{${[...s.entries.map(([k, v]) => (s.className === 'Set' ? inline(v) : `${keyLabel(k)}: ${inline(v)}`)), ...(s.more > 0 ? ['…'] : [])].join(', ')}}`
        : s.text;
  return text.length > 40 ? `${text.slice(0, 39)}…` : text;
}

function table(ctx: Context, name: string, set: boolean, entries: ReadonlyArray<readonly [string, string]>, more: number): DataPanel {
  const shown = entries.slice(0, MAP_SHOWN);
  const now = new Map(shown);
  const changed = changedKeys(ctx.seen.get(name), now);
  ctx.seen.set(name, { cells: now });
  return { type: 'map', name, set, entries: shown, changed, more: more + entries.length - shown.length };
}

interface Seen {
  readonly cells: ReadonlyMap<string, string>;
}

/** Keys of the cells that differ from the last time this variable was drawn. */
function changedKeys(previous: Seen | undefined, now: ReadonlyMap<string, string>): string[] {
  if (previous === undefined) return [];
  return [...now].filter(([k, v]) => previous.cells.get(k) !== v).map(([k]) => k);
}

/** The cells a line names as `name[i][j]`, with `i` and `j` as the step recorded them. */
function namedCells(line: string, name: string, vars: ReadonlyMap<string, ShownValue>): string[] {
  const index = String.raw`\[\s*([A-Za-z_]\w*|\d+)\s*(?:([+-])\s*(\d+)\s*)?\]`;
  const out = new Set<string>();
  for (const m of line.matchAll(new RegExp(`(?<![\\w$.])${esc(name)}\\s*${index}\\s*${index}`, 'g'))) {
    const at = (word: string, sign: string | undefined, by: string | undefined): number | null => {
      const base = /^\d+$/.test(word) ? Number(word) : intOf(vars.get(word));
      return base === null ? null : base + (sign === '-' ? -1 : 1) * Number(by ?? 0);
    };
    const r = at(m[1]!, m[2], m[3]);
    const c = at(m[4]!, m[5], m[6]);
    if (r !== null && c !== null) out.add(`${String(r)},${String(c)}`);
  }
  return [...out];
}

interface Context {
  readonly shape: ProblemShape;
  readonly code: string;
  readonly line: string;
  readonly vars: ReadonlyMap<string, ShownValue>;
  readonly seen: Map<string, Seen>;
  readonly positions: (name: string) => ReadonlySet<string>;
}

function pointers(ctx: Context, name: string, length: number): Record<string, number> {
  const marks: Record<string, number> = {};
  const used = ctx.positions(name);
  for (const [k, v] of ctx.vars) {
    const x = intOf(v);
    if (k !== name && used.has(k) && x !== null && x >= 0 && x < length) marks[k] = x;
  }
  return marks;
}

function row(ctx: Context, name: string, items: ReadonlyArray<string>, more: number, chars: boolean): DataPanel {
  const values = items.slice(0, ROW_SHOWN);
  const now = new Map(values.map((v, i) => [String(i), v]));
  const changed = changedKeys(ctx.seen.get(name), now).map(Number);
  ctx.seen.set(name, { cells: now });
  return { type: 'row', name, values, marks: pointers(ctx, name, values.length), changed, more: more + items.length - values.length, chars };
}

/** Rows that are each a list of plain values: a table, a grid, a list of pairs. */
function grid(ctx: Context, name: string, items: ReadonlyArray<ShownValue>, more: number): DataPanel | null {
  const rows: string[][] = [];
  let cut = more > 0 || items.length > GRID_SHOWN;
  for (const item of items.slice(0, GRID_SHOWN)) {
    if (item.kind !== 'array' || item.items.some((x) => x.kind !== 'primitive')) return null;
    cut ||= item.more > 0 || item.items.length > GRID_SHOWN;
    rows.push(item.items.slice(0, GRID_SHOWN).map(cellText));
  }
  if (rows.every((r) => r.length === 0)) return null;
  const now = new Map<string, string>(rows.flatMap((r, i) => r.map((v, j) => [`${String(i)},${String(j)}`, v] as const)));
  const changed = changedKeys(ctx.seen.get(name), now);
  ctx.seen.set(name, { cells: now });
  return { type: 'grid', name, rows, changed, at: namedCells(ctx.line, name, ctx.vars).filter((k) => now.has(k)), cut };
}

function panelFor(ctx: Context, name: string, value: ShownValue): DataPanel | null {
  if (value.kind === 'primitive') {
    if (!value.text.startsWith('"') || !readsCharacters(ctx.code, name)) return null;
    let text: string;
    try {
      text = JSON.parse(value.text) as string;
    } catch {
      return null;
    }
    return text.length < 2 ? null : row(ctx, name, [...text], 0, true);
  }
  if (value.kind === 'object') {
    if (value.className === 'Set') return table(ctx, name, true, value.entries.map(([, v]) => [inline(v), '']), value.more);
    const dictionary = value.className === 'Map' || ((value.className === null || value.className === 'Object') && usedAsMap(ctx.code, name));
    return dictionary ? table(ctx, name, false, value.entries.map(([k, v]) => [keyLabel(k), inline(v)]), value.more) : null;
  }
  if (value.kind !== 'array') return null;
  // Python, Java and C++ record a set as a list of its members.
  if (declaredSet(ctx.code, name)) return table(ctx, name, true, value.items.map((v) => [inline(v), '']), value.more);
  const asText = () => value.items.map((v) => (v.kind === 'primitive' ? cellText(v) : inline(v)));
  if (isParentArray(ctx.code, name)) {
    const links = forest(ctx, name, value.items, value.more);
    if (links !== null) return links;
  }
  const layout = treeLayout(ctx.code, name);
  if (layout !== null && value.items.every((v) => v.kind === 'primitive' || (v.kind === 'array' && v.items.every((x) => x.kind === 'primitive')))) {
    const panel = row(ctx, name, asText(), value.more, false);
    return panel.type !== 'row' ? panel : { type: 'tree', name, values: panel.values, root: layout.root, by: layout.by, marks: panel.marks, changed: panel.changed, more: panel.more };
  }
  const ends = endsUsed(ctx.code, name);
  if (ends !== null) {
    const panel = row(ctx, name, asText(), value.more, false);
    if (panel.type !== 'row') return panel;
    const size = panel.values.length;
    // A cut list does not show its far end, so no end of it is named there.
    const near = ends.out === 'start' ? 0 : panel.more > 0 ? -1 : size - 1;
    const far = ends.out === 'end' ? 0 : panel.more > 0 ? -1 : size - 1;
    const marks = { ...panel.marks };
    if (size > 0) {
      if (ends.use === 'stack' && near >= 0) marks['top'] = near;
      if (ends.use === 'queue' && near >= 0) marks['front'] = near;
      if (ends.use === 'queue' && far >= 0) marks['back'] = far;
    }
    return { ...panel, marks, use: ends.use };
  }
  if (value.items.every((x) => primitive(x) !== null)) {
    const panel = row(ctx, name, value.items.map(cellText), value.more, false);
    return panel.type === 'row' && isFenwick(ctx.code, name) ? { ...panel, fenwick: true } : panel;
  }
  return spans(ctx, name, value.items, value.more) ?? grid(ctx, name, value.items, value.more);
}

/** One picture of the learner's data per step, or null where the step holds nothing to draw. */
export function dataPictures(source: string, steps: ReadonlyArray<DataStep>, shape: ProblemShape = {}): Array<Viz | null> {
  const code = codeOnly(source);
  const lines = code.split('\n');
  const positions = new Map<string, ReadonlySet<string>>();
  const seen = new Map<string, Seen>();
  const binary = bitNames(code);
  return steps.map((step) => {
    const vars = new Map(step.vars);
    // What a method keeps on its object (`this.map`, `self.stack`) is data of the run too.
    for (const [owner, value] of step.vars) {
      if ((owner === 'this' || owner === 'self') && value.kind === 'object') for (const [field, v] of value.entries) vars.set(`${owner}.${field}`, v);
    }
    const ctx: Context = {
      shape,
      code,
      line: step.line === undefined ? '' : (lines[step.line - 1] ?? ''),
      vars,
      seen,
      positions: (name) => {
        let p = positions.get(name);
        if (p === undefined) positions.set(name, (p = positionNames(code, name)));
        return p;
      },
    };
    const panels: DataPanel[] = [];
    let hidden = 0;
    for (const [name, value] of vars) {
      const panel = panelFor(ctx, name, value);
      if (panel === null) continue;
      if (panels.length < PANELS_SHOWN) panels.push(panel);
      else hidden++;
    }
    const bits = bitsPanel(ctx, binary);
    if (bits !== null) panels.unshift(bits);
    return panels.length === 0 ? null : { kind: 'data', panels, hidden };
  });
}
