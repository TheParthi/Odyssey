import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 10;
const MAX_V = 20;

const header = solveNote(
  'returns the largest frequency score, taken modulo 1,000,000,007, over every window of k neighbouring numbers',
  'nums and k',
  'A plain function is enough: the numbers are only read and one score comes back.',
  'Scoring every fixed-size window of a stream, where each window is summarised by how often each value appears.',
);

export const maximumFrequencyScoreOfASubarray = problem<In, number>({
  id: 'maximum-frequency-score-of-a-subarray',
  title: 'Maximum Frequency Score of a Subarray',
  source: restCredit(559, 'Maximum Frequency Score of a Subarray', [
    tufPage('maximum-frequency-score-of-subarray', 'Maximum Frequency Score of a Subarray'),
    doocs(2524, 'Maximum Frequency Score of a Subarray'),
    leetcode('maximum-frequency-score-of-a-subarray', 2524, 'Maximum Frequency Score of a Subarray'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0559'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from 1 to 20, separated by commas.' },
    { name: 'k', label: 'Window length k', hint: 'A whole number from 1 up to how many numbers there are.' },
  ],
  limits: '1–10 numbers, each 1 to 20; k from 1 to the count. (The original allows 100,000 numbers up to 1,000,000. With values up to 20 and windows up to 10, every power stays an exact whole number in JavaScript, and the modulo still matters: 20^10 is far above 1,000,000,007.)',
  parse(raw): Parsed<In> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 1, MAX_N);
    if (!k.ok) return k;
    if (k.input > nums.input.length) return err('k', `k must be at most the number of numbers (${S(nums.input.length)}); ${S(k.input)} is larger.`);
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const M = 1000000007n;
    let top = 0n;
    for (let s = 0; s + k <= nums.length; s++) {
      const part = nums.slice(s, s + k).sort((a, b) => a - b);
      let total = 0n;
      let run = 1;
      for (let j = 1; j <= part.length; j++) {
        if (j < part.length && part[j] === part[j - 1]) {
          run++;
          continue;
        }
        total += BigInt(part[j - 1] ?? 0) ** BigInt(run);
        run = 1;
      }
      const mod = total % M;
      if (mod > top) top = mod;
    }
    return Number(top);
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.nums.length;
    const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
    const marks: Record<string, number> = {};
    if (i !== null) marks['i'] = i;
    const lo = i === null ? null : Math.max(0, i - input.k + 1);
    return arrayViz(input.nums, { marks, highlight: i === null ? [] : [i], range: i !== null && lo !== null ? [lo, i] : null });
  },
  brute: {
    name: 'Count and score every window from scratch',
    idea: 'For each starting index, count how often each value appears in the k numbers from there, then add up value to the power of its count for every distinct value, reducing modulo 1,000,000,007. Keep the largest reduced score. Every window is counted again from nothing, so the work is about n times k.',
    watch: ['start', 'i', 'count', 'x', 'c', 'score', 'best'],
    pic(v, input) {
      const n = input.nums.length;
      const start = typeof v['start'] === 'number' && v['start'] + input.k <= n ? v['start'] : null;
      const marks: Record<string, number> = {};
      if (start !== null) marks['start'] = start;
      if (typeof v['i'] === 'number' && v['i'] < n) marks['i'] = v['i'];
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), range: start === null ? null : [start, start + input.k - 1] });
    },
    listing: `function solve({ nums, k }) {
  const MOD = 1000000007;
  let best = 0;
  for (let start = 0; start + k <= nums.length; start++) {
    const count = new Map();
    for (let i = start; i < start + k; i++) {
      count.set(nums[i], (count.get(nums[i]) || 0) + 1);
    }
    let score = 0;
    for (const [x, c] of count) {
      score = (score + (x ** c) % MOD) % MOD;
    }
    if (score > best) {
      best = score;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Scores are compared after this reduction, as the problem asks.', 'A constant used by every score update below.', 'Writing the number inline in each line would be easy to mistype.', 'Any problem whose answers grow too big and are reported modulo a prime.'),
      N(3, 'Starts the best score at 0.', 'Every real score is at least 1, so any window will beat 0.', 'best only grows from here.', 'Starting at -Infinity also works but 0 reads more simply here.', 'A running maximum over candidates.'),
      N(4, 'Tries every window start in turn.', 'Each window of k neighbours is a candidate answer.', 'start + k <= nums.length keeps the whole window inside the array.', 'Looping start to nums.length would run windows off the end.', 'Enumerating every fixed-size window.'),
      N(5, 'Makes an empty count map for this window.', 'Each window is counted from nothing in the brute force.', 'Keys are values, map values are how often they appear.', 'A plain object would turn the numeric keys into strings.', 'Fresh per-candidate state.'),
      N(6, 'Visits the k positions of the window.', 'Every number in the window must be counted.', 'i runs from start up to start + k - 1.', 'A slice and a reduce do the same and copy the window.', 'Walking one window by index.'),
      N(7, 'Adds one to the count of nums[i].', 'The score needs how many times each value appears.', 'A missing key reads as 0 thanks to the || 0 fallback.', 'An if-has-else-set pair says the same in three lines.', 'Building a frequency map.'),
      N(9, 'Starts this window\'s score at 0.', 'The score is a sum over the distinct values.', 'It is kept reduced modulo MOD as it grows.', 'Reducing only at the end could overflow in the real limits.', 'Accumulating a sum under a modulus.'),
      N(10, 'Visits each distinct value x with its count c.', 'Each distinct value adds one term x to the power c.', 'Iterating a Map yields [key, value] pairs, unpacked here.', 'Looping over the window again would count values twice.', 'Walking the entries of a frequency map.'),
      N(11, 'Adds x to the power c, reduced, to the score.', 'That term is the value\'s share of the frequency score.', 'x ** c stays exact for these small inputs, then % MOD reduces it.', 'Fast power with modular multiplication is needed for the real limits.', 'Summing powers under a modulus.'),
      N(13, 'Checks whether this window beats the best so far.', 'Only the largest reduced score is the answer.', 'Both sides are already reduced modulo MOD.', 'Math.max(best, score) would do the same in one line.', 'Keeping a running maximum.'),
      N(14, 'Records this window\'s score as the new best.', 'It is larger than every score seen before.', 'best is simply overwritten.', 'Storing the window start too would let you report where it is.', 'Updating a running maximum.'),
      N(17, 'Returns the largest reduced score found.', 'Every window has been scored and compared.', 'Reached after the outer loop ends.', 'Returning the window itself would answer a different question.', 'The end of a search for a maximum.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(k)', reason: 'Each of the n - k + 1 windows counts its k numbers and scores at most k distinct values; the map holds at most k keys.' },
  },
  optimal: {
    name: 'Sliding window with an updated score',
    idea: 'Keep one count map and one score for the current window. When a value leaves, its term drops from y^d to y^(d-1) (or to nothing when d is 1); when a value arrives, its term rises from x^c to x^(c+1) (or from nothing to x). Only those two terms change, so each slide costs a couple of powers instead of a full recount.',
    watch: ['i', 'y', 'd', 'loss', 'x', 'c', 'gain', 'score', 'best', 'count'],
    listing: `function solve({ nums, k }) {
  const MOD = 1000000007;
  const count = new Map();
  let score = 0;
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i >= k) {
      const y = nums[i - k];
      const d = count.get(y);
      const loss = d === 1 ? y : y ** d - y ** (d - 1);
      score = ((score - loss) % MOD + MOD) % MOD;
      if (d === 1) {
        count.delete(y);
      } else {
        count.set(y, d - 1);
      }
    }
    const x = nums[i];
    const c = count.get(x) || 0;
    const gain = c === 0 ? x : x ** (c + 1) - x ** c;
    score = (score + gain) % MOD;
    count.set(x, c + 1);
    if (i >= k - 1 && score > best) {
      best = score;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Scores are compared after this reduction, as the problem asks.', 'A constant used by every score update below.', 'Writing the number inline in each line would be easy to mistype.', 'Any problem whose answers grow too big and are reported modulo a prime.'),
      N(3, 'Makes the count map for the sliding window.', 'It always holds the counts of the numbers currently inside the window.', 'Keys are values, map values are how often they appear.', 'An array indexed by value works when values are small; a Map works for any value.', 'A frequency map maintained across a sliding window.'),
      N(4, 'Starts the window score at 0.', 'An empty window has no terms, so its score is 0.', 'It is kept reduced modulo MOD after every change.', 'Rebuilding it per window is the brute force again.', 'A running total updated incrementally.'),
      N(5, 'Starts the best score at 0.', 'Every real score is at least 1, so the first full window beats it.', 'best only grows from here.', 'Starting at -Infinity also works but 0 reads more simply here.', 'A running maximum over windows.'),
      N(6, 'Moves the right edge of the window over every index.', 'Each new index brings one number into the window.', 'i is the index of the number arriving now.', 'Two explicit pointers would work too; here the left edge is i - k.', 'Driving a fixed-size sliding window.'),
      N(7, 'Checks whether the window is already full.', 'Once k numbers are inside, the oldest must leave before a new one arrives.', 'The leaving number sits at index i - k.', 'Removing after adding works too if counts may briefly reach k + 1.', 'Keeping a window at a fixed size.'),
      N(8, 'Picks y, the number leaving the window.', 'Its term in the score must shrink.', 'It is k places behind the arriving index.', 'Keeping a separate left pointer gives the same index.', 'Finding the outgoing element of a window.'),
      N(9, 'Reads d, how often y appears in the window now.', 'The size of y\'s term depends on its count.', 'd is at least 1 because y is inside the window.', 'Counting y again by scanning would undo the speed-up.', 'Looking up a count in a frequency map.'),
      N(10, 'Works out how much y\'s term drops.', 'The term goes from y^d to y^(d-1), or vanishes when d is 1.', 'When d is 1 the whole term y leaves; otherwise the difference of two powers.', 'Recomputing all terms would give the same score more slowly.', 'Updating a sum by the change in one term.'),
      N(11, 'Takes the drop away from the score, keeping it in range.', 'The score must stay a value from 0 to MOD - 1.', 'Adding MOD after % fixes a negative remainder in JavaScript.', 'A single % would leave negative scores that compare wrongly.', 'Subtracting under a modulus.'),
      N(12, 'Checks whether y was the last copy in the window.', 'A value with count 0 must not stay in the map.', 'd === 1 means y disappears from the window.', 'Leaving a 0 count in the map would make line 19 see c = 0 anyway.', 'Removing exhausted keys from a frequency map.'),
      N(13, 'Removes y from the map.', 'No copy of y is left inside the window.', 'delete drops the key completely.', 'Setting it to 0 keeps a useless key around.', 'Cleaning up a frequency map.'),
      N(15, 'Lowers y\'s count by one.', 'One copy of y left, others are still inside.', 'The map now holds d - 1 for y.', 'Decrementing in place needs the same get and set.', 'Updating a frequency map.'),
      N(18, 'Picks x, the number arriving in the window.', 'Its term in the score must grow.', 'It is the number at index i.', 'Reading nums[i] in each line below would repeat the lookup.', 'Finding the incoming element of a window.'),
      N(19, 'Reads c, how often x appeared before it arrived.', 'The size of the term change depends on the old count.', 'A missing key reads as 0 thanks to the || 0 fallback.', 'count.has followed by get says the same in two steps.', 'Looking up a count in a frequency map.'),
      N(20, 'Works out how much x\'s term grows.', 'The term goes from x^c to x^(c+1), or appears as x when c is 0.', 'An absent value has no term at all, not a term of x^0 = 1.', 'Using x^(c+1) - x^c for c = 0 would add x - 1 and be wrong.', 'Updating a sum by the change in one term.'),
      N(21, 'Adds the growth to the score, reduced.', 'The score must stay a value from 0 to MOD - 1.', 'gain is never negative, so one % is enough.', 'Reducing gain first gives the same result.', 'Adding under a modulus.'),
      N(22, 'Raises x\'s count by one.', 'x is now inside the window once more.', 'The map now holds c + 1 for x.', 'Updating before computing gain would need c - 1 in the formula.', 'Updating a frequency map.'),
      N(23, 'Checks for a full window that beats the best so far.', 'Windows shorter than k do not count, and only the largest reduced score matters.', 'i >= k - 1 means the window holds exactly k numbers.', 'Splitting it into two ifs would read the same with one more line.', 'Keeping a running maximum over full windows.'),
      N(24, 'Records this window\'s score as the new best.', 'It is larger than every full window seen before.', 'best is simply overwritten.', 'Storing i too would let you report where the window ends.', 'Updating a running maximum.'),
      N(27, 'Returns the largest reduced score found.', 'Every full window has been scored once.', 'Reached after the loop ends.', 'Returning score would only give the last window.', 'The end of a search for a maximum.'),
    ],
    complexity: { time: 'O(n log k)', space: 'O(k)', reason: 'Each index adds one value and removes at most one; each change needs a power, which fast exponentiation computes in O(log k) steps. The map holds at most k keys.' },
  },
  teaching: {
    statement: 'You get a list of positive whole numbers and a window length k. The frequency score of a group of numbers is found by taking each distinct value, raising it to the power of how many times it appears, and adding these up; the sum is then reduced modulo 1,000,000,007. Look at every run of k neighbouring numbers and return the largest reduced score among them.',
    inputFormat: 'nums: the numbers (each from 1 to 20 here). k: the window length, from 1 to the count of numbers.',
    outputFormat: 'One whole number: the largest score after the modulo.',
    intuition: 'Sliding the window by one place changes only two counts: the value that leaves and the value that arrives. So only their two terms in the sum change, and the new score is the old one minus one difference of powers plus another.',
    bruteForce: 'Recount and rescore every window from scratch: O(n·k) time with a map of at most k keys.',
    optimal: 'Slide the window and update the score by the change in the two touched terms, using fast power: O(n log k) time, O(k) memory.',
    edgeCases: [
      'k = 1 → every window is one number, whose score is the number itself, so the answer is the largest number.',
      'All numbers equal → every window scores the same: that value to the power k, reduced.',
      'The modulo can make a huge raw score smaller than a modest one, so compare reduced scores, not raw ones.',
      'k equal to the length → there is only one window.',
      'With 100,000 numbers the O(n·k) recount is too slow when k is large.',
    ],
    mistakes: [
      'Treating an absent value as having the term x^0 = 1, which adds x - 1 instead of x when it first arrives.',
      'Letting the score go negative after a subtraction under the modulus.',
      'Comparing raw scores, when the problem compares scores after the modulo.',
      'Computing large powers by repeated multiplication without reducing, which overflows in the real limits.',
    ],
    hints: [
      'When the window slides one place, how many values change their count?',
      'If a value\'s count goes from c to c + 1, by how much does its term change?',
      'What should happen to the score when a value\'s count drops to zero?',
    ],
    interview: 'Ask whether the maximum is taken over raw or reduced scores (reduced). Start from a recount per window, then show that a slide touches only two terms, and mention fast modular exponentiation for the powers. Test k = 1, all-equal numbers and a case where the modulo changes which window wins.',
  },
  examples: [
    { name: 'Repeated value wins', raw: { nums: '3, 1, 3, 2, 2, 2', k: '3' }, why: 'Windows score 10, 6, 7 and 8; the first window, with 3 twice, wins with 3² + 1 = 10. Both kinds of removal happen.' },
    { name: 'The modulo changes the winner', raw: { nums: '2, 18, 18, 18, 18, 18, 18, 18, 18', k: '8' }, why: '18⁸ is the larger raw score, but after the modulo it is only 19,960,499, so the first window (612,220,034) wins.' },
    { name: 'k = 1', raw: { nums: '4, 9, 2', k: '1' }, why: 'Each window is a single number, so the answer is the largest number, 9.' },
    { name: 'One window of equal numbers', raw: { nums: '20, 20, 20, 20, 20, 20, 20, 20, 20, 20', k: '10' }, why: '20¹⁰ reduced modulo 1,000,000,007 is 999,928,327.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, 1, n);
    const hi = rand() < 0.6 ? 4 : MAX_V;
    const nums = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { nums: nums.join(', '), k: S(k) };
  },
});
