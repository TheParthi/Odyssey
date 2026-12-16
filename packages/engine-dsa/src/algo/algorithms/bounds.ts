import { err, intList, intValue, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach, Example, LineNote, SourceCredit, Teaching } from '../types.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

/**
 * Three binary searches for a boundary rather than a value: lower bound, upper bound and search
 * insert position. They share one listing shape — a half-open window [lo, hi) that always
 * contains the answer — and differ in one comparison and in what the input promises. Each is a
 * separate problem with its own statement, notes and examples; only the tracing is shared.
 */

/** The value's key matches the listing's parameter name, so the listing can be run on it directly. */
interface In {
  readonly nums: number[];
  readonly x?: number;
  readonly target?: number;
}

interface Spec {
  readonly id: string;
  readonly title: string;
  readonly catalogueId: string;
  readonly source: SourceCredit;
  /** `>=` finds the first value not below x; `>` the first value above x. */
  readonly op: '>=' | '>';
  readonly field: 'x' | 'target';
  readonly strict: boolean;
  readonly goal: string;
  readonly notes6: Omit<LineNote, 'line'>;
  readonly notes12: Omit<LineNote, 'line'>;
  readonly notes1: Omit<LineNote, 'line'>;
  readonly teaching: Teaching;
  readonly examples: ReadonlyArray<Example>;
}

function build(s: Spec): AlgorithmDef<In, number> {
  const listing = `function solve({ nums, ${s.field} }) {
  let lo = 0;
  let hi = nums.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] ${s.op} ${s.field}) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}`;
  const valueOf = (i: In): number => (s.field === 'x' ? i.x : i.target) ?? 0;
  const hit = (v: number, x: number) => (s.op === '>=' ? v >= x : v > x);
  const what = s.field === 'x' ? 'x' : 'the target';
  const brute: Approach<In, number> = {
    key: 'brute',
    name: 'Scan from the left',
    idea: `Read the list from index 0 and stop at the first value that is ${s.op === '>=' ? 'at least' : 'greater than'} ${what}; if none is, the answer is n. Correct, but it ignores the sorted order and may read all n values.`,
    listing: `function solve({ nums, ${s.field} }) {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] ${s.op} ${s.field}) {
      return i;
    }
  }
  return nums.length;
}`,
    syntaxLines: [5, 6, 8],
    notes: [
      { line: 1, what: `Declares solve over the sorted list and ${what}.`, why: 'The playground and the tests call solve with both values in one object.', how: 'The list is only read; nothing is changed or copied.', choice: 'This version ignores the sorted order on purpose, to show the cost of not using it.', when: 'A first, obviously correct answer to compare a faster one against.' },
      { line: 2, what: 'Visits each index from left to right.', why: 'The first qualifying index is wanted, so indices are met in increasing order.', how: 'i runs from 0 up to the last index, one step at a time.', choice: 'Binary search skips most indices; this loop may visit all n of them.', when: 'Finding the first item that passes a test in a short list.' },
      { line: 3, what: `Asks whether nums[i] is ${s.op === '>=' ? 'at least' : 'greater than'} ${what}.`, why: 'The list is sorted, so the first index that passes this test is the answer.', how: s.op === '>=' ? 'Equal values pass with >=, so the first copy of an equal value is returned.' : 'Strict > lets equal values fail, so the scan moves past every copy.', choice: 'The same comparison as the binary search; only the order of the questions differs.', when: 'Any first-true search over a sorted list.' },
      { line: 4, what: 'Returns the first index that passes the test.', why: 'Every earlier index failed, so this one is the first that qualifies.', how: 'The return ends the loop and the function at once.', choice: 'Stopping at the first hit avoids reading the rest of the list.', when: 'Early exit in linear searches.' },
      { line: 7, what: 'Returns n when no index passed the test.', why: 'Every value was too small, so the answer sits just past the end.', how: 'nums.length is one more than the last index.', choice: 'n rather than -1 keeps the answer a valid insertion point.', when: 'The not-found case of a boundary search.' },
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'In the worst case every index is read once before the answer is known; only i is stored.' },
    run(input, t) {
      const { nums } = input;
      const x = valueOf(input);
      for (let i = 0; i < nums.length; i++) {
        const v = nums[i] ?? 0;
        const pic = arrayViz(nums, { marks: { i }, highlight: [i] });
        t.emit('visit', 2, `i = ${String(i)}: look at nums[${String(i)}] = ${String(v)}.`, pic, [['i', i]]);
        const yes = hit(v, x);
        t.emit('test', 3, yes ? `${String(v)} ${s.op} ${String(x)}: index ${String(i)} is the first that qualifies.` : `${String(v)} is not ${s.op} ${String(x)}: keep scanning.`, pic, [['i', i]]);
        if (yes) {
          t.emit('found', 4, `Return ${String(i)}, the ${s.goal}.`, pic, [['answer', i]]);
          return i;
        }
      }
      t.emit('none', 7, `No value qualifies, so the answer is n = ${String(nums.length)}.`, arrayViz(nums), [['answer', nums.length]]);
      return nums.length;
    },
  };
  return {
    id: s.id,
    title: s.title,
    source: s.source,
    family: 'search-sort',
    catalogueIds: [s.catalogueId],
    optimalName: 'Half-open binary search for the boundary',
    approaches: [brute],
    fields: [
      { name: 'nums', label: 'Sorted numbers', hint: s.strict ? 'Strictly increasing whole numbers, commas between. Up to 20.' : 'Non-decreasing whole numbers (repeats welcome), commas between. Up to 20.' },
      { name: s.field, label: s.field === 'x' ? 'x' : 'Target', hint: 'One whole number; it need not be in the list.' },
    ],
    limits: `1–20 ${s.strict ? 'strictly increasing' : 'non-decreasing'} numbers from -999 to 999; the value from -999 to 999.`,
    parse(raw) {
      const nums = intList(raw['nums'], 'nums', { min: 1, max: 20, lo: -999, hi: 999 });
      if (!nums.ok) return nums;
      const bad = nums.input.findIndex((v, i) => i > 0 && (s.strict ? v <= (nums.input[i - 1] ?? v) : v < (nums.input[i - 1] ?? v)));
      if (bad > 0) {
        return err('nums', `The list must be ${s.strict ? 'strictly increasing' : 'sorted (non-decreasing)'}; ${String(nums.input[bad - 1])} is followed by ${String(nums.input[bad])}. Binary search on such a list gives confident wrong answers, so it is not run.`);
      }
      const x = intValue(raw[s.field], s.field, -999, 999);
      if (!x.ok) return x;
      return { ok: true, input: { nums: nums.input, [s.field]: x.input } };
    },
    run(input, t) {
      const { nums } = input;
      const x = valueOf(input);
      const n = nums.length;
      let lo = 0;
      let hi = n;
      const pic = (mid: number | null) => {
        const marks: Record<string, number> = { lo: Math.min(lo, n - 1) };
        if (lo >= n) delete marks['lo'];
        if (mid !== null) marks['mid'] = mid;
        if (hi < n) marks['hi'] = hi;
        return arrayViz(nums, {
          marks,
          highlight: mid === null ? [] : [mid],
          range: lo < hi ? [lo, hi - 1] : null,
          settled: nums.map((_, k) => k).filter((k) => k >= hi),
        });
      };
      const v = (mid?: number): Array<[string, unknown]> => (mid === undefined ? [['lo', lo], ['hi', hi]] : [['lo', lo], ['mid', mid], ['hi', hi]]);
      t.emit('lo', 2, 'lo = 0. The answer is an index from 0 to n; the window [lo, hi) always contains it.', pic(null), [['lo', lo]]);
      t.emit('hi', 3, `hi = n = ${String(n)}: one past the end, because "${s.goal}" can be "none of them", which is answered with n.`, pic(null), v());
      for (;;) {
        const go = lo < hi;
        t.emit('window', 4, go ? `${String(hi - lo)} candidate index(es) left: ${String(lo)} to ${String(hi - 1)}.` : `lo = hi = ${String(lo)}: one possibility left, and it is the answer.`, pic(null), v());
        if (!go) break;
        const mid = Math.floor((lo + hi) / 2);
        t.emit('mid', 5, `mid = ⌊(${String(lo)} + ${String(hi)}) / 2⌋ = ${String(mid)}; nums[mid] = ${String(nums[mid])}.`, pic(mid), v(mid));
        const yes = hit(nums[mid] ?? 0, x);
        t.emit('test', 6, yes ? `${String(nums[mid])} ${s.op} ${String(x)}: index ${String(mid)} qualifies, so the answer is ${String(mid)} or further left.` : `${String(nums[mid])} is not ${s.op} ${String(x)}: the answer is to the right of ${String(mid)}.`, pic(mid), v(mid));
        if (yes) {
          hi = mid;
          t.emit('left', 7, `hi = ${String(mid)}: keep mid itself as a possibility, drop everything after it.`, pic(null), v());
        } else {
          lo = mid + 1;
          t.emit('right', 9, `lo = ${String(mid + 1)}: mid and everything before it are ruled out.`, pic(null), v());
        }
      }
      t.emit('done', 12, lo === n ? `The answer is ${String(n)} (= n): no index qualifies.` : `The answer is index ${String(lo)}, holding ${String(nums[lo])} — the ${s.goal}.`, pic(null), v());
      return lo;
    },
    oracle(input) {
      const { nums } = input;
      const x = valueOf(input);
      // Independent: a plain left-to-right scan.
      for (let i = 0; i < nums.length; i++) if (hit(nums[i] ?? 0, x)) return i;
      return nums.length;
    },
    format: (o) => String(o),
    listing,
    syntaxLines: [8, 10, 11, 13],
    notes: [
      { line: 1, ...s.notes1 },
      { line: 2, what: 'Starts the window at index 0.', why: 'The answer could be the very first index.', how: '`lo` is the smallest index still possible.', choice: 'Half-open windows [lo, hi) make "empty" simply lo === hi — no ±1 edge cases.', when: 'Every boundary-finding binary search.' },
      { line: 3, what: 'Ends the window one past the last index.', why: 'If no element qualifies the answer is n, so n must be inside the window.', how: '`hi` is excluded: it is a possibility only once lo reaches it.', choice: 'Starting at `nums.length - 1` (closed window) would make "none qualifies" a special case.', when: 'Searching for an insertion point.' },
      { line: 4, what: 'Loops while more than one possibility remains.', why: 'When lo === hi the window has shrunk to the answer.', how: 'Each iteration at least halves hi − lo.', choice: '`lo < hi`, not `<=`: with a half-open window, `<=` would loop forever.', when: 'Half-open binary search.' },
      { line: 5, what: 'Picks the middle of the window.', why: 'Testing the middle discards half of the possibilities either way.', how: 'Rounds down, so mid < hi always and the window always shrinks.', choice: 'In Java or C++ write `lo + (hi - lo) / 2` to avoid integer overflow; JavaScript numbers do not overflow at these sizes.', when: 'Every binary search.' },
      { line: 6, ...s.notes6 },
      { line: 7, what: 'Keeps mid and discards everything after it.', why: 'mid qualifies, so the first qualifying index is mid or earlier.', how: '`hi = mid`, not `mid - 1`: mid itself may be the answer.', choice: 'This asymmetry with line 9 is what makes the half-open form correct.', when: 'Finding the first index where a condition becomes true.' },
      { line: 9, what: 'Discards mid and everything before it.', why: 'mid does not qualify, and nothing before it can (the list is sorted).', how: '`lo = mid + 1` moves the left edge past mid.', choice: 'Without `+ 1` the window could stop shrinking and loop forever.', when: 'Ruling out a prefix.' },
      { line: 12, ...s.notes12 },
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each iteration halves the window [lo, hi), so about log₂(n + 1) iterations; three indices of state.' },
    teaching: s.teaching,
    examples: s.examples.map((e) => ({ ...e, raw: { nums: e.raw['nums'] ?? '', [s.field]: e.raw['x'] ?? '' } })),
    generate(rand) {
      const len = randInt(rand, 1, 16);
      const vals: number[] = [];
      let cur = randInt(rand, -30, 0);
      for (let k = 0; k < len; k++) {
        cur += s.strict ? randInt(rand, 1, 4) : randInt(rand, 0, 3);
        vals.push(cur);
      }
      const x = rand() < 0.6 ? (vals[randInt(rand, 0, len - 1)] ?? 0) : randInt(rand, -40, cur + 5);
      return { nums: vals.join(', '), [s.field]: String(x) };
    },
  };
}

export const lowerBound = build({
  id: 'lower-bound',
  title: 'Lower bound in a sorted array',
  catalogueId: 't0729',
  source: tufCredit(729, 'Lower Bound', 130, [tufPage('lower-bound-', 'Lower Bound')]),
  op: '>=',
  field: 'x',
  strict: false,
  goal: 'first index whose value is at least x',
  notes1: { what: 'Declares the function; the list is sorted and x is any number.', why: 'Lower bound is the first index i with nums[i] ≥ x, or n if there is none.', how: 'The list is only read, never changed.', choice: 'This is what C++ `std::lower_bound` and Python `bisect_left` return.', when: 'Counting values below x, inserting while keeping order, range queries.' },
  notes6: { what: 'Asks whether nums[mid] is at least x.', why: 'In a sorted list this condition is false, false, …, true, true — the answer is the first true.', how: '`>=` makes equal values qualify, so the first copy of x is found.', choice: 'Change to `>` and the same code finds the upper bound.', when: 'Binary search on a monotone yes/no condition.' },
  notes12: { what: 'Returns the first qualifying index, or n.', why: 'The window has shrunk to exactly that index.', how: '`lo === hi` here.', choice: 'Returning n (not −1) for "none" means the answer is always a valid insertion point.', when: 'End of a boundary search.' },
  teaching: {
    statement: 'Given a list of whole numbers in non-decreasing order and a number x, return the smallest index whose value is greater than or equal to x. If every value is smaller than x, return the length of the list.',
    inputFormat: 'A non-empty sorted list (repeats allowed) and one number x.',
    outputFormat: 'One index from 0 to n.',
    intuition: 'Ask "is nums[i] ≥ x?" at every index: the answers go no, no, …, yes, yes. Binary search finds where the yeses begin.',
    bruteForce: 'Scan from the left and stop at the first value ≥ x: O(n).',
    optimal: 'Binary search on a half-open window [lo, hi): O(log n).',
    edgeCases: ['x smaller than everything → 0.', 'x larger than everything → n.', 'x repeated → the index of its first copy.'],
    mistakes: ['Returning −1 instead of n when nothing qualifies.', 'Using `hi = mid - 1`, which can skip the answer.', 'Mixing a closed window with a `lo < hi` loop.'],
    hints: ['Write down yes/no for "nums[i] ≥ x" for every index. What shape does it have?', 'If mid qualifies, can it be the answer?'],
    interview: 'Say "first index where the predicate is true" and derive both lower and upper bound from that one template.',
  },
  examples: [
    { name: 'x present, repeated', raw: { nums: '1, 2, 2, 2, 5, 8', x: '2' }, why: 'Returns the first copy, index 1.' },
    { name: 'x absent', raw: { nums: '3, 5, 8, 15, 19', x: '9' }, why: 'Returns where 9 would go: index 3.' },
    { name: 'x beyond the end', raw: { nums: '1, 2, 3', x: '7' }, why: 'Nothing qualifies: n = 3.' },
  ],
});

export const upperBound = build({
  id: 'upper-bound',
  title: 'Upper bound in a sorted array',
  catalogueId: 't0750',
  source: tufCredit(750, 'Upper Bound', 131, [tufPage('upper-bound', 'Upper Bound')]),
  op: '>',
  field: 'x',
  strict: false,
  goal: 'first index whose value is greater than x',
  notes1: { what: 'Declares the function; the list is sorted and x is any number.', why: 'Upper bound is the first index i with nums[i] > x, or n if there is none.', how: 'The list is only read, never changed.', choice: 'This is what C++ `std::upper_bound` and Python `bisect_right` return.', when: 'Counting values ≤ x, inserting after equal values, range ends.' },
  notes6: { what: 'Asks whether nums[mid] is strictly greater than x.', why: 'Sorted values make this false, …, false, true, …, true; the answer is the first true.', how: 'Strict `>` makes equal values not qualify, so the search goes past every copy of x.', choice: 'Upper bound minus lower bound is how many times x occurs.', when: 'Binary search on a monotone predicate.' },
  notes12: { what: 'Returns the first index with a value above x, or n.', why: 'The window has collapsed to it.', how: 'Here `lo === hi`, so either can be returned.', choice: 'n means "every value is ≤ x".', when: 'End of a boundary search.' },
  teaching: {
    statement: 'Given a list of whole numbers in non-decreasing order and a number x, return the smallest index whose value is strictly greater than x. If no value is greater than x, return the length of the list.',
    inputFormat: 'A non-empty sorted list (repeats allowed) and one number x.',
    outputFormat: 'One index from 0 to n.',
    intuition: 'Same as lower bound, but values equal to x count as "not yet": the search lands just after the last copy of x.',
    bruteForce: 'Scan from the left until a value exceeds x: O(n).',
    optimal: 'Binary search on [lo, hi) with the predicate nums[mid] > x: O(log n).',
    edgeCases: ['x below everything → 0.', 'x equal to the last value → n.', 'Many copies of x → the index after the last copy.'],
    mistakes: ['Using ≥ and getting the lower bound.', 'Returning the index of the last copy of x instead of the one after it.'],
    hints: ['How does "nums[i] > x" differ from "nums[i] ≥ x" when x is in the list?', 'What is upper bound minus lower bound?'],
    interview: 'Show that upper and lower bound differ only in the comparison, and use them to count occurrences in O(log n).',
  },
  examples: [
    { name: 'x repeated', raw: { nums: '1, 2, 2, 2, 5, 8', x: '2' }, why: 'Lands after the last 2: index 4.' },
    { name: 'x absent', raw: { nums: '3, 5, 8, 15, 19', x: '9' }, why: 'Same as lower bound when x is absent: index 3.' },
    { name: 'x is the largest', raw: { nums: '1, 4, 4', x: '4' }, why: 'Nothing is greater: n = 3.' },
  ],
});

export const searchInsert = build({
  id: 'search-insert',
  title: 'Search insert position',
  catalogueId: 't0255',
  source: tufCredit(255, 'Search insert position', 132, [tufPage('search-insert-position', 'Search insert position'), leetcode('search-insert-position', 35, 'Search Insert Position')]),
  op: '>=',
  field: 'target',
  strict: true,
  goal: 'index of the target, or where it would be inserted',
  notes1: { what: 'Declares the function; the list is strictly increasing.', why: 'The answer is the target\'s index if present, else the index where inserting it keeps the list sorted.', how: 'The list is only read, never changed.', choice: 'Both cases are the same question — the first index with a value ≥ target — so one search answers both.', when: 'Maintaining a sorted list, scheduling into slots.' },
  notes6: { what: 'Asks whether nums[mid] is at least the target.', why: 'If so, the target belongs at mid or to its left.', how: 'Distinct values mean an equal value is the target itself.', choice: 'A three-way check (`===`, `<`, `>`) returning early on a hit also works; the two-way form needs no special case.', when: 'Insertion-point searches.' },
  notes12: { what: 'Returns the index where the target is or should go.', why: 'The first index holding a value ≥ target is exactly that place.', how: 'n when the target is larger than everything.', choice: 'No −1: every target has an insertion point.', when: 'End of an insertion-point search.' },
  teaching: {
    statement: 'Given a strictly increasing list of whole numbers and a target, return the target\'s index if it is in the list; otherwise return the index at which it would have to be inserted to keep the list sorted.',
    inputFormat: 'A non-empty, strictly increasing list and one target.',
    outputFormat: 'One index from 0 to n.',
    intuition: 'Whether found or not, the answer is the first position holding something at least as big as the target.',
    bruteForce: 'Scan from the left for the first value ≥ target: O(n).',
    optimal: 'Lower-bound binary search: O(log n).',
    edgeCases: ['Target below everything → 0.', 'Target above everything → n.', 'Target present → its index.'],
    mistakes: ['Returning −1 when the target is absent.', 'Treating "found" and "insert" as two different searches.'],
    hints: ['Where would the target go if it were already in the list?', 'Is that the same as lower bound?'],
    interview: 'Recognise it as lower bound immediately; mention that duplicates would make it "first occurrence".',
  },
  examples: [
    { name: 'Target present', raw: { nums: '1, 3, 5, 6', x: '5' }, why: 'Found at index 2.' },
    { name: 'Target absent', raw: { nums: '1, 3, 5, 6', x: '2' }, why: 'Would be inserted at index 1.' },
    { name: 'Past the end', raw: { nums: '1, 3, 5, 6', x: '7' }, why: 'Insert at n = 4.' },
  ],
});
