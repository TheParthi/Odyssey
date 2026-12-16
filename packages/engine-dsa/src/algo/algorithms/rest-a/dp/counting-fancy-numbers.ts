import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, err, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly l: number;
  readonly r: number;
}

const header = solveNote(
  'counts the numbers from l to r that are good themselves or have a good digit sum',
  'l and r',
  'A plain function plus small helper functions; each helper does one job the main loop needs.',
  'Counting numbers in a range by a digit property: digit DP questions, ID or ticket number rules.',
);

const GOOD_NOTES = (at: number) => [
  N(at, 'Declares isGood, which says whether num\'s digits rise strictly or fall strictly.', 'Both the number and its digit sum are tested with the same rule.', 'num is read as text so its digits can be compared side by side.', 'Working with % 10 and / 10 also works but reads the digits backwards.', 'A reusable predicate called from a counting loop.'),
  N(at + 1, 'Turns num into its digit text, text.', 'Neighbouring digits are compared as characters.', 'String(num) gives the decimal digits; one-digit text skips the loop.', 'Comparing characters works because 0 to 9 are in order in character codes.', 'Inspecting the digits of a number.'),
  N(at + 2, 'Assumes the digits rise until a pair says otherwise.', 'up stays true only if every next digit is bigger.', 'Any pair with text[i] <= text[i - 1] clears it.', 'Returning early on failure is faster but needs both flags to fail.', 'Proving "for all pairs" with a flag.'),
  N(at + 3, 'Assumes the digits fall until a pair says otherwise.', 'down stays true only if every next digit is smaller.', 'Any pair with text[i] >= text[i - 1] clears it.', 'Checking rise and fall in separate loops reads the text twice.', 'Proving "for all pairs" with a flag.'),
  N(at + 4, 'Walks each pair of neighbouring digits.', 'Strict rise or fall is a statement about every neighbouring pair.', 'i starts at 1 so text[i - 1] always exists.', 'A one-digit number has no pairs, so both flags stay true.', 'Comparing neighbours in a sequence.'),
  N(at + 5, 'Clears up if this pair does not rise.', 'An equal or smaller digit breaks a strict rise.', 'Character comparison: "3" <= "5" is true just like 3 <= 5.', 'Using < instead of <= would wrongly allow equal digits.', 'Breaking a monotone run.'),
  N(at + 6, 'Clears down if this pair does not fall.', 'An equal or larger digit breaks a strict fall.', 'The mirror of the line above.', 'Allowing equal digits would make 11 good, which the rule forbids.', 'Breaking a monotone run.'),
  N(at + 8, 'Returns true if the digits rise strictly or fall strictly.', 'Good means one of the two directions held for every pair.', 'One-digit numbers return true: both flags were never cleared.', 'Returning up && down would only accept one-digit numbers.', 'Combining two checks into one answer.'),
];

const ISGOOD = `function isGood(num) {
  const text = String(num);
  let up = true;
  let down = true;
  for (let i = 1; i < text.length; i++) {
    if (text[i] <= text[i - 1]) up = false;
    if (text[i] >= text[i - 1]) down = false;
  }
  return up || down;
}`;

const scalar = (v: unknown): string => (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string' ? String(v) : '–');

export const countingFancyNumbers = problem<In, number>({
  id: 'counting-fancy-numbers',
  title: 'Counting Fancy Numbers',
  source: restCredit(1321, 'Counting Fancy Numbers', [page('TakeUForward practice page: "Counting Fancy Numbers"', 'https://takeuforward.org/practice/dsa/counting-fancy-numbers')]),
  family: 'dp',
  catalogueIds: ['t1321'],
  fields: [
    { name: 'l', label: 'From l', hint: 'A whole number from 1 to 200.' },
    { name: 'r', label: 'To r', hint: 'A whole number from l to 200, at most 40 more than l.' },
  ],
  limits: '1 ≤ l ≤ r ≤ 200 and r - l ≤ 40. (The original allows r up to 10^15; these limits keep the brute force readable.)',
  parse(raw): Parsed<In> {
    const l = intValue(raw['l'], 'l', 1, 200);
    if (!l.ok) return l;
    const r = intValue(raw['r'], 'r', 1, 200);
    if (!r.ok) return r;
    if (r.input < l.input) return err('r', `r (${String(r.input)}) must be at least l (${String(l.input)}).`);
    if (r.input - l.input > 40) return err('r', 'Keep the range to at most 41 numbers (r - l ≤ 40).');
    return { ok: true, input: { l: l.input, r: r.input } };
  },
  oracle({ l, r }) {
    const good = new Set<number>([0]);
    for (let mask = 1; mask < 1024; mask++) {
      const ds: number[] = [];
      for (let d = 0; d <= 9; d++) if ((mask >> d) & 1) ds.push(d);
      const down = Number([...ds].reverse().join(''));
      good.add(down);
      if (ds[0] !== 0 || ds.length === 1) good.add(Number(ds.join('')));
    }
    let n = 0;
    for (let v = l; v <= r; v++) {
      let s = 0;
      for (const ch of String(v)) s += Number(ch);
      if (good.has(v) || good.has(s)) n++;
    }
    return n;
  },
  format: (o) => S(o),
  pic(v) {
    const map = v['next'] instanceof Map ? (v['next'] as Map<number, number>) : v['free'] instanceof Map ? (v['free'] as Map<number, number>) : null;
    if (map !== null) return hashViz([], map, null, null);
    if (Array.isArray(v['stack'])) {
      const vals: number[] = (v['stack'] as unknown[]).map((e): number => (Array.isArray(e) && typeof e[0] === 'number' ? e[0] : 0));
      return arrayViz(vals, { marks: {}, highlight: vals.length > 0 ? [vals.length - 1] : [] });
    }
    const rows: Array<readonly [string, string]> = [
      ['count', scalar(v['count'])],
      ['x', scalar(v['x'])],
      ['sum', scalar(v['sum'])],
      ['text', scalar(v['text'])],
      ['up', scalar(v['up'])],
      ['down', scalar(v['down'])],
    ];
    return hashViz([], rows, null, null);
  },
  brute: {
    name: 'Test every number in the range',
    idea: 'Walk x from l to r. Add up its digits, then call x fancy if x itself is good or its digit sum is good. Simple, but it costs one test per number, hopeless for a range of 10^15.',
    watch: ['count', 'x', 'sum', 't', 'fancy', 'num', 'text', 'up', 'down', 'i'],
    listing: `function solve({ l, r }) {
  let count = 0;
  for (let x = l; x <= r; x++) {
    let sum = 0;
    for (let t = x; t > 0; t = Math.floor(t / 10)) {
      sum += t % 10;
    }
    const fancy = isGood(x) || isGood(sum);
    if (fancy) {
      count++;
    }
  }
  return count;
}
${ISGOOD}`,
    notes: [
      header,
      N(2, 'Starts the count of fancy numbers at zero.', 'Each fancy x adds one.', 'A plain counter.', 'Collecting the fancy numbers in a list would also let you print them.', 'Counting matches in a range.'),
      N(3, 'Walks every x from l to r.', 'The brute force tests each number on its own.', 'x goes up by one each pass, including r itself.', 'This is the step that cannot scale to 10^15 numbers.', 'A plain scan of a range.'),
      N(4, 'Starts the digit sum of x at zero.', 'The second half of the rule needs x\'s digit sum.', 'sum collects one digit per pass of the next loop.', 'Summing the characters of String(x) gives the same value.', 'Resetting an accumulator per item.'),
      N(5, 'Peels the digits of x off from the right.', 'Each pass exposes the last digit with t % 10.', 't starts at x and loses its last digit each pass (integer division by 10).', 'Reading String(x) left to right is equivalent.', 'Splitting a number into digits.'),
      N(6, 'Adds the last digit of t to sum.', 'After the loop, sum is the digit sum of x.', 't % 10 is the units digit.', 'Number(ch) on each character does the same.', 'Accumulating digits.'),
      N(8, 'Decides whether x is fancy.', 'Fancy means x is good or its digit sum is good.', '|| skips the second call when x is already good.', 'Computing both every time is wasteful but harmless.', 'Combining two tests into one flag.'),
      N(9, 'Checks the fancy flag.', 'Only fancy numbers are counted.', 'The flag was computed on the line above, so the test has no side effects.', 'Calling isGood inside the if would run it twice for the record.', 'Branching on a precomputed result.'),
      N(10, 'Counts x as fancy.', 'It passed the rule.', 'count grows by one.', 'count += fancy ? 1 : 0 does the same without the branch.', 'Counting matches.'),
      N(13, 'Returns the number of fancy values in [l, r].', 'Every x in the range has been tested.', 'count is the finished total.', 'Returning the list of fancy numbers answers a different question.', 'The end of a counting scan.'),
      ...GOOD_NOTES(15),
    ],
    complexity: { time: 'O((r - l) · log r)', space: 'O(1)', reason: 'Each of the r - l + 1 numbers has about log10(r) digits, read once for the sum and once or twice for the good test.' },
  },
  optimal: {
    name: 'Digit DP on the sum, plus the few good numbers',
    idea: 'Split the fancy numbers into two kinds that never overlap: those whose digit sum is good (counted by a digit DP that tracks only the running sum, as a prefix count up to r minus up to l - 1), and good numbers whose digit sum is not good. Good numbers have strictly rising or falling digits, so there are only about a thousand of them below 10^15; build them digit by digit.',
    watch: ['count', 'stack', 'd', 'v', 'ds', 'dir', 'x', 'free', 'tight', 'ch', 'dx', 'next', 's', 'c', 'num', 'text', 'up', 'down', 'i'],
    listing: `function solve({ l, r }) {
  let count = goodSumsUpTo(r) - goodSumsUpTo(l - 1);
  const stack = [];
  for (let d = 1; d <= 9 && d <= r; d++) {
    stack.push([d, d, 0]);
  }
  while (stack.length > 0) {
    const [v, ds, dir] = stack.pop();
    if (v >= l) {
      const sumOk = isGood(ds);
      if (!sumOk) count++;
    }
    const last = v % 10;
    for (let d = dir >= 0 ? last + 1 : 10; d <= 9 && v * 10 + d <= r; d++) {
      stack.push([v * 10 + d, ds + d, 1]);
    }
    for (let d = 0; dir <= 0 && d < last && v * 10 + d <= r; d++) {
      stack.push([v * 10 + d, ds + d, -1]);
    }
  }
  return count;
}
function goodSumsUpTo(x) {
  let free = new Map();
  let tight = 0;
  for (const ch of String(x)) {
    const dx = Number(ch);
    const next = new Map();
    for (const [s, c] of free) {
      for (let d = 0; d <= 9; d++) {
        next.set(s + d, (next.get(s + d) ?? 0) + c);
      }
    }
    for (let d = 0; d < dx; d++) {
      next.set(tight + d, (next.get(tight + d) ?? 0) + 1);
    }
    free = next;
    tight += dx;
  }
  free.set(tight, (free.get(tight) ?? 0) + 1);
  let total = 0;
  for (const [s, c] of free) {
    const ok = isGood(s);
    if (ok) total += c;
  }
  return total;
}
${ISGOOD}`,
    notes: [
      header,
      N(2, 'Counts the numbers in [l, r] whose digit sum is good.', 'Numbers with a good sum are fancy whatever their digits; a prefix count turns a range into two calls.', 'goodSumsUpTo(x) counts 0..x, so the difference counts l..r.', 'Scanning the range number by number is the brute force this replaces.', 'Range counts as a difference of prefix counts.'),
      N(3, 'Starts an empty stack of good numbers still to visit.', 'Good numbers are built digit by digit from a first digit.', 'Each entry is [value, digit sum, direction].', 'A queue would visit them in size order; the order does not matter here.', 'Depth-first generation of a small family.'),
      N(4, 'Tries every possible first digit 1 to 9 that does not pass r.', 'Every good number starts with one of these.', 'd stops at 9 or at r, whichever comes first.', 'Starting at 0 would count 0, which is outside every range here.', 'Seeding a generation search.'),
      N(5, 'Pushes the one-digit number d.', 'One-digit numbers are good and can grow either way.', 'Direction 0 means "not decided yet"; its digit sum is d itself.', 'Pushing only the value would mean recomputing its sum and direction later.', 'Carrying state with each search node.'),
      N(7, 'Keeps going while good numbers remain to visit.', 'Every good number up to r is pushed exactly once.', 'The stack empties when no number can grow without passing r.', 'Recursion would do the same with the call stack.', 'The main loop of a depth-first search.'),
      N(8, 'Takes the next good number v with its digit sum ds and direction dir.', 'These three values are all that is needed to test it and grow it.', 'Array destructuring unpacks the stored triple.', 'Separate stacks for each field would have to stay in step.', 'Popping a search node.'),
      N(9, 'Checks that v is inside the range [l, r].', 'Good numbers below l are visited only so they can grow; they are not counted.', 'v ≤ r is already guaranteed by the pushes, so only l needs testing.', 'Pruning numbers below l is impossible: small numbers grow into larger ones.', 'Filtering search nodes before the costly test.'),
      N(10, 'Tests whether the digit sum ds of v is good.', 'If it is, v was already counted by the digit DP part.', 'isGood runs on the carried sum, not on v (v is good by construction).', 'Testing v itself would always say true.', 'Keeping two counted parts disjoint.'),
      N(11, 'Counts v as fancy when its digit sum is not good.', 'Good, in range, and missed by the sum part: it is new.', 'count grows by one only when sumOk is false.', 'Dropping the !sumOk test would count such numbers twice.', 'Adding the second, disjoint part of a count.'),
      N(13, 'Reads the last digit of v.', 'A new digit must be bigger (rising) or smaller (falling) than it.', 'v % 10 is the units digit.', 'Storing the last digit in the triple would save this line.', 'Extending a number on the right.'),
      N(14, 'Grows v upward with each bigger digit while it stays within r.', 'Rising numbers stay rising if the new digit is larger; a falling one cannot rise.', 'dir -1 starts d at 10, so the loop does not run; the value test stops it at r.', 'Trying all ten digits with a check inside costs more steps.', 'Generating strictly increasing digit strings.'),
      N(15, 'Pushes the rising extension.', 'It is good, and it may grow further.', 'Its digit sum is ds + d and its direction becomes 1.', 'Recomputing the sum from scratch later would cost a loop.', 'Carrying state into child nodes.'),
      N(17, 'Grows v downward with each smaller digit while it stays within r.', 'Falling numbers stay falling if the new digit is smaller.', 'Only when dir is 0 or -1; d runs from 0 up to last - 1.', 'Counting d downward reads more naturally but can no longer stop at r.', 'Generating strictly decreasing digit strings.'),
      N(18, 'Pushes the falling extension.', 'It is good, and it may grow further.', 'Its digit sum is ds + d and its direction becomes -1.', 'A 10 here is valid: 1 then 0 falls.', 'Carrying state into child nodes.'),
      N(21, 'Returns the number of fancy values in [l, r].', 'Both disjoint parts have been added.', 'count = good-sum numbers + good numbers with a bad sum.', 'Adding the two parts without the !sumOk test would double count.', 'The end of a two-part count.'),
      N(23, 'Declares goodSumsUpTo, which counts 0..x whose digit sum is good.', 'This is the digit DP: only the running digit sum matters for the rule.', 'It walks x\'s digits left to right.', 'A memoised recursion over (position, sum, tight) is the same DP top-down.', 'Counting numbers up to a bound by a digit property.'),
      N(24, 'Starts free, the map from digit sum to how many prefixes are already below x.', 'Once a prefix is smaller than x\'s prefix, its remaining digits are free.', 'Empty at first: no prefix is smaller yet.', 'An array of 136 sums would also do.', 'The "loose" state of a digit DP.'),
      N(25, 'Starts tight, the digit sum of x\'s own prefix.', 'Exactly one prefix still equals x so far; only its sum matters.', 'tight grows by each digit of x.', 'A second map would hold just one entry, so one number is enough.', 'The "tight" state of a digit DP.'),
      N(26, 'Walks the digits of x from left to right.', 'Each position adds one digit to every prefix.', 'String(x) gives the digits; 0 gives a single "0".', 'Reading digits with % 10 would go right to left.', 'The position loop of a digit DP.'),
      N(27, 'Reads this digit of x as a number, dx.', 'Smaller digits at this position leave the tight path.', 'Number("7") is 7.', 'ch.charCodeAt(0) - 48 is the same.', 'Converting a digit character.'),
      N(28, 'Starts the map for prefixes one digit longer, next.', 'The new layer is built from the old one.', 'A fresh empty map.', 'Updating free in place would mix old and new sums.', 'Layer-by-layer DP.'),
      N(29, 'Takes each free sum s with its count c.', 'Free prefixes can take any next digit.', 'Iterating the map yields [sum, count] pairs.', 'An array indexed by sum would loop over empty slots too.', 'Reading the previous DP layer.'),
      N(30, 'Tries each next digit d from 0 to 9.', 'A free prefix stays below x whatever digit comes next.', 'All ten digits are allowed.', 'Nothing smaller is correct: every digit is possible here.', 'Transition of the loose state.'),
      N(31, 'Adds c ways to the new sum s + d.', 'Every one of the c prefixes extends by d.', 'get ?? 0 starts a new sum at zero.', 'A plain object keyed by sum also works.', 'Adding counts into a DP cell.'),
      N(34, 'Tries each digit smaller than x\'s digit for the tight prefix.', 'Choosing d < dx makes the prefix smaller than x, so it becomes free.', 'd runs from 0 to dx - 1.', 'd = dx keeps it tight, handled by tight += dx below.', 'Leaving the tight path.'),
      N(35, 'Adds one free prefix with sum tight + d.', 'There is exactly one tight prefix, so it adds one way.', 'Leading zeros are allowed: 007 is just 7, with the same sum.', 'Skipping leading zeros would need a "started" flag and change nothing for sums.', 'Moving from tight to loose.'),
      N(37, 'Makes the new layer the current one.', 'The next digit builds on these prefixes.', 'free now points to next.', 'Copying the map would waste time.', 'Rolling DP layers.'),
      N(38, 'Adds this digit of x to the tight sum.', 'The tight prefix took exactly x\'s digit.', 'tight is the digit sum of x\'s prefix so far.', 'Storing the tight prefix itself is unnecessary: only its sum matters.', 'Following the tight path.'),
      N(40, 'Adds x itself, the end of the tight path.', 'x is in 0..x and its digit sum is tight.', 'One more way for sum tight.', 'Forgetting this line would count 0..x - 1 instead.', 'Including the bound in a prefix count.'),
      N(41, 'Starts the total of numbers with a good sum.', 'The map holds every count; only good sums are added.', 'A plain accumulator.', 'Summing during the DP is not possible: sums are final only at the end.', 'Reading a DP result.'),
      N(42, 'Walks each final digit sum s with its count c.', 'Each sum is tested once, however many numbers share it.', 'At most 136 distinct sums below 10^15.', 'Testing each number separately is the brute force.', 'Collapsing many numbers into a few classes.'),
      N(43, 'Tests whether the sum s is good.', 'Only good sums make their numbers fancy here.', 'isGood runs once per distinct sum.', 'A precomputed table of good sums would skip the call.', 'Testing a class once instead of every member.'),
      N(44, 'Adds the c numbers with this sum when it is good.', 'All of them share the same good sum.', 'One addition counts the whole class.', 'An if block on two lines is the same.', 'Adding a whole class at once.'),
      N(46, 'Returns how many of 0..x have a good digit sum.', 'The caller subtracts two of these to get the range.', 'Both calls count 0, so it cancels.', 'Starting at 1 would need a special case for l - 1 = 0.', 'The end of a prefix count.'),
      ...GOOD_NOTES(48),
    ],
    complexity: { time: 'O(D · 10 · 9D + G)', space: 'O(9D + G)', reason: 'D ≤ 16 digit positions, each spreading at most 9D + 1 sums over 10 digits; G, the number of good numbers, is about a thousand and they are built once.' },
  },
  teaching: {
    statement: 'Call a whole number good if its digits strictly rise from left to right (like 157) or strictly fall (like 952); every one-digit number is good. Call a number fancy if it is good, or if the sum of its digits is good. Given l and r, count the fancy numbers from l to r inclusive.',
    inputFormat: 'l and r: whole numbers with 1 ≤ l ≤ r.',
    outputFormat: 'One whole number: how many fancy numbers lie in [l, r].',
    intuition: 'Two facts shrink the problem. A digit sum below 10^15 is at most 135, so a digit DP needs to remember only the running sum. And good numbers are rare: their digits are distinct and sorted, so there are only about a thousand. Count good-sum numbers with the DP, then add the good numbers the DP missed.',
    bruteForce: 'Test every number in the range: O((r - l) · log r), impossible for ranges of 10^15.',
    optimal: 'Prefix digit DP over the digit sum for both bounds, plus a generation of good numbers up to r that adds those with a bad sum: about D · 10 · 9D steps plus G ≈ 1000.',
    edgeCases: ['All one-digit numbers are good, so 1 to 9 gives 9.', 'Equal neighbouring digits (11, 155) are never good; such a number is fancy only through its sum.', 'A number like 119 has a bad digit sum (11) and is not good: not fancy.', 'Values up to 10^15 overflow 32-bit integers; use 64-bit (JavaScript numbers are exact up to 2^53).'],
    mistakes: ['Counting a good number with a good sum twice, once in each part.', 'Treating "non-decreasing" as good: the rule is strict, so 112 is not good.', 'Forgetting to add the bound x itself in the prefix count (off by one at r).'],
    hints: ['What is the largest possible digit sum of a number below 10^15?', 'How many numbers have strictly increasing digits? Think of choosing a set of digits.', 'Split fancy numbers into two kinds that cannot overlap.'],
    interview: 'Confirm that "strictly" excludes equal digits and that one-digit numbers are good. Then name the two parts: a digit DP keyed by sum (the state space is tiny), and enumeration of good numbers (about a thousand). Say why the parts are disjoint.',
  },
  examples: [
    { name: 'One-digit numbers', raw: { l: '1', r: '9' }, why: 'Every one-digit number is good, so all 9 are fancy.' },
    { name: 'Not fancy at all', raw: { l: '119', r: '119' }, why: '1, 1, 9 neither rises nor falls strictly, and its digit sum 11 has equal digits: the answer is 0.' },
    { name: 'Two-digit stretch', raw: { l: '20', r: '60' }, why: 'Good numbers with the bad sum 11 (29, 38, 47, 56) are found by the generation part; the rest come from the digit DP.' },
    { name: 'Crossing into three digits', raw: { l: '95', r: '135' }, why: 'The DP handles bounds of different lengths, and the generation reaches three-digit good numbers like 123.' },
  ],
  generate(rand) {
    // Mostly one-digit and short two-digit ranges; the full limits (three digits, a span of 40)
    // are drawn rarely, because the digit DP's trace grows with the number of digits.
    const roll = rand();
    const l = roll < 0.85 ? randInt(rand, 1, 9) : roll < 0.98 ? randInt(rand, 10, 40) : randInt(rand, 41, 200);
    const r = Math.min(roll < 0.85 ? 9 : 200, l + (roll < 0.98 ? randInt(rand, 0, 3) : randInt(rand, 0, 40)));
    return { l: S(l), r: S(r) };
  },
});
