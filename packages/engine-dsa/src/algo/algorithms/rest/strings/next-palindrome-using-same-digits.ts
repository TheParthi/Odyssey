import type { Parsed, Viz } from '../../../types.js';
import { textViz, type TextRow } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly num: string;
}

const MAX_LEN = 9;

const header = solveNote(
  'returns the smallest palindrome above num that uses exactly the same digits, or an empty string if there is none',
  'num, a palindrome written as a string of digits',
  'A plain function fits: one string in, one string out. The number stays a string because the original can have 100,000 digits.',
  'Puzzle and numbering tasks: the next symmetric code, ticket or plate number from a fixed set of digits.',
);

const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

function draw(v: Vars, input: In): Viz {
  const rows: TextRow[] = [{ label: 'num', text: input.num }];
  if (Array.isArray(v['a'])) {
    const hot: number[] = [];
    for (const key of ['i', 'j', 'lo', 'hi']) {
      const x = v[key];
      if (typeof x === 'number' && x >= 0) hot.push(x);
    }
    rows.push({ label: 'half', text: strs(v['a']).join(''), hot });
  }
  if (Array.isArray(v['pick'])) rows.push({ label: 'pick', text: strs(v['pick']).join(''), hot: [] });
  if (typeof v['cand'] === 'string') rows.push({ label: 'try', text: v['cand'] });
  if (typeof v['best'] === 'string' && v['best'] !== '') rows.push({ label: 'best', text: v['best'], done: Array.from({ length: v['best'].length }, (_, k) => k) });
  return textViz(rows, 'only the left half is rearranged; the right half mirrors it');
}

function parseNum(raw: string | undefined): Parsed<In> {
  const s = (raw ?? '').trim();
  if (s.length === 0) return err('num', 'Enter a palindrome made of digits.');
  if (!/^\d+$/.test(s)) return err('num', 'Only the digits 0–9 are accepted, with no spaces or signs.');
  if (s.length > MAX_LEN) return err('num', `${S(s.length)} digits is over the limit of ${S(MAX_LEN)}.`);
  if (s.length > 1 && s[0] === '0') return err('num', 'A number of several digits cannot start with 0.');
  if (s !== s.split('').reverse().join('')) return err('num', `"${s}" is not a palindrome: it must read the same both ways.`);
  return { ok: true, input: { num: s } };
}

const sortedDigits = (s: string): string => s.split('').sort().join('');

export const nextPalindromeUsingSameDigits = problem<In, string>({
  id: 'next-palindrome-using-same-digits',
  title: 'Next Palindrome Using Same Digits',
  source: restCredit(661, 'Next Palindrome Using Same Digits', [
    tufPage('next-palindrome-using-same-digits', 'Next Palindrome Using Same Digits'),
    doocs(1842, 'Next Palindrome Using Same Digits'),
    leetcode('next-palindrome-using-same-digits', 1842, 'Next Palindrome Using Same Digits'),
  ]),
  family: 'string',
  catalogueIds: ['t0661'],
  fields: [{ name: 'num', label: 'Palindrome num', hint: `1 to ${S(MAX_LEN)} digits that read the same both ways, no leading 0.` }],
  limits: `1–${S(MAX_LEN)} digits. (The original allows up to 100,000; nine keeps the brute force, which tries every order of the left half, within the step budget.)`,
  parse: (raw) => parseNum(raw['num']),
  oracle({ num }) {
    const h = Math.floor(num.length / 2);
    if (h === 0) return '';
    const left = num.slice(0, h);
    const mid = num.length % 2 === 1 ? num.slice(h, h + 1) : '';
    const key = sortedDigits(left);
    for (let x = Number(left) + 1; x < 10 ** h; x++) {
      const cand = String(x).padStart(h, '0');
      if (sortedDigits(cand) === key) return cand + mid + cand.split('').reverse().join('');
    }
    return '';
  },
  format: (o) => (o === '' ? '"" (no larger palindrome)' : o),
  pic: draw,
  brute: {
    name: 'Try every order of the left half',
    idea: 'A palindrome is fixed by its left half (plus the middle digit when the length is odd), so only the left half needs rearranging. Build every ordering of the left-half digits by backtracking, mirror each into a full palindrome, and keep the smallest one above num. With h = n/2 digits that is h! orderings, hopeless for long numbers.',
    watch: ['half', 'mid', 'best', 'pick', 'k', 'cand'],
    listing: `function solve({ num }) {
  const n = num.length;
  const half = num.slice(0, Math.floor(n / 2)).split('');
  const mid = n % 2 === 1 ? num[Math.floor(n / 2)] : '';
  let best = '';
  const used = half.map(() => false);
  const pick = [];
  function build() {
    if (pick.length === half.length) {
      const left = pick.join('');
      const cand = left + mid + left.split('').reverse().join('');
      if (cand > num && (best === '' || cand < best)) {
        best = cand;
      }
      return;
    }
    for (let k = 0; k < half.length; k++) {
      if (used[k]) {
        continue;
      }
      used[k] = true;
      pick.push(half[k]);
      build();
      pick.pop();
      used[k] = false;
    }
  }
  build();
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length n.', 'The half length and whether there is a middle digit both come from it.', 'num.length, read once.', 'Repeating num.length works but reads longer.', 'Naming a size used several times.'),
      N(3, 'Takes the left half of the digits, half.', 'The right half is its mirror, so only these digits can move.', 'slice up to floor(n / 2), then split into single digits.', 'Rearranging all n digits would also create non-palindromes to throw away.', 'Reducing a symmetric problem to one side.'),
      N(4, 'Takes the middle digit, mid, or nothing when n is even.', 'In an odd-length palindrome the middle digit must stay in the middle.', 'Odd n has one centre digit at index floor(n / 2); even n has none.', 'Moving the middle digit into the halves would break the mirror.', 'Handling the centre of a palindrome.'),
      N(5, 'Starts best as the empty string: nothing found yet.', 'The empty string is also the answer when no larger palindrome exists.', 'It is replaced by the first candidate above num.', 'A null with a final check would work as well.', 'A running minimum with a "none" value.'),
      N(6, 'Marks every left-half digit as unused.', 'Each position of the half may be placed once per ordering.', 'map makes one false per digit.', 'Removing digits from a copied list does the same with more copying.', 'Bookkeeping for building permutations.'),
      N(7, 'Starts the ordering being built, pick, empty.', 'Digits are added one by one until a full ordering is formed.', 'push adds a digit, pop takes it back.', 'Passing new arrays down the recursion avoids undoing but copies more.', 'The partial answer of a backtracking search.'),
      N(8, 'Declares build, which extends pick with every unused digit.', 'Every ordering of the left half must be tried.', 'Each call adds one digit, recurses, then undoes the choice.', 'An iterative next-permutation loop over sorted digits avoids recursion.', 'Backtracking over permutations.'),
      N(9, 'Checks whether pick holds every digit of the half.', 'A complete ordering can be turned into a palindrome and judged.', 'pick.length equals half.length at a leaf.', 'Passing a depth counter gives the same test.', 'The base case of a backtracking search.'),
      N(10, 'Joins the ordering into the new left half.', 'It is about to be mirrored.', 'join("") glues the digits into one string.', 'Building the string during the recursion would skip this step.', 'Turning a choice list into text.'),
      N(11, 'Builds the full candidate palindrome, cand.', 'Left half, middle digit, then the left half reversed reads the same both ways.', 'Reverse by splitting, reversing and joining.', 'A loop that adds digits from the end would build the mirror too.', 'Making a palindrome from its half.'),
      N(12, 'Checks that cand is above num and below the best so far.', 'The answer is the smallest palindrome strictly greater than num.', 'Same-length digit strings compare like the numbers they spell.', 'Converting to Number would lose precision for long inputs.', 'Keeping a running minimum under a condition.'),
      N(13, 'Records cand as the best so far.', 'It is larger than num and smaller than anything kept before.', 'A plain assignment.', 'Collecting all candidates and sorting at the end costs memory.', 'Updating a running minimum.'),
      N(15, 'Returns from a finished ordering.', 'There is nothing more to place on this path.', 'A bare return goes back to the caller\'s loop.', 'Putting the loop in an else block works the same.', 'Leaving a leaf of the search.'),
      N(17, 'Tries each half position k as the next digit.', 'Every unused digit may come next.', 'k runs over all positions of half.', 'Skipping equal digits here would avoid repeating the same orderings.', 'The branching step of backtracking.'),
      N(18, 'Checks whether position k is already in pick.', 'Each digit may be used only once per ordering.', 'used[k] is true while that digit is placed.', 'Searching pick for k would cost more per check.', 'Avoiding reuse while permuting.'),
      N(19, 'Skips this position.', 'Its digit is already placed in this ordering.', 'continue moves on to the next k.', 'Wrapping the body in if (!used[k]) is the same.', 'Pruning an invalid branch.'),
      N(21, 'Marks position k as used.', 'Deeper calls must not place it again.', 'used[k] becomes true.', 'Passing a fresh used array down would avoid undoing it.', 'Making a choice in backtracking.'),
      N(22, 'Appends digit half[k] to the ordering.', 'It is the next digit of the left half being built.', 'push adds it at the end.', 'String concatenation passed as an argument would work too.', 'Making a choice in backtracking.'),
      N(23, 'Recurses to place the remaining digits.', 'Every completion of this prefix is tried before moving on.', 'The call returns once all its orderings are done.', 'An explicit stack would avoid recursion.', 'Descending in backtracking.'),
      N(24, 'Takes the digit back off the ordering.', 'The next k must start from the same prefix.', 'pop removes the last digit.', 'Not undoing would leave pick too long.', 'Undoing a choice in backtracking.'),
      N(25, 'Marks position k as free again.', 'Other orderings may place it later.', 'used[k] becomes false.', 'Forgetting this would make later branches skip the digit.', 'Undoing a choice in backtracking.'),
      N(28, 'Starts the search with an empty ordering.', 'build explores every ordering from here.', 'One call; recursion does the rest.', 'Starting from each first digit by hand repeats the loop.', 'Launching a backtracking search.'),
      N(29, 'Returns the smallest larger palindrome, or the empty string.', 'Every ordering was tried, so best is the answer.', 'best is still empty when no ordering beat num.', 'Returning "-1" would be a different contract.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(h! · n)', space: 'O(n)', reason: 'All h! orderings of the h = n/2 left-half digits are built, and each is mirrored and compared in O(n); the recursion and pick hold O(h) digits.' },
  },
  optimal: {
    name: 'Next permutation of the left half, then mirror',
    idea: 'Palindromes with the same middle digit are ordered exactly like their left halves, so the answer is the next larger ordering of the left half. Next permutation finds it: from the right, find the first digit smaller than the one after it (i); swap it with the smallest larger digit to its right (j); reverse everything after i. If no such i exists the half is already largest and there is no answer. Mirror the new half around the middle digit.',
    watch: ['h', 'a', 'i', 'j', 'lo', 'hi', 'left', 'mid'],
    listing: `function solve({ num }) {
  const n = num.length;
  const h = Math.floor(n / 2);
  const a = num.slice(0, h).split('');
  let i = h - 2;
  while (i >= 0 && a[i] >= a[i + 1]) {
    i--;
  }
  if (i < 0) {
    return '';
  }
  let j = h - 1;
  while (a[j] <= a[i]) {
    j--;
  }
  [a[i], a[j]] = [a[j], a[i]];
  let lo = i + 1;
  let hi = h - 1;
  while (lo < hi) {
    [a[lo], a[hi]] = [a[hi], a[lo]];
    lo++;
    hi--;
  }
  const left = a.join('');
  const mid = n % 2 === 1 ? num[h] : '';
  return left + mid + left.split('').reverse().join('');
}`,
    notes: [
      header,
      N(2, 'Stores the length n.', 'The half length and the middle digit both come from it.', 'num.length, read once.', 'Repeating num.length works but reads longer.', 'Naming a size used several times.'),
      N(3, 'Works out the half length h.', 'Only the first h digits are rearranged; the rest mirror them.', 'floor(n / 2) leaves out the middle digit of an odd length.', 'Rounding up would put the middle digit into the half and let it move.', 'Splitting a palindrome into its halves.'),
      N(4, 'Copies the left half into an array of digits, a.', 'Next permutation swaps and reverses in place, which strings cannot do.', 'slice then split into single-character strings.', 'Numbers instead of digit strings compare the same; strings avoid converting back.', 'A mutable working copy of a string.'),
      N(5, 'Starts i at the second-to-last digit of the half.', 'i looks for the rightmost digit smaller than its right neighbour.', 'h - 2 is the last index with a right neighbour; it is -2 or -1 for tiny halves.', 'Scanning left to right would need to remember the last such digit.', 'The first step of next permutation.'),
      N(6, 'Moves left while each digit is at least its right neighbour.', 'A non-increasing tail is already its largest ordering and cannot grow by itself.', 'i >= 0 is tested first so a[i] is never read at -1.', 'Using > instead of >= would stop on equal digits and pick a wrong pivot.', 'Finding the pivot of next permutation.'),
      N(7, 'Steps i one digit to the left.', 'The tail from here is still non-increasing.', 'i shrinks by one.', 'Nothing shorter moves the scan.', 'Scanning right to left.'),
      N(9, 'Checks whether no pivot exists.', 'The whole half is non-increasing, so it is already the largest ordering.', 'i fell below 0 (or the half has fewer than two digits).', 'Comparing a with its sorted copy would detect the same case slower.', 'The "no next permutation" case.'),
      N(10, 'Returns the empty string: no larger palindrome exists.', 'Any other palindrome from these digits is smaller or equal.', 'The problem asks for an empty string in this case.', 'Returning null would need the caller to handle another type.', 'Reporting that no answer exists.'),
      N(12, 'Starts j at the last digit of the half.', 'j looks for the smallest digit to the right of i that is larger than a[i].', 'The tail is non-increasing, so the first larger digit from the right is the smallest one.', 'Binary search on the tail also works, saving little.', 'Finding the swap partner in next permutation.'),
      N(13, 'Moves left while a[j] is not larger than the pivot.', 'Swapping with an equal or smaller digit would not make the half larger.', 'A digit larger than a[i] exists right after i, so the loop stops.', 'Scanning from i + 1 rightwards would find the largest, not the smallest.', 'Choosing the minimal increase.'),
      N(14, 'Steps j one digit to the left.', 'This digit is too small to swap with the pivot.', 'j shrinks by one.', 'Nothing shorter moves the scan.', 'Scanning right to left.'),
      N(16, 'Swaps the pivot with its partner.', 'The half becomes larger by the smallest possible amount at position i.', 'Destructuring swaps two array entries in one statement.', 'A temporary variable and three assignments do the same.', 'The swap step of next permutation.'),
      N(17, 'Starts lo just after the pivot.', 'The tail after i must be put in its smallest order.', 'lo marks the left end of the tail.', 'Sorting the tail would also work, at O(h log h).', 'Preparing to reverse a range.'),
      N(18, 'Starts hi at the end of the half.', 'It marks the right end of the tail.', 'h - 1 is the last index of a.', 'Reversing a slice and copying it back costs extra memory.', 'Preparing to reverse a range.'),
      N(19, 'Keeps swapping while the two ends have not met.', 'The tail is still non-increasing after the swap, so reversing it sorts it ascending.', 'Each pass moves both ends inward.', 'a.splice with a reversed copy also works.', 'Reversing a range in place.'),
      N(20, 'Swaps the two ends of the tail.', 'Reversal swaps mirror positions pairwise.', 'Destructuring swap in one statement.', 'A temporary variable works the same.', 'Reversing a range in place.'),
      N(21, 'Moves lo one step right.', 'The outer pair is done.', 'lo grows by one.', 'Updating both in one statement would break the one-statement rule.', 'Closing in from both ends.'),
      N(22, 'Moves hi one step left.', 'The outer pair is done.', 'hi shrinks by one.', 'Updating both in one statement would break the one-statement rule.', 'Closing in from both ends.'),
      N(24, 'Joins the new left half into a string.', 'It is mirrored to make the right half.', 'join("") glues the digits.', 'Building the answer digit by digit from a works too.', 'Turning an array back into text.'),
      N(25, 'Takes the middle digit, or nothing for an even length.', 'The middle digit of an odd palindrome stays put.', 'num[h] is the centre when n is odd.', 'Moving it would break the mirror.', 'Handling the centre of a palindrome.'),
      N(26, 'Returns left half, middle, and the mirrored left half.', 'This is the smallest palindrome above num with the same digits.', 'The reversed half reads the left half backwards.', 'Writing the mirror into a full array of n digits is the same.', 'Rebuilding a palindrome from its half.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Finding the pivot, the partner and reversing the tail each touch the half at most once; building the answer string takes O(n) memory.' },
  },
  teaching: {
    statement: 'You are given a number written as a string that reads the same forwards and backwards. Rearrange its digits to form the smallest palindrome that is strictly larger than it. If no such palindrome exists, return an empty string.',
    inputFormat: 'num: a string of digits that is a palindrome, with no leading zero.',
    outputFormat: 'A string: the smallest larger palindrome made of the same digits, or the empty string when there is none.',
    intuition: 'A palindrome is decided by its left half; the middle digit (if any) cannot move without breaking the mirror. Comparing two such palindromes is the same as comparing their left halves, so the next palindrome is the mirror of the next permutation of the left half.',
    bruteForce: 'Try every ordering of the left half, mirror each, keep the smallest above num: O(h! · n) time.',
    optimal: 'Next permutation of the left half (pivot, swap, reverse), then mirror: O(n) time, O(n) memory for the answer.',
    edgeCases: ['A single digit → no other arrangement exists: empty string.', 'The left half already in non-increasing order, such as 4334 → no larger palindrome: empty string.', 'Repeated digits in the half → the pivot search must use >= so equal digits are skipped.', 'Odd length → the middle digit stays in the middle and is never swapped.', 'Up to 100,000 digits in the original → trying orderings is impossible; next permutation is linear.'],
    mistakes: ['Running next permutation on the whole number, which can produce a non-palindrome.', 'Letting the middle digit of an odd length join the half.', 'Converting the string to a Number, which loses precision for long inputs.'],
    hints: ['Which digits of a palindrome are you actually free to choose?', 'If you know how to find the next larger ordering of a list of digits, where would you apply it?'],
    interview: 'State that the problem reduces to the left half, then write next permutation carefully (pivot with >=, smallest larger partner from the right, reverse the tail). Mention the odd middle digit and the "no answer" case before coding.',
  },
  examples: [
    { name: 'Even length, simple step', raw: { num: '3443' }, why: 'Left half 34 becomes 43, mirrored to 4334.' },
    { name: 'Odd length, partner search and tail reversal', raw: { num: '243161342' }, why: 'Left half 2431: the pivot is 2, the partner search skips 1 to reach 3, the swap gives 3421 and reversing 421 gives 3124; the middle 6 stays: 312464213.' },
    { name: 'Already the largest', raw: { num: '86768' }, why: 'Left half 86 cannot grow, so the answer is the empty string.' },
    { name: 'Single digit', raw: { num: '5' }, why: 'The smallest input: there is nothing to rearrange, so the answer is the empty string.' },
    { name: 'Repeated digits in the half', raw: { num: '122393221' }, why: 'Left half 1223 becomes 1232; the pivot search must step over equal digits correctly: 123292321.' },
  ],
  generate(rand) {
    const h = randInt(rand, 0, 4);
    const digits: string[] = [];
    for (let k = 0; k < h; k++) digits.push(S(randInt(rand, k === 0 ? 1 : 0, 9)));
    const left = digits.join('');
    const odd = h === 0 || rand() < 0.5;
    const mid = odd ? S(randInt(rand, 0, 9)) : '';
    return { num: left + mid + digits.slice().reverse().join('') };
  },
});
