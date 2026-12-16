import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly queries: number[];
}

const header = solveNote(
  'returns, for every length n, the pair [number of split calls, deepest call-stack depth] of merge sort\'s splitting step',
  'queries, a list of lengths',
  'A plain function; each length is answered on its own and the pairs are collected in query order.',
  'Reasoning about recursion cost: how many calls a divide-in-half recursion makes and how deep its stack gets.',
);

const MAX_Q = 4;
const MAX_N = 16;

function picture(v: Vars, input: In): Viz {
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]) : [];
  const rows = input.queries.map((n, k): string[] => {
    const r = out[k];
    return [S(n), Array.isArray(r) ? S(r[0]) : '', Array.isArray(r) ? S(r[1]) : ''];
  });
  const st = v['stats'] !== null && typeof v['stats'] === 'object' ? (v['stats'] as { calls?: number; deepest?: number }) : null;
  const len = typeof v['len'] === 'number' ? S(v['len']) : typeof v['n'] === 'number' ? S(v['n']) : '';
  const calls = st !== null ? S(st.calls ?? '') : typeof v['calls'] === 'number' ? S(v['calls']) : '';
  const depth = typeof v['depth'] === 'number' ? S(v['depth']) : '';
  rows.push([len, calls, depth]);
  const done = out.length;
  const tones = rows.map((_, k): Array<'plain' | 'on' | 'done'> => (k === rows.length - 1 ? ['on', 'on', 'on'] : k < done ? ['done', 'done', 'done'] : k === done ? ['on', 'plain', 'plain'] : ['plain', 'plain', 'plain']));
  return gridViz(rows, {
    rowLabels: [...input.queries.map((_, k) => `query ${S(k)}`), 'now'],
    colLabels: ['length', 'calls', 'depth'],
    tones,
    current: [rows.length - 1, 0],
    depsLabel: 'each query with its answer, and the length, call count and depth being worked on',
  });
}

export const countRecursiveMergeCalls = problem<In, number[][]>({
  id: 'count-recursive-merge-calls',
  title: 'Count Recursive Merge Calls',
  source: restCredit(1470, 'Count Recursive Merge Calls', [tufPage('count-recursive-merge-calls', 'Count Recursive Merge Calls')]),
  family: 'recursion',
  catalogueIds: ['t1470'],
  fields: [{ name: 'queries', label: 'Lengths n', hint: `1 to ${S(MAX_Q)} whole numbers from 0 to ${S(MAX_N)}, separated by commas.` }],
  limits: `1–${S(MAX_Q)} queries, each n from 0 to ${S(MAX_N)}, so every split call can be stepped through. The original allows up to 1,000 queries with n up to 100,000 (sum of n at most 5,000,000).`,
  parse(raw): Parsed<In> {
    const q = intList(raw['queries'], 'queries', { min: 1, max: MAX_Q, lo: 0, hi: MAX_N });
    if (!q.ok) return q;
    return { ok: true, input: { queries: q.input } };
  },
  oracle({ queries }) {
    return queries.map((n): number[] => {
      const todo: Array<[number, number]> = [[n, 1]];
      let calls = 0;
      let deep = 0;
      while (todo.length > 0) {
        const [len, d] = todo.pop() ?? [0, 0];
        calls += 1;
        deep = Math.max(deep, d);
        if (len > 1) todo.push([Math.floor(len / 2), d + 1], [len - Math.floor(len / 2), d + 1]);
      }
      return [calls, deep];
    });
  },
  format: (o) => `[${o.map((p) => `[${p.join(', ')}]`).join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Run the recursion and count',
    idea: 'Write split exactly as described: count the call on entry, record its depth, stop at length 0 or 1, otherwise split into the smaller half and then the larger half. The counters hold the answer when the outer call returns.',
    watch: ['n', 'len', 'depth', 'stats', 'out'],
    listing: `function solve({ queries }) {
  const out = [];
  let stats = null;
  for (const n of queries) {
    stats = { calls: 0, deepest: 0 };
    split(n, 1, stats);
    out.push([stats.calls, stats.deepest]);
  }
  return out;
}
function split(len, depth, stats) {
  stats.calls++;
  stats.deepest = Math.max(stats.deepest, depth);
  if (len <= 1) return;
  split(Math.floor(len / 2), depth + 1, stats);
  split(len - Math.floor(len / 2), depth + 1, stats);
}`,
    notes: [
      header,
      N(2, 'Creates out, the list of answer pairs.', 'Each query adds one [calls, depth] pair, in the order the queries arrive.', 'An empty array that grows by one pair per query.', 'Printing each pair at once would lose the single list the caller expects.', 'Answering a batch of independent queries.'),
      N(3, 'Declares stats, the counters shared by every call of one query.', 'Every split call must add to the same counters, so one object is passed down.', 'It starts as null and gets a fresh object for each query.', 'Module-level globals would work but leak state from one query into the next.', 'Accumulating results across a whole recursion tree.'),
      N(4, 'Takes the next length n from the queries.', 'Each query is simulated independently from a fresh start.', 'A for-of loop visits the queries in their given order.', 'An index loop would work the same but reads less directly.', 'Processing each query of a batch in turn.'),
      N(5, 'Resets the counters: no calls yet and depth 0.', 'Counts from an earlier query must not carry over into this one.', 'A new object with calls 0 and deepest 0 replaces the old one.', 'Zeroing the old object\'s fields would do the same job.', 'Starting a fresh measurement per query.'),
      N(6, 'Makes the outer call split(n) at depth 1.', 'The first call is itself counted and sits at depth 1, even for n = 0.', 'Passes the length, the depth 1 and the shared counters.', 'Starting at depth 0 would make every depth one too small.', 'Kicking off a recursion with its starting depth.'),
      N(7, 'Stores this query\'s pair [calls, deepest].', 'The recursion has finished, so both counters are final for this n.', 'Reads the two counters into a new two-number array.', 'Pushing the stats object itself would be overwritten by the next query.', 'Recording a finished query\'s answer.'),
      N(9, 'Returns the list of pairs, one per query.', 'Every query has been simulated, so the list is complete.', 'out holds the pairs in query order.', 'Returning a string would need the caller to parse it again.', 'The end of a batch of queries.'),
      N(11, 'Enters split for a piece of length len at depth depth.', 'This is the splitting step of merge sort, without the merging.', 'Receives the piece length, its stack depth and the shared counters.', 'Passing start and end indices would work, but only the length matters here.', 'Every divide-in-half recursion.'),
      N(12, 'Counts this call.', 'Every call is counted on entry, base cases included.', 'Adds one to stats.calls.', 'Counting only non-base calls would answer a different question.', 'Measuring the size of a recursion tree.'),
      N(13, 'Records the deepest depth seen so far.', 'The answer is the largest number of calls active at one time.', 'Math.max keeps the larger of the old record and this depth.', 'Tracking a live counter up and down would also work.', 'Measuring the height of a recursion tree.'),
      N(14, 'Stops when the piece has 0 or 1 elements.', 'A piece that small is already sorted, so it is not split further.', 'A single comparison with 1; the call simply returns.', 'Stopping only at length 1 would loop forever on length 0.', 'The base case of every halving recursion.'),
      N(15, 'Splits off and handles the smaller half, floor(len / 2).', 'The left part of merge sort takes the rounded-down half.', 'Calls split one level deeper and waits for it to return.', 'Rounding the left half up instead changes which half is bigger, not the counts.', 'The first recursive call of a divide step.'),
      N(16, 'Handles the larger half, len - floor(len / 2).', 'The second part takes everything the first half did not.', 'Calls split one level deeper after the left half has finished.', 'Computing it as Math.ceil(len / 2) gives the same number.', 'The second recursive call of a divide step.'),
    ],
    complexity: { time: 'O(n)', space: 'O(log n)', reason: 'A piece of length n makes 2n - 1 calls (n leaves joined by n - 1 splits); the stack holds at most about log2(n) + 1 calls.' },
  },
  optimal: {
    name: 'Count with a formula, follow the larger half for depth',
    idea: 'The splits form a tree whose leaves are the n single elements, so there are n leaves and n - 1 inner calls: 2n - 1 calls (1 when n is 0 or 1). The deepest path always follows the larger half, so halve-rounding-up until the length is 1 and count the levels.',
    watch: ['n', 'calls', 'depth', 'len', 'out'],
    listing: `function solve({ queries }) {
  const out = [];
  let calls = 0;
  let depth = 0;
  let len = 0;
  for (const n of queries) {
    calls = n <= 1 ? 1 : 2 * n - 1;
    depth = 1;
    len = n;
    while (len > 1) {
      len = len - Math.floor(len / 2);
      depth++;
    }
    out.push([calls, depth]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates out, the list of answer pairs.', 'One [calls, depth] pair is added per query, in query order.', 'An empty array that grows by one pair per query.', 'Building a string directly would mix answering with formatting.', 'Answering a batch of independent queries.'),
      N(3, 'Declares calls, the call count for the current query.', 'It is set by a formula, so no recursion is needed.', 'Starts at 0 and is overwritten for each query.', 'Declaring it inside the loop works too; here it stays visible across steps.', 'Holding a per-query result.'),
      N(4, 'Declares depth, the deepest stack depth for the current query.', 'It is counted by walking down the larger half only.', 'Starts at 0 and is reset to 1 for each query.', 'A logarithm formula could give it, but rounding makes that error-prone.', 'Holding a per-query result.'),
      N(5, 'Declares len, the length of the piece on the deepest path.', 'The walk down the deepest path needs the current piece length.', 'Starts at 0 and is set to n for each query.', 'Reusing n itself would lose the query value for the picture.', 'A cursor for a halving walk.'),
      N(6, 'Takes the next length n from the queries.', 'Every query is answered on its own.', 'A for-of loop over the queries in order.', 'An index loop would do the same with more noise.', 'Processing each query of a batch in turn.'),
      N(7, 'Sets calls to 2n - 1, or 1 when n is 0 or 1.', 'The split tree has n leaves and every inner call has two children, so n - 1 inner calls.', 'One conditional expression: the base case makes exactly one call.', 'Running the recursion gives the same count in O(n) time.', 'Counting nodes of a full binary tree from its leaves.'),
      N(8, 'Starts depth at 1 for the outer call.', 'The first call is at depth 1 even when it stops at once.', 'A plain assignment before the walk down.', 'Starting at 0 and adding 1 at the end works but is easier to get wrong.', 'Counting levels including the top one.'),
      N(9, 'Starts the walk with the whole length n.', 'The deepest path begins at the outer call.', 'Copies n into len.', 'Walking with n itself would change the loop variable.', 'Initialising a halving walk.'),
      N(10, 'Keeps going while the piece can still be split.', 'A piece of length 0 or 1 is a leaf, so the path ends there.', 'Checks len > 1 before each step down.', 'A recursive helper would do the same with a call per level.', 'Walking down one branch of a recursion tree.'),
      N(11, 'Steps into the larger half, len - floor(len / 2).', 'The larger half is never shallower, so it lies on a deepest path.', 'Subtracts the rounded-down half, which keeps the rounded-up half.', 'Taking floor(len / 2) instead could miss a level for odd lengths like 3.', 'Following the worst branch of a halving recursion.'),
      N(12, 'Adds one level to depth.', 'Each step down is one more active call on the stack.', 'Increments depth by one.', 'Counting steps and adding 1 at the end is the same thing.', 'Measuring the height of a recursion tree.'),
      N(14, 'Stores this query\'s pair [calls, depth].', 'Both numbers are final for this length.', 'Pushes a new two-number array.', 'Pushing a shared array would be changed by later queries.', 'Recording a finished query\'s answer.'),
      N(16, 'Returns the list of pairs, one per query.', 'Every query has been answered.', 'out holds the pairs in query order.', 'Printing them instead would not give the caller a value.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Per query the count is one formula and the depth walk halves the length each step, so about log2(n) steps; only a few numbers are kept besides the output.' },
  },
  teaching: {
    statement: 'Merge sort first splits its input: split(length) counts itself, and if the length is 2 or more it calls split on the rounded-down half and then on the rest. The first call split(n) is at depth 1. For each given n, report how many split calls happen in total and the largest number of split calls that are active at the same moment (the deepest depth). Even n = 0 makes one call at depth 1.',
    inputFormat: 'queries: a list of lengths n (whole numbers, 0 or more).',
    outputFormat: 'One pair [total calls, deepest depth] per query, in query order.',
    intuition: 'Every call either stops (length 0 or 1) or makes exactly two calls. The stopping calls are the single elements, so for n ≥ 1 there are n of them and n - 1 splitting calls. The depth is decided by the longest chain of halvings, which always follows the bigger half.',
    bruteForce: 'Run the recursion with a shared counter and a depth record: O(n) calls per query and O(log n) stack.',
    optimal: 'calls = 2n - 1 (or 1 for n ≤ 1); depth = 1 plus the number of times n can be halved-rounding-up before reaching 1. O(log n) per query and no recursion.',
    edgeCases: ['n = 0 → [1, 1]: the outer call still happens and counts.', 'n = 1 → [1, 1]: a single element is a base case.', 'n = 2 → [3, 2]: one split into two single elements.', 'Powers of two: depth is exactly log2(n) + 1; one more than a power of two adds a level.'],
    mistakes: ['Forgetting to count base-case calls, giving n - 1 instead of 2n - 1.', 'Following the smaller half for depth: for n = 3 that gives 2 instead of 3.', 'Starting depth at 0, or treating n = 0 as zero calls.', 'Recursing on huge n in a language with a small stack is fine here (depth is only about 18), but recursing per element would not be.'],
    hints: ['How many calls stop immediately when n ≥ 1? Each of them is one element.', 'Which half of a split is at least as deep as the other one?'],
    interview: 'Draw the split tree for n = 5 and count leaves and inner nodes; that gives 2n - 1 directly. Say why the larger half decides the depth, and note the answer is O(log n) per query, so even 5,000,000 total length is instant.',
  },
  examples: [
    { name: 'Zero, one and three', raw: { queries: '0, 1, 3' }, why: 'Base cases count as a call at depth 1; three elements split unevenly and the larger half goes one level deeper.' },
    { name: 'A power of two', raw: { queries: '4' }, why: 'Both halves are equal: 7 calls and depth 3.' },
    { name: 'One past a power of two', raw: { queries: '5, 8' }, why: 'n = 5 is deeper than n = 4 because its larger half is 3; n = 8 shows a balanced tree.' },
    { name: 'Largest allowed length', raw: { queries: '16, 2' }, why: 'The biggest tree here (31 calls) next to the smallest real split.' },
  ],
  generate(rand) {
    const q = randInt(rand, 1, MAX_Q);
    const big = rand() < 0.3 ? MAX_N : 7;
    return { queries: Array.from({ length: q }, (): number => randInt(rand, 0, big)).join(', ') };
  },
});
