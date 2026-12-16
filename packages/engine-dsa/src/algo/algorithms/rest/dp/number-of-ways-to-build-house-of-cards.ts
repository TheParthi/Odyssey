import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 40;

const header = solveNote(
  'returns how many different houses of cards use exactly n cards',
  'n (the number of cards)',
  'A plain function is enough: one number in, one count out.',
  'Counting ways to split a total into different-sized parts of a fixed shape.',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['ways'])) {
    const ways = v['ways'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['s'] === 'number' && v['s'] <= input.n) marks['s'] = v['s'];
    if (typeof v['s'] === 'number' && typeof v['cards'] === 'number' && v['s'] - v['cards'] >= 0) marks['s - cards'] = v['s'] - v['cards'];
    return arrayViz(ways, { marks, highlight: Object.values(marks) });
  }
  const k = typeof v['k'] === 'number' ? v['k'] : 1;
  const left = typeof v['left'] === 'number' ? v['left'] : input.n;
  return gridViz([[S(k), S(3 * k - 1), S(left)]], {
    rowLabels: ['now'],
    colLabels: ['row of k triangles', 'cards it needs', 'cards left'],
    current: [0, 0],
    depsLabel: 'decide whether a row of k triangles is in the house',
  });
}

export const numberOfWaysToBuildHouseOfCards = problem<In, number>({
  id: 'number-of-ways-to-build-house-of-cards',
  title: 'Number of Ways to Build House of Cards',
  source: restCredit(705, 'Number of Ways to Build House of Cards', [
    tufPage('number-of-ways-to-build-house-of-cards', 'Number of Ways to Build House of Cards'),
    doocs(2189, 'Number of Ways to Build House of Cards'),
    leetcode('number-of-ways-to-build-house-of-cards', 2189, 'Number of Ways to Build House of Cards'),
  ]),
  family: 'dp',
  catalogueIds: ['t0705'],
  fields: [{ name: 'n', label: 'Cards n', hint: `A whole number from 1 to ${S(MAX_N)}.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows up to 500 cards; ${S(MAX_N)} keeps the plain search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const sizes: number[] = [];
    for (let k = 1; 3 * k - 1 <= n; k++) sizes.push(3 * k - 1);
    let count = 0;
    for (let mask = 0; mask < 1 << sizes.length; mask++) {
      let total = 0;
      sizes.forEach((c, b) => {
        if ((mask >> b) & 1) total += c;
      });
      if (total === n) count++;
    }
    return count;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Take or skip every row size',
    idea: 'A house is fixed by which row sizes it contains, because rows must shrink going up. Go through row sizes k = 1, 2, 3, … and for each one either put a row of k triangles (3k - 1 cards) in the house or leave it out; count the choices that use the cards exactly.',
    watch: ['k', 'left'],
    listing: `function solve({ n }) {
  function count(k, left) {
    if (left === 0) {
      return 1;
    }
    if (3 * k - 1 > left) {
      return 0;
    }
    return count(k + 1, left - (3 * k - 1)) + count(k + 1, left);
  }
  return count(1, n);
}`,
    notes: [
      header,
      N(2, 'Declares count(k, left): the houses that can still be finished using row sizes k and larger with left cards.', 'Every smaller row size has already been decided, so only k and the cards left matter.', 'k is the next row size to decide; left is how many cards are not placed yet.', 'Passing the list of chosen rows would work but adds nothing to the count.', 'A take-or-skip recursion over a list of possible parts.'),
      N(3, 'Checks whether every card has been placed.', 'A house that uses all n cards is one valid answer.', 'left equal to 0 means the chosen rows add up to exactly n.', 'Checking at the very end of the size list would count the same houses later.', 'The success case of a counting recursion.'),
      N(4, 'Counts this house as one way.', 'The rows chosen so far form a complete house; larger rows would need more cards.', 'Returns 1, which the callers add up.', 'Continuing to try larger sizes would only add rows that cannot fit.', 'The unit value of a counting recursion.'),
      N(6, 'Checks whether a row of k triangles needs more cards than are left.', 'Every larger row needs even more cards, so nothing more can be added.', 'A row of k triangles takes 2k leaning cards and k - 1 flat cards, 3k - 1 in total.', 'Without this stop the recursion would never end.', 'The failure case that also bounds the recursion.'),
      N(7, 'Counts no houses down this path.', 'Cards are left over but no allowed row fits them.', 'Returns 0, which adds nothing for the caller.', 'Returning -1 would mix a flag into a count.', 'Pruning a dead branch in a count.'),
      N(9, 'Adds the houses that take a row of k triangles to those that skip it.', 'Each house either has a row of exactly k triangles or it does not; both groups are counted once.', 'The first call removes 3k - 1 cards; both calls move on to size k + 1.', 'Trying every remaining size in a loop counts the same houses with more code.', 'The include-or-exclude rule of subset counting.'),
      N(11, 'Starts with row size 1 and all n cards.', 'No row size has been decided yet.', 'count(1, n) holds the whole answer.', 'Starting from the largest size downward also works.', 'Kicking off a subset recursion.'),
    ],
    complexity: { time: 'O(2^(n/3))', space: 'O(n)', reason: 'About n/3 row sizes fit in n cards and each is taken or skipped, so the calls can double per size (the card limit prunes many); the call stack is one level per size.' },
  },
  better: {
    name: 'Same take-or-skip, memoised',
    idea: 'The plain search reaches the same (row size, cards left) pair along different paths, for example after taking sizes 1 and 4 or sizes 2 and 3. Store the count for each pair the first time it is worked out and read it back afterwards.',
    watch: ['k', 'left', 'key', 'ways'],
    listing: `function solve({ n }) {
  const memo = new Map();
  function count(k, left) {
    if (left === 0) {
      return 1;
    }
    if (3 * k - 1 > left) {
      return 0;
    }
    const key = k + ',' + left;
    if (memo.has(key)) {
      return memo.get(key);
    }
    const ways = count(k + 1, left - (3 * k - 1)) + count(k + 1, left);
    memo.set(key, ways);
    return ways;
  }
  return count(1, n);
}`,
    notes: [
      header,
      N(2, 'Makes an empty memo for finished counts.', 'Different choices of small rows can leave the same cards for the same next size.', 'A Map from "k,left" to the number of houses.', 'A 2-D array sized by n would also work but needs its sizes worked out first.', 'Top-down dynamic programming with a two-number state.'),
      N(3, 'Declares count(k, left), the same question as the plain search.', 'Memoising does not change the recurrence, only how often it runs.', 'k is the next row size; left is the cards not placed yet.', 'Rewriting it as a loop is the bottom-up step that comes next.', 'Wrapping a recursion with a cache.'),
      N(4, 'Checks whether every card has been placed.', 'Using all cards exactly finishes one house.', 'left equal to 0 is the success test.', 'Storing this trivial answer in the memo would only waste space.', 'The success base case.'),
      N(5, 'Counts this finished house as one way.', 'The chosen rows use exactly n cards.', 'Returns 1 to the caller, which adds it.', 'Any other value would miscount every house.', 'The unit of a counting recursion.'),
      N(7, 'Checks whether row size k is already too big for the cards left.', 'All larger sizes are bigger still, so the path cannot finish.', 'A row of k triangles needs 3k - 1 cards.', 'Looping until k passes n would do pointless work.', 'The failure base case.'),
      N(8, 'Counts no houses on this path.', 'Some cards are left that no allowed row can use.', 'Returns 0, which adds nothing.', 'Throwing an error would stop the whole count.', 'Pruning a dead branch.'),
      N(10, 'Builds the memo key from k and left.', 'The pair is the whole state of the question.', 'Joins the two numbers with a comma, for example "3,8".', 'k * 1000 + left also makes a unique number, but is harder to read.', 'Turning a small tuple into a Map key.'),
      N(11, 'Checks whether this pair has been counted already.', 'If so the recursion below it can be skipped entirely.', 'Map.has looks the key up.', 'Using a sentinel like -1 needs a pre-filled table.', 'The cache lookup of memoised recursion.'),
      N(12, 'Returns the stored count.', 'It was worked out on an earlier path.', 'Map.get reads it back.', 'Recomputing it gives the same number more slowly.', 'A cache hit in memoised recursion.'),
      N(14, 'Counts houses that take a row of k plus houses that skip it.', 'The same split as the plain search: a size is in the house or not.', 'Two recursive calls, both moving on to size k + 1.', 'Looping over every remaining size gives the same total.', 'The include-or-exclude recurrence.'),
      N(15, 'Saves the count under this pair.', 'Later paths reaching the same pair reuse it.', 'Map.set writes the value.', 'Forgetting this line turns the code back into the plain search.', 'Filling the cache after a miss.'),
      N(16, 'Returns the count for this pair.', 'The caller adds it into its own total.', 'Returns the value just stored.', 'Returning memo.get(key) would give the same number with one more lookup.', 'Ending a memoised call.'),
      N(18, 'Asks for the count with size 1 next and all n cards.', 'That is the whole question.', 'count(1, n) is called once from solve.', 'Starting with the largest size works too if the recursion counts downward.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'There are about n/3 row sizes and n + 1 card counts, so O(n²) pairs, each worked out once with constant work; the memo holds them.' },
  },
  optimal: {
    name: 'Bottom-up 0/1 knapsack over row sizes',
    idea: 'Let ways[s] be the number of houses using exactly s cards built from the row sizes seen so far. Add the row sizes one at a time; each can be used at most once, so walk s downward and add ways[s - cards] into ways[s].',
    watch: ['k', 'cards', 's', 'ways'],
    listing: `function solve({ n }) {
  const ways = new Array(n + 1).fill(0);
  ways[0] = 1;
  for (let k = 1; 3 * k - 1 <= n; k++) {
    const cards = 3 * k - 1;
    for (let s = n; s >= cards; s--) {
      ways[s] += ways[s - cards];
    }
  }
  return ways[n];
}`,
    notes: [
      header,
      N(2, 'Makes ways[0..n], all zero.', 'ways[s] will count the houses that use exactly s cards.', 'An array of n + 1 zeros, one slot per card total.', 'A 2-D table by size and total keeps every stage but needs far more memory.', 'Setting up a one-dimensional knapsack table.'),
      N(3, 'Sets ways[0] to 1.', 'Using no rows at all is the one way to place zero cards; every house grows from it.', 'A single assignment into slot 0.', 'Leaving it 0 makes every count stay 0.', 'Seeding a counting knapsack.'),
      N(4, 'Takes row sizes k = 1, 2, 3, … while a row of k still fits in n cards.', 'Each row size is a separate item that a house may use at most once.', 'k grows by one; the test stops once 3k - 1 is more than n.', 'Precomputing the list of sizes first adds an array and changes nothing.', 'The item loop of a 0/1 knapsack.'),
      N(5, 'Works out the cards a row of k triangles needs.', 'This is the weight of the item being added.', 'k triangles use 2k leaning cards and k - 1 flat ones: 3k - 1.', 'Writing 3 * k - 1 inline three times would repeat the arithmetic.', 'Naming an item\'s weight.'),
      N(6, 'Walks the totals s from n down to cards.', 'Going downward means ways[s - cards] still holds counts without this row, so the row is used at most once.', 's starts at n and stops at the row\'s own card count.', 'Walking upward would let one row size be used twice (that is the unbounded knapsack).', 'The capacity loop of a 0/1 knapsack.'),
      N(7, 'Adds the houses of s - cards cards, each topped up with this row, to ways[s].', 'A house of s cards either has this row or does not; the ones without it are already in ways[s].', 'ways[s] += ways[s - cards].', 'A separate new array per size avoids the direction trick but doubles the memory.', 'The take-or-skip update of a counting knapsack.'),
      N(10, 'Returns the number of houses that use all n cards.', 'Every row size has been offered, so ways[n] is final.', 'Reads the last slot.', 'Summing the whole array would count houses with spare cards.', 'Reading the answer off a knapsack table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'About n/3 row sizes, each with a pass over at most n + 1 totals; only the one array of n + 1 counts is kept.' },
  },
  teaching: {
    statement: 'You have n identical playing cards. A house of cards is built in rows. A row of k triangles uses two leaning cards per triangle plus one flat card laid across each gap between neighbouring triangles. Each higher row sits on the flat cards of the row below, so it has fewer triangles than that row. Every row has at least one triangle. Count how many different houses use all n cards exactly. Two houses differ when some row has a different number of triangles.',
    inputFormat: 'n: the number of cards, a whole number.',
    outputFormat: 'One whole number: how many different houses use exactly n cards (0 if none do).',
    intuition: 'A row of k triangles always needs 3k - 1 cards. Rows must shrink as they go up, so a house is just a set of different row sizes, written bottom to top from largest to smallest. The question becomes: in how many ways can n be written as a sum of different numbers of the form 3k - 1?',
    bruteForce: 'For each row size k = 1, 2, 3, … decide take or skip, stopping when the size no longer fits; count the paths that use exactly n cards. The calls can double with every size.',
    optimal: 'Treat each row size as an item of weight 3k - 1 in a 0/1 knapsack and count the subsets that weigh exactly n: one array, sizes in the outer loop, totals walked downward. O(n²) time, O(n) memory.',
    edgeCases: ['n = 1 → 0: even one triangle needs 2 cards.', 'n = 2 → 1: a single triangle.', 'n = 3 → 0: one triangle leaves a card nobody can use.', 'Some totals have several houses, for example 13 = 2 + 11 = 5 + 8.'],
    mistakes: ['Counting a row of k triangles as 3k cards (there are only k - 1 gaps for flat cards).', 'Allowing two rows of the same size (rows must strictly shrink upward).', 'Walking the knapsack totals upward, which reuses a row size.', 'Counting the same set of rows in different orders as different houses.'],
    hints: ['How many cards does a row of k triangles use?', 'Once you know which row sizes are used, is the house fully decided?', 'Is each row size used at most once, or any number of times?'],
    interview: 'Work out the 3k - 1 cost of a row first and say why a house is a set of distinct sizes. Then it is the classic "count subsets with a given sum" with a downward 0/1 knapsack loop; mention the memoised (size, cards left) recursion as the stepping stone.',
  },
  examples: [
    { name: 'Thirteen cards, two houses', raw: { n: '13' }, why: 'Rows of 1 and 4 triangles (2 + 11) or rows of 2 and 3 (5 + 8): two houses, and the memo is reused.' },
    { name: 'One card', raw: { n: '1' }, why: 'The smallest input: not even one triangle can be built, so 0.' },
    { name: 'Three cards', raw: { n: '3' }, why: 'One triangle uses 2 cards and the third card is left over, so 0.' },
    { name: 'Thirty-three cards', raw: { n: '33' }, why: 'A larger total where several three-row houses appear.' },
  ],
  generate(rand) {
    return { n: S(rand() < 0.2 ? randInt(rand, 1, 6) : randInt(rand, 1, MAX_N)) };
  },
});
