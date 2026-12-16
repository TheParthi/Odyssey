import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns how many blocks of equal neighbouring values the list has',
  'nums (read one position at a time, as the original\'s at(index) would)',
  'A plain function is enough; nums[i] stands for the original\'s at(i) call.',
  'Counting runs in data too large to read in full, where each read costs time.',
);

export const numberOfEqualNumbersBlock = problem<In, number>({
  id: 'number-of-equal-numbers-block',
  title: 'Number Of Equal Numbers Block',
  source: restCredit(983, 'Number Of Equal Numbers Block', [tufPage('number-of-equal-numbers-block', 'Number Of Equal Numbers Block')]),
  family: 'search-sort',
  catalogueIds: ['t0983'],
  fields: [{ name: 'nums', label: 'Values', hint: 'Whole numbers from 1 to 1,000,000,000, separated by commas. 1 to 12 of them. All copies of a value must sit next to each other.' }],
  limits: '1–12 values, each 1 to 10⁹, with all copies of a value next to each other. (The original list may hold up to 10¹⁵ values, readable only one at a time; twelve keeps every probe visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: 1, hi: 1_000_000_000 });
    if (!a.ok) return a;
    const closed = new Set<number>();
    for (let i = 0; i < a.input.length; i++) {
      const x = a.input[i] ?? 0;
      if (closed.has(x)) return err('nums', `${S(x)} appears in two separate places; all copies of a value must be next to each other.`);
      if (i + 1 === a.input.length || a.input[i + 1] !== x) closed.add(x);
    }
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return new Set(nums).size;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const k of ['i', 'start', 'lo', 'mid', 'hi']) if (typeof v[k] === 'number' && (v[k] as number) < input.nums.length) marks[k] = v[k] as number;
    const range: [number, number] | null = typeof v['lo'] === 'number' && typeof v['hi'] === 'number' && v['lo'] <= v['hi'] ? [v['lo'], v['hi']] : null;
    const start = typeof v['start'] === 'number' ? v['start'] : 0;
    const settled = Array.from({ length: Math.min(start, input.nums.length) }, (_, k) => k);
    return arrayViz(input.nums, { marks, highlight: typeof v['mid'] === 'number' ? [v['mid']] : [], range, settled });
  },
  brute: {
    name: 'Read every value once',
    idea: 'Walk the list and count every position whose value differs from the one before it; each such position starts a new block. It reads all n values, which is impossible when n is as large as 10¹⁵.',
    watch: ['blocks', 'i'],
    listing: `function solve({ nums }) {
  let blocks = 1;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] !== nums[i - 1]) {
      blocks++;
    }
  }
  return blocks;
}`,
    notes: [
      header,
      N(2, 'Starts the count at 1.', 'The list has at least one value, and the first value always opens a block.', 'A counter that starts with the first block already counted.', 'Starting at 0 and counting i = 0 as a change needs an extra test.', 'Counting runs by counting their starts.'),
      N(3, 'Walks every position after the first.', 'Each one either continues the current block or starts a new one.', 'i runs from 1 to the end.', 'Jumping over whole blocks with binary search is the optimal version.', 'A linear scan of neighbours.'),
      N(4, 'Checks whether this value differs from the one before.', 'A change of value marks the start of a new block.', 'Compares two neighbours.', 'Using a set of values seen also counts blocks here, since copies are adjacent, but needs memory.', 'Detecting a boundary between runs.'),
      N(5, 'Counts one more block.', 'Position i starts a new run.', 'blocks goes up by one.', 'Nothing simpler.', 'Counting run starts.'),
      N(8, 'Returns the number of blocks.', 'Every boundary has been seen.', 'blocks holds the count.', 'Nothing else is needed.', 'The end of a linear count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One comparison per position after the first; only the counter and the index are stored. With n up to 10¹⁵ these n reads are far too many.' },
  },
  optimal: {
    name: 'Binary search for each block\'s end',
    idea: 'Copies of a value are all next to each other, so from a block\'s first position the positions holding the same value form one stretch and every later position holds something else. Binary search finds where that stretch ends in about log n reads; jump past it and repeat, once per block.',
    watch: ['n', 'start', 'blocks', 'value', 'lo', 'hi', 'mid'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let start = 0;
  let blocks = 0;
  while (start < n) {
    const value = nums[start];
    let lo = start;
    let hi = n - 1;
    while (lo < hi) {
      const mid = Math.floor((lo + hi + 1) / 2);
      if (nums[mid] === value) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    blocks++;
    start = lo + 1;
  }
  return blocks;
}`,
    notes: [
      header,
      N(2, 'Reads the length, n.', 'The original offers size() for this; it is the end of every search.', 'nums.length stands for size().', 'Nothing simpler.', 'Reading a size once.'),
      N(3, 'Puts start on the first position.', 'start is always the first position of the next block to measure.', 'Index 0, the first position.', 'Nothing simpler.', 'A cursor that jumps block to block.'),
      N(4, 'Starts the block count at 0.', 'Each pass of the outer loop measures one block.', 'A counter that only grows.', 'Nothing simpler.', 'Counting items as they are consumed.'),
      N(5, 'Keeps going while positions remain.', 'start past the end means every block has been counted.', 'Compares start with n.', 'Looping over every index is the brute force.', 'Jumping through runs.'),
      N(6, 'Reads the value of this block, value.', 'The search below looks for the last position holding it.', 'nums[start] stands for at(start).', 'Nothing simpler.', 'Fixing the key of a search.'),
      N(7, 'Sets lo to start, a position known to hold value.', 'lo always points at a copy of value, so the answer is at lo or later.', 'The block\'s first position.', 'Starting lo at start + 1 would need a special case for one-element blocks.', 'An invariant: lo is always inside the block.'),
      N(8, 'Sets hi to the last position.', 'The block cannot end later than the list does.', 'n - 1, the last index of the list.', 'Doubling a step size first (galloping) would read fewer values for short blocks.', 'The widest possible search window.'),
      N(9, 'Keeps halving while lo and hi differ.', 'When they meet, lo is the block\'s last position.', 'The window [lo, hi] shrinks every pass.', 'lo <= hi with a separate answer variable also works.', 'The loop of a "last true" binary search.'),
      N(10, 'Picks the middle position, rounding up.', 'Rounding up keeps the window shrinking when lo moves to mid.', '(lo + hi + 1) / 2, floored.', 'Rounding down here could leave lo = mid forever when hi = lo + 1.', 'The midpoint for a search that moves lo to mid.'),
      N(11, 'Checks whether position mid still holds value.', 'Copies are adjacent and value never appears again later, so a match means the block reaches at least mid.', 'Compares one read with value.', 'Comparing with a "greater than" rule would need sorted data, which this is not.', 'A yes/no test that is true then false along the window.'),
      N(12, 'Moves lo up to mid.', 'The block reaches mid, so its end is at mid or later.', 'Keeps lo inside the block.', 'Moving to mid + 1 could step out of the block.', 'Narrowing towards the last true position.'),
      N(14, 'Moves hi down to mid - 1.', 'mid holds a different value, so the block ends before mid.', 'Drops mid and everything after it.', 'Nothing simpler.', 'Discarding the false half.'),
      N(17, 'Counts the block just measured.', 'lo is its last position.', 'blocks goes up by one.', 'Nothing simpler.', 'Counting a consumed item.'),
      N(18, 'Jumps start to the position after the block.', 'That position, if any, begins the next block.', 'lo + 1, one past the block\'s last position.', 'Stepping one position at a time is the brute force.', 'Skipping a whole run at once.'),
      N(20, 'Returns the number of blocks.', 'start has passed the end of the list.', 'blocks holds the count.', 'Nothing else is needed.', 'The end of a block-by-block walk.'),
    ],
    complexity: { time: 'O(k log n)', space: 'O(1)', reason: 'Each of the k blocks costs one binary search of at most log n reads over the remaining positions; only a few indices are stored. With few blocks this is tiny next to n.' },
  },
  teaching: {
    statement: 'A very long list is given in which every copy of a value sits next to the other copies, so each distinct value forms one unbroken stretch, a block. The list is too big to read in full: you may only ask for its length and for the value at one position at a time. Count the blocks.',
    inputFormat: 'nums: the list, with all copies of each value adjacent (read as at(i) and size() in the original).',
    outputFormat: 'One number: how many blocks there are.',
    intuition: 'Inside one block, "same value as the block\'s first position" is true; after it, the value never appears again, so the test is false for the rest of the list. That true-then-false shape is exactly what binary search finds the edge of.',
    bruteForce: 'Read every position and count changes of value: O(n), hopeless for 10¹⁵ values.',
    optimal: 'From each block\'s first position, binary search for its last position and jump past it: O(k log n) reads for k blocks.',
    edgeCases: ['A single value is one block.', 'All values equal: one block, found with a single search.', 'All values different: every block has length 1.', 'Values up to 10⁹ and lengths up to 10¹⁵ need 64-bit indices in typed languages; mid = lo + (hi - lo + 1) / 2 avoids overflow.'],
    mistakes: ['Rounding mid down while moving lo to mid, which loops forever on a two-element window.', 'Comparing with "less than / greater than" as if the list were sorted: it is not.', 'Reading every value, which the size of the input rules out.'],
    hints: ['Starting at a block\'s first position, what does "same value as here" look like across the rest of the list?', 'How do you find the last position where a true-then-false test is still true?'],
    interview: 'Note that the list is not sorted, only grouped, and that the grouping is what makes "equal to the start" monotone. Mention overflow-safe midpoints and galloping (doubling steps) as an improvement for short blocks.',
  },
  examples: [
    { name: 'Mixed block sizes', raw: { nums: '4, 4, 7, 7, 7, 1, 9, 9' }, why: 'Four blocks of sizes 2, 3, 1 and 2; values are not sorted, only grouped.' },
    { name: 'One long block', raw: { nums: '6, 6, 6, 6, 6' }, why: 'A single search covers the whole list.' },
    { name: 'Every value different', raw: { nums: '3, 8, 2, 5' }, why: 'Each block has length 1, so each search immediately shrinks to its start.' },
    { name: 'Smallest list', raw: { nums: '1000000000' }, why: 'One value, the largest allowed: one block and no search step at all.' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, 6);
    const pool = [1, 2, 3, 5, 7, 8, 11, 13, 40, 99, 1000000000];
    for (let j = pool.length - 1; j > 0; j--) {
      const t = randInt(rand, 0, j);
      const a = pool[j] ?? 1;
      pool[j] = pool[t] ?? 1;
      pool[t] = a;
    }
    const out: number[] = [];
    for (let b = 0; b < k && out.length < 12; b++) {
      const len = randInt(rand, 1, Math.min(4, 12 - out.length));
      for (let r = 0; r < len; r++) out.push(pool[b] ?? 1);
    }
    return { nums: out.join(', ') };
  },
});
