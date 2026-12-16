import type { SizedInput } from './types.js';

/*
 * Graph family (grids and edge lists). Every generator keeps the def's own input rules and lifts
 * only the size cap: node ids in range, no self-loops or repeated edges where the parser refuses
 * them, a DAG where one is required, weights in the stated range, a connected graph for MST,
 * square grids where the def needs them, and open cells / at least one 1 where the parse checks.
 */

type Rand = () => number;
type E2 = [number, number];
type E3 = [number, number, number];

const int = (rand: Rand, lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1));

function shuffle<T>(rand: Rand, xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = int(rand, 0, i);
    const a = xs[i] as T;
    xs[i] = xs[j] as T;
    xs[j] = a;
  }
  return xs;
}

/** One value picked with the given weights. */
function pick<T>(rand: Rand, values: ReadonlyArray<T>, weights: ReadonlyArray<number>): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rand() * total;
  for (const [i, v] of values.entries()) {
    x -= weights[i] ?? 0;
    if (x < 0) return v;
  }
  return values[values.length - 1] as T;
}

function grid<T>(rows: number, cols: number, cell: (r: number, c: number) => T): T[][] {
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => cell(r, c)));
}

/** m distinct undirected pairs (random orientation, shuffled order), no self-loops. */
function undirected(rand: Rand, n: number, m: number): E2[] {
  const all: E2[] = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) all.push(rand() < 0.5 ? [u, v] : [v, u]);
  return shuffle(rand, all).slice(0, Math.max(0, Math.min(m, all.length)));
}

/** m distinct directed pairs u → v, u ≠ v. */
function directed(rand: Rand, n: number, m: number): E2[] {
  const all: E2[] = [];
  for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) if (u !== v) all.push([u, v]);
  return shuffle(rand, all).slice(0, Math.max(0, Math.min(m, all.length)));
}

/** A random rank order of the nodes; `first0` puts node 0 first. */
function ranks(rand: Rand, n: number, first0 = false): number[] {
  const order = shuffle(rand, Array.from({ length: n }, (_, i) => i));
  if (first0) order.sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : 0));
  const rank = new Array<number>(n).fill(0);
  order.forEach((v, i) => (rank[v] = i));
  return rank;
}

/** m distinct edges that all go forward in `rank`: a DAG. */
function dag(rand: Rand, n: number, m: number, rank: ReadonlyArray<number>): E2[] {
  const all: E2[] = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) all.push((rank[u] ?? 0) < (rank[v] ?? 0) ? [u, v] : [v, u]);
  return shuffle(rand, all).slice(0, Math.max(0, Math.min(m, all.length)));
}

/** With chance `chance`, adds 1 or 2 edges that go backwards in `rank` (a cycle), as the defs' generator does. */
function withBack(rand: Rand, edges: E2[], n: number, rank: ReadonlyArray<number>, chance: number): E2[] {
  if (n < 2 || rand() >= chance) return edges;
  const k = rand() < 0.5 ? 1 : 2;
  const have = new Set(edges.map(([u, v]) => `${String(u)}>${String(v)}`));
  const out = [...edges];
  for (let added = 0, tries = 0; added < k && tries < 200; tries++) {
    const a = int(rand, 0, n - 1);
    const b = int(rand, 0, n - 1);
    if (a === b) continue;
    const [u, v] = (rank[a] ?? 0) > (rank[b] ?? 0) ? [a, b] : [b, a];
    const key = `${String(u)}>${String(v)}`;
    if (have.has(key)) continue;
    have.add(key);
    out.push([u, v]);
    added++;
  }
  return shuffle(rand, out);
}

/** Pairs over a random fraction p of all node pairs. */
const density = (n: number, p: number): number => Math.round((p * n * (n - 1)) / 2);
/** About `lo`..`hi` edges per node: the average degree the defs' own small generators produce. */
const sparse = (rand: Rand, n: number, lo: number, hi: number): number => Math.round(n * (lo + rand() * (hi - lo)));

const weigh = (rand: Rand, edges: ReadonlyArray<E2>, lo: number, hi: number, base = 0): E3[] => edges.map(([u, v]) => [u + base, v + base, int(rand, lo, hi)]);

const GRID_SIDES = [5, 10, 20, 40];
const bits = (rand: Rand, n: number, wOne: number, wZero: number): number[][] => grid(n, n, () => pick(rand, [0, 1], [wZero, wOne]));
const cutGraph = (rand: Rand, n: number) => ({ n, edges: undirected(rand, n, sparse(rand, n, 0.8, 1.5)) });

export const SIZED_S3: ReadonlyArray<SizedInput> = [
  {
    id: 'articulation-points',
    sizes: [7, 14, 28, 56, 112],
    make: cutGraph,
  },
  {
    id: 'binary-maze-distance',
    sizes: [4, 8, 16, 32],
    make: (rand, n) => {
      const wall = rand() < 0.3 ? 0.1 : 0.3;
      const g = grid(n, n, () => (rand() < wall ? 0 : 1));
      const open: E2[] = [];
      g.forEach((row, r) => row.forEach((v, c) => { if (v === 1) open.push([r, c]); }));
      if (open.length === 0) {
        (g[0] ?? [])[0] = 1;
        open.push([0, 0]);
      }
      const source = open[int(rand, 0, open.length - 1)] as E2;
      const destination = rand() < 0.1 ? source : (open[int(rand, 0, open.length - 1)] as E2);
      return { grid: g, source: [...source], destination: [...destination] };
    },
  },
  {
    id: 'bipartite',
    // The brute force's split mask is `1 << n`, which wraps past 31 nodes, so n stays at most 28.
    sizes: [3, 7, 14, 28],
    make: (rand, n) => {
      // Edges only across two random sides (bipartite); half the time one same-side edge is added.
      const side = Array.from({ length: n }, () => (rand() < 0.5 ? 0 : 1));
      const across: E2[] = [];
      const same: E2[] = [];
      for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) (side[u] === side[v] ? same : across).push(rand() < 0.5 ? [u, v] : [v, u]);
      const edges = shuffle(rand, across).slice(0, sparse(rand, n, 0.6, 1.4));
      if (rand() < 0.5 && same.length > 0) edges.push(same[int(rand, 0, same.length - 1)] as E2);
      return { n, edges: shuffle(rand, edges) };
    },
  },
  {
    id: 'bridges',
    sizes: [7, 14, 28, 56, 112],
    make: cutGraph,
  },
  {
    id: 'city-fewest-neighbours',
    sizes: [4, 8, 16, 32],
    make: (rand, n) => ({ n, edges: weigh(rand, undirected(rand, n, density(n, 0.2 + rand() * 0.5)), 1, 9), threshold: int(rand, 1, 20) }),
  },
  {
    id: 'connected-components',
    sizes: [8, 16, 32, 64, 128],
    make: (rand, n) => ({ n, edges: undirected(rand, n, sparse(rand, n, 0.3, 0.9)) }),
  },
  {
    id: 'course-schedule',
    sizes: [8, 16, 32, 64],
    make: (rand, n) => {
      const rank = ranks(rand, n);
      return { n, prereq: withBack(rand, dag(rand, n, sparse(rand, n, 0.8, 2), rank), n, rank, 0.5) };
    },
  },
  {
    id: 'course-schedule-ii',
    sizes: [8, 16, 32, 64],
    make: (rand, n) => {
      const rank = ranks(rand, n);
      return { n, prereq: withBack(rand, dag(rand, n, sparse(rand, n, 0.8, 2), rank), n, rank, 0.5) };
    },
  },
  {
    id: 'cycle-directed',
    sizes: [8, 16, 32, 64, 128],
    make: (rand, n) => {
      const rank = ranks(rand, n);
      return { n, edges: withBack(rand, dag(rand, n, sparse(rand, n, 0.8, 2), rank), n, rank, 0.6) };
    },
  },
  {
    id: 'cycle-undirected',
    sizes: [8, 16, 32, 64, 128],
    make: (rand, n) => {
      // A random forest; half the time one more edge (which closes a cycle when it lands inside a tree).
      const edges: E2[] = [];
      const has = new Set<string>();
      const add = (a: number, b: number) => {
        has.add(`${String(Math.min(a, b))}-${String(Math.max(a, b))}`);
        edges.push(rand() < 0.5 ? [a, b] : [b, a]);
      };
      for (let v = 1; v < n; v++) if (rand() < 0.85) add(int(rand, 0, v - 1), v);
      if (rand() < 0.5) {
        for (let tries = 0; tries < 100; tries++) {
          const a = int(rand, 0, n - 1);
          const b = int(rand, 0, n - 1);
          if (a !== b && !has.has(`${String(Math.min(a, b))}-${String(Math.max(a, b))}`)) {
            add(a, b);
            break;
          }
        }
      }
      return { n, edges: shuffle(rand, edges) };
    },
  },
  {
    id: 'dijkstra',
    sizes: [8, 16, 32, 64],
    make: (rand, n) => {
      // The limits allow 14 edges on 8 nodes (half of all pairs), so a density of 0.2–0.5.
      const edges = weigh(rand, undirected(rand, n, density(n, 0.2 + rand() * 0.3)), 0, 50);
      return { n, source: int(rand, 0, n - 1), edges };
    },
  },
  {
    id: 'distinct-islands',
    sizes: GRID_SIDES,
    make: (rand, n) => ({ grid: bits(rand, n, 2, rand() < 0.5 ? 1 : 2) }),
  },
  {
    id: 'eventual-safe-states',
    sizes: [8, 16, 32, 64, 128],
    make: (rand, n) => {
      const rank = ranks(rand, n);
      return { n, edges: withBack(rand, dag(rand, n, sparse(rand, n, 0.8, 2), rank), n, rank, 0.7) };
    },
  },
  {
    id: 'flood-fill',
    sizes: GRID_SIDES,
    make: (rand, n) => {
      const image = grid(n, n, () => pick(rand, [0, 1, 2, 3], [3, 3, 1, 1]));
      const sr = int(rand, 0, n - 1);
      const sc = int(rand, 0, n - 1);
      const newColor = rand() < 0.15 ? (image[sr]?.[sc] ?? 0) : int(rand, 0, 9);
      return { image, sr, sc, newColor };
    },
  },
  {
    id: 'floyd-warshall',
    sizes: [4, 8, 16, 32],
    make: (rand, n) => {
      const p = 0.3 + rand() * 0.5;
      return { matrix: grid(n, n, (i, j) => (i === j ? 0 : rand() < p ? (rand() < 0.1 ? 0 : int(rand, 1, 15)) : -1)) };
    },
  },
  {
    id: 'graph-traversal',
    sizes: [8, 16, 32, 64, 128],
    make: (rand, n) => ({ n, edges: undirected(rand, n, sparse(rand, n, 0.5, 1.75)) }),
  },
  {
    id: 'islands',
    sizes: [7, 14, 28, 56],
    make: (rand, n) => ({ grid: grid(n, n + 1, () => (rand() < 0.45 ? 1 : 0)) }),
  },
  {
    id: 'islands-8dir',
    sizes: GRID_SIDES,
    make: (rand, n) => ({ grid: bits(rand, n, 2, rand() < 0.5 ? 1 : 2) }),
  },
  {
    id: 'islands-ii',
    sizes: [6, 12, 24, 48, 96],
    make: (rand, k) => {
      // About 2.5 cells per operation, as in the limits (6 operations on a 4 × 4 grid).
      const side = Math.max(4, Math.ceil(Math.sqrt(k * 2.5)));
      const ops: E2[] = [];
      for (let i = 0; i < k; i++) {
        const prev = ops[ops.length - 1];
        ops.push(prev !== undefined && rand() < 0.1 ? [prev[0], prev[1]] : [int(rand, 0, side - 1), int(rand, 0, side - 1)]);
      }
      return { rows: side, cols: side, ops };
    },
  },
  {
    id: 'kosaraju-scc',
    sizes: [7, 14, 28, 56, 112],
    make: (rand, n) => ({ n, edges: directed(rand, n, sparse(rand, n, 0.6, 2)) }),
  },
  {
    id: 'making-large-island',
    sizes: [4, 8, 16, 32],
    make: (rand, n) => {
      const lean = rand();
      return { grid: bits(rand, n, 0.2 + lean * 0.8, 1 - lean * 0.8) };
    },
  },
  {
    id: 'most-stones-removed',
    sizes: [8, 16, 32, 64],
    make: (rand, n) => {
      // Coordinates stay 0 to 9 (so at most 100 stones); all positions different.
      const span = Math.max(int(rand, 1, 9), Math.ceil(Math.sqrt(n * 1.5)) - 1);
      const seen = new Set<string>();
      const stones: E2[] = [];
      while (stones.length < n) {
        const r = int(rand, 0, Math.min(9, span));
        const c = int(rand, 0, Math.min(9, span));
        const key = `${String(r)} ${String(c)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        stones.push([r, c]);
      }
      return { stones };
    },
  },
  {
    id: 'mst-weight',
    // The brute force's subset mask is `1 << edges.length`, which wraps past 31 edges: E stays at most 31.
    sizes: [3, 6, 12, 24],
    make: (rand, n) => {
      // A random spanning tree (connected, as the parse requires), then a few extra edges.
      const edges: E3[] = [];
      const has = new Set<string>();
      const key = (a: number, b: number) => `${String(Math.min(a, b))}-${String(Math.max(a, b))}`;
      for (let v = 1; v < n; v++) {
        const u = int(rand, 0, v - 1);
        has.add(key(u, v));
        edges.push(rand() < 0.5 ? [u, v, int(rand, 1, 9)] : [v, u, int(rand, 1, 9)]);
      }
      const extra = int(rand, 0, Math.min(n, 31 - (n - 1)));
      for (let tries = 0; tries < 20 * n && edges.length < n - 1 + extra; tries++) {
        const a = int(rand, 0, n - 1);
        const b = int(rand, 0, n - 1);
        if (a === b || has.has(key(a, b))) continue;
        has.add(key(a, b));
        edges.push([a, b, rand() < 0.3 ? int(rand, 1, 3) : int(rand, 1, 9)]);
      }
      return { n, edges: shuffle(rand, edges) };
    },
  },
  {
    id: 'nearest-one-distance',
    sizes: GRID_SIDES,
    make: (rand, n) => {
      const p = rand() < 0.3 ? 0.1 : 0.2 + rand() * 0.5;
      const g = grid(n, n, () => (rand() < p ? 1 : 0));
      (g[int(rand, 0, n - 1)] ?? [])[int(rand, 0, n - 1)] = 1;
      return { grid: g };
    },
  },
  {
    id: 'network-connected-ops',
    sizes: [6, 12, 24, 48, 96],
    make: (rand, n) => ({ n, edges: undirected(rand, n, sparse(rand, n, 0.5, 1.5)) }),
  },
  {
    id: 'network-delay',
    sizes: [6, 12, 24, 48],
    make: (rand, n) => ({ n, times: weigh(rand, directed(rand, n, Math.round((0.1 + rand() * 0.25) * n * (n - 1))), 0, 9, 1), k: int(rand, 1, n) }),
  },
  {
    id: 'number-of-enclaves',
    sizes: GRID_SIDES,
    make: (rand, n) => ({ grid: bits(rand, n, 2, rand() < 0.5 ? 1 : 2) }),
  },
  {
    id: 'number-of-provinces',
    sizes: [8, 16, 32, 64],
    make: (rand, n) => {
      // The def's link chance on 8 cities, kept as the same average number of links per city.
      const p = rand() < 0.2 ? 0 : ((0.1 + rand() * 0.35) * 7) / (n - 1);
      const m = grid(n, n, (i, j) => (i === j ? 1 : 0));
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (rand() < p) {
            (m[i] ?? [])[j] = 1;
            (m[j] ?? [])[i] = 1;
          }
        }
      }
      return { adj: m };
    },
  },
  {
    id: 'print-shortest-path',
    sizes: [7, 14, 28, 56],
    make: (rand, n) => {
      // Nodes 1 to n; the limits allow 10 edges on 7 nodes, about half of all pairs.
      const heavy = rand() < 0.5 ? 4 : 20;
      return { n, edges: weigh(rand, undirected(rand, n, density(n, 0.2 + rand() * 0.3)), 1, heavy, 1) };
    },
  },
  {
    id: 'rotten-oranges',
    sizes: GRID_SIDES,
    make: (rand, n) => {
      const rotten = rand() < 0.5 ? 0.4 : 1;
      return { grid: grid(n, n, () => pick(rand, [0, 1, 2], [1, 3, rotten])) };
    },
  },
  {
    id: 'shortest-path-dag',
    sizes: [7, 14, 28, 56, 112],
    make: (rand, n) => {
      const rank = ranks(rand, n, rand() < 0.7);
      return { n, edges: weigh(rand, dag(rand, n, sparse(rand, n, 0.8, 1.5), rank), 1, 20) };
    },
  },
  {
    id: 'shortest-path-unit',
    sizes: [7, 14, 28, 56, 112],
    make: (rand, n) => ({ n, edges: undirected(rand, n, sparse(rand, n, 0.6, 1.4)) }),
  },
  {
    id: 'surrounded-regions',
    sizes: GRID_SIDES,
    make: (rand, n) => {
      const o = rand() < 0.5 ? 1 : 2;
      return { board: grid(n, n, () => pick(rand, ['X', 'O'], [2, o])) };
    },
  },
  {
    id: 'swim-rising-water',
    // The optimal listing re-sorts its queue with a counted comparator, so the grid stays at most 16 × 16.
    sizes: [2, 4, 8, 16],
    make: (rand, n) => {
      const hs = shuffle(rand, Array.from({ length: n * n }, (_, i) => i));
      return { grid: grid(n, n, (r, c) => hs[r * n + c] ?? 0) };
    },
  },
  {
    id: 'topo-sort',
    sizes: [8, 16, 32, 64],
    make: (rand, n) => {
      // The def's own density (0.15–0.55 of all pairs, every edge forward in a random order): a DAG.
      const rank = ranks(rand, n);
      return { n, edges: dag(rand, n, density(n, 0.15 + rand() * 0.4), rank) };
    },
  },
];
