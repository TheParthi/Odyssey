import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, nums, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns, for every position, the product of all the other entries',
  'nums',
  'A plain function is enough: one list goes in, one list of the same length comes out.',
  'Leave-one-out totals: how a score changes when one factor is dropped, without dividing.',
);

function byDivision(xs: number[]): number[] {
  const zeros = xs.filter((x) => x === 0).length;
  const rest = xs.filter((x) => x !== 0).reduce((p, x) => p * x, 1);
  return xs.map((x): number => {
    if (zeros > 1) return 0;
    if (zeros === 1) return x === 0 ? rest : 0;
    return rest / x;
  });
}

function picture(v: Vars, input: In) {
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.nums.length) marks['i'] = v['i'];
  if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
  const answer = nums(v['answer']);
  const shown = Array.isArray(v['left']) && answer.length === 0 ? nums(v['left']) : answer;
  return arrayViz(shown.length > 0 ? shown : input.nums, { marks, highlight: Object.values(marks) });
}

export const productOfArrayExceptSelf = problem<In, number[]>({
  id: 'product-of-array-except-self',
  title: 'Product of Array Except Self',
  source: xCredit('x003', 'Product of Array Except Self', [
    page('TakeUForward article: "Product of Array Except Self"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/product-of-array-except-self'),
    doocs(238, 'Product of Array Except Self'),
    leetcode('product-of-array-except-self', 238, 'Product of Array Except Self'),
  ]),
  family: 'array',
  catalogueIds: ['x003'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -9 to 9, separated by commas. 2 to 10 of them.' }],
  limits: '2–10 numbers, each -9 to 9. (The original allows up to 100,000 numbers from -30 to 30, and promises every answer fits in a 32-bit integer; small values keep every product readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: 10, lo: -9, hi: 9 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: xs }) {
    return byDivision(xs);
  },
  format: (o) => `[${o.map((x) => S(x === 0 ? 0 : x)).join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Multiply the others for each position',
    idea: 'For every position i, walk the whole list again and multiply every entry except the one at i. Each answer is easy to check by hand, but n positions times n entries is n² multiplications.',
    watch: ['n', 'answer', 'i', 'product', 'j'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const answer = [];
  for (let i = 0; i < n; i++) {
    let product = 1;
    for (let j = 0; j < n; j++) {
      if (j !== i) {
        product *= nums[j];
      }
    }
    answer.push(product);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the list in n.', 'Both loops run up to n, so naming it keeps the lines short.', 'Reads nums.length once at the start.', 'Writing nums.length in each loop works the same way.', 'Caching a bound that several loops share.'),
      N(3, 'Starts an empty answer list.', 'One product per position will be appended in order.', 'push later adds answer[i] at index i.', 'Pre-filling with zeros and assigning by index is equally fine.', 'Building an output list position by position.'),
      N(4, 'Picks the position i whose answer is being built.', 'Every position needs its own leave-one-out product.', 'i runs from 0 to n - 1.', 'There is no shortcut here; the brute force treats each position alone.', 'The outer loop of a per-position recomputation.'),
      N(5, 'Starts this position\'s product at 1.', 'One is the neutral value for multiplication, so it does not change the result.', 'A fresh variable per position, reset every time.', 'Starting at 0 would make every product 0.', 'Initialising a running product.'),
      N(6, 'Visits every entry j of the list.', 'All entries except one take part in the product.', 'j runs over the whole list, including i itself.', 'Two loops (0..i-1 and i+1..n-1) would avoid the check on line 7.', 'Scanning everything for each position.'),
      N(7, 'Skips the entry at the position being answered.', 'The answer for i must leave nums[i] out.', 'Compares the two indices, not the values, so equal values elsewhere still count.', 'Comparing nums[j] !== nums[i] would wrongly drop repeated values.', 'Excluding one index from an aggregate.'),
      N(8, 'Multiplies the entry into the running product.', 'This entry belongs to the product for position i.', 'product *= nums[j] is product = product * nums[j].', 'Dividing a full product by nums[i] fails when nums[i] is 0.', 'Accumulating a product.'),
      N(11, 'Appends the finished product for position i.', 'All other entries have been multiplied in.', 'push puts it at index i, matching the position.', 'Assigning answer[i] = product does the same on a pre-sized array.', 'Recording one result per outer pass.'),
      N(13, 'Returns the list of leave-one-out products.', 'Every position has its answer.', 'The array is returned as built.', 'Printing it instead would not let the caller check it.', 'The end of a per-position computation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n positions multiplies about n entries; the answer list itself takes n slots.' },
  },
  better: {
    name: 'Prefix and suffix product arrays',
    idea: 'The product of the others at i is (everything to the left of i) times (everything to the right of i). Build left[i] from left to right and right[i] from right to left, each from its neighbour, then multiply them pairwise.',
    watch: ['n', 'left', 'right', 'i', 'answer'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const left = new Array(n).fill(1);
  const right = new Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    left[i] = left[i - 1] * nums[i - 1];
  }
  for (let i = n - 2; i >= 0; i--) {
    right[i] = right[i + 1] * nums[i + 1];
  }
  const answer = [];
  for (let i = 0; i < n; i++) {
    answer.push(left[i] * right[i]);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the list in n.', 'Three loops and two arrays are sized by it.', 'Reads nums.length once.', 'Repeating nums.length everywhere is equally correct.', 'Caching a shared bound.'),
      N(3, 'Makes left, all ones, to hold products of the entries before each position.', 'left[0] has nothing before it, so its product is the empty product, 1.', 'new Array(n).fill(1) gives n ones.', 'Filling with 0 would wipe out every product built from it.', 'Preparing a prefix-product table.'),
      N(4, 'Makes right, all ones, to hold products of the entries after each position.', 'right[n - 1] has nothing after it, so it stays 1.', 'Same construction as left.', 'One shared array is possible (that is the optimal version).', 'Preparing a suffix-product table.'),
      N(5, 'Walks positions 1 to n - 1 from left to right.', 'Each left[i] depends on left[i - 1], so the order matters.', 'i starts at 1 because left[0] is already right.', 'Starting at 0 would read left[-1].', 'Filling a prefix table in one pass.'),
      N(6, 'Sets left[i] to the product of everything before i.', 'The entries before i are the entries before i - 1, plus nums[i - 1].', 'One multiplication reuses the previous prefix.', 'Recomputing the prefix from scratch would bring back the O(n²) cost.', 'The prefix recurrence.'),
      N(8, 'Walks positions n - 2 down to 0, right to left.', 'Each right[i] depends on right[i + 1].', 'i starts at n - 2 because right[n - 1] is already 1.', 'Going left to right here would read values not yet computed.', 'Filling a suffix table in one pass.'),
      N(9, 'Sets right[i] to the product of everything after i.', 'The entries after i are nums[i + 1] plus the entries after i + 1.', 'One multiplication reuses the next suffix.', 'Reading right[i + 1] before it is filled would give 1 by mistake.', 'The suffix recurrence.'),
      N(11, 'Starts the empty answer list.', 'One combined product per position goes in it.', 'Filled by push in index order.', 'Writing into left in place saves an array (see the optimal).', 'Building the output list.'),
      N(12, 'Visits every position once more.', 'Each answer needs its own left and right part.', 'i runs from 0 to n - 1.', 'Merging this with a previous loop needs one array to be ready first.', 'Combining two precomputed tables.'),
      N(13, 'Multiplies what is left of i by what is right of i.', 'Together they are every entry except nums[i].', 'left[i] * right[i], appended at index i.', 'Dividing the full product by nums[i] breaks on zeros.', 'Joining a prefix and a suffix around a hole.'),
      N(15, 'Returns the leave-one-out products.', 'Every position has been answered.', 'The list is returned as built.', 'Returning left after scaling it would also work.', 'The end of a prefix/suffix method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three passes of n steps each; the left and right tables take n extra slots each.' },
  },
  optimal: {
    name: 'Prefix products in the answer, suffix in one variable',
    idea: 'Fill the answer list with prefix products first. Then walk from the right keeping the product of everything seen so far on the right in a single variable, and multiply it into each answer. Only the output list is stored.',
    watch: ['n', 'answer', 'i', 'suffix'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const answer = new Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    answer[i] = answer[i - 1] * nums[i - 1];
  }
  let suffix = 1;
  for (let i = n - 1; i >= 0; i--) {
    answer[i] *= suffix;
    suffix *= nums[i];
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the list in n.', 'The answer list and both loops are sized by it.', 'Reads nums.length once.', 'Writing nums.length each time works the same.', 'Caching a shared bound.'),
      N(3, 'Makes the answer list, all ones.', 'answer[0] has nothing on its left, so its prefix product is 1.', 'new Array(n).fill(1) gives n ones.', 'A separate left table would cost another n slots.', 'Reusing the output as working storage.'),
      N(4, 'Walks positions 1 to n - 1 from left to right.', 'Each prefix depends on the one before it.', 'i starts at 1 because answer[0] is already 1.', 'Starting at 0 would read answer[-1].', 'Filling a prefix table in place.'),
      N(5, 'Stores the product of everything left of i in answer[i].', 'It is the previous prefix times the entry just before i.', 'One multiplication per position.', 'Recomputing each prefix from scratch is the O(n²) brute force.', 'The prefix recurrence.'),
      N(7, 'Starts the right-hand product at 1.', 'Nothing lies to the right of the last position yet.', 'A single number replaces the whole right table.', 'An array of suffixes works but uses O(n) more memory.', 'A running product in one variable.'),
      N(8, 'Walks positions from the last down to 0.', 'suffix must cover exactly the entries to the right of i when it is used.', 'i goes from n - 1 down to 0.', 'Going left to right would give suffix the wrong entries.', 'A reverse pass that finishes the answer.'),
      N(9, 'Multiplies the right-hand product into answer[i].', 'answer[i] held the left part; now it holds left times right, all but nums[i].', 'answer[i] *= suffix, using suffix before nums[i] joins it.', 'Swapping lines 9 and 10 would wrongly include nums[i].', 'Completing a leave-one-out product.'),
      N(10, 'Adds nums[i] to the right-hand product.', 'For position i - 1, nums[i] is on the right.', 'suffix *= nums[i] after it was used.', 'Updating first, then multiplying, includes the entry itself.', 'Growing a running suffix.'),
      N(12, 'Returns the finished answer list.', 'Both passes are done, so every position holds its product.', 'Returned as the one array that was used throughout.', 'Copying it first would waste memory.', 'The end of a two-pass method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes of n steps; apart from the output list only suffix and the loop index are stored.' },
  },
  teaching: {
    statement: 'You are given a list of at least two whole numbers. Build a new list of the same length where the entry at each position is the product of every number in the original list except the one at that position. Do it without division, and aim for a single linear pass or two.',
    inputFormat: 'nums: a list of whole numbers (here 2 to 10 of them, each -9 to 9).',
    outputFormat: 'A list of whole numbers, one per position: the product of all the other entries.',
    intuition: 'Everything except position i splits into two blocks: what lies to its left and what lies to its right. Both blocks grow by one entry as i moves, so each can be updated with a single multiplication instead of being recomputed.',
    bruteForce: 'For each position, multiply all the other entries: O(n²) time, O(n) for the answer.',
    optimal: 'Store prefix products in the answer, then sweep from the right with one running suffix product and multiply it in: O(n) time, O(1) extra memory.',
    edgeCases: ['One zero: every position except the zero\'s gets 0; the zero\'s position gets the product of the rest.', 'Two or more zeros: every answer is 0.', 'Negative numbers: signs follow from the count of negatives left out or kept.', 'Exactly two numbers: each answer is simply the other number.'],
    mistakes: ['Dividing the total product by nums[i], which fails when nums[i] is 0.', 'Updating the suffix before multiplying it in, so nums[i] is included in its own answer.', 'Starting the running products at 0 instead of 1.'],
    hints: ['Which entries does answer[i] use that answer[i - 1] does not, and which does it drop?', 'Could the product of everything left of i be stored, and the right side be carried in one number?'],
    interview: 'Say up front why division is avoided (zeros). Show the O(n²) idea, then prefix/suffix tables, then fold the left table into the answer and the right one into a variable. State that the output list does not count as extra space.',
  },
  examples: [
    { name: 'Mixed signs, no zero', raw: { nums: '2, -3, 4, 1, -1' }, why: 'Every answer is non-zero and the signs depend on which negative is left out.' },
    { name: 'One zero', raw: { nums: '3, 0, 2, 5' }, why: 'Only the zero\'s own position gets a non-zero product (30); every other answer includes the zero.' },
    { name: 'Two zeros', raw: { nums: '0, 4, 0, 7' }, why: 'Every leave-one-out product still contains a zero, so all answers are 0.' },
    { name: 'Smallest input', raw: { nums: '-6, 9' }, why: 'With two numbers each answer is just the other number.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, rand() < 0.4 ? 4 : 10);
    const zeroChance = rand() < 0.5 ? 0 : 0.2;
    const xs = Array.from({ length: n }, (): number => (rand() < zeroChance ? 0 : randInt(rand, -9, 9)));
    return { nums: xs.join(', ') };
  },
});
