import { intList, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { credit } from '../maths/kit.js';
import { N, hashViz } from './kit.js';

/** Basic Hashing of the A2Z sheet: positions 61–63. */

const S = String;

interface In {
  readonly nums: number[];
}

const numsInput = {
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 9,999, repeats welcome, commas between. Up to 16.' }],
  limits: '1–16 numbers, each from 1 to 9,999.',
  parse(raw: Readonly<Record<string, string>>) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: 1, hi: 9999 });
    return nums.ok ? { ok: true as const, input: { nums: nums.input } } : nums;
  },
};

function genRepeats(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, 16);
  const hi = randInt(rand, 1, 6);
  return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
}

const listFn = (does: string) =>
  N(1, `Declares solve, which ${does}.`, 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so the list can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Any small computation over a list.');

const mapNotes = (first: number) => [
  N(first, 'Creates an empty map from each value to how many times it appears.', 'Counting every value once lets later steps read any frequency in O(1).', 'new Map(); keys are the values, entries are their counts.', 'An array indexed by value works when values are small; a Map works for any value.', 'Frequency counting: votes, word counts, duplicates.'),
  N(first + 1, 'Visits every number once.', 'Each occurrence must be counted.', 'for…of hands over each value.', 'An index loop works the same.', 'Scanning a whole list.'),
  N(first + 2, 'Adds one to this value\'s count.', 'After the loop, every count is exact.', 'freq.get(x) ?? 0 gives 0 for a value not seen yet; then + 1 is stored back.', 'An if/else on freq.has(x) says the same thing in more lines.', 'Updating a counter in a map.'),
];

function countInto(nums: ReadonlyArray<number>, t: import('../../tracer.js').Tracer, line: number): Map<number, number> {
  const freq = new Map<number, number>();
  t.emit('map', line, 'An empty map from value to count.', hashViz(nums, freq, null, null), [['size', 0]]);
  nums.forEach((x, i) => {
    t.emit('visit', line + 1, `Next number: ${S(x)} at index ${S(i)}.`, hashViz(nums, freq, i, S(x)), [['x', x]]);
    const before = freq.get(x);
    freq.set(x, (before ?? 0) + 1);
    t.emit('count', line + 2, before === undefined ? `${S(x)} is new: its count starts at 1.` : `${S(x)} seen again: its count goes from ${S(before)} to ${S(before + 1)}.`, hashViz(nums, freq, i, S(x), before !== undefined), [['x', x], ['count', before === undefined ? 1 : before + 1]]);
  });
  return freq;
}

function scanCount(nums: ReadonlyArray<number>, x: number, t: import('../../tracer.js').Tracer, lines: { inner: number; test: number; inc: number; init: number }, i: number): number {
  let count = 0;
  t.emit('init', lines.init, `Count how often ${S(x)} (index ${S(i)}) appears: start at 0.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['x', x], ['count', 0]]);
  nums.forEach((y, j) => {
    if (j === 0) t.emit('inner', lines.inner, `Scan the whole list again for copies of ${S(x)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j] }), [['x', x]]);
    const same = y === x;
    t.emit('test', lines.test, same ? `index ${S(j)}: ${S(y)} is a copy of ${S(x)}.` : `index ${S(j)}: ${S(y)} is not ${S(x)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j] }), [['y', y], ['count', count]]);
    if (same) {
      count++;
      t.emit('inc', lines.inc, `${S(x)} has been seen ${S(count)} time(s) so far.`, arrayViz(nums, { marks: { i, j }, highlight: [j] }), [['count', count]]);
    }
  });
  return count;
}

// ───────────────────────────── Highest occurring element ─────────────────────────────

const highBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Count each element by rescanning the list',
  idea: 'For every element, scan the whole list to count its copies, and keep the element with the highest count (the smaller value on a tie). No extra memory, but n scans of n elements.',
  listing: `function solve({ nums }) {
  let best = nums[0];
  let bestCount = 0;
  for (const x of nums) {
    let count = 0;
    for (const y of nums) {
      if (y === x) {
        count++;
      }
    }
    if (count > bestCount || (count === bestCount && x < best)) {
      best = x;
      bestCount = count;
    }
  }
  return best;
}`,
  syntaxLines: [9, 10, 14, 15, 17],
  notes: [
    listFn('returns the value that appears most often (the smallest one on a tie)'),
    N(2, 'Starts the best answer at the first element.', 'Any element is a valid starting guess; the loop will improve it.', 'nums[0] exists because the list is never empty.', 'Starting at Infinity also works with the tie rule.', 'Seeding a running best.'),
    N(3, 'Starts the best count at 0.', 'Every real count is at least 1, so the first element always replaces it.', 'A let updated in the loop.', 'Nothing simpler.', 'Seeding a running maximum.'),
    N(4, 'Takes each element x as a candidate.', 'Every value has to be judged by its count.', 'for…of over the list; repeated values are judged more than once, harmlessly.', 'Judging each distinct value once needs a set or a map.', 'Trying every candidate.'),
    N(5, 'Starts this candidate\'s count at 0.', 'Its copies are counted from scratch.', 'A fresh let per candidate.', 'A map would remember counts between candidates (the optimal approach).', 'Counting inside a nested loop.'),
    N(6, 'Scans the whole list again.', 'Every copy of x, anywhere, counts.', 'An inner for…of over the same list.', 'This rescan is what makes the method O(n²).', 'Nested scans over small inputs.'),
    N(7, 'Checks whether y is a copy of x.', 'Only copies count.', 'Strict equality of the two numbers.', 'Nothing simpler.', 'Matching items in a list.'),
    N(8, 'Counts the copy.', 'The test just passed.', 'count++ adds one to the counter.', 'Nothing simpler.', 'Counting matches.'),
    N(11, 'Checks whether x beats the best so far.', 'A higher count wins; on an equal count the smaller value wins.', 'Two conditions joined by ||; the second handles the tie rule.', 'Sorting candidates by (count, value) gives the same winner with more work.', 'Picking a winner with a tie-break rule.'),
    N(12, 'Makes x the new best value.', 'It beat the previous best.', 'A plain assignment of the value.', 'Nothing simpler.', 'Updating a running best.'),
    N(13, 'Records the new best count.', 'Later candidates are compared against it.', 'A plain assignment of the count.', 'Nothing simpler.', 'Updating a running best.'),
    N(16, 'Returns the most frequent value.', 'Every candidate has been judged.', 'A plain return of the running best.', 'Nothing else to compute.', 'The end of a running-best scan.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n candidates rescans all n elements; only a few numbers are stored.' },
  run({ nums }, t) {
    let best = nums[0] ?? 0;
    t.emit('best', 2, `best starts at the first element, ${S(best)}.`, arrayViz(nums, { marks: { best: 0 } }), [['best', best]]);
    let bestCount = 0;
    t.emit('bestCount', 3, 'bestCount = 0: any real count beats it.', arrayViz(nums), [['bestCount', 0]]);
    nums.forEach((x, i) => {
      t.emit('candidate', 4, `Candidate x = ${S(x)} (index ${S(i)}).`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['x', x]]);
      const count = scanCount(nums, x, t, { init: 5, inner: 6, test: 7, inc: 8 }, i);
      const wins = count > bestCount || (count === bestCount && x < best);
      t.emit('compare', 11, wins ? `${S(x)} appears ${S(count)} time(s), beating ${S(best)} (${S(bestCount)}).` : `${S(x)} appears ${S(count)} time(s): ${S(best)} (${S(bestCount)}) stays best.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['count', count], ['best', best], ['bestCount', bestCount]]);
      if (wins) {
        best = x;
        t.emit('set-best', 12, `best is now ${S(best)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['best', best]]);
        bestCount = count;
        t.emit('set-count', 13, `bestCount = ${S(bestCount)}.`, arrayViz(nums, { marks: { i } }), [['bestCount', bestCount]]);
      }
    });
    t.emit('return', 16, `Return ${S(best)}, which appears ${S(bestCount)} time(s).`, arrayViz(nums), [['answer', best]]);
    return best;
  },
};

export const highestOccurring: AlgorithmDef<In, number> = {
  id: 'highest-occurring',
  title: 'Most frequent element of an array',
  source: credit(296, 'Highest Occurring Element in an Array', 61, 'highest-occurring-element-in-an-array'),
  family: 'hashing',
  catalogueIds: ['t0296'],
  ...numsInput,
  optimalName: 'Count once in a map, then pick the winner',
  approaches: [highBrute],
  listing: `function solve({ nums }) {
  const freq = new Map();
  for (const x of nums) {
    freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  let best = 0;
  let bestCount = 0;
  for (const [x, c] of freq) {
    if (c > bestCount || (c === bestCount && x < best)) {
      best = x;
      bestCount = c;
    }
  }
  return best;
}`,
  syntaxLines: [5, 12, 13, 15],
  notes: [
    listFn('returns the value that appears most often (the smallest one on a tie)'),
    ...mapNotes(2),
    N(6, 'Starts the best value at 0.', 'Every real value is at least 1 and every count beats 0, so the first entry replaces it.', 'A let updated in the second loop.', 'Starting with the first map entry needs extra code.', 'Seeding a running best.'),
    N(7, 'Starts the best count at 0.', 'Any real count is at least 1.', 'A let updated in the second loop.', 'Nothing simpler.', 'Seeding a running maximum.'),
    N(8, 'Walks the map: each distinct value with its count.', 'Each value is judged exactly once now.', 'for…of over a Map gives [key, value] pairs.', 'Sorting the entries costs more than one pass.', 'Scanning a frequency table.'),
    N(9, 'Checks whether this value beats the best so far.', 'Higher count wins; on a tie the smaller value wins.', 'Two conditions joined by ||.', 'Nothing simpler.', 'Picking a winner with a tie-break rule.'),
    N(10, 'Makes x the new best value.', 'It beat the previous best.', 'A plain assignment of the value.', 'Nothing simpler.', 'Updating a running best.'),
    N(11, 'Records its count.', 'Later entries are compared against it.', 'A plain assignment of the count.', 'Nothing simpler.', 'Updating a running best.'),
    N(14, 'Returns the most frequent value.', 'Every distinct value has been judged.', 'A plain return of the running best.', 'Nothing else to compute.', 'The end of a running-best scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(k)', reason: 'One pass to count and one pass over the k distinct values, which the map stores.' },
  run({ nums }, t) {
    const freq = countInto(nums, t, 2);
    let best = 0;
    t.emit('best', 6, 'best = 0 for now.', hashViz(nums, freq, null, null), [['best', 0]]);
    let bestCount = 0;
    t.emit('bestCount', 7, 'bestCount = 0 for now.', hashViz(nums, freq, null, null), [['bestCount', 0]]);
    for (const [x, c] of freq) {
      t.emit('entry', 8, `Map entry: ${S(x)} appears ${S(c)} time(s).`, hashViz(nums, freq, null, S(x)), [['x', x], ['c', c]]);
      const wins = c > bestCount || (c === bestCount && x < best);
      t.emit('compare', 9, wins ? `${S(x)} (${S(c)}) beats ${S(best)} (${S(bestCount)}).` : `${S(best)} (${S(bestCount)}) stays best.`, hashViz(nums, freq, null, S(x), wins), [['best', best], ['bestCount', bestCount]]);
      if (wins) {
        best = x;
        t.emit('set-best', 10, `best is now ${S(best)}.`, hashViz(nums, freq, null, S(x)), [['best', best]]);
        bestCount = c;
        t.emit('set-count', 11, `bestCount = ${S(bestCount)}.`, hashViz(nums, freq, null, S(x)), [['bestCount', bestCount]]);
      }
    }
    t.emit('return', 14, `Return the answer, ${S(best)}.`, hashViz(nums, freq, null, S(best), true), [['answer', best]]);
    return best;
  },
  oracle: ({ nums }) => {
    const sorted = [...nums].sort((a, b) => a - b);
    let best = sorted[0] ?? 0;
    let bestRun = 0;
    for (let i = 0; i < sorted.length; ) {
      let j = i;
      while (sorted[j] === sorted[i]) j++;
      if (j - i > bestRun) {
        bestRun = j - i;
        best = sorted[i] ?? 0;
      }
      i = j;
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers, return the value that appears the most times. If several values tie for the most, return the smallest of them.',
    inputFormat: 'A list of 1 to 16 whole numbers, each from 1 to 9,999.',
    outputFormat: 'The most frequent value (the smallest on a tie).',
    intuition: 'Count every value once in a map; then the answer is the map entry with the biggest count, with the tie rule deciding between equals.',
    bruteForce: 'For each element, rescan the list to count it: O(n²).',
    optimal: 'Build a frequency map in one pass, then pick the best entry: O(n) time, O(k) memory for k distinct values.',
    edgeCases: ['All values different: every count is 1, so the smallest value wins.', 'A single element: it is the answer.'],
    mistakes: ['Returning the count instead of the value.', 'Ignoring the tie rule and returning whichever tied value came first.'],
    hints: ['How could you know every value\'s count without rescanning?', 'When two values have the same count, which one wins?'],
    interview: 'Ask about ties before coding; mention a counting array when values are small and bounded.',
  },
  examples: [
    { name: 'Clear winner', raw: { nums: '1, 2, 2, 3, 3, 3' }, why: '3 appears three times.' },
    { name: 'Tie', raw: { nums: '4, 4, 5, 5, 6' }, why: '4 and 5 tie; the smaller, 4, wins.' },
    { name: 'Single', raw: { nums: '7' }, why: 'One element.' },
  ],
  generate: genRepeats,
};

// ───────────────────────────── Second highest occurring element ─────────────────────────────

const secondBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Count every element by rescanning',
  idea: 'Count each element by scanning the whole list, find the highest count and the highest count below it, then return the smallest element with that second count, or -1 if every element has the same count.',
  listing: `function solve({ nums }) {
  const counts = nums.map((x) => nums.filter((y) => y === x).length);
  const top = Math.max(...counts);
  const lower = counts.filter((c) => c < top);
  if (lower.length === 0) {
    return -1;
  }
  const second = Math.max(...lower);
  let answer = Infinity;
  nums.forEach((x, i) => {
    if (counts[i] === second && x < answer) {
      answer = x;
    }
  });
  return answer;
}`,
  syntaxLines: [7, 13, 14, 16],
  notes: [
    listFn('returns the value with the second-highest frequency (the smallest such value on a tie)'),
    N(2, 'Counts, for every element, how many times its value appears.', 'Each element needs its frequency to be ranked.', 'For each x, filter the whole list for copies and take the length.', 'A map counts every value in one pass (the optimal approach).', 'Small inputs where an O(n²) count is fine.'),
    N(3, 'Finds the highest count.', 'The second-highest count is the largest one below it.', 'Math.max over all counts.', 'Nothing simpler.', 'Finding a maximum.'),
    N(4, 'Keeps only the counts below the highest.', 'The second-highest frequency must be strictly lower than the highest.', 'filter with c < top.', 'Tracking the top two counts in one pass avoids the extra list.', 'Second-best problems.'),
    N(5, 'Checks whether any lower count exists.', 'If every value appears equally often there is no second-highest frequency.', 'lower.length === 0 means nothing was below the top.', 'Nothing simpler.', 'Handling "no answer".'),
    N(6, 'Returns -1 when there is no second-highest frequency.', 'That is the agreed answer for "none".', 'An early return ends the function here.', 'Nothing else fits.', 'Sentinel answers.'),
    N(8, 'Takes the highest of the lower counts.', 'That is the second-highest frequency.', 'Math.max over the lower counts.', 'Nothing simpler.', 'Finding a maximum.'),
    N(9, 'Starts the answer at Infinity.', 'Any real value is smaller, so the first match replaces it.', 'A let updated in the loop.', 'Starting at -1 would need a special first-match case.', 'Seeding a running minimum.'),
    N(10, 'Walks every element with its index.', 'Each element\'s count sits at the same index in counts.', 'forEach gives the value and its index.', 'A for loop over the indices works the same.', 'Scanning two parallel lists together.'),
    N(11, 'Checks whether this element has the second count and is the smallest so far.', 'The tie rule picks the smallest value with that count.', 'Two conditions joined by &&.', 'Nothing simpler.', 'Picking a winner with a tie-break rule.'),
    N(12, 'Records x as the answer so far.', 'It is smaller than any match before it.', 'A plain assignment of the value.', 'Nothing simpler.', 'Updating a running minimum.'),
    N(15, 'Returns the smallest value with the second-highest count.', 'Every element has been checked.', 'A plain return of the running minimum.', 'Nothing else to compute.', 'The end of a selection scan.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of n elements is counted by scanning all n, and the n counts are stored.' },
  run({ nums }, t) {
    const counts: number[] = [];
    nums.forEach((x, i) => {
      counts.push(nums.filter((y) => y === x).length);
      t.emit('count', 2, `Scan the list for ${S(x)} (index ${S(i)}): it appears ${S(counts[i])} time(s).`, arrayViz(nums, { marks: { i }, highlight: nums.flatMap((y, j) => (y === x ? [j] : [])) }), [['x', x], ['counts', [...counts]]]);
    });
    const top = Math.max(...counts);
    t.emit('top', 3, `The highest count is ${S(top)}.`, arrayViz(counts), [['top', top]]);
    const lower = counts.filter((c) => c < top);
    t.emit('lower', 4, `Counts below ${S(top)}: ${JSON.stringify(lower)}.`, arrayViz(counts, { highlight: counts.flatMap((c, j) => (c < top ? [j] : [])) }), [['lower', lower]]);
    t.emit('none?', 5, lower.length === 0 ? 'No count is below the top: every value appears equally often.' : 'There is a lower count, so a second-highest frequency exists.', arrayViz(counts), [['lower', lower.length]]);
    if (lower.length === 0) {
      t.emit('return', 6, 'Return -1: there is no second-highest frequency.', arrayViz(nums), [['answer', -1]]);
      return -1;
    }
    const second = Math.max(...lower);
    t.emit('second', 8, `The second-highest count is ${S(second)}.`, arrayViz(counts, { highlight: counts.flatMap((c, j) => (c === second ? [j] : [])) }), [['second', second]]);
    let answer = Infinity;
    t.emit('answer', 9, 'answer = Infinity until a match is found.', arrayViz(nums), [['answer', 'Infinity']]);
    nums.forEach((x, i) => {
      t.emit('visit', 10, `Element ${S(x)} (index ${S(i)}) has count ${S(counts[i])}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['x', x]]);
      const hit = counts[i] === second && x < answer;
      t.emit('test', 11, hit ? `Count ${S(second)} and smaller than ${answer === Infinity ? 'anything so far' : S(answer)}.` : counts[i] === second ? `Count ${S(second)}, but not smaller than ${S(answer)}.` : `Count ${S(counts[i])} is not ${S(second)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['answer', answer === Infinity ? 'Infinity' : answer]]);
      if (hit) {
        answer = x;
        t.emit('set', 12, `answer = ${S(answer)}.`, arrayViz(nums, { marks: { i } }), [['answer', answer]]);
      }
    });
    t.emit('return', 15, `Return the answer, ${S(answer)}.`, arrayViz(nums), [['answer', answer]]);
    return answer;
  },
};

export const secondHighestOccurring: AlgorithmDef<In, number> = {
  id: 'second-highest-occurring',
  title: 'Second most frequent element of an array',
  source: credit(742, 'Second Highest Occurring Element', 62, 'second-highest-occurring-element'),
  family: 'hashing',
  catalogueIds: ['t0742'],
  ...numsInput,
  optimalName: 'Count in a map, track the top two frequencies',
  approaches: [secondBrute],
  listing: `function solve({ nums }) {
  const freq = new Map();
  for (const x of nums) {
    freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  let first = 0;
  let second = 0;
  for (const c of freq.values()) {
    if (c > first) {
      second = first;
      first = c;
    } else if (c < first && c > second) {
      second = c;
    }
  }
  let answer = -1;
  for (const [x, c] of freq) {
    if (c === second && (answer === -1 || x < answer)) {
      answer = x;
    }
  }
  return answer;
}`,
  syntaxLines: [5, 14, 15, 20, 21, 23],
  notes: [
    listFn('returns the value with the second-highest frequency (the smallest such value on a tie)'),
    ...mapNotes(2),
    N(6, 'Starts the highest frequency seen at 0.', 'Every real count is at least 1, so the first one replaces it.', 'A let updated in the next loop.', 'Sorting the distinct counts works but costs more.', 'Tracking the top two of a stream.'),
    N(7, 'Starts the second-highest frequency at 0.', '0 also means "none yet": if it stays 0, there is no second frequency.', 'A let updated in the next loop.', 'Using null for "none" works but needs extra checks.', 'Tracking the top two of a stream.'),
    N(8, 'Walks the counts of the distinct values.', 'Only the counts matter for finding the top two frequencies.', 'freq.values() gives the counts.', 'Nothing simpler.', 'Scanning a frequency table.'),
    N(9, 'Checks for a new highest frequency.', 'A bigger count pushes the old top down to second place.', 'A strict comparison with first.', 'Nothing simpler.', 'Top-two tracking.'),
    N(10, 'Moves the old highest down to second.', 'It is now the largest count below the new top.', 'A plain assignment from first.', 'Nothing simpler.', 'Top-two tracking.'),
    N(11, 'Records the new highest frequency.', 'c beat the old top.', 'A plain assignment of the count.', 'Nothing simpler.', 'Top-two tracking.'),
    N(12, 'Otherwise checks for a count strictly between second and first.', 'Equal to first is not "second"; only a lower, larger-than-second count improves it.', 'Two strict comparisons joined by &&.', 'Nothing simpler.', 'Top-two tracking with distinct levels.'),
    N(13, 'Records the new second-highest frequency.', 'c sits strictly between the two.', 'A plain assignment of the count.', 'Nothing simpler.', 'Top-two tracking.'),
    N(16, 'Starts the answer at -1.', '-1 is also the answer when no value has the second frequency.', 'A let updated in the last loop.', 'Nothing simpler.', 'Sentinel answers.'),
    N(17, 'Walks the map again with values and counts.', 'Now the answer is the smallest value with count equal to second.', 'for…of over the Map gives [value, count].', 'Nothing simpler.', 'Selecting from a frequency table.'),
    N(18, 'Checks for the second frequency and a smaller value than the current answer.', 'The tie rule picks the smallest value.', 'answer === -1 means no match yet.', 'Nothing simpler.', 'Picking a winner with a tie-break rule.'),
    N(19, 'Records x as the answer so far.', 'It is the smallest match yet.', 'A plain assignment of the value.', 'Nothing simpler.', 'Updating a running minimum.'),
    N(22, 'Returns the answer, or -1 if there was no second frequency.', 'Every value has been checked.', 'A plain return of the result.', 'Nothing else to compute.', 'The end of a selection scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(k)', reason: 'One pass to count, then two passes over the k distinct values held in the map.' },
  run({ nums }, t) {
    const freq = countInto(nums, t, 2);
    let first = 0;
    t.emit('first', 6, 'first = 0: no frequency seen yet.', hashViz(nums, freq, null, null), [['first', 0]]);
    let second = 0;
    t.emit('second', 7, 'second = 0: no second frequency yet.', hashViz(nums, freq, null, null), [['second', 0]]);
    for (const [x, c] of freq) {
      t.emit('count', 8, `Next count: ${S(x)} appears ${S(c)} time(s).`, hashViz(nums, freq, null, S(x)), [['c', c], ['first', first], ['second', second]]);
      t.emit('top?', 9, c > first ? `${S(c)} > first (${S(first)}): a new highest.` : `${S(c)} is not above first (${S(first)}).`, hashViz(nums, freq, null, S(x)), [['c', c]]);
      if (c > first) {
        second = first;
        t.emit('demote', 10, `The old highest, ${S(second)}, becomes second.`, hashViz(nums, freq, null, S(x)), [['second', second]]);
        first = c;
        t.emit('promote', 11, `first is now ${S(first)}.`, hashViz(nums, freq, null, S(x)), [['first', first]]);
      } else {
        const mid = c < first && c > second;
        t.emit('mid?', 12, mid ? `${S(c)} is below first and above second (${S(second)}).` : c === first ? `${S(c)} equals first: it is not a lower frequency.` : `${S(c)} is not above second (${S(second)}).`, hashViz(nums, freq, null, S(x)), [['c', c]]);
        if (mid) {
          second = c;
          t.emit('set-second', 13, `second = ${S(second)}.`, hashViz(nums, freq, null, S(x)), [['second', second]]);
        }
      }
    }
    let answer = -1;
    t.emit('answer', 16, `answer = -1; now look for the smallest value seen ${S(second)} time(s).`, hashViz(nums, freq, null, null), [['answer', -1], ['second', second]]);
    for (const [x, c] of freq) {
      t.emit('entry', 17, `Map entry: ${S(x)} appears ${S(c)} time(s).`, hashViz(nums, freq, null, S(x)), [['x', x], ['c', c]]);
      const hit = c === second && (answer === -1 || x < answer);
      t.emit('test', 18, hit ? `${S(x)} has the second frequency and is the smallest so far.` : c === second ? `${S(x)} has the second frequency but ${S(answer)} is smaller.` : `${S(c)} is not the second frequency ${S(second)}.`, hashViz(nums, freq, null, S(x), c === second), [['answer', answer]]);
      if (hit) {
        answer = x;
        t.emit('set', 19, `answer = ${S(answer)}.`, hashViz(nums, freq, null, S(x), true), [['answer', answer]]);
      }
    }
    t.emit('return', 22, answer === -1 ? 'Return -1: no value has a second-highest frequency.' : `Return the answer, ${S(answer)}.`, hashViz(nums, freq, null, answer === -1 ? null : S(answer)), [['answer', answer]]);
    return answer;
  },
  oracle: ({ nums }) => {
    const levels = [...new Set(nums.map((x) => nums.filter((y) => y === x).length))].sort((a, b) => b - a);
    if (levels.length < 2) return -1;
    const want = levels[1];
    return Math.min(...nums.filter((x) => nums.filter((y) => y === x).length === want));
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers, return the value whose frequency is the second highest (the highest frequency strictly below the top one). If several values share that frequency, return the smallest; if every value appears equally often, return -1.',
    inputFormat: 'A list of 1 to 16 whole numbers, each from 1 to 9,999.',
    outputFormat: 'The value with the second-highest frequency, or -1.',
    intuition: 'Count values in a map, find the two largest distinct counts, and then pick the smallest value with the second one.',
    bruteForce: 'Count each element by rescanning, then filter and pick: O(n²).',
    optimal: 'A frequency map, a one-pass top-two over its counts, and a final pass for the smallest value: O(n).',
    edgeCases: ['Every value appears equally often (including a single element): answer -1.', 'Several values share the second frequency: the smallest wins.'],
    mistakes: ['Treating a tie for the top frequency as the second frequency.', 'Returning the second most frequent element in first-seen order instead of the smallest.'],
    hints: ['Is "second highest" about values or about frequency levels?', 'How do you track the two largest numbers in one pass?'],
    interview: 'Clarify that equal top counts are not "second"; the top-two pattern appears in many problems.',
  },
  examples: [
    { name: 'Typical', raw: { nums: '1, 2, 2, 3, 3, 3' }, why: 'Top count 3 (value 3), second 2 (value 2).' },
    { name: 'Tie for top', raw: { nums: '4, 4, 5, 5, 6, 7' }, why: 'Top count 2 is shared; the second count is 1, and the smallest such value is 6.' },
    { name: 'No second', raw: { nums: '3, 3, 8, 8' }, why: 'Every value appears twice: -1.' },
  ],
  generate: genRepeats,
};

// ───────────────────────────── Sum of highest and lowest frequency ─────────────────────────────

const sumBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Count each element by rescanning',
  idea: 'For every element, scan the list to count its copies, and keep the largest and smallest counts seen. Every element is a copy of some value, so these are exactly the highest and lowest frequencies.',
  listing: `function solve({ nums }) {
  let most = 0;
  let least = Infinity;
  for (const x of nums) {
    let count = 0;
    for (const y of nums) {
      if (y === x) {
        count++;
      }
    }
    most = Math.max(most, count);
    least = Math.min(least, count);
  }
  return most + least;
}`,
  syntaxLines: [9, 10, 13, 15],
  notes: [
    listFn('adds the highest and the lowest frequency of any value'),
    N(2, 'Starts the highest frequency at 0.', 'Every real count is at least 1.', 'A let updated in the loop.', 'Nothing simpler.', 'Seeding a running maximum.'),
    N(3, 'Starts the lowest frequency at Infinity.', 'Every real count is smaller.', 'A let updated in the loop.', 'Starting at n + 1 works too.', 'Seeding a running minimum.'),
    N(4, 'Takes each element as a candidate.', 'Its value\'s frequency is a candidate for highest and lowest.', 'for…of over the list.', 'Judging each distinct value once needs a set or a map.', 'Trying every candidate.'),
    N(5, 'Starts this element\'s count at 0.', 'Copies are counted from scratch.', 'A fresh let per element.', 'A map would remember counts (the optimal approach).', 'Counting inside a nested loop.'),
    N(6, 'Scans the whole list again.', 'Every copy counts.', 'An inner for…of over the same list.', 'This rescan makes the method O(n²).', 'Nested scans over small inputs.'),
    N(7, 'Checks whether y is a copy of x.', 'Only copies count.', 'Strict equality of the two numbers.', 'Nothing simpler.', 'Matching items in a list.'),
    N(8, 'Counts the copy.', 'The test just passed.', 'count++ adds one to the counter.', 'Nothing simpler.', 'Counting matches.'),
    N(11, 'Updates the highest frequency.', 'This value\'s count might be the largest.', 'Math.max keeps the bigger number.', 'An if statement does the same.', 'Running maximum.'),
    N(12, 'Updates the lowest frequency.', 'This value\'s count might be the smallest.', 'Math.min keeps the smaller number.', 'An if statement does the same.', 'Running minimum.'),
    N(14, 'Returns the sum of the two frequencies.', 'That is what is asked for.', 'One addition of the two results.', 'Nothing else to compute.', 'Combining two scan results.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of n elements rescans all n; only a few numbers are kept.' },
  run({ nums }, t) {
    let most = 0;
    t.emit('most', 2, 'most = 0: no count seen yet.', arrayViz(nums), [['most', 0]]);
    let least = Infinity;
    t.emit('least', 3, 'least = Infinity: no count seen yet.', arrayViz(nums), [['least', 'Infinity']]);
    nums.forEach((x, i) => {
      t.emit('candidate', 4, `Element ${S(x)} at index ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['x', x]]);
      const count = scanCount(nums, x, t, { init: 5, inner: 6, test: 7, inc: 8 }, i);
      most = Math.max(most, count);
      t.emit('max', 11, `most is now ${S(most)}.`, arrayViz(nums, { marks: { i } }), [['most', most]]);
      least = Math.min(least, count);
      t.emit('min', 12, `least is now ${S(least)}.`, arrayViz(nums, { marks: { i } }), [['least', least]]);
    });
    t.emit('return', 14, `Return ${S(most)} + ${S(least)} = ${S(most + least)}.`, arrayViz(nums), [['answer', most + least]]);
    return most + least;
  },
};

export const sumHighLowFrequency: AlgorithmDef<In, number> = {
  id: 'sum-high-low-frequency',
  title: 'Sum of the highest and lowest frequency',
  source: credit(749, 'Sum of Highest and Lowest Frequency', 63, 'sum-of-highest-and-lowest-frequency'),
  family: 'hashing',
  catalogueIds: ['t0749'],
  ...numsInput,
  optimalName: 'Count once in a map, then take max and min',
  approaches: [sumBrute],
  listing: `function solve({ nums }) {
  const freq = new Map();
  for (const x of nums) {
    freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  const counts = [...freq.values()];
  return Math.max(...counts) + Math.min(...counts);
}`,
  syntaxLines: [5, 8],
  notes: [
    listFn('adds the highest and the lowest frequency of any value'),
    ...mapNotes(2),
    N(6, 'Lists the counts of the distinct values.', 'Only frequencies matter now, not which value has them.', 'Spreading freq.values() into an array.', 'Tracking max and min inside the counting loop is fiddly, since counts keep changing.', 'Turning a map\'s values into a list.'),
    N(7, 'Adds the largest and the smallest count.', 'That sum is the answer.', 'Math.max and Math.min over the list of counts.', 'One loop computing both is equivalent.', 'Range of a list of numbers.'),
  ],
  complexity: { time: 'O(n)', space: 'O(k)', reason: 'One pass to count; the k distinct counts are stored and scanned twice.' },
  run({ nums }, t) {
    const freq = countInto(nums, t, 2);
    const counts = [...freq.values()];
    t.emit('counts', 6, `The counts: ${JSON.stringify(counts)}.`, arrayViz(counts), [['counts', counts]]);
    const hi = Math.max(...counts);
    const lo = Math.min(...counts);
    t.emit('return', 7, `Highest ${S(hi)} + lowest ${S(lo)} = ${S(hi + lo)}.`, arrayViz(counts, { highlight: [counts.indexOf(hi), counts.indexOf(lo)] }), [['answer', hi + lo]]);
    return hi + lo;
  },
  oracle: ({ nums }) => {
    const sorted = [...nums].sort((a, b) => a - b);
    const runs: number[] = [];
    let run = 1;
    for (let i = 1; i <= sorted.length; i++) {
      if (i < sorted.length && sorted[i] === sorted[i - 1]) run++;
      else {
        runs.push(run);
        run = 1;
      }
    }
    runs.sort((a, b) => a - b);
    return (runs[0] ?? 0) + (runs[runs.length - 1] ?? 0);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers, find how often the most frequent value appears and how often the least frequent value appears, and return the sum of those two frequencies.',
    inputFormat: 'A list of 1 to 16 whole numbers, each from 1 to 9,999.',
    outputFormat: 'The highest frequency plus the lowest frequency.',
    intuition: 'Count every value once in a map; then the answer only needs the largest and smallest numbers in the map\'s counts.',
    bruteForce: 'Rescan the list to count each element: O(n²).',
    optimal: 'A frequency map, then max + min of its counts: O(n).',
    edgeCases: ['A single distinct value: highest and lowest are the same count, so the answer is twice it.', 'All values different: 1 + 1 = 2.'],
    mistakes: ['Adding the values instead of their frequencies.', 'Starting the lowest frequency at 0, which can never be beaten.'],
    hints: ['What do you need to know about each distinct value?', 'Once you have all counts, what is left is a max and a min.'],
    interview: 'A warm-up for frequency maps; mention a counting array when values are bounded.',
  },
  examples: [
    { name: 'Typical', raw: { nums: '1, 2, 2, 3, 3, 3' }, why: 'Highest 3, lowest 1: 4.' },
    { name: 'Ties', raw: { nums: '4, 4, 5, 5, 6' }, why: 'Highest 2, lowest 1: 3.' },
    { name: 'One value', raw: { nums: '9, 9, 9' }, why: 'Highest and lowest are both 3: 6.' },
  ],
  generate: genRepeats,
};
