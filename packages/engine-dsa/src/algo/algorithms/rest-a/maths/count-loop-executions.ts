import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Kind = 'A' | 'B' | 'C' | 'D';
type Query = [Kind, number];

interface In {
  readonly queries: Query[];
}

const MAX_Q = 6;
const MAX_N = 10;
const KINDS: ReadonlyArray<Kind> = ['A', 'B', 'C', 'D'];

const header = solveNote(
  'returns, for every query, how many times tick() runs in the loop pattern the query names',
  'queries, a list of [type, n] pairs',
  'A plain function fits: each query is answered on its own and nothing is shared between them.',
  'Counting how often a loop body runs, the first step of every running-time analysis.',
);

function parseQueries(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', 'Enter at least one query as "type n", such as "B 4", one per line or separated by ;.');
  if (lines.length > MAX_Q) return err('queries', `${S(lines.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const queries: Query[] = [];
  for (const [k, line] of lines.entries()) {
    const p = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Query ${S(k + 1)} ("${line}")`;
    if (p.length !== 2) return err('queries', `${at}: write a type letter and n, such as "C 7".`);
    const t = (p[0] ?? '').toUpperCase();
    if (!KINDS.includes(t as Kind)) return err('queries', `${at}: the type must be A, B, C or D.`);
    if (!/^\d+$/.test(p[1] ?? '') || Number(p[1]) > MAX_N) return err('queries', `${at}: n must be a whole number from 0 to ${S(MAX_N)}.`);
    queries.push([t as Kind, Number(p[1])]);
  }
  return { ok: true, input: { queries } };
}

/** One row per query: its type, n and the count once it is known; the query being worked on is lit. */
function table(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const out = Array.isArray(v['out']) ? v['out'] : [];
  const cells = input.queries.map(([t, n], r) => [t, S(n), r < out.length ? S(out[r]) : '']);
  const tones = input.queries.map((_, r) => {
    const tone = r < out.length ? ('done' as const) : r === out.length ? ('on' as const) : ('plain' as const);
    return [tone, tone, tone];
  });
  const cur = out.length < input.queries.length ? ([out.length, 2] as const) : null;
  return gridViz(cells, { tones, colLabels: ['type', 'n', 'ticks'], rowLabels: input.queries.map((_, r) => `query ${S(r)}`), current: cur, depsLabel: 'query being counted' });
}

export const countLoopExecutions = problem<In, number[]>({
  id: 'count-loop-executions',
  title: 'Count Loop Executions',
  source: restCredit(1469, 'Count Loop Executions', [tufPage('count-loop-executions', 'Count Loop Executions')]),
  family: 'math',
  catalogueIds: ['t1469'],
  fields: [
    {
      name: 'queries',
      label: 'Queries',
      hint: `One per line (or separated by ;): a type letter A, B, C or D and a whole number n from 0 to ${S(MAX_N)}, e.g. "D 5". 1 to ${S(MAX_Q)} queries.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_Q)} queries; n from 0 to ${S(MAX_N)}. (The original allows 100,000 queries with n up to 10^9 and answers up to 64 bits; small n keeps every tick of the simulation visible.)`,
  parse: (raw) => parseQueries(raw['queries']),
  oracle({ queries }) {
    return queries.map(([t, n]) => {
      const doublings = Array.from({ length: 31 }, (_, k): number => k).filter((k) => 2 ** k <= n).length;
      if (t === 'A') return n;
      if (t === 'B') return Array.from({ length: n }, (_, k): number => k + 1).reduce((a, b) => a + b, 0);
      if (t === 'C') return doublings;
      return n * doublings;
    });
  },
  format: (o) => o.map(S).join(', '),
  pic: table,
  brute: {
    name: 'Run every loop and count the ticks',
    idea: 'Write each pattern out as real loops and add one to a counter wherever tick() would run. The answer is right by construction, but the work equals the answer itself: n²/2 ticks for type B is far too many when n reaches 10^9.',
    watch: ['out', 'type', 'n', 'ticks', 'i', 'j'],
    listing: `function solve({ queries }) {
  const out = [];
  for (const [type, n] of queries) {
    let ticks = 0;
    if (type === 'A') {
      for (let i = 1; i <= n; i++) {
        ticks++;
      }
    } else if (type === 'B') {
      for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= i; j++) {
          ticks++;
        }
      }
    } else if (type === 'C') {
      let i = 1;
      while (i <= n) {
        ticks++;
        i = 2 * i;
      }
    } else {
      for (let i = 1; i <= n; i++) {
        let j = 1;
        while (j <= n) {
          ticks++;
          j = 2 * j;
        }
      }
    }
    out.push(ticks);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates out, the list of answers, one per query.', 'Every query needs its own count reported in input order.', 'An empty array that grows by one push per query.', 'Writing into a preallocated array by index works just as well.', 'Collecting one answer per query.'),
      N(3, 'Takes the next query, its type letter and its n.', 'Each query is simulated separately from the others.', 'Array destructuring pulls the two parts of the pair apart.', 'Indexing q[0] and q[1] reads the same values less clearly.', 'Walking a list of independent queries.'),
      N(4, 'Resets the tick counter to zero for this query.', 'Counts from an earlier query must not leak into this one.', 'ticks is declared inside the loop, so each query gets a fresh one.', 'One counter outside the loop would need an explicit reset line.', 'Counting events with a fresh counter.'),
      N(5, 'Checks whether this is pattern A, a single loop.', 'Each pattern has its own loop shape to simulate.', 'Compares the letter with A.', 'A table of functions keyed by letter avoids the if chain.', 'Dispatching on a type tag.'),
      N(6, 'Runs i from 1 to n, the single loop of pattern A.', 'This is the loop whose body calls tick().', 'Inclusive bounds, so it runs n times; none when n is 0.', 'Counting from 0 to n - 1 gives the same number of passes.', 'Simulating a simple counted loop.'),
      N(7, 'Counts one tick for this pass.', 'tick() would run exactly once here.', 'ticks grows by one.', 'Collecting the values of i would cost memory for nothing.', 'Counting loop-body executions.'),
      N(9, 'Takes the branch for pattern B, the triangle of nested loops.', 'Pattern B has an inner loop that depends on the outer index.', 'The previous test failed, so the letter is compared with B.', 'Merging B into A with an extra flag would blur both loops.', 'Dispatching on a type tag.'),
      N(10, 'Runs the outer index i from 1 to n.', 'For each i the inner loop runs i times.', 'Inclusive bounds; nothing happens when n is 0.', 'Starting at 0 would add an extra empty pass and change nothing.', 'Simulating nested loops.'),
      N(11, 'Runs the inner index j from 1 up to the current i.', 'The inner loop is shorter for small i and longer for large i.', 'j stops after i passes, so the total is 1 + 2 + ... + n.', 'Running j to n instead would describe a full square, not a triangle.', 'Triangular nested loops.'),
      N(12, 'Counts one tick for this inner pass.', 'tick() sits inside the inner loop.', 'ticks grows by one.', 'Adding i once per outer pass would already be the faster idea.', 'Counting loop-body executions.'),
      N(15, 'Takes the branch for pattern C, the doubling loop.', 'Pattern C grows its index by doubling, not by adding one.', 'The earlier tests failed, so the letter is compared with C.', 'A lookup table of loop shapes would also select this.', 'Dispatching on a type tag.'),
      N(16, 'Starts the doubling index i at 1.', 'The loop in pattern C begins at 1, as the pattern says.', 'A plain let, because i is changed inside the loop.', 'Starting at 0 would loop forever, since doubling 0 stays 0.', 'Initialising a geometric loop.'),
      N(17, 'Keeps looping while i is still at most n.', 'The pattern stops as soon as the doubled index passes n.', 'Compares i with n before every pass.', 'A for loop with i *= 2 is the same loop in one line.', 'Loops whose index grows geometrically.'),
      N(18, 'Counts one tick for this pass.', 'tick() runs once per pass of the doubling loop.', 'ticks grows by one.', 'Recording i as well would show the powers of two visited.', 'Counting loop-body executions.'),
      N(19, 'Doubles i, as pattern C does after each tick.', 'Doubling is why this loop is short: about log₂ n passes.', 'i becomes 2 * i.', 'Shifting left by one bit gives the same value for small numbers.', 'Logarithmic loops: halving or doubling.'),
      N(22, 'Runs the outer index i from 1 to n for pattern D.', 'Pattern D repeats a full doubling loop once per outer pass.', 'Inclusive bounds; the outer index itself is not used inside.', 'Counting the inner loop once and multiplying is the faster idea.', 'A linear loop around a logarithmic one.'),
      N(23, 'Starts the inner doubling index j at 1.', 'Every outer pass restarts the inner loop from 1.', 'j is declared inside the outer loop, so it resets each pass.', 'Declaring j outside would carry its value into the next pass.', 'Resetting an inner loop.'),
      N(24, 'Keeps the inner loop going while j is at most n.', 'The inner loop stops when the doubled j passes n.', 'Compared before every inner pass.', 'Comparing with i instead of n would describe a different pattern.', 'Loops whose index grows geometrically.'),
      N(25, 'Counts one tick for this inner pass.', 'tick() sits inside the inner doubling loop.', 'ticks grows by one.', 'Nothing simpler while simulating; the formula skips this entirely.', 'Counting loop-body executions.'),
      N(26, 'Doubles j for the next inner pass.', 'This is what makes the inner loop logarithmic.', 'j becomes 2 * j.', 'j <<= 1 is the same for values that fit in 32 bits.', 'Logarithmic loops: halving or doubling.'),
      N(30, 'Stores this query\'s tick count as its answer.', 'The simulation for this query is finished.', 'Pushes ticks onto out, keeping the input order.', 'Printing it at once would mix output with work.', 'Collecting one answer per query.'),
      N(32, 'Returns the counts for all queries.', 'Each position matches the query at the same position.', 'out holds one number per query.', 'Returning a joined string would push formatting into the logic.', 'Answering a batch of queries.'),
    ],
    complexity: { time: 'O(Q · n²)', space: 'O(Q)', reason: 'The simulation does one step per tick, and pattern B alone has n(n + 1)/2 ticks; only the answers are stored.' },
  },
  optimal: {
    name: 'Count with formulas',
    idea: 'Each pattern has a closed form. A runs n times. B runs 1 + 2 + ... + n = n(n + 1)/2 times. C runs once for each power of two from 1 up to n, which is the number of binary digits of n (0 when n is 0). D repeats C\'s loop n times, so it is n times that digit count.',
    watch: ['out', 'type', 'n', 'bits'],
    listing: `function solve({ queries }) {
  const out = [];
  for (const [type, n] of queries) {
    const bits = n === 0 ? 0 : n.toString(2).length;
    if (type === 'A') {
      out.push(n);
    } else if (type === 'B') {
      out.push(n * (n + 1) / 2);
    } else if (type === 'C') {
      out.push(bits);
    } else {
      out.push(n * bits);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates out, the list of answers, one per query.', 'Every query gets its own count in input order.', 'An empty array that grows by one push per query.', 'A preallocated array filled by index works equally well.', 'Collecting one answer per query.'),
      N(3, 'Takes the next query, its type letter and its n.', 'Each query is answered on its own, in constant time.', 'Array destructuring splits the pair into type and n.', 'Reading q[0] and q[1] gives the same values less readably.', 'Walking a list of independent queries.'),
      N(4, 'Works out how many passes the doubling loop makes: the number of binary digits of n.', 'i takes the values 1, 2, 4, ... up to n, one per binary digit of n.', 'n.toString(2) writes n in binary; its length is the digit count; n = 0 has no passes at all.', 'Math.floor(Math.log2(n)) + 1 is the same in theory but risks rounding on exact powers of two.', 'Counting the steps of any halving or doubling loop.'),
      N(5, 'Checks for pattern A, the single loop.', 'Each pattern has its own formula.', 'Compares the letter with A.', 'An object of formulas keyed by letter would replace the chain.', 'Dispatching on a type tag.'),
      N(6, 'Answers n for pattern A.', 'A loop from 1 to n inclusive runs exactly n times.', 'Pushes n itself; it is 0 when n is 0.', 'Simulating would take n steps to find the same number.', 'Counting a simple loop.'),
      N(7, 'Takes the branch for pattern B, the triangle.', 'Pattern B adds up an inner loop of length 1, 2, ..., n.', 'Compares the letter with B after A failed.', 'Combining branches with a flag would hide the formulas.', 'Dispatching on a type tag.'),
      N(8, 'Answers n(n + 1)/2 for pattern B.', '1 + 2 + ... + n pairs up into n(n + 1)/2, Gauss\'s sum.', 'One product of consecutive numbers is always even, so the division is exact.', 'With n up to 10^9 the product needs 64-bit integers (or BigInt in JavaScript).', 'Sums of arithmetic series.'),
      N(9, 'Takes the branch for pattern C, the doubling loop.', 'Pattern C\'s count is exactly the digit count worked out above.', 'Compares the letter with C after A and B failed.', 'Computing bits only here would also work; it is shared with D.', 'Dispatching on a type tag.'),
      N(10, 'Answers the binary digit count for pattern C.', 'Each pass of the doubling loop matches one power of two at most n.', 'Pushes bits, already computed for this n.', 'Simulating the loop costs only log n here, but the formula is the idea.', 'Counting a logarithmic loop.'),
      N(12, 'Answers n times the digit count for pattern D.', 'The inner doubling loop does not depend on the outer index, so every outer pass costs the same.', 'Multiplies n by bits.', 'Summing the inner count n times by a loop gives the same total slowly.', 'Independent nested loops multiply.'),
      N(15, 'Returns the counts for all queries.', 'Each position matches the query at the same position.', 'out holds one number per query.', 'Returning a formatted string would mix output with logic.', 'Answering a batch of queries.'),
    ],
    complexity: { time: 'O(Q · log n)', space: 'O(Q)', reason: 'Each query takes one formula; writing n in binary to count its digits costs about log n, and only the answers are stored.' },
  },
  teaching: {
    statement: 'You are given several queries, each a loop pattern letter and a number n (n can be 0). Pattern A is one loop with i from 1 to n. Pattern B is a loop i from 1 to n with an inner loop j from 1 to i. Pattern C starts i at 1 and, while i is at most n, runs the body and doubles i. Pattern D is a loop i from 1 to n whose body is a pattern-C style loop over j (j from 1, doubling, while j is at most n). Every loop body calls tick() once. For each query, report how many times tick() runs, without actually running the loops when n is huge.',
    inputFormat: 'queries: one per line, a letter A, B, C or D and a whole number n, such as "D 6".',
    outputFormat: 'The tick counts, one per query in input order, separated by commas.',
    intuition: 'Count how many times each loop body runs. A simple loop runs n times. A triangle of loops runs 1 + 2 + ... + n times. A doubling loop visits 1, 2, 4, ... and stops after n, so it runs once per binary digit of n. A loop around an independent inner loop multiplies the two counts.',
    bruteForce: 'Simulate the loops and add one per tick: the work equals the answer, up to about n²/2 for pattern B — impossible for n = 10^9.',
    optimal: 'Use the closed forms n, n(n + 1)/2, the binary length of n, and n times that length: O(log n) per query (O(1) with a bit-length instruction).',
    edgeCases: ['n = 0: no loop body runs, so every pattern gives 0.', 'n = 1: every pattern runs exactly once.', 'n an exact power of two: the doubling loop includes i = n itself (inclusive bound).', 'Large n: n(n + 1)/2 and n times the digit count need 64-bit integers.'],
    mistakes: ['Using floor(log₂ n) without the +1, which misses the pass at i = 1.', 'Computing log₂ with floating point and getting 2.9999 for an exact power of two.', 'Treating pattern D\'s inner bound as i instead of n.', 'Forgetting that n = 0 makes the doubling loop run zero times, not once.'],
    hints: ['Write down which values i takes in the doubling loop for n = 10. How many are there?', 'Does pattern D\'s inner loop depend on the outer index at all?', 'For pattern B, add the inner lengths: 1 + 2 + ... + n.'],
    interview: 'Present it as loop analysis: list the index values each loop visits, count them, and multiply for independent nested loops. Point out the off-by-one in the logarithm and the overflow risk of n(n + 1)/2 before writing code.',
  },
  examples: [
    { name: 'All four patterns', raw: { queries: 'A 5\nB 4\nC 8\nD 5' }, why: 'A gives 5; B gives 1 + 2 + 3 + 4 = 10; C visits 1, 2, 4, 8 for 4 ticks; D repeats 1, 2, 4 five times for 15.' },
    { name: 'n = 0 everywhere', raw: { queries: 'A 0\nB 0\nC 0\nD 0' }, why: 'With n = 0 no loop condition is ever true, so every count is 0.' },
    { name: 'Tiny and odd sizes', raw: { queries: 'C 1\nD 1\nC 7\nB 1' }, why: 'n = 1 runs every pattern once; C with n = 7 visits 1, 2, 4 for 3 ticks.' },
  ],
  generate(rand) {
    const q = randInt(rand, 1, rand() < 0.3 ? 2 : MAX_Q);
    const lines = Array.from({ length: q }, (): string => {
      const t = KINDS[randInt(rand, 0, 3)] ?? 'A';
      const n = rand() < 0.15 ? 0 : randInt(rand, 1, t === 'B' || t === 'D' ? (rand() < 0.6 ? 5 : MAX_N) : MAX_N);
      return `${t} ${S(n)}`;
    });
    return { queries: lines.join('\n') };
  },
});
