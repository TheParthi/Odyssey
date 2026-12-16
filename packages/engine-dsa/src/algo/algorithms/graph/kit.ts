import { err, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { LineNote, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N } from '../maths/kit.js';

export { N, credit } from '../maths/kit.js';
export { randInt };

/**
 * Shared helpers for the Odyssey Sheet's graph problems (positions 379 onwards).
 *
 * Conventions every graph problem built on this kit follows:
 *
 * - **A graph is typed as `n` plus an edge list**: nodes are numbered 0 to n − 1, and edges are
 *   written `0-1, 1-2` (commas, semicolons or new lines between edges; `0 1` also works for one
 *   edge per line). The parsed input is `{ n, edges }` with `edges` an array of `[u, v]` pairs in
 *   the order typed. Self-loops and repeated edges are refused, so every example means one thing.
 * - **Adjacency lists are built in edge order**: edge `[u, v]` appends v to u's list (and u to v's
 *   list when undirected). Every listing that walks neighbours walks them in that order, so the
 *   order the learner typed decides the order of a traversal.
 * - **A grid is typed one row per line**: `gridOf` reads digits (0/1 maps, colour images) and
 *   `charGridOf` reads single characters (`X`/`O` boards). The listing works on `number[][]` or
 *   `string[][]`, and `cellViz` draws it with the existing `grid` picture.
 * - Sizes stay small (graphs up to 8 nodes, grids up to 5 × 5 unless a legacy problem already
 *   allowed more) so every step of a trace stays readable and short.
 */

const S = String;
export type Edge = [number, number];

export interface GraphIn {
  readonly n: number;
  readonly edges: Edge[];
}

// ───────────────────────────── graph input ─────────────────────────────

/** `0-1, 1-2` (or one `0 1` per line) → pairs. Refuses self-loops and repeats. */
export function edgePairs(raw: string | undefined, field: string, n: number, opts: { maxEdges: number; directed: boolean }): Parsed<Edge[]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const parts = text.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > opts.maxEdges) return err(field, `${S(parts.length)} edges is over the limit of ${S(opts.maxEdges)}.`);
  const out: Edge[] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    const m = /^(\d+)\s*(?:-|->|\s)\s*(\d+)$/.exec(p);
    if (m === null) return err(field, `"${p}" is not an edge. Write each edge as two node numbers joined by a dash, like 0-1.`);
    const u = Number(m[1]);
    const v = Number(m[2]);
    if (u >= n || v >= n) return err(field, `"${p}": nodes are numbered 0 to ${S(n - 1)}.`);
    if (u === v) return err(field, `"${p}" joins a node to itself; self-loops are not allowed here.`);
    const key = opts.directed ? `${S(u)}>${S(v)}` : `${S(Math.min(u, v))}-${S(Math.max(u, v))}`;
    if (seen.has(key)) return err(field, `"${p}" is listed twice; each edge may appear once.`);
    seen.add(key);
    out.push([u, v]);
  }
  return { ok: true, input: out };
}

/** The `{ n, edges }` input block: fields, limits text and parser. */
export function graphInput(opts: { maxN: number; maxEdges: number; directed: boolean; minN?: number | undefined }) {
  const minN = opts.minN ?? 1;
  const kind = opts.directed ? 'directed (from-to)' : 'undirected';
  return {
    fields: [
      { name: 'n', label: 'Number of nodes', hint: `Nodes are numbered 0 to n − 1. ${S(minN)} to ${S(opts.maxN)}.` },
      { name: 'edges', label: 'Edges', hint: `Pairs like 0-1, 1-2 (${kind}), commas or new lines between them. Up to ${S(opts.maxEdges)}; may be empty.`, multiline: true },
    ],
    limits: `${S(minN)}–${S(opts.maxN)} nodes, 0–${S(opts.maxEdges)} ${kind} edges, no self-loops or repeated edges. (The original allows thousands; this size keeps every step visible.)`,
    parse(raw: Readonly<Record<string, string>>): Parsed<GraphIn> {
      const n = intValue(raw['n'], 'n', minN, opts.maxN);
      if (!n.ok) return n;
      const edges = edgePairs(raw['edges'], 'edges', n.input, opts);
      if (!edges.ok) return edges;
      return { ok: true, input: { n: n.input, edges: edges.input } };
    },
  };
}

/** Adjacency lists in edge order (the rule every listing follows). */
export function adjacency(n: number, edges: ReadonlyArray<Edge>, directed = false): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u]?.push(v);
    if (!directed) adj[v]?.push(u);
  }
  return adj;
}

export const edgeText = (edges: ReadonlyArray<Edge>): string => edges.map(([u, v]) => `${S(u)}-${S(v)}`).join(', ');

/**
 * A random graph as raw text. `density` is the chance each possible pair becomes an edge; the
 * edges are shuffled so the typed order (and so the neighbour order) varies.
 */
export function randomGraph(
  rand: () => number,
  opts: { minN?: number | undefined; maxN: number; maxEdges: number; directed?: boolean | undefined; density?: number | undefined },
): { n: string; edges: string } {
  const n = randInt(rand, opts.minN ?? 1, opts.maxN);
  const p = opts.density ?? 0.15 + rand() * 0.35;
  const pairs: Edge[] = [];
  for (let u = 0; u < n; u++) {
    for (let v = opts.directed === true ? 0 : u + 1; v < n; v++) {
      if (u !== v && rand() < p) pairs.push(rand() < 0.5 || opts.directed === true ? [u, v] : [v, u]);
    }
  }
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const a = pairs[i] as Edge;
    pairs[i] = pairs[j] as Edge;
    pairs[j] = a;
  }
  return { n: S(n), edges: edgeText(pairs.slice(0, opts.maxEdges)) };
}

// ───────────────────────────── graph picture ─────────────────────────────

/** The existing `graph` picture with defaults; edges are drawn unweighted. */
export function graphViz(
  n: number,
  edges: ReadonlyArray<Edge>,
  more: {
    directed?: boolean | undefined;
    current?: number | null | undefined;
    settled?: ReadonlyArray<number> | undefined;
    frontier?: ReadonlyArray<number | string> | undefined;
    frontierLabel?: string | undefined;
    /** One number per node (a visit position, a label, a colour); null for none. */
    dist?: ReadonlyArray<number | null> | undefined;
    edge?: Edge | null | undefined;
    treeEdges?: ReadonlyArray<Edge> | undefined;
  } = {},
): Viz {
  return {
    kind: 'graph',
    n,
    edges: edges.map(([u, v]) => ({ u, v, w: 1 })),
    directed: more.directed ?? false,
    current: more.current ?? null,
    settled: [...(more.settled ?? [])],
    frontier: (more.frontier ?? []).map((x) => S(x)),
    frontierLabel: more.frontierLabel ?? 'Waiting',
    dist: more.dist ? [...more.dist] : new Array<number | null>(n).fill(null),
    edge: more.edge ?? null,
    treeEdges: (more.treeEdges ?? []).map(([a, b]) => [a, b] as const),
  };
}

/** Indices of the true entries: the `settled` list of a picture. */
export const trueAt = (flags: ReadonlyArray<boolean>): number[] => flags.flatMap((f, i) => (f ? [i] : []));

// ─────────────────────── building adjacency lists (listing lines) ───────────────────────

/**
 * The four listing lines that build undirected adjacency lists, starting at `line`:
 *
 *   const adj = Array.from({ length: n }, () => []);
 *   for (const [u, v] of edges) {
 *     adj[u].push(v);
 *     adj[v].push(u);
 *   }
 */
export const ADJ_LINES = `  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }`;

export function adjNotes(line: number): LineNote[] {
  return [
    N(line, 'Creates one empty neighbour list per node, adj[0] to adj[n − 1].', 'Each node needs its own list of the nodes it touches, filled from the edges next.', 'Array.from with a function makes n separate arrays; fill([]) would share one array n times.', 'An adjacency matrix answers "is u joined to v" in O(1) but costs n² space and n work per node to list neighbours.', 'Turning an edge list into a graph you can walk: the first step of almost every graph problem.'),
    N(line + 1, 'Walks the edges in the order they were typed.', 'Every edge must be written into both of its endpoints\' lists.', 'Destructuring names the two endpoints u and v of each pair.', 'Keeping the typed order makes the neighbour order predictable, which decides traversal order later.', 'Loading graph data from an edge list, a file, or a database table.'),
    N(line + 2, 'Records v as a neighbour of u.', 'From u you can now step to v.', 'push appends, so neighbours stay in edge order.', 'A Set per node would refuse duplicates but loses the simple order; the input already has no repeats.', 'Building adjacency lists for road maps, friend lists, dependency graphs.'),
    N(line + 3, 'Records u as a neighbour of v as well.', 'The graph is undirected, so the edge can be walked both ways.', 'The mirror of the line above.', 'A directed graph would leave this line out.', 'Any two-way relation: roads, friendships, cables.'),
  ];
}

/** Steps for the four ADJ lines; `pic` draws the graph with the lists built so far. */
export function traceAdj(t: Tracer, line: number, n: number, edges: ReadonlyArray<Edge>, pic: (adj: number[][], edge: Edge | null) => Viz): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  const show = () => adj.map((l) => `[${l.join(',')}]`).join(' ');
  t.emit('adj', line, `Make ${S(n)} empty neighbour list(s), one per node.`, pic(adj, null), [['adj', show()]]);
  for (const [u, v] of edges) {
    t.emit('edge', line + 1, `Next edge: ${S(u)}-${S(v)}.`, pic(adj, [u, v]), [['u', u], ['v', v]]);
    adj[u]?.push(v);
    t.emit('push', line + 2, `Add ${S(v)} to the list of node ${S(u)}.`, pic(adj, [u, v]), [['adj', show()]]);
    adj[v]?.push(u);
    t.emit('push', line + 3, `Add ${S(u)} to the list of node ${S(v)}.`, pic(adj, [u, v]), [['adj', show()]]);
  }
  if (edges.length === 0) t.emit('edge', line + 1, 'There are no edges, so every list stays empty.', pic(adj, null), [['adj', show()]]);
  return adj;
}

// ───────────────────────────── grids ─────────────────────────────

export type Cell = [number, number];
/** Down, up, right, left: the order every 4-direction listing uses. */
export const DIRS4: ReadonlyArray<Cell> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** The four above, then the four diagonals. */
export const DIRS8: ReadonlyArray<Cell> = [...DIRS4, [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** In-bounds neighbours of (r, c) in the given direction order. */
export function around(r: number, c: number, rows: number, cols: number, dirs: ReadonlyArray<Cell> = DIRS4): Cell[] {
  return dirs.map(([dr, dc]) => [r + dr, c + dc] as Cell).filter(([y, x]) => y >= 0 && y < rows && x >= 0 && x < cols);
}

/** A grid of single digits from `lo` to `hi`, one row per line; spaces or commas between cells are optional. */
export function gridOf(raw: string | undefined, field: string, opts: { maxR: number; maxC: number; lo: number; hi: number }): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one row.');
  if (lines.length > opts.maxR) return err(field, `${S(lines.length)} rows is over the limit of ${S(opts.maxR)}.`);
  const rows = lines.map((l) => l.replace(/[\s,]+/g, ''));
  const width = rows[0]?.length ?? 0;
  for (const [i, r] of rows.entries()) {
    if (!/^\d+$/.test(r)) return err(field, `Row ${S(i + 1)} may only contain the digits ${S(opts.lo)} to ${S(opts.hi)}.`);
    if (r.length !== width) return err(field, `Row ${S(i + 1)} has ${S(r.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
    const bad = [...r].map(Number).find((d) => d < opts.lo || d > opts.hi);
    if (bad !== undefined) return err(field, `Row ${S(i + 1)}: ${S(bad)} is outside ${S(opts.lo)} to ${S(opts.hi)}.`);
  }
  if (width > opts.maxC) return err(field, `${S(width)} columns is over the limit of ${S(opts.maxC)}.`);
  return { ok: true, input: rows.map((r) => [...r].map(Number)) };
}

/** A grid of single characters from `alphabet` (e.g. "XO"), one row per line. */
export function charGridOf(raw: string | undefined, field: string, opts: { maxR: number; maxC: number; alphabet: string }): Parsed<string[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one row.');
  if (lines.length > opts.maxR) return err(field, `${S(lines.length)} rows is over the limit of ${S(opts.maxR)}.`);
  const rows = lines.map((l) => [...l.replace(/[\s,]+/g, '')]);
  const width = rows[0]?.length ?? 0;
  for (const [i, r] of rows.entries()) {
    const bad = r.find((ch) => !opts.alphabet.includes(ch));
    if (bad !== undefined) return err(field, `Row ${S(i + 1)}: "${bad}" is not allowed; use only ${[...opts.alphabet].join(', ')}.`);
    if (r.length !== width) return err(field, `Row ${S(i + 1)} has ${S(r.length)} cells; row 1 has ${S(width)}. Every row must be the same width.`);
  }
  if (width > opts.maxC) return err(field, `${S(width)} columns is over the limit of ${S(opts.maxC)}.`);
  return { ok: true, input: rows };
}

/** A grid back as text, cells separated by spaces. */
export const gridText = (g: ReadonlyArray<ReadonlyArray<number | string>>): string => g.map((row) => row.map((v) => S(v)).join(' ')).join('\n');

/** A random grid of `values` (picked with the given weights, equal if omitted), as text. */
export function randomGrid(
  rand: () => number,
  opts: { minR?: number | undefined; maxR: number; minC?: number | undefined; maxC: number; values: ReadonlyArray<number | string>; weights?: ReadonlyArray<number> | undefined },
): string {
  const rows = randInt(rand, opts.minR ?? 1, opts.maxR);
  const cols = randInt(rand, opts.minC ?? 1, opts.maxC);
  const w = opts.weights ?? opts.values.map(() => 1);
  const total = w.reduce((a, b) => a + b, 0);
  const pick = () => {
    let x = rand() * total;
    for (const [i, v] of opts.values.entries()) {
      x -= w[i] ?? 0;
      if (x < 0) return v;
    }
    return opts.values[opts.values.length - 1] ?? 0;
  };
  return gridText(Array.from({ length: rows }, () => Array.from({ length: cols }, pick)));
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

/** The `grid` picture for a cell grid: text and tone per cell, the current cell, and waiting cells. */
export function cellViz(
  grid: ReadonlyArray<ReadonlyArray<number | string>>,
  more: {
    text?: ((v: number | string, r: number, c: number) => string) | undefined;
    tone?: ((v: number | string, r: number, c: number) => Tone) | undefined;
    current?: Cell | null | undefined;
    waiting?: ReadonlyArray<Cell> | undefined;
    waitingLabel?: string | undefined;
  } = {},
): Viz {
  const text: (v: number | string, r: number, c: number) => string = more.text ?? ((v) => S(v));
  const tone: (v: number | string, r: number, c: number) => Tone = more.tone ?? (() => 'plain');
  return gridViz(
    grid.map((row, r) => row.map((v, c) => text(v, r, c))),
    {
      tones: grid.map((row, r) => row.map((v, c) => tone(v, r, c))),
      current: more.current ?? null,
      deps: (more.waiting ?? []).map(([y, x]) => [y, x] as const),
      depsLabel: more.waitingLabel ?? 'waiting in the queue',
    },
  );
}

export const cellName = ([r, c]: Cell): string => `(${S(r)}, ${S(c)})`;
