import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly low: number;
  readonly high: number;
  readonly k: number;
}

const MAX_HIGH = 9999;
const MAX_SPAN = 100;
const MAX_K = 20;

const header = solveNote(
  'counts the numbers from low to high that have as many even digits as odd digits and are divisible by k',
  'low, high and k',
  'A plain function fits: three numbers in, one count out.',
  'Counting numbers in a range by a rule about their digits (digit dynamic programming).',
);

function draw(v: Vars, input: In): Viz {
  if (typeof v['hs'] === 'string') {
    const pos = typeof v['pos'] === 'number' ? v['pos'] : -1;
    const hot = pos >= 0 ? [pos] : [];
    const rows = [
      { label: 'high', text: v['hs'], hot },
      { label: 'low (padded)', text: typeof v['ls'] === 'string' ? v['ls'] : S(input.low), hot },
    ];
    return textViz(rows, 'lit: the digit position being chosen');
  }
  const x = typeof v['x'] === 'number' && v['x'] <= input.high ? S(v['x']) : '';
  const y = typeof v['y'] === 'number' && v['y'] > 0 ? S(v['y']) : '';
  const rows = [{ label: 'x', text: x, hot: y === '' ? [] : [y.length - 1] }];
  if (y !== '') rows.push({ label: 'y (digits left)', text: y, hot: [y.length - 1] });
  return textViz(rows, 'lit: the last digit, being counted as even or odd');
}

export const numberOfBeautifulIntegersInTheRange = problem<In, number>({
  id: 'number-of-beautiful-integers-in-the-range',
  title: 'Number of Beautiful Integers in the Range',
  source: restCredit(275, 'Number of Beautiful Integers in the Range', [
    tufPage('number-of-beautiful-integers-in-the-range', 'Number of Beautiful Integers in the Range'),
    doocs(2827, 'Number of Beautiful Integers in the Range'),
    leetcode('number-of-beautiful-integers-in-the-range', 2827, 'Number of Beautiful Integers in the Range'),
  ]),
  family: 'dp',
  catalogueIds: ['t0275'],
  fields: [
    { name: 'low', label: 'Low', hint: `A whole number from 1 to ${S(MAX_HIGH)}, the start of the range.` },
    { name: 'high', label: 'High', hint: `A whole number from low to ${S(MAX_HIGH)}, at most ${S(MAX_SPAN)} above low.` },
    { name: 'k', label: 'Divisor k', hint: `A whole number from 1 to ${S(MAX_K)}.` },
  ],
  limits: `1 ≤ low ≤ high ≤ ${S(MAX_HIGH)}, high − low ≤ ${S(MAX_SPAN)}, 1 ≤ k ≤ ${S(MAX_K)}. (The original allows high up to 10^9 with any span; these sizes keep both the number-by-number scan and the digit DP within the step budget.)`,
  parse(raw): Parsed<In> {
    const low = intValue(raw['low'], 'low', 1, MAX_HIGH);
    if (!low.ok) return low;
    const high = intValue(raw['high'], 'high', 1, MAX_HIGH);
    if (!high.ok) return high;
    if (high.input < low.input) return err('high', `high (${S(high.input)}) must be at least low (${S(low.input)}).`);
    if (high.input - low.input > MAX_SPAN) return err('high', `high is ${S(high.input - low.input)} above low; keep the range to at most ${S(MAX_SPAN)} so the plain scan stays readable.`);
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    return { ok: true, input: { low: low.input, high: high.input, k: k.input } };
  },
  oracle({ low, high, k }) {
    let total = 0;
    for (let x = low; x <= high; x++) {
      const ds = [...S(x)];
      const evens = ds.filter((c) => '02468'.includes(c)).length;
      if (x % k === 0 && evens * 2 === ds.length) total++;
    }
    return total;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Check every number in the range',
    idea: 'Walk x from low to high. Skip x if k does not divide it; otherwise peel off its digits one by one, counting even and odd ones, and count x when the two tallies are equal. Simple, but the work grows with the size of the range.',
    watch: ['x', 'y', 'even', 'odd', 'count'],
    listing: `function solve({ low, high, k }) {
  let count = 0;
  let x = 0;
  let y = 0;
  let even = 0;
  let odd = 0;
  for (x = low; x <= high; x++) {
    if (x % k !== 0) {
      continue;
    }
    even = 0;
    odd = 0;
    for (y = x; y > 0; y = Math.floor(y / 10)) {
      if (y % 2 === 0) {
        even++;
      } else {
        odd++;
      }
    }
    if (even === odd) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of beautiful numbers at 0.', 'Nothing has been checked yet.', 'It grows by one for every number that passes both tests.', 'Collecting the numbers in a list and taking its length costs memory.', 'A running tally.'),
      N(3, 'Declares x, the number being checked.', 'Declared once so the panel can show it between passes.', 'The for loop sets it from low upward.', 'let x inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(4, 'Declares y, what is left of x while its digits are peeled off.', 'Peeling changes y, so x itself stays intact for the next tests.', 'The inner loop sets it to x and divides it by 10 each pass.', 'Turning x into a string and walking its characters also works.', 'Preparing loop variables for a watched listing.'),
      N(5, 'Declares even, the tally of even digits in x.', 'The rule compares the number of even digits with the odd ones.', 'Reset to 0 for each number checked.', 'A single difference counter (+1 even, -1 odd) works too.', 'Preparing tallies before a loop.'),
      N(6, 'Declares odd, the tally of odd digits in x.', 'It is compared with even once all digits are counted.', 'Reset to 0 for each number checked.', 'A single difference counter (+1 even, -1 odd) works too.', 'Preparing tallies before a loop.'),
      N(7, 'Walks x through every number from low to high.', 'Every number in the range must be judged.', 'x starts at low and grows by one until it passes high.', 'Jumping straight between multiples of k would skip more numbers.', 'A plain scan of a range.'),
      N(8, 'Checks whether k fails to divide x.', 'Such an x can never be beautiful, so its digits need not be counted.', 'x % k is the remainder; anything but 0 means "not divisible".', 'Counting digits first and testing divisibility last gives the same answer, slower.', 'Doing the cheap test before the expensive one.'),
      N(9, 'Skips to the next number.', 'x is not divisible by k, so it fails the rule.', 'continue jumps to the x++ of the loop.', 'Wrapping the rest of the body in an else works too.', 'An early skip inside a loop.'),
      N(11, 'Resets the even tally for this x.', 'The counts from the previous number must not carry over.', 'A plain assignment to 0.', 'Declaring the tallies inside the loop resets them automatically.', 'Resetting per-item state.'),
      N(12, 'Resets the odd tally for this x.', 'The counts from the previous number must not carry over.', 'A plain assignment to 0.', 'Declaring the tallies inside the loop resets them automatically.', 'Resetting per-item state.'),
      N(13, 'Peels the digits of x from the right: y starts at x and drops its last digit each pass.', 'Every digit has to be classed as even or odd.', 'Math.floor(y / 10) removes the last digit; the loop ends when nothing is left.', 'String(x) and a loop over characters is the text-based way.', 'Extracting the digits of a number.'),
      N(14, 'Checks whether the last digit of y is even.', 'A number and its last digit are both even or both odd, so y % 2 tells the digit\'s parity.', 'y % 2 === 0 means even.', 'Using (y % 10) % 2 is the same, one step longer.', 'Classifying a digit by parity.'),
      N(15, 'Counts one more even digit.', 'The last digit of y is even.', 'even++ adds one to it.', 'A difference counter would add 1 here instead.', 'Updating a tally.'),
      N(17, 'Counts one more odd digit.', 'The last digit of y is odd.', 'odd++ adds one to it.', 'A difference counter would subtract 1 here instead.', 'Updating a tally.'),
      N(20, 'Checks whether the even and odd tallies are equal.', 'That is the first half of the beauty rule; divisibility was checked already.', 'A plain comparison of the two tallies.', 'Comparing even * 2 with the digit count is the same test.', 'Applying the final rule to one item.'),
      N(21, 'Counts x as beautiful.', 'It is divisible by k and has balanced digits.', 'count++ adds one to the tally.', 'Pushing x to a list would also show which numbers passed.', 'Updating the answer tally.'),
      N(24, 'Returns the number of beautiful integers found.', 'Every number in the range has been judged.', 'count holds the final tally.', 'Returning the list of numbers is a different question.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O((high − low) · log high)', space: 'O(1)', reason: 'Each number in the range is checked once, and peeling its digits takes about log10(high) steps; only a few counters are stored.' },
  },
  optimal: {
    name: 'Digit DP over both bounds',
    idea: 'Build the number digit by digit from the left, between the digits of low (padded with zeros) and high. The future only depends on the position, the even-minus-odd balance, the remainder mod k, whether we still hug low or high, and whether the number has started. Memoise on that state, so equal situations are counted once.',
    watch: ['hs', 'ls', 'n', 'memo.size', 'pos', 'diff', 'rem', 'key', 'from', 'to', 'd', 'count'],
    listing: `function solve({ low, high, k }) {
  const hs = String(high);
  const ls = String(low).padStart(hs.length, '0');
  const n = hs.length;
  const memo = new Map();
  function go(pos, diff, rem, loT, hiT, started) {
    if (pos === n) {
      return started && diff === 0 && rem === 0 ? 1 : 0;
    }
    if (Math.abs(diff) > n - pos) {
      return 0;
    }
    const key = [pos, diff, rem, loT, hiT, started].join(',');
    if (memo.has(key)) {
      return memo.get(key);
    }
    const from = loT ? Number(ls[pos]) : 0;
    const to = hiT ? Number(hs[pos]) : 9;
    let count = 0;
    for (let d = from; d <= to; d++) {
      if (!started && d === 0) {
        count += go(pos + 1, 0, 0, loT && d === from, hiT && d === to, false);
      } else {
        count += go(pos + 1, diff + (d % 2 === 0 ? 1 : -1), (rem * 10 + d) % k, loT && d === from, hiT && d === to, true);
      }
    }
    memo.set(key, count);
    return count;
  }
  return go(0, 0, 0, true, true, false);
}`,
    notes: [
      header,
      N(2, 'Writes high as a string of digits, hs.', 'The DP chooses one digit per position, from the left.', 'String(high) gives its decimal digits.', 'Peeling digits with % 10 would give them in reverse order.', 'Turning a bound into digits for digit DP.'),
      N(3, 'Writes low as digits, padded on the left with zeros to the same length, ls.', 'Both bounds must line up position by position.', 'padStart adds leading zeros; they do not change the value.', 'Counting [1, high] minus [1, low - 1] with two runs avoids the padding.', 'Aligning two bounds for a two-sided digit DP.'),
      N(4, 'Records the number of digit positions, n.', 'The recursion stops after the last position.', 'hs.length is the digit count of high.', 'Using ls.length gives the same value after padding.', 'Naming the depth of a digit DP.'),
      N(5, 'Makes an empty memo: answers keyed by state.', 'Many digit choices lead to the same state, which only needs counting once.', 'A Map from a text key to a count.', 'A multi-dimensional array indexed by the state parts also works.', 'Top-down dynamic programming over states.'),
      N(6, 'Declares go(...): how many ways to finish the number from position pos, given the state.', 'The state is everything the remaining digits need to know.', 'diff is even minus odd digits so far, rem the value so far mod k, loT/hiT whether we still match low/high exactly, started whether a non-zero digit was placed.', 'Passing the whole prefix instead would make the state unstorable.', 'The standard digit-DP recursion.'),
      N(7, 'Checks whether every position has a digit.', 'A complete number is either beautiful or not.', 'pos equal to n means all digits are chosen.', 'Checking inside the loop would repeat the test.', 'The base case of a digit DP.'),
      N(8, 'Returns 1 if the finished number is real, balanced and divisible by k, else 0.', 'Exactly one number has been built along this path.', 'started rules out "all zeros"; diff 0 means equal even and odd; rem 0 means k divides it.', 'Checking divisibility by rebuilding the number would need the full value.', 'Scoring one complete candidate in a counting DP.'),
      N(10, 'Checks whether the imbalance is too big to fix with the digits left.', 'Each remaining digit moves diff by one, so a larger gap can never reach 0.', 'Math.abs(diff) compared with the number of positions left, n - pos.', 'Leaving this out is still correct, just slower.', 'Pruning states that cannot succeed.'),
      N(11, 'Returns 0: no way to finish from here.', 'The remaining digits cannot balance the count.', 'A plain zero: no number completes from here.', 'Letting the recursion discover it would cost many more calls.', 'An early exit from a dead state.'),
      N(13, 'Builds the memo key from the whole state.', 'Two calls with equal states always return the same count.', 'join(\',\') turns the six parts into one text key.', 'Nesting arrays indexed by each part avoids building text.', 'Encoding a state as a key.'),
      N(14, 'Checks whether this state was already counted.', 'Then its answer can be reused without recursing.', 'memo.has(key) looks it up.', 'Calling memo.get and testing for undefined is the same.', 'The lookup of a memoised recursion.'),
      N(15, 'Returns the stored count.', 'This is where repeated work is saved.', 'memo.get(key) returns the earlier answer.', 'Recomputing gives the same number, slowly.', 'A memo hit, the payoff of caching.'),
      N(17, 'Finds the smallest digit allowed here, from.', 'While the prefix equals low\'s prefix, a smaller digit would drop below low.', 'loT true: low\'s digit at pos; otherwise 0.', 'Counting [1, high] - [1, low - 1] avoids the lower bound entirely.', 'The lower tight bound of a two-sided digit DP.'),
      N(18, 'Finds the largest digit allowed here, to.', 'While the prefix equals high\'s prefix, a larger digit would pass high.', 'hiT true: high\'s digit at pos; otherwise 9.', 'Nothing simpler keeps the number at most high.', 'The upper tight bound of digit DP.'),
      N(19, 'Starts this state\'s count at 0.', 'The ways from each digit choice are added up.', 'A local tally for this call.', 'Accumulating into a shared variable would mix calls.', 'Summing over choices.'),
      N(20, 'Tries every allowed digit d at position pos.', 'Each digit leads to a different next state.', 'd runs from from to to.', 'Looping 0 to 9 and skipping disallowed digits is the same, with more steps.', 'Enumerating the choices of one digit.'),
      N(21, 'Checks whether this is still a leading zero.', 'Leading zeros are not digits of the number and must not count as even.', 'Not started yet and d is 0.', 'Counting each length separately avoids the started flag.', 'Handling leading zeros in digit DP.'),
      N(22, 'Adds the ways when the number still has not started.', 'The balance and remainder stay 0; only the tight flags may change.', 'loT && d === from keeps hugging low; hiT && d === to keeps hugging high.', 'Treating 0 as a real digit would wrongly count it as even.', 'Skipping a leading zero.'),
      N(24, 'Adds the ways after placing a real digit d.', 'd shifts the balance (+1 even, -1 odd) and the remainder becomes (rem · 10 + d) mod k.', 'The tight flags stay true only if d equals the bound\'s digit.', 'Carrying the full number instead of rem mod k would make the state space huge.', 'The transition of a digit DP.'),
      N(27, 'Stores this state\'s count in the memo.', 'Any later call with the same state reuses it.', 'memo.set(key, count).', 'Forgetting this turns the DP back into a full search of digit strings.', 'The store step of memoisation.'),
      N(28, 'Returns the number of ways to finish from this state.', 'The caller adds it to its own tally.', 'count is the sum over all allowed digits.', 'Returning memo.get(key) gives the same value.', 'Finishing a memoised call.'),
      N(30, 'Starts at the first position with an empty prefix that hugs both bounds.', 'No digit is placed yet, so the number equals both bounds\' empty prefixes.', 'diff 0, rem 0, both tight flags true, not started.', 'Two runs (≤ high and ≤ low - 1) would start twice with one flag each.', 'Calling a digit DP on its starting state.'),
    ],
    complexity: { time: 'O(D² · k · 10)', space: 'O(D² · k)', reason: 'D = number of digits of high. There are about D positions × 2D balances × k remainders (× a few flag combinations) states, each trying up to 10 digits; the memo stores one count per state.' },
  },
  teaching: {
    statement: 'A positive whole number is beautiful when it has exactly as many even digits as odd digits and it is divisible by k. Given low, high and k, count the beautiful numbers x with low ≤ x ≤ high.',
    inputFormat: 'low and high: positive whole numbers with low ≤ high. k: a positive whole number, the divisor.',
    outputFormat: 'One whole number: how many beautiful numbers lie in the range, ends included.',
    intuition: 'Only two facts about a prefix matter for the rest of the number: even-minus-odd so far, and the value so far mod k. Building numbers digit by digit with that small state turns a huge range into a few hundred states.',
    bruteForce: 'Check every number from low to high: divisible by k, then count even and odd digits. O((high − low) · log high), far too slow for a range of 10^9.',
    optimal: 'Digit DP on (position, balance, remainder, tight-to-low, tight-to-high, started), memoised: about O(D² · k · 10) for D digits.',
    edgeCases: ['A range of numbers with an odd digit count only (e.g. 100 to 199) → no number can balance, so 0.', 'k = 1 → every balanced number counts.', 'low = high → the answer is 0 or 1.', 'Leading zeros must not count as even digits.'],
    mistakes: ['Counting padding or leading zeros as even digits.', 'Forgetting that low itself is included (off-by-one when subtracting counts).', 'Keeping the whole number in the state instead of its remainder mod k.'],
    hints: ['Can a number with an odd number of digits ever be beautiful?', 'To know whether the finished number is divisible by k, what do you need to remember about the digits so far?'],
    interview: 'Start with the scan, then name digit DP. Be clear about the state, the leading-zero flag and how the bound is handled (two flags in one pass, or f(high) − f(low − 1)). Mention the pruning when the balance can no longer reach 0.',
  },
  examples: [
    { name: 'Two-digit range, k = 3', raw: { low: '20', high: '45', k: '3' }, why: 'Multiples of 3 such as 21, 27, 30 and 45 are balanced; others like 24 (two even digits) are not.' },
    { name: 'Four-digit range, k = 4', raw: { low: '1180', high: '1240', k: '4' }, why: 'Four-digit numbers need two even and two odd digits; the digit DP reuses many middle states here.' },
    { name: 'Odd digit count only', raw: { low: '150', high: '170', k: '1' }, why: 'Three-digit numbers can never split evenly, so the answer is 0 even with k = 1.' },
    { name: 'One-digit low, two-digit high', raw: { low: '7', high: '98', k: '2' }, why: 'low has fewer digits, so its padded leading zero is skipped; many two-digit prefixes share a state, so the memo is reused.' },
    { name: 'A single number', raw: { low: '56', high: '56', k: '7' }, why: 'low = high: 56 has one even and one odd digit and 7 divides it, so the answer is 1.' },
  ],
  generate(rand) {
    const top = [9, 99, 999, MAX_HIGH][randInt(rand, 0, 3)] ?? MAX_HIGH;
    const high = randInt(rand, 1, top);
    const low = Math.max(1, high - randInt(rand, 0, rand() < 0.2 ? MAX_SPAN : 25));
    return { low: S(low), high: S(high), k: S(randInt(rand, 1, MAX_K)) };
  },
});
