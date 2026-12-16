import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Kind = 'LINEAR' | 'QUADRATIC' | 'CUBIC' | 'NLOGN' | 'EXPONENTIAL' | 'FACTORIAL';
type Query = [Kind, number];

interface In {
  readonly queries: Query[];
}

const MAX_Q = 4;
const MAX_B = 50;
const CAP = 1_000_000_000;
const KINDS: ReadonlyArray<Kind> = ['LINEAR', 'QUADRATIC', 'CUBIC', 'NLOGN', 'EXPONENTIAL', 'FACTORIAL'];

const header = solveNote(
  'returns, for every query, the largest n whose cost under the named growth rate stays within the budget, or -1',
  'queries, a list of [type, budget] pairs',
  'A plain function fits: each query is answered on its own, and the cost rule is a helper function.',
  'Sizing questions: how large an input can an O(n²) or O(2ⁿ) algorithm handle in a fixed number of steps?',
);

function parseQueries(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', 'Enter at least one query as "TYPE budget", such as "CUBIC 30", one per line or separated by ;.');
  if (lines.length > MAX_Q) return err('queries', `${S(lines.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const queries: Query[] = [];
  for (const [k, line] of lines.entries()) {
    const p = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Query ${S(k + 1)} ("${line}")`;
    if (p.length !== 2) return err('queries', `${at}: write a type and a budget, such as "NLOGN 20".`);
    const t = (p[0] ?? '').toUpperCase();
    if (!KINDS.includes(t as Kind)) return err('queries', `${at}: the type must be one of ${KINDS.join(', ')}.`);
    if (!/^\d+$/.test(p[1] ?? '') || Number(p[1]) > MAX_B) return err('queries', `${at}: the budget must be a whole number from 0 to ${S(MAX_B)}.`);
    queries.push([t as Kind, Number(p[1])]);
  }
  return { ok: true, input: { queries } };
}

/** One row per query: type, budget, the n being tried and the answer once known. */
function table(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const out = Array.isArray(v['out']) ? v['out'] : [];
  const trying = typeof v['mid'] === 'number' ? v['mid'] : typeof v['n'] === 'number' ? v['n'] : null;
  const cells = input.queries.map(([t, b], r) => [t, S(b), r === out.length && trying !== null ? S(trying) : '', r < out.length ? S(out[r]) : '']);
  const tones = input.queries.map((_, r) => {
    const tone = r < out.length ? ('done' as const) : r === out.length ? ('on' as const) : ('plain' as const);
    return [tone, tone, tone, tone];
  });
  const cur = out.length < input.queries.length ? ([out.length, 2] as const) : null;
  return gridViz(cells, { tones, colLabels: ['type', 'budget', 'n tried', 'largest n'], rowLabels: input.queries.map((_, r) => `query ${S(r)}`), current: cur, depsLabel: 'query being answered' });
}

/** The answer by direct formulas (a different method from both listings). */
function direct(t: Kind, b: number): number {
  if (t === 'LINEAR') return Math.min(b, CAP);
  if (t === 'QUADRATIC' || t === 'CUBIC') {
    const p = t === 'QUADRATIC' ? 2 : 3;
    let r = Math.floor(b ** (1 / p));
    while ((r + 1) ** p <= b) r++;
    while (r > 0 && r ** p > b) r--;
    return r;
  }
  if (t === 'EXPONENTIAL') return b < 1 ? -1 : b.toString(2).length - 1;
  if (t === 'FACTORIAL') {
    const facts: number[] = [1];
    for (let k = 1; k <= 20; k++) facts.push((facts[k - 1] ?? 1) * k);
    return facts.filter((f) => f <= b).length - 1;
  }
  let best = 1;
  for (let k = 1; k <= 31; k++) {
    const m = Math.min(2 ** k, Math.floor(b / k), CAP);
    if (m >= 2 ** (k - 1) + 1) best = Math.max(best, m);
  }
  return best;
}

export const maximumInputWithinAnOperationBudget = problem<In, number[]>({
  id: 'maximum-input-within-an-operation-budget',
  title: 'Maximum Input Within an Operation Budget',
  source: restCredit(1468, 'Maximum Input Within an Operation Budget', [tufPage('maximum-input-within-an-operation-budget', 'Maximum Input Within an Operation Budget')]),
  family: 'search-sort',
  catalogueIds: ['t1468'],
  fields: [
    {
      name: 'queries',
      label: 'Queries',
      hint: `One per line (or separated by ;): a type (LINEAR, QUADRATIC, CUBIC, NLOGN, EXPONENTIAL or FACTORIAL) and a budget from 0 to ${S(MAX_B)}, e.g. "FACTORIAL 30". 1 to ${S(MAX_Q)} queries.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_Q)} queries; budgets 0–${S(MAX_B)}. (The original allows 10,000 queries with budgets up to 10^18 and answers capped at 10^9; small budgets keep every tried n visible.)`,
  parse: (raw) => parseQueries(raw['queries']),
  oracle: ({ queries }) => queries.map(([t, b]) => direct(t, b)),
  format: (o) => o.map(S).join(', '),
  pic: table,
  brute: {
    name: 'Try n = 0, 1, 2, ... until the cost is too high',
    idea: 'Every cost rule grows as n grows, so walk n upward from 0 and stop at the first n that costs more than the budget; the n before it is the answer (or -1 if n = 0 already costs too much). Simple, but LINEAR with a budget of 10^18 would walk a billion steps.',
    watch: ['out', 'type', 'budget', 'n', 'best', 'c', 'f', 'k'],
    listing: `function solve({ queries }) {
  const out = [];
  for (const [type, budget] of queries) {
    let n = 0;
    let best = -1;
    let c = cost(type, n);
    while (c <= budget && n <= 1000000000) {
      best = n;
      n++;
      c = cost(type, n);
    }
    out.push(best);
  }
  return out;
}
function cost(type, n) {
  if (type === 'LINEAR') return n;
  if (type === 'QUADRATIC') return n * n;
  if (type === 'CUBIC') return n * n * n;
  if (type === 'NLOGN') return n <= 1 ? 0 : n * Math.ceil(Math.log2(n));
  if (type === 'EXPONENTIAL') return 2 ** n;
  let f = 1;
  for (let k = 2; k <= n; k++) {
    f = f * k;
  }
  return f;
}`,
    notes: [
      header,
      N(2, 'Creates out, one answer per query.', 'Each query needs its own largest n reported in input order.', 'An empty array that grows by one push per query.', 'Filling a preallocated array by index would work the same.', 'Collecting one answer per query.'),
      N(3, 'Takes the next query: its growth type and its budget.', 'Queries are independent, so each is solved from scratch.', 'Destructuring splits the pair into type and budget.', 'Reading q[0] and q[1] gives the same values less readably.', 'Walking a list of independent queries.'),
      N(4, 'Starts the candidate n at 0, the smallest allowed input.', 'The search runs upward from the smallest size.', 'A let, because n grows inside the loop.', 'Starting at 1 would miss answers of 0 (CUBIC with budget 0).', 'Linear search from the bottom.'),
      N(5, 'Sets best to -1, meaning no n fits yet.', 'If even n = 0 is too costly, -1 is the required answer.', 'best is only raised when an n is proven to fit.', 'Returning n - 1 after the loop gives the same, but best says it plainly.', 'A sentinel for "none found".'),
      N(6, 'Computes the cost of n = 0 under this query\'s rule.', 'The loop condition compares this cost with the budget.', 'Calls cost once before the loop; the loop refreshes c after each step.', 'Calling cost inside the while condition would recount it for the trace.', 'Priming a loop variable before the test.'),
      N(7, 'Keeps going while the current n still fits and stays under the cap of 10^9.', 'Costs only grow with n, so the first n that does not fit ends the search.', 'Checks c against the budget, and n against the cap the problem sets.', 'Without the cap, LINEAR with a huge budget would run past 10^9.', 'Searching upward on a monotone condition.'),
      N(8, 'Records n as the largest fitting size so far.', 'This n has just been checked to fit.', 'best takes the value of n.', 'Keeping only n and subtracting one at the end is equivalent.', 'Remembering the last success.'),
      N(9, 'Moves to the next candidate size.', 'The next n might still fit.', 'n grows by one, to the next size.', 'Doubling n first and then searching is the step towards binary search.', 'Linear scanning.'),
      N(10, 'Computes the cost of the new n.', 'The loop condition needs it on the next check.', 'Calls cost with the same type and the new n.', 'Updating the cost incrementally (times n for factorial) is faster but harder to read.', 'Refreshing a loop variable.'),
      N(12, 'Stores this query\'s answer.', 'The scan stopped at the first n that does not fit.', 'Pushes best, which is -1 if nothing fit.', 'Printing it straight away would mix output with work.', 'Collecting one answer per query.'),
      N(14, 'Returns the answers for all queries.', 'Each position matches the query at the same position.', 'out holds one number per query.', 'A formatted string would push output concerns into the logic.', 'Answering a batch of queries.'),
      N(16, 'Declares cost, the number of operations of size n under a growth type.', 'Both the scan and the loop check need the same rule.', 'Takes the type name and the size n.', 'A table of small functions keyed by type would do the same.', 'Factoring a rule out into a helper.'),
      N(17, 'LINEAR: the cost is n itself.', 'A linear algorithm does about n operations.', 'Returns n when the type matches.', 'Writing a separate function per type is longer.', 'Dispatching on a type tag.'),
      N(18, 'QUADRATIC: the cost is n squared.', 'Two nested loops over n do about n² operations.', 'Returns n * n when the type matches.', 'n ** 2 is the same value.', 'Dispatching on a type tag.'),
      N(19, 'CUBIC: the cost is n cubed.', 'Three nested loops over n do about n³ operations.', 'Returns n * n * n when the type matches.', 'n ** 3 is the same value.', 'Dispatching on a type tag.'),
      N(20, 'NLOGN: the cost is n times the ceiling of log₂ n, and 0 for n of 0 or 1.', 'The problem defines this rule with the ceiling, not the plain logarithm.', 'Math.log2 then Math.ceil; for n ≤ 1 the ceiling is 0, so the cost is 0.', 'An integer loop counting doublings avoids floating point entirely.', 'Dispatching on a type tag.'),
      N(21, 'EXPONENTIAL: the cost is 2 to the power n.', 'Trying every subset of n items does about 2ⁿ operations.', 'Returns 2 ** n when the type matches.', 'A left shift 1 << n overflows past n = 30 in JavaScript.', 'Dispatching on a type tag.'),
      N(22, 'FACTORIAL: starts the product f at 1, which is 0! and 1!.', 'Every other type has returned already, so this one is factorial.', 'f will be multiplied by 2, 3, ..., n.', 'Recursion n * (n - 1)! is the textbook form but adds call depth.', 'Building a product step by step.'),
      N(23, 'Runs k from 2 to n.', 'n! is 1 times 2 times ... times n.', 'Nothing runs when n is 0 or 1, leaving f at 1.', 'Starting at 1 multiplies by 1 once more and changes nothing.', 'Accumulating a product.'),
      N(24, 'Multiplies f by k.', 'After this pass f is k!.', 'f becomes f * k.', 'f *= k is the same assignment.', 'Accumulating a product.'),
      N(26, 'Returns n factorial as the cost.', 'The loop has multiplied every factor from 2 to n.', 'f now holds the value n!.', 'Stopping early once f passes the budget saves work; the optimal version does that.', 'Returning an accumulated product.'),
    ],
    complexity: { time: 'O(Q · A · L)', space: 'O(Q)', reason: 'For each query the scan tries every n up to the answer A, and each cost evaluation takes up to L = n steps for factorial; LINEAR alone can need a billion tries.' },
  },
  optimal: {
    name: 'Binary search on n with a budget-aware cost check',
    idea: 'Because every cost rule grows with n, "n fits" is true up to some point and false after it, which is exactly what binary search needs. Search n between 0 and min(10^9, budget + 1): from n = 2 on every rule costs at least n, so nothing bigger can fit. The check for factorial stops multiplying as soon as the product passes the budget.',
    watch: ['out', 'type', 'budget', 'lo', 'hi', 'best', 'mid', 'ok', 'n', 'f', 'k', 'bits'],
    listing: `function solve({ queries }) {
  const out = [];
  for (const [type, budget] of queries) {
    let lo = 0;
    let hi = Math.min(1000000000, budget + 1);
    let best = -1;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const ok = fits(type, mid, budget);
      if (ok) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    out.push(best);
  }
  return out;
}
function fits(type, n, budget) {
  if (type === 'LINEAR') return n <= budget;
  if (type === 'QUADRATIC') return n * n <= budget;
  if (type === 'CUBIC') return n * n * n <= budget;
  if (type === 'EXPONENTIAL') return 2 ** n <= budget;
  if (type === 'NLOGN') return n * ceilLog2(n) <= budget;
  let f = 1;
  for (let k = 2; k <= n; k++) {
    f = f * k;
    if (f > budget) return false;
  }
  return f <= budget;
}
function ceilLog2(n) {
  let bits = 0;
  while (2 ** bits < n) {
    bits++;
  }
  return bits;
}`,
    notes: [
      header,
      N(2, 'Creates out, one answer per query.', 'Each query\'s largest n is reported in input order.', 'An empty array that grows by one push per query.', 'A preallocated array filled by index works equally well.', 'Collecting one answer per query.'),
      N(3, 'Takes the next query: its growth type and its budget.', 'Each query gets its own binary search.', 'Destructuring splits the pair into type and budget.', 'q[0] and q[1] read the same values less clearly.', 'Walking a list of independent queries.'),
      N(4, 'Sets the low end of the search to 0, the smallest size.', 'The answer, if any, is at least 0.', 'lo only moves up, past sizes known to fit.', 'Starting at 1 would never test n = 0, which can be the answer.', 'Binary search bounds.'),
      N(5, 'Sets the high end to budget + 1, but never above the cap of 10^9.', 'From n = 2 on every rule costs at least n, so a size above budget + 1 cannot fit.', 'Math.min keeps the problem\'s cap; budget + 1 covers NLOGN, where n = 1 costs 0.', 'Using 10^9 always is correct too, just about 30 halvings instead of a few.', 'Choosing a tight search range.'),
      N(6, 'Sets best to -1, meaning no size fits yet.', 'If even n = 0 fails, -1 is the answer.', 'best is raised only when mid is proven to fit.', 'Returning hi after the loop is the same value, but less obvious.', 'A sentinel for "none found".'),
      N(7, 'Keeps halving while the range lo..hi is not empty.', 'Each pass rules out half of the remaining sizes.', 'Stops when lo passes hi.', 'lo < hi with a different update rule is the other common template.', 'Binary search on the answer.'),
      N(8, 'Picks the middle size, mid.', 'Testing the middle splits the range in half.', 'Floor of the average of lo and hi.', 'lo + Math.floor((hi - lo) / 2) avoids overflow in fixed-width languages.', 'Binary search midpoint.'),
      N(9, 'Asks whether size mid fits in the budget.', 'The answer decides which half to keep.', 'Calls fits with the type, mid and the budget.', 'Computing the full cost and comparing can overflow for factorial and powers.', 'A monotone yes/no test.'),
      N(10, 'Branches on whether mid fits.', 'A fitting mid means the answer is mid or larger.', 'Reads the stored ok.', 'Inlining the call in the condition would run it twice for the trace.', 'Binary search decision.'),
      N(11, 'Records mid as the best size so far.', 'mid fits, and later fitting sizes will be larger.', 'best takes the value of mid.', 'Returning hi at the end gives the same answer without best.', 'Remembering the last success.'),
      N(12, 'Moves the low end past mid.', 'Sizes up to mid are known to fit; look for larger ones.', 'lo becomes mid + 1.', 'lo = mid would loop forever when lo and hi are neighbours.', 'Shrinking the search range.'),
      N(14, 'Moves the high end below mid.', 'mid is too costly, and every larger size costs even more.', 'hi becomes mid - 1.', 'hi = mid would need the lo < hi template to terminate.', 'Shrinking the search range.'),
      N(17, 'Stores this query\'s answer.', 'The search has ended with best as the largest fitting size.', 'Pushes best, -1 if nothing fit.', 'Printing at once would mix output with logic.', 'Collecting one answer per query.'),
      N(19, 'Returns the answers for all queries.', 'Positions match the queries.', 'out holds one number per query.', 'A joined string would push formatting into the logic.', 'Answering a batch of queries.'),
      N(21, 'Declares fits, which says whether size n costs at most the budget.', 'The search only needs a yes or no, never the exact cost.', 'Takes the type, the size and the budget.', 'Returning the cost and comparing outside cannot stop early for factorial.', 'A feasibility check for binary search.'),
      N(22, 'LINEAR: n fits when n is at most the budget.', 'The cost of a linear algorithm is n.', 'Compares n with the budget.', 'The answer is simply min(budget, cap); the search finds it anyway.', 'Dispatching on a type tag.'),
      N(23, 'QUADRATIC: n fits when n squared is at most the budget.', 'The cost of a quadratic algorithm is n².', 'Compares n * n with the budget.', 'With budgets up to 10^18, compare n with budget / n to dodge overflow.', 'Dispatching on a type tag.'),
      N(24, 'CUBIC: n fits when n cubed is at most the budget.', 'The cost of a cubic algorithm is n³.', 'Compares n * n * n with the budget.', 'A cube-root formula needs care with rounding; the search does not.', 'Dispatching on a type tag.'),
      N(25, 'EXPONENTIAL: n fits when 2 to the n is at most the budget.', 'The cost of an exponential algorithm is 2ⁿ.', 'Compares 2 ** n with the budget.', 'The bit length of the budget gives it directly; the search is uniform.', 'Dispatching on a type tag.'),
      N(26, 'NLOGN: n fits when n times the ceiling of log₂ n is at most the budget.', 'The rule uses the ceiling of the logarithm, as the problem defines it.', 'Calls ceilLog2 for an exact integer logarithm, then multiplies.', 'Math.ceil(Math.log2(n)) can misround in other languages\' floating point.', 'Dispatching on a type tag.'),
      N(27, 'FACTORIAL: starts the product f at 1, the value of 0! and 1!.', 'All other types have returned, so this is factorial.', 'f is multiplied up towards n!.', 'A precomputed table of factorials works since 20! already passes 10^18.', 'Building a product step by step.'),
      N(28, 'Runs k from 2 to n.', 'n! is 2 times 3 times ... times n.', 'Nothing runs for n of 0 or 1.', 'Starting at 1 multiplies by 1 and changes nothing.', 'Accumulating a product.'),
      N(29, 'Multiplies f by k, so f is k!.', 'The product grows towards n!.', 'f becomes f * k.', 'f *= k is the same statement.', 'Accumulating a product.'),
      N(30, 'Stops as soon as the product passes the budget.', 'Once over, it only grows, so n cannot fit; and the product never overflows.', 'Returns false straight away.', 'Finishing the product first can overflow 64 bits for large n.', 'Early exit with a monotone bound.'),
      N(32, 'Returns whether the finished product fits.', 'For n of 0 or 1 the loop never ran, so this is where 0! = 1 is compared with the budget.', 'Compares f with the budget; a budget of 0 gives false.', 'Returning true here would wrongly accept n = 0 with budget 0.', 'Handling the empty-loop case.'),
      N(34, 'Declares ceilLog2, the smallest power p with 2^p at least n.', 'NLOGN needs the ceiling of log₂ n as an exact whole number.', 'Counts doublings instead of using floating point.', 'A bit-length instruction does it in one step in C++ or Java.', 'Exact integer logarithms.'),
      N(35, 'Starts the exponent bits at 0.', '2^0 = 1 already covers n of 0 and 1.', 'bits will rise until 2^bits reaches n.', 'Starting at 1 would give the wrong answer for n = 1.', 'Counting doublings.'),
      N(36, 'Keeps going while 2^bits is still below n.', 'The answer is the first exponent where 2^bits reaches n.', 'Compares a power of two with n.', 'Comparing 1 << bits overflows past 30 bits in JavaScript.', 'Searching for the smallest power above a value.'),
      N(37, 'Raises the exponent by one.', '2^bits was too small to reach n.', 'bits grows by one.', 'Jumping by the bit length of n would be a single step.', 'Counting doublings.'),
      N(39, 'Returns the ceiling of log₂ n.', '2^bits is now the first power of two at least n.', 'bits is that exponent.', 'Returning 2^bits would be the next power of two, a different quantity.', 'Exact integer logarithms.'),
    ],
    complexity: { time: 'O(Q · log B · L)', space: 'O(Q)', reason: 'Each query halves a range of at most min(10^9, B + 1) sizes, and each check costs at most L = O(log n) steps; factorial stops within about 20 multiplications.' },
  },
  teaching: {
    statement: 'Each query names a growth rule and an operation budget B. The rules give the cost of an input of size n: LINEAR n, QUADRATIC n², CUBIC n³, NLOGN n × ⌈log₂ n⌉ (with cost 0 for n = 0 and n = 1), EXPONENTIAL 2ⁿ and FACTORIAL n! (with 0! = 1). For each query, find the largest whole n from 0 up to 10^9 whose cost is at most B, or -1 if even n = 0 costs more than B.',
    inputFormat: 'queries: one per line, a rule name and a budget, such as "NLOGN 20".',
    outputFormat: 'The largest fitting n for each query, in input order, separated by commas (-1 when none fits).',
    intuition: 'Every rule grows as n grows, so "size n fits" is true for small n and false from some point on. That one switch point is the answer, and binary search finds a switch point in a monotone yes/no sequence quickly.',
    bruteForce: 'Try n = 0, 1, 2, ... until the cost passes B: linear in the answer, which is up to 10^9 for LINEAR.',
    optimal: 'Binary search n in [0, min(10^9, B + 1)] with a check that never overflows (factorial stops once past B): O(log B) checks per query.',
    edgeCases: ['B = 0: FACTORIAL and EXPONENTIAL give -1 (0! = 1 and 2⁰ = 1), CUBIC gives 0, NLOGN gives 1 because n = 1 costs 0.', 'NLOGN uses the ceiling: n = 5 costs 5 × 3 = 15, not 5 × 2.32.', 'Huge budgets: LINEAR answers are capped at 10^9.', 'Budgets near 10^18 overflow n² or n! in 64 bits unless the check stops early.'],
    mistakes: ['Returning 0 instead of -1 when even n = 0 does not fit.', 'Using the plain logarithm for NLOGN instead of its ceiling.', 'Computing n! completely before comparing, which overflows.', 'Setting the search range too small (missing n = 1 for NLOGN with B = 0).'],
    hints: ['Is "cost(n) ≤ B" ever true again after it first becomes false?', 'Do you need the exact cost, or only whether it passes B?', 'Can n ever be larger than B + 1?'],
    interview: 'Name the pattern: binary search on the answer over a monotone predicate. Then talk about overflow: compare with division or stop multiplying once past B. Mention that the bound B + 1 keeps the search short.',
  },
  examples: [
    { name: 'Four growth rules', raw: { queries: 'LINEAR 37\nQUADRATIC 50\nCUBIC 9\nNLOGN 30' }, why: 'LINEAR fits 37; 7² = 49 fits 50 but 8² does not; 2³ = 8 fits 9; NLOGN: 8 × 3 = 24 fits 30 but 9 × 4 = 36 does not.' },
    { name: 'Zero budget', raw: { queries: 'FACTORIAL 0\nEXPONENTIAL 0\nNLOGN 0\nCUBIC 0' }, why: '0! = 1 and 2⁰ = 1 both exceed 0, so -1; NLOGN fits n = 1 (cost 0); CUBIC fits only n = 0.' },
    { name: 'Fast-growing rules', raw: { queries: 'FACTORIAL 50\nEXPONENTIAL 50\nQUADRATIC 1\nLINEAR 0' }, why: '4! = 24 fits but 5! = 120 does not; 2⁵ = 32 fits but 2⁶ = 64 does not; then two tiny budgets.' },
  ],
  generate(rand) {
    const q = randInt(rand, 1, rand() < 0.3 ? 2 : MAX_Q);
    const lines = Array.from({ length: q }, (): string => {
      const t = KINDS[randInt(rand, 0, KINDS.length - 1)] ?? 'LINEAR';
      const b = rand() < 0.15 ? 0 : randInt(rand, 1, t === 'LINEAR' && rand() < 0.7 ? 20 : MAX_B);
      return `${t} ${S(b)}`;
    });
    return { queries: lines.join('\n') };
  },
});
