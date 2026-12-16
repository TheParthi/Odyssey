import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the greatest common divisor of the least common multiples of every pair of entries',
  'nums',
  'A plain function is enough; the whole job is arithmetic on a list.',
  'Number-theory warm-ups where a value is built from all pairs but only one summary is wanted.',
);

export const gcdOfPairwiseLcms = problem<In, number>({
  id: 'gcd-of-pairwise-lcms',
  title: 'GCD of Pairwise LCMs',
  source: restCredit(1163, 'GCD of Pairwise LCMs', [page('TakeUForward practice page: "GCD of Pairwise LCMs"', 'https://takeuforward.org/practice/dsa/gcd-of-pairwise-lcms')]),
  family: 'math',
  catalogueIds: ['t1163'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 200000, separated by commas. 2 to 8 of them.' }],
  limits: '2–8 numbers, each 1–200000. (The original allows up to 100,000 numbers; eight keeps every pair visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: 8, lo: 1, hi: 200000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const primes = new Set<number>();
    for (const x of nums) {
      let y = x;
      for (let q = 2; q * q <= y; q++) {
        while (y % q === 0) {
          primes.add(q);
          y /= q;
        }
      }
      if (y > 1) primes.add(y);
    }
    let ans = 1;
    for (const p of primes) {
      const exps: number[] = nums.map((x): number => {
        let e = 0;
        let y = x;
        while (y % p === 0) {
          y /= p;
          e++;
        }
        return e;
      });
      exps.sort((u, w) => u - w);
      ans *= p ** (exps[1] ?? 0);
    }
    return ans;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['suf'])) {
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.nums.length) marks['i'] = v['i'];
      return arrayViz(v['suf'] as number[], { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number') marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Every pair\'s LCM, folded into a GCD',
    idea: 'Walk over every pair, find its LCM from the pair\'s GCD (Euclid), and fold that LCM into a running GCD. Direct and easy to trust, but n numbers make about n²/2 pairs.',
    watch: ['i', 'j', 'x', 'y', 'lcm', 'g', 'h', 'ans'],
    listing: `function solve({ nums }) {
  let ans = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      let x = nums[i];
      let y = nums[j];
      while (y > 0) {
        [x, y] = [y, x % y];
      }
      const lcm = (nums[i] / x) * nums[j];
      let g = ans;
      let h = lcm;
      while (h > 0) {
        [g, h] = [h, g % h];
      }
      ans = g;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the running GCD at 0.', 'gcd(0, v) is v, so 0 is the neutral starting value for folding GCDs.', 'The first LCM folded in simply replaces the 0.', 'Starting at the first pair\'s LCM needs a special first step.', 'Folding a GCD over a stream of values.'),
      N(3, 'Picks the first number of the pair, index i.', 'Every number can be the left half of some pair.', 'i runs over every index from 0 to the last.', 'A single loop cannot list pairs; the second loop below does that.', 'The outer loop of an all-pairs walk.'),
      N(4, 'Picks the second number, index j, always after i.', 'Each unordered pair is visited once and nothing pairs with itself.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would fold every LCM twice (harmless, but wasted).', 'Enumerating unordered pairs.'),
      N(5, 'Copies the first number into x for Euclid\'s algorithm.', 'Euclid destroys its two working values, so the inputs are copied first.', 'A plain copy of nums[i].', 'Calling a gcd helper hides the steps the learner should see.', 'Setting up Euclid\'s algorithm on two numbers.'),
      N(6, 'Copies the second number into y.', 'y is the divisor in the first remainder step.', 'A plain copy of nums[j].', 'The order of x and y does not matter; Euclid swaps them itself.', 'Setting up Euclid\'s algorithm on two numbers.'),
      N(7, 'Repeats while the remainder y is still positive.', 'When y reaches 0, x holds the GCD of the pair.', 'Each pass shrinks y, so the loop stops after O(log) passes.', 'Subtracting instead of taking remainders is far slower for far-apart values.', 'The loop of Euclid\'s algorithm.'),
      N(8, 'Replaces (x, y) by (y, x mod y).', 'Common divisors of x and y are exactly those of y and x mod y.', 'A destructuring swap computes both new values from the old ones at once.', 'A temporary variable does the same in three lines.', 'One step of Euclid\'s algorithm.'),
      N(10, 'Computes the pair\'s LCM as a / gcd × b.', 'a × b = gcd × lcm, so dividing first keeps the numbers small.', 'nums[i] / x is a whole number because x divides nums[i].', 'Multiplying first can overflow 32-bit integers in other languages.', 'Turning a GCD into an LCM.'),
      N(11, 'Copies the running answer into g.', 'Euclid needs working copies; ans must stay intact until the end.', 'g starts as ans, which is 0 on the very first pair.', 'Updating ans inside the loop would mix half-done values in.', 'Folding one more value into a running GCD.'),
      N(12, 'Copies the new LCM into h.', 'h is the second Euclid operand.', 'A plain copy of lcm.', 'Folding into the GCD directly from lcm would lose it for the record.', 'Folding one more value into a running GCD.'),
      N(13, 'Repeats while h is still positive.', 'When h is 0, g is gcd(ans, lcm).', 'Same loop shape as the pair GCD above.', 'A helper function would avoid the repeated code at the cost of hiding steps.', 'The loop of Euclid\'s algorithm.'),
      N(14, 'Replaces (g, h) by (h, g mod h).', 'Keeps the common divisors and shrinks the numbers.', 'The same destructuring step as line 8.', 'Binary GCD (Stein) is another option with shifts.', 'One step of Euclid\'s algorithm.'),
      N(16, 'Stores the folded GCD as the new answer.', 'ans now divides every LCM seen so far.', 'A plain assignment of g.', 'Keeping a list of LCMs first and folding later costs O(n²) memory.', 'Updating a running GCD.'),
      N(19, 'Returns the GCD of all pair LCMs.', 'Every pair has been folded in.', 'ans is never 0 here because there are at least two numbers.', 'Returning early when ans reaches 1 would be a valid speed-up.', 'The end of an all-pairs fold.'),
    ],
    complexity: { time: 'O(n² log V)', space: 'O(1)', reason: 'n(n - 1)/2 pairs, each with two Euclid runs of O(log V) steps for values up to V; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Suffix GCDs: one LCM per position',
    idea: 'All pairs that start at i together give gcd over j > i of lcm(a[i], a[j]), which equals lcm(a[i], gcd of everything after i). So build suffix GCDs, then fold n - 1 LCMs instead of n²/2.',
    watch: ['i', 'a', 'b', 'suf', 'lcm', 'c', 'd', 'ans'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const suf = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let a = nums[i];
    let b = suf[i + 1];
    while (b > 0) {
      [a, b] = [b, a % b];
    }
    suf[i] = a;
  }
  let ans = 0;
  for (let i = 0; i < n - 1; i++) {
    let a = nums[i];
    let b = suf[i + 1];
    while (b > 0) {
      [a, b] = [b, a % b];
    }
    const lcm = (nums[i] / a) * suf[i + 1];
    let c = ans;
    let d = lcm;
    while (d > 0) {
      [c, d] = [d, c % d];
    }
    ans = c;
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Stores the count of numbers, n.', 'The loops and the suffix array are sized by it.', 'nums.length read once.', 'Reading nums.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Makes the suffix-GCD array suf, all zeros.', 'suf[i] will hold the GCD of nums[i..n-1]; suf[n] = 0 is the empty suffix.', 'n + 1 slots so suf[i + 1] always exists.', 'Recomputing each suffix GCD from scratch would cost O(n²).', 'Prefix or suffix aggregates of any associative operation.'),
      N(4, 'Walks i from the last index down to 0.', 'Each suffix GCD is built from the one just after it.', 'i decreases by one per pass.', 'A forward pass would build prefix GCDs instead, which this formula does not need.', 'Filling a suffix array right to left.'),
      N(5, 'Copies nums[i] into a for Euclid.', 'a and b are worn down by Euclid\'s algorithm.', 'A plain copy of the current number.', 'Writing straight into suf[i] would lose the original operand.', 'Setting up Euclid\'s algorithm.'),
      N(6, 'Copies the next suffix GCD into b.', 'suf[i] = gcd(nums[i], suf[i + 1]).', 'For the last index, suf[n] is 0, so the GCD is nums[i] itself.', 'Special-casing the last index works but adds a branch.', 'Setting up Euclid\'s algorithm.'),
      N(7, 'Repeats while b is positive.', 'When b hits 0, a is the GCD.', 'Remainders shrink fast, so few passes are needed.', 'Subtraction-based GCD is slower on far-apart values.', 'The loop of Euclid\'s algorithm.'),
      N(8, 'Replaces (a, b) by (b, a mod b).', 'Keeps the common divisors while shrinking the pair.', 'Destructuring computes both new values from the old ones.', 'A temporary variable does the same.', 'One step of Euclid\'s algorithm.'),
      N(10, 'Saves the GCD of nums[i..n-1] in suf[i].', 'The second loop needs the GCD of everything after each position.', 'a holds gcd(nums[i], suf[i + 1]).', 'Keeping only a running value would lose the per-position results.', 'Recording one entry of a suffix aggregate.'),
      N(12, 'Starts the answer at 0, the neutral value for GCD.', 'gcd(0, v) = v, so the first LCM replaces it.', 'A plain number literal, 0.', 'Seeding with the first LCM needs an extra branch.', 'Folding a GCD over values.'),
      N(13, 'Walks i over every index except the last.', 'Position i stands for all pairs (i, j) with j > i; the last index starts none.', 'i runs from 0 to n - 2.', 'Including i = n - 1 would fold lcm(x, 0), which is meaningless.', 'Grouping pairs by their left end.'),
      N(14, 'Copies nums[i] into a.', 'Euclid needs a working copy to find gcd(nums[i], suf[i + 1]).', 'A plain copy of nums[i].', 'Reusing the first loop\'s results is impossible: that GCD used suf[i + 1] too but was not kept.', 'Setting up Euclid\'s algorithm.'),
      N(15, 'Copies the GCD of everything after i into b.', 'The group of pairs starting at i collapses to lcm(nums[i], suf[i + 1]).', 'suf[i + 1] is positive because i + 1 <= n - 1.', 'Using all pairs again would bring back the O(n²) cost.', 'Using a precomputed suffix aggregate.'),
      N(16, 'Repeats while b is positive.', 'When b is 0, a is gcd(nums[i], suf[i + 1]).', 'The same Euclid loop as before.', 'A helper function would avoid repeating it but hide the steps.', 'The loop of Euclid\'s algorithm.'),
      N(17, 'Replaces (a, b) by (b, a mod b).', 'Shrinks the pair while keeping its common divisors.', 'Destructuring step.', 'Binary GCD with shifts is an alternative.', 'One step of Euclid\'s algorithm.'),
      N(19, 'Computes lcm(nums[i], suf[i + 1]).', 'By the distributive law, this one value equals the GCD of all LCMs of pairs starting at i.', 'Divide by the GCD first, then multiply, to keep numbers small.', 'Multiplying first risks overflow in fixed-width languages.', 'Turning a GCD into an LCM.'),
      N(20, 'Copies the answer into c.', 'c and d are the Euclid operands for folding.', 'A plain copy of ans.', 'Changing ans mid-Euclid would mix half-done values in.', 'Folding one more value into a running GCD.'),
      N(21, 'Copies this LCM into d.', 'd is the second Euclid operand.', 'A plain copy of lcm into d.', 'Using lcm directly would destroy it during Euclid.', 'Folding one more value into a running GCD.'),
      N(22, 'Repeats while d is positive.', 'When d is 0, c is gcd(ans, lcm).', 'Same Euclid loop shape.', 'A library gcd would hide the steps.', 'The loop of Euclid\'s algorithm.'),
      N(23, 'Replaces (c, d) by (d, c mod d).', 'Keeps common divisors while shrinking.', 'Destructuring step.', 'A temporary variable works the same.', 'One step of Euclid\'s algorithm.'),
      N(25, 'Stores the folded GCD as the answer.', 'ans now divides the LCM of every pair whose left end is at most i.', 'A plain assignment.', 'Collecting the n - 1 values first and folding later needs an extra array.', 'Updating a running GCD.'),
      N(27, 'Returns the GCD of all pairwise LCMs.', 'Every left end has been folded in.', 'At least one pair exists, so ans is positive.', 'Stopping early at ans = 1 is a valid speed-up.', 'The end of a fold over positions.'),
    ],
    complexity: { time: 'O(n log V)', space: 'O(n)', reason: 'Two passes of n positions, each with Euclid runs of O(log V) steps; the suffix GCD array holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers. For every pair of positions i < j, write down the least common multiple of the two numbers (a value can appear several times). Return the greatest common divisor of everything you wrote down.',
    inputFormat: 'nums: at least two positive whole numbers.',
    outputFormat: 'One number: the GCD of all pairwise LCMs.',
    intuition: 'LCM distributes over GCD: gcd(lcm(x, y), lcm(x, z)) = lcm(x, gcd(y, z)). So all the pairs that start at position i collapse into a single value, lcm(nums[i], gcd of everything after i). Suffix GCDs give those "everything after" values in one pass.',
    bruteForce: 'Compute all n(n - 1)/2 LCMs and fold them into one GCD: O(n² log V) time, O(1) memory. Too slow for 100,000 numbers.',
    optimal: 'Build suffix GCDs right to left, then fold lcm(nums[i], suf[i + 1]) for each i < n - 1: O(n log V) time, O(n) memory.',
    edgeCases: ['Exactly two numbers → the answer is simply their LCM.', 'All numbers equal → every LCM equals that number, so it is the answer.', 'Pairwise coprime numbers → many LCMs share nothing and the answer can drop to 1.', 'A 1 in the list → LCMs with it are the other numbers themselves.'],
    mistakes: ['Computing lcm as a × b / gcd with the multiplication first, which overflows in fixed-width languages.', 'Starting the running GCD at 1 instead of 0, which forces the answer to 1.', 'Including the last index in the second loop, which pairs it with an empty suffix.'],
    hints: ['Fix the left end i. Can gcd(lcm(a, b), lcm(a, c)) be written with a single lcm?', 'What single value summarises "every number after position i" for GCD purposes?'],
    interview: 'State the O(n²) baseline, then the identity gcd over j of lcm(a, b_j) = lcm(a, gcd of b_j) (true prime by prime: min of max equals max of a with min). That gives O(n log V) with suffix GCDs; mention 64-bit arithmetic for the LCMs.',
  },
  examples: [
    { name: 'Common factor 2', raw: { nums: '4, 6, 10' }, why: 'LCMs are 12, 20 and 30; their GCD is 2, shared by all three numbers.' },
    { name: 'Just two numbers', raw: { nums: '1, 7' }, why: 'The smallest size: one pair, so the answer is its LCM, 7.' },
    { name: 'Coprime trio', raw: { nums: '2, 3, 5' }, why: 'LCMs 6, 10 and 15 share no factor, so the answer is 1.' },
    { name: 'Second-smallest power wins', raw: { nums: '12, 18, 8, 30' }, why: 'Four numbers, six pairs; for each prime the answer keeps the second-smallest exponent among the numbers, here 2 × 3 = 6.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, rand() < 0.5 ? 4 : 8);
    const base = randInt(rand, 1, 6);
    const hi = rand() < 0.7 ? 30 : 30000;
    const nums: number[] = Array.from({ length: n }, (): number => base * randInt(rand, 1, hi));
    return { nums: nums.join(', ') };
  },
});
