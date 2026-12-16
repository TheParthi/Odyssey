import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Binary search, logic building (Odyssey Sheet positions 133–134): the floor and ceil of a value
 * in a sorted list, and the first and last positions of a value that may repeat. Both brute
 * versions scan the list once; both optimal versions halve a window and remember the best
 * candidate seen so far.
 */

const S = String;
type Out = number[];
type Vars = Array<[string, unknown]>;

/** A non-decreasing list of whole numbers. */
function sortedList(raw: string | undefined, field: string, opts: { min: number; max: number; lo: number; hi: number }): Parsed<number[]> {
  const r = intList(raw, field, opts);
  if (!r.ok) return r;
  const bad = r.input.findIndex((v, i) => i > 0 && v < (r.input[i - 1] ?? v));
  if (bad > 0) {
    return err(field, `The list must be sorted (non-decreasing); ${S(r.input[bad - 1])} is followed by ${S(r.input[bad])}. Binary search on an unsorted list gives confident wrong answers, so it is not run.`);
  }
  return r;
}

/** Only the marks that point at a real cell. */
function marksIn(n: number, m: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(m)) if (v >= 0 && v < n) out[k] = v;
  return out;
}

const pair = (o: Out) => `[${S(o[0])}, ${S(o[1])}]`;

// ─────────────────────────────────────────────────────────────────────────────
// 133. Floor and ceil in a sorted array
// ─────────────────────────────────────────────────────────────────────────────

export interface FloorCeilIn {
  readonly nums: number[];
  readonly x: number;
}

const floorCeilListing = `function solve({ nums, x }) {
  let floor = -1;
  let ceil = -1;
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === x) {
      return [x, x];
    }
    if (nums[mid] < x) {
      floor = nums[mid];
      lo = mid + 1;
    } else {
      ceil = nums[mid];
      hi = mid - 1;
    }
  }
  return [floor, ceil];
}`;

const floorCeilBrute: Approach<FloorCeilIn, Out> = {
  key: 'brute',
  name: 'Scan every value once',
  idea: 'Read the list from left to right: every value at most x becomes the floor so far, and the first value at least x becomes the ceil. Correct and simple, but it reads all n values even though the list is sorted.',
  listing: `function solve({ nums, x }) {
  let floor = -1;
  let ceil = -1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] <= x) {
      floor = nums[i];
    }
    if (nums[i] >= x && ceil === -1) {
      ceil = nums[i];
    }
  }
  return [floor, ceil];
}`,
  syntaxLines: [7, 10, 11, 13],
  notes: [
    N(1, 'Declares solve over the sorted list and the number x.', 'The playground and the tests call solve with the parsed list and x.', 'The list is only read, from left to right.', 'This version reads every value; the optimal one reads about log n of them.', 'A first, obviously correct answer to check a faster one against.'),
    N(2, 'Starts the floor at -1, meaning "none seen yet".', 'If nothing is at or below x, -1 is the expected floor.', 'All values are positive, so -1 cannot be a real value.', 'null would also mark "none", but the output format uses -1.', 'Sentinel values for answers that may not exist.'),
    N(3, 'Starts the ceil at -1, meaning "none seen yet".', 'If nothing is at or above x, -1 is the expected ceil.', 'The same sentinel also tells line 8 that no ceil has been taken yet.', 'A separate boolean flag would work too, at the cost of one more variable.', 'Sentinel values that double as a "not set yet" flag.'),
    N(4, 'Reads every index from left to right.', 'Values grow from left to right, so the reading order decides which candidate wins.', 'i runs from 0 up to the last index, one step at a time.', 'A for...of loop would read the same values in the same order.', 'Single scans over sorted data.'),
    N(5, 'Asks whether the value is at most x.', 'Every value at most x is a floor candidate.', '<= lets a value equal to x be its own floor.', 'Using < would miss x itself when it is in the list.', 'Filtering values on one side of a threshold.'),
    N(6, 'Takes the value as the floor so far.', 'The list is sorted, so the latest value at most x is the largest one.', 'Each new candidate overwrites the previous, smaller one.', 'Comparing with Math.max is unnecessary because the values only grow.', 'Keeping the last item that passes a test.'),
    N(8, 'Asks whether the value is at least x and no ceil is set yet.', 'The first value at or above x is the smallest such value.', 'ceil === -1 means nothing has been taken yet; all real values are positive.', 'Stopping the loop at the first value above x would save reads; this version keeps the scan plain.', 'Keeping the first item that passes a test.'),
    N(9, 'Takes the value as the ceil.', 'It is the first value at or above x, so no smaller one exists.', 'A plain assignment; the condition on line 8 stops later overwrites.', 'Comparing with Math.min each time gives the same result with more work.', 'Taking the first item that passes a test.'),
    N(12, 'Returns the floor and the ceil, in that order.', 'Every value has been read, so both answers are final.', 'A new array, floor first and ceil second.', 'Either may still be -1 when x lies beyond one end of the list.', 'The end of a full scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the list reading each value once; only the two running answers and i are stored.' },
  run({ nums, x }, t: Tracer) {
    let floor = -1;
    let ceil = -1;
    t.emit('floor', 2, 'floor = -1: no value at or below x has been seen yet.', arrayViz(nums), [['floor', floor]]);
    t.emit('ceil', 3, 'ceil = -1: no value at or above x has been seen yet.', arrayViz(nums), [['floor', floor], ['ceil', ceil]]);
    for (let i = 0; i < nums.length; i++) {
      const v = nums[i] ?? 0;
      const pic = (): Viz => arrayViz(nums, { marks: { i }, highlight: [i] });
      const vars = (): Vars => [['i', i], ['floor', floor], ['ceil', ceil]];
      t.emit('visit', 4, `i = ${S(i)}: look at nums[${S(i)}] = ${S(v)}.`, pic(), vars());
      const low = v <= x;
      t.emit('test-floor', 5, low ? `${S(v)} ≤ ${S(x)}: it can be the floor.` : `${S(v)} > ${S(x)}: too big to be the floor.`, pic(), vars());
      if (low) {
        floor = v;
        t.emit('set-floor', 6, `floor = ${S(v)}: the largest value at most ${S(x)} so far.`, pic(), vars());
      }
      const high = v >= x && ceil === -1;
      t.emit(
        'test-ceil',
        8,
        v < x ? `${S(v)} < ${S(x)}: too small to be the ceil.` : ceil === -1 ? `${S(v)} ≥ ${S(x)} and no ceil yet: it is the first value at or above x.` : `A ceil (${S(ceil)}) is already set; later values can only be larger.`,
        pic(),
        vars(),
      );
      if (high) {
        ceil = v;
        t.emit('set-ceil', 9, `ceil = ${S(v)}: the smallest value at or above ${S(x)}.`, pic(), vars());
      }
    }
    t.emit('done', 12, `Every value read. Return [${S(floor)}, ${S(ceil)}] (floor, then ceil).`, arrayViz(nums), [['floor', floor], ['ceil', ceil]]);
    return [floor, ceil];
  },
};

export const floorCeilSorted: AlgorithmDef<FloorCeilIn, Out> = {
  id: 'floor-ceil-sorted',
  title: 'Floor and ceil in a sorted array',
  source: credit(899, 'Floor and Ceil in Sorted Array', 133, 'floor-and-ceil-in-sorted-array'),
  family: 'search-sort',
  catalogueIds: ['t0899'],
  optimalName: 'One binary search that remembers both sides',
  approaches: [floorCeilBrute],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Positive whole numbers in non-decreasing order (repeats welcome), commas between. Up to 16.' },
    { name: 'x', label: 'x', hint: 'One positive whole number; it need not be in the list.' },
  ],
  limits: '1–16 non-decreasing numbers from 1 to 999; x from 1 to 999. (The original allows up to 10^5 numbers; sixteen keeps every step visible.)',
  parse(raw) {
    const nums = sortedList(raw['nums'], 'nums', { min: 1, max: 16, lo: 1, hi: 999 });
    if (!nums.ok) return nums;
    const x = intValue(raw['x'], 'x', 1, 999);
    if (!x.ok) return x;
    return { ok: true, input: { nums: nums.input, x: x.input } };
  },
  run({ nums, x }, t) {
    const n = nums.length;
    let floor = -1;
    let ceil = -1;
    let lo = 0;
    let hi = n - 1;
    const pic = (mid?: number): Viz =>
      arrayViz(nums, {
        marks: marksIn(n, mid === undefined ? { lo, hi } : { lo, mid, hi }),
        range: lo <= hi ? [lo, hi] : null,
        highlight: mid === undefined ? [] : [mid],
      });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['floor', floor], ['ceil', ceil], ['lo', lo], ['hi', hi]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('floor', 2, 'floor = -1: no value at or below x has been found yet.', arrayViz(nums), [['floor', floor]]);
    t.emit('ceil', 3, 'ceil = -1: no value at or above x has been found yet.', arrayViz(nums), [['floor', floor], ['ceil', ceil]]);
    t.emit('lo', 4, 'lo = 0: the search window starts at the first index.', arrayViz(nums, { marks: { lo } }), [['floor', floor], ['ceil', ceil], ['lo', lo]]);
    t.emit('hi', 5, `hi = ${S(hi)}: the window ends at the last index, so every value is a candidate.`, pic(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 6, go ? `${S(hi - lo + 1)} candidate(s) left: indices ${S(lo)} to ${S(hi)}.` : `lo (${S(lo)}) has passed hi (${S(hi)}): the window is empty.`, pic(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      const v = nums[mid] ?? 0;
      t.emit('mid', 7, `mid = ${S(mid)}, where nums[mid] = ${S(v)}.`, pic(mid), vars(mid));
      t.emit('test', 8, v === x ? `${S(v)} equals x = ${S(x)}: it is both the floor and the ceil.` : `${S(v)} is not x = ${S(x)}; decide which side of x it is on.`, pic(mid), vars(mid));
      if (v === x) {
        t.emit('exact', 9, `Return [${S(x)}, ${S(x)}]: x itself is in the list.`, pic(mid), [['answer', [x, x]]]);
        return [x, x];
      }
      t.emit('side', 11, v < x ? `${S(v)} < ${S(x)}: a floor candidate; the ceil, if any, is further right.` : `${S(v)} > ${S(x)}: a ceil candidate; the floor, if any, is further left.`, pic(mid), vars(mid));
      if (v < x) {
        floor = v;
        t.emit('set-floor', 12, `floor = ${S(v)}: the largest value below x seen so far.`, pic(mid), vars(mid));
        lo = mid + 1;
        t.emit('right', 13, `lo = ${S(lo)}: everything up to index ${S(mid)} is below x and is dropped.`, pic(), vars());
      } else {
        ceil = v;
        t.emit('set-ceil', 15, `ceil = ${S(v)}: the smallest value above x seen so far.`, pic(mid), vars(mid));
        hi = mid - 1;
        t.emit('left', 16, `hi = ${S(hi)}: everything from index ${S(mid)} on is above x and is dropped.`, pic(), vars());
      }
    }
    const why = floor === -1 ? ' Nothing is at or below x, so the floor is -1.' : ceil === -1 ? ' Nothing is at or above x, so the ceil is -1.' : '';
    t.emit('done', 19, `Return [${S(floor)}, ${S(ceil)}] (floor, then ceil).${why}`, pic(), vars());
    return [floor, ceil];
  },
  oracle({ nums, x }) {
    // Independent: filter each side and take its extreme.
    const below = nums.filter((v) => v <= x);
    const above = nums.filter((v) => v >= x);
    return [below.length > 0 ? Math.max(...below) : -1, above.length > 0 ? Math.min(...above) : -1];
  },
  format: (o) => `floor ${S(o[0])}, ceil ${S(o[1])}`,
  listing: floorCeilListing,
  syntaxLines: [10, 14, 17, 18, 20],
  notes: [
    N(1, 'Declares solve over the sorted list and the number x.', 'The playground and the tests call solve with both values in one object.', 'The list is only read; the answer is a new two-value array.', 'Returning [floor, ceil] together keeps both halves of the answer in one place.', 'Snapping a value to a list of allowed values, such as price tiers or time slots.'),
    N(2, 'Starts the floor at -1, meaning "none found yet".', 'If no value is at or below x, -1 is the answer for the floor.', 'Every value in the list is positive, so -1 cannot be confused with a real value.', 'null would also work, but the expected output uses -1 for "none".', 'Sentinel values for an answer that may not exist.'),
    N(3, 'Starts the ceil at -1, meaning "none found yet".', 'If no value is at or above x, -1 is the answer for the ceil.', 'Like the floor, it is replaced only when a real candidate turns up.', 'Two separate searches (one per side) would also work, at twice the steps.', 'Sentinel values for an answer that may not exist.'),
    N(4, 'Sets the left edge of the search window to index 0.', 'At the start any index could hold the floor or the ceil.', 'The window [lo, hi] is inclusive at both ends.', 'An inclusive window pairs with the lo <= hi loop test below.', 'Every bounded binary search.'),
    N(5, 'Sets the right edge of the window to the last index.', 'The whole list is searched at first.', 'nums.length - 1 is the last valid index.', 'A half-open window ending at nums.length also works, with a lo < hi loop.', 'Every bounded binary search, together with line 4.'),
    N(6, 'Loops while the window still holds at least one index.', 'When lo passes hi, every index has been ruled in or out.', 'lo === hi still leaves one index to look at, so the test is <=.', 'Using < here would skip the last remaining index.', 'Inclusive-window binary search.'),
    N(7, 'Picks the middle index of the window.', 'Looking at the middle rules out half the window either way.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'Written this way to avoid overflow of lo + hi in fixed-width languages.', 'Every divide-in-half search.'),
    N(8, 'Checks whether the middle value is exactly x.', 'If x is in the list it is both its own floor and its own ceil.', 'Strict equality between two numbers.', 'Handling the exact hit first keeps the other two branches strict: below x, or above x.', 'Searches where an exact hit settles the answer at once.'),
    N(9, 'Returns x as both the floor and the ceil.', 'No list value can be closer to x than x itself.', 'A new array [x, x] ends the function at once.', 'Continuing the search would only confirm the same answer.', 'Early exit once the answer cannot improve.'),
    N(11, 'Asks whether the middle value is below x.', 'A value below x is a floor candidate; a value above x is a ceil candidate.', 'The equal case was handled on line 8, so this test splits the rest in two.', 'One comparison decides both which candidate to record and which half to keep.', 'Binary searches that track the best answer seen so far.'),
    N(12, 'Records the middle value as the floor so far.', 'It is below x, and any later floor candidate lies further right and is at least as large.', 'A plain assignment overwrites the older, smaller candidate.', 'Keeping only the latest candidate is enough because the search moves right after it.', 'Remembering the best value on one side of a boundary.'),
    N(13, 'Moves the left edge past the middle.', 'Everything up to mid is below x, so no better floor and no ceil is there.', 'lo = mid + 1 shrinks the window by at least one index.', 'lo = mid could stop the window from shrinking and loop forever.', 'Discarding a prefix in binary search.'),
    N(15, 'Records the middle value as the ceil so far.', 'It is above x, and any later ceil candidate lies further left and is no larger.', 'A plain assignment overwrites the older, larger candidate.', 'The mirror image of line 12, for the other side of x.', 'Remembering the best value on one side of a boundary.'),
    N(16, 'Moves the right edge before the middle.', 'Everything from mid on is above x, so no better ceil and no floor is there.', 'hi = mid - 1 shrinks the window by at least one index.', 'The mirror image of line 13; without the - 1 the loop may never end.', 'Discarding a suffix in binary search.'),
    N(19, 'Returns the floor and the ceil found by the search.', 'The window is empty, so the last candidates recorded are the closest on each side.', 'Either may still be -1 if the search never went that way.', 'Floor first and ceil second matches the expected output order.', 'The end of a search that tracks candidates.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each loop iteration halves the window [lo, hi], so about log₂ n iterations run; four numbers of state.' },
  teaching: {
    statement: 'Given a list of positive whole numbers sorted in non-decreasing order and a positive number x, report two values: the floor of x (the largest list value that is at most x) and the ceil of x (the smallest list value that is at least x). Use −1 for whichever one does not exist.',
    inputFormat: 'A non-empty sorted list of positive whole numbers (repeats allowed) and one positive number x.',
    outputFormat: 'Two values, floor first and ceil second; −1 stands for "none".',
    intuition: 'The floor and ceil sit on either side of where x would be inserted. A binary search that remembers the last value it saw below x and the last value it saw above x ends holding exactly those two.',
    bruteForce: 'Read every value: keep the last one at most x as the floor and the first one at least x as the ceil. O(n).',
    optimal: 'One binary search; every step that goes right records a floor candidate and every step that goes left records a ceil candidate. O(log n).',
    edgeCases: ['x smaller than every value → floor −1, ceil is the first value.', 'x larger than every value → floor is the last value, ceil −1.', 'x present in the list → floor and ceil are both x.', 'A one-element list still has all three cases above.'],
    mistakes: ['Returning indices instead of values: this problem asks for the values themselves.', 'Using −1 for "none" when values can be negative; it is safe here only because every value is positive.', 'Mixing up the sides: the floor is at most x, the ceil is at least x.'],
    hints: ['If nums[mid] is below x, could it be the floor? Where could a better floor be?', 'What should the search remember each time it moves left?'],
    interview: 'Relate it to the bounds: the ceil is the value at the lower bound of x, and the floor is the value just before the upper bound. Then show that one loop can find both.',
  },
  examples: [
    { name: 'x between two values', raw: { nums: '2, 5, 5, 9, 12, 15', x: '7' }, why: 'The search goes right once and left twice: floor 5, ceil 9.' },
    { name: 'x in the list', raw: { nums: '2, 5, 5, 9, 12, 15', x: '12' }, why: 'An exact hit: floor and ceil are both 12.' },
    { name: 'x below everything', raw: { nums: '4, 6, 8, 10', x: '1' }, why: 'No floor exists, so it stays −1; the ceil is the first value.' },
    { name: 'x above everything', raw: { nums: '3, 6, 9', x: '20' }, why: 'No ceil exists, so it stays −1; the floor is the last value.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    const vals: number[] = [];
    let cur = randInt(rand, 1, 10);
    for (let k = 0; k < n; k++) {
      vals.push(cur);
      cur += randInt(rand, 0, 4);
    }
    const last = vals[n - 1] ?? 1;
    const x = rand() < 0.4 ? (vals[randInt(rand, 0, n - 1)] ?? 1) : randInt(rand, 1, last + 10);
    return { nums: vals.join(', '), x: String(x) };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 134. First and last occurrence
// ─────────────────────────────────────────────────────────────────────────────

export interface FirstLastIn {
  readonly nums: number[];
  readonly target: number;
}

const firstLastListing = `function solve({ nums, target }) {
  let first = -1;
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] >= target) {
      if (nums[mid] === target) first = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  if (first === -1) {
    return [-1, -1];
  }
  let last = first;
  lo = first;
  hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) {
      last = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return [first, last];
}`;

const firstLastBrute: Approach<FirstLastIn, Out> = {
  key: 'brute',
  name: 'Scan the whole list',
  idea: 'Read every index from left to right; the first copy of the target met is the first occurrence and the latest copy met is the last. Always correct, but it reads all n values and ignores the sorted order.',
  listing: `function solve({ nums, target }) {
  let first = -1;
  let last = -1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) {
      if (first === -1) first = i;
      last = i;
    }
  }
  return [first, last];
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    N(1, 'Declares solve over the sorted list and the target.', 'The playground and the tests call solve with both in one object.', 'The list is only read, from left to right.', 'This version ignores the sorted order and reads every value.', 'A first, obviously correct answer to check a faster one against.'),
    N(2, 'Starts first at -1, meaning "no copy seen yet".', 'If the target never appears, -1 is the expected answer.', '-1 is never a real index, so it is a safe "none" marker.', 'A boolean flag would need one more variable for the same job.', 'Sentinel values for an index that may not exist.'),
    N(3, 'Starts last at -1, meaning "no copy seen yet".', 'For an absent target both ends of the answer are -1.', 'It is overwritten by every copy the scan meets.', 'Finding the last copy separately would need a second pass from the right.', 'Sentinel values for an index that may not exist.'),
    N(4, 'Reads every index from left to right.', 'Copies may be anywhere, and both the first and the last are needed.', 'i runs from 0 to the last index; an empty list skips the loop.', 'Binary search would skip most indices; this loop reads them all.', 'Single scans that record positions.'),
    N(5, 'Asks whether the value at i is the target.', 'Only copies of the target matter for the answer.', 'Strict equality between two numbers.', 'A sorted list would allow stopping once values pass the target; this scan keeps going for simplicity.', 'Filtering positions by value.'),
    N(6, 'Records i as the first copy if none was recorded before.', 'The scan runs left to right, so the first copy met is the leftmost.', 'A one-line if: first is set only while it is still -1.', 'Checking first === -1 avoids overwriting the leftmost copy with later ones.', 'Keeping the first item that passes a test.'),
    N(7, 'Records i as the last copy so far.', 'Each later copy replaces the previous one, so the final value is the rightmost.', 'A plain assignment on every match.', 'Scanning from the right for the last copy would also work, as a second loop.', 'Keeping the latest item that passes a test.'),
    N(10, 'Returns the first and last indices found.', 'Every value has been read, so both ends are final.', 'Both are still -1 when the target never appeared.', 'The same two-value shape as the optimal version returns.', 'The end of a full scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass reading each value once; only first, last and i are stored.' },
  run({ nums, target }, t: Tracer) {
    let first = -1;
    let last = -1;
    t.emit('first', 2, 'first = -1: no copy of the target has been seen yet.', arrayViz(nums), [['first', first]]);
    t.emit('last', 3, 'last = -1: it will follow the latest copy the scan meets.', arrayViz(nums), [['first', first], ['last', last]]);
    for (let i = 0; i < nums.length; i++) {
      const v = nums[i] ?? 0;
      const pic = (): Viz => arrayViz(nums, { marks: marksIn(nums.length, { i, first, last }), highlight: [i] });
      const vars = (): Vars => [['i', i], ['first', first], ['last', last]];
      t.emit('visit', 4, `i = ${S(i)}: look at nums[${S(i)}] = ${S(v)}.`, pic(), vars());
      const eq = v === target;
      t.emit('test', 5, eq ? `${S(v)} is the target ${S(target)}: a copy at index ${S(i)}.` : `${S(v)} is not the target ${S(target)}; skip it.`, pic(), vars());
      if (eq) {
        const was = first;
        if (first === -1) first = i;
        t.emit('first?', 6, was === -1 ? `This is the first copy seen: first = ${S(i)}.` : `first is already ${S(was)}; it stays, since earlier copies come first.`, pic(), vars());
        last = i;
        t.emit('set-last', 7, `last = ${S(i)}: the latest copy seen so far.`, pic(), vars());
      }
    }
    t.emit('done', 10, first === -1 ? 'Every value read and no copy found. Return [-1, -1].' : `Every value read. Return [${S(first)}, ${S(last)}].`, arrayViz(nums, { marks: marksIn(nums.length, { first, last }) }), [['first', first], ['last', last]]);
    return [first, last];
  },
};

export const firstLastOccurrence: AlgorithmDef<FirstLastIn, Out> = {
  id: 'first-last-occurrence',
  title: 'First and last occurrence in a sorted array',
  source: credit(279, 'First and last occurrence', 134, 'first-and-last-occurrence'),
  family: 'search-sort',
  catalogueIds: ['t0279'],
  optimalName: 'Two binary searches, one for each end',
  approaches: [firstLastBrute],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Whole numbers in non-decreasing order (repeats welcome), commas between. Up to 16; may be left empty.' },
    { name: 'target', label: 'Target', hint: 'One whole number; it need not be in the list.' },
  ],
  limits: '0–16 non-decreasing numbers from -99 to 99; the target from -99 to 99. (The original allows up to 10^5 numbers with values up to ±10^9.)',
  parse(raw) {
    const nums = sortedList(raw['nums'], 'nums', { min: 0, max: 16, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    const target = intValue(raw['target'], 'target', -99, 99);
    if (!target.ok) return target;
    return { ok: true, input: { nums: nums.input, target: target.input } };
  },
  run({ nums, target }, t) {
    const n = nums.length;
    let first = -1;
    let last = -1;
    let lo = 0;
    let hi = n - 1;
    const pic = (mid?: number): Viz =>
      arrayViz(nums, {
        marks: marksIn(n, mid === undefined ? { lo, hi, first, last } : { lo, mid, hi, first, last }),
        range: lo <= hi ? [lo, hi] : null,
        highlight: mid === undefined ? [] : [mid],
      });
    const vars = (mid?: number): Vars => {
      const v: Vars = [['first', first], ['lo', lo], ['hi', hi]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('first', 2, 'first = -1: no copy of the target has been found yet.', arrayViz(nums), [['first', first]]);
    t.emit('lo', 3, 'lo = 0: the first search covers the whole list.', arrayViz(nums, { marks: marksIn(n, { lo }) }), [['first', first], ['lo', lo]]);
    t.emit('hi', 4, n === 0 ? 'hi = -1: the list is empty, so the window is empty from the start.' : `hi = ${S(hi)}: the window ends at the last index.`, pic(), vars());
    for (;;) {
      const go = lo <= hi;
      t.emit('window', 5, go ? `First search: ${S(hi - lo + 1)} candidate(s), indices ${S(lo)} to ${S(hi)}.` : `lo (${S(lo)}) has passed hi (${S(hi)}): the first search is over.`, pic(), vars());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      const v = nums[mid] ?? 0;
      t.emit('mid', 6, `mid = ${S(mid)}, where nums[mid] = ${S(v)}.`, pic(mid), vars(mid));
      const ge = v >= target;
      t.emit('test', 7, ge ? `${S(v)} ≥ ${S(target)}: the first copy, if any, is at mid or to its left.` : `${S(v)} < ${S(target)}: the first copy can only be to the right of mid.`, pic(mid), vars(mid));
      if (ge) {
        if (v === target) first = mid;
        t.emit('eq', 8, v === target ? `${S(v)} is the target: first = ${S(mid)}; keep looking left for an earlier copy.` : `${S(v)} is larger than the target, so first is not changed.`, pic(mid), vars(mid));
        hi = mid - 1;
        t.emit('left', 9, `hi = ${S(hi)}: search the part left of index ${S(mid)}.`, pic(), vars());
      } else {
        lo = mid + 1;
        t.emit('right', 11, `lo = ${S(lo)}: indices up to ${S(mid)} hold values below the target.`, pic(), vars());
      }
    }
    t.emit('found?', 14, first === -1 ? 'first is still -1: the target is not in the list.' : `The first copy is at index ${S(first)}; now find the last one.`, pic(), vars());
    if (first === -1) {
      t.emit('absent', 15, 'Return [-1, -1]: the target does not occur at all.', arrayViz(nums), [['answer', [-1, -1]]]);
      return [-1, -1];
    }
    last = first;
    const vars2 = (mid?: number): Vars => {
      const v: Vars = [['first', first], ['last', last], ['lo', lo], ['hi', hi]];
      if (mid !== undefined) v.push(['mid', mid]);
      return v;
    };
    t.emit('last', 17, `last = ${S(first)}: the last copy is at the first one or further right.`, pic(), vars2());
    lo = first;
    t.emit('lo2', 18, `lo = ${S(first)}: the second search starts at the first copy.`, pic(), vars2());
    hi = n - 1;
    t.emit('hi2', 19, `hi = ${S(hi)}: the second search runs to the end of the list.`, pic(), vars2());
    for (;;) {
      const go = lo <= hi;
      t.emit('window2', 20, go ? `Second search: ${S(hi - lo + 1)} candidate(s), indices ${S(lo)} to ${S(hi)}.` : `lo (${S(lo)}) has passed hi (${S(hi)}): the second search is over.`, pic(), vars2());
      if (!go) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      const v = nums[mid] ?? 0;
      t.emit('mid2', 21, `mid = ${S(mid)}, where nums[mid] = ${S(v)}.`, pic(mid), vars2(mid));
      const eq = v === target;
      t.emit('test2', 22, eq ? `${S(v)} is the target: a copy at index ${S(mid)}.` : `${S(v)} is larger than the target: the last copy is to the left.`, pic(mid), vars2(mid));
      if (eq) {
        last = mid;
        t.emit('set-last', 23, `last = ${S(mid)}: the rightmost copy seen so far.`, pic(mid), vars2(mid));
        lo = mid + 1;
        t.emit('right2', 24, `lo = ${S(lo)}: look for a later copy to the right of ${S(mid)}.`, pic(), vars2());
      } else {
        hi = mid - 1;
        t.emit('left2', 26, `hi = ${S(hi)}: everything from index ${S(mid)} on is past the copies.`, pic(), vars2());
      }
    }
    t.emit('done', 29, `Return [${S(first)}, ${S(last)}]: the copies of ${S(target)} span indices ${S(first)} to ${S(last)}.`, pic(), vars2());
    return [first, last];
  },
  oracle({ nums, target }) {
    // Independent: the built-in first and last searches.
    return [nums.indexOf(target), nums.lastIndexOf(target)];
  },
  format: pair,
  listing: firstLastListing,
  syntaxLines: [10, 12, 13, 16, 25, 27, 28, 30],
  notes: [
    N(1, 'Declares solve over the sorted list and the target.', 'The playground and the tests call solve with both in one object.', 'The list is only read; the answer is a new array of two indices.', 'Two binary searches, one per end, keep each search simple.', 'Finding the range of equal keys in a sorted index or log.'),
    N(2, 'Starts first at -1, meaning "no copy found yet".', 'If the first search never meets the target, -1 tells line 14 it is absent.', '-1 can never be a real index, so it is a safe marker.', 'A boolean "found" flag would need a separate variable.', 'Sentinel values for an index that may not exist.'),
    N(3, 'Sets the left edge of the first search to index 0.', 'The first copy could be anywhere, including the very start.', 'The window [lo, hi] is inclusive at both ends.', 'An inclusive window pairs with the lo <= hi loop test.', 'Every bounded binary search.'),
    N(4, 'Sets the right edge to the last index.', 'The whole list is searched at first.', 'For an empty list this is -1, so the loop below never runs.', 'A separate empty-list check is unnecessary with this setup.', 'Every bounded binary search, together with line 3.'),
    N(5, 'Loops while the window holds at least one index.', 'When lo passes hi every index has been ruled out or recorded.', 'lo === hi still leaves one index to check, so the test is <=.', 'Using < would skip the last remaining index.', 'Inclusive-window binary search.'),
    N(6, 'Picks the middle index of the window.', 'Looking at the middle rules out half of the window.', 'lo + floor((hi - lo) / 2) rounds down and stays inside the window.', 'It avoids the overflow of lo + hi that fixed-width languages risk.', 'Every divide-in-half search.'),
    N(7, 'Asks whether the middle value is at least the target.', 'If so, the first copy (if any) is at mid or to its left.', '>= groups "equal" with "larger", because both send the search left.', 'Returning early on equality would find some copy, not necessarily the first.', 'Searching for the left edge of a block of equal values.'),
    N(8, 'Records mid as the first copy so far when it holds the target.', 'A copy at mid might be the first; any earlier copy will replace it.', 'A one-line if: the assignment only runs on an exact match.', 'Recording here avoids a separate check after the loop ends.', 'Keeping the best answer seen during a search.'),
    N(9, 'Moves the right edge left of mid.', 'An earlier copy can only be to the left of mid.', 'hi = mid - 1 shrinks the window by at least one.', 'mid itself is already recorded, so it need not stay in the window.', 'Searching for the leftmost match.'),
    N(11, 'Moves the left edge right of mid.', 'mid holds a value below the target, and so does everything before it.', 'lo = mid + 1 discards mid and the part to its left.', 'lo = mid could keep the window from shrinking and loop forever.', 'Discarding a prefix in binary search.'),
    N(14, 'Checks whether the first search found any copy.', 'If there is no first copy there is no last copy either.', 'first is still -1 exactly when no mid ever held the target.', 'Running the second search anyway would waste steps for the same answer.', 'Stopping early when a precondition fails.'),
    N(15, 'Returns [-1, -1] for a target that is absent.', 'The expected output uses -1 for both ends when there is no copy.', 'A new two-value array ends the function.', 'Returning null would force callers to handle a second shape.', 'The not-found case of a range search.'),
    N(17, 'Starts last at the index of the first copy.', 'There is at least one copy, so the last copy is at first or later.', 'A copy of first, updated as later copies are found.', 'Starting at -1 would also work, since the search always meets a copy.', 'Seeding a running answer with a known valid value.'),
    N(18, 'Starts the second search at the first copy.', 'No copy can be left of first, so those indices need not be searched.', 'lo = first reuses the variable from the first search.', 'Starting at 0 is also correct but searches indices already ruled out.', 'Reusing what an earlier search proved.'),
    N(19, 'Sets the right edge back to the last index.', 'The last copy could be at the very end of the list.', 'hi was moved by the first search, so it is reset here.', 'Forgetting this reset is a common bug: hi would still be left of first.', 'Running a second search on the same list.'),
    N(20, 'Loops while the second window holds at least one index.', 'When lo passes hi, last holds the rightmost copy.', 'The same inclusive test as line 5.', 'Both searches share one shape, which makes the pair easier to check.', 'Inclusive-window binary search.'),
    N(21, 'Picks the middle of the second window.', 'Halving the window keeps the second search logarithmic too.', 'The same rounding-down formula as line 6.', 'A helper function for the midpoint would hide nothing important.', 'Every divide-in-half search.'),
    N(22, 'Asks whether the middle value is the target.', 'Every value from first on is the target or larger, so "not equal" means larger.', 'Strict equality, since nothing below the target is in this window.', 'A >= test is not needed because line 18 excluded the smaller values.', 'Searching for the right edge of a block of equal values.'),
    N(23, 'Records mid as the last copy so far.', 'A copy at mid might be the last; any later copy will replace it.', 'A plain assignment; the search only ever moves right after it.', 'Returning here would give some copy, not necessarily the last one.', 'Keeping the best answer seen during a search.'),
    N(24, 'Moves the left edge right of mid.', 'A later copy can only be to the right of mid.', 'lo = mid + 1 shrinks the window by at least one.', 'The mirror image of line 9, for the right edge.', 'Searching for the rightmost match.'),
    N(26, 'Moves the right edge left of mid.', 'mid holds a larger value, and so does everything after it.', 'hi = mid - 1 discards mid and the part to its right.', 'Without the - 1 the window could stop shrinking.', 'Discarding a suffix in binary search.'),
    N(29, 'Returns the first and last indices of the target.', 'Both searches are done, so both edges are known.', 'A new two-value array, first then last.', 'The number of copies, if needed, is last - first + 1.', 'Range queries on sorted data.'),
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Two binary searches, each halving its window per iteration, so about 2·log₂ n iterations; a handful of indices of state.' },
  teaching: {
    statement: 'Given a list of whole numbers in non-decreasing order (possibly empty) and a target, return the index of the first and of the last place the target occurs, counting from 0. If the target does not occur, return [−1, −1].',
    inputFormat: 'A sorted list of whole numbers, repeats allowed, possibly empty, and one target.',
    outputFormat: 'Two indices [first, last], or [−1, −1] when the target is absent.',
    intuition: 'All copies of the target sit side by side. Find the left edge of that block with one binary search and the right edge with another.',
    bruteForce: 'Scan the whole list, noting the first and the latest index holding the target: O(n).',
    optimal: 'Binary search for the leftmost copy (keep going left after a hit), then for the rightmost (keep going right after a hit). O(log n).',
    edgeCases: ['Empty list → [−1, −1] without any search steps.', 'Target absent but between two values → [−1, −1].', 'A single copy → first and last are the same index.', 'Every value is the target → [0, n − 1].'],
    mistakes: ['Stopping at the first match the binary search meets, which may be a middle copy.', 'Expanding left and right from one match a step at a time, which is O(n) when there are many copies.', 'Forgetting the empty list, where nums.length − 1 is −1.'],
    hints: ['After finding a copy at mid, where could an earlier copy be?', 'How does the second search differ from the first one?'],
    interview: 'Say that first is the lower bound of the target (when it holds the target) and last is the upper bound minus one; the number of copies is last − first + 1.',
  },
  examples: [
    { name: 'Repeated target', raw: { nums: '1, 3, 3, 3, 6, 9, 9', target: '3' }, why: 'Three copies: the first search ends at index 1, the second at index 3.' },
    { name: 'Target absent', raw: { nums: '1, 3, 3, 3, 6, 9, 9', target: '5' }, why: 'Falls between 3 and 6: [−1, −1] after the first search alone.' },
    { name: 'Empty list', raw: { nums: '', target: '4' }, why: 'Nothing to search: hi starts at −1 and the answer is [−1, −1].' },
    { name: 'Single copy at the end', raw: { nums: '2, 4, 8', target: '8' }, why: 'first and last are the same index, 2.' },
  ],
  generate(rand) {
    const n = rand() < 0.08 ? 0 : randInt(rand, 1, 14);
    const vals: number[] = [];
    let cur = randInt(rand, -20, 10);
    for (let k = 0; k < n; k++) {
      vals.push(cur);
      cur += randInt(rand, 0, 2);
    }
    const target = n > 0 && rand() < 0.65 ? (vals[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, -25, 40);
    return { nums: vals.join(', '), target: String(target) };
  },
};
