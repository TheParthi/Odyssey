import type { Parsed } from '../../../types.js';
import { digitsOf } from '../../maths/kit.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const MAXN = 200;

const header = solveNote(
  'returns how many times the digit 1 is written when every number from 0 to n is written out in decimal',
  'n',
  'A plain function; the counting needs no data structure beyond a few numbers.',
  'Counting digits over a range: page numbers to print, odometer wear, digit-frequency puzzles.',
);

export const numberOfDigitOne = problem<In, number>({
  id: 'number-of-digit-one',
  title: 'Number of Digit One',
  source: restCredit(267, 'Number of Digit One', [
    page('TakeUForward practice page: "Number of Digit One"', 'https://takeuforward.org/practice/dsa/number-of-digit-one'),
    doocs(233, 'Number of Digit One'),
    leetcode('number-of-digit-one', 233, 'Number of Digit One'),
  ]),
  family: 'dp',
  catalogueIds: ['t0267'],
  fields: [{ name: 'n', label: 'n', hint: `A whole number from 0 to ${S(MAXN)}.` }],
  limits: `n from 0 to ${S(MAXN)}. (The original allows up to 10^9; ${S(MAXN)} keeps the count-every-number brute force within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, MAXN);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    let text = '';
    for (let x = 0; x <= n; x++) text += S(x);
    return text.split('').filter((ch) => ch === '1').length;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (typeof v['rest'] === 'number' && typeof v['x'] === 'number') {
      const at = v['rest'] > 0 && v['rest'] <= v['x'] ? S(v['rest']).length - 1 : -1;
      return arrayViz(digitsOf(v['x']), { marks: at >= 0 ? { digit: at } : {}, highlight: at >= 0 ? [at] : [] });
    }
    const digits = digitsOf(input.n);
    const marks: Record<string, number> = {};
    if (typeof v['pos'] === 'number' && v['pos'] < digits.length) marks['pos'] = v['pos'];
    if (typeof v['place'] === 'number' && v['place'] <= input.n && v['place'] >= 1) marks['place'] = digits.length - S(v['place']).length;
    return arrayViz(digits, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Count the ones in every number',
    idea: 'Go through every number from 1 to n and peel its digits off the right with % 10 and division by 10, counting each digit that is 1. Simple and certain, but the work grows with n itself, which is hopeless for n near 10^9.',
    watch: ['x', 'rest', 'total'],
    listing: `function solve({ n }) {
  let total = 0;
  let x = 1;
  let rest = 0;
  for (x = 1; x <= n; x++) {
    rest = x;
    while (rest > 0) {
      if (rest % 10 === 1) {
        total++;
      }
      rest = Math.floor(rest / 10);
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the count of ones at 0.', 'Nothing has been counted yet; 0 itself has no digit 1.', 'total begins at 0 and only grows.', 'Counting characters of a joined string also works but builds a long string.', 'Accumulating a count over a range.'),
      N(3, 'Declares x, the number being examined.', 'Declared before the loop so the trace shows it.', 'x runs from 1 to n in the loop.', 'Starting at 0 adds nothing, since 0 has no 1.', 'Listings that watch loop variables.'),
      N(4, 'Declares rest, the digits of x not yet checked.', 'Digits are peeled off the right end one at a time.', 'rest starts as x and loses a digit per pass.', 'String(x) and a character loop would do the same with text.', 'Digit extraction with % and /.'),
      N(5, 'Visits every number from 1 to n.', 'Each number contributes its own ones to the total.', 'x runs over 1 … n.', 'Skipping ahead in blocks is the idea behind the faster versions.', 'Brute-force sweep over a range.'),
      N(6, 'Copies x into rest.', 'The peeling loop destroys rest, and x must survive for the for loop.', 'rest takes the value of x.', 'Peeling x itself would break the outer loop counter.', 'Working on a copy of a loop variable.'),
      N(7, 'Keeps peeling while digits remain.', 'When rest reaches 0, every digit of x has been checked.', 'Compares rest with 0.', 'Looping over String(x).length digits is the same count.', 'Digit-by-digit loop.'),
      N(8, 'Checks whether the last digit is 1.', 'Only digits equal to 1 are counted.', 'rest % 10 is the last decimal digit.', 'String comparison with "1" needs a conversion first.', 'Testing one digit.'),
      N(9, 'Counts this digit 1.', 'This digit of x is a 1.', 'total grows by one.', 'Adding a boolean (true = 1) is shorter but less clear.', 'Incrementing a counter.'),
      N(11, 'Drops the last digit.', 'The next pass looks at the next digit to the left.', 'Math.floor(rest / 10) removes the units digit.', 'rest = (rest - rest % 10) / 10 is the same.', 'Shifting a number right by one decimal place.'),
      N(14, 'Returns the total count of ones.', 'Every number up to n has been examined.', 'Returns total, the count over 0 … n.', 'Returning the per-number counts would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(1)', reason: 'Each of the n numbers has about log₁₀ n digits to check; only three numbers are stored.' },
  },
  better: {
    name: 'Digit DP over the digits of n',
    idea: 'Build numbers digit by digit from the left. count(pos, ones, tight) returns the total ones over all ways to fill the remaining digits; tight says the prefix so far equals n\'s prefix, which caps the next digit at n\'s digit. Untight states repeat, so they are memoised.',
    watch: ['digits', 'memo', 'pos', 'ones', 'tight', 'top', 'd', 'total'],
    listing: `function solve({ n }) {
  const digits = String(n).split('').map(Number);
  const memo = new Map();
  function count(pos, ones, tight) {
    if (pos === digits.length) {
      return ones;
    }
    const key = pos + ',' + ones;
    if (!tight && memo.has(key)) {
      return memo.get(key);
    }
    const top = tight ? digits[pos] : 9;
    let total = 0;
    let d = 0;
    for (d = 0; d <= top; d++) {
      total += count(pos + 1, ones + (d === 1 ? 1 : 0), tight && d === top);
    }
    if (!tight) {
      memo.set(key, total);
    }
    return total;
  }
  return count(0, 0, true);
}`,
    notes: [
      header,
      N(2, 'Splits n into its decimal digits, most significant first.', 'The DP chooses one digit per position, left to right.', 'String(n) → characters → numbers.', 'Peeling with % 10 gives them right to left instead.', 'The setup step of any digit DP.'),
      N(3, 'Makes an empty memo for states that are not tight.', 'Once a prefix is below n\'s prefix, the rest can be any digits, and the same (pos, ones) recurs.', 'A Map keyed by "pos,ones".', 'A 2-D array sized by digits works too.', 'Memoised digit DP.'),
      N(4, 'Defines count(pos, ones, tight): total ones over every way to finish the number.', 'Each finished number contributes the ones in its prefix plus those placed later.', 'pos = next digit to place, ones = ones placed so far, tight = prefix equals n\'s.', 'Counting numbers with a given number of ones is a different state choice.', 'The classic digit DP signature.'),
      N(5, 'Checks whether every digit is placed.', 'A complete number has been formed.', 'pos reaches the digit count.', 'Checking pos > digits.length - 1 is the same.', 'Base case of digit DP.'),
      N(6, 'Returns the ones in this complete number.', 'That is exactly what this number contributes.', 'Returns ones, the count carried down the recursion.', 'Returning 1 would count numbers instead of ones.', 'Base case value.'),
      N(8, 'Builds the memo key from pos and ones.', 'tight is left out because only untight states are stored.', 'A string such as "1,0".', 'pos * 10 + ones as a number key also works.', 'Encoding a DP state.'),
      N(9, 'Checks for a stored untight answer.', 'Tight states occur once per position, so only untight ones are cached.', 'Needs both !tight and a stored value.', 'Caching tight states too is harmless but useless.', 'Cache lookup in memoisation.'),
      N(10, 'Returns the stored answer.', 'The same untight state was solved before.', 'Reads memo.get(key).', 'Recomputing gives the same value, slower.', 'A cache hit in digit DP.'),
      N(12, 'Sets the largest digit allowed here.', 'While tight, going above n\'s digit would exceed n.', 'n\'s digit when tight, otherwise 9.', 'Always allowing 9 would count numbers above n.', 'The tight bound of digit DP.'),
      N(13, 'Starts this call\'s total at 0.', 'It sums the results of every digit choice.', 'A local running sum.', 'Sharing one global total breaks the memo.', 'Summing over choices.'),
      N(14, 'Declares d, the digit being placed.', 'Declared before the loop so the trace shows it.', 'd runs from 0 to top.', 'Declaring it in the for header hides it afterwards.', 'Listings that watch loop variables.'),
      N(15, 'Tries every allowed digit at this position.', 'Each choice leads to a different set of numbers.', 'd runs over 0 … top.', 'Handling d = 1 separately is the math shortcut.', 'Branching over digit choices.'),
      N(16, 'Adds the ones from every number that continues with d.', 'Placing a 1 adds one to ones; staying tight needs d to equal the cap.', 'Recurses on pos + 1 with the updated ones and tight.', 'Leading zeros are fine: they never add a 1.', 'The digit DP transition.'),
      N(18, 'Checks whether this state may be cached.', 'Only untight states are shared between branches.', 'Tests !tight before storing.', 'Caching always would need tight in the key.', 'Deciding what to memoise.'),
      N(19, 'Stores the answer for this untight state.', 'Later branches reach the same (pos, ones) and reuse it.', 'memo.set(key, total).', 'Storing before the loop would save 0.', 'Filling the cache after the work.'),
      N(21, 'Returns the total ones for this state.', 'The caller adds it to its own sum.', 'Returns total, the sum over every digit choice.', 'Returning a count of numbers would answer another question.', 'Returning from a memoised call.'),
      N(23, 'Starts at the first digit with no ones and a tight prefix.', 'The empty prefix equals n\'s empty prefix, so it is tight.', 'Returns the top call\'s value.', 'Starting untight would count numbers up to 99…9.', 'Kicking off a digit DP.'),
    ],
    complexity: { time: 'O(D² · 10)', space: 'O(D²)', reason: 'With D digits there are D × D untight states (position, ones so far), each trying up to 10 digits; the memo holds one value per state.' },
  },
  optimal: {
    name: 'Count ones place by place',
    idea: 'For each place value p (1, 10, 100, …) split n into high = digits above p, cur = the digit at p and low = digits below. The 1s at that place come in full blocks of p for every high value, plus a partial block decided by cur: none if cur is 0, low + 1 if cur is 1, a full p if cur is 2 or more.',
    watch: ['place', 'high', 'cur', 'low', 'total'],
    listing: `function solve({ n }) {
  let total = 0;
  let place = 1;
  let high = 0;
  let cur = 0;
  let low = 0;
  while (place <= n) {
    high = Math.floor(n / (place * 10));
    cur = Math.floor(n / place) % 10;
    low = n % place;
    if (cur === 0) {
      total += high * place;
    } else if (cur === 1) {
      total += high * place + low + 1;
    } else {
      total += (high + 1) * place;
    }
    place *= 10;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the total at 0.', 'Each place value adds its own count of ones.', 'total begins at 0, and n = 0 keeps it there.', 'A per-place array would only be summed at the end.', 'Accumulating per-position counts.'),
      N(3, 'Starts with the units place, p = 1.', 'Places are handled one at a time from the right.', 'place multiplies by 10 each pass.', 'Going left to right needs the digit list first.', 'Iterating over decimal places.'),
      N(4, 'Declares high, the number formed by digits above the place.', 'Each value of high gives one full block of ones at this place.', 'Recomputed for each place.', 'Computing it inline in the formula hides it from the trace.', 'Splitting a number around a digit.'),
      N(5, 'Declares cur, the digit at the place.', 'It decides how much of the last partial block counts.', 'Recomputed for each place.', 'Reading it from a digit array works too.', 'Splitting a number around a digit.'),
      N(6, 'Declares low, the number formed by digits below the place.', 'When cur is 1, exactly low + 1 numbers reach into the partial block.', 'Recomputed for each place.', 'Only needed when cur is 1, but cheap to keep.', 'Splitting a number around a digit.'),
      N(7, 'Continues while the place is within n.', 'A place larger than n has no digit 1 in any number up to n.', 'Stops once place > n.', 'Looping a fixed 10 times also works for n ≤ 10^9.', 'Loop over the digits of n.'),
      N(8, 'Computes high, n with this place and below cut off.', 'Every completed cycle of 10 × place contributes place ones here.', 'Math.floor(n / (place * 10)); at most 10^10, exact in a double.', 'Integer division by repeated subtraction would be slow.', 'Prefix of a number above a place.'),
      N(9, 'Computes cur, the digit at this place.', 'It says how far the last cycle got.', 'Math.floor(n / place) % 10.', 'String(n) indexing is the same digit.', 'Extracting one digit.'),
      N(10, 'Computes low, the part of n below this place.', 'When cur is 1, numbers from high·1·000 to n each have a 1 here: low + 1 of them.', 'low = n % place, the digits below.', 'n - Math.floor(n / place) * place is the same.', 'Suffix of a number below a place.'),
      N(11, 'Checks whether the digit here is 0.', 'Then the last cycle has not reached its block of ones yet.', 'Compares cur with 0.', 'A lookup table over cur would hide the reasoning.', 'Case split on the current digit.'),
      N(12, 'Adds the full cycles only.', 'Only high complete blocks of place ones fit.', 'Adds high * place to total.', 'Adding low here would count ones that do not exist.', 'Counting complete blocks.'),
      N(13, 'Handles a 1 in this place.', 'The last block is partly reached: from its start up to n.', 'Taken when cur is exactly 1.', 'Treating 1 like 2+ would overcount by place - low - 1.', 'Case split on the current digit.'),
      N(14, 'Adds the full cycles plus low + 1.', 'Numbers with this 1 reached so far in the partial block: low + 1 of them.', 'high * place + low + 1.', 'Counting those numbers one by one is the brute force.', 'Counting a partial block.'),
      N(16, 'Adds high + 1 full blocks.', 'A digit of 2 or more means the last block of ones is complete.', '(high + 1) * place.', 'Adding place for each digit above 1 would overcount.', 'Counting complete blocks.'),
      N(18, 'Moves one place to the left.', 'The next pass counts ones in the next decimal place.', 'place multiplies by 10.', 'Dividing n by 10 each pass works with a separate place counter.', 'Stepping through decimal places.'),
      N(20, 'Returns the total number of ones.', 'Every place within n has been counted.', 'Returns total, summed over all places.', 'Returning per-place counts would need an array.', 'The end of a place-by-place count.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'One pass per decimal digit of n, constant work each; only a handful of numbers are kept.' },
  },
  teaching: {
    statement: 'Write down every whole number from 0 up to n in ordinary decimal. Count how many times the digit 1 appears in all of them together (11 contributes two) and return that count.',
    inputFormat: 'n: a whole number (0 to 200 here; up to 10^9 in the original).',
    outputFormat: 'One number: how many 1 digits appear in total across 0, 1, 2, …, n.',
    intuition: 'Look at one decimal place at a time. At the tens place, the ones show up in blocks of ten (10–19, 110–119, …), one block per hundred. How many full blocks fit below n, and how much of the last one is reached, depends only on the digits above, at and below that place.',
    bruteForce: 'Peel the digits of every number from 1 to n and count the 1s: O(n log n). Digit DP over the digits of n is the general middle step.',
    optimal: 'For each place p, add high·p, plus low + 1 if the digit there is 1, or p if it is 2 or more: O(log n) time, O(1) space.',
    edgeCases: ['n = 0 → 0 (there is no 1 at all).', 'n = 1 → 1.', 'Numbers with several 1s, such as 111, count every 1.', 'Large n (up to 10^9): counting number by number is far too slow; place-by-place stays at about 10 steps.'],
    mistakes: ['Counting numbers that contain a 1 instead of counting the 1 digits.', 'Forgetting the low + 1 case when the digit at the place is exactly 1.', 'Looping while place < n instead of place <= n, which misses n = 1, 10, 100.'],
    hints: ['How many times does a 1 appear in the units place among 0 … 99? In the tens place?', 'Split n around one place into the part above, the digit, and the part below.'],
    interview: 'Start with the brute force and its O(n log n) cost, then do the per-place counting with a worked example; mention digit DP as the general tool for "count digits with property X up to n".',
  },
  examples: [
    { name: 'Teens included', raw: { n: '125' }, why: 'Every place matters: ones in the units, the 10–19 and 110–119 blocks, and the hundreds 100–125.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The smallest input: no 1 is ever written, so 0.' },
    { name: 'Exactly a power of ten', raw: { n: '100' }, why: 'The last number adds a single 1 in the hundreds place; the loop must include place = 100.' },
    { name: 'Digit zero in the middle', raw: { n: '107' }, why: 'The tens digit is 0, so the 110–119 block of tens-place ones is not reached.' },
    { name: 'Single digit above one', raw: { n: '7' }, why: 'Only the number 1 has a 1: the answer is 1.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.1 ? randInt(rand, 0, 1) : r < 0.4 ? randInt(rand, 0, 20) : randInt(rand, 0, MAXN);
    return { n: S(n) };
  },
});
