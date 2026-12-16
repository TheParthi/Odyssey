import { err, intList, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from './kit.js';

/**
 * The A2Z sheet's sieve problems that answer many queries (Odyssey sheet positions 494–495):
 * prime factorisation of many numbers with a smallest-prime-factor sieve, and counting primes in
 * many ranges with a sieve plus prefix counts.
 */

const S = String;
const list = (a: ReadonlyArray<number>) => `[${a.join(', ')}]`;

// ───────────────────────────── 494. Prime factorisation of many numbers ─────────────────────────────

interface Qs {
  readonly queries: number[];
}
type Factors = number[][];

const factorBrute: Approach<Qs, Factors> = {
  key: 'brute',
  name: 'Trial division for each number',
  idea: 'Factorise every query on its own: divide out 2, 3, 4, … while d × d ≤ x, and whatever is left above 1 is a prime factor. Each number costs up to √x divisions, and nothing is shared between queries.',
  listing: `function solve({ queries }) {
  const out = [];
  for (const q of queries) {
    const f = [];
    let x = q;
    for (let d = 2; d * d <= x; d++) {
      while (x % d === 0) {
        f.push(d);
        x /= d;
      }
    }
    if (x > 1) {
      f.push(x);
    }
    out.push(f);
  }
  return out;
}`,
  syntaxLines: [10, 11, 14, 16, 18],
  notes: [
    N(1, 'Declares the function and takes the list of numbers to factorise.', 'Every query gets its own list of prime factors, in the same order as the queries.', 'queries is only read; each number is copied into x before it is divided.', 'The same input as the sieve version, so both can be compared on any list.', 'Factorising a handful of numbers without any precomputation.'),
    N(2, 'Creates the list of answers.', 'One inner list per query is returned, in query order.', 'Each finished factor list is pushed onto it.', 'Collecting answers in order needs no sorting later.', 'Answering several queries one after another.'),
    N(3, 'Takes each query in turn.', 'Each number is factorised from scratch.', 'A for…of loop over the values of the list.', 'Nothing learned from one query helps the next, which is the weakness here.', 'Processing independent queries.'),
    N(4, 'Starts an empty list of factors for this number.', 'The factors are collected smallest first as they are divided out.', 'A fresh array for every query.', 'An array keeps repeated factors, which the answer needs.', 'Building one answer per query.'),
    N(5, 'Copies the number into x, which will shrink.', 'Each prime factor found is divided out of x.', 'x starts equal to q and ends at 1 or at one last prime.', 'Working on a copy keeps q readable in the trace.', 'Peeling factors off a number.'),
    N(6, 'Tries divisors d from 2 while d × d ≤ x.', 'If x had no factor up to √x, x itself is prime.', 'd * d <= x is re-checked as x shrinks, which stops the loop early.', 'Stopping at √x instead of x is what makes trial division practical.', 'Trial division of a single number.'),
    N(7, 'Divides out d as many times as it fits.', 'A prime can appear several times, as in 2 × 2 × 3.', 'x % d === 0 means d divides x exactly.', 'A while, not an if, so repeated factors are all found.', 'Extracting a prime with its multiplicity.'),
    N(8, 'Records d as a prime factor.', 'Composite d never divide here: their prime parts were removed earlier.', 'push keeps the factors in increasing order.', 'Recording before dividing keeps the two steps clear.', 'Collecting factors as they are found.'),
    N(9, 'Divides d out of x.', 'The rest of x still needs to be factorised.', 'x /= d leaves a whole number because d divided x exactly.', 'Shrinking x also shrinks the √x bound of the outer loop.', 'Peeling one factor off a number.'),
    N(12, 'Checks whether something above 1 is left over.', 'A leftover above 1 has no factor up to its square root, so it is a prime.', 'x > 1 after the loop means one large prime factor remains.', 'Without this, numbers like 2 × 13 would lose their 13.', 'Finishing trial division.'),
    N(13, 'Records the leftover prime.', 'It is the largest prime factor and appears once.', 'push adds it at the end, keeping the order increasing.', 'Handling it outside the loop avoids trying every d up to x.', 'Recording the last factor.'),
    N(15, 'Stores this number\'s factor list.', 'Its factorisation is complete.', 'push keeps the answers in query order.', 'One list per query, as the task asks.', 'Collecting per-query answers.'),
    N(17, 'Returns every factor list.', 'Every query has been factorised.', 'A list of lists, in the order the queries came.', 'The same output as the sieve version.', 'The end of a batch of queries.'),
  ],
  complexity: { time: 'O(Q·√U)', space: 'O(1)', reason: 'Each of the Q queries does up to √U trial divisions, where U is the largest number. Apart from the answers nothing is stored.' },
  run({ queries }, t) {
    const out: number[][] = [];
    let qi: number | null = null;
    const pic = (): Viz => arrayViz(queries, { highlight: qi === null ? [] : [qi], marks: qi === null ? {} : { q: qi }, settled: Array.from({ length: out.length }, (_, k) => k) });
    t.emit('init', 2, 'No answers yet; each query will add one list of prime factors.', pic(), [['out', '[]']]);
    for (let k = 0; k < queries.length; k++) {
      const q = queries[k] ?? 2;
      qi = k;
      t.emit('query', 3, `Query ${S(k + 1)}: factorise ${S(q)} from scratch.`, pic(), [['q', q]]);
      const f: number[] = [];
      t.emit('list', 4, `Start an empty factor list for ${S(q)}.`, pic(), [['f', list(f)]]);
      let x = q;
      t.emit('copy', 5, `x = ${S(x)}; prime factors will be divided out of it.`, pic(), [['x', x]]);
      for (let d = 2; ; d++) {
        const go = d * d <= x;
        t.emit('divisor', 6, go ? `Try d = ${S(d)}: ${S(d)} × ${S(d)} = ${S(d * d)} ≤ ${S(x)}.` : `d = ${S(d)}: ${S(d * d)} > ${S(x)}, so stop trying divisors.`, pic(), [['x', x], ['d', d]]);
        if (!go) break;
        for (;;) {
          const fits = x % d === 0;
          t.emit('test', 7, fits ? `${S(d)} divides ${S(x)}.` : `${S(d)} does not divide ${S(x)} (remainder ${S(x % d)}).`, pic(), [['x', x], ['d', d]]);
          if (!fits) break;
          f.push(d);
          t.emit('push', 8, `Record the factor ${S(d)}: f = ${list(f)}.`, pic(), [['f', list(f)]]);
          x /= d;
          t.emit('divide', 9, `Divide it out: x = ${S(x)}.`, pic(), [['x', x]]);
        }
      }
      t.emit('left', 12, x > 1 ? `${S(x)} is left over and has no smaller factor, so it is prime.` : 'x reached 1: every factor has been divided out.', pic(), [['x', x]]);
      if (x > 1) {
        f.push(x);
        t.emit('push-left', 13, `Record the leftover prime ${S(x)}: f = ${list(f)}.`, pic(), [['f', list(f)]]);
      }
      out.push(f);
      t.emit('answer', 15, `Done with ${S(q)}: ${S(q)} = ${f.join(' × ')}.`, pic(), [['f', list(f)]]);
    }
    qi = null;
    t.emit('done', 17, `All ${S(queries.length)} quer${queries.length === 1 ? 'y is' : 'ies are'} factorised.`, pic(), [['out', out.map(list).join(' ')]]);
    return out;
  },
};

export const primeFactorisation: AlgorithmDef<Qs, Factors> = {
  id: 'prime-factorisation',
  title: 'Prime factorisation of many numbers',
  source: credit(834, 'Prime factorisation of a Number', 494, 'prime-factorisation-of-a-number'),
  family: 'math',
  catalogueIds: ['t0834'],
  fields: [{ name: 'queries', label: 'Numbers', hint: '1 to 6 whole numbers, each from 2 to 40.' }],
  limits: '1–6 numbers, each from 2 to 40. (The original allows 100,000 queries up to 200,000; Odyssey keeps the table small enough to draw and the trace short.)',
  parse(raw) {
    const q = intList(raw['queries'], 'queries', { min: 1, max: 6, lo: 2, hi: 40 });
    if (!q.ok) return q;
    return { ok: true, input: { queries: q.input } };
  },
  optimalName: 'Smallest-prime-factor sieve, then divide down',
  approaches: [factorBrute],
  listing: `function solve({ queries }) {
  const max = Math.max(...queries);
  const spf = new Array(max + 1).fill(0);
  for (let p = 2; p <= max; p++) {
    if (spf[p] !== 0) {
      continue;
    }
    for (let m = p; m <= max; m += p) {
      if (spf[m] === 0) {
        spf[m] = p;
      }
    }
  }
  const out = [];
  for (const q of queries) {
    const f = [];
    let x = q;
    while (x > 1) {
      f.push(spf[x]);
      x /= spf[x];
    }
    out.push(f);
  }
  return out;
}`,
  syntaxLines: [7, 11, 12, 13, 21, 23, 25],
  notes: [
    N(1, 'Declares the function and takes the list of numbers to factorise.', 'Many numbers are factorised, so shared preparation pays off.', 'queries is only read; each number is copied before it is divided.', 'A sieve built once serves every query, unlike trial division per number.', 'Factorising many numbers that share an upper bound.'),
    N(2, 'Finds the largest number asked about.', 'The table only needs to reach that far.', 'Math.max over the spread list.', 'Sizing to the largest query avoids wasted work.', 'Sizing a precomputed table.'),
    N(3, 'Creates the smallest-prime-factor table, all zeros.', 'spf[k] will hold the smallest prime that divides k; 0 means not set yet.', 'max + 1 slots so index k is the number k.', 'Storing a factor instead of a yes/no flag lets the table factorise, not only test.', 'Any sieve that must answer "what divides k?".'),
    N(4, 'Walks the numbers from 2 upward.', 'When p is reached, every smaller prime has already marked its multiples.', 'p goes from 2 to max.', 'An increasing scan, so the first prime to reach a number is its smallest.', 'Building a sieve.'),
    N(5, 'Checks whether p already has a smallest prime factor.', 'If a smaller prime set it, p is composite and its multiples are handled.', 'A non-zero entry means some smaller prime divides p.', 'An untouched entry at p means p is prime.', 'Filtering in a sieve.'),
    N(6, 'Skips the composite p.', 'Its multiples are also multiples of its smallest prime, already marked.', 'continue moves to the next p.', 'Skipping composites keeps the sieve near O(n log log n).', 'Skipping work a smaller prime has done.'),
    N(8, 'Visits every multiple of the prime p, starting at p itself.', 'p is the smallest prime factor of itself, and maybe of its multiples.', 'm steps by p up to max.', 'Starting at p (not p × p) so that spf[p] = p is written too.', 'Marking multiples in a sieve.'),
    N(9, 'Checks whether this multiple still has no factor recorded.', 'Only the first, smallest prime to reach m should be kept.', 'spf[m] === 0 means no smaller prime divides m.', 'Keeping the first write is what makes the entry the smallest.', 'Keeping the first value written.'),
    N(10, 'Records p as the smallest prime factor of m.', 'Primes are visited in increasing order, so p is the smallest that divides m.', 'Writes p into the table.', 'One write per number in total, however many primes divide it.', 'Filling a smallest-prime-factor table.'),
    N(14, 'Creates the list of answers.', 'One factor list per query is returned, in query order.', 'Each finished factor list is pushed onto it.', 'Collecting answers in order needs no sorting later.', 'Answering several queries one after another.'),
    N(15, 'Takes each query in turn.', 'The table is ready, so each query is now cheap.', 'A for…of loop over the values of the list.', 'All the hard work was shared in the sieve above.', 'Answering many queries from one table.'),
    N(16, 'Starts an empty list of factors for this number.', 'The factors are collected smallest first.', 'A fresh array for every query.', 'An array keeps repeated factors, which the answer needs.', 'Building one answer per query.'),
    N(17, 'Copies the number into x, which will shrink to 1.', 'Each step divides one prime factor out of x.', 'x starts equal to q.', 'Working on a copy keeps q readable.', 'Peeling factors off a number.'),
    N(18, 'Keeps dividing while something is left.', 'x = 1 means every prime factor has been taken out.', 'Each pass removes at least a factor 2, so there are at most log₂ q passes.', 'A while because the number of factors is not known in advance.', 'Factorising with a smallest-prime-factor table.'),
    N(19, 'Records the smallest prime factor of the current x.', 'The smallest factor of what is left is the next factor in increasing order.', 'Reads spf[x] from the table.', 'One table read replaces a whole trial-division search.', 'Reading a factor from a precomputed table.'),
    N(20, 'Divides that factor out of x.', 'The rest of x still needs to be factorised.', 'x /= spf[x] leaves a whole number because spf[x] divides x.', 'Dividing by the same table value just read keeps the two in step.', 'Peeling one factor off a number.'),
    N(22, 'Stores this number\'s factor list.', 'Its factorisation is complete.', 'push keeps the answers in query order.', 'One list per query, as the task asks.', 'Collecting per-query answers.'),
    N(24, 'Returns every factor list.', 'Every query has been factorised.', 'A list of lists, in the order the queries came.', 'The same output as the trial-division version.', 'The end of a batch of queries.'),
  ],
  complexity: { time: 'O(U log log U + Q log U)', space: 'O(U)', reason: 'The sieve over numbers up to U costs U log log U once; then each query divides at most log₂ U times. The table holds U + 1 entries.' },
  run({ queries }, t) {
    const max = Math.max(...queries);
    const spf: number[] = Array.from({ length: max + 1 }, () => 0);
    let marks: Record<string, number> = {};
    let hl: number[] = [];
    const pic = (): Viz => arrayViz(spf, { marks, highlight: hl });
    t.emit('max', 2, `The largest query is ${S(max)}, so the table runs from 0 to ${S(max)}.`, pic(), [['max', max]]);
    t.emit('table', 3, `spf has ${S(max + 1)} slots, all 0: no smallest prime factor is known yet.`, pic(), [['max', max]]);
    for (let p = 2; p <= max; p++) {
      marks = { p };
      hl = [p];
      t.emit('next', 4, `Next number: p = ${S(p)}.`, pic(), [['p', p]]);
      const done = spf[p] !== 0;
      t.emit('check', 5, done ? `spf[${S(p)}] = ${S(spf[p] ?? 0)} is already set: ${S(p)} is not prime.` : `spf[${S(p)}] is still 0: no smaller prime divides ${S(p)}, so it is prime.`, pic(), [['p', p]]);
      if (done) {
        t.emit('skip', 6, `Skip ${S(p)}; its smallest prime already marked its multiples.`, pic(), [['p', p]]);
        continue;
      }
      t.emit('multiples', 8, `Walk the multiples of ${S(p)}: ${S(p)}${2 * p <= max ? `, ${S(2 * p)}, …` : ''} up to ${S(max)}.`, pic(), [['p', p]]);
      for (let m = p; m <= max; m += p) {
        marks = { p, m };
        hl = [m];
        if (spf[m] === 0) {
          t.emit('test', 9, `${S(m)} is a multiple of ${S(p)} with no factor recorded yet.`, pic(), [['p', p], ['m', m]]);
          spf[m] = p;
          t.emit('set', 10, `spf[${S(m)}] = ${S(p)}.`, pic(), [['p', p], ['m', m]]);
        } else {
          t.emit('test', 9, `${S(m)} already has spf = ${S(spf[m] ?? 0)}, a smaller prime: leave it.`, pic(), [['p', p], ['m', m]]);
        }
      }
    }
    const out: number[][] = [];
    marks = {};
    hl = [];
    t.emit('answers', 14, 'The table is ready. Now answer the queries, one list each.', pic(), [['out', '[]']]);
    for (const q of queries) {
      marks = { q };
      hl = [q];
      t.emit('query', 15, `Query: factorise ${S(q)}.`, pic(), [['q', q]]);
      const f: number[] = [];
      t.emit('list', 16, `Start an empty factor list for ${S(q)}.`, pic(), [['f', list(f)]]);
      let x = q;
      t.emit('copy', 17, `x = ${S(x)}; its factors will be divided out one by one.`, pic(), [['x', x]]);
      for (;;) {
        marks = { x };
        hl = [x];
        t.emit('while', 18, x > 1 ? `x = ${S(x)} is above 1: more factors remain.` : 'x = 1: every factor has been divided out.', pic(), [['x', x]]);
        if (x <= 1) break;
        const s = spf[x] ?? 1;
        f.push(s);
        t.emit('push', 19, `spf[${S(x)}] = ${S(s)}: record ${S(s)}, f = ${list(f)}.`, pic(), [['f', list(f)]]);
        x /= s;
        t.emit('divide', 20, `Divide it out: x = ${S(x)}.`, pic(), [['x', x]]);
      }
      out.push(f);
      t.emit('answer', 22, `Done with ${S(q)}: ${S(q)} = ${f.join(' × ')}.`, pic(), [['f', list(f)]]);
    }
    marks = {};
    hl = [];
    t.emit('done', 24, `All ${S(queries.length)} quer${queries.length === 1 ? 'y is' : 'ies are'} factorised.`, pic(), [['out', out.map(list).join(' ')]]);
    return out;
  },
  oracle({ queries }) {
    // Divide by every number from 2 upward; composite divisors can never divide what is left.
    return queries.map((q) => {
      const f: number[] = [];
      let x = q;
      for (let d = 2; x > 1; d++) {
        while (x % d === 0) {
          f.push(d);
          x /= d;
        }
      }
      return f;
    });
  },
  format: (o) => `[${o.map(list).join(', ')}]`,
  teaching: {
    statement: 'Given a list of whole numbers, each at least 2, return the prime factorisation of every one: its prime factors in increasing order, each repeated as many times as it divides the number. Keep the answers in the same order as the queries.',
    inputFormat: 'A list of whole numbers, each 2 or more.',
    outputFormat: 'One list of prime factors per number, smallest first, with repeats.',
    intuition: 'If you knew the smallest prime factor of every number, factorising would be easy: take that factor, divide it out, and look up the smallest prime factor of what is left. A sieve can fill that table for every number at once.',
    bruteForce: 'Trial-divide each query by 2, 3, 4, … while d × d ≤ x, and keep any leftover above 1 as a prime: O(√U) per query.',
    optimal: 'Build a smallest-prime-factor table with a sieve up to the largest query, then factorise each query by repeated lookups and divisions: O(U log log U) once, then O(log U) per query.',
    edgeCases: ['A prime query: its list is just the prime itself.', 'A power of two: the same factor repeated, such as 2 × 2 × 2 × 2 × 2.', 'A number with one large prime factor left after the loop, such as 3 × 13.'],
    mistakes: ['Listing each prime once instead of as many times as it divides the number.', 'Forgetting the leftover prime above √x in trial division.', 'Starting the sieve\'s marking at p × p, which leaves spf[p] unset for primes and composites like 2p.'],
    hints: ['If you had the smallest prime factor of every number, how would you factorise 36?', 'How can one pass over the numbers record, for each one, the first prime that reaches it?', 'Why must the sieve here mark multiples starting at p itself?'],
    interview: 'Start with trial division up to √x and its leftover-prime rule, then show the smallest-prime-factor sieve for many queries, quote O(U log log U) build and O(log U) per query, and note the memory trade-off.',
  },
  examples: [
    { name: 'Mixed numbers', raw: { queries: '36 7 30 2' }, why: '36 = 2 × 2 × 3 × 3 repeats factors, 7 and 2 are prime, and 30 = 2 × 3 × 5.' },
    { name: 'Repeated factor and a leftover prime', raw: { queries: '32 39' }, why: '32 is 2 five times; 39 leaves 13 after dividing by 3, which trial division records after its loop.' },
    { name: 'One prime', raw: { queries: '37' }, why: 'A prime has itself as its only factor; the sieve walks every number up to 37.' },
    { name: 'Smallest query', raw: { queries: '2' }, why: 'The table has slots 0 to 2 and 2 is its own smallest prime factor.' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, 6);
    return { queries: Array.from({ length: k }, () => S(randInt(rand, 2, 40))).join(' ') };
  },
};

// ───────────────────────────── 495. Count primes in many ranges L to R ─────────────────────────────

interface Ranges {
  readonly queries: Array<[number, number]>;
}
type Mark = 'none' | 'unknown' | 'prime' | 'composite';
const MAX_R = 20;
const MAX_Q = 3;

const rangeBrute: Approach<Ranges, number[]> = {
  key: 'brute',
  name: 'Trial division for every number of every range',
  idea: 'For each range, test every number from L to R by trial division up to its square root and count the primes. Overlapping ranges are tested again from scratch, so the cost is about (R − L + 1) × √R per query.',
  listing: `function solve({ queries }) {
  const out = [];
  for (const [l, r] of queries) {
    let count = 0;
    for (let x = Math.max(l, 2); x <= r; x++) {
      let prime = true;
      for (let d = 2; d * d <= x; d++) {
        if (x % d === 0) {
          prime = false;
          break;
        }
      }
      if (prime) {
        count++;
      }
    }
    out.push(count);
  }
  return out;
}`,
  syntaxLines: [11, 12, 15, 16, 18, 20],
  notes: [
    N(1, 'Declares the function and takes the list of ranges.', 'Each range [L, R] needs its own count of primes.', 'Each query is a pair of whole numbers with L ≤ R.', 'The same input as the sieve version, so both can be compared on any list.', 'Answering a few range questions without precomputation.'),
    N(2, 'Creates the list of answers.', 'One count per range is returned, in query order.', 'Each finished count is pushed onto it.', 'Collecting answers in order needs no sorting later.', 'Answering several queries one after another.'),
    N(3, 'Takes each range in turn, unpacking L and R.', 'Every range is counted from scratch.', 'Array destructuring names the two ends.', 'Nothing learned from one range helps the next, which is the weakness here.', 'Processing independent queries.'),
    N(4, 'Starts this range\'s prime count at 0.', 'Nothing has been counted before the scan starts.', 'A let that grows inside the loop.', 'A fresh counter per query keeps the answers separate.', 'Counting matches in a range.'),
    N(5, 'Walks every number x from L to R, skipping 0 and 1.', 'Every number in the range has to be judged.', 'Math.max(l, 2) starts at 2 when L is 1, since 1 is not prime.', 'Starting at 2 avoids a special case for 1 inside the test.', 'Scanning an inclusive range.'),
    N(6, 'Assumes x is prime until a divisor shows otherwise.', 'The inner loop only has to look for evidence against x.', 'A boolean flag set to true before the divisor search.', 'A helper returning early would avoid the flag but hide the loop.', 'Searching for a counterexample.'),
    N(7, 'Tries divisors d from 2 while d × d ≤ x.', 'In any factor pair of x, the smaller member is at most √x.', 'd * d <= x avoids computing a square root with floats.', 'Going up to x − 1 would give the same answer more slowly.', 'Trial division of a single number.'),
    N(8, 'Checks whether d divides x exactly.', 'One divisor proves x is not prime.', 'x % d === 0 means dividing leaves no remainder.', 'The remainder operator is the direct divisibility test.', 'Any divisibility check.'),
    N(9, 'Marks x as not prime.', 'A divisor was found, so x is composite.', 'Sets the flag to false for the check after the loop.', 'A flag keeps the result available after the loop ends.', 'Recording a counterexample.'),
    N(10, 'Stops testing divisors of x.', 'More divisors would not change the verdict.', 'break leaves the inner loop only; the scan goes on.', 'Without it the loop would run to the end for nothing.', 'Early exit from a search.'),
    N(13, 'Checks whether x survived every test.', 'Only primes are counted.', 'Reads the flag set by the inner loop.', 'Keeps the decision separate from the search.', 'Acting on the result of a search.'),
    N(14, 'Counts x as a prime in this range.', 'No divisor was found, so x is prime.', 'count++ adds one to the counter.', 'A running count is all the answer needs.', 'Counting matches in a range.'),
    N(17, 'Stores this range\'s count.', 'Every number from L to R has been judged.', 'push keeps the answers in query order.', 'One number per query, as the task asks.', 'Collecting per-query answers.'),
    N(19, 'Returns every count.', 'Every range has been counted.', 'One number per query, in the order the queries came.', 'The same output as the sieve version.', 'The end of a batch of queries.'),
  ],
  complexity: { time: 'O(Q·(R − L + 1)·√R)', space: 'O(1)', reason: 'Each of the Q queries tests up to R − L + 1 numbers, each with up to √R divisions. Apart from the answers nothing is stored.' },
  run({ queries }, t) {
    const max = Math.max(...queries.map(([, r]) => r));
    let marks: Mark[] = [];
    let current: number | null = null;
    let hit: number | null = null;
    const pic = (): Viz => ({ kind: 'sieve', n: max, marks, current, hit });
    const fresh = (): Mark[] => Array.from({ length: max + 1 }, (_, k) => (k < 2 ? 'none' : 'unknown'));
    marks = fresh();
    const out: number[] = [];
    t.emit('init', 2, 'No answers yet; each range will add one count.', pic(), [['out', '[]']]);
    for (const [l, r] of queries) {
      marks = fresh();
      current = null;
      hit = null;
      t.emit('query', 3, `Range [${S(l)}, ${S(r)}]: every number in it is tested from scratch.`, pic(), [['l', l], ['r', r]]);
      let count = 0;
      t.emit('count', 4, 'count = 0 for this range.', pic(), [['count', count]]);
      for (let x = Math.max(l, 2); x <= r; x++) {
        current = x;
        hit = null;
        t.emit('candidate', 5, `Test x = ${S(x)}.`, pic(), [['x', x], ['count', count]]);
        let prime = true;
        t.emit('assume', 6, `Assume ${S(x)} is prime until a divisor turns up.`, pic(), [['prime', true]]);
        for (let d = 2; ; d++) {
          const go = d * d <= x;
          if (!go) {
            if (d === 2) t.emit('inner', 7, `2 × 2 = 4 > ${S(x)}: there are no divisors to try.`, pic(), [['x', x]]);
            break;
          }
          hit = d;
          t.emit('inner', 7, `Try d = ${S(d)} (${S(d)} × ${S(d)} = ${S(d * d)} ≤ ${S(x)}).`, pic(), [['x', x], ['d', d]]);
          const divides = x % d === 0;
          t.emit('test', 8, divides ? `${S(d)} divides ${S(x)}.` : `${S(x)} % ${S(d)} = ${S(x % d)}: not a divisor.`, pic(), [['x', x], ['d', d]]);
          if (divides) {
            prime = false;
            marks[x] = 'composite';
            t.emit('not', 9, `${S(x)} is not prime.`, pic(), [['prime', false]]);
            t.emit('break', 10, `Stop testing ${S(x)}; one divisor is enough.`, pic(), [['x', x]]);
            break;
          }
        }
        hit = null;
        t.emit('check', 13, prime ? `No divisor found: ${S(x)} is prime.` : `${S(x)} had a divisor, so it is not counted.`, pic(), [['prime', prime]]);
        if (prime) {
          marks[x] = 'prime';
          count++;
          t.emit('count++', 14, `count is now ${S(count)}.`, pic(), [['count', count]]);
        }
      }
      current = null;
      out.push(count);
      t.emit('answer', 17, `[${S(l)}, ${S(r)}] holds ${S(count)} prime(s).`, pic(), [['out', list(out)]]);
    }
    t.emit('done', 19, `The counts: ${list(out)}.`, pic(), [['out', list(out)]]);
    return out;
  },
};

export const countPrimesRange: AlgorithmDef<Ranges, number[]> = {
  id: 'count-primes-range',
  title: 'Count primes in many ranges L to R',
  source: credit(268, 'Count primes in range L to R', 495, 'count-primes-in-range-l-to-r'),
  family: 'math',
  catalogueIds: ['t0268'],
  fields: [{ name: 'queries', label: 'Ranges', hint: `Pairs "L R" separated by commas or new lines; 1 ≤ L ≤ R ≤ ${S(MAX_R)}, up to ${S(MAX_Q)} pairs.`, multiline: true }],
  limits: `1 to ${S(MAX_Q)} ranges, with 1 ≤ L ≤ R ≤ ${S(MAX_R)}. (The original allows 100,000 ranges up to 100,000; Odyssey keeps the numbers small so the trial-division trace stays short.)`,
  parse(raw) {
    const nums = intList(raw['queries'], 'queries', { min: 2, max: 2 * MAX_Q, lo: 1, hi: MAX_R });
    if (!nums.ok) return nums;
    const v = nums.input;
    if (v.length % 2 !== 0) return err('queries', 'Enter the ranges as pairs "L R": the count of numbers must be even.');
    const queries: Array<[number, number]> = [];
    for (let k = 0; k < v.length; k += 2) {
      const l = v[k] ?? 1;
      const r = v[k + 1] ?? 1;
      if (l > r) return err('queries', `In the pair "${S(l)} ${S(r)}", L must not be larger than R.`);
      queries.push([l, r]);
    }
    return { ok: true, input: { queries } };
  },
  optimalName: 'One sieve plus prefix counts',
  approaches: [rangeBrute],
  listing: `function solve({ queries }) {
  const max = Math.max(...queries.map(([, r]) => r));
  const composite = new Array(max + 1).fill(false);
  const prefix = new Array(max + 1).fill(0);
  for (let p = 2; p <= max; p++) {
    if (!composite[p]) {
      for (let m = p * p; m <= max; m += p) {
        composite[m] = true;
      }
    }
    prefix[p] = prefix[p - 1] + (composite[p] ? 0 : 1);
  }
  return queries.map(([l, r]) => prefix[r] - prefix[l - 1]);
}`,
  syntaxLines: [9, 10, 12, 14],
  notes: [
    N(1, 'Declares the function and takes the list of ranges.', 'Many ranges are asked about, so shared preparation pays off.', 'Each query is a pair [L, R] with L ≤ R.', 'One sieve built up front serves every range, unlike testing each number per query.', 'Answering many range questions over the same numbers.'),
    N(2, 'Finds the largest right end R among the queries.', 'The sieve and the prefix counts only need to reach that far.', 'Maps each pair to its R and takes the maximum.', 'Sizing to the largest R avoids wasted work.', 'Sizing a precomputed table.'),
    N(3, 'Creates one "crossed out" flag per number 0..max.', 'Whatever is never crossed out (from 2 up) is prime.', 'max + 1 slots so index k is the number k.', 'A boolean array is the simplest sieve store.', 'Marking a property over a dense range of integers.'),
    N(4, 'Creates the prefix counts, all zeros.', 'prefix[k] will be the number of primes from 2 to k.', 'prefix[0] and prefix[1] stay 0 because there are no primes there.', 'Prefix counts turn every range question into one subtraction.', 'Answering range-count queries in O(1).'),
    N(5, 'Walks the numbers from 2 upward.', 'By the time p is reached, every smaller prime has crossed out its multiples.', 'p goes from 2 to max; each step also fills prefix[p].', 'One pass does the sieve and the prefix counts together.', 'Building a sieve.'),
    N(6, 'Checks whether p survived the crossing out.', 'If no smaller prime crossed it out, p is prime.', 'Only primes go on to cross out their own multiples.', 'Skipping composites keeps the sieve near O(n log log n).', 'Filtering in a sieve.'),
    N(7, 'Crosses out p\'s multiples, starting at p × p.', 'Smaller multiples k × p with k < p were already crossed out by k\'s prime factors.', 'm steps by p; when p × p > max the loop does nothing.', 'Starting at p² instead of 2p saves work.', 'The inner loop of a sieve of Eratosthenes.'),
    N(8, 'Crosses out one multiple.', 'It has the factor p, so it is not prime.', 'Sets its flag to true; some numbers are crossed out more than once, which is harmless.', 'A plain overwrite is simpler than checking first.', 'Marking in a sieve.'),
    N(11, 'Records how many primes there are from 2 to p.', 'It is the count up to p − 1, plus one if p itself is prime.', 'composite[p] is already final here, because only smaller primes can cross p out.', 'Filling prefix in the same loop avoids a second pass.', 'Building a running count.'),
    N(13, 'Answers every range with one subtraction.', 'The primes in [L, R] are the primes up to R minus the primes up to L − 1.', 'prefix[r] − prefix[l − 1]; L ≥ 1, so l − 1 is never negative.', 'O(1) per query, however wide the range is.', 'Range counts from prefix sums.'),
  ],
  complexity: { time: 'O(U log log U + Q)', space: 'O(U)', reason: 'The sieve up to the largest right end U costs U log log U once; then each of the Q queries is one subtraction. The flags and prefix counts take O(U).' },
  run({ queries }, t) {
    const max = Math.max(...queries.map(([, r]) => r));
    const marks: Mark[] = Array.from({ length: max + 1 }, (_, k) => (k < 2 ? 'none' : 'unknown'));
    const prefix: number[] = Array.from({ length: max + 1 }, () => 0);
    let current: number | null = null;
    let hit: number | null = null;
    const pic = (): Viz => ({ kind: 'sieve', n: max, marks, current, hit });
    t.emit('max', 2, `The largest right end is ${S(max)}, so the sieve runs from 0 to ${S(max)}.`, pic(), [['max', max]]);
    t.emit('flags', 3, `${S(max + 1)} flags, none crossed out yet.`, pic(), [['max', max]]);
    t.emit('prefix', 4, 'prefix counts start at 0: there are no primes below 2.', pic(), [['max', max]]);
    for (let p = 2; p <= max; p++) {
      current = p;
      hit = null;
      t.emit('next', 5, `Next number: p = ${S(p)}.`, pic(), [['p', p]]);
      const prime = marks[p] !== 'composite';
      t.emit('check', 6, prime ? `${S(p)} was never crossed out, so it is prime.` : `${S(p)} was crossed out by a smaller prime.`, pic(), [['p', p]]);
      if (prime) {
        marks[p] = 'prime';
        t.emit('cross-from', 7, p * p <= max ? `Cross out multiples of ${S(p)} from ${S(p)}² = ${S(p * p)}.` : `${S(p)}² = ${S(p * p)} is past ${S(max)}: nothing to cross out.`, pic(), [['p', p], ['m', p * p]]);
        for (let m = p * p; m <= max; m += p) {
          marks[m] = 'composite';
          hit = m;
          t.emit('cross', 8, `Cross out ${S(m)} = ${S(p)} × ${S(m / p)}.`, pic(), [['p', p], ['m', m]]);
        }
        hit = null;
      }
      prefix[p] = (prefix[p - 1] ?? 0) + (prime ? 1 : 0);
      t.emit('prefix', 11, `prefix[${S(p)}] = prefix[${S(p - 1)}] + ${prime ? '1' : '0'} = ${S(prefix[p] ?? 0)}.`, pic(), [['p', p], ['prefix[p]', prefix[p] ?? 0]]);
    }
    current = null;
    const out: number[] = [];
    for (const [l, r] of queries) {
      const a = (prefix[r] ?? 0) - (prefix[l - 1] ?? 0);
      out.push(a);
      current = r;
      hit = l;
      t.emit('query', 13, `[${S(l)}, ${S(r)}]: prefix[${S(r)}] − prefix[${S(l - 1)}] = ${S(prefix[r] ?? 0)} − ${S(prefix[l - 1] ?? 0)} = ${S(a)}.`, pic(), [['out', list(out)]]);
    }
    return out;
  },
  oracle({ queries }) {
    // Test each number of each range against every smaller number from 2.
    const isPrime = (x: number) => {
      if (x < 2) return false;
      for (let d = 2; d < x; d++) if (x % d === 0) return false;
      return true;
    };
    return queries.map(([l, r]) => {
      let c = 0;
      for (let x = l; x <= r; x++) if (isPrime(x)) c++;
      return c;
    });
  },
  format: (o) => list(o),
  teaching: {
    statement: 'Given a list of ranges [L, R], count for each range how many prime numbers lie between L and R, both ends included. Return the counts in the same order as the ranges.',
    inputFormat: 'A list of pairs L R, with 1 ≤ L ≤ R.',
    outputFormat: 'One count per range, in query order.',
    intuition: 'Many ranges share the same numbers, so decide once which numbers are prime, then keep a running count of primes from 2 up to every k. Any range count is then the running count at R minus the running count just before L.',
    bruteForce: 'For each range, test every number from L to R by trial division up to its square root: about (R − L + 1) × √R per query.',
    optimal: 'Sieve once up to the largest R, build prefix[k] = number of primes up to k, and answer each range as prefix[R] − prefix[L − 1]. O(U log log U) once, then O(1) per query.',
    edgeCases: ['L = 1: 1 is not prime, so the count starts from 2.', 'L = R on a prime: the count is 1.', 'A range with no primes at all, such as [14, 16]: the count is 0.'],
    mistakes: ['Subtracting prefix[L] instead of prefix[L − 1], which drops L when it is prime.', 'Counting 1 as a prime when L = 1.', 'Rebuilding the sieve for every query instead of once.'],
    hints: ['Which part of the work is the same for every query?', 'If you knew how many primes are at most k for every k, how would you count primes in [L, R]?', 'Why is it L − 1 and not L in the subtraction?'],
    interview: 'Describe the per-query trial division, then the sieve plus prefix sums with O(1) answers. Mention the segmented sieve when R is huge but R − L is small.',
  },
  examples: [
    { name: 'Overlapping ranges', raw: { queries: '3 17, 10 19' }, why: '[3, 17] holds 3, 5, 7, 11, 13, 17 (6 primes) and [10, 19] holds 11, 13, 17, 19 (4); the brute force tests 10 to 17 twice.' },
    { name: 'Starting at 1', raw: { queries: '1 9' }, why: '1 is not prime, so the primes are 2, 3, 5, 7: the count is 4. prefix[0] is used in the subtraction.' },
    { name: 'No primes and one prime', raw: { queries: '14 16, 19 19' }, why: '14, 15 and 16 are all composite, giving 0; 19 alone is prime, giving 1.' },
    { name: 'Smallest input', raw: { queries: '1 1' }, why: 'The sieve has nothing to do and the count is 0.' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, MAX_Q);
    const pairs: string[] = [];
    for (let i = 0; i < k; i++) {
      const a = randInt(rand, 1, MAX_R);
      const b = randInt(rand, 1, MAX_R);
      pairs.push(`${S(Math.min(a, b))} ${S(Math.max(a, b))}`);
    }
    return { queries: pairs.join(', ') };
  },
};
