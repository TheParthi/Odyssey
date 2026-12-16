import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly matrix: number[][];
  readonly queries: number[];
}

const MAX_N = 5;
const MAX_W = 100000;
const INT = /^\d+$/;

const header = solveNote(
  'returns, for each deletion in turn, the sum of shortest distances over all ordered pairs of vertices still present just before it',
  'matrix and queries',
  'A plain function is enough: one distance table and one answer array.',
  'Measuring how a network’s total travel cost changes as nodes are shut down one by one.',
);

/** The distance table: the cell being relaxed is current, the two cells it reads are deps, absent vertices are muted. */
function picture(v: Vars, input: In): Viz {
  const n = input.matrix.length;
  const src: unknown[][] = Array.isArray(v['d']) ? (v['d'] as unknown[][]) : input.matrix;
  const gone = Array.isArray(v['gone']) ? (v['gone'] as unknown[]) : null;
  const added = Array.isArray(v['added']) ? (v['added'] as unknown[]) : null;
  const present = (x: number): boolean => (gone !== null ? gone[x] !== true : added !== null ? added.includes(x) : true);
  const cells = src.map((row) => row.map((x): string => (typeof x === 'number' ? S(x) : '')));
  const tones = cells.map((row, i) => row.map((_, j): 'plain' | 'muted' | 'done' => (!present(i) || !present(j) ? 'muted' : 'done')));
  const i = v['i'];
  const j = v['j'];
  const m = v['m'];
  const current: readonly [number, number] | null = typeof i === 'number' && typeof j === 'number' && i < n && j < n ? [i, j] : null;
  const deps: Array<readonly [number, number]> = current !== null && typeof m === 'number' ? [[current[0], m], [m, current[1]]] : [];
  return gridViz(cells, {
    tones,
    current,
    deps,
    rowLabels: cells.map((_, r) => `from ${S(r)}`),
    colLabels: cells.map((_, c) => `to ${S(c)}`),
    depsLabel: 'the two legs through m (muted rows and columns are vertices not present)',
  });
}

export const graphDeletion = problem<In, number[]>({
  id: 'graph-deletion',
  title: 'Graph Deletion',
  source: restCredit(1230, 'Graph Deletion', [tufPage('graph-deletion', 'Graph Deletion')]),
  family: 'graph',
  catalogueIds: ['t1230'],
  fields: [
    { name: 'matrix', label: 'Edge weights', hint: `One row per line: n whole numbers from 0 to ${S(MAX_W)}, where row i, column j is the weight of the edge i → j. The diagonal must be 0. n from 1 to ${S(MAX_N)}.`, multiline: true },
    { name: 'queries', label: 'Deletion order', hint: 'The vertices 0 to n - 1, each exactly once, in the order they are deleted.' },
  ],
  limits: `1–${S(MAX_N)} vertices, weights 0 to ${S(MAX_W)}. (The original allows 500 vertices; five keep every relaxation of the distance table visible.)`,
  parse(raw): Parsed<In> {
    const rows = (raw['matrix'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (rows.length === 0) return err('matrix', 'Enter at least one row of weights.');
    if (rows.length > MAX_N) return err('matrix', `${S(rows.length)} rows is over the limit of ${S(MAX_N)}.`);
    const n = rows.length;
    const matrix: number[][] = [];
    for (const [i, l] of rows.entries()) {
      const parts = l.split(/[\s,]+/).filter((p) => p.length > 0);
      if (!parts.every((p) => INT.test(p))) return err('matrix', `Row ${S(i)} ("${l}") should hold whole numbers from 0 to ${S(MAX_W)}.`);
      if (parts.length !== n) return err('matrix', `Row ${S(i)} has ${S(parts.length)} numbers; a ${S(n)}-row matrix needs ${S(n)} in every row.`);
      const row = parts.map(Number);
      const bad = row.find((x) => x > MAX_W);
      if (bad !== undefined) return err('matrix', `Row ${S(i)}: ${S(bad)} is over ${S(MAX_W)}.`);
      if (row[i] !== 0) return err('matrix', `Row ${S(i)}: the diagonal entry (column ${S(i)}) must be 0.`);
      matrix.push(row);
    }
    const q = intList(raw['queries'], 'queries', { min: n, max: n, lo: 0, hi: n - 1 });
    if (!q.ok) return q;
    if (new Set(q.input).size !== n) return err('queries', `Every vertex 0 to ${S(n - 1)} must appear exactly once.`);
    return { ok: true, input: { matrix, queries: q.input } };
  },
  oracle({ matrix, queries }) {
    const n = matrix.length;
    const out: number[] = [];
    const removed: boolean[] = Array.from({ length: n }, (): boolean => false);
    for (const q of queries) {
      let sum = 0;
      for (let s = 0; s < n; s++) {
        if (removed[s]) continue;
        const dist: number[] = Array.from({ length: n }, (): number => Infinity);
        const done: boolean[] = Array.from({ length: n }, (): boolean => false);
        dist[s] = 0;
        for (;;) {
          let u = -1;
          for (let x = 0; x < n; x++) if (!removed[x] && !done[x] && (u === -1 || (dist[x] ?? Infinity) < (dist[u] ?? Infinity))) u = x;
          if (u === -1) break;
          done[u] = true;
          for (let x = 0; x < n; x++) {
            if (removed[x] || done[x]) continue;
            const via = (dist[u] ?? Infinity) + (matrix[u]?.[x] ?? Infinity);
            if (via < (dist[x] ?? Infinity)) dist[x] = via;
          }
        }
        for (let t = 0; t < n; t++) if (!removed[t]) sum += dist[t] ?? 0;
      }
      out.push(sum);
      removed[q] = true;
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Run Floyd–Warshall again before every deletion',
    idea: 'Before each deletion, list the vertices still present, copy the original weights, and run Floyd–Warshall using only those vertices as start, end and stopover. Add up the table over present pairs, then delete the vertex. Correct, but each of the n deletions pays O(n³).',
    watch: ['n', 'gone', 'ans', 'q', 'alive', 'v', 'd', 'm', 'i', 'j', 'sum'],
    listing: `function solve({ matrix, queries }) {
  const n = matrix.length;
  const gone = new Array(n).fill(false);
  const ans = [];
  for (const q of queries) {
    const alive = [];
    for (let v = 0; v < n; v++) {
      if (!gone[v]) alive.push(v);
    }
    const d = matrix.map((row) => row.slice());
    for (const m of alive) {
      for (const i of alive) {
        for (const j of alive) {
          if (d[i][m] + d[m][j] < d[i][j]) {
            d[i][j] = d[i][m] + d[m][j];
          }
        }
      }
    }
    let sum = 0;
    for (const i of alive) {
      for (const j of alive) {
        sum += d[i][j];
      }
    }
    ans.push(sum);
    gone[q] = true;
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Reads the number of vertices n.', 'Every loop below runs over vertex numbers 0 to n - 1.', 'The matrix has one row per vertex.', 'queries.length is the same number.', 'Sizing work from an adjacency matrix.'),
      N(3, 'Marks every vertex as still present.', 'Deleted vertices must be left out of later distance tables.', 'An array of n false flags.', 'A Set of deleted vertices works too.', 'Tracking removals with a flag array.'),
      N(4, 'Prepares the list of answers.', 'One sum is produced per deletion, in deletion order.', 'An empty array filled once per query.', 'Preallocating n zeros also works.', 'Collecting per-step results.'),
      N(5, 'Takes the next vertex q to delete.', 'Each answer is measured just before its deletion.', 'for…of over queries in order.', 'Processing in reverse is the faster method.', 'Replaying deletions forward.'),
      N(6, 'Starts the list of vertices still present.', 'Only these may be endpoints or stopovers now.', 'An empty array filled just below.', 'Checking gone inside every loop also works but reads worse.', 'Snapshotting the live part of a graph.'),
      N(7, 'Looks at each vertex v.', 'Every vertex is either present or deleted.', 'v runs from 0 to n - 1.', 'Filtering an index array does the same.', 'Scanning all vertices once.'),
      N(8, 'Keeps v if it has not been deleted.', 'Deleted vertices lose all their edges.', 'push v into alive when gone[v] is false.', 'Copying the matrix without those rows is heavier.', 'Filtering removed elements.'),
      N(10, 'Copies the original weights into a fresh distance table d.', 'Earlier rounds used vertices that are now gone; their shortcuts must not leak in.', 'Each row is copied with slice, so the input stays intact.', 'Reusing the previous table would keep paths through deleted vertices.', 'Starting an all-pairs computation from direct edges.'),
      N(11, 'Takes each present vertex m as the allowed stopover.', 'Floyd–Warshall admits stopovers one at a time.', 'm walks over alive.', 'Allowing deleted vertices as stopovers would give too-short paths.', 'The outer loop of Floyd–Warshall.'),
      N(12, 'Takes each present start vertex i.', 'Every ordered pair (i, j) may improve through m.', 'i walks over alive.', 'Skipping i = m is harmless but saves little.', 'All-pairs relaxation.'),
      N(13, 'Takes each present end vertex j.', 'Completes the pair (i, j).', 'j walks over alive.', 'Unordered pairs would be wrong: edges are directed.', 'All-pairs relaxation.'),
      N(14, 'Checks whether going i → m → j beats the best i → j so far.', 'A stopover is only useful if it shortens the route.', 'Compares the two legs’ sum with the current entry.', 'Math.min in one assignment does the same but writes every cell.', 'The relaxation test of Floyd–Warshall.'),
      N(15, 'Records the shorter route through m.', 'Later stopovers build on the improved distance.', 'Stores the sum of the two legs.', 'Recording the stopover too would allow rebuilding the path.', 'Relaxing a distance.'),
      N(20, 'Starts this round’s sum at 0.', 'All present ordered pairs are added next.', 'A plain number, reset every round.', 'A reduce over rows would do the same.', 'Summing a table.'),
      N(21, 'Takes each present start vertex i.', 'Only present vertices form pairs.', 'i walks over alive.', 'Looping over all vertices would add distances to deleted ones.', 'Summing over a subset.'),
      N(22, 'Takes each present end vertex j.', 'Both directions count separately.', 'j walks over alive.', 'Starting j after i would miss the j → i direction.', 'Summing over ordered pairs.'),
      N(23, 'Adds the shortest distance from i to j.', 'Pairs with i = j add 0, so they do no harm.', 'Adds the table entry d[i][j] to sum.', 'Skipping i = j saves an addition of 0.', 'Accumulating a total.'),
      N(26, 'Records this round’s total.', 'It is the answer for the deletion about to happen.', 'push appends it to the end of ans.', 'Writing by index works equally well.', 'Storing a per-step result.'),
      N(27, 'Deletes vertex q.', 'Later rounds must ignore it entirely.', 'Sets its gone flag to true.', 'Deleting its row and column would renumber vertices.', 'Applying a removal.'),
      N(29, 'Returns the totals in deletion order.', 'Every deletion has been measured.', 'The ans array, one sum per deletion.', 'Nothing else is asked.', 'The end of a replay.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n²)', reason: 'Each of the n rounds runs Floyd–Warshall over up to n vertices, O(n³); one n × n table is kept at a time.' },
  },
  optimal: {
    name: 'Add vertices back in reverse, one Floyd–Warshall step each',
    idea: 'Read the deletions backwards: the graph starts empty and vertices are added. Floyd–Warshall’s outer loop adds one allowed stopover at a time, so adding vertex m is exactly one pass relaxing every pair through m. After each addition, sum the distances among the added vertices.',
    watch: ['n', 'd', 'added', 'ans', 's', 'm', 'i', 'j', 'sum'],
    listing: `function solve({ matrix, queries }) {
  const n = matrix.length;
  const d = matrix.map((row) => row.slice());
  const added = [];
  const ans = new Array(n).fill(0);
  for (let s = n - 1; s >= 0; s--) {
    const m = queries[s];
    added.push(m);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (d[i][m] + d[m][j] < d[i][j]) {
          d[i][j] = d[i][m] + d[m][j];
        }
      }
    }
    let sum = 0;
    for (const i of added) {
      for (const j of added) {
        sum += d[i][j];
      }
    }
    ans[s] = sum;
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Reads the number of vertices n.', 'Every loop below runs over vertex numbers 0 to n - 1.', 'The matrix has one row per vertex.', 'queries.length is the same number.', 'Sizing work from an adjacency matrix.'),
      N(3, 'Copies the weights into the distance table d.', 'd[i][j] will hold the shortest i → j route using only added vertices as stopovers.', 'Each row is copied with slice, so the input stays intact.', 'Relaxing the input in place would change the caller’s data.', 'Starting Floyd–Warshall from direct edges.'),
      N(4, 'Starts the list of vertices added back so far.', 'The sum must only cover pairs of added vertices.', 'An empty array that grows by one per step.', 'A boolean flag per vertex works equally well.', 'Tracking the growing vertex set.'),
      N(5, 'Prepares one answer slot per deletion.', 'Answers are produced backwards, so they are written by index.', 'An array of n zeros.', 'Pushing then reversing at the end does the same.', 'Filling results in reverse order.'),
      N(6, 'Walks the deletions from last to first.', 'Undoing deletions backwards turns removals into additions.', 's runs from n - 1 down to 0.', 'Going forwards would need removals, which Floyd–Warshall cannot undo.', 'Offline reversal of deletions.'),
      N(7, 'Names the vertex m that comes back at this step.', 'It is deleted at step s, so it is present for answers s and earlier.', 'Reads queries[s], the s-th deletion.', 'Reading queries[s] everywhere is noisier.', 'Picking the next item to add back.'),
      N(8, 'Records m as present.', 'Pairs involving m now count in the sum.', 'push onto added.', 'Nothing simpler records it.', 'Growing the active set.'),
      N(9, 'Takes every start vertex i, present or not.', 'Absent vertices may be added later and must already know routes through m.', 'i runs over all n vertices.', 'Only looping over added vertices would leave later vertices with stale distances.', 'All-pairs relaxation through one new stopover.'),
      N(10, 'Takes every end vertex j.', 'Completes the ordered pair (i, j).', 'j runs over all n vertices.', 'Edges are directed, so both orders are needed.', 'All-pairs relaxation.'),
      N(11, 'Checks whether going i → m → j beats the best i → j so far.', 'm is now an allowed stopover.', 'Compares the two legs’ sum with the current entry.', 'Math.min in one assignment does the same but writes every cell.', 'The relaxation test of Floyd–Warshall.'),
      N(12, 'Records the shorter route through m.', 'Later additions build on it.', 'Stores the sum of the two legs.', 'Storing the stopover would allow rebuilding paths.', 'Relaxing a distance.'),
      N(16, 'Starts this step’s sum at 0.', 'All ordered pairs of added vertices are added next.', 'A plain number, reset for every step.', 'Updating a running sum incrementally is possible but fiddly.', 'Summing a table.'),
      N(17, 'Takes each added start vertex i.', 'Only present vertices form pairs.', 'i walks over added.', 'Looping over all vertices would include not-yet-present ones.', 'Summing over a subset.'),
      N(18, 'Takes each added end vertex j.', 'Both directions count separately.', 'j walks over added.', 'Starting j after i would miss the reverse direction.', 'Summing over ordered pairs.'),
      N(19, 'Adds the shortest distance from i to j.', 'Pairs with i = j add 0.', 'Adds the table entry d[i][j] to sum.', 'Skipping i = j saves an addition of 0.', 'Accumulating a total.'),
      N(22, 'Stores the sum as the answer for deletion s.', 'Right after adding m back, the graph is exactly the one just before deleting it.', 'Writes sum into slot s of ans.', 'Pushing would leave the answers reversed.', 'Writing an offline answer into place.'),
      N(24, 'Returns the totals in deletion order.', 'Every slot has been filled.', 'The ans array, already in deletion order.', 'Nothing else is asked.', 'The end of an offline replay.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n²)', reason: 'Each of the n additions relaxes all n² pairs through one stopover and sums up to n² entries; one n × n table is kept.' },
  },
  teaching: {
    statement: 'A directed graph on vertices 0 to n - 1 has an edge between every ordered pair, with weight matrix[i][j] (0 on the diagonal). The vertices are deleted one at a time in the order given by queries; deleting a vertex removes it and all its edges. Just before each deletion, find the sum of the shortest-path distances over all ordered pairs of vertices still present, using only present vertices along the way. Return these sums in deletion order.',
    inputFormat: 'matrix: n rows of n non-negative whole numbers, diagonal 0. queries: the vertices 0 to n - 1 in deletion order, each once.',
    outputFormat: 'A list of n numbers: the sum before each deletion.',
    intuition: 'Deletions are hard to undo, but additions are easy: Floyd–Warshall itself adds allowed stopovers one at a time. Reverse the deletion order, add the vertices back one by one, relax every pair through the newcomer, and read off the sum among the vertices added so far.',
    bruteForce: 'Before each deletion, run Floyd–Warshall from scratch over the present vertices and sum the table: n rounds of O(n³), so O(n⁴).',
    optimal: 'Process queries backwards; each added vertex costs one O(n²) relaxation pass and one O(n²) sum: O(n³) in total, O(n²) memory.',
    edgeCases: ['A single vertex → the only answer is 0.', 'Before the last deletion only one vertex remains, so the last answer is always 0.', 'Zero-weight edges are allowed; they make some distances 0 without breaking anything.', 'A direct edge can be longer than a detour, so distances may be smaller than the weights.'],
    mistakes: ['Relaxing only pairs of added vertices: vertices added later then miss the routes through earlier ones.', 'Writing the answers forwards while walking backwards, which reverses them.', 'Reusing a distance table across deletions in the brute force, so routes through deleted vertices survive.', 'Using 32-bit sums in the full-size problem (n² distances of up to about 5 × 10⁷ each).'],
    hints: ['Removing a vertex from a shortest-path table is hard. Is adding one easier?', 'What does one pass of Floyd–Warshall’s outer loop do?'],
    interview: 'State the brute O(n⁴), then the key reversal: Floyd–Warshall’s outer loop is literally "allow one more vertex". Stress that the relaxation must run over all pairs, not just added ones, and that the sums need 64-bit integers.',
  },
  examples: [
    { name: 'Three vertices, a detour beats a direct edge', raw: { matrix: '0 1 9\n9 0 2\n1 9 0', queries: '2, 0, 1' }, why: 'With all three present, 0 → 2 costs 3 through vertex 1 instead of 9; once 2 is gone only the direct edges between 0 and 1 remain.' },
    { name: 'One vertex', raw: { matrix: '0', queries: '0' }, why: 'The smallest graph: no pairs, so the only answer is 0.' },
    { name: 'Two vertices, deleted in reverse label order', raw: { matrix: '0 3\n7 0', queries: '1, 0' }, why: 'Both directions count separately: 3 + 7 = 10 before the first deletion, then 0.' },
    { name: 'Four vertices with zero-weight edges', raw: { matrix: '0 5 0 8\n4 0 6 0\n2 3 0 7\n0 1 9 0', queries: '1, 3, 0, 2' }, why: 'Zero-weight edges create many shortcuts, so many relaxations fire in both methods.' },
  ],
  generate(rand) {
    const n = rand() < 0.5 ? randInt(rand, 1, 3) : randInt(rand, 1, MAX_N);
    const hi = rand() < 0.7 ? 20 : MAX_W;
    const rows: string[] = [];
    for (let i = 0; i < n; i++) {
      const row = Array.from({ length: n }, (_, j): number => (i === j ? 0 : randInt(rand, 0, hi)));
      rows.push(row.join(' '));
    }
    const order = Array.from({ length: n }, (_, i): number => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = order[i] ?? 0;
      order[i] = order[j] ?? 0;
      order[j] = t;
    }
    return { matrix: rows.join('\n'), queries: order.join(', ') };
  },
});
