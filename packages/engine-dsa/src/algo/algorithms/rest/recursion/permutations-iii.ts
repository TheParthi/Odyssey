import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 4;

const header = solveNote(
  'lists, in dictionary order, every ordering of 1..n in which neighbours always differ in parity',
  'n',
  'A plain function with one recursive helper; the shared arrays are undone after each try.',
  'Listing every arrangement that obeys a rule between neighbours.',
);

export const permutationsIii = problem<In, number[][]>({
  id: 'permutations-iii',
  title: 'Permutations III',
  source: restCredit(602, 'Permutations III', [
    page('TakeUForward practice page: "Permutations III"', 'https://takeuforward.org/practice/dsa/permutations-iii'),
    doocs(3437, 'Permutations III'),
    leetcode('permutations-iii', 3437, 'Permutations III'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0602'],
  fields: [{ name: 'n', label: 'n', hint: `A whole number from 1 to ${S(MAX_N)}. The numbers 1..n are arranged.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows n up to 10; ${S(MAX_N)} keeps the try-every-ordering version within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const a = Array.from({ length: n }, (_, k) => k + 1);
    const out: number[][] = [];
    for (;;) {
      let ok = true;
      for (let k = 1; k < n; k++) if (((a[k] ?? 0) + (a[k - 1] ?? 0)) % 2 === 0) ok = false;
      if (ok) out.push(a.slice());
      let i = n - 2;
      while (i >= 0 && (a[i] ?? 0) > (a[i + 1] ?? 0)) i--;
      if (i < 0) break;
      let j = n - 1;
      while ((a[j] ?? 0) < (a[i] ?? 0)) j--;
      const t = a[i] ?? 0;
      a[i] = a[j] ?? 0;
      a[j] = t;
      const tail = a.slice(i + 1).reverse();
      a.splice(i + 1, tail.length, ...tail);
    }
    return out;
  },
  format: (o) => JSON.stringify(o),
  pic(v) {
    const perm = Array.isArray(v['perm']) ? (v['perm'] as number[]) : [];
    const marks: Record<string, number> = {};
    if (perm.length > 0) marks['last'] = perm.length - 1;
    return arrayViz(perm, { marks, settled: perm.map((_, k) => k) });
  },
  brute: {
    name: 'Every ordering, then filter',
    idea: 'Build every ordering of 1..n by backtracking with values tried in increasing order, which yields them in dictionary order. When an ordering is complete, keep it only if every pair of neighbours has one odd and one even number.',
    watch: ['v', 'perm', 'result'],
    listing: `function solve({ n }) {
  const result = [];
  const perm = [];
  const used = new Array(n + 1).fill(false);
  function build() {
    if (perm.length === n) {
      if (perm.every((x, k) => k === 0 || (x + perm[k - 1]) % 2 === 1)) {
        result.push(perm.slice());
      }
      return;
    }
    for (let v = 1; v <= n; v++) {
      if (!used[v]) {
        used[v] = true;
        perm.push(v);
        build();
        perm.pop();
        used[v] = false;
      }
    }
  }
  build();
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the list of accepted orderings, result.', 'Every alternating ordering found is added here, in the order it is found.', 'An array of arrays.', 'Counting instead of listing would answer a different question.', 'Collecting the leaves of a search.'),
      N(3, 'Starts the ordering being built, perm.', 'Values are appended one position at a time.', 'push adds the next value; pop takes it back.', 'Passing a new array to every call works but copies at every level.', 'Building a candidate piece by piece.'),
      N(4, 'Makes a used flag for each value 1..n.', 'Each value appears exactly once in an ordering.', 'used[v] answers "is v already in perm?" in one look.', 'perm.includes(v) would scan perm each time.', 'Backtracking over permutations.'),
      N(5, 'Declares build, which extends perm in every possible way.', 'Each call fills the next position, then recurses.', 'The current position is perm.length.', 'An explicit stack would replace the recursion with bookkeeping.', 'The recursive step of permutation generation.'),
      N(6, 'Checks whether perm holds all n values.', 'A complete ordering is ready to be judged.', 'perm.length equals n only at the bottom of the recursion.', 'Passing a depth counter gives the same test.', 'The base case of permutation generation.'),
      N(7, 'Checks that every pair of neighbours mixes one odd and one even.', 'The rule is only tested once the ordering is complete: this is the brute force.', 'Two numbers differ in parity exactly when their sum is odd.', 'Testing as each value is placed is the optimal version.', 'Filtering complete candidates.'),
      N(8, 'Saves a copy of perm into result.', 'perm keeps changing as the search backs up, so a snapshot is needed.', 'slice makes a new array with the same values.', 'Pushing perm itself would leave result full of the same emptied array.', 'Recording a solution in backtracking.'),
      N(10, 'Goes back to try other choices.', 'A complete ordering cannot be extended.', 'A bare return ends this call.', 'Falling through would loop over values that are all used anyway.', 'Ending a branch of the search.'),
      N(12, 'Tries each value v from 1 to n for the next position.', 'Increasing order makes the orderings come out in dictionary order.', 'v runs from 1 to n.', 'Any other order would need a sort at the end.', 'The choice loop of a backtracking search.'),
      N(13, 'Checks that v is not already in perm.', 'A value may be placed only once.', 'used[v] is false for values still free.', 'Swapping values in place avoids the flags but breaks dictionary order.', 'Skipping taken choices.'),
      N(14, 'Marks v as used.', 'Deeper positions must not place v again.', 'used[v] becomes true.', 'A bitmask number would do the same in less memory.', 'Choosing in backtracking.'),
      N(15, 'Appends v to the ordering.', 'v now fills position perm.length - 1.', 'push adds at the end.', 'Writing by index would need the depth passed in.', 'Recording a partial solution.'),
      N(16, 'Fills the remaining positions.', 'Every completion of this prefix is explored there.', 'A recursive call.', 'Iterating with next-permutation avoids recursion entirely.', 'Exploring a choice in depth.'),
      N(17, 'Removes v from the end of the ordering.', 'The next value tried at this position needs a clean prefix.', 'pop removes the last entry.', 'Copying perm per call avoids undoing at a memory cost.', 'Undoing a choice in backtracking.'),
      N(18, 'Marks v as free again.', 'Later branches may place v at another position.', 'used[v] goes back to false.', 'Forgetting this would stop v ever being used again.', 'Undoing a choice in backtracking.'),
      N(22, 'Starts the search with an empty ordering.', 'The first call explores every ordering.', 'perm is empty, so position 0 is filled first.', 'Nothing else is needed before the first call.', 'Launching a recursive search.'),
      N(23, 'Returns every accepted ordering.', 'They were found in dictionary order, as required.', 'result is a list of number lists.', 'Sorting here would be needed only if values were tried out of order.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · n!)', space: 'O(n)', reason: 'All n! orderings are built and each is checked in O(n); apart from the output, the recursion and flags use O(n).' },
  },
  optimal: {
    name: 'Backtracking that only places a value of the other parity',
    idea: 'Same backtracking in increasing value order, but a value is placed only if its parity differs from the last value placed. Branches that would break the rule are never entered, so every complete ordering is already valid and is saved at once.',
    watch: ['v', 'perm', 'result'],
    listing: `function solve({ n }) {
  const result = [];
  const perm = [];
  const used = new Array(n + 1).fill(false);
  function build() {
    if (perm.length === n) {
      result.push(perm.slice());
      return;
    }
    for (let v = 1; v <= n; v++) {
      if (!used[v] && (perm.length === 0 || (v + perm[perm.length - 1]) % 2 === 1)) {
        used[v] = true;
        perm.push(v);
        build();
        perm.pop();
        used[v] = false;
      }
    }
  }
  build();
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the list of alternating orderings, result.', 'Every ordering that reaches full length is valid and goes here.', 'An array of arrays, filled in dictionary order.', 'A count would lose the orderings the problem asks for.', 'Collecting the leaves of a search.'),
      N(3, 'Starts the ordering being built, perm.', 'Values are appended one position at a time.', 'push adds the next value; pop takes it back.', 'Passing a new array to every call works but copies at every level.', 'Building a candidate piece by piece.'),
      N(4, 'Makes a used flag for each value 1..n.', 'Each value appears exactly once in an ordering.', 'used[v] answers "is v already in perm?" in one look.', 'perm.includes(v) would scan perm each time.', 'Backtracking over permutations.'),
      N(5, 'Declares build, which extends perm in every allowed way.', 'Each call fills the next position, then recurses.', 'The current position is perm.length.', 'An explicit stack would replace the recursion with bookkeeping.', 'The recursive step of a pruned search.'),
      N(6, 'Checks whether perm holds all n values.', 'Every placement already obeyed the parity rule, so a full perm is an answer.', 'perm.length equals n only at the bottom of the recursion.', 'Re-checking the whole ordering here would be wasted work.', 'The base case of a pruned search.'),
      N(7, 'Saves a copy of perm into result.', 'perm keeps changing as the search backs up, so a snapshot is needed.', 'slice makes a new array with the same values.', 'Pushing perm itself would leave result full of the same emptied array.', 'Recording a solution in backtracking.'),
      N(8, 'Goes back to try other choices.', 'A complete ordering cannot be extended.', 'A bare return ends this call.', 'Falling through would loop over values that are all used.', 'Ending a branch of the search.'),
      N(10, 'Tries each value v from 1 to n for the next position.', 'Increasing order makes the orderings come out in dictionary order.', 'v runs from 1 to n.', 'Trying odds and evens from two separate lists also works, with more code.', 'The choice loop of a backtracking search.'),
      N(11, 'Checks that v is free and has the other parity from the last value.', 'A same-parity neighbour can never be fixed later, so that branch is cut now.', 'The first position accepts any value; after that, v plus the last value must be odd.', 'Checking only at the end is the brute force, which explores every ordering.', 'Pruning a search as soon as a rule fails.'),
      N(12, 'Marks v as used.', 'Deeper positions must not place v again.', 'used[v] becomes true.', 'A bitmask number would do the same in less memory.', 'Choosing in backtracking.'),
      N(13, 'Appends v to the ordering.', 'v now fills position perm.length - 1 and sets the parity the next value must avoid.', 'push adds at the end.', 'Writing by index would need the depth passed in.', 'Recording a partial solution.'),
      N(14, 'Fills the remaining positions.', 'Every valid completion of this prefix is listed there.', 'A recursive call.', 'Iterating with next-permutation would visit invalid orderings too.', 'Exploring a choice in depth.'),
      N(15, 'Removes v from the end of the ordering.', 'The next value tried at this position needs a clean prefix.', 'pop removes the last entry.', 'Copying perm per call avoids undoing at a memory cost.', 'Undoing a choice in backtracking.'),
      N(16, 'Marks v as free again.', 'Later branches may place v at another position.', 'used[v] goes back to false.', 'Forgetting this would stop v ever being used again.', 'Undoing a choice in backtracking.'),
      N(20, 'Starts the search with an empty ordering.', 'The first call explores every allowed ordering.', 'perm is empty, so any value may start.', 'Starting separately from an odd and from an even gives the same list.', 'Launching a recursive search.'),
      N(21, 'Returns every alternating ordering.', 'They were found in dictionary order, as required.', 'result is a list of number lists.', 'No sort is needed because values were tried in increasing order.', 'The end of a pruned search.'),
    ],
    complexity: { time: 'O(n · n!)', space: 'O(n)', reason: 'In the worst case the number of answers is about (n/2)!², still factorial, and copying each costs O(n); the recursion and flags use O(n) besides the output.' },
  },
  teaching: {
    statement: 'Take the numbers 1, 2, …, n. List every way to order them so that no two neighbours are both odd or both even (odd and even must alternate). Give the orderings in dictionary order.',
    inputFormat: 'n: one whole number, how many numbers are arranged.',
    outputFormat: 'A list of orderings, each a list of n numbers, sorted in dictionary order (an empty list when none exists).',
    intuition: 'Whether a value may come next depends only on the parity of the last value placed. So build the ordering left to right and refuse a value of the same parity at once; trying values in increasing order keeps the output sorted for free.',
    bruteForce: 'Generate all n! orderings in dictionary order and keep the alternating ones: O(n · n!).',
    optimal: 'Backtrack, placing only a free value of the other parity: dead branches are never entered. Still factorial in the worst case, because the answer itself is that large.',
    edgeCases: ['n = 1 → the single ordering [1].', 'With n odd, the odd numbers outnumber the evens by one, so every answer starts and ends with an odd number.', 'n = 2 → both [1,2] and [2,1] alternate.'],
    mistakes: ['Pushing perm itself instead of a copy, so every saved answer changes later.', 'Checking parity against the value two places back instead of the last one.', 'Trying values out of order and forgetting to sort the result.'],
    hints: ['To decide whether v may go next, what do you need to know about the ordering so far?', 'If you try values from smallest to largest at every position, in what order do the orderings come out?'],
    interview: 'Confirm the output order (dictionary order). Start from plain permutation backtracking, then add the parity test when placing; mention the count is 2·(n/2)!² for even n and ((n+1)/2)!·((n-1)/2)! for odd n.',
  },
  examples: [
    { name: 'n = 4', raw: { n: '4' }, why: 'Eight alternating orderings out of 24; half start with an odd number, half with an even one.' },
    { name: 'n = 1, smallest', raw: { n: '1' }, why: 'One ordering of one number; nothing to compare.' },
    { name: 'n = 3', raw: { n: '3' }, why: 'Two odds and one even: the even number must sit in the middle.' },
    { name: 'n = 2', raw: { n: '2' }, why: 'Both orderings of 1 and 2 alternate.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX_N)) };
  },
});
