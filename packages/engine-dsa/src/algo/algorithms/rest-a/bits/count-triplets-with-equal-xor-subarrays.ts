import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns how many triplets (i, j, k) split a stretch of arr into two halves with equal XOR',
  'arr',
  'A plain function is enough; the counting needs no object of its own.',
  'Any question that compares the XOR of two touching pieces of an array.',
);

function xorOf(arr: ReadonlyArray<number>, from: number, to: number): number {
  let r = 0;
  for (let p = from; p <= to; p++) r ^= arr[p] ?? 0;
  return r;
}

export const countTripletsWithEqualXorSubarrays = problem<In, number>({
  id: 'count-triplets-with-equal-xor-subarrays',
  title: 'Count Triplets With Equal XOR Subarrays',
  source: restCredit(1238, 'Count Triplets With Equal XOR Subarrays', [
    tufPage('count-triplets-with-equal-xor-subarrays', 'Count Triplets With Equal XOR Subarrays'),
  ]),
  family: 'bits',
  catalogueIds: ['t1238'],
  fields: [{ name: 'arr', label: 'Numbers', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 8 of them.' }],
  limits: '1–8 numbers, each 1–100. (The original allows up to 300 numbers up to 10^8; eight keeps every triplet visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 8, lo: 1, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    let total = 0;
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        for (let k = j; k < arr.length; k++) {
          if (xorOf(arr, i, j - 1) === xorOf(arr, j, k)) total++;
        }
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'k']) {
      const x = v[name];
      if (typeof x === 'number' && x < input.arr.length) marks[name] = x;
    }
    return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every triplet',
    idea: 'Fix the left end i, grow the left half one element at a time with j, and for each j grow the right half with k, comparing the two running XOR values. Three nested loops make about n³/6 comparisons.',
    watch: ['n', 'count', 'i', 'a', 'j', 'b', 'k'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    let a = 0;
    for (let j = i + 1; j < n; j++) {
      a = a ^ arr[j - 1];
      let b = 0;
      for (let k = j; k < n; k++) {
        b = b ^ arr[k];
        if (a === b) {
          count++;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the array in n.', 'Every loop bound below uses it, so it is read once here.', 'arr.length is copied into a constant.', 'Writing arr.length in each loop works the same way.', 'Short names for loop bounds in nested loops.'),
      N(3, 'Starts the triplet count at zero.', 'Nothing has been counted before any triplet is tried.', 'A let variable, increased once per matching triplet.', 'Collecting the triplets in a list would cost memory for no gain.', 'Counting how many candidates pass a test.'),
      N(4, 'Picks the left end i of the first half.', 'Every index can start the first half, so all are tried.', 'i runs from 0 to the last index.', 'Starting at 1 would miss every triplet that begins at index 0.', 'The outer loop of an exhaustive triple search.'),
      N(5, 'Resets the left-half XOR a to zero for this i.', 'Zero is the neutral value of XOR, so a starts empty.', 'A fresh let inside the loop, so each i begins clean.', 'Recomputing the XOR from scratch for each j would add a fourth loop.', 'Starting a running fold for a new starting point.'),
      N(6, 'Picks j, the first index of the second half.', 'j must be after i so the first half holds at least one element.', 'j runs from i + 1 to the last index.', 'Letting j equal i would make the first half empty, which the rules forbid.', 'Choosing a split point inside a range.'),
      N(7, 'Adds arr[j - 1] into the left-half XOR a.', 'Moving j one step right makes the first half one element longer.', 'XOR with the newly included element; earlier work is reused.', 'Recomputing a over i..j - 1 each time repeats work already done.', 'Growing a running XOR one element at a time.'),
      N(8, 'Resets the right-half XOR b to zero for this j.', 'The second half starts at j, so its XOR is rebuilt for each split.', 'A fresh let set to the neutral value of XOR.', 'Keeping b from the last j would mix in elements from the wrong half.', 'Starting a fold for the second piece.'),
      N(9, 'Picks k, the last index of the second half.', 'k may equal j, so the second half can be a single element.', 'k runs from j to the last index.', 'Starting k at j + 1 would wrongly skip one-element right halves.', 'Choosing where the right piece ends.'),
      N(10, 'Adds arr[k] into the right-half XOR b.', 'The second half now ends at k, one element longer than before.', 'XOR with the element just included.', 'Building b with a reduce for each k costs a loop per triplet.', 'Growing a running XOR for the right piece.'),
      N(11, 'Checks whether the two halves have equal XOR.', 'That equality is exactly what makes (i, j, k) a valid triplet.', 'A strict comparison of the two running values.', 'Testing a ^ b === 0 says the same thing in another form.', 'The test inside any exhaustive count.'),
      N(12, 'Counts this triplet.', 'The halves matched, so (i, j, k) is one of the answers.', 'The count grows by one.', 'Pushing the triplet to a list would let it be printed too.', 'Tallying a success.'),
      N(17, 'Returns how many triplets matched.', 'Every (i, j, k) with i < j <= k has been tried.', 'count holds the total of all matches.', 'Returning the list of triplets answers a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n^3)', space: 'O(1)', reason: 'Three nested loops over i, j and k try about n³/6 triplets; only a few numbers are kept.' },
  },
  better: {
    name: 'Find stretches whose XOR is zero',
    idea: 'a equals b exactly when a XOR b is zero, that is when the whole stretch i..k has XOR zero. Such a stretch can be split anywhere after i, giving k - i triplets. Two loops find every zero stretch.',
    watch: ['n', 'count', 'i', 'x', 'k'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    let x = arr[i];
    for (let k = i + 1; k < n; k++) {
      x = x ^ arr[k];
      if (x === 0) {
        count += k - i;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the array in n.', 'Both loops below are bounded by it.', 'arr.length is copied into a constant.', 'Reading arr.length in each loop is equally correct.', 'Naming a bound used more than once.'),
      N(3, 'Starts the triplet count at zero.', 'No stretch has been examined yet.', 'A let variable that grows by k - i per zero stretch.', 'Counting with a list would waste memory.', 'Accumulating a total from many pieces.'),
      N(4, 'Picks i, where the stretch starts.', 'Every index can begin a zero-XOR stretch.', 'i runs over every index.', 'The prefix-XOR map in the optimal version avoids this outer loop.', 'The outer loop of an all-subarrays scan.'),
      N(5, 'Starts the stretch XOR x with arr[i].', 'The stretch i..i holds just one element so far.', 'x is set to that element directly.', 'Starting x at 0 and looping k from i also works with one more pass.', 'Seeding a running fold with its first element.'),
      N(6, 'Extends the stretch to end at k.', 'A stretch needs at least two elements so both halves are non-empty.', 'k runs from i + 1 to the last index.', 'Starting k at i would count one-element stretches, which never have XOR 0 here.', 'Growing a subarray to the right.'),
      N(7, 'Folds arr[k] into the stretch XOR x.', 'x must always be the XOR of arr[i..k].', 'XOR with the newly included element.', 'Recomputing from i each time would add a third loop.', 'A running XOR over a growing window.'),
      N(8, 'Checks whether the stretch i..k has XOR zero.', 'Only then do its two halves have equal XOR, wherever the split is.', 'One comparison with zero.', 'Comparing two separate halves is what the brute force did.', 'Turning "two equal parts" into "one part equals zero".'),
      N(9, 'Adds k - i triplets for this stretch.', 'The split j can be any of i + 1 .. k, which is k - i choices, all valid.', 'count grows by the number of split points.', 'Looping over j to add one each time gives the same total more slowly.', 'Counting a whole family of answers at once.'),
      N(13, 'Returns the total number of triplets.', 'Every stretch has been checked and its splits counted.', 'count is returned as it stands.', 'Nothing else is needed for the answer.', 'The end of a pair-of-ends scan.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(1)', reason: 'Two nested loops visit every stretch i..k once; each step is one XOR and one test.' },
  },
  optimal: {
    name: 'Prefix XOR with a count-and-index-sum map',
    idea: 'Let x be the XOR of the first t elements. A stretch has XOR zero exactly when two prefixes are equal. For prefix t, every earlier equal prefix s gives a stretch worth t - s - 1 triplets, so keep, per prefix value, how often it was seen and the sum of the positions where it was seen.',
    watch: ['cnt', 'sum', 'x', 'total', 't', 'c', 's'],
    pic(v, input) {
      const cnt = v['cnt'];
      const sum = v['sum'];
      const rows: Array<readonly [string, string]> = [];
      if (cnt instanceof Map && sum instanceof Map) {
        for (const [key, c] of cnt) rows.push([S(key), `seen ${S(c)}, positions add to ${S(sum.get(key))}`]);
      }
      const t = v['t'];
      const i = typeof t === 'number' && t >= 1 && t <= input.arr.length ? t - 1 : null;
      return hashViz(input.arr, rows, i, typeof v['x'] === 'number' ? S(v['x']) : null, typeof v['c'] === 'number' ? v['c'] > 0 : null);
    },
    listing: `function solve({ arr }) {
  const cnt = new Map();
  const sum = new Map();
  cnt.set(0, 1);
  sum.set(0, 0);
  let x = 0;
  let total = 0;
  for (let t = 1; t <= arr.length; t++) {
    x = x ^ arr[t - 1];
    const c = cnt.get(x) ?? 0;
    const s = sum.get(x) ?? 0;
    total += c * (t - 1) - s;
    cnt.set(x, c + 1);
    sum.set(x, s + t);
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates cnt: how many prefixes so far had each XOR value.', 'Equal prefix values mark zero-XOR stretches, so their number matters.', 'A Map from prefix XOR to a count.', 'An array indexed by XOR value would need room for every value up to the maximum.', 'Counting earlier matches of a running value.'),
      N(3, 'Creates sum: the total of the positions where each value was seen.', 'Each match is worth t - s - 1, which needs the positions s, not just their number.', 'A Map from prefix XOR to the sum of positions.', 'Storing every position in a list would make each step loop over that list.', 'Summing distances to many earlier points at once.'),
      N(4, 'Records the empty prefix: value 0 seen once.', 'A stretch that starts at index 0 matches the empty prefix at position 0.', 'cnt gets key 0 with count 1.', 'Leaving it out would miss every stretch starting at the first element.', 'Seeding a prefix map with the empty prefix.'),
      N(5, 'Records that the empty prefix sits at position 0.', 'Its position is part of the distance sum for later matches.', 'sum gets key 0 with value 0.', 'It adds nothing numerically, but keeps both maps in step.', 'Seeding the companion map of a prefix count.'),
      N(6, 'Starts the running prefix XOR x at zero.', 'The XOR of no elements is zero.', 'A let that will absorb one element per pass.', 'A whole prefix array would work but takes O(n) memory.', 'A running prefix value instead of a stored array.'),
      N(7, 'Starts the answer total at zero.', 'No prefix has been matched yet.', 'A let that grows by each prefix\'s contribution.', 'A count per stretch is not needed; only the total is asked.', 'Accumulating a sum of contributions.'),
      N(8, 'Moves to prefix length t, from 1 to n.', 'Each prefix end may close zero-XOR stretches with earlier prefixes.', 't counts elements included, so arr[t - 1] is the new one.', 'Indexing by element instead of prefix length shifts every formula by one.', 'Scanning prefixes left to right.'),
      N(9, 'Folds the new element into the prefix XOR x.', 'x must equal the XOR of the first t elements.', 'XOR with arr[t - 1].', 'Recomputing the prefix from scratch would cost O(n) per step.', 'Maintaining a running prefix.'),
      N(10, 'Looks up c: how many earlier prefixes had this same value.', 'Each of them closes a zero-XOR stretch ending at element t - 1.', 'cnt.get, with 0 when the value is new.', 'A has() check plus get() does the same in two calls.', 'Counting matches with a frequency map.'),
      N(11, 'Looks up s: the sum of those earlier positions.', 'Together with c it gives the total of t - pos - 1 without a loop.', 'sum.get, with 0 when the value is new.', 'Looping over stored positions would bring back quadratic time.', 'Turning a sum of differences into count and total.'),
      N(12, 'Adds all those stretches\' triplets to total.', 'The sum of (t - pos - 1) over c positions equals c times (t - 1) minus s.', 'One multiplication and one subtraction.', 'Adding each match separately needs the list of positions.', 'Summing distances to earlier equal values in O(1).'),
      N(13, 'Counts this prefix value once more in cnt.', 'Later prefixes with the same value will pair with this one too.', 'cnt gets c + 1 for key x.', 'Updating before the lookup would pair the prefix with itself.', 'Updating a frequency map after using it.'),
      N(14, 'Adds this position t to the sum for value x.', 'Later matches need this position in their distance sum.', 'sum gets s + t for key x.', 'Forgetting it makes later contributions too large.', 'Keeping the companion map in step with the counts.'),
      N(16, 'Returns the total number of triplets.', 'Every pair of equal prefixes has been counted with its split points.', 'total is returned as it stands.', 'No further pass over the array is needed.', 'The end of a prefix-map count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over the array with constant-time map work per element; the maps hold at most n + 1 prefix values.' },
  },
  teaching: {
    statement: 'You are given a list of positive whole numbers arr. Count the triplets of positions (i, j, k) with i < j <= k such that the XOR of arr[i..j - 1] equals the XOR of arr[j..k]. The second piece may be a single element (j = k). Return how many such triplets exist.',
    inputFormat: 'arr: a list of positive whole numbers.',
    outputFormat: 'One number: how many triplets (i, j, k) qualify.',
    intuition: 'Two values are equal exactly when their XOR is zero. So the two touching pieces match exactly when the whole stretch i..k has XOR zero, and then every split point j inside it works. Counting zero-XOR stretches, each weighted by its number of split points, gives the answer; equal prefix XOR values find those stretches.',
    bruteForce: 'Try every (i, j, k) with running XOR values for both halves: O(n³) time, O(1) memory. A middle step checks every stretch i..k for XOR zero and adds k - i: O(n²).',
    optimal: 'One pass with prefix XOR x and a map from each prefix value to how often it appeared and the sum of the positions where it appeared: O(n) time, O(n) memory.',
    edgeCases: ['A single number → no split is possible, the answer is 0.', 'Two equal numbers → exactly one triplet (i = 0, j = 1, k = 1).', 'Three numbers whose XOR is zero, such as 1, 2, 3 → both split points count, giving 2.', 'No stretch with XOR zero → 0.'],
    mistakes: ['Forcing j < k, which drops every triplet whose second piece is one element.', 'Forgetting the empty prefix (value 0 at position 0), which misses stretches starting at index 0.', 'Adding 1 per zero stretch instead of k - i, the number of places it can be split.'],
    hints: ['When is a equal to b in terms of a XOR b?', 'If the whole stretch i..k has XOR zero, which split points j work?', 'Two prefixes with equal XOR mean what about the elements between them?'],
    interview: 'State the key fact first: a = b exactly when a XOR b = 0, so the problem becomes counting zero-XOR stretches with their lengths. Give the O(n²) stretch scan, then the O(n) prefix map that stores both a count and an index sum.',
  },
  examples: [
    { name: 'Two equal numbers', raw: { arr: '9, 9' }, why: 'The only stretch 9, 9 has XOR zero and one split point, so one triplet.' },
    { name: 'A zero stretch of three', raw: { arr: '1, 2, 3' }, why: '1 ^ 2 ^ 3 = 0, so the stretch can be split after the 1 or after the 2: two triplets.' },
    { name: 'Single number', raw: { arr: '42' }, why: 'The smallest input: no split exists, the answer is 0.' },
    { name: 'Several overlapping stretches', raw: { arr: '4, 6, 2, 5, 5, 3' }, why: 'Stretches 4, 6, 2 and 5, 5 and others overlap; the prefix map must find all of them and weight each by its splits.' },
    { name: 'No match at all', raw: { arr: '1, 2, 4, 8' }, why: 'All prefix XOR values differ, so nothing is counted: 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.7 ? 7 : 100;
    return { arr: Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', ') };
  },
});
