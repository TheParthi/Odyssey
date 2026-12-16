import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 600;

const header = solveNote(
  'returns, as text, the smallest positive number whose digits multiply to n, or "-1" when no such number exists',
  'n, the product the digits must make',
  'A plain function is enough: one number in, one short string out.',
  'Building the smallest number from a digit product, a classic greedy factor split.',
);

const shown = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);

export const smallestNumberWithGivenDigitProduct = problem<In, string>({
  id: 'smallest-number-with-given-digit-product',
  title: 'Smallest Number With Given Digit Product',
  source: restCredit(677, 'Smallest Number With Given Digit Product', [
    tufPage('smallest-number-with-given-digit-product', 'Smallest Number With Given Digit Product'),
    doocs(2847, 'Smallest Number With Given Digit Product'),
    page('doocs LeetCode wiki 625. Minimum Factorization — related, not the same: it returns a 32-bit integer and 0 when there is no answer', 'https://leetcode.doocs.org/en/lc/625/', 'related'),
    leetcode('smallest-number-with-given-digit-product', 2847, 'Smallest Number With Given Digit Product'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0677'],
  fields: [{ name: 'n', label: 'Digit product n', hint: `A whole number from 1 to ${S(MAX_N)}.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows n up to 10^18 and returns a string because the answer can be very long; ${S(MAX_N)} keeps the every-digit-set search readable.)`,
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX_N);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    let m = n;
    for (const p of [2, 3, 5, 7]) while (m % p === 0) m /= p;
    if (m !== 1) return '-1';
    for (let x = 1; ; x++) {
      let prod = 1;
      for (const ch of String(x)) prod *= Number(ch);
      if (prod === n) return String(x);
    }
  },
  format: (o) => o,
  pic(v) {
    const digits = Array.isArray(v['digits']) ? shown(v['digits']) : shown(v['pick']);
    const marks: Record<string, number> = {};
    if (typeof v['d'] === 'number' && digits.length > 0) marks[`d = ${S(v['d'])}`] = digits.length - 1;
    return arrayViz(digits, { marks, highlight: digits.length > 0 ? [digits.length - 1] : [] });
  },
  brute: {
    name: 'List every set of digits, keep the best',
    idea: 'Search every way to write n as a product of digits 2..9, taking digits in non-decreasing order so each set of digits appears once, already in its smallest arrangement. Among the strings found, the shortest wins, and among equal lengths the smallest.',
    watch: ['rest', 'd', 'pick', 'found', 'best', 's'],
    listing: `function solve({ n }) {
  if (n === 1) {
    return '1';
  }
  let best = '';
  const found = [];
  const pick = [];
  function grow(rest, low) {
    if (rest === 1) {
      found.push(pick.join(''));
      return;
    }
    for (let d = low; d <= 9; d++) {
      if (rest % d === 0) {
        pick.push(d);
        grow(rest / d, d);
        pick.pop();
      }
    }
  }
  grow(n, 2);
  if (found.length === 0) {
    return '-1';
  }
  best = found[0];
  for (const s of found) {
    if (s.length < best.length || (s.length === best.length && s < best)) {
      best = s;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Checks whether n is 1, the one product the search below cannot spell.', 'An empty set of digits multiplies to 1, but the answer must be a real positive number.', 'A single comparison against 1 before any search starts.', 'Letting the search return an empty string and patching it later is easy to forget.', 'Handling the identity value of a product before a search.'),
      N(3, 'Returns "1", the smallest number whose digit product is 1.', 'The digit 1 multiplies to 1, and no positive number is smaller.', 'The text "1" is returned at once, skipping the search.', 'Returning "11" or "" would both be wrong; one digit is enough.', 'Answering the trivial case directly.'),
      N(5, 'Starts best as an empty string, to be filled after the search.', 'Declaring it up front keeps it visible in the panel during the search.', 'An empty string is a placeholder; it is replaced by the first found string.', 'Declaring it after the search works too but hides it while the search runs.', 'Declaring a result holder before a long search.'),
      N(6, 'Creates the list found, which collects every digit string that works.', 'The brute force compares all candidates at the end, so it keeps them all.', 'Each finished digit string is pushed onto this array.', 'Keeping only the best so far would save memory; collecting shows the whole search.', 'Collect-then-choose exhaustive searches.'),
      N(7, 'Creates pick, the digits chosen so far on the current search path.', 'The search adds one digit at a time and takes it back when it returns.', 'push adds a digit, pop removes the last one.', 'Passing a new array on each call avoids the pop but copies more.', 'Backtracking with one shared path array.'),
      N(8, 'Declares grow, which finds every digit set for what is left of the product.', 'rest is the part of n not yet covered; low is the smallest digit allowed next.', 'Each call tries each digit from low to 9 that divides rest.', 'Requiring digits in non-decreasing order stops the same set appearing in many orders.', 'Enumerating combinations with repetition by recursion.'),
      N(9, 'Checks whether the remaining product is fully covered.', 'When rest reaches 1 the digits in pick multiply exactly to n.', 'A comparison of rest with 1.', 'Checking the product of pick instead would recompute it every call.', 'The success base case of a factor search.'),
      N(10, 'Saves the digits in pick as one candidate string.', 'pick is non-decreasing, so its text is the smallest number using these digits.', 'join with no separator glues the digits into a string.', 'Storing the array would need joining later anyway.', 'Recording a finished path in backtracking.'),
      N(11, 'Ends this call; nothing more can be added once rest is 1.', 'Adding more digits would need digit 1, which never shortens the answer.', 'A bare return goes back to the caller, which then pops its digit.', 'Continuing the loop would only find digits that do not divide 1.', 'Leaving a recursive call at its base case.'),
      N(13, 'Tries each digit d from low up to 9 as the next digit.', 'Every allowed digit might start a valid way to finish the product.', 'd starts at low, so digits never go down along a path.', 'Trying 1 would loop forever without changing rest, so the search starts at 2.', 'The branching loop of a backtracking search.'),
      N(14, 'Checks whether d divides what is left of the product.', 'A digit that does not divide rest can never be part of a set multiplying to n.', 'The remainder rest % d must be zero.', 'Skipping this test would let rest become a fraction.', 'Pruning branches that cannot succeed.'),
      N(15, 'Puts d on the current path.', 'The deeper call must see d as already chosen.', 'push appends d to pick.', 'Building a new array per call avoids undoing but copies the path.', 'Choosing a step in backtracking.'),
      N(16, 'Searches on with d taken out of the product.', 'The rest of the digits must multiply to rest / d, and none may be below d.', 'The division is exact because d divides rest; low becomes d.', 'Passing low = 2 again would find the same sets in every order.', 'The recursive step of a backtracking search.'),
      N(17, 'Takes d back off the path.', 'The next digit in the loop starts from the same path as before d was added.', 'pop removes the last digit, which is d.', 'Forgetting this leaves stale digits in pick for later candidates.', 'Undoing a choice in backtracking.'),
      N(21, 'Starts the search with the whole of n and digits from 2 upward.', 'Every candidate digit string comes out of this one call tree.', 'grow(n, 2) covers every non-decreasing digit set.', 'A loop over the first digit would duplicate the inner logic.', 'Launching a recursive search from the top.'),
      N(22, 'Checks whether the search found nothing.', 'If no digit set works, n has a prime factor above 7 and no answer exists.', 'An empty found list has length 0.', 'Checking for primes 11, 13… first is faster but is not this brute force.', 'Reporting an empty search result.'),
      N(23, 'Returns "-1", the answer when no digits can make n.', 'The problem asks for "-1" as text when there is no such number.', 'The string is returned directly.', 'Returning the number -1 would not match the string output.', 'The no-answer case of a construction problem.'),
      N(25, 'Takes the first found string as the best so far.', 'Comparisons need a starting candidate; any real one will do.', 'found[0] is the first set the search reached.', 'Starting from a very long dummy string is clumsier.', 'Seeding a running minimum with the first item.'),
      N(26, 'Looks at each found digit string s in turn.', 'The answer is the smallest of them as a number.', 'for…of walks the array in order.', 'Sorting the whole list by length then text also works.', 'Choosing the minimum from a collection.'),
      N(27, 'Checks whether s is a smaller number than best.', 'Fewer digits always mean a smaller number; with equal length, text order equals number order.', 'Length first, then a string comparison for equal lengths.', 'Converting to numbers would overflow for long answers in the real problem.', 'Comparing big numbers stored as digit strings.'),
      N(28, 'Records s as the new best.', 'It is the smallest number seen so far.', 'A plain assignment over the old best.', 'Keeping its index instead would work the same way.', 'Updating a running minimum.'),
      N(31, 'Returns the smallest digit string found.', 'Every digit set has been compared, so best is the answer.', 'best is already text, as the output format needs.', 'Returning found sorted would answer a different question.', 'The end of a collect-then-choose search.'),
    ],
    complexity: { time: 'O(k · d)', space: 'O(k · d)', reason: 'k is the number of digit sets that multiply to n and d the longest set; every set is built and stored once, and k grows quickly as n gets more small prime factors.' },
  },
  optimal: {
    name: 'Peel off the biggest digits first',
    idea: 'Divide n by 9 as long as it goes, then by 8, and so on down to 2. Big digits cover more of the product per digit, so the answer has as few digits as possible; then the digits are written smallest first. If anything other than 1 is left over, no answer exists.',
    watch: ['d', 'rest', 'digits'],
    listing: `function solve({ n }) {
  if (n === 1) {
    return '1';
  }
  let rest = n;
  const digits = [];
  for (let d = 9; d >= 2; d--) {
    while (rest % d === 0) {
      rest = rest / d;
      digits.push(d);
    }
  }
  if (rest !== 1) {
    return '-1';
  }
  digits.reverse();
  return digits.join('');
}`,
    notes: [
      header,
      N(2, 'Checks whether n is 1, the case the digit loop would leave empty.', 'No digit from 2 to 9 divides 1, so the loop below collects nothing.', 'A single comparison before the loop.', 'Returning digits.join("") || "1" at the end hides the case in a trick.', 'Handling the identity value of a product up front.'),
      N(3, 'Returns "1", the smallest number whose digit product is 1.', 'The digit 1 is the only one-digit answer and nothing is smaller.', 'The text "1" goes straight back.', 'Leaving it to the loop would return an empty string.', 'Answering the trivial case directly.'),
      N(5, 'Copies n into rest, the part of the product not yet covered.', 'rest shrinks as digits are taken out; n stays as given.', 'A plain copy of the number.', 'Dividing n itself would work but loses the original value for the record.', 'Keeping a running remainder.'),
      N(6, 'Creates digits, the digits taken out, largest first.', 'They are collected from 9 down and reversed at the end.', 'An empty array that grows with push.', 'Building a string directly would need prepending, which is clumsier.', 'Collecting the pieces of a greedy split.'),
      N(7, 'Tries each digit d from 9 down to 2.', 'Taking the biggest digits first leaves the fewest digits in total.', 'd counts down; 1 is skipped because it never changes the product.', 'Going from 2 up would make 2·2·2 instead of 8 and give a longer number.', 'Greedy choice of the largest piece first.'),
      N(8, 'Keeps going while d still divides what is left.', 'A digit may be used many times, such as 9 · 9.', 'The test rest % d === 0 is checked before every division.', 'An if would take each digit at most once and miss repeats.', 'Draining a factor completely before moving on.'),
      N(9, 'Takes the factor d out of the remaining product.', 'Digit d now accounts for that much of n.', 'The division is exact because d divides rest.', 'Counting how many times d divides first gives the same result.', 'Removing a found factor.'),
      N(10, 'Records d as one digit of the answer.', 'Every division by d becomes one digit d in the number.', 'push appends it, so the array runs from large digits to small.', 'Unshift would build the final order directly but costs more per call.', 'Collecting the digits of a greedy split.'),
      N(13, 'Checks whether some product is still uncovered.', 'Anything left is built from primes above 7, which no digit can supply.', 'rest is 1 exactly when n split fully into digits.', 'Factoring n into primes first answers the same question.', 'Detecting an impossible construction.'),
      N(14, 'Returns "-1", the answer when no digits multiply to n.', 'The problem asks for "-1" as text when no such number exists.', 'The text is returned straight away.', 'Returning the number -1 would not match the string output.', 'The no-answer case of a construction problem.'),
      N(16, 'Reverses digits so the smallest come first.', 'With the digit count fixed, putting small digits in front gives the smallest number.', 'reverse turns the large-to-small list into small-to-large in place.', 'Sorting would also work, at a little more cost.', 'Arranging chosen digits into the smallest number.'),
      N(17, 'Joins the digits into the answer string.', 'The answer can be long in the real problem, so it is returned as text.', 'join with an empty separator glues the digits together.', 'Building a number would overflow for long answers.', 'Turning a digit list into its decimal text.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'Each division at least halves rest, so there are at most log₂ n divisions and digits; the eight digit tries are a constant. The digit list holds O(log n) entries (O(1) beyond the output).' },
  },
  teaching: {
    statement: 'Given a positive whole number n, find the smallest positive number whose digits, multiplied together, equal n. Return it as a string, because it can be very long. If no number has that digit product, return the string "-1".',
    inputFormat: 'n: one positive whole number, the product the digits must make.',
    outputFormat: 'A string: the smallest such number written in decimal, or "-1" when none exists.',
    intuition: 'A shorter number is always smaller, so first use as few digits as possible: take out 9s, then 8s, down to 2s, because a big digit covers more of the product than several small ones. Then write the digits smallest first. A leftover factor such as 11 or 13 cannot be any digit, so the answer is "-1".',
    bruteForce: 'Search every set of digits 2..9 whose product is n, in non-decreasing order so each set appears once, and keep the shortest, then smallest, string. The number of sets grows fast as n gains small prime factors.',
    optimal: 'Divide by 9, 8, …, 2 as long as each divides, collect the digits, check that 1 is left, and write the digits in increasing order: O(log n) divisions.',
    edgeCases: ['n = 1 → "1": a single digit 1, not an empty string.', 'n is a prime such as 7 → the single digit "7".', 'n has a prime factor above 7, such as 26 = 2 · 13 → "-1".', 'n is a big power of 2, such as 512 → "888", not a long run of 2s.'],
    mistakes: ['Taking small digits first (2s before 8s), which makes the number longer.', 'Returning "" instead of "1" when n is 1.', 'Forgetting to check what is left over, so an n like 26 returns a wrong number instead of "-1".', 'Writing the digits largest first, which gives a bigger number.'],
    hints: ['Which matters more for being small: the number of digits, or which digits they are?', 'Why can digit 1 be ignored, and which prime factors can no digit supply?'],
    interview: 'Say why fewest digits wins, then why biggest digits first gives the fewest (8 replaces 2·2·2, 9 replaces 3·3, 6 replaces 2·3). Mention returning a string because n can be up to 10^18 and the answer can be long, and the n = 1 case.',
  },
  examples: [
    { name: 'Two big digits beat four small ones', raw: { n: '72' }, why: '72 can be 2·2·2·9, 2·4·9, 3·3·8 and more; the shortest is 8·9, written as "89".' },
    { name: 'One digit beats three', raw: { n: '8' }, why: 'The search finds "222", "24" and "8"; the single digit 8 is the smallest number.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The smallest case: the answer is "1", not an empty string.' },
    { name: 'A factor no digit can make', raw: { n: '26' }, why: '26 = 2 · 13, and 13 is not a digit, so the answer is "-1".' },
    { name: 'Three digits including a 5', raw: { n: '360' }, why: '360 splits greedily into 9, 8 and 5, written smallest first as "589".' },
  ],
  generate(rand) {
    if (rand() < 0.6) {
      let n = 1;
      const k = randInt(rand, 0, 4);
      for (let i = 0; i < k; i++) {
        const d = randInt(rand, 1, 9);
        if (n * d <= MAX_N) n *= d;
      }
      return { n: S(n) };
    }
    return { n: S(randInt(rand, 1, rand() < 0.3 ? 20 : MAX_N)) };
  },
});
