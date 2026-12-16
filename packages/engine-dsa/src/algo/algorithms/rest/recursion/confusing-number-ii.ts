import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
}

const MAXN = 200;

const header = solveNote(
  'returns how many numbers from 1 to n turn into a different valid number when rotated half a turn',
  'n',
  'A plain function; the counting needs no class.',
  'Labels that could be misread upside down: price tags, room numbers, dice and badges.',
);

const ROT: Readonly<Record<string, string>> = { '0': '0', '1': '1', '6': '9', '8': '8', '9': '6' };

/** The number and its half-turn, shown one above the other. */
function rotPic(v: Readonly<Record<string, unknown>>) {
  const a = typeof v['x'] === 'number' ? v['x'] : typeof v['num'] === 'number' ? v['num'] : null;
  const b = typeof v['rotated'] === 'number' ? v['rotated'] : typeof v['rot'] === 'number' ? v['rot'] : null;
  const top = a === null ? ' ' : S(a);
  const bottom = b === null ? ' ' : S(b);
  return textViz([
    { label: 'number', text: top, hot: [] },
    { label: 'turned so far', text: bottom, hot: a !== null && b !== null && a !== b ? Array.from({ length: bottom.length }, (_, j) => j) : [] },
  ], 'digits');
}

export const confusingNumberII = problem<In, number>({
  id: 'confusing-number-ii',
  title: 'Confusing Number II',
  source: restCredit(504, 'Confusing Number II', [
    tufPage('confusing-number-ii', 'Confusing Number II'),
    doocs(1088, 'Confusing Number II'),
    leetcode('confusing-number-ii', 1088, 'Confusing Number II'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0504'],
  fields: [{ name: 'n', label: 'Upper limit n', hint: `A whole number from 1 to ${S(MAXN)}. Numbers 1 to n are checked.` }],
  limits: `n from 1 to ${S(MAXN)}. (The original allows n up to 10⁹; the brute force checks every number up to n, so a small n keeps it traceable.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAXN);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    let total = 0;
    for (let x = 1; x <= n; x++) {
      const s = S(x);
      if ([...s].some((c) => ROT[c] === undefined)) continue;
      const turned = [...s].reverse().map((c) => ROT[c] ?? '').join('');
      if (Number(turned) !== x) total++;
    }
    return total;
  },
  format: (o) => S(o),
  pic: rotPic,
  brute: {
    name: 'Rotate every number from 1 to n',
    idea: 'For each x from 1 to n, read its digits from the last one: a digit with no half-turn (2, 3, 4, 5, 7) rules x out; otherwise the turned digit is appended, which builds the rotated number in reverse order, exactly as a half-turn reverses it. Count x when the result differs from x. Easy, but it looks at all n numbers, hopeless for n = 10⁹.',
    watch: ['x', 'rest', 'd', 'rotated', 'count'],
    listing: `function solve({ n }) {
  const turn = [0, 1, -1, -1, -1, -1, 9, -1, 8, 6];
  let count = 0;
  let x = 1;
  let rest = 0;
  let rotated = 0;
  let d = 0;
  for (x = 1; x <= n; x++) {
    rest = x;
    rotated = 0;
    while (rest > 0) {
      d = rest % 10;
      if (turn[d] < 0) {
        break;
      }
      rotated = rotated * 10 + turn[d];
      rest = Math.floor(rest / 10);
    }
    if (rest === 0 && rotated !== x) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Sets up turn: what each digit becomes after a half-turn, or -1 if it has none.', '0, 1 and 8 stay, 6 and 9 swap, and 2, 3, 4, 5, 7 are not digits upside down.', 'An array indexed by the digit itself.', 'An object or Map works the same; an array indexed 0–9 is the shortest.', 'A lookup table for a fixed character mapping.'),
      N(3, 'Starts count at 0 confusing numbers.', 'Each confusing number found adds one.', 'A plain counter.', 'Collecting the numbers would also show which ones they are.', 'Counting matches in a scan.'),
      N(4, 'Declares x, the number being checked.', 'Declared before the loop so the trace can show it on every line.', 'Starts at 1; the loop sets it.', 'A let inside the for header would hide it on the other lines.', 'Declaring loop variables up front for a readable trace.'),
      N(5, 'Declares rest, the digits of x not yet read.', 'Digits are peeled off the end one at a time.', 'A number that shrinks by a factor of 10 per digit.', 'Converting x to a string and looping over characters also works.', 'Digit-by-digit processing.'),
      N(6, 'Declares rotated, the half-turned number being built.', 'Comparing it with x decides whether x is confusing.', 'Built digit by digit as rest is peeled.', 'Building a string and parsing it costs a conversion each time.', 'Building a transformed number arithmetically.'),
      N(7, 'Declares d, the digit just read.', 'Each digit is looked up in turn.', 'Holds rest % 10 on each pass.', 'Reading turn[rest % 10] directly saves a line but hides the digit.', 'Naming the current item for clarity.'),
      N(8, 'Checks every number from 1 to n.', 'The brute force tests each candidate directly.', 'x runs from 1 to n inclusive.', 'Building only numbers made of turnable digits is the optimal idea.', 'Testing every value in a range.'),
      N(9, 'Copies x into rest to peel its digits.', 'x itself is still needed for the comparison.', 'A plain copy of the number x.', 'Peeling x directly would lose it.', 'Working on a copy of a loop variable.'),
      N(10, 'Starts the rotated number at 0.', 'Each digit appended will build it up.', 'Resets it for this x.', 'Forgetting the reset would carry digits from the previous number.', 'Resetting per-item state in a loop.'),
      N(11, 'Keeps going while digits remain.', 'Every digit must be turned.', 'rest reaches 0 after the first digit is read.', 'A for loop over the string\'s characters works the same.', 'Peeling digits with a while loop.'),
      N(12, 'Reads the last digit of rest.', 'The last digit of x becomes the first digit of its half-turn.', 'Takes the remainder rest % 10.', 'Reading the first digit instead would need the length of x.', 'Peeling the lowest digit.'),
      N(13, 'Checks whether this digit has no half-turn.', 'One such digit makes the whole number unreadable upside down.', 'turn[d] is -1 for 2, 3, 4, 5 and 7.', 'Testing all digits before building is a separate pass for the same result.', 'Early exit on an invalid item.'),
      N(14, 'Stops reading x: it cannot be confusing.', 'An invalid digit settles the question.', 'break leaves the while loop with rest still above 0, which marks x as ruled out.', 'A flag variable would say the same thing more explicitly.', 'Leaving a loop early with a sentinel state.'),
      N(16, 'Appends the turned digit to rotated.', 'Reading x backwards and appending gives the digits in half-turn order.', 'rotated × 10 + turn[d]; a turned 0 at the front simply vanishes, as leading zeros do.', 'Prepending to a string would need it parsed later.', 'Reversing a number arithmetically.'),
      N(17, 'Drops the digit just read.', 'The next pass reads the next digit to the left.', 'Integer division by 10.', 'rest = (rest - d) / 10 gives the same value.', 'Peeling digits off a number.'),
      N(19, 'Checks that x had only turnable digits and turns into a different number.', 'That is the definition of a confusing number.', 'rest is 0 only if no break happened; then rotated is compared with x.', 'Checking the flag and the comparison separately takes two ifs.', 'Accepting a candidate after a full check.'),
      N(20, 'Counts x as confusing.', 'It passed both tests.', 'count goes up by one.', 'Storing x would let the trace list the numbers too.', 'Counting matches.'),
      N(23, 'Returns how many confusing numbers were found.', 'Every number from 1 to n has been checked.', 'count is the total.', 'Returning the list would answer a different question.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(1)', reason: 'Each of the n numbers is checked digit by digit, and a number up to n has about log₁₀ n digits; only a few counters are kept.' },
  },
  optimal: {
    name: 'Build only numbers made of turnable digits, rotating as you go',
    idea: 'Most numbers contain a digit with no half-turn, so never make them. Grow numbers digit by digit from 0, 1, 6, 8, 9 (no leading 0), and carry the half-turned value along: a new last digit d becomes the new first digit of the turned number, worth turn[d] × place. Count each built number whose turned value differs; stop growing once a number passes n.',
    watch: ['num', 'rot', 'place', 'd', 'next', 'count'],
    listing: `function solve({ n }) {
  const digits = [0, 1, 6, 8, 9];
  const turn = [0, 1, -1, -1, -1, -1, 9, -1, 8, 6];
  let count = 0;
  function build(num, rot, place) {
    if (num !== rot) {
      count++;
    }
    for (const d of digits) {
      const next = num * 10 + d;
      if (next > n) {
        break;
      }
      build(next, turn[d] * place + rot, place * 10);
    }
  }
  for (const d of [1, 6, 8, 9]) {
    if (d > n) {
      break;
    }
    build(d, turn[d], 10);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Lists the five digits that survive a half-turn, smallest first.', 'Only numbers made from them can be valid upside down, so only they are used to build.', 'An array in increasing order, so numbers grow in increasing order too.', 'Looping 0–9 and skipping bad digits would test five useless digits at every step.', 'Restricting a search to the only useful choices.'),
      N(3, 'Sets up turn: what each digit becomes after a half-turn.', 'The turned value is built alongside the number.', 'Indexed by digit; -1 marks digits never used here.', 'Only five entries are read; an object of five works the same.', 'A lookup table for a fixed mapping.'),
      N(4, 'Starts count at 0 confusing numbers.', 'Each built number that turns into a different one adds one.', 'A counter shared by all calls.', 'Returning counts from build would also work.', 'Counting nodes of a search tree that pass a test.'),
      N(5, 'Declares build(num, rot, place): num is a valid number, rot its half-turn, place the value of its next turned digit.', 'Carrying rot along avoids rotating every number from scratch.', 'place is 10 to the power of num\'s length: where a new digit lands in the turned number.', 'Rotating num at each node (as the brute force does) costs its length each time.', 'Carrying derived state down a recursion.'),
      N(6, 'Checks whether num turns into a different number.', 'That is what makes num confusing; turning into itself (like 69 or 88) does not count.', 'Compares num with rot.', 'Comparing strings would need conversions.', 'Testing each node of a generated tree.'),
      N(7, 'Counts num as confusing.', 'It is at most n (the caller checked) and passes the test.', 'count goes up by one.', 'Collecting num would list the numbers too.', 'Counting matches.'),
      N(9, 'Tries each turnable digit as the next last digit.', 'Every longer valid number is num followed by one of these.', 'd takes 0, 1, 6, 8, 9 in increasing order.', 'Using all ten digits would build numbers that can never be valid.', 'The branching loop of a digit-by-digit generator.'),
      N(10, 'Forms next, num with digit d appended.', 'This is the candidate one digit longer.', 'Computes num × 10 + d.', 'String concatenation then Number() gives the same value more slowly.', 'Growing a number digit by digit.'),
      N(11, 'Checks whether next is already larger than n.', 'Numbers above n are out of range, and so is everything grown from them.', 'Compares next with n.', 'continue instead of break would also be correct, only slower.', 'Pruning a generator by an upper bound.'),
      N(12, 'Stops trying digits for this num.', 'Digits are increasing, so every later d makes an even larger next.', 'break leaves the loop.', 'Checking each remaining digit would find them all too large.', 'Breaking out of a sorted choice loop.'),
      N(14, 'Grows from next, with its turned value and the next place.', 'Turning next puts d\'s turned digit in front of rot: turn[d] × place + rot.', 'Recursive call; place grows by a factor of 10.', 'Recomputing the turn of next from scratch gives the same rot.', 'Incremental update of derived state in a recursion.'),
      N(17, 'Tries each turnable non-zero digit as the first digit.', 'Numbers do not start with 0, and 0 is not in the range 1 to n.', 'd takes 1, 6, 8, 9.', 'Starting from 0 would need a special case for the leading zero.', 'Seeding a generator with its valid first choices.'),
      N(18, 'Checks whether this one-digit number is already above n.', 'Then it and all larger first digits are out of range.', 'Compares d with n.', 'Leaving it to build would count a number above n.', 'Pruning the first level by the bound.'),
      N(19, 'Stops trying first digits.', 'The rest are larger.', 'break leaves the loop.', 'continue would just test the rest and fail.', 'Breaking out of a sorted choice loop.'),
      N(21, 'Builds every valid number that starts with d.', 'A one-digit number turns into turn[d], and its next turned digit lands in the tens place.', 'build(d, turn[d], 10).', 'Passing place = 1 would put the next turned digit in the wrong place.', 'The first call of each subtree.'),
      N(23, 'Returns how many confusing numbers were built.', 'Every valid number up to n was built exactly once.', 'count holds the total.', 'Returning the list would answer another question.', 'The end of a generate-and-count search.'),
    ],
    complexity: { time: 'O(5^L)', space: 'O(L)', reason: 'Only numbers made of the five turnable digits are built, at most about 5^L of them for L = number of digits of n (about 2 million for n = 10⁹), each in O(1). The recursion is L calls deep.' },
  },
  teaching: {
    statement: 'Turn a number half a turn (180°) so it is read upside down. 0, 1 and 8 stay the same, 6 becomes 9 and 9 becomes 6; 2, 3, 4, 5 and 7 cannot be read upside down. The digits also come out in reverse order, and leading zeros of the result are dropped. A number is confusing if every digit can be turned and the result is a different number. Count the confusing numbers from 1 to n.',
    inputFormat: 'n: a positive whole number, the end of the range (included).',
    outputFormat: 'One number: how many of 1, 2, …, n are confusing.',
    intuition: 'Valid numbers use only five digits, so they are rare: about 5^L of them below 10^L instead of 10^L. Generate exactly those, in increasing order, and carry each one\'s turned value with it, so every number costs O(1).',
    bruteForce: 'Check every x from 1 to n: turn it digit by digit and compare. O(n log n), far too slow for n = 10⁹.',
    optimal: 'Depth-first generation from the digits 0, 1, 6, 8, 9 (no leading 0), stopping above n, with the turned value updated as turn[d] × place + rot. O(5^L) for L digits.',
    edgeCases: ['n = 1: 1 turns into 1, so the answer is 0.', 'Numbers ending in 0 lose that digit when turned: 10 becomes 1, so 10 is confusing.', 'Numbers like 69, 88, 96 and 101 turn into themselves and are not confusing.', 'A large n (up to 10⁹) rules out checking every number.'],
    mistakes: ['Forgetting to reverse the digits: a half-turn is a reversal plus turning each digit.', 'Counting numbers that contain 2, 3, 4, 5 or 7.', 'Generating numbers with a leading 0, or counting 0 itself.', 'Placing the new turned digit at the end of rot instead of the front.'],
    hints: ['Which digits can appear at all in a confusing number?', 'How many numbers below 10⁹ use only those digits?', 'If you know the turned value of num, what is the turned value of num followed by digit d?'],
    interview: 'Define the half-turn precisely (reverse, turn digits, drop leading zeros). Present the O(n log n) scan, then the 5^L generator with the incremental turned value. Mention that a digit-DP count minus the self-rotating numbers is another, harder route.',
  },
  examples: [
    { name: 'Up to 25', raw: { n: '25' }, why: 'Confusing numbers 6, 9, 10, 16, 18, 19: six. 11 turns into itself and 20–25 contain a 2.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The smallest case: 1 turns into 1, so nothing is confusing.' },
    { name: 'Up to 110', raw: { n: '110' }, why: 'Includes three-digit numbers: 100 is confusing (turns into 1), 101 is not (turns into itself), and many 2-digit ones; the generator stops at 110.' },
    { name: 'Up to 7', raw: { n: '7' }, why: 'A first digit (8 and 9) is already above n, so the generator breaks out of its first loop early. Only 6 is confusing.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 20) : randInt(rand, 1, MAXN);
    return { n: S(n) };
  },
});
