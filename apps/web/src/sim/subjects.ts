import { fillTables } from './fillTable.js';
import { CALLS_SHOWN, argText, bare, isNumber, type Part } from './parts.js';
import type { StructStep } from './structure.js';

/**
 * Turns what the recorder saw into the thing the code is about. A list of child lists is a tree;
 * a column for each row is a chessboard with queens on it; calls that branch are a tree of calls;
 * a left and a right position are a window. Nothing is invented: each picture is read from the
 * recorded variables, and where they do not fit the pattern the plain picture stays.
 */

const valueOf = (s: StructStep, name: string) => s.vars.find(([n]) => n === name)?.[1];
const intOf = (s: StructStep, name: string): number | null => {
  const v = valueOf(s, name);
  return v !== undefined && /^-?\d+$/.test(v) ? Number(v) : null;
};

/** Reads each step's parts, after the line ran, and replaces them where a truer picture exists. */
export function drawSubjects(source: string, steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  childrenAsTree(source, steps, shown);
  recordsAsTree(steps, shown);
  objectsAsTree(steps, shown);
  queensOnBoard(source, steps, shown);
  unusedHeapCells(steps, shown);
  arraysAsStacks(steps, shown);
  windows(source, steps, shown);
  fillTables(source, steps, shown);
}

// ---------------------------------------------------------------------- trees kept as lists

/** The parent of every node (-1 for the root), when these child lists are one tree. */
export function parentsOf(kids: ReadonlyArray<ReadonlyArray<string>>): number[] | null {
  const n = kids.length;
  if (n < 2) return null;
  const parent = Array.from({ length: n }, () => -1);
  for (const [i, row] of kids.entries())
    for (const t of row) {
      const k = Number(t);
      if (!/^\d+$/.test(t) || k >= n || k === i || parent[k] !== -1) return null;
      parent[k] = i;
    }
  if (parent.filter((p) => p === -1).length !== 1) return null;
  // One root and one parent each can still hide a ring apart from the root.
  for (let i = 0; i < n; i++) {
    let at = i;
    for (let hops = 0; at !== -1; hops++, at = parent[at]!) if (hops > n) return null;
  }
  return parent;
}

const CHILD_LISTS = /^(?:this\.)?(?:children|childs|kids|child|tree|sub|subs|adj|g)$/i;

/** Child lists by the node that owns them: from a list of lists, or a map from node to list. */
function ownLists(p: Part): Map<string, string[]> | null {
  if (p.kind !== 'panel') return null;
  if (p.panel.type === 'grid') return p.panel.cut ? null : new Map(p.panel.rows.map((row, i) => [String(i), [...row]]));
  if (p.panel.type !== 'map' || p.panel.set || p.panel.more > 0) return null;
  const out = new Map<string, string[]>();
  for (const [k, v] of p.panel.entries) {
    const list = /^\[([\w", -]*)\]$/.exec(v);
    if (list === null) return null;
    out.set(bare(k), list[1] === '' ? [] : list[1]!.split(', ').map(bare));
  }
  return out;
}

function childrenAsTree(source: string, steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  // The finished tree decides where every node stands; each step draws the links made so far.
  const trees = new Map<string, { labels: string[]; parent: number[] }>();
  for (const p of shown.flat()) {
    if (!CHILD_LISTS.test(p.name)) continue;
    const lists = ownLists(p);
    if (lists === null) continue;
    const labels = [...new Set([...lists].flatMap(([k, v]) => [k, ...v]))];
    const at = new Map(labels.map((l, i) => [l, i]));
    const parent = parentsOf(labels.map((l) => (lists.get(l) ?? []).map((c) => String(at.get(c)))));
    if (parent !== null && labels.length >= (trees.get(p.name)?.labels.length ?? 0)) trees.set(p.name, { labels, parent });
  }
  for (const [name, tree] of trees) {
    const plain = name.replace(/^this\./, '');
    const called = `\\b${plain}(?:\\[|\\.get\\(|\\.getOrDefault\\()`;
    const at = [...source.matchAll(new RegExp(`${called}(\\w+)`, 'g'))].map((m) => m[1]!);
    const each = [...source.matchAll(new RegExp(`(\\w+)\\s*(?::|\\bof\\b|\\bin\\b)\\s*\\(?(?:this\\.)?${called}`, 'g'))].map((m) => m[1]!);
    const names = [...new Set([...at, ...each])];
    const place = new Map(tree.labels.map((l, i) => [l, i]));
    shown.forEach((parts, k) => {
      const s = steps[k + 1] ?? steps[k]!;
      parts.forEach((p, i) => {
        const lists = p.name === name ? ownLists(p) : null;
        if (lists === null) return;
        const joined = tree.parent.map((q, c) => q !== -1 && (lists.get(tree.labels[q]!)?.includes(tree.labels[c]!) ?? false));
        const marks = Object.fromEntries(
          names.flatMap((v) => {
            const where = place.get(bare(valueOf(s, v) ?? ''));
            return where === undefined ? [] : [[v, where] as const];
          }),
        );
        parts[i] = { name, dim: p.dim, kind: 'ntree', parent: tree.parent, joined, labels: tree.labels, marks };
      });
    });
  }
}

/** `{val: 3, kids: [5, 2]}`: nodes written as records that name their children. */
const RECORD = /\{(?:val|value|id): (-?\d+), (?:kids|children): \[([\d, -]*)\]\}/g;

function recordsAsTree(steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  const nodes = (t: string) => [...t.matchAll(RECORD)].map((m) => ({ id: m[1]!, kids: m[2] === '' ? [] : m[2]!.split(', ') }));
  const list = steps[0]?.vars.find(([, v]) => v.startsWith('[') && nodes(v).length > 1);
  if (list === undefined) return;
  const all = nodes(list[1]);
  const place = new Map(all.map((n, i) => [n.id, i]));
  const parent = parentsOf(all.map((n) => n.kids.map((k) => String(place.get(k) ?? -1))));
  if (parent === null) return;
  shown.forEach((parts, k) => {
    const s = steps[k + 1] ?? steps[k]!;
    const marks = Object.fromEntries(
      s.vars.flatMap(([name, v]) => {
        const one = v.startsWith('[') ? [] : nodes(v);
        const i = one.length === 1 ? place.get(one[0]!.id) : undefined;
        return i === undefined ? [] : [[name, i] as const];
      }),
    );
    const rest = parts.filter((p) => p.name !== list[0] && p.kind !== 'values');
    parts.splice(0, parts.length, { name: list[0], dim: false, kind: 'ntree', parent, joined: parent.map((q) => q !== -1), labels: all.map((n) => n.id), marks }, ...rest);
  });
}

/** Every `Node {val: 8, children: [Node {val: 4, …}]}` in a shown value: each node with the children it lists. */
export function nestedNodes(text: string): Array<{ readonly id: string; readonly kids: ReadonlyArray<string> }> {
  const out: Array<{ id: string; kids: string[] }> = [];
  const open: Array<{ id: string; kids: string[]; depth: number }> = [];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '}') {
      depth--;
      if (open.at(-1)?.depth === depth) open.pop();
    }
    if (c !== '{') continue;
    const m = /^\{(?:val|value|data): (-?\w+), (?:children|kids): (\[)?/.exec(text.slice(i, i + 60));
    if (m !== null) {
      const node = { id: m[1]!, kids: [] as string[], depth };
      open.at(-1)?.kids.push(node.id);
      open.push(node);
      // Past the depth a value is shown to, the children are dots: nothing is known of them.
      if (m[2] !== undefined) out.push(node);
    }
    depth++;
  }
  return out.map(({ id, kids }) => ({ id, kids }));
}

/** Linked nodes that hold a list of children, in the languages whose recorder shows them only as text. */
function objectsAsTree(steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  if (shown.flat().some((p) => p.kind === 'viz' || p.kind === 'ntree')) return;
  const lists = new Map<string, ReadonlyArray<string>>();
  for (const s of steps)
    for (const [, v] of s.vars)
      for (const n of v.includes('{val') || v.includes('{data') ? nestedNodes(v) : []) {
        const had = lists.get(n.id) ?? [];
        const [less, more] = had.length < n.kids.length ? [had, n.kids] : [n.kids, had];
        // Two nodes with one value cannot be told apart by it.
        if (!less.every((k, i) => k === more[i])) return;
        lists.set(n.id, more);
      }
  const labels = [...new Set([...lists].flatMap(([k, v]) => [k, ...v]))];
  if (labels.length < 3) return;
  const place = new Map(labels.map((l, i) => [l, i]));
  const parent = parentsOf(labels.map((l) => (lists.get(l) ?? []).map((k) => String(place.get(k)))));
  if (parent === null) return;
  shown.forEach((parts, k) => {
    const s = steps[k + 1] ?? steps[k]!;
    const marks = Object.fromEntries(
      s.vars.flatMap(([name, v]) => {
        const at = /^\w* ?\{(?:val|value|data): (-?\w+), (?:children|kids):/.exec(v)?.[1];
        const i = at === undefined ? undefined : place.get(at);
        return i === undefined ? [] : [[name, i] as const];
      }),
    );
    const holdsNodes = (p: Part) => p.kind === 'panel' && s.vars.some(([n, v]) => n === p.name && /\{(?:val|value|data): -?\w+, (?:children|kids):/.test(v));
    const rest = parts.filter((p) => !holdsNodes(p));
    parts.splice(0, parts.length, { name: 'nodes', dim: false, kind: 'ntree', parent, joined: parent.map((q) => q !== -1), labels, marks }, ...rest);
  });
}

// ---------------------------------------------------------------------- queens

function queensOnBoard(source: string, steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  if (!/['"]Q['"]/.test(source)) return;
  const name = steps.flatMap((s) => s.vars.map(([v]) => v)).find((v) => /^(?:this\.)?(?:cols|queens?|pos|place)$/.test(v));
  if (name === undefined) return;
  const n = steps.map((s) => intOf(s, 'n') ?? intOf(s, 'this.n')).find((v) => v !== null && v > 0) ?? null;
  if (n === null || n > 12) return;
  let cols: number[] = [];
  let was: boolean[][] = [];
  shown.forEach((parts, k) => {
    const s = steps[k + 1] ?? steps[k]!;
    const held = valueOf(s, name);
    if (held !== undefined && /^\[[\d, -]*\]$/.test(held)) cols = held === '[]' ? [] : held.slice(1, -1).split(', ').map(Number);
    const row = intOf(s, 'row') ?? intOf(s, 'r');
    // A fixed array keeps old columns below the row in hand; only the rows above it hold queens.
    const placed = cols.length === n && row !== null && row <= n ? row : cols.length === n && row === null ? 0 : cols.length;
    const queens = cols.slice(0, placed);
    const col = intOf(s, 'c') ?? intOf(s, 'col');
    const now = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => queens[r] === c));
    const rows = now.map((line, r) => line.map((q, c) => (q ? '♛' : r === placed && queens.some((qc, qr) => qc === c || Math.abs(qc - c) === r - qr) ? '×' : '')));
    const changed = now.flatMap((line, r) => line.flatMap((q, c) => (q && was[r]?.[c] !== true ? [`${String(r)},${String(c)}`] : [])));
    const at = row !== null && row === placed && row < n && col !== null && col >= 0 && col < n ? [`${String(row)},${String(col)}`] : [];
    was = now;
    parts.splice(0, parts.length, { name: 'board', dim: false, kind: 'panel', panel: { type: 'grid', name: 'board', rows, at, changed, cut: false } });
  });
}

// ---------------------------------------------------------------------- heaps and windows

/** An array given more room than its heap uses: the cells past `size` are not part of the heap. */
function unusedHeapCells(steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  const scratch = new Map<string, boolean>();
  const held = new Map<string, ReadonlyArray<string>>();
  shown.forEach((parts, k) => {
    const s = steps[k + 1] ?? steps[k]!;
    parts.forEach((p, i) => {
      if (p.kind !== 'panel' || p.panel.type !== 'tree') return;
      const d = p.panel;
      if (!scratch.has(p.name)) scratch.set(p.name, d.values.length > 1 && d.values.every((v) => v === '0'));
      const raw = held.get(p.name) ?? d.values;
      held.set(p.name, d.values);
      if (scratch.get(p.name) !== true) return;
      const size = ['size', 'this.size', 'sz', 'heapSize', 'len', 'count'].map((v) => intOf(s, v)).find((v) => v !== null);
      if (size == null || size < 0 || size + d.root >= d.values.length) return;
      // A value just put in the next free cell is already part of the heap, though `size` grows a line later.
      const end = size + d.root + (raw.length === d.values.length && raw[size + d.root] !== d.values[size + d.root] ? 1 : 0);
      parts[i] = { ...p, panel: { ...d, values: d.values.slice(0, end), marks: Object.fromEntries(Object.entries(d.marks).filter(([, v]) => v !== null && v < end)), changed: d.changed.filter((v) => v < end) } };
    });
  });
}

/** An array called a stack, with a count of how much of it is in use, is a stack. */
function arraysAsStacks(steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  const counted = new Map<string, string | null>();
  shown.forEach((parts, k) => {
    const s = steps[k + 1] ?? steps[k]!;
    parts.forEach((p, i) => {
      if (p.kind !== 'panel' || p.panel.type !== 'row' || p.panel.use !== undefined || p.panel.more > 0 || !/^(?:this\.)?(?:stack|stk|st)$/i.test(p.name)) return;
      const most = p.panel.values.length;
      if (!counted.has(p.name)) {
        // The count starts at nothing and never passes the end of the array.
        const fits = (v: string) => {
          const seen = steps.flatMap((x) => intOf(x, v) ?? []);
          return seen[0] === 0 && seen.every((x) => x >= 0 && x <= most);
        };
        counted.set(p.name, ['size', 'this.size', 'sz', 'sp', 'top'].find(fits) ?? null);
      }
      const name = counted.get(p.name);
      const size = name == null ? null : intOf(s, name);
      if (size === null) return;
      parts[i] = { ...p, panel: { ...p.panel, values: p.panel.values.slice(0, size), use: 'stack', marks: {}, changed: [] } };
    });
  });
}

const PAIRS = [['left', 'right'], ['l', 'r'], ['lo', 'hi'], ['low', 'high'], ['start', 'end']] as const;

/** The two variables that hold the ends of a range of a row, when the code keeps such a pair. */
export function windowPair(source: string, name: string, steps: ReadonlyArray<{ readonly vars: ReadonlyArray<readonly [string, string]> }>): readonly [string, string] | null {
  const plain = name.replace(/^this\./, '').replace(/[^\w]/g, '');
  if (plain === '') return null;
  for (const pair of PAIRS) {
    const both = steps.filter((s) => pair.every((v) => s.vars.some(([n, t]) => n === v && /^-?\d+$/.test(t))));
    if (both.length < 2) continue;
    if (new RegExp(`\\b${plain}(?:\\[|\\.charAt\\(|\\.get\\(|\\.at\\()\\s*(?:${pair.join('|')}|mid|m)\\b`).test(source)) return pair;
  }
  return null;
}

function windows(source: string, steps: ReadonlyArray<StructStep>, shown: Part[][]): void {
  const pairs = new Map<string, readonly [string, string] | null>();
  shown.forEach((parts, k) => {
    const s = steps[k + 1] ?? steps[k]!;
    parts.forEach((p, i) => {
      if (p.kind !== 'panel' || p.dim || p.panel.type !== 'row' || p.panel.use !== undefined) return;
      if (!pairs.has(p.name)) pairs.set(p.name, windowPair(source, p.name, steps));
      const pair = pairs.get(p.name);
      if (pair == null) return;
      const [from, to] = [intOf(s, pair[0]), intOf(s, pair[1])];
      if (from === null || to === null) return;
      const n = p.panel.values.length;
      const inside = (v: number) => v >= 0 && v < n;
      const marks = { ...p.panel.marks, ...(inside(from) ? { [pair[0]]: from } : {}), ...(inside(to) ? { [pair[1]]: to } : {}) };
      parts[i] = { ...p, panel: { ...p.panel, marks }, window: { from, to } };
    });
  });
}

// ---------------------------------------------------------------------- calls

interface Call {
  readonly id: number;
  readonly parent: number;
  readonly fn: string;
  args: ReadonlyArray<readonly [string, string]>;
  value: string | null;
}

/** One moment of the tree of calls: the calls made so far, and the path still running. */
export interface CallTree {
  readonly nodes: ReadonlyArray<{ readonly id: number; readonly parent: number; readonly label: string; readonly state: 'now' | 'open' | 'back'; readonly value: string | null }>;
  readonly title: string;
  readonly note: string;
  /** Present when every call of the run fits: the places of all of them, so nothing moves. */
  readonly whole: ReadonlyArray<{ readonly id: number; readonly parent: number }> | null;
  readonly width: number;
}

const FITS = 15;

/**
 * The tree of calls at each step, when the recursion branches. A function that calls itself once
 * (a factorial) makes a pile, not a tree: null leaves it as one.
 */
export function callTrees(steps: ReadonlyArray<StructStep>): Array<CallTree | null> | null {
  const repeats = new Set<string>();
  for (const s of steps) {
    const seen = new Set<string>();
    for (const f of s.stack?.frames ?? []) {
      if (seen.has(f.fn)) repeats.add(f.fn);
      seen.add(f.fn);
    }
  }
  if (repeats.size === 0) return null;

  const calls: Call[] = [];
  // Every live frame, by depth; -1 stands for a helper that is not part of the recursion.
  let live: Array<{ id: number; fn: string; args: string; frame: object }> = [];
  const moments = steps.map((s): { path: number[]; made: number; helper: string | null } => {
    const st = s.stack;
    if (st === undefined) return { path: [], made: calls.length, helper: null };
    const hidden = st.depth - st.frames.length;
    const next = live.slice(0, hidden);
    let fresh = false;
    st.frames.forEach((f, i) => {
      const depth = hidden + i;
      const args = f.args.map(([k, v]) => `${k}=${v}`).join();
      const had = live[depth];
      // Came back and went in again on one line: the same depth, but a new call.
      const again = i === st.frames.length - 1 && live.length === st.depth && s.returned?.func === f.fn;
      if (!fresh && had !== undefined && had.fn === f.fn && !again && (had.frame === f || had.args === args || had.args === '')) {
        if (had.args === '' && args !== '' && had.id >= 0) calls[had.id]!.args = f.args;
        next.push({ ...had, args, frame: f });
        return;
      }
      fresh = true;
      let id = -1;
      if (repeats.has(f.fn)) {
        id = calls.length;
        const up = [...next].reverse().find((x) => x.id >= 0);
        calls.push({ id, parent: up?.id ?? -1, fn: f.fn, args: f.args, value: null });
      }
      next.push({ id, fn: f.fn, args, frame: f });
    });
    if (s.returned !== undefined) {
      const open = new Set(next.map((x) => x.id));
      const ended = [...live].reverse().find((x) => x.id >= 0 && x.fn === s.returned?.func && !open.has(x.id));
      if (ended !== undefined) calls[ended.id]!.value = s.returned.value;
    }
    live = next;
    const top = next.at(-1);
    return { path: next.flatMap((x) => (x.id >= 0 ? [x.id] : [])), made: calls.length, helper: top?.id === -1 ? top.fn : null };
  });

  const kids = new Map<number, number[]>();
  for (const c of calls) kids.set(c.parent, [...(kids.get(c.parent) ?? []), c.id]);
  if (![...kids].some(([p, k]) => p >= 0 && k.length > 1)) return null;

  // A call is named by the arguments that differ from call to call.
  const shownArgs = new Map<string, string[]>();
  const say = (c: Call, k: string) => {
    const t = argText(c.args.find(([x]) => x === k)?.[1] ?? 'undefined');
    // A map or a set handed down is not what tells one call from another.
    return t === null || /^\w* ?\{/.test(t) ? null : t;
  };
  for (const fn of repeats) {
    const own = calls.filter((c) => c.fn === fn);
    const names = [...new Set(own.flatMap((c) => c.args.map(([k]) => k)))];
    const telling = names.filter((k) => new Set(own.map((c) => say(c, k))).size > 1 && own.some((c) => say(c, k) !== null));
    // A list handed down is named only when nothing simpler tells the calls apart.
    const simple = telling.filter((k) => !own.some((c) => say(c, k)?.startsWith('[') === true));
    shownArgs.set(fn, (simple.length > 0 ? simple : telling).slice(0, 3));
  }
  const labels = calls.map((c) => {
    const said = (shownArgs.get(c.fn) ?? []).map((k) => {
      const t = say(c, k);
      return t === null ? '…' : bare(t.replace(/^node /, ''));
    });
    const text = said.length === 0 ? c.fn : said.join(', ');
    return repeats.size > 1 && said.length > 0 ? `${c.fn} ${text}` : text;
  });
  const width = Math.min(2.6, Math.max(0.9, 0.4 + Math.max(...labels.map((l) => l.length)) * 0.17));
  const pitch = width + 0.25;
  const leaves = calls.filter((c) => !kids.has(c.id)).length;
  const whole = leaves * pitch <= FITS && calls.length <= 45 ? calls.map((c) => ({ id: c.id, parent: c.parent })) : null;
  const title = [...repeats].map((fn) => `${fn}(${(shownArgs.get(fn) ?? []).join(', ')})`).join(' and ');

  return moments.map((m): CallTree | null => {
    if (m.made === 0) return null;
    const open = new Set(m.path);
    const now = m.path.at(-1);
    let keep = calls.slice(0, m.made).map((c) => c.id);
    let folded = false;
    if (whole === null) {
      // Too many calls for one picture: the running path, and the latest calls made from it.
      const path = m.path.slice(-CALLS_SHOWN);
      const each = Math.max(1, Math.min(4, Math.floor(FITS / pitch / Math.max(1, path.length)) + 1));
      const some = new Set(path);
      for (const id of path.length === 0 ? [-1] : path) for (const kid of (kids.get(id) ?? []).filter((x) => x < m.made).slice(-each)) some.add(kid);
      folded = some.size < keep.length;
      keep = [...some].sort((a, b) => a - b);
    }
    const here = new Set(keep);
    const gave = (id: number) => {
      const v = calls[id]!.value;
      return !open.has(id) && v !== null && v.length <= 8 && /^(true|false|-?\d)/i.test(v) ? v : null;
    };
    return {
      nodes: keep.map((id) => ({ id, parent: here.has(calls[id]!.parent) ? calls[id]!.parent : -1, label: labels[id]!, state: id === now ? 'now' : open.has(id) ? 'open' : 'back', value: gave(id) })),
      title,
      note: m.helper !== null && m.path.length > 0 ? `now inside ${m.helper}` : folded ? 'one box is one call; finished branches are folded away' : 'one box is one call',
      whole,
      width,
    };
  });
}

// ---------------------------------------------------------------------- plain values

/** The table a person fills in on paper: one line for every time round the loop. */
export interface DryRun {
  readonly columns: ReadonlyArray<string>;
  /** Earlier rounds, oldest first, then the values right now. */
  readonly rows: ReadonlyArray<ReadonlyArray<string>>;
  /** Columns whose value the last line changed. */
  readonly changed: ReadonlyArray<number>;
  /** The round each row stands for. */
  readonly rounds: ReadonlyArray<number>;
}

export const ROWS_SHOWN = 6;

/** True when the code takes a number apart digit by digit. */
export const readsDigits = (source: string) => /%\s*10\b|\/\/?=?\s*10\b/.test(source);

/** Dry-run tables for a run that holds nothing but single values. Null when it has no loop. */
export function dryRuns(source: string, steps: ReadonlyArray<StructStep>): DryRun[] | null {
  const lines = source.split('\n');
  const visits = new Map<number, number>();
  for (const s of steps) visits.set(s.line, (visits.get(s.line) ?? 0) + 1);
  const repeated = [...visits].filter(([, n]) => n > 1).map(([l]) => l).sort((x, y) => x - y);
  const opens = (l: number) => /\b(for|while)\b/.test(lines[l - 1] ?? '');
  // Some tracers record a loop's own line once; then a round begins at the first line inside it.
  const loop = repeated.find(opens) ?? repeated.find((l) => lines.slice(0, l - 1).some((_, i) => opens(i + 1)));
  if (loop === undefined) return null;
  const columns = [...new Set(steps.flatMap((s) => s.vars.filter(([, v]) => v.length <= 14 && !/^[[{ƒ]/.test(v)).map(([n]) => n)))].slice(0, 7);
  if (columns.length < 2) return null;
  const rounds: string[][] = [];
  let last = columns.map(() => '');
  return steps.map((s, k) => {
    const after = steps[k + 1] ?? s;
    const row = columns.map((c, i) => valueOf(after, c) ?? (last[i] as string));
    const changed = row.flatMap((v, i) => (v !== last[i] && k > 0 ? [i] : []));
    last = row;
    const all = [...rounds, row];
    if (steps[k + 1]?.line === loop && row.join() !== rounds.at(-1)?.join()) rounds.push(row);
    const from = Math.max(0, all.length - ROWS_SHOWN);
    return { columns, rows: all.slice(from).map((r) => r.map(bare)), changed, rounds: all.slice(from).map((_, i) => from + i) };
  });
}

export const isWhole = (t: string) => isNumber(t) && !t.includes('.');
