import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Edge = [number, number];

interface In {
  readonly n: number;
  readonly edges: Edge[];
}

const header = solveNote(
  'returns the printed adjacency matrix of the directed graph, n lines, followed by its adjacency lists, n more lines',
  'n, the number of vertices (0 to n - 1), and edges, the directed edges as [from, to] pairs',
  'A plain function that returns the lines instead of printing them, so the output can be compared.',
  'Converting a raw edge list into the two standard graph representations before running any graph algorithm.',
);

const MAX_N = 5;
const MAX_M = 8;

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  const cells: string[][] = Array.from({ length: n }, (): string[] => [...Array.from({ length: n }, (): string => ''), '']);
  const lines = Array.isArray(v['lines']) ? (v['lines'] as unknown[]).map(S) : [];
  let current: readonly [number, number] | null = null;
  if (Array.isArray(v['matrix'])) {
    (v['matrix'] as unknown[]).forEach((r, i) => {
      if (Array.isArray(r)) r.forEach((x, j) => { const row = cells[i]; if (row !== undefined) row[j] = S(x); });
    });
    if (Array.isArray(v['adj'])) {
      (v['adj'] as unknown[]).forEach((l, i) => { const row = cells[i]; if (row !== undefined && Array.isArray(l)) row[n] = l.map(S).join(' '); });
    }
    if (typeof v['u'] === 'number' && typeof v['v'] === 'number') current = [v['u'], v['v']];
  } else {
    lines.slice(0, n).forEach((l, i) => l.split(' ').forEach((x, j) => { const row = cells[i]; if (row !== undefined) row[j] = x; }));
    if (Array.isArray(v['row']) && typeof v['i'] === 'number') {
      const i = v['i'];
      (v['row'] as unknown[]).forEach((x, j) => { const row = cells[i]; if (row !== undefined) row[j] = S(x); });
    }
    lines.slice(n).forEach((l, i) => { const row = cells[i]; if (row !== undefined) row[n] = l.slice(l.indexOf(':') + 1).trim(); });
    if (typeof v['text'] === 'string' && typeof v['i'] === 'number') {
      const row = cells[v['i']];
      if (row !== undefined) row[n] = v['text'].slice(v['text'].indexOf(':') + 1).trim();
    }
    if (typeof v['i'] === 'number' && typeof v['j'] === 'number' && v['j'] < n) current = [v['i'], v['j']];
  }
  const tones = cells.map((r) => r.map((x): 'plain' | 'on' | 'off' => (x === '1' ? 'on' : x === '0' ? 'off' : 'plain')));
  return gridViz(cells, {
    rowLabels: cells.map((_, i) => `from ${S(i)}`),
    colLabels: [...Array.from({ length: n }, (_, j) => `to ${S(j)}`), 'list'],
    tones,
    current,
    depsLabel: 'matrix cells (1 = edge) and each vertex\'s out-neighbours',
  });
}

export const representTheNetwork = problem<In, string[]>({
  id: 'represent-the-network',
  title: 'Represent the Network',
  source: restCredit(1462, 'Represent the Network', [tufPage('represent-the-network', 'Represent the Network')]),
  family: 'graph',
  catalogueIds: ['t1462'],
  fields: [
    { name: 'n', label: 'Vertices n', hint: 'A whole number from 1 to 5; vertices are 0 to n - 1.' },
    { name: 'edges', label: 'Directed edges', hint: 'One edge per line, "from to". Up to 8 edges, no self-loops, no repeats. May be empty.' },
  ],
  limits: 'n from 1 to 5 and up to 8 edges. The original allows n up to 500 and up to n(n - 1) edges, with the same rules: no self-loops and no duplicate edges.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: MAX_M, maxW: 1 });
    if (!e.ok) return e;
    const seen = new Set<string>();
    const edges: Edge[] = [];
    for (const [k, { u, v }] of e.input.entries()) {
      if (u === v) return err('edges', `Edge ${S(k + 1)} goes from ${S(u)} to itself; self-loops are not allowed.`);
      const key = `${S(u)} ${S(v)}`;
      if (seen.has(key)) return err('edges', `Edge ${S(k + 1)} (${key}) is listed twice; the graph has no duplicate edges.`);
      seen.add(key);
      edges.push([u, v]);
    }
    return { ok: true, input: { n: n.input, edges } };
  },
  oracle({ n, edges }) {
    const has = new Set(edges.map(([u, v]) => u * 1000 + v));
    const ids = Array.from({ length: n }, (_, k): number => k);
    const matrix = ids.map((i) => ids.map((j): string => (has.has(i * 1000 + j) ? '1' : '0')).join(' '));
    const lists = ids.map((i) => [`${S(i)}:`, ...ids.filter((j) => has.has(i * 1000 + j)).map(S)].join(' '));
    return [...matrix, ...lists];
  },
  format: (o) => o.join(' | '),
  pic: picture,
  brute: {
    name: 'Ask the edge list about every cell',
    idea: 'For each of the n × n cells (i, j), scan the whole edge list to see whether the edge i → j is there, and print 1 or 0. Then build each list by trying every j in increasing order and scanning the edges again. Correct and naturally sorted, but each cell costs a full pass over the edges.',
    watch: ['lines', 'i', 'row', 'j', 'bit', 'e', 'text'],
    listing: `function solve({ n, edges }) {
  const lines = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j < n; j++) {
      let bit = 0;
      for (const e of edges) {
        if (e[0] === i && e[1] === j) {
          bit = 1;
        }
      }
      row.push(bit);
    }
    lines.push(row.join(' '));
  }
  for (let i = 0; i < n; i++) {
    let text = i + ':';
    for (let j = 0; j < n; j++) {
      for (const e of edges) {
        if (e[0] === i && e[1] === j) {
          text += ' ' + j;
        }
      }
    }
    lines.push(text);
  }
  return lines;
}`,
    notes: [
      header,
      N(2, 'Starts the output lines, empty.', 'The answer is n matrix lines followed by n list lines, in that order.', 'An empty array of strings; each finished line is pushed.', 'Printing with console.log would work but cannot be compared as a result.', 'Collecting printed output as data.'),
      N(3, 'Takes each source vertex i, one matrix row each.', 'Row i of the matrix says where edges out of i go.', 'i runs from 0 to n - 1.', 'Building columns first would need a transpose to print rows.', 'Producing a matrix row by row.'),
      N(4, 'Starts row i of the matrix, empty.', 'Each row collects n numbers before it is printed as one line.', 'An empty array, filled cell by cell.', 'Building the line as a string directly needs care with spaces.', 'Accumulating one row of a table.'),
      N(5, 'Takes each target vertex j, one cell each.', 'Cell (i, j) answers "is there an edge from i to j?".', 'j runs from 0 to n - 1.', 'Only the edges actually present matter, which the faster approach uses.', 'Visiting every cell of a matrix.'),
      N(6, 'Assumes no edge i → j yet: bit = 0.', 'Most cells of a sparse graph are 0; the scan below sets 1 if the edge exists.', 'A plain 0, the "absent" value.', 'A boolean would need converting to 1 or 0 when printed.', 'A default value overridden by a search.'),
      N(7, 'Scans every edge e of the list.', 'The edge list is unordered, so finding one edge means looking through all of them.', 'for … of walks the edges in input order.', 'A Set of "u v" keys would answer each cell in O(1).', 'A linear search through a list.'),
      N(8, 'Checks whether e goes from i to j.', 'Only an edge with exactly this source and target sets the cell.', 'Compares both ends; the graph is directed, so j → i does not count.', 'Comparing in both directions would build an undirected matrix.', 'Matching a directed edge.'),
      N(9, 'Marks the cell: bit = 1.', 'The edge i → j exists.', 'A plain assignment; there are no duplicate edges, so it happens at most once.', 'Breaking out of the scan here would save time.', 'Recording that a search succeeded.'),
      N(12, 'Appends the cell\'s value to the row.', 'The row is built left to right, cell j at position j.', 'push adds at the end.', 'row[j] = bit by index gives the same row.', 'Building a row cell by cell.'),
      N(14, 'Prints row i: its numbers joined by single spaces.', 'The format asks for single spaces and no trailing space.', 'join(\' \') puts a space only between numbers.', 'Adding " " after each number would leave a trailing space.', 'Formatting a row of numbers for output.'),
      N(16, 'Takes each vertex i again, now for its adjacency list.', 'The lists come after the whole matrix, one line per vertex.', 'i runs from 0 to n - 1 a second time.', 'Building both outputs in one loop would need two separate line arrays.', 'A second pass producing the second representation.'),
      N(17, 'Starts the list line with "i:".', 'Every vertex gets a line, even one with no outgoing edges.', 'Adding a number and a string gives text such as "2:".', 'A template literal would read the same.', 'Writing a labelled output line.'),
      N(18, 'Tries every possible neighbour j in increasing order.', 'Walking j upwards makes the neighbours come out sorted with no sort call.', 'j runs from 0 to n - 1.', 'Collecting neighbours first and sorting them is the other way.', 'Producing sorted output by scanning candidates in order.'),
      N(19, 'Scans every edge e for i → j.', 'The edge list is unordered, so each check needs a full pass.', 'for … of walks the edges.', 'An index by source vertex would avoid rescanning.', 'A linear search through a list.'),
      N(20, 'Checks whether e goes from i to j.', 'Only outgoing edges of i belong in i\'s list.', 'Compares both ends of the directed edge.', 'Checking only e[0] === i would add j once per edge of i.', 'Matching a directed edge.'),
      N(21, 'Adds " j" to the list line.', 'j is an out-neighbour of i; the space goes before it, so no trailing space appears.', 'String concatenation.', 'Collecting j values and joining once is equivalent.', 'Appending items to a separated line.'),
      N(25, 'Prints i\'s list line.', 'A vertex with no neighbours prints just "i:", with nothing after the colon.', 'push adds the finished string.', 'Trimming afterwards would also remove a trailing space.', 'Writing one output line.'),
      N(27, 'Returns all 2n lines.', 'The matrix lines come first, then the list lines, as required.', 'lines holds n + n strings.', 'Returning two separate arrays would change the output format.', 'The end of an output builder.'),
    ],
    complexity: { time: 'O(n² · m)', space: 'O(n²)', reason: 'Both passes check all n² (i, j) pairs and scan all m edges for each; the printed matrix alone takes n² characters.' },
  },
  optimal: {
    name: 'Fill both structures in one pass over the edges',
    idea: 'Start an n × n matrix of zeros and n empty lists. Read each edge once: set its matrix cell to 1 and append the target to the source\'s list. Then print the matrix rows, and print each list after sorting it, since edges may arrive in any order.',
    watch: ['matrix', 'adj', 'i', 'u', 'v', 'lines'],
    listing: `function solve({ n, edges }) {
  const matrix = [];
  for (let i = 0; i < n; i++) {
    matrix.push(new Array(n).fill(0));
  }
  const adj = [];
  for (let i = 0; i < n; i++) {
    adj.push([]);
  }
  for (const [u, v] of edges) {
    matrix[u][v] = 1;
    adj[u].push(v);
  }
  const lines = [];
  for (let i = 0; i < n; i++) {
    lines.push(matrix[i].join(' '));
  }
  for (let i = 0; i < n; i++) {
    adj[i].sort((a, b) => a - b);
    lines.push([i + ':', ...adj[i]].join(' '));
  }
  return lines;
}`,
    notes: [
      header,
      N(2, 'Starts the matrix as an empty list of rows.', 'The matrix needs one row per source vertex.', 'Rows are added by the loop below.', 'new Array(n).fill(new Array(n)) would share one row between all, a classic bug.', 'Allocating a 2D table.'),
      N(3, 'Creates one row per vertex i.', 'Every vertex needs its own row, even with no edges.', 'i runs from 0 to n - 1.', 'Array.from with a factory does the same in one line.', 'Allocating a 2D table row by row.'),
      N(4, 'Adds a fresh row of n zeros.', 'Zero means "no edge"; only real edges turn cells into 1.', 'new Array(n).fill(0) makes a separate array each pass.', 'Filling with false would need converting when printed.', 'Allocating an empty adjacency matrix.'),
      N(6, 'Starts the adjacency lists, adj.', 'Each vertex needs a list of the vertices its edges point to.', 'An array of lists, filled below.', 'A Map from vertex to list works but an array indexed by id is simpler.', 'Allocating an adjacency list.'),
      N(7, 'Creates one list per vertex i.', 'Vertices without outgoing edges still need an (empty) list to print.', 'i runs from 0 to n - 1.', 'Creating lists lazily would miss vertices with no edges.', 'Allocating an adjacency list.'),
      N(8, 'Adds an empty list for vertex i.', 'Each vertex\'s out-neighbours will be appended here.', 'push adds a new empty array.', 'Sharing one array between vertices would mix their neighbours.', 'Allocating an adjacency list.'),
      N(10, 'Reads each directed edge once, as u → v.', 'Every edge appears in both representations, so one pass fills both.', 'Destructures the pair into u (from) and v (to).', 'Two separate passes over the edges would also work.', 'Building graph structures from an edge list.'),
      N(11, 'Sets matrix cell (u, v) to 1.', 'The matrix answers "is there an edge u → v?" in O(1) later.', 'Row u, column v; the reverse cell stays 0 because edges are directed.', 'Also setting matrix[v][u] would make it undirected.', 'Recording an edge in an adjacency matrix.'),
      N(12, 'Appends v to u\'s list.', 'The list holds exactly the vertices u points to.', 'push adds v at the end, in input order for now.', 'Inserting in sorted position costs O(degree) per edge.', 'Recording an edge in an adjacency list.'),
      N(14, 'Starts the output lines, empty.', 'n matrix lines go first, then n list lines.', 'An empty array of strings.', 'Printing directly cannot be compared as a result.', 'Collecting printed output as data.'),
      N(15, 'Takes each matrix row i in order.', 'The matrix is printed row by row, row 0 first.', 'i runs from 0 to n - 1.', 'matrix.map(...) would build the same lines.', 'Printing a table.'),
      N(16, 'Prints row i with single spaces between numbers.', 'The format forbids a trailing space.', 'join(\' \') puts spaces only between items.', 'Concatenating "x " per item leaves a trailing space.', 'Formatting a row of numbers.'),
      N(18, 'Takes each vertex i for its list line.', 'Lists come after the matrix, one line per vertex.', 'i runs from 0 to n - 1.', 'Reading neighbours from the matrix row would also give sorted lists.', 'Printing an adjacency list.'),
      N(19, 'Sorts i\'s neighbours into increasing order.', 'Edges arrive in any order, but the output wants neighbours ascending.', 'sort with a - b compares numbers by value, not as text.', 'The default sort would put 10 before 9.', 'Normalising list order before printing.'),
      N(20, 'Prints "i:" followed by the sorted neighbours.', 'An empty list gives just "i:", with no trailing space.', 'Spreads the list after the label and joins with single spaces.', 'Building the string with a loop is longer.', 'Formatting a labelled list.'),
      N(22, 'Returns all 2n lines.', 'Matrix first, lists second, as required.', 'lines holds n + n strings.', 'Returning the structures themselves would skip the required format.', 'The end of an output builder.'),
    ],
    complexity: { time: 'O(n² + m log n)', space: 'O(n² + m)', reason: 'Creating and printing the n × n matrix costs n², each edge is handled once, and sorting a list of d neighbours costs d log d ≤ d log n. The matrix takes n² cells and the lists m entries.' },
  },
  teaching: {
    statement: 'A simple directed graph has n vertices, 0 to n - 1, and a list of edges [from, to] (no self-loops, no edge twice). Produce its two standard representations as text. First the adjacency matrix: n lines, line i holding n numbers separated by single spaces, where the j-th is 1 if there is an edge from i to j and 0 otherwise. Then the adjacency lists: n more lines, line i being "i:" followed by the vertices i has edges to, in increasing order, each preceded by one space. No line has a trailing space.',
    inputFormat: 'n: the number of vertices. edges: one directed edge per line, "from to" (may be empty).',
    outputFormat: 'The 2n output lines, matrix first, then lists; the playground separates the lines with " | ".',
    intuition: 'Both representations are just the edge list reorganised. The matrix is indexed by (from, to), the list by from. Reading each edge once and dropping it into both places is all the work needed; only the printed order of each list must be fixed by sorting.',
    bruteForce: 'For every cell (i, j), scan the edges for i → j; then for every i and every j in order, scan again to build sorted lists. O(n² · m).',
    optimal: 'One pass over the edges fills the matrix and the lists; print the matrix rows and the sorted lists. O(n² + m log n), and the n² is unavoidable because the matrix itself has n² entries to print.',
    edgeCases: ['n = 1: the matrix is a single "0" and the list line is "0:".', 'No edges: an all-zero matrix and every list line is just "i:".', 'Edges given out of order: the lists must still be ascending.', 'Edge i → j does not imply j → i: the matrix need not be symmetric.'],
    mistakes: ['Treating the graph as undirected and filling both matrix[u][v] and matrix[v][u].', 'Leaving a trailing space, e.g. "2: " for an empty list or "0 1 " at the end of a row.', 'Creating the matrix with fill(new Array(n)), so every row is the same array.', 'Sorting the lists with the default sort, which orders numbers as text.'],
    hints: ['Which index of the matrix does an edge [u, v] set?', 'In what order do the edges arrive, and what order do the lists need?'],
    interview: 'Ask whether the graph is directed and whether duplicate edges or self-loops can appear. Explain the trade-off: the matrix gives O(1) edge lookup but O(n²) memory; lists use O(n + m) and are better for sparse graphs. Building both is one pass over the edges.',
  },
  examples: [
    { name: 'Edges out of order', raw: { n: '4', edges: '3 1\n0 3\n3 0\n1 2\n0 1' }, why: 'Vertex 3\'s edges arrive as 1 then 0, so its list must be sorted to "3: 0 1"; vertex 2 has no edges and prints just "2:".' },
    { name: 'A single vertex', raw: { n: '1', edges: '' }, why: 'The smallest graph: the matrix is "0" and the list line is "0:".' },
    { name: 'Both directions', raw: { n: '3', edges: '2 0\n0 2' }, why: 'Two separate directed edges 0 → 2 and 2 → 0; vertex 1 has no edges at all.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const pairs: Edge[] = [];
    for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) if (u !== v) pairs.push([u, v]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] ?? [0, 0];
      pairs[i] = pairs[j] ?? [0, 0];
      pairs[j] = t;
    }
    const m = randInt(rand, 0, Math.min(MAX_M, pairs.length));
    return { n: S(n), edges: pairs.slice(0, m).map(([u, v]) => `${S(u)} ${S(v)}`).join('\n') };
  },
});
