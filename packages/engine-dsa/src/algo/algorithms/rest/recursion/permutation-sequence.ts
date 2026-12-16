import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly k: number;
}

const MAX_N = 5;

function factorial(n: number): number {
  let f = 1;
  for (let d = 2; d <= n; d++) f *= d;
  return f;
}

/** Every ordering of 1..n, built recursively and sorted as text. */
function allOrders(rest: number[]): string[] {
  if (rest.length === 0) return [''];
  return rest.flatMap((x) => allOrders(rest.filter((y) => y !== x)).map((tail) => S(x) + tail));
}

const header = solveNote(
  'returns the k-th ordering of the digits 1..n when all orderings are listed in increasing order',
  'n and k',
  'A plain function; the answer is a short string, so no extra structure is needed.',
  'Ranking and unranking arrangements: jumping straight to the k-th item of an ordered list.',
);

export const permutationSequence = problem<In, string>({
  id: 'permutation-sequence',
  title: 'Permutation Sequence',
  source: restCredit(200, 'Permutation Sequence', [tufPage('permutation-sequence', 'Permutation Sequence'), doocs(60, 'Permutation Sequence'), leetcode('permutation-sequence', 60, 'Permutation Sequence')]),
  family: 'recursion',
  catalogueIds: ['t0200'],
  fields: [
    { name: 'n', label: 'n', hint: `A whole number from 1 to ${S(MAX_N)}. The digits 1..n are arranged.` },
    { name: 'k', label: 'k', hint: 'A whole number from 1 to n! (n factorial): which ordering to return, counting from 1.' },
  ],
  limits: `n from 1 to ${S(MAX_N)}, k from 1 to n!. (The original allows n up to 9; ${S(MAX_N)} keeps the step-by-step version within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const top = factorial(n.input);
    const k = intValue(raw['k'], 'k', 1, top);
    if (!k.ok) return err('k', `${k.errors[0]?.message ?? 'Enter a whole number.'} With n = ${S(n.input)} there are ${S(top)} orderings, so k runs from 1 to ${S(top)}.`);
    return { ok: true, input: { n: n.input, k: k.input } };
  },
  oracle({ n, k }) {
    const all = allOrders(Array.from({ length: n }, (_, i) => i + 1)).sort();
    return all[k - 1] ?? '';
  },
  format: (o) => o,
  pic(v) {
    const arr = Array.isArray(v['p']) ? (v['p'] as number[]) : Array.isArray(v['digits']) ? (v['digits'] as number[]) : [];
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'pick']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < arr.length) marks[name] = x;
    }
    return arrayViz(arr, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Step through the orderings one by one',
    idea: 'Start from the smallest ordering 1, 2, …, n and apply "next permutation" k - 1 times: find the last place where the digits rise, swap that digit with the smallest larger digit to its right, and reverse the tail. After k - 1 steps the array holds the k-th ordering.',
    watch: ['p', 'step', 'i', 'j', 't'],
    listing: `function solve({ n, k }) {
  const p = [];
  let i = 0;
  let j = 0;
  let t = 0;
  for (let d = 1; d <= n; d++) {
    p.push(d);
  }
  for (let step = 1; step < k; step++) {
    i = n - 2;
    while (p[i] > p[i + 1]) {
      i--;
    }
    j = n - 1;
    while (p[j] < p[i]) {
      j--;
    }
    t = p[i];
    p[i] = p[j];
    p[j] = t;
    p.splice(i + 1, n - i - 1, ...p.slice(i + 1).reverse());
  }
  return p.join('');
}`,
    notes: [
      header,
      N(2, 'Creates p, the ordering being stepped forward.', 'The answer is reached by moving p through the list one ordering at a time.', 'An empty array, filled on the next lines.', 'Generating every ordering into a list would use n! memory.', 'Holding the current state of an enumeration.'),
      N(3, 'Declares i, the place where the next change happens.', 'Each step needs the last position where the digits still rise.', 'Declared once and reused by every step.', 'Declaring it inside the loop would also work.', 'A working index for next-permutation.'),
      N(4, 'Declares j, the digit swapped in at position i.', 'It is the smallest digit to the right of i that is larger than p[i].', 'Declared once and reused.', 'Searching from the right finds it directly because the tail is falling.', 'A working index for next-permutation.'),
      N(5, 'Declares t, a temporary for the swap.', 'Swapping two cells needs one value held aside.', 'A plain number variable.', 'Destructuring [p[i], p[j]] = [p[j], p[i]] would hide the three moves.', 'A classic three-step swap.'),
      N(6, 'Counts d from 1 to n.', 'The smallest ordering lists the digits in increasing order.', 'A for loop over 1..n.', 'Array.from would build it in one line but less visibly.', 'Building the first ordering.'),
      N(7, 'Appends digit d.', 'After the loop p is 1, 2, …, n, the first ordering.', 'push adds to the end.', 'Starting from a different ordering would miscount k.', 'Filling an array in order.'),
      N(9, 'Repeats the step k - 1 times.', 'The first ordering is number 1, so k - 1 moves reach number k.', 'step counts from 1 up to k - 1.', 'Counting to k would overshoot by one ordering.', 'Walking an ordered list one item at a time.'),
      N(10, 'Starts i at the second-to-last position.', 'The change happens as far right as possible, so the search starts at the right end.', 'n - 2 is the last position that has a right neighbour.', 'Searching from the left would find the wrong rise.', 'Next-permutation: finding the pivot.'),
      N(11, 'Moves left while the digits are falling.', 'A falling tail is already the largest arrangement of its digits; the change must happen just before it.', 'Stops at the first i (from the right) with p[i] < p[i + 1].', 'Because step < k ≤ n!, a rise always exists.', 'Next-permutation: skipping the falling tail.'),
      N(12, 'Moves i one place left.', 'p[i] was larger than its right neighbour, so it is part of the falling tail.', 'i shrinks by one.', 'Jumping further would skip the pivot.', 'Scanning leftward.'),
      N(14, 'Starts j at the last position.', 'The tail is falling, so the smallest digit larger than p[i] is the rightmost such digit.', 'j begins at n - 1.', 'Scanning from i + 1 rightward works too but needs a running best.', 'Next-permutation: finding the successor.'),
      N(15, 'Moves left while p[j] is smaller than p[i].', 'Those digits are too small to replace p[i].', 'Stops at the first digit from the right that is larger.', 'Using <= would matter only with repeated digits, which cannot happen here.', 'Next-permutation: scanning the tail.'),
      N(16, 'Moves j one place left.', 'p[j] was too small.', 'j shrinks by one.', 'There is always a larger digit, because p[i + 1] > p[i].', 'Scanning leftward.'),
      N(18, 'Holds p[i] aside.', 'It is about to be overwritten.', 'Copies it into t.', 'A destructuring swap would do the same in one line.', 'Step one of a swap.'),
      N(19, 'Puts the successor digit at position i.', 'This is the smallest possible increase at the pivot.', 'p[i] takes p[j].', 'Any larger digit would skip orderings.', 'Step two of a swap.'),
      N(20, 'Puts the old pivot digit where the successor was.', 'The tail keeps the same set of digits, still falling.', 'p[j] takes the value saved in t.', 'Forgetting this loses a digit.', 'Step three of a swap.'),
      N(21, 'Reverses the tail after i.', 'The tail is falling; reversed it is rising, the smallest arrangement of those digits.', 'slice copies the tail, reverse flips it, splice writes it back in place.', 'Sorting the tail gives the same result in O(m log m).', 'Next-permutation: resetting the tail.'),
      N(23, 'Returns the ordering as a string of digits.', 'The problem asks for text such as "2314".', 'join(\'\') glues the digits together.', 'Returning the array would need formatting by the caller.', 'Producing the final answer.'),
    ],
    complexity: { time: 'O(n!·n)', space: 'O(n)', reason: 'Up to n! - 1 steps, each scanning and reversing at most n digits; only the current ordering is stored.' },
  },
  optimal: {
    name: 'Pick each digit by counting whole blocks',
    idea: 'The orderings come in blocks: (n - 1)! of them start with the smallest digit, the next (n - 1)! with the second smallest, and so on. With rank = k - 1 counted from 0, rank ÷ (n - 1)! says which remaining digit comes first and the remainder is the rank inside that block. Repeat with one digit fewer.',
    watch: ['digits', 'd', 'fact', 'rank', 'pick', 'answer'],
    listing: `function solve({ n, k }) {
  const digits = [];
  let fact = 1;
  for (let d = 1; d <= n; d++) {
    digits.push(d);
    fact = fact * d;
  }
  let rank = k - 1;
  let pick = 0;
  let answer = '';
  while (digits.length > 0) {
    fact = fact / digits.length;
    pick = Math.floor(rank / fact);
    rank = rank % fact;
    answer = answer + digits[pick];
    digits.splice(pick, 1);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates digits, the digits not used yet, in increasing order.', 'Each position takes one of the remaining digits, chosen by its index in this list.', 'Filled with 1..n on the next lines.', 'A boolean "used" array would need a scan to find the m-th unused digit.', 'Keeping the choices still available, in order.'),
      N(3, 'Starts fact at 1.', 'It becomes n!, the number of orderings, and is then divided down level by level.', 'Multiplied by each digit in the loop below.', 'A precomputed factorial table also works.', 'Building a factorial incrementally.'),
      N(4, 'Counts d from 1 to n.', 'Both the digit list and n! are built in the same pass.', 'A for loop over 1..n.', 'Two separate loops would do the same work twice.', 'Initialising from 1..n.'),
      N(5, 'Adds digit d to the remaining digits.', 'At the start every digit is available.', 'push keeps them in increasing order.', 'Unsorted digits would break the block counting.', 'Filling a list in order.'),
      N(6, 'Multiplies fact by d.', 'After the loop, fact = n!.', 'Running product 1·2·…·d.', 'Recomputing factorials inside the main loop would cost more.', 'Computing a factorial.'),
      N(8, 'Turns k into a rank counted from 0.', 'Division and remainder work cleanly on 0-based ranks.', 'rank = k - 1, so the first ordering has rank 0.', 'Keeping k 1-based needs a -1 in every division.', 'Switching between 1-based and 0-based counting.'),
      N(9, 'Declares pick, the index of the next digit.', 'Each loop pass chooses one remaining digit.', 'Starts at 0; set inside the loop.', 'Declaring it in the loop also works.', 'A working index.'),
      N(10, 'Starts the answer as an empty string.', 'Digits are appended one per position, left to right.', 'An empty string.', 'An array plus join at the end works equally well.', 'Building an answer left to right.'),
      N(11, 'Repeats while digits remain.', 'One position is fixed per pass, so there are n passes.', 'Stops when the list is empty.', 'A for loop over positions works too.', 'Fixing positions one at a time.'),
      N(12, 'Shrinks fact to the size of one block.', 'With m digits left, each choice of the next digit starts a block of (m - 1)! orderings.', 'm! ÷ m = (m - 1)!.', 'Looking up a table of factorials does the same.', 'Moving one level down a factorial count.'),
      N(13, 'Finds which block the rank falls into.', 'The block number is the index of the next digit among those left.', 'Whole-number division rank ÷ block size.', 'Subtracting the block size in a loop does the same, more slowly.', 'Unranking: choosing the next item.'),
      N(14, 'Keeps the rank inside the chosen block.', 'The remaining positions are ordered within that block only.', 'Remainder rank mod block size.', 'rank - pick·fact gives the same number.', 'Unranking: the rank left over.'),
      N(15, 'Appends the chosen digit to the answer.', 'This fixes the next position.', 'String concatenation; digits[pick] is turned into text.', 'Collecting numbers and joining later works too.', 'Building the answer.'),
      N(16, 'Removes the chosen digit from the remaining digits.', 'Each digit is used exactly once, and the rest stay in increasing order.', 'splice removes one item at index pick.', 'Marking it used would need a scan to skip it later.', 'Consuming a choice.'),
      N(18, 'Returns the finished ordering.', 'Every position has been fixed.', 'answer holds n digits.', 'Nothing else is needed.', 'Producing the final answer.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n passes, each removing one digit from a list of at most n (splice shifts the rest); the digit list and the answer take O(n) memory.' },
  },
  teaching: {
    statement: 'Write out every ordering of the digits 1 to n as a string, and sort the list from smallest to largest. Given n and a position k (counting from 1), return the string at position k, without necessarily building the whole list.',
    inputFormat: 'n: the number of digits (1..n are used). k: the position in the sorted list, from 1 to n!.',
    outputFormat: 'A string of n digits: the k-th ordering in increasing order.',
    intuition: 'The sorted list is made of equal blocks. With 4 digits, orderings 1–6 start with 1, 7–12 with 2, and so on, because each choice of first digit leaves 3! = 6 orderings. So the first digit is fixed by which block k falls into, and the same reasoning repeats inside the block with one digit fewer.',
    bruteForce: 'Start at 1 2 … n and apply next-permutation k - 1 times: O(n!·n) time in the worst case, O(n) memory.',
    optimal: 'Unrank directly: for each position, divide the 0-based rank by the block size (m - 1)! to pick the digit, keep the remainder, remove the digit. O(n²) time, O(n) memory.',
    edgeCases: ['n = 1: the only ordering is "1".', 'k = 1 is the digits in increasing order.', 'k = n! is the digits in decreasing order.', 'k exactly at a block boundary (e.g. n = 3, k = 3) must not spill into the next block: that is why the rank is counted from 0.'],
    mistakes: ['Dividing k instead of k - 1, which puts every block boundary in the wrong block.', 'Not removing the chosen digit, so it can be chosen again.', 'Listing all n! orderings for n = 9 (362,880 strings) when only one is needed.'],
    hints: ['How many orderings start with the digit 1? With 2?', 'Once the first digit is fixed, what smaller problem is left, and what is k inside it?'],
    interview: 'Say the brute force (step with next-permutation, or generate all) and its n! cost, then the block argument. Call out the k - 1 conversion explicitly; it is the usual bug. Mention that the same idea unranks combinations.',
  },
  examples: [
    { name: 'Four digits, ninth ordering', raw: { n: '4', k: '9' }, why: 'Rank 8 lies in the second block of six (first digit 2), then in the second block of two (next digit 3): the answer is 2314.' },
    { name: 'The last ordering', raw: { n: '3', k: '6' }, why: 'k = n! gives the digits in decreasing order, 321; the stepping version reverses tails several times on the way.' },
    { name: 'Smallest case', raw: { n: '1', k: '1' }, why: 'One digit, one ordering: the answer is 1 and no stepping happens.' },
    { name: 'Five digits, middle of the list', raw: { n: '5', k: '58' }, why: 'Rank 57 lies in the third block of 24, so the answer starts with 3; the rest is found inside that block.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, 1, factorial(n));
    return { n: S(n), k: S(k) };
  },
});
