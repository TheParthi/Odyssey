import { err, intValue } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { ADJ_LINES, adjacency, adjNotes, credit, graphInput, graphViz, N, randInt, randomGraph, traceAdj, type Edge, type GraphIn } from './kit.js';

/**
 * The Odyssey Sheet's all-pairs, delay, rising-water and spanning-tree problems (positions
 * 409–412, 415 and 416; position 414, the disjoint set, is the upgraded legacy `dsu` problem).
 *
 * Weighted edges are typed `0-1:4` (from-to:weight); commas, semicolons or new lines separate
 * them. The kit's edge parser is unweighted, so a small weighted one lives here. A distance
 * matrix is typed one row per line, with −1 meaning "no edge", as in the original.
 */

const S = String;
const arr = (xs: ReadonlyArray<number | string>) => `[${xs.join(',')}]`;
const inf = (x: number) => (x === Infinity ? '∞' : S(x));
type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

// ───────────────────────────── weighted graph input ─────────────────────────────

type WEdge = [number, number, number];

interface WIn {
  readonly n: number;
  readonly edges: WEdge[];
}

interface WOpts {
  readonly maxEdges: number;
  readonly minW: number;
  readonly maxW: number;
  readonly directed: boolean;
  /** 0: nodes 0 to n − 1. 1: nodes 1 to n. */
  readonly base: 0 | 1;
}

/** `0-1:4, 1-2:7` → [from, to, weight] triples in typed order. Refuses self-loops and repeats. */
function wEdges(raw: string | undefined, field: string, n: number, o: WOpts): Parsed<WEdge[]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const parts = text.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > o.maxEdges) return err(field, `${S(parts.length)} edges is over the limit of ${S(o.maxEdges)}.`);
  const lo = o.base;
  const hi = n - 1 + o.base;
  const seen = new Set<string>();
  const out: WEdge[] = [];
  for (const p of parts) {
    const m = /^(\d+)\s*(?:-|->)\s*(\d+)\s*:\s*(\d+)$/.exec(p);
    if (m === null) return err(field, `"${p}" is not a weighted edge. Write from-to:weight, like ${S(lo)}-${S(lo + 1)}:4.`);
    const u = Number(m[1]);
    const v = Number(m[2]);
    const w = Number(m[3]);
    if (u < lo || v < lo || u > hi || v > hi) return err(field, `"${p}": nodes are numbered ${S(lo)} to ${S(hi)}.`);
    if (u === v) return err(field, `"${p}" joins a node to itself; self-loops are not allowed here.`);
    if (w < o.minW || w > o.maxW) return err(field, `"${p}": weights are whole numbers from ${S(o.minW)} to ${S(o.maxW)}.`);
    const key = o.directed ? `${S(u)}>${S(v)}` : `${S(Math.min(u, v))}-${S(Math.max(u, v))}`;
    if (seen.has(key)) return err(field, `"${p}" is listed twice; each edge may appear once.`);
    seen.add(key);
    out.push([u, v, w]);
  }
  return { ok: true, input: out };
}

const wText = (edges: ReadonlyArray<WEdge>) => edges.map(([u, v, w]) => `${S(u)}-${S(v)}:${S(w)}`).join(', ');

/** A random weighted graph as raw text; `base` 1 numbers the nodes 1 to n. */
function randomW(
  rand: () => number,
  o: { minN: number; maxN: number; maxEdges: number; directed: boolean; minW: number; maxW: number; base: 0 | 1 },
): { n: string; edges: string } {
  const n = randInt(rand, o.minN, o.maxN);
  const p = 0.2 + rand() * 0.5;
  const pairs: WEdge[] = [];
  for (let u = 0; u < n; u++) {
    for (let v = o.directed ? 0 : u + 1; v < n; v++) {
      if (u !== v && rand() < p) pairs.push([u + o.base, v + o.base, randInt(rand, o.minW, o.maxW)]);
    }
  }
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const a = pairs[i] as WEdge;
    pairs[i] = pairs[j] as WEdge;
    pairs[j] = a;
  }
  return { n: S(n), edges: wText(pairs.slice(0, o.maxEdges)) };
}

/** The `graph` picture with real weights; `drawn` circles numbered 0 to drawn − 1. */
function wPic(
  drawn: number,
  edges: ReadonlyArray<WEdge>,
  directed: boolean,
  more: {
    current?: number | null | undefined;
    settled?: ReadonlyArray<number> | undefined;
    frontier?: ReadonlyArray<string> | undefined;
    frontierLabel?: string | undefined;
    dist?: ReadonlyArray<number | null> | undefined;
    edge?: [number, number] | null | undefined;
    tree?: ReadonlyArray<[number, number]> | undefined;
  } = {},
): Viz {
  return {
    kind: 'graph',
    n: drawn,
    edges: edges.map(([u, v, w]) => ({ u, v, w })),
    directed,
    current: more.current ?? null,
    settled: [...(more.settled ?? [])],
    frontier: [...(more.frontier ?? [])],
    frontierLabel: more.frontierLabel ?? 'Waiting',
    dist: more.dist ? more.dist.map((d) => (d === null || d === Infinity ? null : d)) : new Array<number | null>(drawn).fill(null),
    edge: more.edge ?? null,
    treeEdges: (more.tree ?? []).map(([a, b]) => [a, b] as const),
  };
}

/** A distance matrix as the `grid` picture: ∞ for "no path yet", blank for "not computed". */
function matPic(rows: ReadonlyArray<ReadonlyArray<number | null>>, n: number, more: { current?: [number, number] | null | undefined; deps?: ReadonlyArray<[number, number]> | undefined; label?: string | undefined } = {}): Viz {
  const cells = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    const x = rows[i]?.[j];
    return x === undefined || x === null ? '' : inf(x);
  }));
  return gridViz(cells, {
    tones: cells.map((r, i) => r.map((c, j): Tone => (more.current && more.current[0] === i && more.current[1] === j ? 'on' : c === '' ? 'muted' : c === '∞' ? 'off' : 'plain'))),
    current: more.current ?? null,
    deps: (more.deps ?? []).map(([a, b]) => [a, b] as const),
    depsLabel: more.label ?? 'read to compute it',
  });
}

// ───────────────────────────── 409 Floyd–Warshall ─────────────────────────────

interface MatIn {
  readonly matrix: number[][];
}

const FW_MAX_N = 4;
const FW_MAX_W = 99;

function parseMatrix(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('matrix', 'Enter at least one row.');
  if (lines.length > FW_MAX_N) return err('matrix', `${S(lines.length)} rows is over the limit of ${S(FW_MAX_N)}.`);
  const n = lines.length;
  const rows: number[][] = [];
  for (const [i, l] of lines.entries()) {
    const parts = l.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== n) return err('matrix', `Row ${S(i + 1)} has ${S(parts.length)} entries; the matrix must be square (${S(n)} × ${S(n)}).`);
    const row: number[] = [];
    for (const p of parts) {
      if (!/^-?\d+$/.test(p)) return err('matrix', `Row ${S(i + 1)}: "${p}" is not a whole number.`);
      const x = Number(p);
      if (x < -1 || x > FW_MAX_W) return err('matrix', `Row ${S(i + 1)}: ${p} is outside −1 to ${S(FW_MAX_W)} (−1 means no edge).`);
      row.push(x);
    }
    if (row[i] !== 0) return err('matrix', `Row ${S(i + 1)}: the entry on the diagonal must be 0 (a node is 0 away from itself).`);
    rows.push(row);
  }
  return { ok: true, input: rows };
}

const matText = (m: ReadonlyArray<ReadonlyArray<number>>) => m.map((r) => r.join(' ')).join('\n');

/** Independent: relax every pair through every node until nothing changes (a fixed point). */
function allPairsFixedPoint(matrix: ReadonlyArray<ReadonlyArray<number>>): number[][] {
  const n = matrix.length;
  const d = matrix.map((r) => r.map((x) => (x < 0 ? Infinity : x)));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        for (let m = 0; m < n; m++) {
          const w = matrix[m]?.[j] ?? -1;
          const via = (d[i]?.[m] ?? Infinity) + (w < 0 ? Infinity : w);
          const row = d[i] as number[];
          if (via < (row[j] ?? Infinity)) {
            row[j] = via;
            changed = true;
          }
        }
      }
    }
  }
  return d.map((r) => r.map((x) => (x === Infinity ? -1 : x)));
}

const fwFn = N(1, 'Declares solve, which returns the shortest distance between every ordered pair of nodes.', 'The playground and the tests call solve with the adjacency matrix of a directed weighted graph.', 'Destructuring names matrix: matrix[i][j] is the weight of the edge i → j, or −1 when there is none.', 'A matrix suits an all-pairs problem: the answer has the same n × n shape as the input.', 'Any routine that builds a full table of travel times, costs or hop counts.');

const fwBrute: Approach<MatIn, number[][]> = {
  key: 'brute',
  name: 'Bellman-Ford from every node',
  idea: 'Solve the single-source problem n times: from each start node, sweep every edge n − 1 times and let each edge shorten the distance to its end node. Each source costs O(V × E), so all of them cost O(V² × E), which is O(V⁴) on a dense graph.',
  listing: `function solve({ matrix }) {
  const n = matrix.length;
  const edges = [];
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u !== v && matrix[u][v] !== -1) edges.push([u, v, matrix[u][v]]);
    }
  }
  const out = [];
  for (let s = 0; s < n; s++) {
    const dist = new Array(n).fill(Infinity);
    dist[s] = 0;
    for (let round = 1; round < n; round++) {
      for (const [u, v, w] of edges) {
        if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
      }
    }
    out.push(dist.map((x) => (x === Infinity ? -1 : x)));
  }
  return out;
}`,
  syntaxLines: [7, 8, 16, 17, 19, 21],
  notes: [
    fwFn,
    N(2, 'Reads the number of nodes from the matrix size.', 'Every loop below runs over the nodes 0 to n − 1.', 'The matrix is n × n, so its number of rows is n.', 'Passing n separately would let it disagree with the matrix.', 'Taking the size of a square table before walking it.'),
    N(3, 'Starts an empty list of edges.', 'Bellman-Ford sweeps a list of edges, so the matrix is turned into one first.', 'An array that will hold [from, to, weight] triples.', 'Sweeping the matrix directly works too, but visits every −1 cell in every round.', 'Converting a dense table into a sparse list of real links.'),
    N(4, 'Walks every row u of the matrix.', 'Row u holds the edges leaving node u.', 'u runs from 0 to n − 1.', 'Row by row is the natural reading order of a matrix.', 'Scanning a table one row at a time.'),
    N(5, 'Walks every column v of row u.', 'Each cell (u, v) may hold one edge u → v.', 'v runs from 0 to n − 1, so all n² cells are seen once.', 'The two loops together are the O(n²) price of reading a matrix.', 'Visiting every cell of a square grid.'),
    N(6, 'Keeps the cell as an edge when it is off the diagonal and not −1.', 'The diagonal is the 0 distance to itself and −1 means no edge, so neither is a real link.', 'Pushes [u, v, weight] onto the edge list.', 'Keeping only real edges makes each later sweep cost E instead of n².', 'Filtering placeholder values out of input data.'),
    N(9, 'Starts the answer as an empty list of rows.', 'Row s of the answer will be the distances from node s.', 'Each source run pushes one finished row.', 'Filling a preset n × n table works as well; pushing keeps each run separate.', 'Building a table row by row.'),
    N(10, 'Picks every node in turn as the start.', 'All-pairs distances are n single-source problems, one per start node.', 's runs from 0 to n − 1.', 'This outer loop is what makes the approach n times the cost of one Bellman-Ford.', 'Repeating a single-source search to cover every source.'),
    N(11, 'Sets every distance from s to Infinity.', 'Nothing is known to be reachable from s yet.', 'new Array(n).fill(Infinity) gives one entry per node.', 'Infinity plus a weight is still Infinity, so an unreached node can never improve another.', 'Starting a shortest-path search with "unknown" everywhere.'),
    N(12, 'Sets the distance from s to itself to 0.', 'The start is reached without using any edge.', 'One assignment into the fresh array.', 'Everything else is found by relaxing edges out from this one known value.', 'Seeding a search at its start point.'),
    N(13, 'Repeats the sweep n − 1 times.', 'A shortest path uses at most n − 1 edges, and each sweep fixes at least one more edge of every path.', 'round counts from 1 to n − 1; with one node the loop does not run.', 'Stopping early when a sweep changes nothing would save time; the plain bound is easier to trust.', 'Bellman-Ford, the shortest-path method that copes with any non-negative or negative weights.'),
    N(14, 'Walks every edge u → v with weight w.', 'Any edge may be the one that gives v a shorter route in this round.', 'Destructuring names the start u, the end v and the weight w.', 'Visiting every edge every round, whether useful or not, is where the extra cost comes from.', 'An edge-list sweep, as in distance-vector routing.'),
    N(15, 'Lets the edge shorten the distance to v (a relaxation).', 'Going to u and then along the edge costs dist[u] + w; if that beats dist[v], it is the better route.', 'Strict < keeps an equal distance unchanged.', 'This is the same comparison Floyd–Warshall makes, but repeated per source.', 'Relaxation, the core move of every shortest-path algorithm.'),
    N(18, 'Stores the finished row for s, with −1 for nodes s cannot reach.', 'The answer marks "no path" with −1, as the input does.', 'map turns Infinity back into −1 and copies every other distance.', 'Keeping Infinity inside the algorithm and converting only at the end keeps the comparisons simple.', 'Turning an internal sentinel into the value the caller expects.'),
    N(20, 'Returns the n rows of distances.', 'Row i, column j is the shortest distance from i to j.', 'The list built one source at a time.', 'Returning a new matrix instead of overwriting the input keeps the input intact.', 'Handing back a full distance table.'),
  ],
  complexity: { time: 'O(V² × E)', space: 'O(V² + E)', reason: 'Reading the matrix costs V². Then for each of the V sources, n − 1 rounds each sweep all E edges: V × V × E. The edge list and the answer table are stored.' },
  run({ matrix }, t) {
    const n = matrix.length;
    const edges: WEdge[] = [];
    const out: number[][] = [];
    let dist: number[] = [];
    let s = -1;
    const rows = () => Array.from({ length: n }, (_, i) => (i < out.length ? (out[i] ?? []).map((x) => (x === -1 ? Infinity : x)) : i === s ? dist : []));
    const pic = (cur: [number, number] | null = null, deps: [number, number][] = []) => matPic(rows(), n, { current: cur, deps, label: 'distance used' });
    t.emit('n', 2, `The matrix has ${S(n)} row(s), so there are ${S(n)} node(s).`, pic(), [['n', n]]);
    t.emit('edges', 3, 'Start an empty list of real edges.', pic(), [['edges', '[]']]);
    for (let u = 0; u < n; u++) {
      t.emit('row', 4, `Read row ${S(u)}: the edges leaving node ${S(u)}.`, pic(), [['u', u]]);
      t.emit('cols', 5, `Walk the ${S(n)} column(s) of row ${S(u)}.`, pic(), [['u', u]]);
      for (let v = 0; v < n; v++) {
        const x = matrix[u]?.[v] ?? -1;
        if (u !== v && x !== -1) edges.push([u, v, x]);
        t.emit('cell', 6, u === v ? `Cell (${S(u)}, ${S(v)}) is on the diagonal: not an edge.` : x === -1 ? `Cell (${S(u)}, ${S(v)}) is −1: no edge from ${S(u)} to ${S(v)}.` : `Cell (${S(u)}, ${S(v)}) holds ${S(x)}: keep the edge ${S(u)} → ${S(v)}.`, pic(), [['edges', edges.length]]);
      }
    }
    t.emit('out', 9, `${S(edges.length)} real edge(s) found. The answer starts with no rows.`, pic(), [['out', '[]']]);
    for (s = 0; s < n; s++) {
      dist = [];
      t.emit('source', 10, `Start a fresh single-source search from node ${S(s)}.`, pic(), [['s', s]]);
      dist = new Array<number>(n).fill(Infinity);
      t.emit('fill', 11, `Every distance from ${S(s)} starts at ∞.`, pic(), [['dist', arr(dist.map(inf))]]);
      dist[s] = 0;
      t.emit('zero', 12, `Node ${S(s)} is 0 away from itself.`, pic([s, s]), [['dist', arr(dist.map(inf))]]);
      for (let round = 1; ; round++) {
        t.emit('round', 13, round < n ? `Sweep ${S(round)} of ${S(n - 1)} over all the edges.` : `All ${S(n - 1)} sweep(s) are done for source ${S(s)}.`, pic(), [['round', round]]);
        if (round >= n) break;
        t.emit('sweep', 14, `Walk the ${S(edges.length)} edge(s) in order.`, pic(), [['round', round]]);
        for (const [u, v, w] of edges) {
          const via = (dist[u] ?? Infinity) + w;
          const old = dist[v] ?? Infinity;
          if (via < old) dist[v] = via;
          t.emit('relax', 15, via < old ? `Edge ${S(u)} → ${S(v)} (${S(w)}): ${inf(dist[u] ?? Infinity)} + ${S(w)} = ${S(via)} beats ${inf(old)}, so dist[${S(v)}] = ${S(via)}.` : `Edge ${S(u)} → ${S(v)} (${S(w)}): ${inf(dist[u] ?? Infinity)} + ${S(w)} = ${inf(via)} does not beat ${inf(old)}.`, pic([s, v]), [['dist', arr(dist.map(inf))]]);
        }
      }
      out.push(dist.map((x) => (x === Infinity ? -1 : x)));
      t.emit('row', 18, `Row ${S(s)} is final: ${arr(out[s] ?? [])} (−1 means unreachable).`, pic(), [['out', out.length]]);
    }
    s = -1;
    t.emit('return', 20, `All ${S(n)} row(s) of shortest distances are ready.`, pic(), [['rows', n]]);
    return out;
  },
};

export const floydWarshall: AlgorithmDef<MatIn, number[][]> = {
  id: 'floyd-warshall',
  title: 'Floyd–Warshall algorithm',
  source: credit(127, 'Floyd warshall algorithm', 409, 'floyd-warshall-algorithm'),
  family: 'graph',
  catalogueIds: ['t0127'],
  fields: [{ name: 'matrix', label: 'Adjacency matrix', hint: `One row per line, numbers separated by spaces. Entry (i, j) is the weight of edge i → j (0 to ${S(FW_MAX_W)}), or −1 for no edge. The diagonal is 0. Up to ${S(FW_MAX_N)} × ${S(FW_MAX_N)}.`, multiline: true }],
  limits: `A square matrix of 1 to ${S(FW_MAX_N)} rows, entries −1 (no edge) or 0 to ${S(FW_MAX_W)}, zeros on the diagonal. (The original allows 100 nodes and weights up to 1000; this size keeps every one of the n³ comparisons visible.)`,
  parse(raw) {
    const m = parseMatrix(raw['matrix']);
    if (!m.ok) return m;
    return { ok: true, input: { matrix: m.input } };
  },
  optimalName: 'Floyd–Warshall: allow one more stopover node per round',
  approaches: [fwBrute],
  listing: `function solve({ matrix }) {
  const n = matrix.length;
  const d = matrix.map((row) => row.map((x) => (x === -1 ? Infinity : x)));
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
      }
    }
  }
  return d.map((row) => row.map((x) => (x === Infinity ? -1 : x)));
}`,
  syntaxLines: [8, 9, 10, 12],
  notes: [
    fwFn,
    N(2, 'Reads the number of nodes from the matrix size.', 'All three loops run over the nodes 0 to n − 1.', 'The matrix is n × n, so its number of rows is n.', 'Passing n separately would let it disagree with the matrix.', 'Taking the size of a square table before walking it.'),
    N(3, 'Copies the matrix, turning every −1 into Infinity.', 'With Infinity for "no edge", a missing link can never look shorter than a real one, and the sum test needs no special case.', 'Two nested maps build a fresh n × n table; the input is left alone.', 'Keeping −1 would need an extra check before every addition; a huge number like 1e9 also works if it cannot overflow.', 'Preparing a distance table where "unknown" must compare as larger than everything.'),
    N(4, 'Lets node k be used as a stopover, one node at a time.', 'After round k, d[i][j] is the shortest route from i to j whose middle nodes are all among 0 to k.', 'k runs from 0 to n − 1, and it must be the OUTERMOST loop.', 'Putting k inside the i or j loop breaks the invariant and gives wrong answers on some graphs.', 'Dynamic programming over a growing set of allowed intermediate points.'),
    N(5, 'Walks every start node i.', 'Every pair (i, j) may gain a shorter route through k.', 'i runs from 0 to n − 1.', 'Rows in order; any order of i and j works once k is fixed.', 'Visiting every row of a table.'),
    N(6, 'Walks every end node j.', 'Together with i this visits all n² pairs in each round.', 'j runs from 0 to n − 1.', 'Columns in order; any order works inside a round.', 'Visiting every cell of a square table.'),
    N(7, 'Uses k as a stopover if going i → k → j is shorter than the best i → j so far.', 'The best route through k is the best i → k route followed by the best k → j route, both already known.', 'Strict < keeps the old value on a tie; Infinity + anything stays Infinity and never wins.', 'Updating in place is safe: in round k, d[i][k] and d[k][j] cannot change (with no negative cycle).', 'Transitive closure, routing tables, and any all-pairs shortest path on a small dense graph.'),
    N(11, 'Returns the table, turning Infinity back into −1.', 'The answer marks "no path" with −1, just as the input marks "no edge".', 'Two nested maps copy each distance and replace Infinity.', 'The original updates the matrix in place; returning a new one shows the same values and keeps the input for comparison.', 'Turning an internal sentinel into the value the caller expects.'),
  ],
  complexity: { time: 'O(V³)', space: 'O(V²)', reason: 'Three nested loops over the V nodes make V × V × V constant-time comparisons. The distance table is the only extra storage (the original reuses the input matrix, which needs no extra space at all).' },
  run({ matrix }, t) {
    const n = matrix.length;
    const d = matrix.map((r) => r.map((x) => (x === -1 ? Infinity : x)));
    const at = (i: number, j: number) => d[i]?.[j] ?? Infinity;
    const pic = (cur: [number, number] | null = null, deps: [number, number][] = []) => matPic(d, n, { current: cur, deps, label: 'the two halves via k' });
    t.emit('n', 2, `The matrix has ${S(n)} row(s), so there are ${S(n)} node(s).`, pic(), [['n', n]]);
    t.emit('copy', 3, 'Copy the matrix; every −1 (no edge) becomes ∞.', pic(), [['d', d.map((r) => arr(r.map(inf))).join(' ')]]);
    for (let k = 0; k < n; k++) {
      t.emit('k', 4, `Round ${S(k)}: routes may now pass through node ${S(k)}.`, pic(), [['k', k]]);
      for (let i = 0; i < n; i++) {
        t.emit('i', 5, `Start node i = ${S(i)}.`, pic(), [['k', k], ['i', i]]);
        t.emit('j', 6, `Try every end node j for the pair starting at ${S(i)}.`, pic(), [['k', k], ['i', i]]);
        for (let j = 0; j < n; j++) {
          const via = at(i, k) + at(k, j);
          const old = at(i, j);
          if (via < old) (d[i] as number[])[j] = via;
          t.emit('relax', 7, via < old ? `${S(i)} → ${S(k)} → ${S(j)} costs ${inf(at(i, k))} + ${inf(at(k, j))} = ${S(via)}, better than ${inf(old)}: d[${S(i)}][${S(j)}] = ${S(via)}.` : `${S(i)} → ${S(k)} → ${S(j)} costs ${inf(at(i, k))} + ${inf(at(k, j))} = ${inf(via)}, no better than ${inf(old)}.`, pic([i, j], [[i, k], [k, j]]), [['k', k], ['i', i], ['j', j]]);
        }
      }
    }
    const out = d.map((r) => r.map((x) => (x === Infinity ? -1 : x)));
    t.emit('return', 11, 'Every node has been tried as a stopover: the table holds all shortest distances (∞ becomes −1).', pic(), [['rows', n]]);
    return out;
  },
  oracle: ({ matrix }) => allPairsFixedPoint(matrix),
  format: (o) => matText(o),
  teaching: {
    statement: 'A directed graph has n nodes numbered 0 to n − 1, given as an n × n matrix: entry (i, j) is the weight of the edge from i to j, or −1 when there is no such edge, and the diagonal is 0. Weights are never negative. Work out the shortest distance from every node to every other node, and give it back as a matrix of the same shape with −1 where no route exists.',
    inputFormat: `The matrix, one row per line, entries separated by spaces: −1 for "no edge", otherwise a weight from 0 to ${S(FW_MAX_W)}, and 0 on the diagonal. 1 to ${S(FW_MAX_N)} rows.`,
    outputFormat: 'The matrix of shortest distances, one row per line. Entry (i, j) is the shortest distance from i to j, or −1 if j cannot be reached from i. (The original changes the input matrix in place; Odyssey returns the changed matrix.)',
    intuition: 'Think of adding cities to a list of allowed changeover points one at a time. With no changeovers allowed, only direct edges count. When city k joins the list, a trip from i to j can now change at k, and the best such trip is just the best trip to k plus the best trip from k. After every city has joined, every route is allowed.',
    bruteForce: 'Run a single-source shortest-path search from every node. Bellman-Ford from each node does n − 1 sweeps over all E edges, so all of them take O(V² × E), which is O(V⁴) when the graph is dense.',
    optimal: 'Floyd–Warshall: three nested loops with the stopover k outermost. For each k and each pair (i, j), replace d[i][j] by d[i][k] + d[k][j] when that is smaller. O(V³) time and only the matrix itself as storage. (Running Dijkstra from every node is O(V × E log V), better on sparse graphs, but Floyd–Warshall is simpler and also handles negative edges.)',
    edgeCases: ['A single node: the answer is the 1 × 1 matrix 0.', 'A node with no edges out: its row stays −1 everywhere except its own 0.', 'A route through other nodes can beat a direct edge, so a direct weight is not final.', 'A 0-weight edge: two nodes can be 0 apart while still being different nodes.'],
    mistakes: ['Putting the k loop inside the i or j loop; k must be outermost.', 'Adding −1 values as if they were weights instead of treating them as "no edge".', 'Using a huge number for "no edge" and letting the sum of two of them overflow in a fixed-width language.', 'Forgetting to turn the "infinite" entries back into −1 at the end.'],
    hints: ['If you only allow node 0 as a changeover point, which distances can improve?', 'Suppose you know the best routes using stopovers 0 to k − 1. How does allowing k change d[i][j]?', 'Which of the three loops has to be outermost, and why?'],
    interview: 'State the recurrence (best route using stopovers 0..k), the k-outermost loop order, O(V³) time and O(V²) space. Mention detecting a negative cycle by a negative diagonal entry afterwards, and compare with running Dijkstra from every node on sparse graphs.',
  },
  examples: [
    { name: 'A detour beats the direct edge', raw: { matrix: '0 5 -1 12\n-1 0 2 -1\n-1 -1 0 3\n1 -1 -1 0' }, why: 'The direct edge 0 → 3 costs 12, but 0 → 1 → 2 → 3 costs 10; every node can reach every other through the loop back from 3 to 0.' },
    { name: 'A node nobody leaves', raw: { matrix: '0 4 -1\n-1 0 -1\n-1 7 0' }, why: 'Node 1 has no edges out, so its row stays −1 apart from its own 0, and nothing reaches node 2 or node 0 from elsewhere.' },
    { name: 'Single node', raw: { matrix: '0' }, why: 'The smallest case: the answer is just 0.' },
    { name: 'A free edge', raw: { matrix: '0 0 6\n-1 0 1\n-1 -1 0' }, why: 'The edge 0 → 1 costs 0, so going through 1 makes 0 → 2 cost 1 instead of 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, FW_MAX_N);
    const p = 0.3 + rand() * 0.5;
    const m = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : rand() < p ? (rand() < 0.1 ? 0 : randInt(rand, 1, 15)) : -1)));
    return { matrix: matText(m) };
  },
};

// ───────────────────────────── 410 City with the fewest neighbours within a threshold ─────────────────────────────

interface CityIn {
  readonly n: number;
  readonly edges: WEdge[];
  readonly threshold: number;
}

const CITY_MAX_N = 5;
const CITY_MAX_E = 7;
const CITY_MAX_W = 9;
const CITY_MAX_T = 30;

const cityFn = N(1, 'Declares solve, which returns the city with the fewest other cities within the threshold distance.', 'The playground and the tests call solve with the city count, the weighted roads and the threshold.', 'Destructuring names n (cities 0 to n − 1), edges (the [u, v, w] roads, usable both ways) and threshold.', 'A single city number is the whole answer, as in the original.', 'Choosing a site by how many places lie within a travel budget.');

const cityPick = (from: number) => [
  N(from, 'Keeps the city if its count is at most the fewest seen so far.', 'A smaller count is a better city, and on a tie the later (larger-numbered) city must win.', 'Using <= instead of < lets an equal count replace the earlier city.', 'Scanning cities from high to low with < would give the same tie rule.', 'Arg-min with a "last one wins" tie rule.'),
  N(from + 1, 'Records this city as the best so far.', 'It has the fewest reachable neighbours of all cities seen.', 'A plain assignment of the city number.', 'Keeping the index, not the count alone, is what lets us return the city.', 'Tracking the position of the best value in a scan.'),
  N(from + 2, 'Records its count as the new fewest.', 'Later cities are compared with this count.', 'A plain assignment of the count.', 'Updating both together keeps best and fewest consistent.', 'Tracking the best value itself next to its position.'),
];

const cityBrute: Approach<CityIn, number> = {
  key: 'brute',
  name: 'Bellman-Ford from every city, counting as you go',
  idea: 'For each city, find its distances to all others with Bellman-Ford (n − 1 sweeps over the roads, each road tried both ways), then count the cities within the threshold. n sources × n − 1 sweeps × E roads is O(V² × E), which is O(V⁴) on a dense map.',
  listing: `function solve({ n, edges, threshold }) {
  let best = -1, fewest = Infinity;
  for (let s = 0; s < n; s++) {
    const dist = new Array(n).fill(Infinity);
    dist[s] = 0;
    for (let round = 1; round < n; round++) {
      for (const [u, v, w] of edges) {
        if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
        if (dist[v] + w < dist[u]) dist[u] = dist[v] + w;
      }
    }
    const count = dist.filter((x, j) => j !== s && x <= threshold).length;
    if (count <= fewest) {
      best = s;
      fewest = count;
    }
  }
  return best;
}`,
  syntaxLines: [10, 11, 16, 17, 19],
  notes: [
    cityFn,
    N(2, 'Starts with no best city and an infinite "fewest" count.', 'The first city checked must always become the best so far.', 'best = −1 marks "none yet"; Infinity is larger than any real count.', 'Starting fewest at n would also work, since no count can exceed n − 1.', 'Initialising a running minimum.'),
    N(3, 'Takes every city in turn as the start.', 'Each city needs its own distances to every other city.', 's runs from 0 to n − 1, the same order the tie rule depends on.', 'This outer loop is what repeats the whole single-source search n times.', 'Repeating a single-source search to cover every source.'),
    N(4, 'Sets every distance from s to Infinity.', 'No other city is known to be reachable yet.', 'new Array(n).fill(Infinity), one entry per city.', 'Infinity plus a weight stays Infinity, so an unreached city never improves another.', 'Starting a shortest-path search with "unknown" everywhere.'),
    N(5, 'Sets the distance from s to itself to 0.', 'The start city is reached without travelling.', 'One assignment into the fresh array.', 'Everything else is found by relaxing roads out from this value.', 'Seeding a search at its start point.'),
    N(6, 'Repeats the sweep n − 1 times.', 'A shortest route visits each city at most once, so it uses at most n − 1 roads.', 'round counts from 1 to n − 1; with one city the loop does not run.', 'Stopping when a sweep changes nothing would save work; the fixed bound is simpler.', 'Bellman-Ford rounds.'),
    N(7, 'Walks every road u – v with length w.', 'Any road may give one of its ends a shorter route in this round.', 'Destructuring names the two ends and the length.', 'Every road every round, useful or not: the cost of this approach.', 'An edge-list sweep over an undirected graph.'),
    N(8, 'Tries the road from u to v.', 'Reaching u and driving to v may beat the best route to v so far.', 'Strict < keeps an equal distance unchanged.', 'An undirected road is two directed edges, so it is relaxed in both directions.', 'Relaxation, the core move of shortest paths.'),
    N(9, 'Tries the same road from v to u.', 'Roads work both ways, so v may give u a shorter route too.', 'The mirror of the line above.', 'Storing each road twice in an edge list would do the same with one line.', 'Relaxing an undirected edge.'),
    N(12, 'Counts the other cities within the threshold of s.', 'That count is how we compare cities.', 'filter keeps distances ≤ threshold at positions other than s; length counts them.', 'A loop with a counter does the same; filter keeps it on one line.', 'Counting the items within a radius.'),
    ...cityPick(13),
    N(18, 'Returns the chosen city.', 'Every city has been compared, and ties went to the larger number.', 'best holds a city number from 0 to n − 1.', 'Returning the count as well would answer a different question.', 'Handing back the winner of an arg-min scan.'),
  ],
  complexity: { time: 'O(V² × E)', space: 'O(V)', reason: 'For each of the V cities, n − 1 rounds sweep all E roads twice: V × V × E. Only one distance array of V entries is alive at a time.' },
  run({ n, edges, threshold }, t) {
    let best = -1;
    let fewest = Infinity;
    let dist: number[] = new Array<number>(n).fill(Infinity);
    let cur: number | null = null;
    let edge: [number, number] | null = null;
    const pic = () => wPic(n, edges, false, { current: cur, dist, edge, settled: best >= 0 ? [best] : [], frontier: best >= 0 ? [`best ${S(best)} (${S(fewest)})`] : [], frontierLabel: 'Best so far' });
    t.emit('init', 2, 'No best city yet; the fewest count starts at ∞.', pic(), [['best', best], ['fewest', '∞']]);
    for (let s = 0; s < n; s++) {
      cur = s;
      dist = new Array<number>(n).fill(Infinity);
      t.emit('source', 3, `Work out the distances from city ${S(s)}.`, pic(), [['s', s]]);
      t.emit('fill', 4, `Every distance from ${S(s)} starts at ∞.`, pic(), [['dist', arr(dist.map(inf))]]);
      dist[s] = 0;
      t.emit('zero', 5, `City ${S(s)} is 0 away from itself.`, pic(), [['dist', arr(dist.map(inf))]]);
      for (let round = 1; ; round++) {
        edge = null;
        t.emit('round', 6, round < n ? `Sweep ${S(round)} of ${S(n - 1)} over the roads.` : `All ${S(n - 1)} sweep(s) are done for city ${S(s)}.`, pic(), [['round', round]]);
        if (round >= n) break;
        t.emit('roads', 7, `Walk the ${S(edges.length)} road(s) in order, each tried both ways.`, pic(), [['round', round]]);
        for (const [u, v, w] of edges) {
          edge = [u, v];
          const a = (dist[u] ?? Infinity) + w;
          const oldV = dist[v] ?? Infinity;
          if (a < oldV) dist[v] = a;
          t.emit('relax', 8, a < oldV ? `Road ${S(u)} – ${S(v)} (${S(w)}), from ${S(u)}: ${S(a)} beats ${inf(oldV)}, so dist[${S(v)}] = ${S(a)}.` : `Road ${S(u)} – ${S(v)} (${S(w)}), from ${S(u)}: ${inf(a)} does not beat ${inf(oldV)}.`, pic(), [['dist', arr(dist.map(inf))]]);
          const b = (dist[v] ?? Infinity) + w;
          const oldU = dist[u] ?? Infinity;
          if (b < oldU) dist[u] = b;
          t.emit('relax', 9, b < oldU ? `${S(v)} → ${S(u)}: ${S(b)} beats ${inf(oldU)}, so dist[${S(u)}] = ${S(b)}.` : `${S(v)} → ${S(u)}: ${inf(b)} does not beat ${inf(oldU)}.`, pic(), [['dist', arr(dist.map(inf))]]);
        }
      }
      const count = dist.filter((x, j) => j !== s && x <= threshold).length;
      t.emit('count', 12, `${S(count)} other cit${count === 1 ? 'y is' : 'ies are'} within ${S(threshold)} of city ${S(s)}.`, pic(), [['count', count]]);
      const take = count <= fewest;
      t.emit('compare', 13, take ? `${S(count)} is at most the fewest so far (${inf(fewest)}): city ${S(s)} takes the lead.` : `${S(count)} is more than the fewest so far (${S(fewest)}): keep city ${S(best)}.`, pic(), [['count', count], ['fewest', inf(fewest)]]);
      if (take) {
        best = s;
        t.emit('best', 14, `The best city is now ${S(s)}.`, pic(), [['best', best]]);
        fewest = count;
        t.emit('fewest', 15, `The fewest count is now ${S(count)}.`, pic(), [['fewest', fewest]]);
      }
    }
    cur = null;
    edge = null;
    t.emit('return', 18, `City ${S(best)} has the fewest neighbours within reach (${S(fewest)}).`, pic(), [['best', best]]);
    return best;
  },
};

/** Independent: Dijkstra with a plain "closest unvisited" scan from every city. */
function cityOracle({ n, edges, threshold }: CityIn): number {
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u]?.push([v, w]);
    adj[v]?.push([u, w]);
  }
  let best = 0;
  let fewest = Infinity;
  for (let s = 0; s < n; s++) {
    const dist = new Array<number>(n).fill(Infinity);
    const done = new Array<boolean>(n).fill(false);
    dist[s] = 0;
    for (;;) {
      let u = -1;
      for (let x = 0; x < n; x++) if (!done[x] && (dist[x] ?? Infinity) < Infinity && (u < 0 || (dist[x] ?? 0) < (dist[u] ?? 0))) u = x;
      if (u < 0) break;
      done[u] = true;
      for (const [v, w] of adj[u] ?? []) dist[v] = Math.min(dist[v] ?? Infinity, (dist[u] ?? 0) + w);
    }
    let count = 0;
    for (let j = 0; j < n; j++) if (j !== s && (dist[j] ?? Infinity) <= threshold) count++;
    if (count < fewest || count === fewest) {
      fewest = count;
      best = s;
    }
  }
  return best;
}

export const cityFewestNeighbours: AlgorithmDef<CityIn, number> = {
  id: 'city-fewest-neighbours',
  title: 'City with the smallest number of neighbours within a threshold',
  source: credit(448, 'Find the city with the smallest number of neighbors', 410, 'find-the-city-with-the-smallest-number-of-neighbors'),
  family: 'graph',
  catalogueIds: ['t0448'],
  fields: [
    { name: 'n', label: 'Number of cities', hint: `Cities are numbered 0 to n − 1. 1 to ${S(CITY_MAX_N)}.` },
    { name: 'edges', label: 'Roads', hint: `Two-way roads as a-b:length, like 0-1:3, 1-2:4. Lengths 1 to ${S(CITY_MAX_W)}. Up to ${S(CITY_MAX_E)}; may be empty.`, multiline: true },
    { name: 'threshold', label: 'Threshold distance', hint: `A city counts as a neighbour when it is at most this far away. 1 to ${S(CITY_MAX_T)}.` },
  ],
  limits: `1–${S(CITY_MAX_N)} cities, 0–${S(CITY_MAX_E)} two-way roads of length 1–${S(CITY_MAX_W)}, threshold 1–${S(CITY_MAX_T)}; no self-loops or repeated roads. (The original allows 100 cities and lengths up to 10 000; this size keeps all n³ comparisons visible.)`,
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, CITY_MAX_N);
    if (!n.ok) return n;
    const edges = wEdges(raw['edges'], 'edges', n.input, { maxEdges: CITY_MAX_E, minW: 1, maxW: CITY_MAX_W, directed: false, base: 0 });
    if (!edges.ok) return edges;
    const th = intValue(raw['threshold'], 'threshold', 1, CITY_MAX_T);
    if (!th.ok) return th;
    return { ok: true, input: { n: n.input, edges: edges.input, threshold: th.input } };
  },
  optimalName: 'Floyd–Warshall for all distances, then count per city',
  approaches: [cityBrute],
  listing: `function solve({ n, edges, threshold }) {
  const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [u, v, w] of edges) {
    d[u][v] = w;
    d[v][u] = w;
  }
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
      }
    }
  }
  let best = -1, fewest = Infinity;
  for (let i = 0; i < n; i++) {
    let count = 0;
    for (let j = 0; j < n; j++) {
      if (j !== i && d[i][j] <= threshold) count++;
    }
    if (count <= fewest) {
      best = i;
      fewest = count;
    }
  }
  return best;
}`,
  syntaxLines: [6, 11, 12, 13, 19, 23, 24, 26],
  notes: [
    cityFn,
    N(2, 'Builds an n × n distance table: 0 on the diagonal, Infinity elsewhere.', 'Before any road is read, each city is only known to reach itself.', 'Nested Array.from calls make n separate rows; the function picks 0 or Infinity per cell.', 'Infinity means "no route yet" and never wins a comparison, so no special cases are needed.', 'Setting up an all-pairs distance table.'),
    N(3, 'Walks the roads in the order typed.', 'Each road is a direct route between its two cities.', 'Destructuring names the ends u, v and the length w.', 'The input has no repeated roads, so a plain assignment is enough; with repeats you would keep the minimum.', 'Loading an edge list into a matrix.'),
    N(4, 'Records the road from u to v.', 'Driving u → v directly costs w.', 'Writes w into row u, column v.', 'A matrix gives O(1) lookups, which the triple loop needs.', 'Filling an adjacency matrix.'),
    N(5, 'Records the same road from v to u.', 'Roads work both ways, so the table must be symmetric.', 'Writes w into row v, column u.', 'A directed problem would leave this line out.', 'Undirected adjacency matrices.'),
    N(7, 'Lets city k be used as a stopover, one city per round.', 'After round k every entry is the shortest route whose stopovers are all among cities 0 to k.', 'k runs from 0 to n − 1 and must be the outermost loop.', 'Moving k inside would break that guarantee and give wrong distances.', 'Floyd–Warshall, all-pairs shortest paths.'),
    N(8, 'Walks every start city i.', 'Every pair may gain a shorter route through k.', 'i runs from 0 to n − 1.', 'Any order of i and j works once k is fixed.', 'Visiting every row of a table.'),
    N(9, 'Walks every end city j.', 'Together with i this visits all n² pairs each round.', 'j runs from 0 to n − 1.', 'Using symmetry to do only j > i would halve the work but complicate the code.', 'Visiting every cell of a square table.'),
    N(10, 'Routes i → k → j when that is shorter than the best i → j so far.', 'The best route through k joins the best route to k and the best route from k.', 'Strict < keeps the old value on a tie; Infinity sums never win.', 'Updating in place is safe because row k and column k do not change in round k.', 'The Floyd–Warshall update.'),
    N(14, 'Starts with no best city and an infinite "fewest" count.', 'The first city checked must become the best so far.', 'best = −1 marks "none yet"; Infinity beats nothing.', 'Starting fewest at n also works, since no count exceeds n − 1.', 'Initialising a running minimum.'),
    N(15, 'Walks every city i in increasing order.', 'Each city needs its neighbour count, and the order matters for ties.', 'i runs from 0 to n − 1, so a later tie belongs to a larger number.', 'Walking from n − 1 down with < would apply the same tie rule.', 'Scanning candidates for an arg-min.'),
    N(16, 'Starts the count for city i at zero.', 'The count is rebuilt for every city.', 'A fresh let inside the loop body.', 'Keeping one counter outside would need a reset anyway.', 'Counting per item in a scan.'),
    N(17, 'Walks every other city j.', 'Each one may lie within the threshold of i.', 'j runs over row i of the finished table.', 'Reading the row is O(n); nothing smarter is needed after Floyd–Warshall.', 'Reading one row of a distance table.'),
    N(18, 'Counts j when it is a different city at most threshold away.', 'Those are exactly the neighbours the question counts.', 'j !== i skips the 0 on the diagonal; <= makes the threshold inclusive, as in the original.', 'Using < would quietly drop cities exactly at the threshold.', 'Counting points within a radius.'),
    ...cityPick(20),
    N(25, 'Returns the chosen city.', 'Every city has been compared, and ties went to the larger number.', 'best holds a city number from 0 to n − 1.', 'Returning the count as well would answer a different question.', 'Handing back the winner of an arg-min scan.'),
  ],
  complexity: { time: 'O(V³)', space: 'O(V²)', reason: 'Floyd–Warshall makes V × V × V constant-time comparisons; counting reads the V × V table once. The table is the only large structure.' },
  run({ n, edges, threshold }, t) {
    const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    const at = (i: number, j: number) => d[i]?.[j] ?? Infinity;
    const pic = (cur: [number, number] | null = null, deps: [number, number][] = [], label = 'the two halves via k') => matPic(d, n, { current: cur, deps, label });
    t.emit('table', 2, `Make a ${S(n)} × ${S(n)} table: 0 on the diagonal, ∞ everywhere else.`, pic(), [['n', n]]);
    for (const [u, v, w] of edges) {
      t.emit('road', 3, `Road ${S(u)} – ${S(v)} of length ${S(w)}.`, pic([u, v]), [['u', u], ['v', v], ['w', w]]);
      (d[u] as number[])[v] = w;
      t.emit('set', 4, `d[${S(u)}][${S(v)}] = ${S(w)}.`, pic([u, v]), [['w', w]]);
      (d[v] as number[])[u] = w;
      t.emit('set', 5, `d[${S(v)}][${S(u)}] = ${S(w)} as well: the road is two-way.`, pic([v, u]), [['w', w]]);
    }
    if (edges.length === 0) t.emit('road', 3, 'There are no roads: every city reaches only itself.', pic(), [['edges', 0]]);
    for (let k = 0; k < n; k++) {
      t.emit('k', 7, `Round ${S(k)}: routes may now stop over at city ${S(k)}.`, pic(), [['k', k]]);
      for (let i = 0; i < n; i++) {
        t.emit('i', 8, `Start city i = ${S(i)}.`, pic(), [['k', k], ['i', i]]);
        t.emit('j', 9, `Try every end city j for start ${S(i)}.`, pic(), [['k', k], ['i', i]]);
        for (let j = 0; j < n; j++) {
          const via = at(i, k) + at(k, j);
          const old = at(i, j);
          if (via < old) (d[i] as number[])[j] = via;
          t.emit('relax', 10, via < old ? `${S(i)} → ${S(k)} → ${S(j)} = ${S(via)} beats ${inf(old)}: d[${S(i)}][${S(j)}] = ${S(via)}.` : `${S(i)} → ${S(k)} → ${S(j)} = ${inf(via)}, no better than ${inf(old)}.`, pic([i, j], [[i, k], [k, j]]), [['k', k], ['i', i], ['j', j]]);
        }
      }
    }
    let best = -1;
    let fewest = Infinity;
    t.emit('init', 14, 'All distances are final. No best city yet; the fewest count starts at ∞.', pic(), [['best', best], ['fewest', '∞']]);
    for (let i = 0; i < n; i++) {
      const row: [number, number][] = Array.from({ length: n }, (_, j) => [i, j]);
      t.emit('city', 15, `Count the neighbours of city ${S(i)}.`, pic(null, row, 'row being counted'), [['i', i]]);
      let count = 0;
      t.emit('zero', 16, `City ${S(i)} starts with a count of 0.`, pic(null, row, 'row being counted'), [['count', 0]]);
      t.emit('walk', 17, `Read row ${S(i)} of the table.`, pic(null, row, 'row being counted'), [['i', i]]);
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const near = at(i, j) <= threshold;
        if (near) count++;
        t.emit('check', 18, near ? `City ${S(j)} is ${S(at(i, j))} away, within ${S(threshold)}: count = ${S(count)}.` : `City ${S(j)} is ${inf(at(i, j))} away, beyond ${S(threshold)}: not counted.`, pic([i, j], row, 'row being counted'), [['count', count]]);
      }
      const take = count <= fewest;
      t.emit('compare', 20, take ? `${S(count)} is at most the fewest so far (${inf(fewest)}): city ${S(i)} takes the lead.` : `${S(count)} is more than the fewest so far (${S(fewest)}): keep city ${S(best)}.`, pic(null, row, 'row being counted'), [['count', count], ['fewest', inf(fewest)]]);
      if (take) {
        best = i;
        t.emit('best', 21, `The best city is now ${S(i)}.`, pic(), [['best', best]]);
        fewest = count;
        t.emit('fewest', 22, `The fewest count is now ${S(count)}.`, pic(), [['fewest', fewest]]);
      }
    }
    t.emit('return', 25, `City ${S(best)} has the fewest neighbours within ${S(threshold)} (${S(fewest)}).`, pic(), [['best', best]]);
    return best;
  },
  oracle: cityOracle,
  format: (o) => S(o),
  teaching: {
    statement: 'There are n cities numbered 0 to n − 1 and some two-way roads, each with a length. A city counts as a neighbour of another when the shortest route between them is at most a given threshold. Find the city with the fewest such neighbours; if several cities tie, give the one with the largest number.',
    inputFormat: `n (1 to ${S(CITY_MAX_N)}), the roads as a-b:length (lengths 1 to ${S(CITY_MAX_W)}), and the threshold (1 to ${S(CITY_MAX_T)}).`,
    outputFormat: 'One city number: the city with the fewest neighbours, the largest such number on a tie.',
    intuition: 'The question is about shortest routes between every pair of cities, so first build the full table of distances; after that, each city only needs its row counted. A road that looks long can be beaten by a chain of short roads, which is why plain road lengths are not enough.',
    bruteForce: 'For each city, run a single-source search (Bellman-Ford: n − 1 sweeps over every road) and count the cities within the threshold. That is O(V² × E) in total.',
    optimal: 'Run Floyd–Warshall once to get every shortest distance in O(V³), then count each row in O(V²). Running Dijkstra from every city costs O(V × E log V) and wins on large sparse maps; Floyd–Warshall is shorter to write and fine for the original limits.',
    edgeCases: ['A single city: it has no neighbours, so the answer is 0.', 'Every city has the same count: the largest-numbered city wins the tie.', 'A neighbour exactly at the threshold distance counts (the test is ≤).', 'A city with no roads has 0 neighbours, and only a larger-numbered tie can beat it.'],
    mistakes: ['Breaking ties towards the smaller city number; the rule is the larger.', 'Counting a city as its own neighbour (distance 0).', 'Counting only direct roads instead of shortest routes.', 'Using < for the threshold and missing cities exactly at the limit.'],
    hints: ['What do you need to know about every pair of cities before you can count anything?', 'Which algorithm gives all pairwise distances in one go on a small graph?', 'Scan the cities in increasing order; which comparison makes a later tie win?'],
    interview: 'Say it is all-pairs shortest paths plus a count: Floyd–Warshall in O(V³) for n ≤ 100, or Dijkstra from each city for sparse graphs. Point out the inclusive threshold and the largest-index tie rule, and that roads must be stored in both directions.',
  },
  examples: [
    { name: 'One clear winner', raw: { n: '4', edges: '0-1:3, 1-2:1, 2-3:4, 0-3:9', threshold: '4' }, why: 'Cities 0, 1 and 2 have two or three neighbours within 4, but city 3 has only city 2 (the road to 0 is 9, and the best route there is 8). Answer 3.' },
    { name: 'All tied', raw: { n: '4', edges: '0-1:2, 2-3:2', threshold: '3' }, why: 'Two separate pairs: every city has exactly one neighbour, so the largest number, 3, wins the tie.' },
    { name: 'Single city', raw: { n: '1', edges: '', threshold: '5' }, why: 'The smallest case: city 0 is the only choice.' },
    { name: 'A chain of short roads', raw: { n: '5', edges: '0-1:2, 1-2:2, 0-2:7, 2-3:3, 3-4:6', threshold: '5' }, why: 'The road 0 – 2 is 7, but 0 → 1 → 2 is 4, so cities 0 and 2 are neighbours after all; city 4 is the most isolated.' },
  ],
  generate(rand) {
    const g = randomW(rand, { minN: 1, maxN: CITY_MAX_N, maxEdges: CITY_MAX_E, directed: false, minW: 1, maxW: CITY_MAX_W, base: 0 });
    return { ...g, threshold: S(randInt(rand, 1, 20)) };
  },
};

// ───────────────────────────── 411 Network delay time ─────────────────────────────

interface DelayIn {
  readonly n: number;
  readonly times: WEdge[];
  readonly k: number;
}

const DELAY_MAX_N = 6;
const DELAY_MAX_E = 10;
const DELAY_MAX_W = 9;

const delayFn = N(1, 'Declares solve, which returns how long until every node has the signal, or −1 if some node never gets it.', 'The playground and the tests call solve with the node count, the timed links and the start node.', 'Destructuring names n (nodes 1 to n), times (the [u, v, w] one-way links: from u to v takes w) and k (where the signal starts).', 'Nodes are numbered from 1, as in the original, so arrays get n + 1 slots and slot 0 is unused.', 'Working out how long a broadcast takes to reach every machine.');

const delayEnd = (from: number) => [
  N(from, 'Starts the latest arrival time at 0.', 'The answer is the time the LAST node hears the signal: the largest of all the shortest times.', 'most will grow to the maximum over nodes 1 to n.', 'Math.max(...dist.slice(1)) does the same in one call.', 'Finding when the slowest part of a parallel job finishes.'),
  N(from + 1, 'Takes the largest shortest time over nodes 1 to n.', 'Every node must be reached, so the slowest one decides when the whole network is done.', 'v starts at 1 because slot 0 is unused; Math.max keeps the larger value, and Infinity stays Infinity.', 'Including slot 0 would always give Infinity, a classic off-by-one with 1-based nodes.', 'Taking a maximum over a range of an array.'),
  N(from + 2, 'Returns the time, or −1 if some node was never reached.', 'An Infinity among the times means the signal can never get there.', 'A conditional turns Infinity into −1, the original\'s "impossible" answer.', 'Checking for Infinity inside the loop and returning early also works.', 'Turning an internal sentinel into the caller\'s error value.'),
];

const delayBrute: Approach<DelayIn, number> = {
  key: 'brute',
  name: 'Bellman-Ford: sweep every link n − 1 times',
  idea: 'Start with time 0 at k and ∞ elsewhere, then sweep all the links n − 1 times, letting each link shorten the time to its end node. It needs no priority queue but always does (n − 1) × E relaxations, O(V × E), even when most sweeps change nothing.',
  listing: `function solve({ n, times, k }) {
  const dist = new Array(n + 1).fill(Infinity);
  dist[k] = 0;
  for (let round = 1; round < n; round++) {
    for (const [u, v, w] of times) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  let most = 0;
  for (let v = 1; v <= n; v++) most = Math.max(most, dist[v]);
  return most === Infinity ? -1 : most;
}`,
  syntaxLines: [7, 8, 12],
  notes: [
    delayFn,
    N(2, 'Sets every arrival time to Infinity.', 'No node is known to hear the signal yet.', 'n + 1 slots so that node v sits at index v; slot 0 is never used.', 'Shifting every node down by one would save a slot but adds −1 everywhere.', 'Starting a shortest-path search with "unknown" everywhere.'),
    N(3, 'The start node hears the signal at time 0.', 'The signal begins at k.', 'One assignment into the array.', 'Everything else is found by relaxing links from this value.', 'Seeding a search at its start point.'),
    N(4, 'Repeats the sweep n − 1 times.', 'A fastest route passes through each node at most once, so it has at most n − 1 links.', 'round counts from 1 to n − 1; with one node the loop does not run.', 'Stopping early when a sweep changes nothing would save time; the fixed bound is simpler to trust.', 'Bellman-Ford rounds.'),
    N(5, 'Walks every link u → v that takes w.', 'Any link may give its end node an earlier time in this round.', 'Destructuring names the start u, the end v and the time w.', 'Every link every round, useful or not: the cost of this approach.', 'An edge-list sweep, as in distance-vector routing.'),
    N(6, 'Lets the link give v an earlier arrival time.', 'If the signal reaches u at dist[u], it reaches v by dist[u] + w along this link.', 'Strict < keeps an equal time unchanged; Infinity + w stays Infinity.', 'Dijkstra makes the same comparison but only from nodes whose time is already final.', 'Relaxation, the core move of shortest paths.'),
    ...delayEnd(9),
  ],
  complexity: { time: 'O(V × E)', space: 'O(V)', reason: 'n − 1 rounds each walk all E links once. Only the array of V arrival times is stored.' },
  run({ n, times, k }, t) {
    const dist = new Array<number>(n + 1).fill(Infinity);
    let edge: [number, number] | null = null;
    let cur: number | null = null;
    const pic = () => wPic(n + 1, times, true, { current: cur, dist, edge, settled: [k], frontierLabel: 'Node 0 is unused (nodes are 1 to n)' });
    t.emit('fill', 2, `Every arrival time starts at ∞ (slots 1 to ${S(n)}; slot 0 is unused).`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
    dist[k] = 0;
    t.emit('start', 3, `Node ${S(k)} has the signal at time 0.`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
    for (let round = 1; ; round++) {
      edge = null;
      t.emit('round', 4, round < n ? `Sweep ${S(round)} of ${S(n - 1)} over the links.` : `All ${S(n - 1)} sweep(s) are done.`, pic(), [['round', round]]);
      if (round >= n) break;
      t.emit('links', 5, `Walk the ${S(times.length)} link(s) in order.`, pic(), [['round', round]]);
      for (const [u, v, w] of times) {
        edge = [u, v];
        const via = (dist[u] ?? Infinity) + w;
        const old = dist[v] ?? Infinity;
        if (via < old) dist[v] = via;
        t.emit('relax', 6, via < old ? `Link ${S(u)} → ${S(v)} (${S(w)}): ${S(via)} beats ${inf(old)}, so node ${S(v)} hears it at ${S(via)}.` : `Link ${S(u)} → ${S(v)} (${S(w)}): ${inf(via)} does not beat ${inf(old)}.`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
      }
    }
    edge = null;
    return delayFinish(n, dist, t, 9, pic, (v) => {
      cur = v;
    });
  },
};

/** The shared ending of both approaches: the latest arrival, or −1. */
function delayFinish(n: number, dist: number[], t: import('../../tracer.js').Tracer, line: number, pic: () => Viz, focus: (v: number | null) => void): number {
  let most = 0;
  focus(null);
  t.emit('most', line, 'The latest arrival time starts at 0.', pic(), [['most', 0]]);
  for (let v = 1; v <= n; v++) {
    focus(v);
    most = Math.max(most, dist[v] ?? Infinity);
    t.emit('max', line + 1, `Node ${S(v)} hears the signal at ${inf(dist[v] ?? Infinity)}; the latest so far is ${inf(most)}.`, pic(), [['v', v], ['most', inf(most)]]);
  }
  focus(null);
  const out = most === Infinity ? -1 : most;
  t.emit('return', line + 2, out === -1 ? 'Some node never hears the signal, so the answer is −1.' : `Every node has the signal by time ${S(out)}.`, pic(), [['answer', out]]);
  return out;
}

/** Independent: try every simple path out of k by depth-first search and keep the shortest per node. */
function delayOracle({ n, times, k }: DelayIn): number {
  const best = new Array<number>(n + 1).fill(Infinity);
  const on = new Array<boolean>(n + 1).fill(false);
  const go = (u: number, d: number) => {
    best[u] = Math.min(best[u] ?? Infinity, d);
    on[u] = true;
    for (const [a, b, w] of times) if (a === u && !on[b]) go(b, d + w);
    on[u] = false;
  };
  go(k, 0);
  const worst = Math.max(...best.slice(1));
  return worst === Infinity ? -1 : worst;
}

export const networkDelay: AlgorithmDef<DelayIn, number> = {
  id: 'network-delay',
  title: 'Network delay time',
  source: credit(238, 'Network Delay Time', 411, 'network-delay-time'),
  family: 'graph',
  catalogueIds: ['t0238'],
  fields: [
    { name: 'n', label: 'Number of nodes', hint: `Nodes are numbered 1 to n. 1 to ${S(DELAY_MAX_N)}.` },
    { name: 'times', label: 'Links', hint: `One-way links as from-to:time, like 1-2:4, 2-3:1. Times 0 to ${S(DELAY_MAX_W)}. Up to ${S(DELAY_MAX_E)}; may be empty.`, multiline: true },
    { name: 'k', label: 'Start node', hint: 'The node that sends the signal, 1 to n.' },
  ],
  limits: `1–${S(DELAY_MAX_N)} nodes numbered from 1, 0–${S(DELAY_MAX_E)} one-way links with times 0–${S(DELAY_MAX_W)}, no self-loops or repeated links. (The original allows 100 nodes and 6000 links; this size keeps every relaxation visible.)`,
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, DELAY_MAX_N);
    if (!n.ok) return n;
    const times = wEdges(raw['times'], 'times', n.input, { maxEdges: DELAY_MAX_E, minW: 0, maxW: DELAY_MAX_W, directed: true, base: 1 });
    if (!times.ok) return times;
    const k = intValue(raw['k'], 'k', 1, n.input);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, times: times.input, k: k.input } };
  },
  optimalName: "Dijkstra's algorithm with a priority queue",
  approaches: [delayBrute],
  listing: `function solve({ n, times, k }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const [u, v, w] of times) adj[u].push([v, w]);
  const dist = new Array(n + 1).fill(Infinity);
  dist[k] = 0;
  const pq = [[0, k]];
  while (pq.length > 0) {
    pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const [d, u] = pq.shift();
    if (d > dist[u]) continue;
    for (const [v, w] of adj[u]) {
      if (d + w < dist[v]) {
        dist[v] = d + w;
        pq.push([dist[v], v]);
      }
    }
  }
  let most = 0;
  for (let v = 1; v <= n; v++) most = Math.max(most, dist[v]);
  return most === Infinity ? -1 : most;
}`,
  syntaxLines: [15, 16, 17, 21],
  notes: [
    delayFn,
    N(2, 'Creates one empty list of outgoing links per node.', 'Dijkstra expands one node at a time and needs only that node\'s links.', 'n + 1 lists so node v sits at index v; Array.from makes separate arrays.', 'Scanning the whole link list per node (as Bellman-Ford does) costs O(E) each time.', 'Turning an edge list into adjacency lists.'),
    N(3, 'Files each link u → v (time w) under its start node u.', 'Links are one-way, so only u\'s list gets it.', 'push stores the pair [v, w] in typed order.', 'Adding it to v\'s list too would treat the link as two-way, which is wrong here.', 'Building directed weighted adjacency lists.'),
    N(4, 'Sets every arrival time to Infinity.', 'No node is known to hear the signal yet.', 'n + 1 slots; slot 0 is never used.', 'Infinity never wins a comparison, so unreached nodes need no special case.', 'Starting a shortest-path search.'),
    N(5, 'The start node hears the signal at time 0.', 'The signal begins at k.', 'One assignment into the array.', 'Everything else grows from this one known value.', 'Seeding a search at its start point.'),
    N(6, 'Puts the start node into the priority queue with time 0.', 'The queue holds [time, node] pairs still to be expanded, earliest first.', 'An array of pairs that is kept sorted below.', 'A binary min-heap does each push and pop in O(log V); a sorted array is shorter to read and fine for a few nodes.', 'The open list of Dijkstra and A*.'),
    N(7, 'Runs while some entry is waiting in the queue.', 'Each entry is a node that may still improve its neighbours.', 'The length is checked before every pass.', 'Stopping once every node is settled would also work and can end earlier.', 'The main loop of a best-first search.'),
    N(8, 'Orders the queue by time, then by node number.', 'The earliest waiting time must come out first: that is what makes Dijkstra correct.', 'sort with a two-key comparator; the node number only breaks ties so the order is fixed.', 'A heap keeps the minimum on top without a full sort, which is how a real implementation does it.', 'Picking the most urgent item from a waiting list.'),
    N(9, 'Takes out the entry with the earliest time.', 'With no negative times, nothing can later reach this node earlier, so its time is final.', 'shift removes the first (smallest) pair; destructuring names d and u.', 'This "final when popped" rule is why Dijkstra needs times ≥ 0; zero is fine.', 'Settling the closest unsettled node.'),
    N(10, 'Skips an out-of-date entry.', 'A node can be pushed several times as its time improves; only the entry matching its best time is worth expanding.', 'If d is larger than the recorded best, a better entry was already handled.', 'Removing the old entry from the queue instead (a decrease-key) is harder with a plain heap.', 'Lazy deletion in priority-queue searches.'),
    N(11, 'Walks the links leaving u.', 'Each one may give its end node an earlier time through u.', 'Destructuring names the end v and the time w.', 'Only u\'s own links, so each link is looked at once per settled pop.', 'Expanding a node in a shortest-path search.'),
    N(12, 'Checks whether going through u reaches v earlier.', 'Arriving at u at d and taking the link gives d + w.', 'Strict < keeps an equal time unchanged.', 'This is the same relaxation as Bellman-Ford, done only from settled nodes.', 'Relaxation in Dijkstra.'),
    N(13, 'Records the earlier time for v.', 'v now hears the signal sooner than any route found before.', 'A plain assignment into dist.', 'Storing the parent too would let you print the fastest route.', 'Updating a best-known distance.'),
    N(14, 'Puts v into the queue with its new time.', 'v may now improve its own neighbours, and the queue decides when.', 'push adds [time, node]; any older entry for v stays and is skipped later.', 'Pushing duplicates (lazy deletion) is simpler than updating an entry in place.', 'Scheduling a node for expansion.'),
    ...delayEnd(18),
  ],
  complexity: { time: 'O((V + E) log V)', space: 'O(V + E)', reason: 'With a binary heap each of the at most E + 1 pushes and pops costs O(log V), and each link is relaxed once per settled node. The lists hold E links; the queue holds up to E + 1 entries. (The sorted array used here for readability costs more per pop, but the order of work is the same.)' },
  run({ n, times, k }, t) {
    const adj: [number, number][][] = Array.from({ length: n + 1 }, () => []);
    const dist = new Array<number>(n + 1).fill(Infinity);
    let pq: [number, number][] = [];
    const settled: number[] = [];
    let cur: number | null = null;
    let edge: [number, number] | null = null;
    const pic = () => wPic(n + 1, times, true, { current: cur, dist, edge, settled, frontier: pq.map(([d, v]) => `${S(v)}@${S(d)}`), frontierLabel: 'Queue (node@time)' });
    const showAdj = () => adj.slice(1).map((l, i) => `${S(i + 1)}:${arr(l.map(([v, w]) => `${S(v)}/${S(w)}`))}`).join(' ');
    t.emit('adj', 2, `Make ${S(n)} empty link list(s), one per node (slot 0 unused).`, pic(), [['adj', showAdj()]]);
    for (const [u, v, w] of times) {
      edge = [u, v];
      adj[u]?.push([v, w]);
      t.emit('link', 3, `File link ${S(u)} → ${S(v)} (time ${S(w)}) under node ${S(u)}.`, pic(), [['adj', showAdj()]]);
    }
    edge = null;
    if (times.length === 0) t.emit('link', 3, 'There are no links to file.', pic(), [['adj', showAdj()]]);
    t.emit('fill', 4, 'Every arrival time starts at ∞.', pic(), [['dist', arr(dist.slice(1).map(inf))]]);
    dist[k] = 0;
    t.emit('start', 5, `Node ${S(k)} has the signal at time 0.`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
    pq = [[0, k]];
    t.emit('queue', 6, `The queue starts with node ${S(k)} at time 0.`, pic(), [['pq', pq.length]]);
    for (;;) {
      cur = null;
      edge = null;
      t.emit('loop', 7, pq.length > 0 ? `${S(pq.length)} entr${pq.length === 1 ? 'y waits' : 'ies wait'} in the queue.` : 'The queue is empty: every reachable node is settled.', pic(), [['pq', pq.length]]);
      if (pq.length === 0) break;
      pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      t.emit('sort', 8, `Earliest first: ${pq.map(([d, v]) => `${S(v)}@${S(d)}`).join(', ')}.`, pic(), [['pq', pq.length]]);
      const [d, u] = pq.shift() as [number, number];
      cur = u;
      t.emit('pop', 9, `Take node ${S(u)} with time ${S(d)}.`, pic(), [['d', d], ['u', u]]);
      const stale = d > (dist[u] ?? Infinity);
      t.emit('stale?', 10, stale ? `Node ${S(u)} already has a better time (${S(dist[u] ?? 0)}): this entry is out of date, skip it.` : `Time ${S(d)} is node ${S(u)}'s best: it is final, so expand it.`, pic(), [['d', d], ['dist[u]', inf(dist[u] ?? Infinity)]]);
      if (stale) continue;
      settled.push(u);
      t.emit('links', 11, `Node ${S(u)} has ${S((adj[u] ?? []).length)} outgoing link(s).`, pic(), [['u', u]]);
      for (const [v, w] of adj[u] ?? []) {
        edge = [u, v];
        const old = dist[v] ?? Infinity;
        const better = d + w < old;
        t.emit('relax', 12, better ? `Link ${S(u)} → ${S(v)}: ${S(d)} + ${S(w)} = ${S(d + w)} beats ${inf(old)}.` : `Link ${S(u)} → ${S(v)}: ${S(d)} + ${S(w)} = ${S(d + w)} does not beat ${inf(old)}.`, pic(), [['v', v], ['w', w]]);
        if (better) {
          dist[v] = d + w;
          t.emit('set', 13, `Node ${S(v)} now hears the signal at ${S(d + w)}.`, pic(), [['dist', arr(dist.slice(1).map(inf))]]);
          pq.push([d + w, v]);
          t.emit('push', 14, `Queue node ${S(v)} at time ${S(d + w)}.`, pic(), [['pq', pq.length]]);
        }
      }
    }
    return delayFinish(n, dist, t, 18, pic, (v) => {
      cur = v;
    });
  },
  oracle: delayOracle,
  format: (o) => S(o),
  teaching: {
    statement: 'A network has n nodes numbered 1 to n and one-way links; a link u → v with time w means a signal at u reaches v w time units later. A signal starts at node k at time 0 and spreads along every link at once. How long until every node has received it? If some node can never receive it, answer −1.',
    inputFormat: `n (1 to ${S(DELAY_MAX_N)}), the links as from-to:time (times 0 to ${S(DELAY_MAX_W)}), and the start node k.`,
    outputFormat: 'One number: the time at which the last node receives the signal, or −1.',
    intuition: 'Each node receives the signal along its fastest route from k, so the answer is the largest of the shortest-path distances from k. This is a single-source shortest-path problem followed by a maximum.',
    bruteForce: 'Bellman-Ford: sweep all links n − 1 times, letting each improve its end node. O(V × E), with no data structure beyond the distance array.',
    optimal: "Dijkstra's algorithm: repeatedly settle the waiting node with the earliest time (a min-priority queue) and relax its outgoing links. O((V + E) log V) with a binary heap. Then take the maximum of the distances, or −1 if any is still infinite.",
    edgeCases: ['A single node: the signal is already everywhere, so the answer is 0.', 'A node with no route from k: the answer is −1 even if every other node is reached quickly.', 'A link with time 0: the signal arrives instantly.', 'A slow direct link beaten by a faster detour, which leaves an out-of-date entry in the queue.'],
    mistakes: ['Forgetting nodes are numbered from 1 and including the unused slot 0 in the maximum.', 'Returning the sum of the times instead of the maximum.', 'Treating links as two-way.', 'Expanding an out-of-date queue entry without checking it against the best known time.'],
    hints: ['When exactly does the last node get the signal, in terms of shortest paths?', 'All times are non-negative. Which shortest-path algorithm does that allow?', 'How do you tell the "never reached" case apart at the end?'],
    interview: "Recognise single-source shortest paths: Dijkstra with a min-heap, O(E log V), then the maximum distance (−1 if any is infinite). Mention Bellman-Ford as the simpler O(V × E) option and that Dijkstra needs non-negative times.",
  },
  examples: [
    { name: 'A detour is faster', raw: { n: '4', times: '1-2:5, 1-3:1, 3-2:1, 2-4:2', k: '1' }, why: 'Node 2 is reached in 2 through node 3, not 5 directly, so its first queue entry goes out of date. The last node, 4, hears the signal at 4.' },
    { name: 'Someone never hears it', raw: { n: '3', times: '1-2:4, 3-2:1', k: '1' }, why: 'Nothing leads to node 3 from node 1, so the answer is −1.' },
    { name: 'Single node', raw: { n: '1', times: '', k: '1' }, why: 'The smallest case: the start already has the signal, so the answer is 0.' },
    { name: 'Instant links', raw: { n: '4', times: '4-1:0, 1-2:3, 4-2:7, 2-3:0', k: '4' }, why: 'Two links take 0 time; node 3 hears the signal at 3, the same moment as node 2.' },
  ],
  generate(rand) {
    const g = randomW(rand, { minN: 1, maxN: DELAY_MAX_N, maxEdges: DELAY_MAX_E, directed: true, minW: 0, maxW: DELAY_MAX_W, base: 1 });
    return { n: g.n, times: g.edges, k: S(randInt(rand, 1, Number(g.n))) };
  },
};

// ───────────────────────────── 412 Swim in rising water ─────────────────────────────

interface SwimIn {
  readonly grid: number[][];
}

const SWIM_MAX_N = 4;

function parseSwim(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('grid', 'Enter at least one row.');
  if (lines.length > SWIM_MAX_N) return err('grid', `${S(lines.length)} rows is over the limit of ${S(SWIM_MAX_N)}.`);
  const n = lines.length;
  const rows: number[][] = [];
  const seen = new Set<number>();
  for (const [i, l] of lines.entries()) {
    const parts = l.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== n) return err('grid', `Row ${S(i + 1)} has ${S(parts.length)} heights; the grid must be square (${S(n)} × ${S(n)}).`);
    const row: number[] = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p)) return err('grid', `Row ${S(i + 1)}: "${p}" is not a whole number from 0 up.`);
      const h = Number(p);
      if (h > n * n - 1) return err('grid', `Row ${S(i + 1)}: ${p} is too high; in a ${S(n)} × ${S(n)} grid the heights are 0 to ${S(n * n - 1)}.`);
      if (seen.has(h)) return err('grid', `Height ${p} appears twice; every height must be different, as in the original.`);
      seen.add(h);
      row.push(h);
    }
    rows.push(row);
  }
  return { ok: true, input: rows };
}

const swimFn = N(1, 'Declares solve, which returns the earliest time at which you can swim from the top-left to the bottom-right cell.', 'The playground and the tests call solve with the square grid of heights.', 'Destructuring names grid: grid[r][c] is the height of the ground in row r, column c.', 'Returning a single time is the whole answer, as in the original.', 'Any "best worst-case" route question: the lowest bridge clearance, the weakest link on a path.');
const swimDirs = (line: number) => N(line, 'Looks at the four cells next to (r, c): down, up, right, left.', 'You can swim only to a cell that shares a side with this one.', 'The literal array lists the four neighbour positions; some may be off the grid.', 'A shared direction table works too; writing them out keeps the listing self-contained.', 'Moving on a grid with four directions.');

const swimBrute: Approach<SwimIn, number> = {
  key: 'brute',
  name: 'Try each time in turn with a fresh flood fill',
  idea: 'For t = the higher corner\'s height, then t + 1, and so on, flood-fill from the top-left corner through cells no higher than t, and stop at the first t whose fill reaches the bottom-right corner. Each try costs O(n²) and there can be up to n² tries, so O(n⁴) in all.',
  listing: `function solve({ grid }) {
  const n = grid.length;
  for (let t = Math.max(grid[0][0], grid[n - 1][n - 1]); ; t++) {
    const seen = grid.map((row) => row.map(() => false));
    seen[0][0] = true;
    const queue = [[0, 0]];
    while (queue.length > 0) {
      const [r, c] = queue.shift();
      if (r === n - 1 && c === n - 1) return t;
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (y >= 0 && y < n && x >= 0 && x < n && !seen[y][x] && grid[y][x] <= t) {
          seen[y][x] = true;
          queue.push([y, x]);
        }
      }
    }
  }
}`,
  syntaxLines: [14, 15, 16, 17, 18],
  notes: [
    swimFn,
    N(2, 'Reads the side length of the grid.', 'The target corner is (n − 1, n − 1), and every bounds check uses n.', 'The grid is square, so its number of rows is n.', 'Reading grid[0].length would give the same value.', 'Taking the size of a square table before walking it.'),
    N(3, 'Tries every time t, starting at the higher of the two corner heights.', 'You cannot stand in the start cell, or finish in the goal cell, before the water covers it, so no smaller t can work.', 'An open-ended loop; it always stops, because once t reaches the highest cell every cell is open.', 'Binary search on t would need only about log(n²) tries, each still a full flood fill.', 'Searching for the smallest parameter that makes a yes/no test pass.'),
    N(4, 'Makes fresh "seen" flags for this try.', 'Each time t is tested from scratch, so nothing carries over from the last try.', 'map builds an n × n table of false.', 'Reusing the last try\'s reached cells would avoid repeating work: that is what the optimal approach effectively does.', 'Resetting the visited set before a new search.'),
    N(5, 'Marks the start cell as seen.', 'It is where every swim begins, and it must not be added again.', 'One assignment into the fresh table.', 'Marking on enqueue (not on dequeue) keeps each cell in the queue at most once.', 'Seeding a flood fill.'),
    N(6, 'Starts the queue with the start cell.', 'The flood fill spreads out from (0, 0).', 'An array of [row, column] pairs used first-in, first-out.', 'A stack (depth-first) would reach the same cells; only the order differs.', 'Breadth-first flood fill.'),
    N(7, 'Keeps going while some reached cell is waiting.', 'Each waiting cell may open the way to its neighbours.', 'The length is checked before every pass; an empty queue means this t is too early.', 'Recursion would do the same but can overflow on a big grid.', 'The main loop of a breadth-first search.'),
    N(8, 'Takes the oldest waiting cell.', 'Cells are handled in the order they were reached.', 'shift removes the first pair; destructuring names r and c.', 'A head index instead of shift avoids re-copying the array on large inputs.', 'Dequeuing in breadth-first search.'),
    N(9, 'Stops when the bottom-right corner is reached.', 'This t is the first one that works, because every smaller t already failed.', 'Returns t straight out of both loops.', 'Checking when a cell is pushed would stop a little earlier; checking here is simpler to read.', 'Early exit once a search finds its goal.'),
    swimDirs(10),
    N(11, 'Accepts a neighbour that is on the grid, not yet seen, and no higher than t.', 'At time t the water covers every cell of height ≤ t, so those are the only cells you can swim into.', 'Four bounds tests, the seen flag, then the height test, joined with &&.', 'Checking bounds first stops grid[y] from being read off the edge.', 'Filtering moves on a grid.'),
    N(12, 'Marks the neighbour as seen.', 'It must not be queued a second time from another cell.', 'Sets its flag to true at the moment it is queued.', 'Marking later, when it is taken out, lets duplicates pile up in the queue.', 'Visited marking in flood fill.'),
    N(13, 'Queues the neighbour.', 'Its own neighbours will be explored in turn.', 'push appends [y, x] to the back of the queue.', 'Any order of exploring works; the question is only whether the corner is reached.', 'Enqueuing in breadth-first search.'),
  ],
  complexity: { time: 'O(n⁴)', space: 'O(n²)', reason: 'Up to n² values of t are tried, and each flood fill visits up to n² cells with four neighbour checks each. The seen table and the queue hold at most n² cells.' },
  run({ grid }, t) {
    const n = grid.length;
    let seen: boolean[][] = grid.map((row) => row.map(() => false));
    let queue: [number, number][] = [];
    let time = Math.max(grid[0]?.[0] ?? 0, grid[n - 1]?.[n - 1] ?? 0);
    let cur: [number, number] | null = null;
    const pic = () => swimPic(grid, time, seen, cur, queue, 'waiting in the queue');
    t.emit('n', 2, `The grid is ${S(n)} × ${S(n)}; the goal is cell (${S(n - 1)}, ${S(n - 1)}).`, pic(), [['n', n]]);
    for (;; time++) {
      seen = grid.map((row) => row.map(() => false));
      queue = [];
      cur = null;
      t.emit('try', 3, `Try time t = ${S(time)}: every cell of height ${S(time)} or less is under water.`, pic(), [['t', time]]);
      t.emit('fresh', 4, `Fresh seen flags for t = ${S(time)}.`, pic(), [['t', time]]);
      (seen[0] as boolean[])[0] = true;
      t.emit('mark', 5, 'Mark the start cell (0, 0) as seen.', pic(), [['t', time]]);
      queue = [[0, 0]];
      t.emit('queue', 6, 'The queue starts with the start cell.', pic(), [['queue', 1]]);
      for (;;) {
        cur = null;
        if (queue.length === 0) {
          t.emit('empty', 7, `The queue is empty: at t = ${S(time)} the bottom-right corner cannot be reached.`, pic(), [['t', time]]);
          break;
        }
        const [r, c] = queue.shift() as [number, number];
        cur = [r, c];
        const goal = r === n - 1 && c === n - 1;
        t.emit('pop', 8, `Take cell (${S(r)}, ${S(c)}), height ${S(grid[r]?.[c] ?? 0)}${goal ? '' : '; it is not the goal'} (${S(queue.length)} left waiting).`, pic(), [['r', r], ['c', c]]);
        if (goal) {
          t.emit('goal', 9, `This is the bottom-right corner: at t = ${S(time)} you can swim all the way.`, pic(), [['t', time]]);
          return time;
        }
        t.emit('dirs', 10, `Look at the neighbours of (${S(r)}, ${S(c)}).`, pic(), [['r', r], ['c', c]]);
        for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as [number, number][]) {
          if (!(y >= 0 && y < n && x >= 0 && x < n && !(seen[y]?.[x] ?? true) && (grid[y]?.[x] ?? 0) <= time)) continue;
          t.emit('ok', 11, `(${S(y)}, ${S(x)}) has height ${S(grid[y]?.[x] ?? 0)} ≤ ${S(time)} and is new: swim there.`, pic(), [['y', y], ['x', x]]);
          (seen[y] as boolean[])[x] = true;
          t.emit('mark', 12, `Mark (${S(y)}, ${S(x)}) as seen.`, pic(), [['y', y], ['x', x]]);
          queue.push([y, x]);
          t.emit('push', 13, `Queue (${S(y)}, ${S(x)}).`, pic(), [['queue', queue.length]]);
        }
      }
    }
  },
};

/** The grid picture: heights, with under-water cells marked, the reached cells and the waiting ones. */
function swimPic(grid: ReadonlyArray<ReadonlyArray<number>>, level: number | null, seen: ReadonlyArray<ReadonlyArray<boolean>>, cur: [number, number] | null, waiting: ReadonlyArray<[number, number] | readonly [number, number, number]>, label: string): Viz {
  return gridViz(
    grid.map((row) => row.map((h) => S(h))),
    {
      tones: grid.map((row, r) => row.map((h, c): Tone => (cur && cur[0] === r && cur[1] === c ? 'on' : seen[r]?.[c] ? 'done' : level !== null && h > level ? 'off' : 'plain'))),
      current: cur,
      deps: waiting.map((w) => (w.length === 3 ? [w[1], w[2]] as const : [w[0], w[1]] as const)),
      depsLabel: label,
    },
  );
}

/** Independent: open cells lowest first and stop when the two corners join (a flood fill after each). */
function swimOracle({ grid }: SwimIn): number {
  const n = grid.length;
  const cells = grid.flatMap((row, r) => row.map((h, c) => ({ h, r, c }))).sort((a, b) => a.h - b.h);
  const open = grid.map((row) => row.map(() => false));
  for (const { h, r, c } of cells) {
    (open[r] as boolean[])[c] = true;
    if (h < (grid[0]?.[0] ?? 0) || h < (grid[n - 1]?.[n - 1] ?? 0)) continue;
    const reach = new Set<string>(['0,0']);
    const stack: [number, number][] = [[0, 0]];
    while (stack.length > 0) {
      const [y, x] = stack.pop() as [number, number];
      for (const [a, b] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]] as [number, number][]) {
        if (open[a]?.[b] === true && !reach.has(`${S(a)},${S(b)}`)) {
          reach.add(`${S(a)},${S(b)}`);
          stack.push([a, b]);
        }
      }
    }
    if (reach.has(`${S(n - 1)},${S(n - 1)}`)) return h;
  }
  return -1;
}

export const swimRisingWater: AlgorithmDef<SwimIn, number> = {
  id: 'swim-rising-water',
  title: 'Swim in rising water',
  source: credit(246, 'Swim in Rising Water', 412, 'swim-in-rising-water'),
  family: 'graph',
  catalogueIds: ['t0246'],
  fields: [{ name: 'grid', label: 'Heights', hint: `A square grid, one row per line, heights separated by spaces. An n × n grid uses each height 0 to n² − 1 at most once. Up to ${S(SWIM_MAX_N)} × ${S(SWIM_MAX_N)}.`, multiline: true }],
  limits: `A square grid of 1 to ${S(SWIM_MAX_N)} rows; heights are different whole numbers from 0 to n² − 1. (The original allows 50 × 50; this size keeps every flood fill readable.)`,
  parse(raw) {
    const g = parseSwim(raw['grid']);
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  optimalName: 'Dijkstra on the highest cell so far (a min-heap of cells)',
  approaches: [swimBrute],
  listing: `function solve({ grid }) {
  const n = grid.length;
  const seen = grid.map((row) => row.map(() => false));
  const pq = [[grid[0][0], 0, 0]];
  seen[0][0] = true;
  while (pq.length > 0) {
    pq.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const [t, r, c] = pq.shift();
    if (r === n - 1 && c === n - 1) return t;
    for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (y >= 0 && y < n && x >= 0 && x < n && !seen[y][x]) {
        seen[y][x] = true;
        pq.push([Math.max(t, grid[y][x]), y, x]);
      }
    }
  }
}`,
  syntaxLines: [14, 15, 16, 17],
  notes: [
    swimFn,
    N(2, 'Reads the side length of the grid.', 'The target corner is (n − 1, n − 1), and every bounds check uses n.', 'The grid is square, so its number of rows is n.', 'Reading grid[0].length would give the same value.', 'Taking the size of a square table before walking it.'),
    N(3, 'Makes one "seen" flag per cell, all false.', 'Each cell should be put in the queue only once.', 'map builds an n × n table of false.', 'A Set of "r,c" strings also works but is slower and wordier.', 'Visited marking on a grid.'),
    N(4, 'Starts the queue with the start cell and its height.', 'Each entry is [time needed to get here, row, column]; to stand at (0, 0) you need t ≥ its height.', 'An array of triples kept sorted by time below.', 'A binary min-heap gives O(log n) pushes and pops; a sorted array is shorter to read for 16 cells.', 'The open list of Dijkstra on a grid.'),
    N(5, 'Marks the start cell as seen.', 'It is already in the queue and must not be added again.', 'One assignment into the table.', 'Marking on push is safe here: the first time a cell is reached is with its smallest possible time (see line 13).', 'Seeding a search.'),
    N(6, 'Runs while some cell waits in the queue.', 'The goal is always reachable, so the loop ends by returning at line 9.', 'The length is checked before every pass.', 'The loop condition is a safety net; in practice the goal is found first.', 'The main loop of a best-first search.'),
    N(7, 'Orders the waiting cells by the time they need, lowest first.', 'Always growing from the cell that needs the least water is what makes the first arrival at the goal the best.', 'sort with the time first, then row and column so the order is fixed.', 'A heap keeps the minimum on top without a full sort, as a real implementation would.', 'Picking the cheapest frontier item.'),
    N(8, 'Takes the cell that needs the least time.', 'No other route can reach it with less water, since every waiting entry needs at least this much.', 'shift removes the first triple; destructuring names t, r and c.', 'This is Dijkstra with "cost of a path = its highest cell" instead of a sum.', 'Settling the cheapest unsettled node.'),
    N(9, 'Returns the time once the goal comes out of the queue.', 'Its time is final at that moment, so it is the answer.', 'Compares the cell with (n − 1, n − 1) and returns t.', 'Returning when the goal is pushed would be wrong in general: a better entry could still be waiting.', 'Early exit in Dijkstra once the target is settled.'),
    swimDirs(10),
    N(11, 'Accepts a neighbour that is on the grid and not yet seen.', 'Any neighbour can be reached eventually; the only question is how much water it needs.', 'Four bounds tests and the seen flag, joined with &&.', 'There is no height test here, unlike the brute force: the height goes into the time instead.', 'Filtering moves on a grid.'),
    N(12, 'Marks the neighbour as seen.', 'It must not be queued twice.', 'Sets its flag at the moment it is queued.', 'With "max" costs, the first push already carries the smallest time this cell can get.', 'Visited marking in a best-first search.'),
    N(13, 'Queues the neighbour with the time it needs: the larger of t and its height.', 'To swim there you need the water above every cell on the way, so the time is the highest height along the route.', 'Math.max combines the route so far with the new cell.', 'A sum of heights would answer a different question; the maximum is the bottleneck.', 'Minimax (bottleneck) paths: widest road, lowest bridge.'),
  ],
  complexity: { time: 'O(n² log n)', space: 'O(n²)', reason: 'Each of the n² cells is pushed and popped once; with a min-heap that is O(log n²) = O(log n) each, and four neighbours are checked per cell. The seen table and the queue hold at most n² cells.' },
  run({ grid }, t) {
    const n = grid.length;
    const seen: boolean[][] = grid.map((row) => row.map(() => false));
    const pq: [number, number, number][] = [];
    const done: boolean[][] = grid.map((row) => row.map(() => false));
    let cur: [number, number] | null = null;
    const pic = () => swimPic(grid, null, done, cur, pq, 'waiting in the queue');
    t.emit('n', 2, `The grid is ${S(n)} × ${S(n)}; the goal is cell (${S(n - 1)}, ${S(n - 1)}).`, pic(), [['n', n]]);
    t.emit('seen', 3, 'No cell has been queued yet.', pic(), [['seen', 'none']]);
    pq.push([grid[0]?.[0] ?? 0, 0, 0]);
    t.emit('queue', 4, `Queue the start cell: you need at least t = ${S(grid[0]?.[0] ?? 0)} to stand in it.`, pic(), [['pq', pq.length]]);
    (seen[0] as boolean[])[0] = true;
    t.emit('mark', 5, 'Mark the start cell as seen.', pic(), [['pq', pq.length]]);
    for (;;) {
      cur = null;
      t.emit('loop', 6, `${S(pq.length)} cell(s) wait in the queue.`, pic(), [['pq', pq.length]]);
      pq.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      t.emit('sort', 7, `Least water first: ${pq.map(([w, y, x]) => `(${S(y)},${S(x)})@${S(w)}`).join(', ')}.`, pic(), [['pq', pq.length]]);
      const [time, r, c] = pq.shift() as [number, number, number];
      cur = [r, c];
      (done[r] as boolean[])[c] = true;
      t.emit('pop', 8, `Take cell (${S(r)}, ${S(c)}): it can be reached once t = ${S(time)}.`, pic(), [['t', time], ['r', r], ['c', c]]);
      const goal = r === n - 1 && c === n - 1;
      t.emit('goal?', 9, goal ? `This is the bottom-right corner: the answer is t = ${S(time)}.` : `(${S(r)}, ${S(c)}) is not the goal yet.`, pic(), [['t', time]]);
      if (goal) return time;
      t.emit('dirs', 10, `Look at the neighbours of (${S(r)}, ${S(c)}).`, pic(), [['r', r], ['c', c]]);
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as [number, number][]) {
        if (!(y >= 0 && y < n && x >= 0 && x < n && !(seen[y]?.[x] ?? true))) continue;
        t.emit('ok', 11, `(${S(y)}, ${S(x)}) is on the grid and new.`, pic(), [['y', y], ['x', x]]);
        (seen[y] as boolean[])[x] = true;
        t.emit('mark', 12, `Mark (${S(y)}, ${S(x)}) as seen.`, pic(), [['y', y], ['x', x]]);
        const need = Math.max(time, grid[y]?.[x] ?? 0);
        pq.push([need, y, x]);
        t.emit('push', 13, `Its height is ${S(grid[y]?.[x] ?? 0)}, so reaching it needs t = max(${S(time)}, ${S(grid[y]?.[x] ?? 0)}) = ${S(need)}.`, pic(), [['pq', pq.length]]);
      }
    }
  },
  oracle: swimOracle,
  format: (o) => S(o),
  teaching: {
    statement: 'A square n × n pool has ground of different heights, all different whole numbers from 0 to n² − 1. Rain raises the water so that at time t the water level is t. You can swim between two side-by-side cells at time t only if both are at most t high, and swimming itself takes no time. Starting in the top-left cell, what is the earliest time you can reach the bottom-right cell?',
    inputFormat: `The grid, one row per line, heights separated by spaces; 1 to ${S(SWIM_MAX_N)} rows.`,
    outputFormat: 'One number: the smallest time t at which a route exists.',
    intuition: 'A route works at time t exactly when its highest cell is at most t. So the answer is the route whose highest cell is as low as possible. That is a shortest-path problem where the "length" of a route is its maximum height rather than its sum.',
    bruteForce: 'Try t = the higher of the two corner heights, then one more, and so on; for each t flood-fill from the start through cells no higher than t, and stop when the fill reaches the corner. Up to n² tries of O(n²) each: O(n⁴).',
    optimal: 'Run Dijkstra where the cost of a route is its highest cell: keep a min-heap of [time needed, cell], pop the cell needing the least water, and push each new neighbour with max(time, its height). The first time the corner is popped, that time is the answer. O(n² log n). Binary search on t with a flood fill, or adding cells in height order with union–find, also work.',
    edgeCases: ['A 1 × 1 grid: you are already at the goal, and the answer is that cell\'s height.', 'The goal corner is the highest cell: the answer is its height.', 'The start cell is high: nothing can happen before the water covers it.', 'The best route winds around a tall cell instead of going straight.'],
    mistakes: ['Adding up heights along the route instead of taking the maximum.', 'Forgetting that both the start and the goal cell must be under water.', 'Returning when the goal is first pushed rather than when it is popped.', 'Allowing diagonal moves; only the four side neighbours count.'],
    hints: ['For a fixed t, can you tell whether a route exists?', 'What single number decides whether a given route is usable at time t?', 'Can Dijkstra work if the cost of a route is its maximum instead of its sum?'],
    interview: 'Reframe as a minimax path and give Dijkstra with a heap in O(n² log n). Mention the two alternatives, binary search on t with BFS (O(n² log n)) and Kruskal-style union–find adding cells by height, and why marking a cell on push is safe here.',
  },
  examples: [
    { name: 'Go around the tall cell', raw: { grid: '1 5 7\n2 8 6\n3 0 4' }, why: 'Straight across needs water at 5 or more; going down the left side and along the bottom only needs 4, the goal\'s own height.' },
    { name: 'Single cell', raw: { grid: '0' }, why: 'The smallest case: you start at the goal, whose height is 0, so the answer is 0.' },
    { name: 'The goal is the highest', raw: { grid: '0 1\n2 3' }, why: 'Every route ends in the highest cell, so the answer is 3, and the water must wait for it.' },
    { name: 'A wall in the middle', raw: { grid: '2 0 11 9\n4 13 15 1\n6 14 12 8\n3 7 10 5' }, why: 'A ring of tall cells blocks the short routes; the best route needs the water at 10.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, SWIM_MAX_N);
    const hs = Array.from({ length: n * n }, (_, i) => i);
    for (let i = hs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const a = hs[i] ?? 0;
      hs[i] = hs[j] ?? 0;
      hs[j] = a;
    }
    return { grid: Array.from({ length: n }, (_, r) => hs.slice(r * n, r * n + n).join(' ')).join('\n') };
  },
};

// ───────────────────────────── 415 Find the MST weight ─────────────────────────────

const MST_MAX_N = 5;
const MST_MAX_E = 6;
const MST_MAX_W = 9;

/** Whether the undirected weighted graph is in one piece (the original promises it is). */
function isConnected(n: number, edges: ReadonlyArray<WEdge>): boolean {
  const reach = new Set<number>([0]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [u, v] of edges) {
      if (reach.has(u) !== reach.has(v)) {
        reach.add(u);
        reach.add(v);
        grew = true;
      }
    }
  }
  return reach.size === n;
}

/** A random connected graph: a random spanning tree, then a few extra edges. */
function randomConnected(rand: () => number): { n: string; edges: string } {
  const n = randInt(rand, 2, MST_MAX_N);
  const edges: WEdge[] = [];
  const has = (a: number, b: number) => edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a));
  for (let v = 1; v < n; v++) edges.push(rand() < 0.5 ? [randInt(rand, 0, v - 1), v, randInt(rand, 1, MST_MAX_W)] : [v, randInt(rand, 0, v - 1), randInt(rand, 1, MST_MAX_W)]);
  const extra = randInt(rand, 0, MST_MAX_E - edges.length);
  for (let tries = 0; tries < 20 && edges.length < n - 1 + extra; tries++) {
    const a = randInt(rand, 0, n - 1);
    const b = randInt(rand, 0, n - 1);
    if (a !== b && !has(a, b)) edges.push([a, b, rand() < 0.3 ? randInt(rand, 1, 3) : randInt(rand, 1, MST_MAX_W)]);
  }
  for (let i = edges.length - 1; i > 0; i--) {
    const j = randInt(rand, 0, i);
    const e = edges[i] as WEdge;
    edges[i] = edges[j] as WEdge;
    edges[j] = e;
  }
  return { n: S(n), edges: wText(edges) };
}

/** Independent: Prim's algorithm with a plain scan for the cheapest edge leaving the tree. */
function primWeight({ n, edges }: WIn): number {
  const inTree = new Array<boolean>(n).fill(false);
  inTree[0] = true;
  let total = 0;
  for (let added = 1; added < n; added++) {
    let bestW = Infinity;
    let bestV = -1;
    for (const [u, v, w] of edges) {
      if (inTree[u] !== inTree[v] && w < bestW) {
        bestW = w;
        bestV = inTree[u] ? v : u;
      }
    }
    inTree[bestV] = true;
    total += bestW;
  }
  return total;
}

const mstFn = N(1, 'Declares solve, which returns the total weight of a minimum spanning tree.', 'The playground and the tests call solve with the node count and the weighted edge list.', 'Destructuring names n (nodes 0 to n − 1) and edges (the [u, v, w] undirected edges in typed order).', 'An edge list is all Kruskal\'s algorithm needs; the original passes adjacency lists, which hold the same edges.', 'Planning the cheapest set of cables, pipes or roads that connects every site.');

const mstBrute: Approach<WIn, number> = {
  key: 'brute',
  name: 'Try every set of n − 1 edges',
  idea: 'A spanning tree has exactly n − 1 edges and no cycle. Go through every subset of the edges (a bit mask), keep those with n − 1 edges, check them for a cycle while adding up their weights, and remember the lightest. There are 2^E subsets, so the cost is O(2^E × E × V).',
  listing: `function solve({ n, edges }) {
  let best = Infinity;
  for (let mask = 0; mask < 1 << edges.length; mask++) {
    const pick = edges.filter((_, i) => (mask >> i) & 1);
    if (pick.length !== n - 1) continue;
    const label = Array.from({ length: n }, (_, i) => i);
    let weight = 0;
    for (const [u, v, w] of pick) {
      const lu = label[u], lv = label[v];
      if (lu === lv) { weight = Infinity; break; }
      for (let x = 0; x < n; x++) if (label[x] === lv) label[x] = lu;
      weight += w;
    }
    if (weight < best) best = weight;
  }
  return best;
}`,
  syntaxLines: [13, 15, 17],
  notes: [
    mstFn,
    N(2, 'Starts the best total at Infinity.', 'Any real spanning tree will be lighter, so the first one found replaces it.', 'Infinity compares larger than every number.', 'Starting at the sum of all weights would also work.', 'Initialising a running minimum.'),
    N(3, 'Walks every subset of the edges as a bit mask.', 'The lightest spanning tree is one of these subsets, so trying them all is certain to find it.', 'mask counts from 0 to 2^E − 1; bit i set means edge i is chosen.', 'Recursion that chooses or skips each edge visits the same subsets; the mask is shorter.', 'Exhaustive search over subsets of a small set.'),
    N(4, 'Collects the edges whose bit is set in the mask.', 'These are the edges this candidate tree uses.', 'filter keeps edge i when (mask >> i) & 1 is 1.', 'Building the list once per mask keeps the checks below simple.', 'Decoding a bit mask into a chosen subset.'),
    N(5, 'Skips subsets that do not have exactly n − 1 edges.', 'Every spanning tree on n nodes has exactly n − 1 edges; fewer cannot connect them, more must contain a cycle.', 'continue moves straight to the next mask.', 'Counting the bits first would avoid building the list for wrong sizes.', 'Pruning candidates by a quick necessary condition.'),
    N(6, 'Gives every node its own group label.', 'The labels track which nodes the chosen edges have joined so far, to spot a cycle.', 'label[i] = i for every node.', 'A full union–find would be faster; plain labels are easier to follow here.', 'Tracking connected groups while adding edges.'),
    N(7, 'Starts this candidate\'s total at 0.', 'The weights of its edges are added one by one.', 'A fresh let for every candidate.', 'Summing with reduce first would also need the cycle check separately.', 'Accumulating a total.'),
    N(8, 'Walks the chosen edges.', 'Each one must join two different groups, or the set has a cycle.', 'Destructuring names the ends u, v and the weight w.', 'The order does not matter: any cycle is caught at its last edge.', 'Checking a set of edges for a cycle.'),
    N(9, 'Reads the group labels of both ends.', 'Equal labels mean u and v are already joined by earlier chosen edges.', 'Two array reads.', 'Climbing a parent forest (union–find) is the faster form of the same lookup.', 'Looking up group ids.'),
    N(10, 'Rejects the candidate if this edge closes a cycle.', 'n − 1 edges with a cycle cannot reach every node, so this set is not a spanning tree.', 'Sets weight to Infinity so it can never be the best, and stops checking this set.', 'Returning a flag would work too; Infinity folds the rejection into the comparison.', 'Detecting a cycle while building a tree.'),
    N(11, 'Merges v\'s group into u\'s group.', 'From now on, every node joined to v also counts as joined to u.', 'Every node carrying v\'s label is relabelled with u\'s: O(n) per edge.', 'Union–find does this merge by changing one parent link.', 'Merging two clusters by renaming one.'),
    N(12, 'Adds the edge\'s weight to the total.', 'The tree\'s weight is the sum of its edges.', 'weight += w adds this edge\'s weight to the running total.', 'Summing as we go means a rejected set stops early.', 'Accumulating a cost.'),
    N(14, 'Keeps the total if it is the lightest so far.', 'The answer is the smallest total over all spanning trees.', 'A rejected set has weight Infinity and never wins.', 'Keeping the edge set as well would let you print the tree.', 'Running minimum over candidates.'),
    N(16, 'Returns the lightest total found.', 'Every possible spanning tree has been weighed.', 'The graph is promised connected, so at least one tree exists and best is finite.', 'For a disconnected graph best would stay Infinity.', 'Handing back the result of an exhaustive search.'),
  ],
  complexity: { time: 'O(2^E × E × V)', space: 'O(E + V)', reason: 'There are 2^E masks; building the chosen list costs E, and each of its edges may relabel all V nodes. Only the chosen list and the labels are stored at a time.' },
  run({ n, edges }, t) {
    let best = Infinity;
    let pick: WEdge[] = [];
    let label: number[] = Array.from({ length: n }, (_, i) => i);
    let edge: [number, number] | null = null;
    const pic = () => wPic(n, edges, false, { edge, tree: pick.map(([u, v]) => [u, v] as [number, number]), dist: label, frontier: best < Infinity ? [`best ${S(best)}`] : [], frontierLabel: 'Lightest tree so far' });
    t.emit('init', 2, 'No spanning tree found yet: the best total is ∞.', pic(), [['best', '∞']]);
    t.emit('masks', 3, `Walk all ${S(1 << edges.length)} subsets of the ${S(edges.length)} edge(s), one bit per edge.`, pic(), [['masks', 1 << edges.length]]);
    for (let mask = 0; mask < 1 << edges.length; mask++) {
      pick = edges.filter((_, i) => ((mask >> i) & 1) === 1);
      label = Array.from({ length: n }, (_, i) => i);
      edge = null;
      if (pick.length !== n - 1) {
        t.emit('skip', 5, `Mask ${mask.toString(2).padStart(Math.max(1, edges.length), '0')} chooses ${S(pick.length)} edge(s), not ${S(n - 1)}: skip it.`, pic(), [['mask', mask]]);
        continue;
      }
      t.emit('pick', 4, `Mask ${mask.toString(2).padStart(Math.max(1, edges.length), '0')} chooses ${S(n - 1)} edge(s): ${pick.length === 0 ? 'none' : wText(pick)}. A candidate.`, pic(), [['mask', mask]]);
      t.emit('labels', 6, 'Every node starts in its own group (the numbers on the nodes).', pic(), [['label', arr(label)]]);
      let weight = 0;
      t.emit('weight', 7, 'This candidate\'s total starts at 0.', pic(), [['weight', 0]]);
      t.emit('walk', 8, `Check the ${S(pick.length)} chosen edge(s) for a cycle.`, pic(), [['edges', pick.length]]);
      for (const [u, v, w] of pick) {
        edge = [u, v];
        const lu = label[u] ?? u;
        const lv = label[v] ?? v;
        t.emit('look', 9, `Edge ${S(u)} – ${S(v)} (${S(w)}): groups ${S(lu)} and ${S(lv)}.`, pic(), [['lu', lu], ['lv', lv]]);
        if (lu === lv) {
          weight = Infinity;
          t.emit('cycle', 10, `Nodes ${S(u)} and ${S(v)} are already joined: this edge closes a cycle, so the set is not a tree.`, pic(), [['weight', '∞']]);
          break;
        }
        t.emit('ok', 10, `Different groups: no cycle so far.`, pic(), [['lu', lu], ['lv', lv]]);
        label = label.map((l) => (l === lv ? lu : l));
        t.emit('merge', 11, `Relabel group ${S(lv)} as ${S(lu)}.`, pic(), [['label', arr(label)]]);
        weight += w;
        t.emit('add', 12, `Total so far: ${S(weight)}.`, pic(), [['weight', weight]]);
      }
      edge = null;
      const better = weight < best;
      if (better) best = weight;
      t.emit('compare', 14, weight === Infinity ? 'This set had a cycle, so it is not a candidate.' : better ? `A spanning tree of weight ${S(weight)}: the lightest so far.` : `A spanning tree of weight ${S(weight)}, no lighter than ${S(best)}.`, pic(), [['best', inf(best)]]);
    }
    pick = [];
    t.emit('return', 16, `Every subset has been tried: the minimum spanning tree weighs ${S(best)}.`, pic(), [['best', best]]);
    return best;
  },
};

export const mstWeight: AlgorithmDef<WIn, number> = {
  id: 'mst-weight',
  title: 'Find the MST weight',
  source: credit(132, 'Find the MST weight', 415, 'find-the-mst-weight'),
  family: 'graph',
  catalogueIds: ['t0132'],
  fields: [
    { name: 'n', label: 'Number of nodes', hint: `Nodes are numbered 0 to n − 1. 2 to ${S(MST_MAX_N)}.` },
    { name: 'edges', label: 'Weighted edges', hint: `Undirected edges as a-b:weight, like 0-1:4, 1-2:2. Weights 1 to ${S(MST_MAX_W)}. Up to ${S(MST_MAX_E)}; the graph must be connected.`, multiline: true },
  ],
  limits: `2–${S(MST_MAX_N)} nodes, n − 1 to ${S(MST_MAX_E)} undirected edges of weight 1–${S(MST_MAX_W)}, connected, no self-loops or repeated edges. (The original allows 1000 nodes and 10 000 edges; at most ${S(MST_MAX_E)} edges keeps the try-every-subset approach to 2^${S(MST_MAX_E)} masks.)`,
  parse(raw) {
    const n = intValue(raw['n'], 'n', 2, MST_MAX_N);
    if (!n.ok) return n;
    const edges = wEdges(raw['edges'], 'edges', n.input, { maxEdges: MST_MAX_E, minW: 1, maxW: MST_MAX_W, directed: false, base: 0 });
    if (!edges.ok) return edges;
    if (!isConnected(n.input, edges.input)) return err('edges', 'These edges leave some node cut off; the graph must be connected, as in the original, so that a spanning tree exists.');
    return { ok: true, input: { n: n.input, edges: edges.input } };
  },
  optimalName: "Kruskal's algorithm: lightest edges first, with union–find",
  approaches: [mstBrute],
  listing: `function solve({ n, edges }) {
  const sorted = [...edges].sort((a, b) => a[2] - b[2]);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  let weight = 0;
  for (const [u, v, w] of sorted) {
    const ru = find(u), rv = find(v);
    if (ru === rv) continue;
    parent[ru] = rv;
    weight += w;
  }
  return weight;
}`,
  syntaxLines: [11, 13],
  notes: [
    mstFn,
    N(2, 'Sorts a copy of the edges from lightest to heaviest.', 'Kruskal\'s rule: the lightest edge that does not close a cycle is always safe to take (the cut property).', 'Spreading into a new array keeps the input order; the comparator sorts by weight, and equal weights keep their typed order.', 'Prim\'s algorithm grows one tree from a node with a heap instead; both give the same total.', 'Greedy choice in order of cost.'),
    N(3, 'Makes every node its own parent: n separate groups.', 'Union–find tracks which nodes the chosen edges have already joined.', 'parent[i] = i marks every node as the root of its own group.', 'Relabelling whole groups (the brute force) costs O(n) per merge; parent links cost almost nothing.', 'Initialising a disjoint-set forest.'),
    N(4, 'Defines find: the root of a node\'s group, with path compression.', 'Two nodes are already joined exactly when they have the same root.', 'Recursively climbs to the root and points every node on the way straight at it.', 'Adding union by size as well keeps trees shallow in the worst case; compression alone is already fast in practice.', 'The find operation of every union–find.'),
    N(5, 'Starts the total weight at 0.', 'Chosen edges are added one by one.', 'A plain counter.', 'Collecting the chosen edges instead would let you print the tree.', 'Accumulating a cost.'),
    N(6, 'Walks the edges from lightest to heaviest.', 'Taking cheap edges first is what makes the result minimal.', 'Destructuring names the ends u, v and the weight w.', 'Stopping after n − 1 chosen edges saves time on big graphs; walking all is simpler.', 'Processing candidates in order of cost.'),
    N(7, 'Finds the group roots of both ends.', 'Equal roots mean u and v are already connected by chosen edges.', 'Two calls to find.', 'Without the roots you could not tell a useful edge from a cycle-closing one.', 'Asking whether two items are already in one group.'),
    N(8, 'Skips the edge if it would close a cycle.', 'A tree has no cycles, and a heavier edge between already-joined nodes never helps.', 'continue moves to the next edge.', 'This one check replaces the brute force\'s whole-set cycle test.', 'Cycle detection with union–find.'),
    N(9, 'Joins the two groups.', 'After this edge, every node of u\'s group is connected to every node of v\'s group.', 'Hangs u\'s root under v\'s root.', 'Union by size (smaller under larger) keeps the forest shallower.', 'The union operation.'),
    N(10, 'Adds the edge\'s weight to the total.', 'The edge is part of the minimum spanning tree.', 'weight += w adds this edge\'s weight to the running total.', 'Summing as we go avoids a second pass.', 'Accumulating a cost.'),
    N(12, 'Returns the total weight.', 'Exactly n − 1 edges were taken, joining all n nodes at the least cost.', 'The connected graph guarantees a full tree.', 'Returning the edges as well would show the tree itself.', 'Handing back the cost of a network design.'),
  ],
  complexity: { time: 'O(E log E)', space: 'O(V + E)', reason: 'Sorting the E edges costs O(E log E); the E finds and unions are almost constant each. The sorted copy holds E edges and the parent array V entries. (Prim with a heap is O(E log V), the same order.)' },
  run({ n, edges }, t) {
    const parent = Array.from({ length: n }, (_, i) => i);
    const chosen: [number, number][] = [];
    let edge: [number, number] | null = null;
    let sorted: WEdge[] = [];
    const find = (x: number): number => {
      const p = parent[x] ?? x;
      if (p === x) return x;
      const r = find(p);
      parent[x] = r;
      return r;
    };
    const pic = () => wPic(n, edges, false, { edge, tree: chosen, dist: parent, frontier: sorted.map(([u, v, w]) => `${S(u)}-${S(v)}:${S(w)}`), frontierLabel: 'Edges, lightest first' });
    sorted = [...edges].sort((a, b) => a[2] - b[2]);
    t.emit('sort', 2, `Edges from lightest to heaviest: ${wText(sorted)}.`, pic(), [['sorted', sorted.length]]);
    t.emit('parent', 3, `Every node is its own group (the numbers on the nodes are parents): ${S(n)} groups.`, pic(), [['parent', arr(parent)]]);
    t.emit('find', 4, 'find(x) climbs to the root of x\'s group and points the path straight at it.', pic(), [['parent', arr(parent)]]);
    let weight = 0;
    t.emit('weight', 5, 'The total weight starts at 0.', pic(), [['weight', 0]]);
    for (const [u, v, w] of sorted) {
      edge = [u, v];
      t.emit('edge', 6, `Next lightest edge: ${S(u)} – ${S(v)} with weight ${S(w)}.`, pic(), [['u', u], ['v', v], ['w', w]]);
      const ru = find(u);
      const rv = find(v);
      t.emit('roots', 7, `The root of ${S(u)} is ${S(ru)}; the root of ${S(v)} is ${S(rv)}.`, pic(), [['ru', ru], ['rv', rv]]);
      const same = ru === rv;
      t.emit('cycle?', 8, same ? `Same root: ${S(u)} and ${S(v)} are already joined, so this edge would close a cycle. Skip it.` : 'Different roots: the edge joins two groups.', pic(), [['ru', ru], ['rv', rv]]);
      if (same) continue;
      parent[ru] = rv;
      chosen.push([u, v]);
      t.emit('union', 9, `Hang root ${S(ru)} under root ${S(rv)}.`, pic(), [['parent', arr(parent)]]);
      weight += w;
      t.emit('add', 10, `Take the edge: the total is now ${S(weight)}.`, pic(), [['weight', weight]]);
    }
    edge = null;
    t.emit('return', 12, `${S(chosen.length)} edge(s) chosen; the minimum spanning tree weighs ${S(weight)}.`, pic(), [['weight', weight]]);
    return weight;
  },
  oracle: primWeight,
  format: (o) => S(o),
  teaching: {
    statement: 'A connected undirected graph has n nodes and weighted edges. A spanning tree is a set of edges that connects every node with no cycle. Find the smallest possible total weight of a spanning tree.',
    inputFormat: `n (2 to ${S(MST_MAX_N)}), then the edges as a-b:weight (weights 1 to ${S(MST_MAX_W)}). The graph must be connected.`,
    outputFormat: 'One number: the total weight of a minimum spanning tree.',
    intuition: 'Cheap edges are attractive, but an edge between two nodes that are already connected is wasted. So take the edges from cheapest to dearest and keep each one that joins two separate groups; that greedy choice is always safe.',
    bruteForce: 'Every spanning tree has exactly n − 1 edges. Try every subset of the edges, keep those of size n − 1 with no cycle, and take the lightest: O(2^E × E × V).',
    optimal: "Kruskal's algorithm: sort the edges by weight and add each one whose ends are in different union–find groups, O(E log E). Prim's algorithm, which grows a single tree from one node using a min-heap of the edges leaving it, gives the same total in O(E log V).",
    edgeCases: ['The graph is already a tree: every edge is taken.', 'Several edges share a weight: different trees may be chosen, but the total is the same.', 'Two nodes and one edge: the answer is that edge\'s weight.', 'A cheap edge that closes a cycle must still be skipped.'],
    mistakes: ['Taking an edge whose ends are already joined, which makes a cycle.', 'Comparing the nodes themselves instead of their union–find roots.', 'Forgetting that the graph is undirected and treating u – v and v – u as different.', 'Assuming the lightest edge at each node is always in the tree; the global order matters.'],
    hints: ['How many edges does any spanning tree on n nodes have?', 'If you look at the edges from lightest to heaviest, when is one useless?', 'Which data structure answers "are these two already connected?" quickly as you keep adding edges?'],
    interview: "Name both Kruskal (sort + union–find, O(E log E)) and Prim (heap, O(E log V)), and when each fits (sparse edge lists vs adjacency lists). Mention the cut property as the reason the greedy choice is safe.",
  },
  examples: [
    { name: 'A cycle to break', raw: { n: '4', edges: '0-1:4, 1-2:2, 2-3:6, 3-0:1, 0-2:5' }, why: 'The edges of weight 1, 2 and 4 already join all four nodes, so the edges of weight 5 and 6 are skipped. Total 7.' },
    { name: 'Equal weights', raw: { n: '3', edges: '0-1:2, 1-2:2, 0-2:2' }, why: 'Any two of the three edges form a tree, and all of them weigh 4: the total is the same whichever is skipped.' },
    { name: 'Smallest graph', raw: { n: '2', edges: '0-1:7' }, why: 'Two nodes and one edge: the tree is that edge, weight 7.' },
    { name: 'Already a tree', raw: { n: '5', edges: '0-1:3, 1-2:1, 1-3:8, 3-4:2' }, why: 'With n − 1 edges and no cycle, every edge must be taken, even the heavy one: total 14.' },
  ],
  generate: randomConnected,
};

// ───────────────────────────── 416 Number of operations to make the network connected ─────────────────────────────

const NET_MAX_N = 6;
const NET_MAX_E = 8;
const netInput = graphInput({ maxN: NET_MAX_N, maxEdges: NET_MAX_E, directed: false });

const netFn = N(1, 'Declares solve, which returns how many cable moves join every computer into one network, or −1 if it cannot be done.', 'The playground and the tests call solve with the computer count and the cable list.', 'Destructuring names n (computers 0 to n − 1) and edges (the [u, v] cables in typed order).', 'A single number is the whole answer, as in the original.', 'Planning the fewest rewiring jobs to bring every site onto one network.');
const netGuard = N(2, 'Gives up at once when there are fewer than n − 1 cables.', 'Joining n computers needs at least n − 1 cables, and moving cables never creates new ones.', 'Compares the cable count with n − 1 and returns −1, the original\'s "impossible".', 'Checking this first means the rest of the code can assume enough cables exist.', 'Rejecting an impossible request before doing any work.');
const netEnd = (line: number) => N(line, 'Returns the number of groups minus one.', 'Each move can take one spare cable and use it to join two groups, so k groups need k − 1 moves; there are always enough spare cables once there are at least n − 1 in total.', 'parts − 1; a network already in one piece needs 0 moves.', 'Counting spare cables explicitly is not needed: the n − 1 check above already guarantees them.', 'Turning a component count into the number of links still missing.');

const netBrute: Approach<GraphIn, number> = {
  key: 'brute',
  name: 'A fresh breadth-first search from every computer',
  idea: 'Count the groups by asking, for each computer s, whether it is the smallest-numbered computer in its group: run a breadth-first search from s and see whether it reaches anything smaller. Each search costs O(V + E) and there are V of them, so O(V × (V + E)).',
  listing: `function solve({ n, edges }) {
  if (edges.length < n - 1) return -1;
${ADJ_LINES}
  let parts = 0;
  for (let s = 0; s < n; s++) {
    const seen = new Array(n).fill(false);
    seen[s] = true;
    const queue = [s];
    let smallest = true;
    while (queue.length > 0) {
      const u = queue.shift();
      if (u < s) smallest = false;
      for (const v of adj[u]) {
        if (!seen[v]) {
          seen[v] = true;
          queue.push(v);
        }
      }
    }
    if (smallest) parts++;
  }
  return parts - 1;
}`,
  syntaxLines: [7, 21, 22, 23, 25, 27],
  notes: [
    netFn,
    netGuard,
    ...adjNotes(3),
    N(8, 'Starts the group count at 0.', 'Each group will be counted once, at its smallest computer.', 'A plain counter.', 'Marking whole groups as counted (one search per group) is the faster form; this version repeats work on purpose.', 'Counting connected components.'),
    N(9, 'Takes every computer s in turn.', 'Each one is asked: are you the smallest computer in your group?', 's runs from 0 to n − 1.', 'This outer loop is what repeats the search n times.', 'Testing a property for every node.'),
    N(10, 'Makes fresh "seen" flags for this search.', 'Each search starts from scratch, so nothing carries over.', 'new Array(n).fill(false).', 'Sharing one seen array across searches is exactly what makes the optimal count faster.', 'Resetting the visited set before a new search.'),
    N(11, 'Marks s as seen.', 'It is where the search begins and must not be queued again.', 'One assignment sets seen[s] to true.', 'Marking on enqueue keeps each computer in the queue at most once.', 'Seeding a breadth-first search.'),
    N(12, 'Starts the queue with s.', 'The search spreads out from s along the cables.', 'An array used first-in, first-out.', 'A stack (depth-first) would reach the same computers.', 'Breadth-first search.'),
    N(13, 'Assumes s is the smallest in its group until shown otherwise.', 'If the search finds a smaller computer, that one will count the group instead.', 'A boolean flag that starts true and may be cleared below.', 'Breaking out early when a smaller one appears would save time; the plain version is easier to follow.', 'Electing one representative per group.'),
    N(14, 'Keeps going while some reached computer is waiting.', 'Each one may lead to more of the group.', 'The length is checked before every pass.', 'Recursion would do the same.', 'The main loop of a breadth-first search.'),
    N(15, 'Takes the oldest waiting computer.', 'Computers are handled in the order they were reached.', 'shift removes the first element.', 'A head index avoids re-copying the array on large inputs.', 'Dequeuing in breadth-first search.'),
    N(16, 'Notes when the group contains a smaller computer than s.', 'Then s is not the group\'s representative and must not count it.', 'Compares u with s and clears the flag.', 'Using the minimum of the group as its name makes every group counted exactly once.', 'Choosing a canonical member.'),
    N(17, 'Walks the computers cabled to u.', 'Each one is in the same group.', 'for...of over u\'s neighbour list.', 'Scanning the whole cable list instead would cost E per computer.', 'Expanding a node in a graph search.'),
    N(18, 'Looks only at computers not seen yet.', 'A computer must be queued once, or the search can loop forever.', 'Tests the seen flag.', 'Checking when taken out instead would let duplicates pile up.', 'Visited checks in graph search.'),
    N(19, 'Marks the neighbour as seen.', 'It is now known to be in s\'s group.', 'Sets its flag to true.', 'Marking at enqueue time is the usual safe choice.', 'Visited marking in breadth-first search.'),
    N(20, 'Queues the neighbour.', 'Its own cables will be explored in turn.', 'push appends it to the back of the queue.', 'Any exploration order finds the same group.', 'Enqueuing in breadth-first search.'),
    N(24, 'Counts the group if s is its smallest computer.', 'Exactly one computer per group passes this test, so each group is counted once.', 'parts++ when the flag is still true.', 'This is the trick that lets independent searches count groups without sharing state.', 'Counting each class by its canonical member.'),
    netEnd(26),
  ],
  complexity: { time: 'O(V × (V + E))', space: 'O(V + E)', reason: 'Building the lists reads every cable once. Then each of the V searches may visit every computer and every cable. The lists hold 2E entries; seen and the queue hold V.' },
  run({ n, edges }, t) {
    let cur: number | null = null;
    let seen: boolean[] = new Array<boolean>(n).fill(false);
    let queue: number[] = [];
    let edge: Edge | null = null;
    const pic = () => graphViz(n, edges, { current: cur, settled: seen.flatMap((f, i) => (f ? [i] : [])), frontier: queue, frontierLabel: 'Queue', edge });
    const enough = edges.length >= n - 1;
    t.emit('guard', 2, enough ? `${S(edges.length)} cable(s) for ${S(n)} computer(s): at least ${S(n - 1)}, so it can be done.` : `Only ${S(edges.length)} cable(s), but ${S(n)} computers need at least ${S(n - 1)}: answer −1.`, pic(), [['cables', edges.length]]);
    if (!enough) return -1;
    const adj = traceAdj(t, 3, n, edges, (_a, e) => graphViz(n, edges, { edge: e }));
    let parts = 0;
    t.emit('parts', 8, 'No groups counted yet.', pic(), [['parts', 0]]);
    for (let s = 0; s < n; s++) {
      seen = new Array<boolean>(n).fill(false);
      queue = [];
      cur = s;
      t.emit('source', 9, `Is computer ${S(s)} the smallest in its group?`, pic(), [['s', s]]);
      t.emit('fresh', 10, `Fresh seen flags for the search from ${S(s)}.`, pic(), [['s', s]]);
      seen[s] = true;
      t.emit('mark', 11, `Mark computer ${S(s)} as seen.`, pic(), [['s', s]]);
      queue = [s];
      t.emit('queue', 12, `The queue starts with computer ${S(s)}.`, pic(), [['queue', arr(queue)]]);
      let smallest = true;
      t.emit('flag', 13, `Assume ${S(s)} is the smallest until a smaller one turns up.`, pic(), [['smallest', true]]);
      for (;;) {
        edge = null;
        t.emit('loop', 14, queue.length > 0 ? `${S(queue.length)} computer(s) wait in the queue.` : `The search from ${S(s)} is finished.`, pic(), [['queue', arr(queue)]]);
        if (queue.length === 0) break;
        const u = queue.shift() as number;
        cur = u;
        t.emit('pop', 15, `Take computer ${S(u)}.`, pic(), [['u', u]]);
        if (u < s) smallest = false;
        t.emit('smaller?', 16, u < s ? `${S(u)} is smaller than ${S(s)}: ${S(s)} is not the group's smallest.` : `${S(u)} is not smaller than ${S(s)}.`, pic(), [['smallest', smallest]]);
        t.emit('cables', 17, `Computer ${S(u)} is cabled to ${(adj[u] ?? []).length === 0 ? 'nothing' : arr(adj[u] ?? [])}.`, pic(), [['u', u]]);
        for (const v of adj[u] ?? []) {
          edge = [u, v];
          const fresh = !(seen[v] ?? true);
          t.emit('seen?', 18, fresh ? `Computer ${S(v)} is new.` : `Computer ${S(v)} was already seen.`, pic(), [['v', v]]);
          if (!fresh) continue;
          seen[v] = true;
          t.emit('mark', 19, `Mark computer ${S(v)} as seen.`, pic(), [['v', v]]);
          queue.push(v);
          t.emit('push', 20, `Queue computer ${S(v)}.`, pic(), [['queue', arr(queue)]]);
        }
      }
      cur = s;
      if (smallest) parts++;
      t.emit('count', 24, smallest ? `${S(s)} is the smallest in its group: count it (${S(parts)} group(s) so far).` : `${S(s)}'s group was already counted at a smaller computer.`, pic(), [['parts', parts]]);
    }
    cur = null;
    t.emit('return', 26, parts === 1 ? 'Everything is already one network: 0 moves.' : `${S(parts)} groups need ${S(parts - 1)} cable move(s) to join.`, pic(), [['answer', parts - 1]]);
    return parts - 1;
  },
};

/** Independent: label groups with a depth-first search, count spare cables, and decide from those. */
function netOracle({ n, edges }: GraphIn): number {
  const adj = adjacency(n, edges);
  const group = new Array<number>(n).fill(-1);
  let groups = 0;
  for (let s = 0; s < n; s++) {
    if (group[s] !== -1) continue;
    const stack = [s];
    group[s] = groups;
    while (stack.length > 0) {
      const u = stack.pop() ?? 0;
      for (const v of adj[u] ?? []) {
        if (group[v] === -1) {
          group[v] = groups;
          stack.push(v);
        }
      }
    }
    groups++;
  }
  const spare = edges.length - (n - groups);
  return spare >= groups - 1 ? groups - 1 : -1;
}

export const networkConnectedOps: AlgorithmDef<GraphIn, number> = {
  id: 'network-connected-ops',
  title: 'Number of operations to make the network connected',
  source: credit(391, 'Number of operations to make network connected', 416, 'number-of-operations-to-make-network-connected'),
  family: 'graph',
  catalogueIds: ['t0391'],
  ...netInput,
  fields: [
    { name: 'n', label: 'Number of computers', hint: `Computers are numbered 0 to n − 1. 1 to ${S(NET_MAX_N)}.` },
    { name: 'edges', label: 'Cables', hint: `Pairs like 0-1, 1-2, one cable each, commas or new lines between them. Up to ${S(NET_MAX_E)}; may be empty.`, multiline: true },
  ],
  limits: `1–${S(NET_MAX_N)} computers, 0–${S(NET_MAX_E)} cables, no self-loops or repeated cables. (The original allows 10 000 computers and cables; this size keeps every search step visible.)`,
  optimalName: 'Union–find: count the groups, check there are enough cables',
  approaches: [netBrute],
  listing: `function solve({ n, edges }) {
  if (edges.length < n - 1) return -1;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  let parts = n;
  for (const [u, v] of edges) {
    const ru = find(u), rv = find(v);
    if (ru !== rv) {
      parent[ru] = rv;
      parts--;
    }
  }
  return parts - 1;
}`,
  syntaxLines: [11, 12, 14],
  notes: [
    netFn,
    netGuard,
    N(3, 'Makes every computer its own parent: n separate groups.', 'Union–find will merge groups as the cables are read.', 'parent[i] = i marks every computer as the root of its own group.', 'A breadth-first search per group would also count groups in O(V + E); union–find needs no adjacency lists.', 'Initialising a disjoint-set forest.'),
    N(4, 'Defines find: the root of a computer\'s group, with path compression.', 'Two computers are in one group exactly when they have the same root.', 'Recursively climbs to the root and points every computer on the way straight at it.', 'Union by size as well would bound the depth; compression alone is fast in practice.', 'The find operation of union–find.'),
    N(5, 'Starts the group count at n.', 'Before any cable is read, every computer is alone.', 'Each successful merge below lowers it by one.', 'Counting roots at the end gives the same number with one more pass.', 'Counting components while merging.'),
    N(6, 'Walks the cables in the order typed.', 'Each cable may join two groups.', 'Destructuring names the two ends u and v.', 'Order does not matter for the final count.', 'Processing an edge list.'),
    N(7, 'Finds the group roots of both ends.', 'Equal roots mean the cable is spare: its ends were already connected.', 'Two calls to find.', 'A spare cable is exactly one that a move could take.', 'Asking whether two items are already in one group.'),
    N(8, 'Merges only when the roots differ.', 'A cable inside one group changes nothing; it is a spare.', 'Compares the two roots.', 'Counting spares here is possible, but the n − 1 check at the top already guarantees enough.', 'Guarding a union.'),
    N(9, 'Joins the two groups.', 'The cable connects them into one.', 'Hangs u\'s root under v\'s root.', 'Union by size (smaller under larger) keeps trees shallower.', 'The union operation.'),
    N(10, 'Lowers the group count by one.', 'Two groups just became one.', 'parts-- subtracts one from the running count.', 'Keeping the count as we go avoids a final scan for roots.', 'Maintaining a component count.'),
    netEnd(13),
  ],
  complexity: { time: 'O(E × α(V))', space: 'O(V)', reason: 'Each cable costs two finds, almost constant time with path compression (and union by size). Only the parent array of V entries is stored; no adjacency lists are needed.' },
  run({ n, edges }, t) {
    const parent = Array.from({ length: n }, (_, i) => i);
    let edge: Edge | null = null;
    const roots = () => parent.flatMap((p, i) => (p === i ? [i] : []));
    const pic = () => graphViz(n, edges, { edge, dist: parent, settled: roots(), frontierLabel: 'Group roots' });
    const find = (x: number): number => {
      const p = parent[x] ?? x;
      if (p === x) return x;
      const r = find(p);
      parent[x] = r;
      return r;
    };
    const enough = edges.length >= n - 1;
    t.emit('guard', 2, enough ? `${S(edges.length)} cable(s) for ${S(n)} computer(s): at least ${S(n - 1)}, so it can be done.` : `Only ${S(edges.length)} cable(s), but ${S(n)} computers need at least ${S(n - 1)}: answer −1.`, pic(), [['cables', edges.length]]);
    if (!enough) return -1;
    t.emit('parent', 3, `Every computer is its own group (the numbers on the nodes are parents): ${S(n)} groups.`, pic(), [['parent', arr(parent)]]);
    t.emit('find', 4, 'find(x) climbs to the root of x\'s group and points the path straight at it.', pic(), [['parent', arr(parent)]]);
    let parts = n;
    t.emit('parts', 5, `${S(n)} group(s) to start with.`, pic(), [['parts', parts]]);
    for (const [u, v] of edges) {
      edge = [u, v];
      t.emit('cable', 6, `Next cable: ${S(u)} – ${S(v)}.`, pic(), [['u', u], ['v', v]]);
      const ru = find(u);
      const rv = find(v);
      t.emit('roots', 7, `The root of ${S(u)} is ${S(ru)}; the root of ${S(v)} is ${S(rv)}.`, pic(), [['ru', ru], ['rv', rv]]);
      t.emit('differ?', 8, ru !== rv ? 'Different roots: this cable joins two groups.' : 'Same root: this cable is a spare that a move could reuse.', pic(), [['ru', ru], ['rv', rv]]);
      if (ru === rv) continue;
      parent[ru] = rv;
      t.emit('union', 9, `Hang root ${S(ru)} under root ${S(rv)}.`, pic(), [['parent', arr(parent)]]);
      parts--;
      t.emit('parts', 10, `${S(parts)} group(s) left.`, pic(), [['parts', parts]]);
    }
    edge = null;
    t.emit('return', 13, parts === 1 ? 'Everything is already one network: 0 moves.' : `${S(parts)} groups need ${S(parts - 1)} cable move(s) to join.`, pic(), [['answer', parts - 1]]);
    return parts - 1;
  },
  oracle: netOracle,
  format: (o) => S(o),
  teaching: {
    statement: 'There are n computers numbered 0 to n − 1 and some cables, each joining two computers. In one move you may unplug any cable and plug it in between any two computers. What is the fewest number of moves that leaves every computer able to reach every other one? If it cannot be done, answer −1.',
    inputFormat: `n (1 to ${S(NET_MAX_N)}), then the cables as pairs like 0-1, 1-2.`,
    outputFormat: 'One number: the fewest moves, or −1.',
    intuition: 'n computers need at least n − 1 cables to be connected at all, so with fewer it is hopeless. With enough cables, every group that has more cables than it needs has spares, and each move uses one spare to join two groups. So the answer is the number of groups minus one.',
    bruteForce: 'Count the groups the slow way: for every computer, run a fresh breadth-first search and count the computer only if nothing smaller is in its group. O(V × (V + E)).',
    optimal: 'Union–find over the cables: start with n groups and lower the count each time a cable joins two different groups. If there are fewer than n − 1 cables answer −1, otherwise groups − 1. O(E × α(V)). A single DFS or BFS pass that counts components is equally fast.',
    edgeCases: ['Fewer than n − 1 cables: the answer is −1 however they are arranged.', 'Already one network: 0 moves.', 'A single computer: 0 moves, with no cables needed.', 'A group with a cycle has a spare cable to lend.'],
    mistakes: ['Returning the number of groups instead of groups − 1.', 'Forgetting the n − 1 check and answering a number when it is impossible.', 'Counting spare cables but not using that the total-cable check already guarantees enough.', 'Comparing computers instead of their union–find roots.'],
    hints: ['How many cables does it take, at minimum, to connect n computers?', 'If there are k separate groups, how many new links are needed to join them?', 'Where can those links come from without adding cables?'],
    interview: 'Give the two facts: at least n − 1 cables or −1, otherwise components − 1. Count components with union–find or DFS, O(V + E). Explain why the spare cables always suffice once the total is at least n − 1.',
  },
  examples: [
    { name: 'Too few cables', raw: { n: '5', edges: '0-1, 2-3' }, why: 'Five computers need at least four cables; with two it is impossible, so −1.' },
    { name: 'One spare cable', raw: { n: '6', edges: '0-1, 1-2, 2-0, 3-4, 4-5' }, why: 'The triangle 0 – 1 – 2 has a spare cable; moving it joins the two groups. Answer 1.' },
    { name: 'Two lone computers', raw: { n: '6', edges: '0-1, 0-2, 1-2, 1-3, 2-3' }, why: 'Computers 4 and 5 stand alone while the first group has two spares: three groups, so 2 moves.' },
    { name: 'Single computer', raw: { n: '1', edges: '' }, why: 'The smallest case: nothing to connect, so 0 moves.' },
    { name: 'Already connected', raw: { n: '4', edges: '2-3, 1-2, 0-1' }, why: 'A chain already joins everyone: 0 moves.' },
  ],
  generate: (rand) => randomGraph(rand, { maxN: NET_MAX_N, maxEdges: NET_MAX_E }),
};
