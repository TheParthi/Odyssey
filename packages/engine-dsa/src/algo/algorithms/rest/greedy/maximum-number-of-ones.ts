import type { Parsed } from '../../../types.js';
import { N, S, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly width: number;
  readonly height: number;
  readonly side: number;
  readonly maxOnes: number;
}

const header = solveNote(
  'returns the most 1s a height × width grid can hold when every side × side square inside it holds at most maxOnes 1s',
  'width, height, side and maxOnes',
  'A plain function; only four numbers come in and one number goes out.',
  'Repeating patterns under a local limit: tiles, seat plans, sensor layouts where every window has a cap.',
);

export const maximumNumberOfOnes = problem<In, number>({
  id: 'maximum-number-of-ones',
  title: 'Maximum Number of Ones',
  source: restCredit(567, 'Maximum Number of Ones', [
    tufPage('maximum-number-of-ones', 'Maximum Number of Ones'),
    doocs(1183, 'Maximum Number of Ones'),
    leetcode('maximum-number-of-ones', 1183, 'Maximum Number of Ones'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0567'],
  fields: [
    { name: 'width', label: 'Width (columns)', hint: 'A whole number from 1 to 5.' },
    { name: 'height', label: 'Height (rows)', hint: 'A whole number from 1 to 5.' },
    { name: 'side', label: 'Square side', hint: 'A whole number from 1 to 4, and at most the width and the height.' },
    { name: 'maxOnes', label: 'Most 1s per square', hint: 'A whole number from 0 to side × side.' },
  ],
  limits: 'width and height 1–5; side 1–4 and no larger than width or height; maxOnes 0 to side². (The original allows width and height up to 100 with side up to their size.)',
  parse(raw): Parsed<In> {
    const w = intValue(raw['width'], 'width', 1, 5);
    if (!w.ok) return w;
    const h = intValue(raw['height'], 'height', 1, 5);
    if (!h.ok) return h;
    const s = intValue(raw['side'], 'side', 1, Math.min(4, w.input, h.input));
    if (!s.ok) return s;
    const m = intValue(raw['maxOnes'], 'maxOnes', 0, s.input * s.input);
    if (!m.ok) return m;
    return { ok: true, input: { width: w.input, height: h.input, side: s.input, maxOnes: m.input } };
  },
  oracle({ width, height, side, maxOnes }) {
    const sizes: number[] = [];
    for (let a = 0; a < side; a++) {
      for (let b = 0; b < side; b++) sizes.push(Math.floor((height - 1 - a) / side + 1) * Math.floor((width - 1 - b) / side + 1));
    }
    sizes.sort((x, y) => y - x);
    return sizes.slice(0, maxOnes).reduce((t, x) => t + x, 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const { width, height, side } = input;
    const cells = Array.from({ length: height }, (_, r) => Array.from({ length: width }, (_, c) => S((r % side) * side + (c % side))));
    const a = typeof v['a'] === 'number' ? v['a'] : null;
    const b = typeof v['b'] === 'number' ? v['b'] : null;
    const r0 = typeof v['r'] === 'number' && v['r'] < height ? v['r'] : null;
    const c0 = typeof v['c'] === 'number' && v['c'] < width ? v['c'] : null;
    const tones = cells.map((row, r) => row.map((_, c) => (a !== null && b !== null && a < side && b < side && r % side === a && c % side === b ? ('on' as const) : ('plain' as const))));
    return gridViz(cells, {
      tones,
      rowLabels: cells.map((_, r) => `row ${S(r)}`),
      colLabels: (cells[0] ?? []).map((_, c) => `col ${S(c)}`),
      current: r0 !== null && c0 !== null ? [r0, c0] : null,
      depsLabel: 'cells show their position class (row mod side, col mod side) as one number',
    });
  },
  brute: {
    name: 'Scan the grid once per position class, then pick the biggest classes',
    idea: 'Cells whose row and column leave the same remainders mod side always share a square position, so one choice covers them all. For each of the side² classes scan the whole grid to count its cells, then pick the maxOnes biggest classes one at a time.',
    watch: ['a', 'b', 'r', 'c', 'cnt', 'counts', 'pick', 'k', 'best', 'total'],
    listing: `function solve({ width, height, side, maxOnes }) {
  const counts = [];
  let a = 0;
  let b = 0;
  let r = 0;
  let c = 0;
  let cnt = 0;
  for (a = 0; a < side; a++) {
    for (b = 0; b < side; b++) {
      cnt = 0;
      for (r = 0; r < height; r++) {
        for (c = 0; c < width; c++) {
          if (r % side === a && c % side === b) cnt++;
        }
      }
      counts.push(cnt);
    }
  }
  let total = 0;
  let pick = 0;
  let best = 0;
  let k = 0;
  for (pick = 0; pick < maxOnes; pick++) {
    best = 0;
    for (k = 1; k < counts.length; k++) {
      if (counts[k] > counts[best]) best = k;
    }
    total += counts[best];
    counts[best] = -1;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts counts, the size of each position class, empty.', 'The answer is built from the biggest classes, so their sizes are needed first.', 'One entry per class, pushed in the order a, b.', 'A two-dimensional table would work and read the same.', 'Collecting a score per group before choosing.'),
      N(3, 'Declares a, the row remainder of the class being counted.', 'Declaring it before the loop keeps it visible in every step.', 'The outer for loop sets it from 0 to side - 1.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Declares b, the column remainder of the class being counted.', 'Together a and b name one position inside a side × side square.', 'The second for loop sets it.', 'One index a * side + b would also do.', 'Loop counters shown in a trace.'),
      N(5, 'Declares r, the grid row being scanned.', 'Declaring it once keeps it visible in the trace.', 'The row loop sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(6, 'Declares c, the grid column being scanned.', 'Declaring it once keeps it visible in the trace.', 'The column loop sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(7, 'Declares cnt, the cells found in the current class.', 'Each class gets its own count.', 'Reset to 0 for each class.', 'Pushing a 0 and incrementing the last entry works too.', 'Counting with a scan.'),
      N(8, 'Picks the row remainder a of a class.', 'Every square holds exactly one cell of each (a, b) class.', 'a runs from 0 to side - 1.', 'Looping over the grid first and grouping is the faster way (see the optimal approach).', 'Enumerating groups.'),
      N(9, 'Picks the column remainder b of a class.', 'With a, it fixes one position inside every square.', 'b runs from 0 to side - 1.', 'Swapping the a and b loops changes only the order of counts.', 'Enumerating groups.'),
      N(10, 'Resets the count for class (a, b).', 'The previous class\'s count must not carry over.', 'A plain assignment of 0.', 'Declaring cnt inside the loop would do the same.', 'Resetting an accumulator.'),
      N(11, 'Scans every row r of the grid.', 'Cells of this class can be in any row with remainder a.', 'r runs from 0 to height - 1.', 'Starting at a and stepping by side would skip the misses; this brute force does not.', 'A full scan per group: the slow, obvious way.'),
      N(12, 'Scans every column c of row r.', 'Every cell is tested against the class.', 'c runs from 0 to width - 1.', 'Stepping by side from b would skip the misses.', 'A full scan per group.'),
      N(13, 'Counts the cell when both remainders match the class.', 'Such a cell sits at the same place inside every square that contains it, so it can copy the class\'s choice.', 'Two % tests joined with &&; cnt grows by one on a match.', 'A formula, floor((height - 1 - a) / side) + 1 rows times the same for columns, skips the scan.', 'Testing membership in a residue class.'),
      N(16, 'Stores the class size.', 'Making this class a 1 puts that many 1s in the grid.', 'push appends it to counts.', 'Writing counts[a * side + b] is the same place.', 'Recording a group\'s score.'),
      N(19, 'Starts the total of 1s at 0.', 'Chosen classes add their sizes to it.', 'A plain assignment.', 'Summing at the end from a list of choices also works.', 'An accumulator for the answer.'),
      N(20, 'Declares pick, how many classes have been chosen.', 'Exactly maxOnes classes may be made 1s.', 'The for loop below sets it.', 'A while loop with a counter is the same.', 'Loop counters shown in a trace.'),
      N(21, 'Declares best, the index of the biggest class left.', 'Each round chooses the biggest remaining class.', 'Reset at the start of every round.', 'Sorting the sizes once avoids the repeated search.', 'Selection by repeated maximum.'),
      N(22, 'Declares k, the class being compared.', 'Declaring it once keeps it visible in the trace.', 'The inner for loop sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(23, 'Repeats once for each 1 allowed per square.', 'Each square may hold maxOnes 1s, so maxOnes classes can be made 1s.', 'pick runs from 0 to maxOnes - 1; with maxOnes = 0 nothing is picked.', 'A heap of the sizes would pick each one in O(log) time.', 'Choosing the top k items one by one.'),
      N(24, 'Starts the search for the biggest class at class 0.', 'Used classes hold -1, so any unused one beats them.', 'best = 0 is a starting guess that the scan improves.', 'Starting at -1 needs an extra check in the comparison.', 'The start of a maximum search.'),
      N(25, 'Compares every other class with the best so far.', 'The biggest unused class gives the most 1s.', 'k runs from 1 to the last class.', 'Keeping the sizes sorted would make this one step.', 'Linear search for a maximum.'),
      N(26, 'Moves best to class k when k is bigger.', 'Only a strictly bigger class replaces the current best.', 'A single comparison of two sizes.', 'Using >= picks the last of equal sizes instead; the total is the same.', 'Updating a running maximum index.'),
      N(28, 'Adds the chosen class\'s size to the total.', 'Making that class 1 puts one 1 in each of its cells.', 'counts[best] is the number of cells in the class.', 'Storing the chosen classes and summing later works too.', 'Greedy: take the biggest gain each time.'),
      N(29, 'Marks the chosen class as used.', 'A class can only be chosen once.', '-1 is smaller than any real size, so it never wins again.', 'A separate used array keeps the sizes intact.', 'Removing an item from a selection pool.'),
      N(31, 'Returns the most 1s the grid can hold.', 'The maxOnes biggest classes have been added up.', 'total is the answer.', 'Returning the chosen classes would show the layout as well.', 'The end of a greedy selection.'),
    ],
    complexity: { time: 'O(s²·w·h + maxOnes·s²)', space: 'O(s²)', reason: 'Each of the s² classes scans all w·h cells, then each of the maxOnes picks scans the s² sizes; only the sizes are stored.' },
  },
  optimal: {
    name: 'Count classes in one pass, sort, take the top',
    idea: 'Walk the grid once and add each cell to its class (row mod side, column mod side). Sort the class sizes from biggest to smallest and add up the first maxOnes of them.',
    watch: ['r', 'c', 'counts', 'k', 'total'],
    listing: `function solve({ width, height, side, maxOnes }) {
  const counts = new Array(side * side).fill(0);
  let r = 0;
  let c = 0;
  for (r = 0; r < height; r++) {
    for (c = 0; c < width; c++) {
      counts[(r % side) * side + (c % side)]++;
    }
  }
  counts.sort((x, y) => y - x);
  let total = 0;
  let k = 0;
  for (k = 0; k < maxOnes; k++) {
    total += counts[k];
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Makes one counter per position class, all 0.', 'There are side × side positions inside a square, one class each.', 'An array of side² zeros; class (a, b) lives at index a * side + b.', 'A map keyed by "a,b" works but is slower.', 'Bucket counting with a flat index.'),
      N(3, 'Declares r, the row being read.', 'Declaring it outside the loop keeps it visible in the trace.', 'The row loop sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Declares c, the column being read.', 'Declaring it outside the loop keeps it visible in the trace.', 'The column loop sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Visits every row once.', 'Each cell belongs to exactly one class, so one visit per cell is enough.', 'r runs from 0 to height - 1.', 'The closed formula per class skips the scan, at O(s²).', 'A single pass over a grid.'),
      N(6, 'Visits every column of row r.', 'Every cell has to be added to its class.', 'c runs from 0 to width - 1.', 'Swapping the row and column loops gives the same counts.', 'A single pass over a grid.'),
      N(7, 'Adds cell (r, c) to its class.', 'Cells with the same remainders sit at the same spot in every square that contains them.', 'The class index is (r mod side) * side + (c mod side).', 'Testing each class separately is the brute force\'s repeated scan.', 'Grouping by remainder.'),
      N(10, 'Sorts the class sizes, biggest first.', 'The best classes to fill with 1s are the biggest ones.', 'sort with y - x orders numbers from large to small.', 'A partial selection would pick the top maxOnes in O(s²) without a full sort.', 'Greedy: rank the options by value.'),
      N(11, 'Starts the total at 0.', 'The chosen class sizes are added to it.', 'A plain assignment.', 'reduce over a slice does the same in one line.', 'An accumulator for the answer.'),
      N(12, 'Declares k, the rank of the class being added.', 'Declaring it outside the loop keeps it visible in the trace.', 'The for loop sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(13, 'Takes the maxOnes biggest classes.', 'Every square holds one cell of each class, so choosing maxOnes classes keeps each square at maxOnes 1s.', 'k runs from 0 to maxOnes - 1; maxOnes is never more than side².', 'Choosing more classes would break the limit in some square.', 'Summing the top k of a sorted list.'),
      N(14, 'Adds the k-th biggest class size.', 'Making that class all 1s adds one 1 per cell in it.', 'counts[k] is a size in the sorted list.', 'Keeping a running list of choices would show the layout too.', 'Summing a prefix.'),
      N(16, 'Returns the most 1s possible.', 'No arrangement can do better: every square has one cell from each class, so a grid that keeps every square legal can never beat filling the biggest maxOnes classes.', 'total is the sum of the biggest maxOnes class sizes.', 'Returning the grid itself would need it built from the chosen classes.', 'The end of a greedy selection.'),
    ],
    complexity: { time: 'O(w·h + s² log s)', space: 'O(s²)', reason: 'One pass over the w·h cells fills the counters; sorting the s² sizes costs O(s² log s), which is at most O(w·h · log) and usually far less.' },
  },
  teaching: {
    statement: 'Build a grid with height rows and width columns, filled with 0s and 1s. The rule: every side × side square inside the grid (at any position) may hold at most maxOnes 1s. What is the largest number of 1s the whole grid can hold?',
    inputFormat: 'width and height: the grid size. side: the square size (at most width and height). maxOnes: the limit per square (0 to side²).',
    outputFormat: 'One number: the largest possible count of 1s in the grid.',
    intuition: 'Label each cell by (row mod side, column mod side). Any side × side square holds exactly one cell of each label. So if you choose maxOnes labels and put 1s on every cell with those labels, every square has exactly maxOnes 1s. To get the most 1s, choose the labels that cover the most cells.',
    bruteForce: 'For each of the side² labels, scan the whole grid to count its cells; then pick the biggest label maxOnes times. O(s²·w·h).',
    optimal: 'One pass over the grid counts all labels at once; sort the counts and add the first maxOnes. O(w·h + s² log s) time, O(s²) memory.',
    edgeCases: ['maxOnes = 0: the answer is 0.', 'maxOnes = side²: no limit at all, every cell can be 1, so width × height.', 'side = 1: each single cell is a square, so the answer is maxOnes × width × height.', 'side equal to both width and height: the whole grid is one square, so the answer is maxOnes.'],
    mistakes: ['Filling the top-left square greedily and copying it without choosing the labels by size: the corner labels cover more cells.', 'Mixing up rows and columns when counting cells per label.', 'Counting how many squares exist instead of how many cells each label covers.'],
    hints: ['Look at the cells that sit at the same spot inside different squares. Why can they always share a value?', 'If one label covers 9 cells and another covers 6, which one should be a 1?'],
    interview: 'Explain the label (remainder) trick and why every square meets each label once; then the greedy pick of the largest labels. Mention the O(s²) closed formula for each label\'s size as an improvement on scanning the grid.',
  },
  examples: [
    { name: 'One 1 per 2 × 2 square', raw: { width: '5', height: '4', side: '2', maxOnes: '1' }, why: 'Labels with column remainder 0 cover 6 cells, the others 4, so one label of 6 cells wins.' },
    { name: 'Uneven 3 × 3 labels', raw: { width: '5', height: '5', side: '3', maxOnes: '4' }, why: 'Rows and columns with remainder 0 or 1 appear twice, remainder 2 once; four labels cover 4 cells each, so the answer is 4 × 4 = 16 out of 25 cells.' },
    { name: 'No limit at all', raw: { width: '4', height: '4', side: '4', maxOnes: '16' }, why: 'maxOnes = side², so every cell can be 1: 16.' },
    { name: 'No 1s allowed', raw: { width: '3', height: '2', side: '1', maxOnes: '0' }, why: 'maxOnes = 0 forces an empty grid; the picking loops never run.' },
  ],
  generate(rand) {
    const width = randInt(rand, 1, 5);
    const height = randInt(rand, 1, 5);
    const side = randInt(rand, 1, Math.min(4, width, height));
    return { width: S(width), height: S(height), side: S(side), maxOnes: S(randInt(rand, 0, side * side)) };
  },
});
