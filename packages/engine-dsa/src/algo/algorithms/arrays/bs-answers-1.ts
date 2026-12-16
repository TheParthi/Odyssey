import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Binary search on answers, part 1 (Odyssey Sheet positions 141–146): the floor square root,
 * the exact Nth root, the smallest divisor under a limit, Koko's eating speed, the earliest day
 * for M bouquets and the least ship capacity. Each brute version tries every candidate answer
 * in order; each optimal version binary-searches the range of answers, because the yes/no test
 * "does this candidate work?" flips only once across the range.
 *
 * Pictures: during the search the array drawn is the line of candidate answers, with lo, mid,
 * hi and ans marked; while one candidate is being checked, the input list is drawn instead.
 */

const S = String;
type Vars = Array<[string, unknown]>;

/** The candidate answers from..to as cells; marks and the window are given as candidate values. */
function candViz(from: number, to: number, o: { marks?: Record<string, number | undefined>; lo?: number; hi?: number; hot?: number | undefined } = {}): Viz {
  const values: number[] = [];
  for (let v = from; v <= to; v++) values.push(v);
  const marks: Record<string, number> = {};
  for (const [k, v] of Object.entries(o.marks ?? {})) if (v !== undefined && v >= from && v <= to) marks[k] = v - from;
  const lo = o.lo;
  const hi = o.hi;
  const range: [number, number] | null =
    lo !== undefined && hi !== undefined && lo <= hi && hi >= from && lo <= to ? [Math.max(lo, from) - from, Math.min(hi, to) - from] : null;
  const hot = o.hot;
  return arrayViz(values, { marks, range, highlight: hot !== undefined && hot >= from && hot <= to ? [hot - from] : [] });
}

const sumOf = (xs: ReadonlyArray<number>): number => xs.reduce((a, b) => a + b, 0);

/** A list plus a count that must be at least the list's length. */
function listAndCount(
  raw: Readonly<Record<string, string>>,
  listField: string,
  list: { max: number; hi: number },
  countField: string,
  countHi: number,
  tooSmall: string,
): Parsed<{ list: number[]; count: number }> {
  const xs = intList(raw[listField], listField, { min: 1, max: list.max, lo: 1, hi: list.hi });
  if (!xs.ok) return xs;
  const c = intValue(raw[countField], countField, 1, countHi);
  if (!c.ok) return c;
  if (c.input < xs.input.length) return err(countField, `${S(c.input)} is less than the ${S(xs.input.length)} values given; ${tooSmall}`);
  return { ok: true, input: { list: xs.input, count: c.input } };
}

// ─────────────────────────────────────────────────────────────────────────────
// 141. Find square root of a number
// ─────────────────────────────────────────────────────────────────────────────

export interface SqrtIn {
  readonly n: number;
}

const sqrtBrute: Approach<SqrtIn, number> = {
  key: 'brute',
  name: 'Try 1, 2, 3, … until the square is too big',
  idea: 'Walk up the whole numbers from 1; every one whose square is at most n is a root that fits, and the first one whose square is too big ends the walk. Correct, but it takes about √n steps where a search on the answer takes about log n.',
  listing: `function solve({ n }) {
  let ans = 0;
  for (let i = 1; i <= n; i++) {
    if (i * i <= n) {
      ans = i;
    } else {
      break;
    }
  }
  return ans;
}`,
  syntaxLines: [6, 8, 9, 11],
  notes: [
    N(1, 'Declares solve, which returns the square root of n rounded down.', 'The playground and the tests call solve with the parsed number n.', 'n arrives inside an object and is destructured by name.', 'This version counts upwards; the optimal one halves a range of candidates.', 'A first, obviously correct answer to check a faster one against.'),
    N(2, 'Starts the answer at 0, the root of the smallest allowed n.', 'When n is 0 the loop never runs, and 0 is the right answer.', 'Each candidate that fits overwrites it with a larger root.', 'Starting at 0 means n = 0 needs no special case of its own.', 'Keeping the best candidate that passed a test so far.'),
    N(3, 'Tries the candidate roots 1, 2, 3 and so on, in order.', 'The answer is a whole number, so trying them one by one cannot miss it.', 'i starts at 1 and the loop stops at n at the latest.', 'The bound i <= n is loose; the break on line 7 usually stops far sooner.', 'Linear search over a range of possible answers.'),
    N(4, 'Checks whether i squared is still at most n.', 'A root that fits must square to n or less.', 'i * i is compared with n using whole numbers only.', 'Math.sqrt would answer at once but hides the idea and can round wrongly.', 'Checking one candidate answer against the rule it must meet.'),
    N(5, 'Records i as the largest root that fits so far.', 'Candidates rise, so the latest one that fits is the best one yet.', 'A plain assignment replaces the smaller root held before.', 'Returning here would be wrong: a larger i may still fit.', 'Remembering the last candidate that passed.'),
    N(7, 'Stops the loop at the first i whose square is too big.', 'Squares only grow, so every later i would fail too.', 'break leaves the for loop at once and goes on to the return.', 'Without the break the loop would run on to n for nothing.', 'Stopping a scan as soon as a monotone test starts failing.'),
    N(10, 'Returns the largest root whose square is at most n.', 'Every candidate up to the first failure has been tried.', 'ans is 0 for n = 0 and at least 1 otherwise.', 'Returning i - 1 would also work, but ans states the meaning.', 'The end of a scan that tracks the best answer.'),
  ],
  complexity: { time: 'O(√n)', space: 'O(1)', reason: 'The loop runs once per root that fits plus one more, about √n passes; only i and ans are stored.' },
  run({ n }, t: Tracer) {
    let ans = 0;
    const pic = (i?: number): Viz => candViz(0, n, { marks: { i, ans }, hot: i });
    t.emit('ans', 2, 'ans = 0: zero squared is 0, which is never above n.', pic(), [['ans', ans]]);
    for (let i = 1; ; i++) {
      const go = i <= n;
      t.emit('loop', 3, go ? `i = ${S(i)}: try ${S(i)} as the root.` : `i = ${S(i)} is past n = ${S(n)}: no candidates are left.`, pic(go ? i : undefined), [['i', i], ['ans', ans]]);
      if (!go) break;
      const sq = i * i;
      const fits = sq <= n;
      t.emit('test', 4, fits ? `${S(i)} × ${S(i)} = ${S(sq)} ≤ ${S(n)}: ${S(i)} fits.` : `${S(i)} × ${S(i)} = ${S(sq)} > ${S(n)}: ${S(i)} is too big.`, pic(i), [['i', i], ['ans', ans]]);
      if (fits) {
        ans = i;
        t.emit('take', 5, `ans = ${S(i)}: the largest root that fits so far.`, pic(i), [['i', i], ['ans', ans]]);
      } else {
        t.emit('stop', 7, `Stop: every number above ${S(i)} squares to even more than ${S(n)}.`, pic(i), [['i', i], ['ans', ans]]);
        break;
      }
    }
    t.emit('done', 10, `Return ${S(ans)}: the square root of ${S(n)} rounded down.`, pic(), [['ans', ans]]);
    return ans;
  },
};

export const sqrtFloor: AlgorithmDef<SqrtIn, number> = {
  id: 'sqrt-floor',
  title: 'Find square root of a number',
  source: credit(786, 'Find square root of a number', 141, 'find-square-root-of-a-number'),
  family: 'search-sort',
  catalogueIds: ['t0786'],
  optimalName: 'Binary search on the root',
  approaches: [sqrtBrute],
  fields: [{ name: 'n', label: 'n', hint: 'One whole number from 0 to 40.' }],
  limits: 'n from 0 to 40, so every candidate root fits on screen. (The original allows n up to 2^31 − 1.)',
  parse(raw) {
    const n = intValue(raw['n'], 'n', 0, 40);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  run({ n }, t) {
    let ans = 0;
    let lo = 1;
    let hi = n;
    const pic = (mid?: number): Viz => candViz(0, n, { marks: { lo, mid, hi, ans }, lo, hi, hot: mid });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['ans', ans], ['lo', lo], ['hi', hi]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('ans', 2, 'ans = 0: zero squared is 0, so 0 always fits.', candViz(0, n, { marks: { ans } }), [['ans', ans]]);
    t.emit('lo', 3, 'lo = 1: the smallest root still worth testing.', candViz(0, n, { marks: { lo, ans } }), [['ans', ans], ['lo', lo]]);
    t.emit('hi', 4, n === 0 ? 'hi = 0: below lo, so there is nothing to search.' : `hi = ${S(n)}: no root of ${S(n)} is larger than ${S(n)}.`, pic(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 5, go ? `Roots ${S(lo)} to ${S(hi)} are still possible.` : `lo (${S(lo)}) has passed hi (${S(hi)}): the window is empty.`, pic(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 6, `mid = ${S(mid)}: test the middle candidate.`, pic(mid), vars(mid));
      const sq = mid * mid;
      const fits = sq <= n;
      t.emit('test', 7, fits ? `${S(mid)} × ${S(mid)} = ${S(sq)} ≤ ${S(n)}: ${S(mid)} fits.` : `${S(mid)} × ${S(mid)} = ${S(sq)} > ${S(n)}: ${S(mid)} is too big.`, pic(mid), vars(mid));
      if (fits) {
        ans = mid;
        t.emit('take', 8, `ans = ${S(mid)}: the best root found so far.`, pic(mid), vars(mid));
        lo = mid + 1;
        t.emit('right', 9, `lo = ${S(lo)}: only a larger root could do better.`, pic(), vars());
      } else {
        hi = mid - 1;
        t.emit('left', 11, `hi = ${S(hi)}: ${S(mid)} and everything above it square to more than ${S(n)}.`, pic(), vars());
      }
    }
    t.emit('done', 14, `Return ${S(ans)}: the square root of ${S(n)} rounded down.`, pic(), vars());
    return ans;
  },
  oracle({ n }) {
    // Independent: floating-point square root, then nudged to the exact whole-number answer.
    let r = Math.floor(Math.sqrt(n));
    while (r * r > n) r--;
    while ((r + 1) * (r + 1) <= n) r++;
    return r;
  },
  format: (o) => S(o),
  listing: `function solve({ n }) {
  let ans = 0;
  let lo = 1;
  let hi = n;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (mid * mid <= n) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}`,
  syntaxLines: [10, 12, 13, 15],
  notes: [
    N(1, 'Declares solve, which returns the square root of n rounded down.', 'The playground and the tests call solve with the parsed number n.', 'n arrives inside an object and is destructured by name.', 'A plain function is enough; nothing outlives one call.', 'Integer square roots appear in grid sizing, prime checks and geometry code.'),
    N(2, 'Starts the answer at 0, the root of the smallest allowed n.', 'If no candidate from 1 up fits (n = 0), 0 is the correct answer.', 'Every later answer replaces it only after its square is checked.', 'Starting at 0 means n = 0 needs no special case of its own.', 'Searches that remember the best candidate that passed a test.'),
    N(3, 'Sets the low end of the candidate roots to 1.', '0 is already held in ans, so the search starts just above it.', 'Candidates are the whole numbers from lo to hi, both included.', 'Starting at 0 would also work but tests one useless candidate.', 'Binary search over a range of answers rather than over a list.'),
    N(4, 'Sets the high end of the candidate roots to n itself.', 'For n of 1 or more the root is never larger than n, so the answer is inside.', 'The window [lo, hi] is inclusive at both ends.', 'n / 2 + 1 is a tighter bound, but n keeps the reasoning plain.', 'Picking a safe upper bound before searching on the answer.'),
    N(5, 'Loops while at least one candidate root is left.', 'When lo passes hi every candidate has been ruled in or out.', 'lo === hi still leaves one candidate, so the test is <=.', 'With < the last remaining candidate would be skipped.', 'Every inclusive-window binary search.'),
    N(6, 'Picks the middle candidate of the window.', 'Testing the middle rules out about half the candidates either way.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(7, 'Checks whether mid squared is at most n.', 'Squares grow with the number, so the answer to this test flips only once.', 'mid * mid is compared with n using whole numbers, no floating point.', 'Math.sqrt is shorter but hides the search and can round wrongly for huge n.', 'Monotone yes/no tests, which binary search on answers relies on.'),
    N(8, 'Records mid as the best root found so far.', 'It fits, and any better answer must be larger than it.', 'A plain assignment; later fitting candidates are always larger.', 'Returning here would be wrong: a larger root may still fit.', 'Remembering the last candidate that passed.'),
    N(9, 'Moves the low end of the window above mid.', 'mid is recorded already; only larger roots can improve the answer.', 'lo = mid + 1 shrinks the window by at least one candidate.', 'lo = mid could leave the window unchanged and loop forever.', 'Searching for the largest value that passes a test.'),
    N(11, 'Moves the high end of the window below mid.', 'mid squared is above n, and every larger number squares to even more.', 'hi = mid - 1 drops mid and everything above it.', 'The mirror of line 9; without the - 1 the loop may never end.', 'Discarding candidates that fail a monotone test.'),
    N(14, 'Returns the largest root whose square is at most n.', 'The window is empty, so ans holds the last candidate that fitted.', 'For n = 0 the loop never ran and ans is still 0.', 'Returning hi would also work here, but ans states the meaning.', 'The end of a search that tracks the best answer.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each pass of the while loop halves the window of candidate roots, so about log₂ n passes run; four numbers of state.' },
  teaching: {
    statement: 'Given a whole number n (zero or more), find the largest whole number whose square is not more than n. That is the square root of n rounded down: 36 gives 6 and 28 gives 5.',
    inputFormat: 'One whole number n, 0 or more.',
    outputFormat: 'One whole number: the square root of n rounded down.',
    intuition: 'Squares grow as the number grows, so the question "does r squared fit under n?" is yes for every r up to the answer and no after it. A yes/no answer that flips once is exactly what binary search can find.',
    bruteForce: 'Try r = 1, 2, 3, … and stop at the first whose square is above n; the one before it is the answer. About √n tries.',
    optimal: 'Binary search r over 1..n: when mid squared fits, record mid and look higher; otherwise look lower. About log n tries.',
    edgeCases: ['n = 0: the answer is 0 and the search window is empty from the start.', 'n = 1: the answer is 1.', 'A perfect square such as 36 must return its exact root, not one less.', 'A number just below a square, such as 35, returns the smaller root (5).'],
    mistakes: ['Returning as soon as mid squared fits: a larger root may fit too.', 'Computing mid * mid in a 32-bit type for large n: it overflows; use a 64-bit type or compare mid with n / mid.', 'Using a floating-point square root and trusting it near perfect squares of huge numbers.'],
    hints: ['If 7 squared is too big, can 8 squared fit?', 'Search over possible answers, not over a list: what are the smallest and largest possible roots?'],
    interview: 'Say out loud that the test "r squared at most n" is monotone in r, which is what makes binary search on the answer valid; then handle n = 0 and overflow before writing the loop.',
  },
  examples: [
    { name: 'Not a perfect square', raw: { n: '28' }, why: 'The search goes both ways before settling on 5, since 25 ≤ 28 < 36.' },
    { name: 'Perfect square', raw: { n: '36' }, why: 'The exact root 6 must be returned, not 5.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The smallest input: the window is empty at once and the answer stays 0.' },
    { name: 'One', raw: { n: '1' }, why: 'The window holds the single candidate 1, which fits.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 0, 6) ** 2 : randInt(rand, 0, 40);
    return { n: S(Math.min(n, 40)) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 142. Find Nth root of a number
// ─────────────────────────────────────────────────────────────────────────────

export interface NthRootIn {
  readonly N: number;
  readonly M: number;
}

const nthRootBrute: Approach<NthRootIn, number> = {
  key: 'brute',
  name: 'Raise 1, 2, 3, … to the Nth power in turn',
  idea: 'Try each whole number from 1 upwards: if its Nth power equals M it is the root, and once the power passes M no later number can match. Correct, but it can take up to M tries when N is 1, where a search on the answer takes about log M.',
  listing: `function solve({ N, M }) {
  for (let i = 1; i <= M; i++) {
    const p = i ** N;
    if (p === M) {
      return i;
    }
    if (p > M) {
      break;
    }
  }
  return -1;
}`,
  syntaxLines: [6, 9, 10, 12],
  notes: [
    N(1, 'Declares solve, which returns the whole-number Nth root of M, or -1.', 'The playground and the tests call solve with N and M in one object.', 'Both numbers are destructured by name from the input object.', 'This version counts upwards; the optimal one halves a range of candidates.', 'A first, obviously correct answer to check a faster one against.'),
    N(2, 'Tries the candidate roots 1, 2, 3 and so on, in order.', 'A whole-number root, if there is one, lies between 1 and M.', 'i starts at 1; the break on line 8 usually stops long before M.', 'Counting down from M would find the root too, but would try far more numbers.', 'Linear search over a range of possible answers.'),
    N(3, 'Raises i to the power N.', 'The root r is the number whose Nth power is exactly M.', 'The ** operator computes i to the power N; here it stays far below 2^53.', 'In fixed-width languages the power should stop early once it passes M, to avoid overflow.', 'Checking a candidate by building the value it would produce.'),
    N(4, 'Checks whether the power is exactly M.', 'Only an exact match makes i a whole-number root.', 'Strict equality between two whole numbers.', 'Comparing with a rounded M ** (1 / N) would bring floating-point error in.', 'Exact checks on candidate answers.'),
    N(5, 'Returns i as the Nth root of M.', 'Its Nth power is M, so it is the root, and no other whole number is.', 'return ends the function at once.', 'Continuing the loop would only find powers larger than M.', 'Early exit once the answer is found.'),
    N(7, 'Checks whether the power has gone past M.', 'Powers grow with i, so once one passes M every later one does too.', 'p > M is a plain comparison of two whole numbers.', 'Without this test the loop would run all the way to M for nothing.', 'Spotting the point where a monotone value overshoots its target.'),
    N(8, 'Stops trying candidates.', 'No larger i can have its Nth power equal to M.', 'break leaves the loop and goes on to the return of -1.', 'Returning -1 here directly would work too; break keeps one exit for "not found".', 'Stopping a scan as soon as a monotone test starts failing.'),
    N(11, 'Returns -1: M has no whole-number Nth root.', 'Every candidate that could work has been ruled out.', 'The value -1 is the agreed answer for "no exact root".', 'Throwing an error would force every caller to catch it; -1 is simpler.', 'Signalling "not found" with a value that cannot be a real answer.'),
  ],
  complexity: { time: 'O(M^(1/N))', space: 'O(1)', reason: 'The loop runs once per number up to the root (or just past it), about M^(1/N) passes; only i and p are stored.' },
  run({ N: n, M }, t: Tracer) {
    const pic = (i?: number): Viz => candViz(1, M, { marks: { i }, hot: i });
    for (let i = 1; i <= M; i++) {
      t.emit('loop', 2, `i = ${S(i)}: try ${S(i)} as the root.`, pic(i), [['i', i]]);
      const p = i ** n;
      t.emit('power', 3, `p = ${S(i)}^${S(n)} = ${S(p)}.`, pic(i), [['i', i], ['p', p]]);
      t.emit('test', 4, p === M ? `${S(p)} equals M = ${S(M)}: found the root.` : `${S(p)} is not M = ${S(M)}.`, pic(i), [['i', i], ['p', p]]);
      if (p === M) {
        t.emit('found', 5, `Return ${S(i)}: ${S(i)}^${S(n)} = ${S(M)}.`, pic(i), [['answer', i]]);
        return i;
      }
      t.emit('over?', 7, p > M ? `${S(p)} > ${S(M)}: the powers have passed M.` : `${S(p)} < ${S(M)}: keep going upwards.`, pic(i), [['i', i], ['p', p]]);
      if (p > M) {
        t.emit('stop', 8, `Stop: every number above ${S(i)} gives an even larger power.`, pic(i), [['i', i], ['p', p]]);
        break;
      }
    }
    t.emit('none', 11, `Return -1: ${S(M)} is not a whole number to the power ${S(n)}.`, pic(), [['answer', -1]]);
    return -1;
  },
};

export const nthRoot: AlgorithmDef<NthRootIn, number> = {
  id: 'nth-root',
  title: 'Find Nth root of a number',
  source: credit(185, 'Find Nth root of a number', 142, 'find-nth-root-of-a-number'),
  family: 'search-sort',
  catalogueIds: ['t0185'],
  optimalName: 'Binary search on the root',
  approaches: [nthRootBrute],
  fields: [
    { name: 'N', label: 'N (the power)', hint: 'One whole number from 1 to 6.' },
    { name: 'M', label: 'M (the number)', hint: 'One whole number from 1 to 40.' },
  ],
  limits: 'N from 1 to 6; M from 1 to 40, so every candidate root fits on screen. (The original allows N up to 30 and M up to 10^9.)',
  parse(raw) {
    const n = intValue(raw['N'], 'N', 1, 6);
    if (!n.ok) return n;
    const m = intValue(raw['M'], 'M', 1, 40);
    if (!m.ok) return m;
    return { ok: true, input: { N: n.input, M: m.input } };
  },
  run({ N: n, M }, t) {
    let lo = 1;
    let hi = M;
    const pic = (mid?: number): Viz => candViz(1, M, { marks: { lo, mid, hi }, lo, hi, hot: mid });
    const vars = (mid?: number, p?: number): Vars => {
      const v: Vars = [['lo', lo], ['hi', hi]];
      if (mid !== undefined) v.push(['mid', mid]);
      if (p !== undefined) v.push(['p', p]);
      return v;
    };
    t.emit('lo', 2, 'lo = 1: the smallest possible whole-number root.', candViz(1, M, { marks: { lo } }), [['lo', lo]]);
    t.emit('hi', 3, `hi = ${S(M)}: no root of ${S(M)} can be larger than ${S(M)}.`, pic(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 4, go ? `Roots ${S(lo)} to ${S(hi)} are still possible.` : `lo (${S(lo)}) has passed hi (${S(hi)}): no candidate is left.`, pic(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 5, `mid = ${S(mid)}: test the middle candidate.`, pic(mid), vars(mid));
      const p = mid ** n;
      t.emit('power', 6, `p = ${S(mid)}^${S(n)} = ${S(p)}.`, pic(mid), vars(mid, p));
      t.emit('test', 7, p === M ? `${S(p)} equals M = ${S(M)}: found the root.` : `${S(p)} is not M = ${S(M)}.`, pic(mid), vars(mid, p));
      if (p === M) {
        t.emit('found', 8, `Return ${S(mid)}: ${S(mid)}^${S(n)} = ${S(M)}.`, pic(mid), [['answer', mid]]);
        return mid;
      }
      t.emit('side', 10, p < M ? `${S(p)} < ${S(M)}: the root, if any, is larger than ${S(mid)}.` : `${S(p)} > ${S(M)}: the root, if any, is smaller than ${S(mid)}.`, pic(mid), vars(mid, p));
      if (p < M) {
        lo = mid + 1;
        t.emit('right', 11, `lo = ${S(lo)}: ${S(mid)} and everything below it are too small.`, pic(), vars());
      } else {
        hi = mid - 1;
        t.emit('left', 13, `hi = ${S(hi)}: ${S(mid)} and everything above it are too big.`, pic(), vars());
      }
    }
    t.emit('none', 16, `Return -1: ${S(M)} is not a whole number to the power ${S(n)}.`, pic(), [['answer', -1]]);
    return -1;
  },
  oracle({ N: n, M }) {
    // Independent: a floating-point root, then the whole numbers next to it checked exactly.
    const r = Math.round(M ** (1 / n));
    for (const c of [r - 1, r, r + 1]) if (c >= 1 && c ** n === M) return c;
    return -1;
  },
  format: (o) => S(o),
  listing: `function solve({ N, M }) {
  let lo = 1;
  let hi = M;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const p = mid ** N;
    if (p === M) {
      return mid;
    }
    if (p < M) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return -1;
}`,
  syntaxLines: [9, 12, 14, 15, 17],
  notes: [
    N(1, 'Declares solve, which returns the whole-number Nth root of M, or -1.', 'The playground and the tests call solve with N and M in one object.', 'Both numbers are destructured by name from the input object.', 'A plain function is enough; nothing outlives one call.', 'Exact integer roots appear in number puzzles and in checking perfect powers.'),
    N(2, 'Sets the low end of the candidate roots to 1.', 'M is at least 1, so its root, if any, is at least 1.', 'Candidates are the whole numbers from lo to hi, both included.', 'Starting at 0 would test a candidate that can never work.', 'Binary search over a range of answers rather than over a list.'),
    N(3, 'Sets the high end of the candidate roots to M.', 'For M of 1 or more, the Nth root is never larger than M itself.', 'The window [lo, hi] is inclusive at both ends.', 'A tighter bound is possible, but M is obviously safe.', 'Picking a safe upper bound before searching on the answer.'),
    N(4, 'Loops while at least one candidate root is left.', 'When lo passes hi every candidate has been ruled out.', 'lo === hi still leaves one candidate, so the test is <=.', 'With < the last remaining candidate would be skipped.', 'Every inclusive-window binary search.'),
    N(5, 'Picks the middle candidate of the window.', 'Testing the middle rules out about half the candidates either way.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(6, 'Raises mid to the power N.', 'The root is the number whose Nth power is exactly M.', 'The ** operator computes it; with these limits it stays far below 2^53.', 'With big inputs, multiply step by step and stop once the product passes M, to avoid overflow.', 'Checking a candidate by building the value it would produce.'),
    N(7, 'Checks whether the power is exactly M.', 'Only an exact match makes mid a whole-number root.', 'Strict equality between two whole numbers.', 'Rounding M ** (1 / N) instead would bring floating-point error in.', 'Searches where an exact hit settles the answer at once.'),
    N(8, 'Returns mid as the Nth root of M.', 'Its Nth power is M, and no other whole number has that power.', 'return ends the function at once.', 'Continuing would only shrink the window around the same answer.', 'Early exit once the answer is found.'),
    N(10, 'Asks whether the power is below M.', 'Powers grow with the base, so a power below M means the root is larger.', 'The equal case was handled on line 7, so this splits the rest in two.', 'One comparison decides which half of the candidates to keep.', 'Steering a binary search with a monotone function.'),
    N(11, 'Moves the low end of the window above mid.', 'mid and everything below it give powers smaller than M.', 'lo = mid + 1 shrinks the window by at least one candidate.', 'lo = mid could leave the window unchanged and loop forever.', 'Discarding the lower part of a search range.'),
    N(13, 'Moves the high end of the window below mid.', 'mid and everything above it give powers larger than M.', 'hi = mid - 1 drops mid and everything above it.', 'The mirror of line 11; without the - 1 the loop may never end.', 'Discarding the upper part of a search range.'),
    N(16, 'Returns -1: M has no whole-number Nth root.', 'The window emptied without an exact match.', 'The value -1 is the agreed answer for "no exact root".', 'Returning the rounded-down root instead would answer a different question.', 'Signalling "not found" with a value that cannot be a real answer.'),
  ],
  complexity: { time: 'O(N log M)', space: 'O(1)', reason: 'The window halves each pass, so about log₂ M passes run, and each power costs up to N multiplications.' },
  teaching: {
    statement: 'Given two whole numbers N and M, find the whole number r with r to the power N equal to M exactly. If no whole number does that, answer −1. For example, N = 3 and M = 27 give 3, while N = 4 and M = 69 give −1.',
    inputFormat: 'Two whole numbers: N (the power, 1 or more) and M (the number, 1 or more).',
    outputFormat: 'One whole number: the Nth root of M, or −1 if it is not a whole number.',
    intuition: 'Raising to the power N keeps order: a bigger base gives a bigger power. So testing a candidate tells you which side the root is on, and binary search on the candidates finds it, or proves there is none.',
    bruteForce: 'Try r = 1, 2, 3, … : return r when r^N equals M, stop when r^N passes M and answer −1.',
    optimal: 'Binary search r over 1..M, comparing mid^N with M: equal returns, smaller goes right, larger goes left; an empty window means −1.',
    edgeCases: ['N = 1: every M is its own first root.', 'M = 1: the root is 1 for every N.', 'M with no whole root, such as N = 4, M = 69: the answer is −1.', 'M = 2^N exactly, such as N = 5, M = 32: the root is 2.'],
    mistakes: ['Using Math.round(M ** (1 / N)) alone: floating-point error can give a wrong root for large M.', 'Letting mid^N overflow for big inputs: stop multiplying once the product passes M.', 'Returning the rounded-down root instead of −1 when the root is not exact.'],
    hints: ['If 3^4 is already bigger than M, can 5^4 equal M?', 'What range must the answer lie in, and how can one test cut that range in half?'],
    interview: 'Point out the overflow risk first and write the power helper so it stops once the product passes M; then the search is the same as the square root one with an equality exit.',
  },
  examples: [
    { name: 'Cube root found', raw: { N: '3', M: '27' }, why: 'The search moves left twice and then hits 3 exactly.' },
    { name: 'No whole root', raw: { N: '4', M: '40' }, why: 'Both directions are taken and the window empties: the answer is −1.' },
    { name: 'First power', raw: { N: '1', M: '17' }, why: 'With N = 1 every number is its own root; the brute walk takes 17 tries.' },
    { name: 'M is 1', raw: { N: '5', M: '1' }, why: 'The smallest M: the root is 1 for any N.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    if (rand() < 0.5) {
      let r = randInt(rand, 1, 6);
      while (r > 1 && r ** n > 40) r--;
      return { N: S(n), M: S(r ** n) };
    }
    return { N: S(n), M: S(randInt(rand, 1, 40)) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 143. Find the smallest divisor
// ─────────────────────────────────────────────────────────────────────────────

export interface DivisorIn {
  readonly nums: number[];
  readonly limit: number;
}

const divisorBrute: Approach<DivisorIn, number> = {
  key: 'brute',
  name: 'Try every divisor from 1 upwards',
  idea: 'For d = 1, 2, 3, … add up every value divided by d and rounded up; the first d whose total is within the limit is the answer. Correct, but it may try every divisor up to the largest value, n · max work, where binary search needs only log(max) tries.',
  listing: `function solve({ nums, limit }) {
  const top = Math.max(...nums);
  for (let d = 1; d < top; d++) {
    let total = 0;
    for (const v of nums) {
      total += Math.ceil(v / d);
    }
    if (total <= limit) {
      return d;
    }
  }
  return top;
}`,
  syntaxLines: [7, 10, 11, 13],
  notes: [
    N(1, 'Declares solve over the list of values and the limit.', 'The playground and the tests call solve with both in one object.', 'The list is only read; the answer is one whole number.', 'This version tries divisors one by one; the optimal one halves the range.', 'A first, obviously correct answer to check a faster one against.'),
    N(2, 'Finds the largest value in the list.', 'Dividing by it makes every share 1, the smallest total possible, so it always works.', 'Math.max with the spread list returns the biggest value.', 'A loop tracking the maximum works too; the spread is shorter for short lists.', 'Finding the upper end of the range of possible answers.'),
    N(3, 'Tries the divisors 1, 2, 3 and so on, below the largest value.', 'Smaller divisors come first, so the first one that works is the smallest.', 'd stops before top, since top is known to work and is returned on line 12.', 'Looping up to top inclusive would need a return after the loop that is never reached.', 'Linear search over a range of possible answers.'),
    N(4, 'Starts the total of rounded-up shares at 0 for this divisor.', 'Each divisor gets its own fresh total.', 'Declared inside the loop, so it resets for every d.', 'Reusing one variable across divisors would need an explicit reset anyway.', 'Accumulating a sum per candidate answer.'),
    N(5, 'Visits every value in the list.', 'Each value contributes its own rounded-up share to the total.', 'for...of reads the values in order without an index.', 'A reduce call would compute the same sum in one expression.', 'Summing a cost over every item.'),
    N(6, 'Adds the value divided by d, rounded up.', 'The problem counts each division rounded up to the next whole number.', 'Math.ceil(v / d) rounds up; for whole numbers it equals floor((v + d - 1) / d).', 'The integer formula avoids floating point; Math.ceil is clearer and exact here.', 'Counting how many containers of size d a quantity needs.'),
    N(8, 'Checks whether this divisor keeps the total within the limit.', 'The answer is the smallest divisor that passes this test.', 'total <= limit, as the problem allows equality.', 'Using < would reject divisors that exactly meet the limit.', 'Checking one candidate answer against the rule it must meet.'),
    N(9, 'Returns d, the first divisor that works.', 'Every smaller divisor was tried first and failed.', 'return ends the function at once.', 'Recording d and continuing would only find larger divisors.', 'Early exit at the first candidate that passes.'),
    N(12, 'Returns the largest value as the divisor.', 'Every smaller divisor failed, and the largest value always works.', 'Each share is then 1, so the total equals the list length, which the limit allows.', 'Testing top inside the loop would reach the same answer with one more pass.', 'Falling back to an answer known to be valid.'),
  ],
  complexity: { time: 'O(n · max)', space: 'O(1)', reason: 'Up to max − 1 divisors are tried, and each one sums n rounded-up shares; only d and the total are stored.' },
  run({ nums, limit }, t: Tracer) {
    const top = Math.max(...nums);
    const line = (d?: number): Viz => candViz(1, top, { marks: { d }, hot: d });
    t.emit('top', 2, `top = ${S(top)}: dividing by it makes every share 1, so it always works.`, line(), [['top', top]]);
    for (let d = 1; ; d++) {
      const go = d < top;
      t.emit('loop', 3, go ? `d = ${S(d)}: try ${S(d)} as the divisor.` : `d = ${S(d)} reached top: no smaller divisor worked.`, line(go ? d : undefined), [['top', top], ['d', d]]);
      if (!go) break;
      let total = 0;
      t.emit('total', 4, `total = 0: start adding the shares for divisor ${S(d)}.`, arrayViz(nums), [['d', d], ['total', total]]);
      for (let i = 0; i < nums.length; i++) {
        const v = nums[i] ?? 0;
        const pic = arrayViz(nums, { marks: { i }, highlight: [i], settled: Array.from({ length: i }, (_, k) => k) });
        t.emit('take', 5, `Next value: nums[${S(i)}] = ${S(v)}.`, pic, [['d', d], ['total', total]]);
        const share = Math.ceil(v / d);
        total += share;
        t.emit('add', 6, `ceil(${S(v)} / ${S(d)}) = ${S(share)}, so total = ${S(total)}.`, pic, [['d', d], ['total', total]]);
      }
      const ok = total <= limit;
      t.emit('test', 8, ok ? `total ${S(total)} ≤ limit ${S(limit)}: divisor ${S(d)} works.` : `total ${S(total)} > limit ${S(limit)}: divisor ${S(d)} is too small.`, line(d), [['d', d], ['total', total]]);
      if (ok) {
        t.emit('found', 9, `Return ${S(d)}: the first divisor that keeps the total within the limit.`, line(d), [['answer', d]]);
        return d;
      }
    }
    t.emit('top-wins', 12, `Return ${S(top)}: every smaller divisor failed, and the largest value always works.`, line(top), [['answer', top]]);
    return top;
  },
};

export const smallestDivisor: AlgorithmDef<DivisorIn, number> = {
  id: 'smallest-divisor',
  title: 'Find the smallest divisor',
  source: credit(340, 'Find the smallest divisor', 143, 'find-the-smallest-divisor'),
  family: 'search-sort',
  catalogueIds: ['t0340'],
  optimalName: 'Binary search on the divisor',
  approaches: [divisorBrute],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Positive whole numbers up to 30, commas between. Up to 8.' },
    { name: 'limit', label: 'Limit', hint: 'One whole number, at least how many numbers there are, up to 300.' },
  ],
  limits: '1–8 numbers from 1 to 30; the limit from the list length to 300. (The original allows 5 × 10^4 numbers up to 10^6.)',
  parse(raw) {
    const r = listAndCount(raw, 'nums', { max: 8, hi: 30 }, 'limit', 300, 'even dividing by the largest value leaves a share of 1 per number.');
    if (!r.ok) return r;
    return { ok: true, input: { nums: r.input.list, limit: r.input.count } };
  },
  run({ nums, limit }, t) {
    const top = Math.max(...nums);
    let lo = 1;
    let hi = top;
    let ans = hi;
    const line = (mid?: number): Viz => candViz(1, top, { marks: { lo, mid, hi, ans }, lo, hi, hot: mid });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['lo', lo], ['hi', hi], ['ans', ans]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('lo', 2, 'lo = 1: the smallest divisor worth trying.', candViz(1, top, { marks: { lo } }), [['lo', lo]]);
    t.emit('hi', 3, `hi = ${S(top)}: the largest value; dividing by it makes every share 1.`, candViz(1, top, { marks: { lo, hi }, lo, hi }), [['lo', lo], ['hi', hi]]);
    t.emit('ans', 4, `ans = ${S(top)}: a divisor known to work, kept until a smaller one is found.`, line(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 5, go ? `Divisors ${S(lo)} to ${S(hi)} are still possible.` : `lo (${S(lo)}) has passed hi (${S(hi)}): nothing is left to test.`, line(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 6, `mid = ${S(mid)}: test the middle divisor.`, line(mid), vars(mid));
      let total = 0;
      t.emit('total', 7, `total = 0: start adding the shares for divisor ${S(mid)}.`, arrayViz(nums), [...vars(mid), ['total', total]]);
      for (let i = 0; i < nums.length; i++) {
        const v = nums[i] ?? 0;
        const pic = arrayViz(nums, { marks: { i }, highlight: [i], settled: Array.from({ length: i }, (_, k) => k) });
        t.emit('take', 8, `Next value: nums[${S(i)}] = ${S(v)}.`, pic, [...vars(mid), ['total', total]]);
        const share = Math.ceil(v / mid);
        total += share;
        t.emit('add', 9, `ceil(${S(v)} / ${S(mid)}) = ${S(share)}, so total = ${S(total)}.`, pic, [...vars(mid), ['total', total]]);
      }
      const ok = total <= limit;
      t.emit('test', 11, ok ? `total ${S(total)} ≤ limit ${S(limit)}: divisor ${S(mid)} works.` : `total ${S(total)} > limit ${S(limit)}: divisor ${S(mid)} is too small.`, line(mid), [...vars(mid), ['total', total]]);
      if (ok) {
        ans = mid;
        t.emit('take-ans', 12, `ans = ${S(mid)}: the smallest working divisor so far.`, line(mid), vars(mid));
        hi = mid - 1;
        t.emit('left', 13, `hi = ${S(hi)}: look for an even smaller divisor that still works.`, line(), vars());
      } else {
        lo = mid + 1;
        t.emit('right', 15, `lo = ${S(lo)}: ${S(mid)} and every smaller divisor give totals too large.`, line(), vars());
      }
    }
    t.emit('done', 18, `Return ${S(ans)}: the smallest divisor that keeps the total within ${S(limit)}.`, line(), vars());
    return ans;
  },
  oracle({ nums, limit }) {
    // Independent: list every candidate and take the first whose rounded-up total fits.
    const top = Math.max(...nums);
    const cands = Array.from({ length: top }, (_, k) => k + 1);
    return cands.find((d) => nums.reduce((s, v) => s + Math.floor((v + d - 1) / d), 0) <= limit) ?? top;
  },
  format: (o) => S(o),
  listing: `function solve({ nums, limit }) {
  let lo = 1;
  let hi = Math.max(...nums);
  let ans = hi;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    let total = 0;
    for (const v of nums) {
      total += Math.ceil(v / mid);
    }
    if (total <= limit) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return ans;
}`,
  syntaxLines: [10, 14, 16, 17, 19],
  notes: [
    N(1, 'Declares solve over the list of values and the limit.', 'The playground and the tests call solve with both in one object.', 'The list is only read; the answer is one whole number.', 'A plain function is enough; nothing outlives one call.', 'Choosing the smallest batch size or rate that keeps a total cost under a budget.'),
    N(2, 'Sets the low end of the candidate divisors to 1.', 'Dividing by 1 gives the largest total, so 1 is the smallest divisor worth testing.', 'Candidates are the whole numbers from lo to hi, both included.', 'Starting any higher could skip the true answer.', 'Binary search over a range of answers rather than over a list.'),
    N(3, 'Sets the high end of the candidate divisors to the largest value.', 'Dividing by it makes every share 1, and larger divisors cannot do better.', 'Math.max with the spread list returns the biggest value.', 'The limit itself is also a safe bound, but usually a much larger one.', 'Picking a safe upper bound before searching on the answer.'),
    N(4, 'Starts the answer at the largest value.', 'That divisor always works, since the limit is at least the list length.', 'It is replaced each time a smaller working divisor is found.', 'Starting at -1 would also work, but there is always an answer here.', 'Searches that remember the best candidate that passed a test.'),
    N(5, 'Loops while at least one candidate divisor is left.', 'When lo passes hi every candidate has been ruled in or out.', 'lo === hi still leaves one candidate, so the test is <=.', 'With < the last remaining candidate would be skipped.', 'Every inclusive-window binary search.'),
    N(6, 'Picks the middle candidate divisor.', 'Testing the middle rules out about half the candidates either way.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(7, 'Starts the total of rounded-up shares at 0 for this divisor.', 'Each candidate gets its own fresh total.', 'Declared inside the loop, so it resets for every mid.', 'A helper function returning the total would make the loop shorter.', 'Accumulating a sum per candidate answer.'),
    N(8, 'Visits every value in the list.', 'Each value contributes its own rounded-up share.', 'for...of reads the values in order without an index.', 'A reduce call would compute the same sum in one expression.', 'Summing a cost over every item.'),
    N(9, 'Adds the value divided by mid, rounded up.', 'The problem counts each division rounded up to the next whole number.', 'Math.ceil(v / mid) rounds up; for whole numbers it equals floor((v + mid - 1) / mid).', 'The integer formula avoids floating point; Math.ceil is clearer and exact here.', 'Counting how many containers of size mid a quantity needs.'),
    N(11, 'Checks whether this divisor keeps the total within the limit.', 'A larger divisor never raises the total, so the answer to this test flips only once.', 'total <= limit, as the problem allows equality.', 'Using < would reject divisors that exactly meet the limit.', 'Monotone yes/no tests, which binary search on answers relies on.'),
    N(12, 'Records mid as the smallest working divisor so far.', 'It works, and any better answer must be smaller.', 'A plain assignment; later working candidates are always smaller.', 'Returning here would be wrong: a smaller divisor may work too.', 'Remembering the last candidate that passed.'),
    N(13, 'Moves the high end of the window below mid.', 'mid is recorded already; only smaller divisors can improve the answer.', 'hi = mid - 1 shrinks the window by at least one candidate.', 'hi = mid could leave the window unchanged and loop forever.', 'Searching for the smallest value that passes a test.'),
    N(15, 'Moves the low end of the window above mid.', 'mid fails, and every smaller divisor gives an even larger total.', 'lo = mid + 1 drops mid and everything below it.', 'The mirror of line 13; without the + 1 the loop may never end.', 'Discarding candidates that fail a monotone test.'),
    N(18, 'Returns the smallest divisor that keeps the total within the limit.', 'The window is empty, so ans holds the last divisor that worked.', 'ans was set at least once, or kept its safe starting value.', 'Returning lo would also work here, but ans states the meaning.', 'The end of a search that tracks the best answer.'),
  ],
  complexity: { time: 'O(n log max)', space: 'O(1)', reason: 'The window of divisors halves each pass, about log₂ max passes, and each pass sums n rounded-up shares.' },
  teaching: {
    statement: 'Given a list of positive whole numbers and a limit, pick a positive divisor d. Divide every number by d, round each result up, and add them. Find the smallest d for which that total is at most the limit. The limit is never below the list length, so an answer always exists.',
    inputFormat: 'A non-empty list of positive whole numbers and one whole number, the limit (at least the list length).',
    outputFormat: 'One whole number: the smallest divisor that keeps the total within the limit.',
    intuition: 'A bigger divisor never makes the total bigger. So the divisors split into "too small" followed by "works", and binary search finds the first one that works.',
    bruteForce: 'Try d = 1, 2, 3, … and compute the total each time; the first that fits is the answer. Up to max tries of n work each.',
    optimal: 'Binary search d over 1..max: when the total fits, record mid and look smaller; otherwise look larger. About log(max) tries of n work each.',
    edgeCases: ['A single number with limit 1: the answer is the number itself.', 'A limit large enough for divisor 1: the answer is 1.', 'The limit equal to the list length: every share must be 1, so the answer is the largest value.', 'Repeated values each add their own share.'],
    mistakes: ['Rounding down instead of up: the problem rounds each division up.', 'Searching from 0: dividing by zero is undefined; the smallest divisor is 1.', 'Stopping at the first divisor that works in binary search: a smaller one may also work.'],
    hints: ['If divisor 4 keeps the total within the limit, does divisor 5?', 'What divisor always works, and what is the smallest one you would ever try?'],
    interview: 'Name the pattern: "smallest value that passes a monotone test". State the answer range (1 to max) and the test (total of rounded-up shares at most the limit), then write the standard search.',
  },
  examples: [
    { name: 'Middle answer', raw: { nums: '1, 2, 3, 4, 5', limit: '8' }, why: 'Divisor 2 gives 9 (too much) and 3 gives 7, so the answer is 3; the search goes both ways.' },
    { name: 'Small answer', raw: { nums: '8, 4, 2, 3', limit: '10' }, why: 'Divisor 1 gives 17 and divisor 2 gives 9: the answer is 2.' },
    { name: 'One number, tight limit', raw: { nums: '7', limit: '1' }, why: 'Only dividing by 7 gives a total of 1, so the largest value is the answer.' },
    { name: 'Divisor 1 is enough', raw: { nums: '6, 6', limit: '12' }, why: 'The total for divisor 1 already meets the limit, the smallest possible answer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, 30));
    const limit = randInt(rand, n, Math.min(300, sumOf(nums) + 3));
    return { nums: nums.join(', '), limit: S(limit) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 144. Koko eating bananas
// ─────────────────────────────────────────────────────────────────────────────

export interface KokoIn {
  readonly piles: number[];
  readonly h: number;
}

const kokoBrute: Approach<KokoIn, number> = {
  key: 'brute',
  name: 'Try every eating speed from 1 upwards',
  idea: 'For speed k = 1, 2, 3, … count the hours each pile takes (pile divided by k, rounded up) and add them; the first speed that finishes within h hours is the answer. Correct, but it may try every speed up to the biggest pile, where binary search needs about log of it.',
  listing: `function solve({ piles, h }) {
  const top = Math.max(...piles);
  for (let k = 1; k < top; k++) {
    let hours = 0;
    for (const p of piles) {
      hours += Math.ceil(p / k);
    }
    if (hours <= h) {
      return k;
    }
  }
  return top;
}`,
  syntaxLines: [7, 10, 11, 13],
  notes: [
    N(1, 'Declares solve over the piles and the number of hours h.', 'The playground and the tests call solve with both in one object.', 'The piles are only read; the answer is one eating speed.', 'This version tries speeds one by one; the optimal one halves the range.', 'A first, obviously correct answer to check a faster one against.'),
    N(2, 'Finds the biggest pile.', 'At that speed every pile takes exactly one hour, the fastest any speed can do.', 'Math.max with the spread list returns the biggest pile.', 'A loop tracking the maximum works too; the spread is shorter for short lists.', 'Finding the upper end of the range of possible answers.'),
    N(3, 'Tries the speeds 1, 2, 3 and so on, below the biggest pile.', 'Slower speeds come first, so the first one that finishes in time is the slowest.', 'k stops before top, since top always finishes in time and is returned on line 12.', 'Looping up to top inclusive would need a return after the loop that is never reached.', 'Linear search over a range of possible answers.'),
    N(4, 'Starts the hour count at 0 for this speed.', 'Each speed gets its own fresh count.', 'Declared inside the loop, so it resets for every k.', 'Reusing one variable across speeds would need an explicit reset anyway.', 'Accumulating a cost per candidate answer.'),
    N(5, 'Visits every pile in turn.', 'Every pile has to be eaten, each in its own hours.', 'for...of reads the piles in order without an index.', 'A reduce call would compute the same sum in one expression.', 'Summing a cost over every item.'),
    N(6, 'Adds the hours this pile takes at speed k.', 'Koko eats at most k an hour from one pile, so a pile of p takes p / k hours rounded up.', 'Math.ceil(p / k) rounds up; a pile of 7 at speed 3 takes 3 hours.', 'The integer form floor((p + k - 1) / k) avoids floating point in other languages.', 'Counting time slots needed when each slot handles at most k units.'),
    N(8, 'Checks whether this speed finishes within h hours.', 'The answer is the slowest speed that passes this test.', 'hours <= h, as finishing exactly on time is allowed.', 'Using < would reject speeds that finish exactly at the deadline.', 'Checking one candidate answer against the rule it must meet.'),
    N(9, 'Returns k, the first speed that is fast enough.', 'Every slower speed was tried first and was too slow.', 'return ends the function at once.', 'Recording k and continuing would only find faster speeds.', 'Early exit at the first candidate that passes.'),
    N(12, 'Returns the biggest pile as the speed.', 'Every slower speed failed, and this one takes one hour per pile.', 'With one hour per pile the total is the number of piles, which h allows.', 'Testing top inside the loop would reach the same answer with one more pass.', 'Falling back to an answer known to be valid.'),
  ],
  complexity: { time: 'O(n · max)', space: 'O(1)', reason: 'Up to max − 1 speeds are tried, and each one sums the hours of n piles; only k and the hour count are stored.' },
  run({ piles, h }, t: Tracer) {
    const top = Math.max(...piles);
    const line = (k?: number): Viz => candViz(1, top, { marks: { k }, hot: k });
    t.emit('top', 2, `top = ${S(top)}: at that speed every pile takes one hour.`, line(), [['top', top]]);
    for (let k = 1; ; k++) {
      const go = k < top;
      t.emit('loop', 3, go ? `k = ${S(k)}: try eating ${S(k)} an hour.` : `k = ${S(k)} reached top: every slower speed was too slow.`, line(go ? k : undefined), [['top', top], ['k', k]]);
      if (!go) break;
      let hours = 0;
      t.emit('hours', 4, `hours = 0: start counting the hours at speed ${S(k)}.`, arrayViz(piles), [['k', k], ['hours', hours]]);
      for (let i = 0; i < piles.length; i++) {
        const p = piles[i] ?? 0;
        const pic = arrayViz(piles, { marks: { i }, highlight: [i], settled: Array.from({ length: i }, (_, j) => j) });
        t.emit('pile', 5, `Next pile: piles[${S(i)}] = ${S(p)} bananas.`, pic, [['k', k], ['hours', hours]]);
        const need = Math.ceil(p / k);
        hours += need;
        t.emit('add', 6, `ceil(${S(p)} / ${S(k)}) = ${S(need)} hour(s), so hours = ${S(hours)}.`, pic, [['k', k], ['hours', hours]]);
      }
      const ok = hours <= h;
      t.emit('test', 8, ok ? `${S(hours)} hours ≤ h = ${S(h)}: speed ${S(k)} is fast enough.` : `${S(hours)} hours > h = ${S(h)}: speed ${S(k)} is too slow.`, line(k), [['k', k], ['hours', hours]]);
      if (ok) {
        t.emit('found', 9, `Return ${S(k)}: the slowest speed that finishes in time.`, line(k), [['answer', k]]);
        return k;
      }
    }
    t.emit('top-wins', 12, `Return ${S(top)}: every slower speed failed, and one pile per hour fits in h.`, line(top), [['answer', top]]);
    return top;
  },
};

export const kokoBananas: AlgorithmDef<KokoIn, number> = {
  id: 'koko-bananas',
  title: 'Koko eating bananas',
  source: credit(91, 'Koko eating bananas', 144, 'koko-eating-bananas'),
  family: 'search-sort',
  catalogueIds: ['t0091'],
  optimalName: 'Binary search on the eating speed',
  approaches: [kokoBrute],
  fields: [
    { name: 'piles', label: 'Piles', hint: 'Bananas per pile: positive whole numbers up to 30, commas between. Up to 8 piles.' },
    { name: 'h', label: 'Hours h', hint: 'One whole number, at least the number of piles, up to 300.' },
  ],
  limits: '1–8 piles of 1 to 30 bananas; h from the number of piles to 300. (The original allows 10^4 piles of up to 10^9 and h up to 10^9.)',
  parse(raw) {
    const r = listAndCount(raw, 'piles', { max: 8, hi: 30 }, 'h', 300, 'every pile needs at least one hour.');
    if (!r.ok) return r;
    return { ok: true, input: { piles: r.input.list, h: r.input.count } };
  },
  run({ piles, h }, t) {
    let lo = 1;
    let hi = Math.max(...piles);
    const top = hi;
    let ans = hi;
    const line = (mid?: number): Viz => candViz(1, top, { marks: { lo, mid, hi, ans }, lo, hi, hot: mid });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['lo', lo], ['hi', hi], ['ans', ans]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('lo', 2, 'lo = 1: the slowest speed that eats anything at all.', candViz(1, top, { marks: { lo } }), [['lo', lo]]);
    t.emit('hi', 3, `hi = ${S(top)}: the biggest pile; at this speed every pile takes one hour.`, candViz(1, top, { marks: { lo, hi }, lo, hi }), [['lo', lo], ['hi', hi]]);
    t.emit('ans', 4, `ans = ${S(top)}: a speed known to be fast enough, kept until a slower one is found.`, line(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 5, go ? `Speeds ${S(lo)} to ${S(hi)} are still possible.` : `lo (${S(lo)}) has passed hi (${S(hi)}): nothing is left to test.`, line(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 6, `mid = ${S(mid)}: test eating ${S(mid)} an hour.`, line(mid), vars(mid));
      let hours = 0;
      t.emit('hours', 7, `hours = 0: start counting the hours at speed ${S(mid)}.`, arrayViz(piles), [...vars(mid), ['hours', hours]]);
      for (let i = 0; i < piles.length; i++) {
        const p = piles[i] ?? 0;
        const pic = arrayViz(piles, { marks: { i }, highlight: [i], settled: Array.from({ length: i }, (_, j) => j) });
        t.emit('pile', 8, `Next pile: piles[${S(i)}] = ${S(p)} bananas.`, pic, [...vars(mid), ['hours', hours]]);
        const need = Math.ceil(p / mid);
        hours += need;
        t.emit('add', 9, `ceil(${S(p)} / ${S(mid)}) = ${S(need)} hour(s), so hours = ${S(hours)}.`, pic, [...vars(mid), ['hours', hours]]);
      }
      const ok = hours <= h;
      t.emit('test', 11, ok ? `${S(hours)} hours ≤ h = ${S(h)}: speed ${S(mid)} is fast enough.` : `${S(hours)} hours > h = ${S(h)}: speed ${S(mid)} is too slow.`, line(mid), [...vars(mid), ['hours', hours]]);
      if (ok) {
        ans = mid;
        t.emit('take', 12, `ans = ${S(mid)}: the slowest speed that works so far.`, line(mid), vars(mid));
        hi = mid - 1;
        t.emit('left', 13, `hi = ${S(hi)}: try to find an even slower speed that still finishes.`, line(), vars());
      } else {
        lo = mid + 1;
        t.emit('right', 15, `lo = ${S(lo)}: ${S(mid)} and every slower speed miss the deadline.`, line(), vars());
      }
    }
    t.emit('done', 18, `Return ${S(ans)}: the slowest speed that finishes within ${S(h)} hours.`, line(), vars());
    return ans;
  },
  oracle({ piles, h }) {
    // Independent: simulate hour by hour for each speed, slowest first.
    const top = Math.max(...piles);
    for (let k = 1; k <= top; k++) {
      let used = 0;
      for (const p of piles) {
        let left = p;
        while (left > 0) {
          left -= k;
          used++;
        }
      }
      if (used <= h) return k;
    }
    return top;
  },
  format: (o) => S(o),
  listing: `function solve({ piles, h }) {
  let lo = 1;
  let hi = Math.max(...piles);
  let ans = hi;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    let hours = 0;
    for (const p of piles) {
      hours += Math.ceil(p / mid);
    }
    if (hours <= h) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return ans;
}`,
  syntaxLines: [10, 14, 16, 17, 19],
  notes: [
    N(1, 'Declares solve over the piles and the number of hours h.', 'The playground and the tests call solve with both in one object.', 'The piles are only read; the answer is one eating speed.', 'A plain function is enough; nothing outlives one call.', 'Picking the lowest throughput that still meets a deadline, such as worker rates.'),
    N(2, 'Sets the slowest candidate speed to 1 banana an hour.', 'A speed of 0 never finishes, so 1 is the smallest speed worth testing.', 'Candidates are the whole numbers from lo to hi, both included.', 'Starting at sum / h would be tighter, but 1 is obviously safe.', 'Binary search over a range of answers rather than over a list.'),
    N(3, 'Sets the fastest candidate speed to the biggest pile.', 'At that speed every pile takes one hour; faster speeds cannot save any more time.', 'Math.max with the spread list returns the biggest pile.', 'Any larger bound also works but adds useless candidates.', 'Picking a safe upper bound before searching on the answer.'),
    N(4, 'Starts the answer at the biggest pile.', 'That speed always finishes, since h is at least the number of piles.', 'It is replaced each time a slower working speed is found.', 'Starting at -1 would also work, but there is always an answer here.', 'Searches that remember the best candidate that passed a test.'),
    N(5, 'Loops while at least one candidate speed is left.', 'When lo passes hi every candidate has been ruled in or out.', 'lo === hi still leaves one candidate, so the test is <=.', 'With < the last remaining candidate would be skipped.', 'Every inclusive-window binary search.'),
    N(6, 'Picks the middle candidate speed.', 'Testing the middle rules out about half the speeds either way.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(7, 'Starts the hour count at 0 for this speed.', 'Each candidate speed gets its own fresh count.', 'Declared inside the loop, so it resets for every mid.', 'A helper function returning the hours would make the loop shorter.', 'Accumulating a cost per candidate answer.'),
    N(8, 'Visits every pile in turn.', 'Every pile must be eaten, each taking its own hours.', 'for...of reads the piles in order without an index.', 'A reduce call would compute the same sum in one expression.', 'Summing a cost over every item.'),
    N(9, 'Adds the hours this pile takes at speed mid.', 'Koko finishes a pile before moving on, so a pile of p takes p / mid hours rounded up.', 'Math.ceil(p / mid) rounds up; leftover bananas still cost a whole hour.', 'The integer form floor((p + mid - 1) / mid) avoids floating point in other languages.', 'Counting time slots needed when each slot handles at most mid units.'),
    N(11, 'Checks whether this speed finishes within h hours.', 'A faster speed never needs more hours, so the answer to this test flips only once.', 'hours <= h, as finishing exactly on time is allowed.', 'Using < would reject speeds that finish exactly at the deadline.', 'Monotone yes/no tests, which binary search on answers relies on.'),
    N(12, 'Records mid as the slowest working speed so far.', 'It is fast enough, and any better answer must be slower.', 'A plain assignment; later working candidates are always slower.', 'Returning here would be wrong: a slower speed may also finish.', 'Remembering the last candidate that passed.'),
    N(13, 'Moves the high end of the window below mid.', 'mid is recorded already; only slower speeds can improve the answer.', 'hi = mid - 1 shrinks the window by at least one candidate.', 'hi = mid could leave the window unchanged and loop forever.', 'Searching for the smallest value that passes a test.'),
    N(15, 'Moves the low end of the window above mid.', 'mid misses the deadline, and every slower speed needs even more hours.', 'lo = mid + 1 drops mid and everything below it.', 'The mirror of line 13; without the + 1 the loop may never end.', 'Discarding candidates that fail a monotone test.'),
    N(18, 'Returns the slowest speed that finishes within h hours.', 'The window is empty, so ans holds the last speed that worked.', 'ans was set at least once, or kept its safe starting value.', 'Returning lo would also work here, but ans states the meaning.', 'The end of a search that tracks the best answer.'),
  ],
  complexity: { time: 'O(n log max)', space: 'O(1)', reason: 'The window of speeds halves each pass, about log₂ max passes, and each pass adds up the hours of n piles.' },
  teaching: {
    statement: 'Koko has several piles of bananas and h hours. Each hour she picks one pile and eats up to k bananas from it; if the pile has fewer, she finishes it and waits out the rest of the hour. Find the smallest whole speed k that lets her finish every pile within h hours.',
    inputFormat: 'A non-empty list of pile sizes (positive whole numbers) and h, at least the number of piles.',
    outputFormat: 'One whole number: the smallest eating speed that finishes in time.',
    intuition: 'Eating faster never takes more hours. So speeds split into "too slow" followed by "fast enough", and binary search finds the first fast-enough one. It is the smallest-divisor problem in a story: the hours are the rounded-up shares.',
    bruteForce: 'Try k = 1, 2, 3, … and add up the hours per pile each time; the first k within h is the answer. Up to max tries of n work each.',
    optimal: 'Binary search k over 1..max pile: when the hours fit, record mid and look slower; otherwise look faster. About log(max) tries of n work each.',
    edgeCases: ['h equal to the number of piles: one hour per pile, so the answer is the biggest pile.', 'h large enough for speed 1: the answer is 1.', 'A single pile: the answer is the pile divided by h, rounded up.', 'Piles smaller than k still cost a whole hour each.'],
    mistakes: ['Rounding the hours per pile down: a partly eaten pile still costs a full hour.', 'Letting Koko move to the next pile in the same hour: she eats from one pile per hour.', 'Starting the search at 0: speed 0 would divide by zero and never finish.'],
    hints: ['If speed 6 finishes in time, does speed 7?', 'What is the fastest speed that could ever be useful, and why?'],
    interview: 'Spot that the hours needed fall as k rises, set the range to 1..max pile, and reuse the "smallest value that passes" binary search; mention it is the same shape as the smallest-divisor problem.',
  },
  examples: [
    { name: 'Middle speed', raw: { piles: '7, 15, 6, 3', h: '8' }, why: 'At speed 5 the piles take 2 + 3 + 2 + 1 = 8 hours; speed 4 needs 9. The search goes both ways.' },
    { name: 'One pile per hour', raw: { piles: '25, 12, 8, 14, 19', h: '5' }, why: 'h equals the number of piles, so only the biggest pile as the speed works.' },
    { name: 'Plenty of time', raw: { piles: '4', h: '10' }, why: 'Even speed 1 finishes the single pile in 4 hours.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const piles = Array.from({ length: n }, () => randInt(rand, 1, 30));
    const h = rand() < 0.2 ? n : randInt(rand, n, Math.min(300, sumOf(piles) + 3));
    return { piles: piles.join(', '), h: S(h) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 145. Minimum days to make M bouquets
// ─────────────────────────────────────────────────────────────────────────────

export interface BouquetsIn {
  readonly bloom: number[];
  readonly k: number;
  readonly m: number;
}

/** The flowers that have bloomed by day d, and the current run of adjacent ones ending at i. */
function gardenViz(bloom: ReadonlyArray<number>, d: number, i: number, run: number): Viz {
  const bloomed: number[] = [];
  bloom.forEach((v, j) => {
    if (v <= d) bloomed.push(j);
  });
  return arrayViz(bloom, { marks: { i }, highlight: [i], settled: bloomed, range: run > 0 ? [i - run + 1, i] : null });
}

const bouquetsBrute: Approach<BouquetsIn, number> = {
  key: 'brute',
  name: 'Try every day from the first bloom onwards',
  idea: 'Walk the days from the earliest bloom day upwards; on each day count how many bouquets of k adjacent bloomed flowers can be made, and stop at the first day with at least m. Correct, but it may try every day in the range, where binary search needs about log of it.',
  listing: `function solve({ bloom, k, m }) {
  if (m * k > bloom.length) {
    return -1;
  }
  const first = Math.min(...bloom);
  const last = Math.max(...bloom);
  for (let d = first; d < last; d++) {
    let run = 0;
    let made = 0;
    for (const day of bloom) {
      if (day <= d) {
        run++;
        if (run === k) {
          made++;
          run = 0;
        }
      } else {
        run = 0;
      }
    }
    if (made >= m) {
      return d;
    }
  }
  return last;
}`,
  syntaxLines: [4, 16, 17, 19, 20, 23, 24, 26],
  notes: [
    N(1, 'Declares solve over the bloom days, the bouquet size k and the count m.', 'The playground and the tests call solve with all three in one object.', 'bloom[i] is the day flower i opens; the list is only read.', 'This version tries days one by one; the optimal one halves the range.', 'A first, obviously correct answer to check a faster one against.'),
    N(2, 'Checks whether there are enough flowers at all.', 'm bouquets of k flowers need m · k flowers, whatever the day.', 'A plain product compared with the number of flowers.', 'Without this check no day would ever work and the search would need a "not found" path.', 'Ruling out impossible inputs before searching.'),
    N(3, 'Returns -1: m bouquets can never be made.', 'There are fewer flowers than m · k, so no day is enough.', 'return ends the function before any day is tried.', '-1 is the agreed answer for "impossible".', 'Signalling an impossible request with a value that cannot be a real answer.'),
    N(5, 'Finds the earliest bloom day.', 'Before it no flower is open, so no earlier day can work.', 'Math.min with the spread list returns the smallest day.', 'Starting at day 1 also works but tries useless days.', 'Finding the lower end of the range of possible answers.'),
    N(6, 'Finds the latest bloom day.', 'On it every flower is open, so it always works once the count check passed.', 'Math.max with the spread list returns the largest day.', 'Any later day gives the same flowers and cannot be better.', 'Finding the upper end of the range of possible answers.'),
    N(7, 'Tries the days from the first bloom up to the day before the last.', 'Earlier days come first, so the first day that works is the earliest.', 'd stops before last, since last always works and is returned on line 25.', 'Looping up to last inclusive would need a return after the loop that is never reached.', 'Linear search over a range of possible answers.'),
    N(8, 'Starts the run of adjacent open flowers at 0.', 'A bouquet needs k open flowers next to each other.', 'run counts open flowers since the last gap or the last bouquet.', 'Storing start indices of runs would work too, with more bookkeeping.', 'Counting consecutive items that pass a test.'),
    N(9, 'Starts the bouquet count at 0 for this day.', 'Each day gets its own fresh count.', 'made goes up by one every time run reaches k.', 'A helper function returning the count would shorten the loop.', 'Accumulating a count per candidate answer.'),
    N(10, 'Visits every flower from left to right.', 'Bouquets use neighbouring flowers, so order matters.', 'for...of reads the bloom days in their garden order.', 'An index loop would also work and would let the trace name positions.', 'Scanning a row for groups of adjacent items.'),
    N(11, 'Checks whether this flower has opened by day d.', 'Only open flowers can go into a bouquet.', 'A flower that opens on day d counts, so the test is <=.', 'Using < would ignore flowers opening on the very day tested.', 'Testing each item against a threshold.'),
    N(12, 'Adds this open flower to the current run.', 'It sits next to the previous open flowers in the run.', 'run++ adds one to the run length.', 'Recomputing runs from scratch per flower would be slower.', 'Counting consecutive items that pass a test.'),
    N(13, 'Checks whether the run has reached k flowers.', 'k adjacent open flowers make one bouquet.', 'Strict equality: the run is reset as soon as it reaches k.', 'Adding floor(run / k) at each gap instead gives the same count.', 'Cutting a stream into fixed-size groups.'),
    N(14, 'Counts one more bouquet.', 'The last k open flowers form a bouquet.', 'made++ adds one.', 'Building the bouquets as arrays is not needed; only the count matters.', 'Counting completed groups.'),
    N(15, 'Starts a new run after the bouquet.', 'Each flower can be used in only one bouquet.', 'run = 0 so the next bouquet needs k fresh flowers.', 'Keeping the run would count overlapping bouquets wrongly.', 'Resetting a counter after a group is complete.'),
    N(18, 'Breaks the run at a flower that has not opened.', 'A closed flower splits the row, so a bouquet cannot cross it.', 'run = 0 throws away the partial run before the gap.', 'Forgetting this reset is the classic bug: it joins flowers that are not adjacent.', 'Counting runs that must be unbroken.'),
    N(21, 'Checks whether day d gives at least m bouquets.', 'The earliest day that passes is the answer.', 'made >= m, as extra bouquets are fine.', 'Using === would reject days that give more than enough.', 'Checking one candidate answer against the rule it must meet.'),
    N(22, 'Returns d, the first day that works.', 'Every earlier day was tried first and gave too few bouquets.', 'return ends the function at once.', 'Recording d and continuing would only find later days.', 'Early exit at the first candidate that passes.'),
    N(25, 'Returns the latest bloom day.', 'Every earlier day failed, and on this day every flower is open.', 'The count check on line 2 guarantees enough flowers once all are open.', 'Testing last inside the loop would reach the same answer with one more pass.', 'Falling back to an answer known to be valid.'),
  ],
  complexity: { time: 'O(n · (max − min))', space: 'O(1)', reason: 'Up to max − min days are tried, and each one scans all n flowers once; only a few counters are stored.' },
  run({ bloom, k, m }, t: Tracer) {
    const need = m * k;
    t.emit('enough?', 2, need > bloom.length ? `${S(m)} × ${S(k)} = ${S(need)} flowers needed but only ${S(bloom.length)} exist.` : `${S(m)} × ${S(k)} = ${S(need)} flowers needed and ${S(bloom.length)} exist.`, arrayViz(bloom), [['need', need]]);
    if (need > bloom.length) {
      t.emit('impossible', 3, 'Return -1: there are not enough flowers on any day.', arrayViz(bloom), [['answer', -1]]);
      return -1;
    }
    const first = Math.min(...bloom);
    const last = Math.max(...bloom);
    const line = (d?: number): Viz => candViz(first, last, { marks: { d }, hot: d });
    t.emit('first', 5, `first = ${S(first)}: no flower is open before this day.`, candViz(first, last), [['first', first]]);
    t.emit('last', 6, `last = ${S(last)}: every flower is open on this day.`, line(), [['first', first], ['last', last]]);
    for (let d = first; ; d++) {
      const go = d < last;
      t.emit('loop', 7, go ? `d = ${S(d)}: try day ${S(d)}.` : `d = ${S(d)} reached last: every earlier day gave too few bouquets.`, line(go ? d : undefined), [['d', d]]);
      if (!go) break;
      let run = 0;
      let made = 0;
      t.emit('run', 8, 'run = 0: no open flowers counted in a row yet.', arrayViz(bloom), [['d', d], ['run', run]]);
      t.emit('made', 9, `made = 0: no bouquets yet for day ${S(d)}.`, arrayViz(bloom), [['d', d], ['run', run], ['made', made]]);
      for (let i = 0; i < bloom.length; i++) {
        const day = bloom[i] ?? 0;
        const vars = (): Vars => [['d', d], ['i', i], ['run', run], ['made', made]];
        t.emit('flower', 10, `Flower ${S(i)} opens on day ${S(day)}.`, gardenViz(bloom, d, i, run), vars());
        const open = day <= d;
        t.emit('open?', 11, open ? `${S(day)} ≤ ${S(d)}: flower ${S(i)} is open.` : `${S(day)} > ${S(d)}: flower ${S(i)} is still closed.`, gardenViz(bloom, d, i, run), vars());
        if (open) {
          run++;
          t.emit('grow', 12, `run = ${S(run)}: open flowers in a row.`, gardenViz(bloom, d, i, run), vars());
          t.emit('full?', 13, run === k ? `The run reached k = ${S(k)}: enough for a bouquet.` : `The run (${S(run)}) is short of k = ${S(k)}.`, gardenViz(bloom, d, i, run), vars());
          if (run === k) {
            made++;
            t.emit('bouquet', 14, `made = ${S(made)}: one more bouquet.`, gardenViz(bloom, d, i, run), vars());
            run = 0;
            t.emit('reset', 15, 'run = 0: these flowers are used; the next bouquet starts fresh.', gardenViz(bloom, d, i, run), vars());
          }
        } else {
          run = 0;
          t.emit('gap', 18, 'run = 0: a closed flower breaks the row.', gardenViz(bloom, d, i, run), vars());
        }
      }
      const ok = made >= m;
      t.emit('test', 21, ok ? `${S(made)} bouquet(s) ≥ m = ${S(m)}: day ${S(d)} works.` : `${S(made)} bouquet(s) < m = ${S(m)}: day ${S(d)} is too early.`, line(d), [['d', d], ['made', made]]);
      if (ok) {
        t.emit('found', 22, `Return ${S(d)}: the earliest day with enough bouquets.`, line(d), [['answer', d]]);
        return d;
      }
    }
    t.emit('last-wins', 25, `Return ${S(last)}: every earlier day failed, and all flowers are open now.`, line(last), [['answer', last]]);
    return last;
  },
};

export const minDaysBouquets: AlgorithmDef<BouquetsIn, number> = {
  id: 'min-days-bouquets',
  title: 'Minimum days to make M bouquets',
  source: credit(354, 'Minimum days to make M bouquets', 145, 'minimum-days-to-make-m-bouquets'),
  family: 'search-sort',
  catalogueIds: ['t0354'],
  optimalName: 'Binary search on the day',
  approaches: [bouquetsBrute],
  fields: [
    { name: 'bloom', label: 'Bloom days', hint: 'The day each flower opens, in garden order: whole numbers from 1 to 20, commas between. Up to 8.' },
    { name: 'k', label: 'Flowers per bouquet (k)', hint: 'One whole number from 1 to the number of flowers.' },
    { name: 'm', label: 'Bouquets wanted (m)', hint: 'One whole number from 1 to 8.' },
  ],
  limits: '1–8 flowers opening on days 1 to 20; k from 1 to the number of flowers; m from 1 to 8. (The original allows 10^5 flowers, days up to 10^9 and m up to 10^6.)',
  parse(raw) {
    const bloom = intList(raw['bloom'], 'bloom', { min: 1, max: 8, lo: 1, hi: 20 });
    if (!bloom.ok) return bloom;
    const k = intValue(raw['k'], 'k', 1, 8);
    if (!k.ok) return k;
    if (k.input > bloom.input.length) return err('k', `k = ${S(k.input)} is more than the ${S(bloom.input.length)} flowers in the garden.`);
    const m = intValue(raw['m'], 'm', 1, 8);
    if (!m.ok) return m;
    return { ok: true, input: { bloom: bloom.input, k: k.input, m: m.input } };
  },
  run({ bloom, k, m }, t) {
    const need = m * k;
    t.emit('enough?', 2, need > bloom.length ? `${S(m)} × ${S(k)} = ${S(need)} flowers needed but only ${S(bloom.length)} exist.` : `${S(m)} × ${S(k)} = ${S(need)} flowers needed and ${S(bloom.length)} exist.`, arrayViz(bloom), [['need', need]]);
    if (need > bloom.length) {
      t.emit('impossible', 3, 'Return -1: there are not enough flowers on any day.', arrayViz(bloom), [['answer', -1]]);
      return -1;
    }
    const first = Math.min(...bloom);
    const last = Math.max(...bloom);
    let lo = first;
    let hi = last;
    let ans = hi;
    const line = (mid?: number): Viz => candViz(first, last, { marks: { lo, mid, hi, ans }, lo, hi, hot: mid });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['lo', lo], ['hi', hi], ['ans', ans]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('lo', 5, `lo = ${S(lo)}: no flower is open before the earliest bloom day.`, candViz(first, last, { marks: { lo } }), [['lo', lo]]);
    t.emit('hi', 6, `hi = ${S(hi)}: on the latest bloom day every flower is open.`, candViz(first, last, { marks: { lo, hi }, lo, hi }), [['lo', lo], ['hi', hi]]);
    t.emit('ans', 7, `ans = ${S(hi)}: a day known to work, kept until an earlier one is found.`, line(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 8, go ? `Days ${S(lo)} to ${S(hi)} are still possible.` : `lo (${S(lo)}) has passed hi (${S(hi)}): nothing is left to test.`, line(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 9, `mid = ${S(mid)}: test day ${S(mid)}.`, line(mid), vars(mid));
      let run = 0;
      let made = 0;
      t.emit('run', 10, 'run = 0: no open flowers counted in a row yet.', arrayViz(bloom), [...vars(mid), ['run', run]]);
      t.emit('made', 11, `made = 0: no bouquets yet for day ${S(mid)}.`, arrayViz(bloom), [...vars(mid), ['run', run], ['made', made]]);
      for (let i = 0; i < bloom.length; i++) {
        const day = bloom[i] ?? 0;
        const iv = (): Vars => [['mid', mid], ['i', i], ['run', run], ['made', made]];
        t.emit('flower', 12, `Flower ${S(i)} opens on day ${S(day)}.`, gardenViz(bloom, mid, i, run), iv());
        const open = day <= mid;
        t.emit('open?', 13, open ? `${S(day)} ≤ ${S(mid)}: flower ${S(i)} is open.` : `${S(day)} > ${S(mid)}: flower ${S(i)} is still closed.`, gardenViz(bloom, mid, i, run), iv());
        if (open) {
          run++;
          t.emit('grow', 14, `run = ${S(run)}: open flowers in a row.`, gardenViz(bloom, mid, i, run), iv());
          t.emit('full?', 15, run === k ? `The run reached k = ${S(k)}: enough for a bouquet.` : `The run (${S(run)}) is short of k = ${S(k)}.`, gardenViz(bloom, mid, i, run), iv());
          if (run === k) {
            made++;
            t.emit('bouquet', 16, `made = ${S(made)}: one more bouquet.`, gardenViz(bloom, mid, i, run), iv());
            run = 0;
            t.emit('reset', 17, 'run = 0: these flowers are used; the next bouquet starts fresh.', gardenViz(bloom, mid, i, run), iv());
          }
        } else {
          run = 0;
          t.emit('gap', 20, 'run = 0: a closed flower breaks the row.', gardenViz(bloom, mid, i, run), iv());
        }
      }
      const ok = made >= m;
      t.emit('test', 23, ok ? `${S(made)} bouquet(s) ≥ m = ${S(m)}: day ${S(mid)} works.` : `${S(made)} bouquet(s) < m = ${S(m)}: day ${S(mid)} is too early.`, line(mid), [...vars(mid), ['made', made]]);
      if (ok) {
        ans = mid;
        t.emit('take', 24, `ans = ${S(mid)}: the earliest working day so far.`, line(mid), vars(mid));
        hi = mid - 1;
        t.emit('left', 25, `hi = ${S(hi)}: look for an even earlier day that still works.`, line(), vars());
      } else {
        lo = mid + 1;
        t.emit('right', 27, `lo = ${S(lo)}: day ${S(mid)} and every earlier day give too few bouquets.`, line(), vars());
      }
    }
    t.emit('done', 30, `Return ${S(ans)}: the earliest day with at least ${S(m)} bouquet(s).`, line(), vars());
    return ans;
  },
  oracle({ bloom, k, m }) {
    // Independent: for each distinct bloom day, split the garden at closed flowers and count whole bouquets per stretch.
    if (m * k > bloom.length) return -1;
    const days = [...new Set(bloom)].sort((a, b) => a - b);
    for (const d of days) {
      const stretches = bloom.map((x) => (x <= d ? 'o' : '.')).join('').split('.');
      const made = stretches.reduce((s, part) => s + Math.floor(part.length / k), 0);
      if (made >= m) return d;
    }
    return -1;
  },
  format: (o) => S(o),
  listing: `function solve({ bloom, k, m }) {
  if (m * k > bloom.length) {
    return -1;
  }
  let lo = Math.min(...bloom);
  let hi = Math.max(...bloom);
  let ans = hi;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    let run = 0;
    let made = 0;
    for (const day of bloom) {
      if (day <= mid) {
        run++;
        if (run === k) {
          made++;
          run = 0;
        }
      } else {
        run = 0;
      }
    }
    if (made >= m) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return ans;
}`,
  syntaxLines: [4, 18, 19, 21, 22, 26, 28, 29, 31],
  notes: [
    N(1, 'Declares solve over the bloom days, the bouquet size k and the count m.', 'The playground and the tests call solve with all three in one object.', 'bloom[i] is the day flower i opens; the list is only read.', 'A plain function is enough; nothing outlives one call.', 'Finding the earliest time a resource is ready in large enough unbroken blocks.'),
    N(2, 'Checks whether there are enough flowers at all.', 'm bouquets of k flowers need m · k flowers, whatever the day.', 'A plain product compared with the number of flowers.', 'Checking first means the search below always has an answer to find.', 'Ruling out impossible inputs before searching.'),
    N(3, 'Returns -1: m bouquets can never be made.', 'There are fewer flowers than m · k, so no day is enough.', 'return ends the function before any search.', '-1 is the agreed answer for "impossible".', 'Signalling an impossible request with a value that cannot be a real answer.'),
    N(5, 'Sets the earliest candidate day to the first bloom day.', 'Before it no flower is open, so no earlier day can work.', 'Math.min with the spread list returns the smallest day.', 'Starting at day 1 also works but adds useless candidates.', 'Binary search over a range of answers rather than over a list.'),
    N(6, 'Sets the latest candidate day to the last bloom day.', 'On it every flower is open; later days add nothing.', 'Math.max with the spread list returns the largest day.', 'Any later bound also works but adds useless candidates.', 'Picking a safe upper bound before searching on the answer.'),
    N(7, 'Starts the answer at the last bloom day.', 'That day always works once the count check on line 2 has passed.', 'It is replaced each time an earlier working day is found.', 'Starting at -1 would also work, but there is always an answer here.', 'Searches that remember the best candidate that passed a test.'),
    N(8, 'Loops while at least one candidate day is left.', 'When lo passes hi every candidate has been ruled in or out.', 'lo === hi still leaves one candidate, so the test is <=.', 'With < the last remaining candidate would be skipped.', 'Every inclusive-window binary search.'),
    N(9, 'Picks the middle candidate day.', 'Testing the middle rules out about half the days either way.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(10, 'Starts the run of adjacent open flowers at 0.', 'A bouquet needs k open flowers next to each other.', 'run counts open flowers since the last gap or the last bouquet.', 'Storing start indices of runs would work too, with more bookkeeping.', 'Counting consecutive items that pass a test.'),
    N(11, 'Starts the bouquet count at 0 for this day.', 'Each candidate day gets its own fresh count.', 'made goes up by one every time run reaches k.', 'A helper function returning the count would shorten the loop.', 'Accumulating a count per candidate answer.'),
    N(12, 'Visits every flower from left to right.', 'Bouquets use neighbouring flowers, so order matters.', 'for...of reads the bloom days in their garden order.', 'An index loop would also work and would let the code name positions.', 'Scanning a row for groups of adjacent items.'),
    N(13, 'Checks whether this flower has opened by day mid.', 'Only open flowers can go into a bouquet.', 'A flower that opens on day mid counts, so the test is <=.', 'Using < would ignore flowers opening on the very day tested.', 'Testing each item against a threshold.'),
    N(14, 'Adds this open flower to the current run.', 'It sits next to the previous open flowers in the run.', 'run++ adds one to the run length.', 'Recomputing runs from scratch per flower would be slower.', 'Counting consecutive items that pass a test.'),
    N(15, 'Checks whether the run has reached k flowers.', 'k adjacent open flowers make one bouquet.', 'Strict equality: the run is reset as soon as it reaches k.', 'Adding floor(run / k) at each gap instead gives the same count.', 'Cutting a stream into fixed-size groups.'),
    N(16, 'Counts one more bouquet.', 'The last k open flowers form a bouquet.', 'made++ adds one.', 'Building the bouquets as arrays is not needed; only the count matters.', 'Counting completed groups.'),
    N(17, 'Starts a new run after the bouquet.', 'Each flower can be used in only one bouquet.', 'run = 0 so the next bouquet needs k fresh flowers.', 'Keeping the run would count overlapping bouquets wrongly.', 'Resetting a counter after a group is complete.'),
    N(20, 'Breaks the run at a flower that has not opened.', 'A closed flower splits the row, so a bouquet cannot cross it.', 'run = 0 throws away the partial run before the gap.', 'Forgetting this reset is the classic bug: it joins flowers that are not adjacent.', 'Counting runs that must be unbroken.'),
    N(23, 'Checks whether day mid gives at least m bouquets.', 'Waiting longer never closes a flower, so the answer to this test flips only once.', 'made >= m, as extra bouquets are fine.', 'Using === would reject days that give more than enough.', 'Monotone yes/no tests, which binary search on answers relies on.'),
    N(24, 'Records mid as the earliest working day so far.', 'It works, and any better answer must be earlier.', 'A plain assignment; later working candidates are always earlier.', 'Returning here would be wrong: an earlier day may also work.', 'Remembering the last candidate that passed.'),
    N(25, 'Moves the high end of the window below mid.', 'mid is recorded already; only earlier days can improve the answer.', 'hi = mid - 1 shrinks the window by at least one candidate.', 'hi = mid could leave the window unchanged and loop forever.', 'Searching for the smallest value that passes a test.'),
    N(27, 'Moves the low end of the window above mid.', 'mid gives too few bouquets, and every earlier day gives no more.', 'lo = mid + 1 drops mid and everything below it.', 'The mirror of line 25; without the + 1 the loop may never end.', 'Discarding candidates that fail a monotone test.'),
    N(30, 'Returns the earliest day with at least m bouquets.', 'The window is empty, so ans holds the last day that worked.', 'ans was set at least once, or kept its safe starting value.', 'Returning lo would also work here, but ans states the meaning.', 'The end of a search that tracks the best answer.'),
  ],
  complexity: { time: 'O(n log(max − min))', space: 'O(1)', reason: 'The window of days halves each pass, about log₂(max − min) passes, and each pass scans all n flowers once.' },
  teaching: {
    statement: 'A row of flowers is given by the day each one opens. A bouquet needs k flowers that are next to each other in the row and have all opened; each flower goes into at most one bouquet. Find the earliest day on which at least m bouquets can be made, or −1 if that can never happen.',
    inputFormat: 'A non-empty list of bloom days in row order, then k (flowers per bouquet) and m (bouquets wanted).',
    outputFormat: 'One whole number: the earliest day that allows m bouquets, or −1.',
    intuition: 'Flowers never close again, so a later day can only allow more bouquets. Days split into "too early" followed by "works", and binary search finds the first working day. The only check needed first is whether m · k flowers even exist.',
    bruteForce: 'Try every day from the first bloom to the last; on each, scan the row counting runs of k open flowers. The first day with m bouquets is the answer.',
    optimal: 'Binary search the day over min..max bloom day with the same row scan as the test: when it gives m bouquets, record mid and look earlier; otherwise look later.',
    edgeCases: ['m · k larger than the number of flowers: the answer is −1 at once.', 'k = 1: any m open flowers will do, so the answer is the m-th smallest bloom day.', 'A single flower with k = 1 and m = 1: its own bloom day.', 'A late flower in the middle can split the row and push the answer to its bloom day.'],
    mistakes: ['Forgetting to reset the run at a closed flower, which joins flowers that are not adjacent.', 'Skipping the m · k check and searching for an answer that does not exist.', 'Computing m · k in a 32-bit type when m and k are large: it can overflow.'],
    hints: ['If 5 bouquets can be made on day 10, can they be made on day 11?', 'Given a fixed day, how would you count the bouquets with one pass along the row?'],
    interview: 'Separate the two parts: a greedy left-to-right count of bouquets for a fixed day, and a binary search over days because that count never falls as the day rises. Do the impossibility check first.',
  },
  examples: [
    { name: 'A gap in the row', raw: { bloom: '7, 7, 7, 7, 13, 11, 12, 7', k: '3', m: '2' }, why: 'On day 11 the flower opening on day 12 splits the row; day 12 is the first that gives two bouquets.' },
    { name: 'Not enough flowers', raw: { bloom: '1, 10, 3, 10, 2', k: '2', m: '3' }, why: 'Three bouquets of two need six flowers but there are five: the answer is −1.' },
    { name: 'Needs the last flower', raw: { bloom: '2, 9, 4', k: '3', m: '1' }, why: 'All three flowers form the one bouquet, so the answer is the last bloom day, 9.' },
    { name: 'One flower', raw: { bloom: '3', k: '1', m: '1' }, why: 'The smallest garden: the single flower is the bouquet on day 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const bloom = Array.from({ length: n }, () => randInt(rand, 1, 20));
    const k = randInt(rand, 1, n);
    const m = rand() < 0.2 ? randInt(rand, 1, 8) : randInt(rand, 1, Math.max(1, Math.floor(n / k)));
    return { bloom: bloom.join(', '), k: S(k), m: S(m) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 146. Capacity to Ship Packages Within D Days
// ─────────────────────────────────────────────────────────────────────────────

export interface ShipIn {
  readonly weights: number[];
  readonly days: number;
}

/** The packages, with the ones on today's ship as a window and earlier days settled. */
function shipViz(weights: ReadonlyArray<number>, i: number, start: number): Viz {
  return arrayViz(weights, { marks: { i }, highlight: [i], range: start <= i ? [start, i] : null, settled: Array.from({ length: start }, (_, j) => j) });
}

const shipBrute: Approach<ShipIn, number> = {
  key: 'brute',
  name: 'Try every capacity from the heaviest package upwards',
  idea: 'For capacity c = heaviest, heaviest + 1, … load the packages in order, starting a new day whenever the next one would overflow, and stop at the first capacity that needs at most the allowed days. Correct, but it may try every capacity up to the total weight, where binary search needs about log of that range.',
  listing: `function solve({ weights, days }) {
  const low = Math.max(...weights);
  const total = weights.reduce((a, b) => a + b, 0);
  for (let cap = low; cap < total; cap++) {
    let used = 1;
    let load = 0;
    for (const w of weights) {
      if (load + w > cap) {
        used++;
        load = 0;
      }
      load += w;
    }
    if (used <= days) {
      return cap;
    }
  }
  return total;
}`,
  syntaxLines: [11, 13, 16, 17, 19],
  notes: [
    N(1, 'Declares solve over the package weights and the number of days.', 'The playground and the tests call solve with both in one object.', 'The weights are only read, in their given order.', 'This version tries capacities one by one; the optimal one halves the range.', 'A first, obviously correct answer to check a faster one against.'),
    N(2, 'Finds the heaviest package.', 'The ship must carry every package on its own, so no smaller capacity can work.', 'Math.max with the spread list returns the heaviest weight.', 'Starting at 1 also works but tries capacities that cannot carry some package.', 'Finding the lower end of the range of possible answers.'),
    N(3, 'Adds up all the weights.', 'With that capacity everything ships on day one, so it always works.', 'reduce adds the weights, starting from 0.', 'A for loop adding each weight does the same.', 'Finding the upper end of the range of possible answers.'),
    N(4, 'Tries the capacities from the heaviest package up to just below the total.', 'Smaller capacities come first, so the first one that works is the smallest.', 'cap stops before total, since total always works and is returned on line 18.', 'Looping up to total inclusive would need a return after the loop that is never reached.', 'Linear search over a range of possible answers.'),
    N(5, 'Starts counting days at 1.', 'Loading begins on the first day.', 'used is the number of days so far, including the current one.', 'Starting at 0 and adding one at the end works too but is easier to get wrong.', 'Counting groups while filling them greedily.'),
    N(6, 'Starts today\'s load at 0.', 'Nothing is on the ship yet.', 'load is the weight already on the ship today.', 'Tracking the remaining room instead of the load works the same way.', 'Greedy bin filling.'),
    N(7, 'Visits every package in order.', 'Packages must ship in the given order, so they are loaded in that order.', 'for...of reads the weights from first to last.', 'Sorting would break the order rule and give wrong answers.', 'Scanning items that must stay in sequence.'),
    N(8, 'Checks whether this package would overflow today\'s ship.', 'Today\'s total must stay within the capacity.', 'load + w > cap means adding it would go over.', 'Using >= would refuse a package that fills the ship exactly.', 'Greedy filling: close a group when the next item does not fit.'),
    N(9, 'Starts a new day.', 'The package does not fit today, so it waits for tomorrow\'s ship.', 'used++ counts the new day.', 'Filling greedily is safe: loading as much as fits each day never needs more days.', 'Opening a new group in greedy packing.'),
    N(10, 'Empties the ship for the new day.', 'Nothing from yesterday is on board.', 'load = 0 before this package is added on line 12.', 'Setting load = w here and skipping line 12 works too, but then line 12 needs an else.', 'Resetting a running total for a new group.'),
    N(12, 'Puts this package on today\'s ship.', 'It fits now, either today or as the first load of a new day.', 'load += w adds its weight.', 'cap is at least the heaviest package, so a single package always fits.', 'Adding an item to the current group.'),
    N(14, 'Checks whether this capacity needs at most the allowed days.', 'The answer is the smallest capacity that passes this test.', 'used <= days, as finishing early is fine.', 'Using === would reject capacities that finish early.', 'Checking one candidate answer against the rule it must meet.'),
    N(15, 'Returns cap, the first capacity that works.', 'Every smaller capacity was tried first and needed too many days.', 'return ends the function at once.', 'Recording cap and continuing would only find larger capacities.', 'Early exit at the first candidate that passes.'),
    N(18, 'Returns the total weight as the capacity.', 'Every smaller capacity failed, and this one ships everything in one day.', 'One day is always within the allowed days, which are at least 1.', 'Testing total inside the loop would reach the same answer with one more pass.', 'Falling back to an answer known to be valid.'),
  ],
  complexity: { time: 'O(n · (sum − max))', space: 'O(1)', reason: 'Up to sum − max capacities are tried, and each one loads all n packages once; only a few counters are stored.' },
  run({ weights, days }, t: Tracer) {
    const low = Math.max(...weights);
    const total = sumOf(weights);
    const line = (c?: number): Viz => candViz(low, total, { marks: { cap: c }, hot: c });
    t.emit('low', 2, `low = ${S(low)}: the heaviest package must fit on its own.`, candViz(low, total), [['low', low]]);
    t.emit('total', 3, `total = ${S(total)}: with this capacity everything ships on day one.`, line(), [['low', low], ['total', total]]);
    for (let cap = low; ; cap++) {
      const go = cap < total;
      t.emit('loop', 4, go ? `cap = ${S(cap)}: try a ship that carries ${S(cap)}.` : `cap = ${S(cap)} reached total: every smaller capacity needed too many days.`, line(go ? cap : undefined), [['cap', cap]]);
      if (!go) break;
      let used = 1;
      let load = 0;
      let start = 0;
      t.emit('used', 5, 'used = 1: loading starts on the first day.', arrayViz(weights), [['cap', cap], ['used', used]]);
      t.emit('load', 6, 'load = 0: the ship is empty.', arrayViz(weights), [['cap', cap], ['used', used], ['load', load]]);
      for (let i = 0; i < weights.length; i++) {
        const w = weights[i] ?? 0;
        const vars = (): Vars => [['cap', cap], ['i', i], ['used', used], ['load', load]];
        t.emit('package', 7, `Package ${S(i)} weighs ${S(w)}.`, shipViz(weights, i, start), vars());
        const over = load + w > cap;
        t.emit('fits?', 8, over ? `${S(load)} + ${S(w)} = ${S(load + w)} > ${S(cap)}: it does not fit today.` : `${S(load)} + ${S(w)} = ${S(load + w)} ≤ ${S(cap)}: it fits today.`, shipViz(weights, i, start), vars());
        if (over) {
          used++;
          start = i;
          t.emit('new-day', 9, `used = ${S(used)}: package ${S(i)} goes on the next day's ship.`, shipViz(weights, i, start), vars());
          load = 0;
          t.emit('empty', 10, 'load = 0: the new day starts with an empty ship.', shipViz(weights, i, start), vars());
        }
        load += w;
        t.emit('add', 12, `load = ${S(load)}: package ${S(i)} is on board.`, shipViz(weights, i, start), vars());
      }
      const ok = used <= days;
      t.emit('test', 14, ok ? `${S(used)} day(s) ≤ ${S(days)}: capacity ${S(cap)} works.` : `${S(used)} day(s) > ${S(days)}: capacity ${S(cap)} is too small.`, line(cap), [['cap', cap], ['used', used]]);
      if (ok) {
        t.emit('found', 15, `Return ${S(cap)}: the smallest capacity that ships in time.`, line(cap), [['answer', cap]]);
        return cap;
      }
    }
    t.emit('total-wins', 18, `Return ${S(total)}: every smaller capacity failed, and this one ships it all in one day.`, line(total), [['answer', total]]);
    return total;
  },
};

export const shipCapacity: AlgorithmDef<ShipIn, number> = {
  id: 'ship-capacity',
  title: 'Capacity to Ship Packages Within D Days',
  source: credit(297, 'Capacity to Ship Packages Within D Days', 146, 'capacity-to-ship-packages-within-d-days'),
  family: 'search-sort',
  catalogueIds: ['t0297'],
  optimalName: 'Binary search on the capacity',
  approaches: [shipBrute],
  fields: [
    { name: 'weights', label: 'Package weights', hint: 'Whole numbers from 1 to 9 in shipping order, commas between. Up to 6.' },
    { name: 'days', label: 'Days', hint: 'One whole number from 1 to the number of packages.' },
  ],
  limits: '1–6 packages weighing 1 to 9; days from 1 to the number of packages. (The original allows 5 × 10^4 packages weighing up to 500.)',
  parse(raw) {
    const ws = intList(raw['weights'], 'weights', { min: 1, max: 6, lo: 1, hi: 9 });
    if (!ws.ok) return ws;
    const d = intValue(raw['days'], 'days', 1, 6);
    if (!d.ok) return d;
    if (d.input > ws.input.length) return err('days', `days = ${S(d.input)} is more than the ${S(ws.input.length)} packages; at most one day per package is allowed.`);
    return { ok: true, input: { weights: ws.input, days: d.input } };
  },
  run({ weights, days }, t) {
    const low = Math.max(...weights);
    const total = sumOf(weights);
    let lo = low;
    let hi = total;
    let ans = hi;
    const line = (mid?: number): Viz => candViz(low, total, { marks: { lo, mid, hi, ans }, lo, hi, hot: mid });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['lo', lo], ['hi', hi], ['ans', ans]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('lo', 2, `lo = ${S(lo)}: the heaviest package must fit on its own.`, candViz(low, total, { marks: { lo } }), [['lo', lo]]);
    t.emit('hi', 3, `hi = ${S(hi)}: with this capacity everything ships on day one.`, candViz(low, total, { marks: { lo, hi }, lo, hi }), [['lo', lo], ['hi', hi]]);
    t.emit('ans', 4, `ans = ${S(hi)}: a capacity known to work, kept until a smaller one is found.`, line(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 5, go ? `Capacities ${S(lo)} to ${S(hi)} are still possible.` : `lo (${S(lo)}) has passed hi (${S(hi)}): nothing is left to test.`, line(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.emit('mid', 6, `mid = ${S(mid)}: test a ship that carries ${S(mid)}.`, line(mid), vars(mid));
      let used = 1;
      let load = 0;
      let start = 0;
      t.emit('used', 7, 'used = 1: loading starts on the first day.', arrayViz(weights), [...vars(mid), ['used', used]]);
      t.emit('load', 8, 'load = 0: the ship is empty.', arrayViz(weights), [...vars(mid), ['used', used], ['load', load]]);
      for (let i = 0; i < weights.length; i++) {
        const w = weights[i] ?? 0;
        const iv = (): Vars => [['mid', mid], ['i', i], ['used', used], ['load', load]];
        t.emit('package', 9, `Package ${S(i)} weighs ${S(w)}.`, shipViz(weights, i, start), iv());
        const over = load + w > mid;
        t.emit('fits?', 10, over ? `${S(load)} + ${S(w)} = ${S(load + w)} > ${S(mid)}: it does not fit today.` : `${S(load)} + ${S(w)} = ${S(load + w)} ≤ ${S(mid)}: it fits today.`, shipViz(weights, i, start), iv());
        if (over) {
          used++;
          start = i;
          t.emit('new-day', 11, `used = ${S(used)}: package ${S(i)} goes on the next day's ship.`, shipViz(weights, i, start), iv());
          load = 0;
          t.emit('empty', 12, 'load = 0: the new day starts with an empty ship.', shipViz(weights, i, start), iv());
        }
        load += w;
        t.emit('add', 14, `load = ${S(load)}: package ${S(i)} is on board.`, shipViz(weights, i, start), iv());
      }
      const ok = used <= days;
      t.emit('test', 16, ok ? `${S(used)} day(s) ≤ ${S(days)}: capacity ${S(mid)} works.` : `${S(used)} day(s) > ${S(days)}: capacity ${S(mid)} is too small.`, line(mid), [...vars(mid), ['used', used]]);
      if (ok) {
        ans = mid;
        t.emit('take', 17, `ans = ${S(mid)}: the smallest working capacity so far.`, line(mid), vars(mid));
        hi = mid - 1;
        t.emit('left', 18, `hi = ${S(hi)}: look for an even smaller capacity that still works.`, line(), vars());
      } else {
        lo = mid + 1;
        t.emit('right', 20, `lo = ${S(lo)}: ${S(mid)} and every smaller capacity need too many days.`, line(), vars());
      }
    }
    t.emit('done', 23, `Return ${S(ans)}: the smallest capacity that ships within ${S(days)} day(s).`, line(), vars());
    return ans;
  },
  oracle({ weights, days }) {
    // Independent: for each capacity from the heaviest up, build the day loads explicitly.
    const total = weights.reduce((a, b) => a + b, 0);
    for (let c = Math.max(...weights); c <= total; c++) {
      const loads: number[] = [0];
      for (const w of weights) {
        const last = loads.length - 1;
        const cur = loads[last] ?? 0;
        if (cur + w > c) loads.push(w);
        else loads[last] = cur + w;
      }
      if (loads.length <= days) return c;
    }
    return total;
  },
  format: (o) => S(o),
  listing: `function solve({ weights, days }) {
  let lo = Math.max(...weights);
  let hi = weights.reduce((a, b) => a + b, 0);
  let ans = hi;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    let used = 1;
    let load = 0;
    for (const w of weights) {
      if (load + w > mid) {
        used++;
        load = 0;
      }
      load += w;
    }
    if (used <= days) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return ans;
}`,
  syntaxLines: [13, 15, 19, 21, 22, 24],
  notes: [
    N(1, 'Declares solve over the package weights and the number of days.', 'The playground and the tests call solve with both in one object.', 'The weights are only read, in their given order.', 'A plain function is enough; nothing outlives one call.', 'Sizing a truck, a batch or a server so a fixed queue clears by a deadline.'),
    N(2, 'Sets the smallest candidate capacity to the heaviest package.', 'Every package must fit on the ship by itself, so nothing smaller can work.', 'Math.max with the spread list returns the heaviest weight.', 'Starting at 1 also works but tests capacities that cannot carry some package.', 'Binary search over a range of answers rather than over a list.'),
    N(3, 'Sets the largest candidate capacity to the total weight.', 'With that capacity everything ships on day one, so it always works.', 'reduce adds the weights, starting from 0.', 'Any larger bound also works but adds useless candidates.', 'Picking a safe upper bound before searching on the answer.'),
    N(4, 'Starts the answer at the total weight.', 'That capacity always works, since days is at least 1.', 'It is replaced each time a smaller working capacity is found.', 'Starting at -1 would also work, but there is always an answer here.', 'Searches that remember the best candidate that passed a test.'),
    N(5, 'Loops while at least one candidate capacity is left.', 'When lo passes hi every candidate has been ruled in or out.', 'lo === hi still leaves one candidate, so the test is <=.', 'With < the last remaining candidate would be skipped.', 'Every inclusive-window binary search.'),
    N(6, 'Picks the middle candidate capacity.', 'Testing the middle rules out about half the capacities either way.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(7, 'Starts counting days at 1 for this capacity.', 'Loading begins on the first day.', 'used is the number of days so far, including the current one.', 'Starting at 0 and adding one at the end works too but is easier to get wrong.', 'Counting groups while filling them greedily.'),
    N(8, 'Starts today\'s load at 0.', 'Nothing is on the ship yet.', 'load is the weight already on the ship today.', 'Tracking the remaining room instead of the load works the same way.', 'Greedy bin filling.'),
    N(9, 'Visits every package in order.', 'Packages must ship in the given order, so they are loaded in that order.', 'for...of reads the weights from first to last.', 'Sorting would break the order rule and give wrong answers.', 'Scanning items that must stay in sequence.'),
    N(10, 'Checks whether this package would overflow today\'s ship.', 'Today\'s total must stay within the capacity mid.', 'load + w > mid means adding it would go over.', 'Using >= would refuse a package that fills the ship exactly.', 'Greedy filling: close a group when the next item does not fit.'),
    N(11, 'Starts a new day.', 'The package does not fit today, so it waits for tomorrow\'s ship.', 'used++ counts the new day.', 'Filling greedily is safe: loading as much as fits each day never needs more days.', 'Opening a new group in greedy packing.'),
    N(12, 'Empties the ship for the new day.', 'Nothing from yesterday is on board.', 'load = 0 before this package is added on line 14.', 'Setting load = w here and skipping line 14 works too, but then line 14 needs an else.', 'Resetting a running total for a new group.'),
    N(14, 'Puts this package on today\'s ship.', 'It fits now, either today or as the first load of a new day.', 'load += w adds its weight.', 'mid is at least the heaviest package, so a single package always fits.', 'Adding an item to the current group.'),
    N(16, 'Checks whether this capacity needs at most the allowed days.', 'A bigger ship never needs more days, so the answer to this test flips only once.', 'used <= days, as finishing early is fine.', 'Using === would reject capacities that finish early.', 'Monotone yes/no tests, which binary search on answers relies on.'),
    N(17, 'Records mid as the smallest working capacity so far.', 'It works, and any better answer must be smaller.', 'A plain assignment; later working candidates are always smaller.', 'Returning here would be wrong: a smaller capacity may also work.', 'Remembering the last candidate that passed.'),
    N(18, 'Moves the high end of the window below mid.', 'mid is recorded already; only smaller capacities can improve the answer.', 'hi = mid - 1 shrinks the window by at least one candidate.', 'hi = mid could leave the window unchanged and loop forever.', 'Searching for the smallest value that passes a test.'),
    N(20, 'Moves the low end of the window above mid.', 'mid needs too many days, and every smaller ship needs at least as many.', 'lo = mid + 1 drops mid and everything below it.', 'The mirror of line 18; without the + 1 the loop may never end.', 'Discarding candidates that fail a monotone test.'),
    N(23, 'Returns the smallest capacity that ships within the allowed days.', 'The window is empty, so ans holds the last capacity that worked.', 'ans was set at least once, or kept its safe starting value.', 'Returning lo would also work here, but ans states the meaning.', 'The end of a search that tracks the best answer.'),
  ],
  complexity: { time: 'O(n log(sum − max))', space: 'O(1)', reason: 'The window of capacities halves each pass, about log₂(sum − max) passes, and each pass loads all n packages once.' },
  teaching: {
    statement: 'Packages with given weights must be shipped in their listed order. Each day the ship carries the next few packages in order, as long as their total stays within its capacity. Find the smallest whole capacity that ships every package within the given number of days.',
    inputFormat: 'A non-empty list of package weights in shipping order, then days (from 1 to the number of packages).',
    outputFormat: 'One whole number: the smallest capacity that ships everything in time.',
    intuition: 'A bigger ship never needs more days. So capacities split into "too small" followed by "works", and binary search finds the first that works. For a fixed capacity, loading greedily (as much as fits each day) gives the fewest days.',
    bruteForce: 'Try every capacity from the heaviest package up to the total weight, loading greedily each time; the first that needs at most the allowed days wins.',
    optimal: 'Binary search the capacity over heaviest..total with the same greedy loading as the test: when it fits in the days, record mid and look smaller; otherwise look larger.',
    edgeCases: ['days = 1: the answer is the total weight.', 'days equal to the number of packages: the answer is the heaviest package.', 'A single package: its own weight.', 'A heavy package in the middle forces a day boundary on both sides of it.'],
    mistakes: ['Starting the search below the heaviest package: some package could then never be loaded.', 'Sorting the packages: the order is fixed by the problem.', 'Counting days from 0 and forgetting the last partly filled day.'],
    hints: ['If a ship of 15 finishes in time, does a ship of 16?', 'For a fixed capacity, why is "load as much as fits each day" the best plan?'],
    interview: 'Name the range (heaviest to total), the greedy check for a fixed capacity and why it is optimal, then the binary search for the smallest passing capacity. It is the same pattern as splitting an array to minimise the largest sum.',
  },
  examples: [
    { name: 'Three days', raw: { weights: '3, 2, 2, 4, 1, 4', days: '3' }, why: 'Capacity 6 gives loads 5, 6 and 5; capacity 5 needs four days. The search goes both ways.' },
    { name: 'One day', raw: { weights: '3, 2, 2, 4, 1, 4', days: '1' }, why: 'Everything must go at once, so the answer is the total weight, 16.' },
    { name: 'One package', raw: { weights: '9', days: '1' }, why: 'The smallest input: the heaviest package and the total are the same.' },
    { name: 'A day per package', raw: { weights: '5, 1, 8, 2', days: '4' }, why: 'With one day per package the heaviest package, 8, is enough.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const weights = Array.from({ length: n }, () => randInt(rand, 1, 9));
    return { weights: weights.join(', '), days: S(randInt(rand, 1, n)) };
  },
};
