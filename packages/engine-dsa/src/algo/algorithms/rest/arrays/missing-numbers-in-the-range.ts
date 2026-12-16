import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns, in increasing order, every number from 1 to n that does not appear in nums',
  'nums',
  'A plain function is enough: the list is read and a new list of answers comes back.',
  'Spotting gaps, such as seat numbers or ticket ids that were never handed out.',
);

const asList = (o: number[]): string => `[${[...o].sort((a, b) => a - b).join(', ')}]`;

export const missingNumbersInTheRange = problem<In, number[]>({
  id: 'missing-numbers-in-the-range',
  title: 'Missing Numbers in the Range',
  source: restCredit(1187, 'Missing Numbers in the Range', [tufPage('missing-numbers-in-the-range', 'Missing Numbers in the Range')]),
  family: 'array',
  catalogueIds: ['t1187'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers, each from 1 up to how many numbers you enter, separated by commas.' }],
  limits: '1–10 numbers; with n numbers, each is from 1 to n. (The original allows up to 100,000 numbers; ten keep every mark readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_N });
    if (!a.ok) return a;
    const n = a.input.length;
    const big = a.input.find((x) => x > n);
    if (big !== undefined) return err('nums', `${S(big)} is larger than n = ${S(n)}, the number of values entered; every value must be from 1 to n.`);
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const present = new Set(nums);
    return Array.from({ length: nums.length }, (_, k) => k + 1).filter((v) => !present.has(v));
  },
  format: asList,
  pic(v, input) {
    const values = Array.isArray(v['nums']) ? (v['nums'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    if (typeof v['k'] === 'number' && v['k'] < values.length) marks['k'] = v['k'];
    if (typeof v['slot'] === 'number' && v['slot'] < values.length) marks['slot'] = v['slot'];
    return arrayViz(values, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Search the list for each number',
    idea: 'For every value v from 1 to n, read through the whole list looking for it; if it never turns up, v is missing. Simple and obviously right, but each of the n values may cost a full pass, so O(n²): too slow for 100,000 numbers.',
    watch: ['n', 'missing', 'v', 'found', 'k'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const missing = [];
  for (let v = 1; v <= n; v++) {
    let found = false;
    for (let k = 0; k < n; k++) {
      if (nums[k] === v) {
        found = true;
        break;
      }
    }
    if (!found) {
      missing.push(v);
    }
  }
  return missing;
}`,
    notes: [
      header,
      N(2, 'Stores the list length in n.', 'The range to check is 1 to n, and the inner scan also runs over n entries.', 'nums.length is read once into a short name.', 'Repeating nums.length everywhere works but reads worse.', 'Naming a size that several lines use.'),
      N(3, 'Starts an empty list for the missing values.', 'Answers are collected here as they are confirmed.', 'Values are pushed in increasing order, so no sort is needed later.', 'Counting only would lose which values are missing.', 'Collecting results during a search.'),
      N(4, 'Takes each value v from 1 to n in turn.', 'Every value in the range must be checked for presence.', 'v starts at 1 and stops after n, matching the range exactly.', 'Starting at 0 would test a value that can never appear.', 'Looping over the answer space instead of the input.'),
      N(5, 'Resets found to false for this value.', 'v is assumed absent until the scan proves otherwise.', 'A fresh flag for each value, set inside the outer loop.', 'Using nums.includes(v) hides this scan inside a library call.', 'A presence flag for a linear search.'),
      N(6, 'Reads each position k of the list.', 'v could be anywhere, since the list is not sorted.', 'k runs from 0 to n - 1.', 'Sorting first would allow binary search, at O(n log n) total.', 'The inner pass of a linear search.'),
      N(7, 'Tests whether the entry at k equals v.', 'One match is enough to prove v is present.', 'A plain equality between two whole numbers.', 'Counting all matches would do extra work for nothing.', 'The comparison inside a linear search.'),
      N(8, 'Marks v as found.', 'The value appears at least once, so it is not missing.', 'found becomes true and the scan can stop.', 'Pushing to a "present" list would only add memory.', 'Recording the result of a successful search.'),
      N(9, 'Stops scanning for this value.', 'Further matches would not change the answer for v.', 'break leaves only the inner loop; the outer loop continues.', 'Letting the scan finish is correct but slower.', 'Early exit from a search once it has succeeded.'),
      N(12, 'Checks whether v was never seen.', 'A value with no match in the list is exactly a missing number.', '!found is true only when the scan finished without a match.', 'Checking found === false is the same test, written longer.', 'Acting on the result of a search.'),
      N(13, 'Adds v to the missing list.', 'v is in the range 1..n but not in the list.', 'push appends at the end, keeping increasing order.', 'Inserting at the front would reverse the order.', 'Collecting a confirmed answer.'),
      N(16, 'Returns the missing values.', 'Every value from 1 to n has been checked.', 'The list is empty when nothing is missing.', 'Returning null for "nothing missing" would force callers to special-case it.', 'The end of a check-every-value search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n values may scan all n entries; apart from the answer list only a flag and two counters are kept.' },
  },
  better: {
    name: 'A table of seen values',
    idea: 'Make a table seen[0..n] of false, mark seen[x] = true for every x in the list, then every v in 1..n still false is missing. Two passes, O(n) time, but an extra table of n + 1 flags.',
    watch: ['n', 'seen', 'x', 'missing', 'v'],
    pic(v, input) {
      const seen = Array.isArray(v['seen']) ? (v['seen'] as boolean[]) : [];
      if (seen.length === 0) return arrayViz(input.nums);
      const marks: Record<string, number> = {};
      if (typeof v['x'] === 'number' && v['v'] === undefined) marks['x'] = v['x'];
      if (typeof v['v'] === 'number' && v['v'] < seen.length) marks['v'] = v['v'];
      return arrayViz(seen.map((b) => (b ? 1 : 0)), { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ nums }) {
  const n = nums.length;
  const seen = new Array(n + 1).fill(false);
  for (const x of nums) {
    seen[x] = true;
  }
  const missing = [];
  for (let v = 1; v <= n; v++) {
    if (!seen[v]) {
      missing.push(v);
    }
  }
  return missing;
}`,
    notes: [
      header,
      N(2, 'Stores the list length in n.', 'The table size and the range to check both depend on n.', 'nums.length is read once into a short name.', 'Repeating nums.length everywhere works but reads worse.', 'Naming a size that several lines use.'),
      N(3, 'Makes a table seen of n + 1 false flags.', 'seen[v] will say whether value v appears; index 0 is simply unused.', 'n + 1 slots so that seen[n] exists without shifting indices.', 'A Set would also work, with hashing instead of direct indexing.', 'A direct-address table when values are small and bounded.'),
      N(4, 'Reads each value x of the list once.', 'Every value present must be marked in the table.', 'A for...of loop gives the values without indices.', 'An index loop works equally well here.', 'One pass to record what is present.'),
      N(5, 'Marks x as seen.', 'Later, any value still unmarked is missing.', 'x is between 1 and n, so seen[x] is always inside the table.', 'Counting with seen[x]++ would also find duplicates.', 'Recording membership in a lookup table.'),
      N(7, 'Starts an empty list for the missing values.', 'Answers are collected here during the second pass.', 'Values are pushed in increasing order.', 'Counting only would lose which values are missing.', 'Collecting results during a scan.'),
      N(8, 'Takes each value v from 1 to n in turn.', 'Each value in the range is checked once against the table.', 'v starts at 1 and stops after n.', 'Starting at 0 would report the unused slot as missing.', 'Looping over the answer space.'),
      N(9, 'Checks whether v was never marked.', 'An unmarked value never appeared in the list.', 'One table lookup, constant time.', 'Scanning the list again here would bring back O(n²).', 'Answering membership with a table lookup.'),
      N(10, 'Adds v to the missing list.', 'v is in the range but not in the list.', 'push appends, keeping increasing order.', 'Inserting at the front would reverse the order.', 'Collecting a confirmed answer.'),
      N(13, 'Returns the missing values.', 'Every value from 1 to n has been checked against the table.', 'The list is empty when nothing is missing.', 'Returning the table itself would leave the caller to do the work.', 'The end of a mark-then-scan pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass marks the table and one pass reads it; the table holds n + 1 flags.' },
  },
  optimal: {
    name: 'Mark presence with signs, in place',
    idea: 'Every value x points at slot x - 1 of the list itself. Make that slot negative to say "x is present" (the absolute value keeps the original number readable). Afterwards, any slot k that is still positive means k + 1 never appeared. O(n) time and no extra table, at the cost of changing the input list.',
    watch: ['n', 'k', 'slot', 'nums', 'missing'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  for (let k = 0; k < n; k++) {
    const slot = Math.abs(nums[k]) - 1;
    if (nums[slot] > 0) {
      nums[slot] = -nums[slot];
    }
  }
  const missing = [];
  for (let k = 0; k < n; k++) {
    if (nums[k] > 0) {
      missing.push(k + 1);
    }
  }
  return missing;
}`,
    notes: [
      N(1, 'Declares solve, which lists every number from 1 to n missing from nums, using nums itself as the table.', 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured into nums, and this version changes nums in place (the playground passes it a copy).', 'Changing the input saves memory; if the caller needs the list intact, copy it or undo the signs at the end.', 'Memory-tight presence checks when values are 1..n and the input may be changed.'),
      N(2, 'Stores the list length in n.', 'Both passes run over the n slots of the list.', 'nums.length is read once into a short name.', 'Repeating nums.length everywhere works but reads worse.', 'Naming a size that several lines use.'),
      N(3, 'Visits each position k for the marking pass.', 'Every value in the list must leave its mark.', 'k runs from 0 to n - 1.', 'A for...of loop would also work, reading values instead of positions.', 'The first of two passes over the list.'),
      N(4, 'Works out which slot the value at k points to.', 'Value x is recorded in slot x - 1, so values 1..n map to slots 0..n - 1.', 'Math.abs undoes any sign an earlier step may have put on this entry.', 'Reading nums[k] without abs would give a negative, invalid slot.', 'Using values as indices into the same array.'),
      N(5, 'Checks whether that slot is still unmarked.', 'A duplicate value must not flip the sign back to positive.', 'A positive entry means no value has pointed here yet.', 'Writing -Math.abs(nums[slot]) unconditionally also works without the check.', 'Guarding an in-place mark against duplicates.'),
      N(6, 'Marks the slot by making it negative.', 'The minus sign now means "value slot + 1 is present".', 'The number keeps its size, so its own value can still be read with Math.abs.', 'Adding n to the slot is another in-place marking trick.', 'Storing an extra bit of information in a value\'s sign.'),
      N(9, 'Starts an empty list for the missing values.', 'Answers are collected during the second pass.', 'Slots are read in order, so values come out increasing.', 'Counting only would lose which values are missing.', 'Collecting results during a scan.'),
      N(10, 'Visits each slot k for the reading pass.', 'Each slot answers whether k + 1 appeared.', 'k runs from 0 to n - 1 again.', 'Merging both passes into one would read slots before they are final.', 'The second of two passes over the list.'),
      N(11, 'Checks whether slot k was never marked.', 'A positive slot means no value pointed to it, so k + 1 is absent.', 'All inputs are at least 1, so an unmarked slot is always positive.', 'Testing nums[k] !== -Math.abs(nums[k]) is the same idea, written worse.', 'Reading back an in-place mark.'),
      N(12, 'Adds k + 1 to the missing list.', 'Slot k stands for value k + 1.', 'push appends, keeping increasing order.', 'Pushing k would be off by one.', 'Turning a slot index back into a value.'),
      N(15, 'Returns the missing values.', 'Every slot has been read once.', 'The list is empty when every value from 1 to n appeared.', 'Restoring the signs first would be polite if the caller reuses nums.', 'The end of a mark-then-read pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes over the list; apart from the answer list only a few counters are kept, because the marks live in the input itself.' },
  },
  teaching: {
    statement: 'You are given a list of n whole numbers, each somewhere from 1 to n. Some values may repeat, which means others are absent. Return all the values from 1 to n that do not appear in the list, in increasing order. If every value appears, return an empty list.',
    inputFormat: 'nums: a list of n whole numbers, each from 1 to n.',
    outputFormat: 'A list of the missing values in increasing order, for example [2, 4], or [] when nothing is missing.',
    intuition: 'The values and the positions share the same range: value x can be tied to slot x - 1. If each present value leaves a mark on its slot, the unmarked slots name the missing values. The mark can be a separate table, or a minus sign stored in the list itself.',
    bruteForce: 'For each v in 1..n, scan the list for v: O(n²) time, O(1) extra memory.',
    optimal: 'Flip the sign of slot x - 1 for each value x, then collect k + 1 for each slot k still positive: O(n) time, O(1) extra memory. A boolean table is the O(n)-memory middle step.',
    edgeCases: ['n = 1 → the only possible value is 1, so nothing is missing.', 'No repeats → every value appears and the answer is [].', 'All values equal → every other value from 1 to n is missing.', 'With 100,000 numbers the O(n²) search is far too slow.'],
    mistakes: ['Forgetting Math.abs when reading a value that was already made negative.', 'Flipping a sign twice for a repeated value, which unmarks it.', 'Reporting k instead of k + 1 for an unmarked slot.'],
    hints: ['Values run from 1 to n and positions run from 0 to n - 1. How could a value point at a position?', 'How can a slot hold a "seen" flag and still keep its own number?'],
    interview: 'Ask whether the input may be changed. Give the O(n²) scan, then the boolean table, then the sign-marking trick for O(1) extra memory, and mention restoring the signs if the caller needs the list back.',
  },
  examples: [
    { name: 'Two gaps', raw: { nums: '3, 1, 3, 5, 1' }, why: '3 and 1 repeat, so 2 and 4 are missing; the repeats also show the duplicate guard at work.' },
    { name: 'Single value', raw: { nums: '1' }, why: 'The smallest input: n = 1 and 1 is present, so the answer is [].' },
    { name: 'One repeated value', raw: { nums: '2, 2' }, why: 'Only 2 appears, so 1 is missing.' },
    { name: 'Nothing missing', raw: { nums: '4, 1, 3, 2' }, why: 'A shuffled 1..4: every slot gets marked and the answer is [].' },
    { name: 'All the same', raw: { nums: '5, 5, 5, 5, 5' }, why: 'Only 5 appears, so 1, 2, 3 and 4 are all missing.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, n));
    return { nums: nums.join(', ') };
  },
});
