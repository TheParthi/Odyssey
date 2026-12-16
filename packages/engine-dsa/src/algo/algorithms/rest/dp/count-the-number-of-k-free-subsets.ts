import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 7;
const TITLE = 'Count the Number of K-free Subsets';
const SLUG = 'count-the-number-of-k-free-subsets';

const header = solveNote(
  'returns how many subsets of nums (the empty one included) contain no two values that differ by exactly k',
  'nums, a list of different positive numbers, and k',
  'A plain function is enough: the numbers are only read and one count comes back.',
  'Counting selections that must avoid forbidden pairs, such as people who cannot sit together.',
);

const at = (v: Vars, key: string): number => (typeof v[key] === 'number' ? v[key] : -1);

function drawBrute(v: Vars, input: In): Viz {
  const chosen = Array.isArray(v['chosen']) ? (v['chosen'] as number[]) : [];
  const i = at(v, 'i');
  const marks: Record<string, number> = {};
  if (i >= 0 && i < input.nums.length) marks['i'] = i;
  const settled = input.nums.flatMap((x, j) => (chosen.includes(x) ? [j] : []));
  return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled });
}

function drawChains(v: Vars, input: In): Viz {
  const a = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
  const i = at(v, 'i');
  const marks: Record<string, number> = {};
  if (i >= 0 && i < a.length) marks['i'] = i;
  const linked = i > 0 && i < a.length && (a[i] ?? 0) - (a[i - 1] ?? 0) === input.k;
  return arrayViz(a, { marks, highlight: linked ? [i - 1, i] : Object.values(marks), settled: i >= 0 ? a.flatMap((_, j) => (j < i ? [j] : [])) : [] });
}

function countByMasks(nums: number[], k: number): number {
  let c = 0;
  for (let mask = 0; mask < 1 << nums.length; mask++) {
    let good = true;
    for (let p = 0; p < nums.length && good; p++) {
      for (let q = 0; q < nums.length && good; q++) {
        if ((mask >> p) & 1 && (mask >> q) & 1 && (nums[q] ?? 0) - (nums[p] ?? 0) === k) good = false;
      }
    }
    if (good) c++;
  }
  return c;
}

export const countTheNumberOfKFreeSubsets = problem<In, number>({
  id: SLUG,
  title: TITLE,
  source: restCredit(605, TITLE, [tufPage(SLUG, TITLE), doocs(2638, 'Count the Number of K-Free Subsets'), leetcode(SLUG, 2638, 'Count the Number of K-Free Subsets')]),
  family: 'dp',
  catalogueIds: ['t0605'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_N)} different whole numbers from 1 to 1000, separated by commas.` },
    { name: 'k', label: 'k', hint: 'A whole number from 1 to 1000: two chosen numbers may not differ by exactly this much.' },
  ],
  limits: `1–${S(MAX_N)} different numbers, each 1–1000; k from 1 to 1000. (The original allows 50 numbers; seven keeps the subset-by-subset search under the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    if (new Set(a.input).size !== a.input.length) return err('nums', 'The numbers must all be different from each other.');
    const k = intValue(raw['k'], 'k', 1, 1000);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    return countByMasks(nums, k);
  },
  format: (o) => S(o),
  pic: drawChains,
  brute: {
    name: 'Build every allowed subset',
    idea: 'Decide the numbers one at a time: always try leaving the number out, and try taking it only if neither its value minus k nor its value plus k is already chosen. Every finished set of decisions is one K-free subset.',
    watch: ['i', 'ways', 'fits', 'chosen'],
    pic: drawBrute,
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  const chosen = [];
  function count(i) {
    if (i === n) {
      return 1;
    }
    let ways = count(i + 1);
    const fits = !chosen.includes(nums[i] - k) && !chosen.includes(nums[i] + k);
    if (fits) {
      chosen.push(nums[i]);
      ways += count(i + 1);
      chosen.pop();
    }
    return ways;
  }
  return count(0);
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are as n.', 'The recursion stops when every number has been decided.', 'Reads the length once.', 'nums.length everywhere is the same, only longer.', 'Naming a size before a recursive search.'),
      N(3, 'Creates the list of numbers chosen so far.', 'A new number may only join if it does not clash with these.', 'An array used as a stack: push to take, pop to undo.', 'Passing a fresh copy into each call avoids the undo but copies a lot.', 'Backtracking with one shared, undoable state.'),
      N(4, 'Defines count(i): how many K-free subsets finish the choices from number i on.', 'The numbers before i are already decided and stored in chosen.', 'Tries "leave out" and, when allowed, "take".', 'Generating all 2^n subsets first and filtering them does more work.', 'Include/exclude recursion over a list.'),
      N(5, 'Checks whether every number has been decided.', 'A full set of decisions is one finished subset.', 'Compares i with n.', 'Checking i > n would recurse one level too far.', 'The base case of include/exclude recursion.'),
      N(6, 'Counts this finished subset once.', 'Every clash was refused on the way, so it is K-free.', 'Returns 1 for this one subset.', 'Returning a copy of chosen would list subsets instead of counting them.', 'Counting leaves of a decision tree.'),
      N(8, 'Counts the subsets that leave number i out.', 'Leaving a number out can never create a clash.', 'Recurses to i + 1 with chosen unchanged.', 'Trying "take" first gives the same total.', 'The exclude branch, always allowed.'),
      N(9, 'Checks whether number i can join without a clash.', 'A chosen value exactly k below or above it would form a forbidden pair.', 'Two includes calls, combined with &&.', 'A Set would make each lookup O(1); with at most seven numbers an array is fine.', 'Pruning a branch that breaks the rule.'),
      N(10, 'Takes the include branch only when it is allowed.', 'A clashing subset must not be counted.', 'Reads the fits flag computed above.', 'Taking it and checking at the leaf explores many more branches.', 'Pruning before recursing.'),
      N(11, 'Adds number i to the chosen list.', 'Later numbers must be checked against it.', 'push onto the end.', 'Building a new array for the call avoids the undo.', 'The do step of backtracking.'),
      N(12, 'Counts the subsets that take number i.', 'These are counted on top of the ones that left it out.', 'Recurses to i + 1 and adds the result.', 'Nothing simpler explores the include branch.', 'The include branch of a decision tree.'),
      N(13, 'Removes number i again.', 'The caller\'s other branches must see chosen as it was.', 'pop removes the last element, the one just pushed.', 'Forgetting the undo leaks choices into sibling branches.', 'The undo step of backtracking.'),
      N(15, 'Returns the subsets counted from number i on.', 'The caller adds it to its own count.', 'Returns the running total ways.', 'A global counter incremented at the leaves works too.', 'Returning a subtree count.'),
      N(17, 'Starts the decisions at the first number.', 'Nothing is chosen yet, so every subset is still possible.', 'Calls count(0) and returns its answer.', 'Starting from the last number works the same way.', 'Launching a recursive count.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n)', reason: 'Up to 2^n subsets are built, each clash check scans the chosen list of up to n values; the recursion and the chosen list hold at most n items.' },
  },
  optimal: {
    name: 'Chains of step k, counted like house robbing',
    idea: 'Only numbers in a chain x, x + k, x + 2k, … can clash, and only with their neighbours in the chain. Sort by remainder mod k and then by value, so each chain is a run of neighbours. Count the subsets of each chain with no two neighbours (take or skip, like robbing houses) and multiply the counts of all chains.',
    watch: ['a', 'i', 'inc', 'exc', 'both', 'total'],
    listing: `function solve({ nums, k }) {
  const a = nums.slice().sort((x, y) => (x % k) - (y % k) || x - y);
  let total = 1;
  let inc = 0;
  let exc = 1;
  let i = 0;
  let both = 0;
  for (i = 0; i < a.length; i++) {
    if (i > 0 && a[i] - a[i - 1] === k) {
      both = inc + exc;
      inc = exc;
      exc = both;
    } else {
      total *= inc + exc;
      inc = 1;
      exc = 1;
    }
  }
  return total * (inc + exc);
}`,
    notes: [
      header,
      N(2, 'Sorts a copy by remainder mod k, then by value.', 'Numbers that can clash share a remainder, and inside one remainder a chain x, x + k, … becomes a run of neighbours.', 'The comparator compares remainders first; on a tie (0) the || falls through to the values.', 'Sorting by value alone would scatter a chain among other numbers.', 'Grouping by a key, then ordering inside each group.'),
      N(3, 'Starts the product of finished chains at 1.', 'Chains do not affect each other, so their counts multiply.', 'The empty product is 1.', 'Adding the counts would be wrong: choices in different chains combine.', 'Product rule for independent choices.'),
      N(4, 'Starts inc, the subsets of the current chain that take its last number, at 0.', 'Before any number there is nothing to take.', 'With exc = 1 the first chain closes into a factor of 1.', 'Special-casing the first number needs another branch.', 'House-robber state: ways ending with a take.'),
      N(5, 'Starts exc, the subsets of the current chain that skip its last number, at 1.', 'The empty choice is one way.', 'inc + exc = 1 before the first number, a harmless factor.', 'Starting both at 0 would zero the whole product.', 'House-robber state: ways ending with a skip.'),
      N(6, 'Declares i, the position in the sorted copy.', 'Declaring it before the loop lets the trace show it.', 'let, reused by the for loop.', 'A let in the for header hides it from the picture.', 'Loop counters that the trace has to watch.'),
      N(7, 'Declares both, a holder for the new skip count.', 'inc and exc must both update from their old values.', 'let, set inside the loop.', 'Destructuring [inc, exc] = [exc, inc + exc] does it in one line.', 'A temporary for a simultaneous update.'),
      N(8, 'Goes through the sorted numbers once.', 'Each number either extends the current chain or starts a new one.', 'i runs from 0 to the last index.', 'Walking chains with a Set lookup of x + k works without sorting.', 'One pass over grouped data.'),
      N(9, 'Checks whether this number is exactly k above the previous one.', 'Then the two clash, and this number extends the current chain.', 'Equal remainders put them side by side; the difference decides.', 'A gap of 2k or more starts a new, independent chain.', 'Detecting a run boundary.'),
      N(10, 'Counts the ways to skip this number: any way for the chain so far.', 'Skipping never clashes, so it follows a take or a skip.', 'inc + exc, kept in both for a moment.', 'Writing exc first would lose the old value inc still needs.', 'House-robber transition, skip case.'),
      N(11, 'Counts the ways to take this number: only after a skip.', 'Taking it after taking the previous number would pair two values k apart.', 'The old exc becomes the new inc.', 'Using inc + exc here would count forbidden pairs.', 'House-robber transition, take case.'),
      N(12, 'Stores the skip count computed above.', 'The update is now complete for this number.', 'exc takes the value saved in both.', 'Nothing simpler completes a two-value update.', 'Finishing a simultaneous update.'),
      N(14, 'Closes the previous chain by multiplying in its count.', 'This number cannot clash with that chain, so the chain is finished.', 'Multiplies total by inc + exc.', 'Keeping a list of chain counts and multiplying at the end does the same.', 'Product rule, applied as each group ends.'),
      N(15, 'Starts a new chain whose last number is taken: 1 way.', 'This number alone, taken.', 'Sets inc to 1 for the new chain.', 'Nothing simpler starts a chain.', 'Resetting the state for a new group.'),
      N(16, 'And 1 way where it is skipped.', 'This number alone, left out.', 'Sets exc to 1 for the new chain.', 'Same choice as inc.', 'Resetting the state for a new group.'),
      N(19, 'Multiplies in the last chain and returns the total.', 'The final chain is never closed inside the loop.', 'total · (inc + exc).', 'Adding a sentinel number at the end would close it inside the loop.', 'Flushing the last group after a grouped scan.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The sort costs O(n log n) and the scan does constant work per number; the sorted copy takes O(n) memory.' },
  },
  teaching: {
    statement: 'You get a list of different positive numbers and a number k. A subset is K-free when no two of its numbers differ by exactly k. Count all K-free subsets of the list, including the empty subset.',
    inputFormat: 'nums: different positive whole numbers. k: a positive whole number.',
    outputFormat: 'One whole number: how many subsets, the empty one included, have no pair with difference exactly k.',
    intuition: 'A clash needs a difference of exactly k, so it only links numbers with the same remainder mod k, and only neighbours in a chain x, x + k, x + 2k. Different chains never clash, so their counts multiply. Inside a chain the rule is "no two neighbours taken", the house-robber pattern.',
    bruteForce: 'Decide each number in turn, taking it only when x - k and x + k are not already chosen: up to 2^n subsets.',
    optimal: 'Sort by (remainder, value), cut into chains of step k, count each chain with take/skip states and multiply: O(n log n).',
    edgeCases: ['A single number → 2 subsets: empty and the number itself.', 'k = 1 with consecutive numbers → one long chain; the count is a Fibonacci number.', 'No two numbers k apart → every subset is K-free: 2^n.', 'Numbers 2k apart are not a clash and belong to different chains only if the middle value is missing.'],
    mistakes: ['Forgetting the empty subset.', 'Sorting by value only, which breaks chains apart (with k = 3, 1 and 4 are separated by 2).', 'Adding chain counts instead of multiplying them.'],
    hints: ['Which numbers can possibly clash with 7 when k = 3?', 'If no two neighbours in a row may both be taken, how many ways are there for a row of length 1, 2, 3?'],
    interview: 'State the brute force, then the key split: clashes stay inside remainder classes, so chains are independent. The take/skip recurrence per chain and the product give O(n log n); a Set-based chain walk gives O(n) after hashing.',
  },
  examples: [
    { name: 'One chain and a loner', raw: { nums: '2, 5, 8, 3', k: '3' }, why: '2, 5, 8 form a chain with 5 valid choices; 3 stands alone with 2: 5 · 2 = 10.' },
    { name: 'Smallest case', raw: { nums: '4', k: '1' }, why: 'One number and k = 1: the empty subset and {4}, so 2.' },
    { name: 'Nothing clashes', raw: { nums: '1, 3, 10', k: '5' }, why: 'No two numbers are 5 apart, so all 2³ = 8 subsets count.' },
    { name: 'A run of consecutive numbers', raw: { nums: '6, 2, 4, 3, 5', k: '1' }, why: 'Unsorted input forming one chain of five; no two neighbours may be taken: 13 subsets.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.6 ? 15 : 1000;
    const k = rand() < 0.6 ? randInt(rand, 1, 4) : randInt(rand, 1, hi);
    const pool = new Set<number>();
    while (pool.size < n) pool.add(randInt(rand, 1, hi));
    return { nums: [...pool].join(', '), k: S(k) };
  },
});
