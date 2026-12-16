import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

type Edge = [number, number, number];
type Query = [number, number];

interface In {
  readonly n: number;
  readonly edges: Edge[];
  readonly queries: Query[];
}

const header = solveNote(
  'returns the length of the shortest road route for every asked pair of cities, or -1 when no route exists',
  'n, edges and queries',
  'A plain function over a distance table keeps the whole computation in view.',
  'Travel-time tables between all towns of a region, asked many times after one build.',
);

const INT = /^\d+$/;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  const fix = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  let dist: Array<number | null> = Array.from({ length: n + 1 }, () => null);
  let current: number | null = null;
  let edge: readonly [number, number] | null = null;
  let settled: number[] = [];
  if (Array.isArray(v['dist'])) {
    dist = (v['dist'] as unknown[]).map(fix);
    current = typeof v['a'] === 'number' ? v['a'] : null;
    if (typeof v['u'] === 'number' && typeof v['v'] === 'number') edge = [v['u'], v['v']];
  } else if (Array.isArray(v['d'])) {
    const rows = v['d'] as unknown[][];
    const i = typeof v['i'] === 'number' && v['i'] <= n ? v['i'] : typeof v['a'] === 'number' ? v['a'] : null;
    if (i !== null) dist = (rows[i] ?? []).map(fix);
    current = i;
    if (typeof v['m'] === 'number' && v['m'] <= n) settled = Array.from({ length: v['m'] - 1 }, (_, x) => x + 1);
    if (i !== null && typeof v['j'] === 'number' && v['j'] <= n) edge = [i, v['j']];
    else if (typeof v['u'] === 'number' && typeof v['v'] === 'number') edge = [v['u'], v['v']];
  }
  dist[0] = null;
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.edges.map(([u, w2, w]) => ({ u, v: w2, w })),
    directed: false,
    current,
    settled,
    frontier: input.queries.map(([a, b]) => `${S(a)}→${S(b)}`),
    frontierLabel: 'queries (city 0 does not exist; cities are numbered from 1)',
    dist,
    edge,
    treeEdges: [],
  };
}

export const shortestRoutesII = problem<In, number[]>({
  id: 'shortest-routes-ii',
  title: 'Shortest Routes II',
  source: restCredit(1111, 'Shortest Routes II', [
    page('TakeUForward practice page: "Shortest Routes II"', 'https://takeuforward.org/practice/dsa/shortest-routes-ii'),
    page('CSES 1672 (a similar task)', 'https://cses.fi/problemset/task/1672', 'related'),
  ]),
  family: 'graph',
  catalogueIds: ['t1111'],
  fields: [
    { name: 'n', label: 'Cities n', hint: 'A whole number from 1 to 6. Cities are numbered 1 to n.' },
    { name: 'edges', label: 'Roads', hint: 'One road per line as "u v w": two cities from 1 to n and a length from 1 to 1000000000. 1 to 10 roads; roads go both ways.', multiline: true },
    { name: 'queries', label: 'Questions', hint: 'One question per line as "a b": two cities from 1 to n. 1 to 5 questions.', multiline: true },
  ],
  limits: '1–6 cities, 1–10 roads of length 1 to 10⁹, 1–5 questions. (The original allows 500 cities, n² roads and 10⁵ questions; a small map keeps the distance table readable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 6);
    if (!n.ok) return n;
    const el = lines(raw['edges']);
    if (el.length === 0) return err('edges', 'Enter at least one road as "u v w".');
    if (el.length > 10) return err('edges', `${S(el.length)} roads is over the limit of 10.`);
    const edges: Edge[] = [];
    for (const [i, l] of el.entries()) {
      const p = l.split(/[\s,]+/);
      if (p.length !== 3 || !p.every((x) => INT.test(x))) return err('edges', `Road line ${S(i + 1)} ("${l}") should be "u v w", three whole numbers.`);
      const [u, v, w] = p.map(Number) as [number, number, number];
      if (u < 1 || u > n.input || v < 1 || v > n.input) return err('edges', `Road line ${S(i + 1)}: cities are numbered 1 to ${S(n.input)}.`);
      if (w < 1 || w > 1_000_000_000) return err('edges', `Road line ${S(i + 1)}: the length must be from 1 to 1000000000.`);
      edges.push([u, v, w]);
    }
    const ql = lines(raw['queries']);
    if (ql.length === 0) return err('queries', 'Enter at least one question as "a b".');
    if (ql.length > 5) return err('queries', `${S(ql.length)} questions is over the limit of 5.`);
    const queries: Query[] = [];
    for (const [i, l] of ql.entries()) {
      const p = l.split(/[\s,]+/);
      if (p.length !== 2 || !p.every((x) => INT.test(x))) return err('queries', `Question line ${S(i + 1)} ("${l}") should be "a b", two whole numbers.`);
      const [a, b] = p.map(Number) as [number, number];
      if (a < 1 || a > n.input || b < 1 || b > n.input) return err('queries', `Question line ${S(i + 1)}: cities are numbered 1 to ${S(n.input)}.`);
      queries.push([a, b]);
    }
    return { ok: true, input: { n: n.input, edges, queries } };
  },
  oracle({ n, edges, queries }) {
    const w = Array.from({ length: n + 1 }, () => Array.from({ length: n + 1 }, () => Number.POSITIVE_INFINITY));
    for (const [u, v, len] of edges) {
      const ru = w[u];
      const rv = w[v];
      if (ru !== undefined && rv !== undefined && len < (ru[v] ?? Number.POSITIVE_INFINITY)) {
        ru[v] = len;
        rv[u] = len;
      }
    }
    return queries.map(([a, b]) => {
      const dist = Array.from({ length: n + 1 }, () => Number.POSITIVE_INFINITY);
      const done = Array.from({ length: n + 1 }, () => false);
      dist[a] = 0;
      for (;;) {
        let x = -1;
        for (let c = 1; c <= n; c++) if (!done[c] && (dist[c] ?? Number.POSITIVE_INFINITY) < Number.POSITIVE_INFINITY && (x === -1 || (dist[c] ?? 0) < (dist[x] ?? 0))) x = c;
        if (x === -1) break;
        done[x] = true;
        for (let y = 1; y <= n; y++) {
          const via = (dist[x] ?? 0) + (w[x]?.[y] ?? Number.POSITIVE_INFINITY);
          if (via < (dist[y] ?? Number.POSITIVE_INFINITY)) dist[y] = via;
        }
      }
      const r = dist[b] ?? Number.POSITIVE_INFINITY;
      return r === Number.POSITIVE_INFINITY ? -1 : r;
    });
  },
  format: (o) => o.join(', '),
  pic: picture,
  brute: {
    name: 'Bellman–Ford from scratch for every question',
    idea: 'For each question (a, b), set the distance to a at 0 and everything else to infinity, then relax every road in both directions n - 1 times. After that every shortest route is known. Repeating this per question costs n · m work each time, which is far too slow for 10⁵ questions.',
    watch: ['out', 'a', 'b', 'dist', 'round', 'u', 'v', 'w'],
    listing: `function solve({ n, edges, queries }) {
  const out = [];
  for (const [a, b] of queries) {
    const dist = new Array(n + 1).fill(Infinity);
    dist[a] = 0;
    for (let round = 1; round < n; round++) {
      for (const [u, v, w] of edges) {
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
        }
        if (dist[v] + w < dist[u]) {
          dist[u] = dist[v] + w;
        }
      }
    }
    if (dist[b] === Infinity) {
      out.push(-1);
    } else {
      out.push(dist[b]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the list of answers, out, empty.', 'One answer is added per question, in the order asked.', 'A plain array that grows with push.', 'Pre-sizing it to the number of questions also works.', 'Collecting one answer per query.'),
      N(3, 'Takes each question: from city a to city b.', 'Every question is answered on its own in this version.', 'Destructuring splits the pair into a and b.', 'Grouping questions by start city would reuse one search for several of them.', 'Answering queries one at a time.'),
      N(4, 'Makes the distance list, dist, all infinity.', 'Infinity means "no route found yet"; any real route is shorter.', 'Slot 0 is unused so city numbers can be used as indices.', 'A huge number like 1e18 works too, but Infinity cannot overflow.', 'Initialising single-source shortest paths.'),
      N(5, 'Sets the distance to the start city a at 0.', 'Getting from a to a needs no road.', 'A plain assignment.', 'Forgetting it leaves every distance infinite.', 'The source of a shortest-path search.'),
      N(6, 'Repeats the relaxation n - 1 times.', 'A shortest route uses at most n - 1 roads, and each round fixes at least one more road of it.', 'round counts from 1 up to n - 1.', 'Stopping early when a round changes nothing is a common speed-up.', 'The rounds of Bellman–Ford.'),
      N(7, 'Takes each road u–v of length w.', 'Every road may shorten a route in this round.', 'Destructuring splits the road into its two cities and its length.', 'An adjacency list gives the same roads grouped by city.', 'Scanning all edges in Bellman–Ford.'),
      N(8, 'Checks whether going to v through u is shorter.', 'A route to u plus this road is a route to v.', 'Infinity + w stays Infinity, so unreached cities never win.', 'Skipping unreached u explicitly says the same thing.', 'Edge relaxation.'),
      N(9, 'Records the shorter distance to v.', 'A better route to v has been found.', 'dist[v] becomes dist[u] + w.', 'Keeping a parent too would let the route itself be printed.', 'Edge relaxation.'),
      N(11, 'Checks whether going to u through v is shorter.', 'Roads go both ways, so the same road is tried in the other direction.', 'Same comparison with the ends swapped.', 'Listing every road twice, once per direction, avoids the second check.', 'Relaxing an undirected edge.'),
      N(12, 'Records the shorter distance to u.', 'A better route to u has been found through v.', 'dist[u] becomes dist[v] + w.', 'Keeping a parent too would let the route be printed.', 'Relaxing an undirected edge.'),
      N(16, 'Checks whether b was never reached.', 'Cities in another part of the map have no route at all.', 'Its distance is still Infinity.', 'Comparing with a huge sentinel works the same.', 'Detecting an unreachable target.'),
      N(17, 'Answers -1 for this question.', 'The problem asks for -1 when no route exists.', 'push appends to out.', 'Leaving Infinity in the answer would not match the expected format.', 'Reporting "no route".'),
      N(19, 'Answers with the shortest distance to b.', 'All rounds are done, so dist[b] is final.', 'push appends to out.', 'Returning early from inside the loop would skip later questions.', 'Reporting a shortest distance.'),
      N(22, 'Returns the answers in the order asked.', 'Every question has been handled.', 'out holds one number per question.', 'Printing each answer as found would suit a stream.', 'The end of a per-query loop.'),
    ],
    complexity: { time: 'O(q · n · m)', space: 'O(n)', reason: 'Each of the q questions runs n - 1 rounds over all m roads; one distance list of n + 1 slots is alive at a time.' },
  },
  optimal: {
    name: 'Floyd–Warshall once, then look up every answer',
    idea: 'Build one table of shortest distances between every pair of cities. Allow cities 1, 2, …, n as stopovers one at a time: a route from i to j through m is d[i][m] + d[m][j]. After all n stopovers the table is final, and each question is one lookup.',
    watch: ['d', 'i', 'u', 'v', 'w', 'm', 'j', 'out', 'a', 'b'],
    listing: `function solve({ n, edges, queries }) {
  const d = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(Infinity));
  for (let i = 1; i <= n; i++) {
    d[i][i] = 0;
  }
  for (const [u, v, w] of edges) {
    if (w < d[u][v]) {
      d[u][v] = w;
      d[v][u] = w;
    }
  }
  for (let m = 1; m <= n; m++) {
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= n; j++) {
        if (d[i][m] + d[m][j] < d[i][j]) {
          d[i][j] = d[i][m] + d[m][j];
        }
      }
    }
  }
  const out = [];
  for (const [a, b] of queries) {
    if (d[a][b] === Infinity) {
      out.push(-1);
    } else {
      out.push(d[a][b]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes the distance table d, every entry infinity.', 'd[i][j] will hold the shortest route from i to j found so far.', 'n + 1 rows of n + 1 slots, so city numbers are indices; row and column 0 are unused.', 'One flat array of (n + 1)² slots is faster but harder to read.', 'All-pairs distance tables.'),
      N(3, 'Visits every city i.', 'Each city needs its distance to itself set.', 'i runs from 1 to n.', 'Setting the diagonal inside the triple loop would repeat the work.', 'Initialising a distance table.'),
      N(4, 'Sets the distance from i to itself to 0.', 'Staying put needs no road, and the queries may ask for a city to itself.', 'The diagonal entry d[i][i].', 'Leaving it at infinity would answer -1 for a == b.', 'Initialising a distance table.'),
      N(6, 'Takes each road u–v of length w.', 'Each road is a direct route between its two cities.', 'Destructuring splits the road into its parts.', 'Reading the roads into an adjacency list first is not needed for this method.', 'Loading edges into a matrix.'),
      N(7, 'Checks whether this road beats what the table already holds.', 'Two cities may be joined by several roads; only the shortest counts.', 'A self-road (u equal to v) never beats the 0 on the diagonal.', 'Writing the road in without a check would let a longer duplicate overwrite a shorter one.', 'Keeping the cheapest of parallel edges.'),
      N(8, 'Records the road\'s length from u to v.', 'It is the best direct route between them so far.', 'A plain assignment into the table.', 'Nothing simpler stores it.', 'Loading edges into a matrix.'),
      N(9, 'Records the same length from v to u.', 'Roads go both ways, so the table is symmetric.', 'The mirrored entry gets the same value.', 'A directed version would skip this line.', 'Undirected edges in a matrix.'),
      N(12, 'Allows city m as a stopover.', 'After pass m, d[i][j] is the shortest route using only cities 1..m in between.', 'm runs from 1 to n; this loop must be the outermost.', 'Putting m inside the i and j loops gives wrong answers.', 'The phase loop of Floyd–Warshall.'),
      N(13, 'Visits every start city i.', 'Every pair (i, j) may gain from the new stopover.', 'i runs from 1 to n.', 'Skipping rows with d[i][m] infinite is a valid speed-up.', 'Updating all pairs.'),
      N(14, 'Visits every end city j.', 'Every pair (i, j) may gain from the new stopover.', 'j runs from 1 to n.', 'Updating only j > i and copying across works because the table is symmetric.', 'Updating all pairs.'),
      N(15, 'Checks whether going through m is shorter than the best route from i to j.', 'A route i → m → j is the two halves joined at m.', 'Infinity plus anything stays Infinity, so missing halves never win.', 'Math.min in one assignment does the same without the branch.', 'Relaxing through an intermediate vertex.'),
      N(16, 'Records the shorter route from i to j through m.', 'A better route between i and j has been found.', 'The two halves are added up.', 'Keeping a "next city" table as well would let routes be printed.', 'Relaxing through an intermediate vertex.'),
      N(21, 'Starts the list of answers, out, empty.', 'One answer is added per question, in the order asked.', 'A plain array that grows with push.', 'queries.map would build it in one line but hide the steps.', 'Collecting one answer per query.'),
      N(22, 'Takes each question: from city a to city b.', 'Every question is now one table lookup.', 'Destructuring splits the pair into a and b.', 'Nothing faster than a lookup is possible.', 'Answering queries from a precomputed table.'),
      N(23, 'Checks whether no route joins a and b.', 'Cities in separate parts of the map stay at infinity.', 'Its entry is still Infinity.', 'Comparing with a huge sentinel works the same.', 'Detecting an unreachable pair.'),
      N(24, 'Answers -1 for this question.', 'The problem asks for -1 when no route exists.', 'push appends to out.', 'Leaving Infinity in the answer would not match the expected format.', 'Reporting "no route".'),
      N(26, 'Answers with the table\'s distance from a to b.', 'The table is final after all stopovers.', 'push appends to out.', 'Recomputing per question is the brute force.', 'Reporting a shortest distance.'),
      N(29, 'Returns the answers in the order asked.', 'Every question has been looked up.', 'out holds one number per question.', 'Printing each answer as found would suit a stream.', 'The end of a query loop.'),
    ],
    complexity: { time: 'O(n³ + m + q)', space: 'O(n²)', reason: 'The three nested loops over cities cost n³; loading the m roads and answering the q questions add one step each. The table holds (n + 1)² distances.' },
  },
  teaching: {
    statement: 'A region has n cities numbered 1 to n and some two-way roads, each with a length. Several roads may join the same two cities. You are asked a list of questions, each naming two cities a and b. For every question, give the length of the shortest route from a to b, or -1 if no route exists. A city to itself is 0.',
    inputFormat: 'n: the number of cities. edges: one road per line as "u v w". queries: one question per line as "a b".',
    outputFormat: 'One number per question, in the order asked: the shortest route length, or -1.',
    intuition: 'With up to 10⁵ questions but only 500 cities, it pays to compute every pair once and then answer each question by lookup. Floyd–Warshall builds that table by letting one more city at a time act as a stopover.',
    bruteForce: 'Run a single-source search (Bellman–Ford here, Dijkstra is faster) for each question: O(q · n · m), far too slow for many questions.',
    optimal: 'Floyd–Warshall builds all n² distances in O(n³); each question is then an O(1) lookup. Use 64-bit sums: a route can add up many lengths of 10⁹.',
    edgeCases: ['A single city (n = 1), with a question from it to itself → 0.', 'Cities in separate parts of the map → -1.', 'Several roads between the same two cities → only the shortest counts.', 'Lengths near 10⁹ → sums exceed 32-bit integers.', 'Only one question.'],
    mistakes: ['Putting the stopover loop m inside the i and j loops: the result is no longer correct.', 'Overwriting a short road with a longer duplicate when loading the roads.', 'Adding to a huge sentinel and overflowing; check for "unreached" before adding, or use a sentinel well below the overflow limit.'],
    hints: ['There are far more questions than cities. Could you answer all possible questions up front?', 'If you know the best routes that may only stop at cities 1..m - 1, how does allowing city m change them?'],
    interview: 'Compare q runs of Dijkstra (O(q · m log n)) with one Floyd–Warshall (O(n³)) and pick by the limits. Explain why the stopover loop is outermost, and mention 64-bit lengths and keeping the shortest of parallel roads.',
  },
  examples: [
    { name: 'Stopover beats the direct road', raw: { n: '4', edges: '1 2 5\n2 3 2\n1 3 9\n3 4 1', queries: '1 4\n4 1\n2 2' }, why: '1 → 2 → 3 (7) beats the direct road of 9, so 1 to 4 is 8 in both directions; a city to itself is 0.' },
    { name: 'Separate parts and a parallel road', raw: { n: '5', edges: '1 2 7\n2 1 3\n4 5 1000000000', queries: '1 2\n1 4\n4 5' }, why: 'The second road 1–2 is shorter (3); cities 1 and 4 are not connected (-1); one long road gives 10⁹.' },
    { name: 'One city', raw: { n: '1', edges: '1 1 4', queries: '1 1' }, why: 'The smallest map: a self-road changes nothing and the answer is 0.' },
    { name: 'Sum past 32 bits', raw: { n: '3', edges: '1 2 1000000000\n2 3 1000000000', queries: '1 3' }, why: 'Two roads of 10⁹ add up to 2 · 10⁹, beyond what a 32-bit integer holds.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const m = randInt(rand, 1, 7);
    const big = rand() < 0.2;
    const edges = Array.from({ length: m }, () => `${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, n))} ${S(big ? randInt(rand, 1, 1_000_000_000) : randInt(rand, 1, 20))}`);
    const q = randInt(rand, 1, 5);
    const queries = Array.from({ length: q }, () => `${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, n))}`);
    return { n: S(n), edges: edges.join('\n'), queries: queries.join('\n') };
  },
});
