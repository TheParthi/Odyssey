import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly conversions: Array<[number, number, number]>;
  readonly queries: Array<[number, number]>;
}

const MAX_CONV = 5;
const MAX_Q = 6;
const MAX_F = 1_000_000_000;
const P = 1_000_000_007n;

const header = solveNote(
  'returns, for every query [a, b], how many units of b equal one unit of a, as p · q⁻¹ modulo 1,000,000,007',
  'conversions (each [source, target, factor]: one source equals factor targets) and queries (each [a, b])',
  'A plain function with two small helpers (safe modular multiply and fast power); no class is needed.',
  'Currency and unit converters, recipe scaling, and any "exchange rate" network that forms a tree.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.conversions.length + 1;
  const nums = Array.isArray(v['num']) ? (v['num'] as unknown[]) : [];
  const queue = Array.isArray(v['queue']) ? (v['queue'] as unknown[]) : [];
  const h = num(v['h']);
  const acc = num(v['acc']);
  const exp = num(v['exp']);
  const head = h !== null && h < queue.length ? num(queue[h]) : null;
  const w = num(v['v']);
  const power = acc !== null && exp !== null;
  return {
    kind: 'graph',
    n,
    edges: input.conversions.map(([s, t, f]) => ({ u: s, v: t, w: f })),
    directed: true,
    current: head,
    settled: nums.flatMap((x, k) => (typeof x === 'number' && x !== 0 ? [k] : [])),
    frontier: power ? [`acc = ${S(acc)}`, `exp = ${S(exp)}`] : queue.slice(h === null ? 0 : h + 1).map((x) => `unit ${S(x)}`),
    frontierLabel: power ? 'fast power (computing an inverse)' : 'units waiting in the BFS queue',
    dist: Array.from({ length: n }, (_, k) => {
      const x = nums[k];
      return typeof x === 'number' && x !== 0 ? x : null;
    }),
    edge: head !== null && w !== null ? [head, w] : null,
    treeEdges: [],
  };
}

/** Notes for lines 2–21, the same in both listings (modulus, safe multiply, adjacency, fast power). */
const common = [
  N(2, 'Names the modulus M = 1,000,000,007.', 'Exact ratios grow far past what a number can hold, so the problem asks for them modulo this prime.', 'A plain constant; it is prime, which makes inverses exist.', 'BigInt arithmetic would be exact too, but slower and not what the answer format wants.', 'Any counting or ratio problem whose answers are reported "mod 1e9 + 7".'),
  N(3, 'Defines mul, a multiply-then-mod that never loses digits.', 'Two values below M multiply to about 10¹⁸, beyond the 2⁵³ that JavaScript numbers hold exactly.', 'Splits b into its high and low 16-bit halves, so every partial product stays below 2⁴⁷.', 'BigInt would avoid the split at the cost of speed and of values the picture cannot show.', 'Modular arithmetic in languages without 64-bit (or 128-bit) integers.'),
  N(4, 'Works out the number of units, n.', 'The conversions form a tree, and a tree on n nodes has n - 1 links.', 'One more than the number of conversions.', 'Taking the largest unit number + 1 gives the same value here.', 'Sizing arrays for a tree given as an edge list.'),
  N(5, 'Creates an empty neighbour list for every unit.', 'The search must follow conversions both forward and backward.', 'Array.from with a function makes n separate arrays.', 'A matrix of ratios would cost n² space.', 'Building adjacency lists.'),
  N(6, 'Walks the conversions in the order typed.', 'Each one is a link that can be used both ways.', 'Destructuring names source s, target t and factor f.', 'Typed order only changes the visiting order, never the answers.', 'Loading a weighted, directed relation.'),
  N(7, 'Records the forward move s → t: multiply the amount by f.', 'One s equals f of t, so a count of s turns into f times as many t.', 'Stores [t, up = f, down = 1]: the ratio as a fraction.', 'Storing a decimal ratio would lose exactness at once.', 'Weighted edges that carry a multiplier.'),
  N(8, 'Records the backward move t → s: divide the amount by f.', 'Going against a conversion divides, so the fraction\'s denominator grows instead.', 'Stores [s, up = 1, down = f].', 'Computing an inverse of f here would cost a fast power per edge; keeping a denominator defers that to one per query.', 'Edges whose reverse carries the inverse weight.'),
  N(10, 'Declares acc, the running result of power.', 'Declared outside power so its value shows in every step of the trace.', 'power resets it on each call; nothing else writes it.', 'A local let inside power is the usual style and works the same.', 'Shared scratch variables for a non-recursive helper.'),
  N(11, 'Declares base, the power of x being squared.', 'Declared outside power so its value shows in every step of the trace.', 'power sets it from its argument on each call.', 'A parameter changed in place is the usual style.', 'Shared scratch variables for a non-recursive helper.'),
  N(12, 'Declares exp, the exponent bits still to handle.', 'Declared outside power so its value shows in every step of the trace.', 'power sets it from its argument on each call.', 'A parameter changed in place is the usual style.', 'Shared scratch variables for a non-recursive helper.'),
  N(13, 'Defines power, x to the e, modulo M, by repeated squaring.', 'The inverse of x modulo a prime M is x to the power M - 2 (Fermat\'s little theorem).', 'Squares the base and halves the exponent each round: about 30 rounds for exp near 10⁹.', 'The extended Euclidean algorithm finds inverses too, in a similar number of steps.', 'Modular inverses and fast exponentiation.'),
  N(14, 'Resets the result acc to 1.', 'Anything to the power 0 is 1; bits of exp multiply into it.', 'Overwrites whatever the previous call left in acc.', 'Starting at base would count one bit twice.', 'The accumulator of fast exponentiation.'),
  N(15, 'Copies the number x into base.', 'base is squared round by round: x, x², x⁴, x⁸ and so on.', 'A plain assignment from the argument.', 'Squaring x itself would destroy the argument.', 'Setting up binary exponentiation.'),
  N(16, 'Copies the exponent e into exp.', 'exp loses one bit per round until it reaches 0.', 'A plain assignment from the argument.', 'Using e directly works too.', 'Setting up binary exponentiation.'),
  N(17, 'Repeats while exponent bits remain.', 'Each round handles the lowest bit of exp.', 'Stops when exp reaches 0.', 'A loop over a fixed 30 bits would also work for this modulus.', 'Binary exponentiation loops.'),
  N(18, 'Multiplies the current power of base into acc when the lowest bit of exp is 1.', 'Only set bits of the exponent contribute their power of base.', 'exp % 2 === 1 tests the bit; mul keeps the product exact; otherwise acc stays as it is.', 'An if block does the same in more lines; exp & 1 would break above 2³¹.', 'The heart of binary exponentiation.'),
  N(19, 'Squares base and drops the lowest bit of exp, together.', 'Bit k of the exponent stands for base to the 2ᵏ, so the next bit needs the next square.', 'One destructuring assignment updates both; Math.floor halves exp safely for big numbers.', 'Two separate lines are more usual; exp >> 1 fails above 2³¹.', 'Repeated squaring.'),
  N(21, 'Returns base to the original exp, modulo M.', 'All set bits have been multiplied in.', 'Returns the accumulated value acc.', 'Nothing else is needed.', 'The end of fast exponentiation.'),
];

function modPow(b: bigint, e: bigint): bigint {
  let r = 1n;
  let x = b % P;
  let k = e;
  while (k > 0n) {
    if (k & 1n) r = (r * x) % P;
    x = (x * x) % P;
    k >>= 1n;
  }
  return r;
}

export const unitConversion = problem<In, number[]>({
  id: 'unit-conversion',
  title: 'Unit Conversion',
  source: restCredit(648, 'Unit Conversion', [tufPage('unit-conversion', 'Unit Conversion')]),
  family: 'graph',
  catalogueIds: ['t0648'],
  fields: [
    { name: 'conversions', label: 'Conversions', hint: `One per line: "source target factor" (one source = factor targets), factor 1 to ${S(MAX_F)}. 1 to ${S(MAX_CONV)} lines; with k lines the units are 0 to k and must all be linked.`, multiline: true },
    { name: 'queries', label: 'Queries', hint: `One per line: "a b" — how many b equal one a? 1 to ${S(MAX_Q)} lines.`, multiline: true },
  ],
  limits: `2–${S(MAX_CONV + 1)} units (so 1–${S(MAX_CONV)} conversions), factors 1–${S(MAX_F)}, 1–${S(MAX_Q)} queries. (The original allows 100,000 units and 100,000 queries; the factors keep their full size so the modular arithmetic is real.)`,
  parse(raw): Parsed<In> {
    const count = (raw['conversions'] ?? '').split('\n').filter((l) => l.trim().length > 0).length;
    if (count === 0) return err('conversions', 'Enter at least one conversion, like "0 1 12".');
    if (count > MAX_CONV) return err('conversions', `${S(count)} conversions is over the limit of ${S(MAX_CONV)}.`);
    const n = count + 1;
    const conv = edgeList(raw['conversions'], 'conversions', n, { weighted: true, maxEdges: MAX_CONV, maxW: MAX_F });
    if (!conv.ok) return conv;
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = (x: number): number => (parent[x] === x ? x : find(parent[x] as number));
    for (const [i, e] of conv.input.entries()) {
      if (e.w < 1) return err('conversions', `Line ${S(i + 1)}: the factor must be at least 1.`);
      if (e.u === e.v) return err('conversions', `Line ${S(i + 1)} converts unit ${S(e.u)} into itself.`);
      const a = find(e.u);
      const b = find(e.v);
      if (a === b) return err('conversions', `Line ${S(i + 1)} links units ${S(e.u)} and ${S(e.v)}, which are already linked; every pair of units must have exactly one conversion route.`);
      parent[a] = b;
    }
    const queries = edgeList(raw['queries'], 'queries', n, { weighted: false, maxEdges: MAX_Q, maxW: 1 });
    if (!queries.ok) return queries;
    if (queries.input.length === 0) return err('queries', 'Enter at least one query, like "0 2".');
    return {
      ok: true,
      input: { conversions: conv.input.map((e) => [e.u, e.v, e.w] as [number, number, number]), queries: queries.input.map((e) => [e.u, e.v] as [number, number]) },
    };
  },
  oracle({ conversions, queries }) {
    return queries.map(([a, b]) => {
      const ratio = new Map<number, [bigint, bigint]>([[a, [1n, 1n]]]);
      const stack = [a];
      while (stack.length > 0) {
        const u = stack.pop() as number;
        const [p, q] = ratio.get(u) as [bigint, bigint];
        for (const [s, t, f] of conversions) {
          if (s === u && !ratio.has(t)) {
            ratio.set(t, [p * BigInt(f), q]);
            stack.push(t);
          } else if (t === u && !ratio.has(s)) {
            ratio.set(s, [p, q * BigInt(f)]);
            stack.push(s);
          }
        }
      }
      const [p, q] = ratio.get(b) as [bigint, bigint];
      return Number(((p % P) * modPow(q, P - 2n)) % P);
    });
  },
  format: (o) => o.join(', '),
  pic,
  brute: {
    name: 'Search the tree again for every query',
    idea: 'For each query start a breadth-first search at unit a, carrying "one a equals num / den of this unit" along each conversion: forward multiplies num by the factor, backward multiplies den. At unit b, turn num / den into num · den⁻¹ mod 1,000,000,007 with a fast-power inverse.',
    watch: ['q', 'num', 'den', 'queue', 'h', 'v', 'answer', 'acc', 'base', 'exp'],
    listing: `function solve({ conversions, queries }) {
  const M = 1000000007;
  const mul = (a, b) => ((a * Math.floor(b / 65536)) % M * 65536 + a * (b % 65536)) % M;
  const n = conversions.length + 1;
  const adj = Array.from({ length: n }, () => []);
  for (const [s, t, f] of conversions) {
    adj[s].push([t, f, 1]);
    adj[t].push([s, 1, f]);
  }
  let acc = 1;
  let base = 0;
  let exp = 0;
  function power(x, e) {
    acc = 1;
    base = x;
    exp = e;
    while (exp > 0) {
      acc = exp % 2 === 1 ? mul(acc, base) : acc;
      [base, exp] = [mul(base, base), Math.floor(exp / 2)];
    }
    return acc;
  }
  const answer = [];
  let num = [];
  let den = [];
  let queue = [];
  let q = 0;
  let h = 0;
  let v = 0;
  let up = 1;
  let down = 1;
  for (q = 0; q < queries.length; q++) {
    num = new Array(n).fill(0);
    den = new Array(n).fill(0);
    num[queries[q][0]] = 1;
    den[queries[q][0]] = 1;
    queue = [queries[q][0]];
    for (h = 0; h < queue.length; h++) {
      for ([v, up, down] of adj[queue[h]]) {
        if (num[v] === 0) {
          num[v] = mul(num[queue[h]], up);
          den[v] = mul(den[queue[h]], down);
          queue.push(v);
        }
      }
    }
    answer.push(mul(num[queries[q][1]], power(den[queries[q][1]], M - 2)));
  }
  return answer;
}`,
    notes: [
      header,
      ...common,
      N(23, 'Starts the list of answers, one per query.', 'The output is a list in query order.', 'An empty array, filled by push.', 'Pre-sizing it would not change anything at this size.', 'Collecting per-query results.'),
      N(24, 'Prepares num, the numerator per unit for the current query.', 'Declared once so every step, even inside power, can show it.', 'Refilled for every query.', 'A const inside the loop would vanish inside power.', 'Scratch arrays of a per-query search.'),
      N(25, 'Prepares den, the denominator per unit.', 'Together num / den says how many of that unit equal one of the query\'s start unit.', 'Refilled for every query.', 'Same reason as num.', 'Scratch arrays of a per-query search.'),
      N(26, 'Prepares queue, the BFS queue.', 'Declared once so every step can show it.', 'Refilled for every query.', 'Same reason as num.', 'Breadth-first search.'),
      N(27, 'Prepares q, the query being answered.', 'Declared once so every step can show it.', 'Driven by the for loop below.', 'for (const [a, b] of queries) would hide the index from power\'s steps.', 'Loop counters of a query loop.'),
      N(28, 'Prepares h, the read position in the queue.', 'Reading by index avoids shift, which is O(n) per call.', 'Driven by the inner for loop.', 'queue.shift() is shorter but slower on long queues.', 'Array-backed queues.'),
      N(29, 'Declares v, the neighbouring unit being looked at.', 'Declared before the loops so every step can show it.', 'The for...of loop below assigns into it by destructuring.', 'for (const [v, up, down] of ...) is the usual style, with v hidden outside the loop.', 'Loop variables shown in a trace.'),
      N(30, 'Declares up, the multiplier for the numerator along that link.', 'Forward conversions multiply the count, so up is the factor there.', 'Assigned by the same destructuring as v.', 'A local const is the usual style.', 'Loop variables shown in a trace.'),
      N(31, 'Declares down, the multiplier for the denominator along that link.', 'Backward conversions divide, so down is the factor there.', 'Assigned by the same destructuring as v.', 'A local const is the usual style.', 'Loop variables shown in a trace.'),
      N(32, 'Answers the queries one by one.', 'This brute force repeats all the work for every query.', 'q runs over every query index.', 'Sharing one search from a fixed unit is the optimal idea.', 'Per-query recomputation.'),
      N(33, 'Clears every numerator to 0, meaning "not reached".', 'A real ratio is never 0 modulo the prime, so 0 is a safe marker.', 'new Array(n).fill(0).', 'A separate visited array would also work.', 'Resetting search state per query.'),
      N(34, 'Clears every denominator.', 'Each query starts a fresh search.', 'new Array(n).fill(0).', 'Same as for num.', 'Resetting search state per query.'),
      N(35, 'Sets the start unit\'s numerator to 1.', 'One a is exactly one a.', 'queries[q][0] is unit a.', 'Nothing else is known yet.', 'The source of a search.'),
      N(36, 'Sets the start unit\'s denominator to 1.', 'The ratio of a to itself is 1 / 1.', 'One assignment into den for unit a.', 'Same as for num.', 'The source of a search.'),
      N(37, 'Puts unit a in the queue.', 'The search spreads outward from it.', 'A one-element array.', 'A depth-first stack would visit the same units in another order.', 'Starting a breadth-first search.'),
      N(38, 'Takes units from the queue in order.', 'Each unit passes its ratio to its neighbours.', 'h walks forward while the queue grows behind it.', 'Stopping at unit b early would save a little work.', 'The main loop of BFS.'),
      N(39, 'Looks at every conversion touching that unit.', 'Each leads to a neighbouring unit and says how to scale the ratio.', 'Gives the neighbour v and the up / down multipliers.', 'Order does not matter: in a tree each unit is reached one way only.', 'Relaxing edges in a search.'),
      N(40, 'Checks whether v is still unreached.', 'In a tree there is one route, so the first ratio found is the only one.', 'num[v] is 0 only for unreached units.', 'A visited array would be clearer but costs another array.', 'Visited checks in BFS.'),
      N(41, 'Scales the numerator for v.', 'Forward conversions multiply the count.', 'mul keeps the product exact modulo M.', 'A plain * would silently lose digits.', 'Carrying a product along a path.'),
      N(42, 'Scales the denominator for v.', 'Backward conversions divide, recorded here instead of an inverse.', 'mul again, with the down multiplier.', 'An inverse per edge would cost a fast power each time.', 'Carrying a fraction along a path.'),
      N(43, 'Queues v so its neighbours get reached too.', 'The ratio has to spread across the whole tree.', 'push to the end of the queue.', 'Recursion would do the same depth-first.', 'Growing a BFS frontier.'),
      N(47, 'Stores num / den at unit b as num · den⁻¹ mod M.', 'That is how many b equal one a, in the required form.', 'power(den, M - 2) is the inverse of den; mul combines them.', 'Dividing as decimals would be inexact.', 'Turning a fraction into a modular answer.'),
      N(49, 'Returns the answers in query order.', 'Every query has been answered.', 'Returns the list.', 'Nothing else is needed.', 'Returning per-query results.'),
    ],
    complexity: { time: 'O(q · (n + log M))', space: 'O(n)', reason: 'Every query repeats a breadth-first search over all n units and one fast-power inverse of about log₂ M ≈ 30 rounds. The lists and scratch arrays take O(n).' },
  },
  optimal: {
    name: 'One search from unit 0, then each query in O(log M)',
    idea: 'Search the tree once from unit 0 and record, for every unit u, one unit 0 = num[u] / den[u] units of u. Then one a = (den[a] / num[a]) units of 0, so one a = num[b] · den[a] / (den[b] · num[a]) units of b: two multiplications and a single modular inverse per query.',
    watch: ['num', 'den', 'queue', 'h', 'v', 'answer', 'q', 'acc', 'base', 'exp'],
    listing: `function solve({ conversions, queries }) {
  const M = 1000000007;
  const mul = (a, b) => ((a * Math.floor(b / 65536)) % M * 65536 + a * (b % 65536)) % M;
  const n = conversions.length + 1;
  const adj = Array.from({ length: n }, () => []);
  for (const [s, t, f] of conversions) {
    adj[s].push([t, f, 1]);
    adj[t].push([s, 1, f]);
  }
  let acc = 1;
  let base = 0;
  let exp = 0;
  function power(x, e) {
    acc = 1;
    base = x;
    exp = e;
    while (exp > 0) {
      acc = exp % 2 === 1 ? mul(acc, base) : acc;
      [base, exp] = [mul(base, base), Math.floor(exp / 2)];
    }
    return acc;
  }
  const num = new Array(n).fill(0);
  const den = new Array(n).fill(0);
  num[0] = 1;
  den[0] = 1;
  const queue = [0];
  const answer = [];
  let h = 0;
  let q = 0;
  let v = 0;
  let up = 1;
  let down = 1;
  for (h = 0; h < queue.length; h++) {
    for ([v, up, down] of adj[queue[h]]) {
      if (num[v] === 0) {
        num[v] = mul(num[queue[h]], up);
        den[v] = mul(den[queue[h]], down);
        queue.push(v);
      }
    }
  }
  for (q = 0; q < queries.length; q++) {
    answer.push(mul(mul(num[queries[q][1]], den[queries[q][0]]), power(mul(den[queries[q][1]], num[queries[q][0]]), M - 2)));
  }
  return answer;
}`,
    notes: [
      header,
      ...common,
      N(23, 'Creates num: for each unit u, the numerator of "one unit 0 = num / den of u".', 'Every query can be answered from these ratios to one shared unit.', 'Filled with 0, the "not reached" marker; a real value is never 0 modulo the prime.', 'Storing a full ratio for every pair of units would cost n² space.', 'Potentials: measuring every node against one reference node.'),
      N(24, 'Creates den, the matching denominators.', 'Backward conversions divide; the division is kept as a denominator.', 'Filled with 0 like num.', 'Taking an inverse at each backward edge would cost a fast power per edge.', 'Keeping a fraction as two modular numbers.'),
      N(25, 'Sets unit 0\'s numerator to 1.', 'One unit 0 is exactly one unit 0.', 'One assignment into num at index 0.', 'Any unit could be the reference; 0 always exists.', 'The source of a search.'),
      N(26, 'Sets unit 0\'s denominator to 1.', 'Its ratio to itself is 1 / 1.', 'One assignment into den at index 0.', 'Same as for num.', 'The source of a search.'),
      N(27, 'Puts unit 0 in the queue.', 'The ratios spread outward from it.', 'A one-element array.', 'A recursive DFS would work as well on a tree.', 'Starting a breadth-first search.'),
      N(29, 'Prepares h, the read position in the queue.', 'Reading by index avoids the O(n) cost of shift.', 'Driven by the for loop below.', 'queue.shift() is shorter but slower on long queues.', 'Array-backed queues.'),
      N(31, 'Declares v, the neighbouring unit being looked at.', 'Declared before the loops so every step can show it.', 'The for...of loop below assigns into it by destructuring.', 'for (const [v, up, down] of ...) is the usual style, with v hidden outside the loop.', 'Loop variables shown in a trace.'),
      N(32, 'Declares up, the multiplier for the numerator along that link.', 'Forward conversions multiply the count, so up is the factor there.', 'Assigned by the same destructuring as v.', 'A local const is the usual style.', 'Loop variables shown in a trace.'),
      N(33, 'Declares down, the multiplier for the denominator along that link.', 'Backward conversions divide, so down is the factor there.', 'Assigned by the same destructuring as v.', 'A local const is the usual style.', 'Loop variables shown in a trace.'),
      N(34, 'Takes units from the queue in order.', 'Each unit passes its ratio to its neighbours.', 'h walks forward while the queue grows behind it.', 'There is only one search, shared by all queries.', 'The main loop of BFS.'),
      N(35, 'Looks at every conversion touching that unit.', 'Each leads to a neighbour and says how to scale the ratio.', 'Gives neighbour v and the up / down multipliers.', 'In a tree each unit is reached one way only, so order does not matter.', 'Relaxing edges in a search.'),
      N(36, 'Checks whether v is still unreached.', 'The first ratio found for a unit is its only one in a tree.', 'num[v] is 0 only for unreached units.', 'A separate visited array would also work.', 'Visited checks in BFS.'),
      N(37, 'Scales the numerator for v.', 'Forward conversions multiply the count of units.', 'mul keeps the product exact modulo M.', 'A plain * would silently lose digits.', 'Carrying a product along a path.'),
      N(38, 'Scales the denominator for v.', 'Backward conversions divide, recorded here.', 'mul again, with the down multiplier.', 'An inverse here would cost a fast power per edge.', 'Carrying a fraction along a path.'),
      N(39, 'Queues v so its neighbours get reached too.', 'The ratios must cover every unit.', 'push to the end of the queue.', 'Recursion would do the same depth-first.', 'Growing a BFS frontier.'),
      N(28, 'Starts the list of answers.', 'One answer per query, in order.', 'An empty array, filled by push.', 'map over queries would do the same in one expression.', 'Collecting per-query results.'),
      N(30, 'Prepares q, the query being answered.', 'Declared once so every step, even inside power, can show it.', 'Driven by the for loop below.', 'for...of would hide the index from power\'s steps.', 'Loop counters of a query loop.'),
      N(43, 'Answers the queries one by one.', 'Each needs only the stored ratios and one inverse.', 'q runs over every query index.', 'Precomputing all inverses of den and num would make each query O(1) after O(n log M) setup.', 'Answering many queries from one precomputation.'),
      N(44, 'Stores num[b] · den[a] · (den[b] · num[a])⁻¹ mod M.', 'One a = den[a] / num[a] units of 0, and one unit 0 = num[b] / den[b] units of b; multiply the two.', 'The inverse is power(x, M - 2) by Fermat\'s little theorem, since M is prime.', 'Dividing as decimals would be inexact; BigInt would be exact but slow.', 'Answering ratio queries through a shared reference.'),
      N(46, 'Returns the answers in query order.', 'Every query has been answered.', 'Returns the list.', 'Nothing else is needed.', 'Returning per-query results.'),
    ],
    complexity: { time: 'O(n + q · log M)', space: 'O(n)', reason: 'One breadth-first search touches every unit and conversion once; each query then needs a few multiplications and one fast-power inverse of about log₂ M ≈ 30 rounds. Two arrays of n ratios are stored.' },
  },
  teaching: {
    statement: 'There are n kinds of unit, numbered 0 to n - 1, and n - 1 conversions. A conversion [s, t, f] says one unit of s equals f units of t. The conversions link every unit to every other in exactly one way (forward or backward). For each query [a, b], find how many units of b equal one unit of a. The answer is a fraction p / q; report it as p · q⁻¹ modulo 1,000,000,007, where q⁻¹ is the modular inverse of q.',
    inputFormat: 'conversions: lines "source target factor". queries: lines "a b". With k conversion lines the units are 0 to k.',
    outputFormat: 'One number per query, in order, each between 0 and 1,000,000,006: the ratio written as p · q⁻¹ mod 1,000,000,007.',
    intuition: 'The conversions form a tree, so there is one route between any two units, and the ratio is the product of factors along it (divided when a conversion is used backward). Measure every unit against unit 0 once; then any a-to-b ratio is the b ratio divided by the a ratio.',
    bruteForce: 'For each query, search the tree from a, carrying num / den, and invert den at b. O(q · (n + log M)): with 100,000 queries and units that is far too slow.',
    optimal: 'One BFS from unit 0 records num[u] / den[u] for every unit; each query is num[b] · den[a] · (den[b] · num[a])⁻¹. O(n + q log M).',
    edgeCases: ['A query with a = b: the answer is 1.', 'Factors near 10⁹: products of two values overflow exact JavaScript numbers, so multiplication must be split (or use BigInt).', 'Asking backward along a conversion: the answer is an inverse, like 500000004 for one half.', 'A single conversion and a single query: the smallest case.'],
    mistakes: ['Multiplying two numbers near 10⁹ with plain * and losing digits.', 'Dividing instead of multiplying by a modular inverse.', 'Getting the direction backwards: one s equals f of t, so going s → t multiplies.', 'Computing an inverse on every backward edge instead of once per query (still right, but slower).'],
    hints: ['Since there is exactly one route between two units, what is the ratio along it?', 'If you knew how each unit compares with unit 0, how would you compare a with b?', 'Modulo a prime M, what is x to the power M - 2 times x?'],
    interview: 'Point out the tree shape, the reference-unit (potential) trick, and why the modulus forces modular inverses (Fermat, since 1e9 + 7 is prime). Mention safe multiplication: 64-bit integers in Java or C++, BigInt or a split multiply in JavaScript. If conversions could form cycles, weighted union-find answers the same queries.',
  },
  examples: [
    { name: 'Simple chain', raw: { conversions: '0 1 3\n1 2 4', queries: '0 2\n2 0\n1 1' }, why: 'One unit 0 = 3 · 4 = 12 units of 2; the reverse is 1/12 as a modular inverse; a unit against itself is 1.' },
    { name: 'Backward conversion', raw: { conversions: '1 0 5\n1 2 7', queries: '0 2\n2 1' }, why: 'Unit 0 is reached backward from unit 1, so one unit 0 = 7/5 units of 2.' },
    { name: 'Huge factors', raw: { conversions: '0 1 1000000000\n1 2 999999999\n2 3 1000000000', queries: '0 3\n3 0\n1 3' }, why: 'Products pass 10¹⁸, so the split multiplication is what keeps the answers exact.' },
    { name: 'Smallest case', raw: { conversions: '0 1 2', queries: '1 0' }, why: 'One conversion, one query: half a unit, written as 500000004.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_CONV + 1);
    const label = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5);
    const lines: string[] = [];
    for (let v = 1; v < n; v++) {
      const u = randInt(rand, 0, v - 1);
      const f = rand() < 0.5 ? randInt(rand, 1, 12) : randInt(rand, 1, MAX_F);
      const [s, t] = rand() < 0.5 ? [label[u], label[v]] : [label[v], label[u]];
      lines.push(`${S(s)} ${S(t)} ${S(f)}`);
    }
    const q = randInt(rand, 1, 3);
    const qs = Array.from({ length: q }, () => `${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, n - 1))}`);
    return { conversions: lines.sort(() => rand() - 0.5).join('\n'), queries: qs.join('\n') };
  },
});
