import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, nums, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly colors: number[];
}

const header = solveNote(
  'returns the fewest painting rounds that can produce the final strip colors, or -1 when no painting process can produce it',
  'colors',
  'A plain function is enough: the work is two scans over the strip with a couple of arrays.',
  'Layered drawings, nested brackets, or windows stacked on a screen: anything where later layers cover earlier ones.',
);

export const minimumRoundsToRecreateA1dPainting = problem<In, number>({
  id: 'minimum-rounds-to-recreate-a-1d-painting',
  title: 'Minimum Rounds to Recreate a 1D Painting',
  source: restCredit(1305, 'Minimum Rounds to Recreate a 1D Painting', [
    page('TakeUForward practice page: "Minimum Rounds to Recreate a 1D Painting"', 'https://takeuforward.org/practice/dsa/minimum-rounds-to-recreate-a-1d-painting'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t1305'],
  fields: [{ name: 'colors', label: 'Final strip', hint: '1 to 10 whole numbers, each from 0 to the strip length. 0 is a blank cell.' }],
  limits: '1–10 cells, each from 0 to the number of cells. (The original allows up to 100,000 cells; ten keeps every step readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['colors'], 'colors', { min: 1, max: 10, lo: 0, hi: 10 });
    if (!a.ok) return a;
    const big = a.input.find((x) => x > a.input.length);
    if (big !== undefined) return err('colors', `${S(big)} is larger than the strip length ${S(a.input.length)}; colors run from 0 to the length.`);
    return { ok: true, input: { colors: a.input } };
  },
  oracle({ colors }) {
    const spans: Array<[number, number]> = [];
    for (let c = 1; c <= colors.length; c++) {
      const lo = colors.indexOf(c);
      if (lo >= 0) spans.push([lo, colors.lastIndexOf(c)]);
    }
    for (const [s1, e1] of spans) for (const [s2, e2] of spans) if (s1 < s2 && s2 <= e1 && e1 < e2) return -1;
    let most = 0;
    for (let p = 0; p < colors.length; p++) {
      const cover = spans.filter(([s, e]) => s <= p && p <= e).length;
      if (colors[p] === 0 && cover > 0) return -1;
      most = Math.max(most, cover);
    }
    return most;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.colors.length) marks['i'] = v['i'];
    const first = nums(v['first']);
    const last = nums(v['last']);
    const c = typeof v['c'] === 'number' ? v['c'] : -1;
    const range: [number, number] | null = c > 0 && (first[c] ?? -1) >= 0 ? [first[c] ?? 0, last[c] ?? 0] : null;
    return arrayViz(input.colors, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Compare every pair of colours',
    idea: 'Each colour must have been painted over at least the stretch from its first to its last visible cell. Check each stretch for a blank cell, check every pair of stretches for a partial overlap (impossible), and count for each colour how many stretches contain it; the deepest nesting is the answer.',
    watch: ['n', 'first', 'last', 'i', 'c', 'd', 'depth', 'best'],
    listing: `function solve({ colors }) {
  const n = colors.length;
  const first = new Array(n + 1).fill(-1);
  const last = new Array(n + 1).fill(-1);
  for (let i = 0; i < n; i++) {
    const c = colors[i];
    if (first[c] === -1) {
      first[c] = i;
    }
    last[c] = i;
  }
  let best = 0;
  for (let c = 1; c <= n; c++) {
    if (first[c] === -1) {
      continue;
    }
    for (let i = first[c]; i <= last[c]; i++) {
      if (colors[i] === 0) {
        return -1;
      }
    }
    let depth = 0;
    for (let d = 1; d <= n; d++) {
      if (first[d] === -1) {
        continue;
      }
      if (first[d] < first[c] && first[c] <= last[d] && last[d] < last[c]) {
        return -1;
      }
      if (first[d] <= first[c] && last[c] <= last[d]) {
        depth++;
      }
    }
    best = Math.max(best, depth);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the strip length as n.', 'Colours run from 0 to n, so n sizes the tables below.', 'Reads colors.length once.', 'Reading colors.length everywhere works too but is noisier.', 'Naming a size that several loops use.'),
      N(3, 'Makes a table of each colour\'s first visible cell, all -1 for now.', 'The leftmost cell showing a colour is where its stroke must start at the latest.', 'An array of n + 1 slots, one per possible colour, filled with -1 for "not seen".', 'A Map from colour to position works too but an array is direct for colours 0..n.', 'Recording first occurrences in one pass.'),
      N(4, 'Makes a table of each colour\'s last visible cell, all -1 for now.', 'The rightmost cell showing a colour is where its stroke must end at the earliest.', 'Same shape as the first table.', 'Storing [first, last] pairs in one array would also work.', 'Recording last occurrences in one pass.'),
      N(5, 'Walks over every cell of the strip.', 'Every cell can be a first or last occurrence of its colour.', 'i runs from 0 to n - 1.', 'indexOf and lastIndexOf per colour cost O(n) each, O(n²) in total.', 'Building occurrence tables in a single scan.'),
      N(6, 'Reads the colour of this cell as c.', 'c picks the table slots to update.', 'A plain array read.', 'Indexing with colors[i] inline works but repeats the read.', 'Naming the value under the cursor.'),
      N(7, 'Checks whether this is the first time c is seen.', 'Only the first sighting sets the start.', 'A slot still holding -1 means "not seen yet".', 'Scanning right to left would make the last write the first occurrence instead.', 'Detecting a first occurrence.'),
      N(8, 'Records i as the first cell of colour c.', 'Nothing to the left showed c.', 'A plain assignment into the table.', 'Nothing simpler: the position is known.', 'Saving a first occurrence.'),
      N(10, 'Records i as the latest cell of colour c so far.', 'After the scan this holds the last cell showing c.', 'Overwritten on every sighting, so the final value is the rightmost.', 'Scanning from the right and writing only once would also work.', 'Saving a last occurrence by overwriting.'),
      N(12, 'Starts the answer at 0 rounds.', 'A strip with no colour at all needs no painting.', 'Every colour seen raises it to at least 1.', 'Starting at 1 would be wrong for an all-blank strip.', 'A running maximum with a neutral start.'),
      N(13, 'Takes each possible colour c in turn.', 'Each visible colour needs its own checks and its own nesting depth.', 'c runs from 1 to n; 0 is blank, not a colour.', 'Looping only over colours that appear needs a list of them first.', 'The outer loop of an all-pairs check.'),
      N(14, 'Checks whether colour c never appears.', 'A colour that is not visible needs no stroke, or its stroke was fully covered; either way it changes nothing.', 'first[c] is still -1 for a colour never seen.', 'Building a list of seen colours first avoids the test.', 'Skipping unused slots in a table.'),
      N(15, 'Skips colour c because it is not on the strip.', 'There is nothing to check or count for it.', 'continue jumps to the next c.', 'Wrapping the rest of the body in an if works too, with deeper indentation.', 'Skipping an empty table slot.'),
      N(17, 'Walks over every cell between c\'s first and last appearance.', 'c\'s stroke covered that whole stretch, so none of those cells can be blank.', 'i runs from first[c] to last[c] inclusive.', 'A prefix count of zeros answers each stretch in O(1).', 'Checking a range for a forbidden value.'),
      N(18, 'Checks whether this cell inside c\'s stretch is blank.', 'A painted cell can be repainted but never becomes blank again.', 'A comparison with 0.', 'Checking zeros once with a stack, as the optimal does, avoids repeating ranges.', 'Spotting a contradiction early.'),
      N(19, 'Returns -1: a blank cell lies under colour c\'s stroke.', 'No order of painting can leave that cell blank.', 'Stops the whole search immediately.', 'Recording a flag and checking it later wastes the remaining work.', 'Reporting an impossible input.'),
      N(22, 'Starts c\'s nesting depth at 0.', 'depth counts how many strokes cover c\'s whole stretch, c itself included.', 'Raised once for each such colour.', 'Starting at 1 and skipping c itself does the same.', 'Counting with a fresh counter per item.'),
      N(23, 'Takes each possible other colour d.', 'Every other stroke may cross c, contain c, or be unrelated.', 'd runs from 1 to n, c included.', 'Sorting the strokes by start would cut down the pairs to check.', 'The inner loop of an all-pairs check.'),
      N(24, 'Checks whether colour d never appears.', 'An invisible colour cannot conflict with c or contain it.', 'first[d] is -1 when d was never seen.', 'Same skip as for c.', 'Skipping unused slots in a table.'),
      N(25, 'Skips colour d because it is not on the strip.', 'Nothing to compare.', 'continue jumps to the next d.', 'Same skip as for c.', 'Skipping an empty table slot.'),
      N(27, 'Checks whether d starts before c and ends inside c (a partial overlap).', 'Then d shows inside c\'s stretch and c shows inside d\'s, so each must be painted after the other: impossible.', 'd starts left of c, c starts within d, and d ends before c does.', 'The mirror case is caught when the roles of c and d are swapped.', 'Detecting crossing intervals.'),
      N(28, 'Returns -1 because two strokes cross.', 'No painting order can produce two crossing visible stretches.', 'Stops the whole search immediately.', 'Nothing simpler: the input is impossible.', 'Reporting an impossible input.'),
      N(30, 'Checks whether d\'s stretch contains c\'s stretch.', 'Then d must have been painted before c, in an earlier round.', 'd starts at or before c and ends at or after c; c contains itself.', 'Counting with a stack while scanning, as the optimal does, gets the same depth.', 'Testing interval containment.'),
      N(31, 'Adds one to c\'s nesting depth.', 'Each containing stroke needs its own earlier round.', 'depth grows by one.', 'Collecting the containing colours in a list would show which ones they are.', 'Counting matches.'),
      N(34, 'Keeps the deepest nesting seen so far.', 'The colour under the most layers needs that many rounds; strokes at the same depth never overlap, so that many is enough.', 'Math.max of best and depth.', 'An if (depth > best) does the same.', 'Updating a running maximum.'),
      N(36, 'Returns the deepest nesting: the fewest rounds.', 'Every check passed, so a painting exists, and its rounds are the nesting levels.', 'best is 0 for an all-blank strip.', 'Returning the layer of each colour is a different question.', 'The end of an exhaustive check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Every pair of colours is compared and every stretch is rescanned for blanks; the two occurrence tables take n + 1 slots each.' },
  },
  optimal: {
    name: 'Scan once with a stack of open colours',
    idea: 'Read the strip left to right, keeping a stack of colours whose stroke has started but not ended. A new colour opens on top; a colour seen again must be on top (otherwise strokes cross); a colour seen for the last time closes. A blank cell while a stroke is open is impossible. The tallest the stack gets is the answer.',
    watch: ['first', 'last', 'i', 'c', 'open', 'best'],
    listing: `function solve({ colors }) {
  const n = colors.length;
  const first = new Array(n + 1).fill(-1);
  const last = new Array(n + 1).fill(-1);
  for (let i = 0; i < n; i++) {
    if (first[colors[i]] === -1) {
      first[colors[i]] = i;
    }
    last[colors[i]] = i;
  }
  const open = [];
  let best = 0;
  for (let i = 0; i < n; i++) {
    const c = colors[i];
    if (c === 0) {
      if (open.length > 0) {
        return -1;
      }
      continue;
    }
    if (first[c] === i) {
      open.push(c);
      best = Math.max(best, open.length);
    } else if (open[open.length - 1] !== c) {
      return -1;
    }
    if (last[c] === i) {
      open.pop();
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the strip length as n.', 'Colours run from 0 to n, so n sizes the tables.', 'Reads colors.length once.', 'Reading colors.length each time works too.', 'Naming a size that several loops use.'),
      N(3, 'Makes a table of each colour\'s first visible cell, all -1 for now.', 'The scan must know when a colour\'s stroke opens.', 'An array of n + 1 slots filled with -1.', 'A Map works too; an array is direct for colours 0..n.', 'Precomputing first occurrences.'),
      N(4, 'Makes a table of each colour\'s last visible cell.', 'The scan must know when a colour\'s stroke closes.', 'Same shape as the first table.', 'Counting remaining sightings per colour would also tell when it closes.', 'Precomputing last occurrences.'),
      N(5, 'Walks over every cell to fill both tables.', 'One pass finds every first and last sighting.', 'i runs from 0 to n - 1.', 'indexOf per colour would cost O(n²).', 'Building occurrence tables in a single scan.'),
      N(6, 'Checks whether this cell\'s colour is being seen for the first time.', 'Only the first sighting sets the start.', 'The slot still holds -1 until the colour is seen.', 'Scanning from the right reverses which write sticks.', 'Detecting a first occurrence.'),
      N(7, 'Records i as the first cell of this colour.', 'Nothing to the left showed it.', 'A plain assignment.', 'Nothing simpler.', 'Saving a first occurrence.'),
      N(9, 'Records i as the latest cell of this colour so far.', 'After the scan it holds the rightmost sighting.', 'Overwritten on every sighting.', 'Scanning from the right would write it once.', 'Saving a last occurrence by overwriting.'),
      N(11, 'Starts an empty stack of open strokes.', 'The stack holds colours whose stretch has begun but not ended, innermost on top.', 'A plain array used with push and pop.', 'A counter alone could not tell whether the right colour is on top.', 'Matching nested pairs, like brackets.'),
      N(12, 'Starts the answer at 0 rounds.', 'An all-blank strip needs no painting.', 'Raised to the stack height whenever a stroke opens.', 'Starting at 1 would be wrong for an all-blank strip.', 'A running maximum with a neutral start.'),
      N(13, 'Walks over the strip from left to right.', 'Each cell opens, continues or closes a stroke.', 'i runs from 0 to n - 1.', 'Nothing faster: every cell must be read.', 'A single left-to-right scan with a stack.'),
      N(14, 'Reads the colour of this cell as c.', 'c decides what happens to the stack.', 'A plain array read.', 'Reading colors[i] inline repeats it.', 'Naming the value under the cursor.'),
      N(15, 'Checks whether this cell is blank.', 'A blank cell is only possible where no stroke passes.', 'A comparison with 0.', 'Nothing simpler.', 'Handling the special value first.'),
      N(16, 'Checks whether some stroke is still open over this blank cell.', 'An open stroke covers this cell, so it cannot be blank.', 'A non-empty stack means a stretch has started and not ended.', 'Checking zeros against every stretch, as the brute force does, costs more.', 'Using the stack to know what covers a position.'),
      N(17, 'Returns -1: a blank cell sits under an open stroke.', 'No painting can leave a covered cell blank.', 'Stops the scan at once with the answer.', 'Nothing simpler: the input is impossible.', 'Reporting an impossible input.'),
      N(19, 'Moves on: a blank cell outside every stroke is fine.', 'It was simply never painted.', 'continue jumps to the next cell.', 'An else around the rest of the body does the same.', 'Skipping a cell that needs no work.'),
      N(21, 'Checks whether this is c\'s first sighting.', 'Then c\'s stroke opens here, inside whatever is open now.', 'Compares the first table with i.', 'A "seen" flag per colour works too.', 'Detecting the opening of a pair.'),
      N(22, 'Opens c\'s stroke by pushing it on the stack.', 'c lies inside every stroke still open, so it needs a later round than all of them.', 'push adds c on top.', 'Storing the depth per colour would also allow listing the rounds.', 'Pushing an opening bracket.'),
      N(23, 'Keeps the tallest the stack has been.', 'The stack height is c\'s nesting depth, the round it must be painted in.', 'Math.max of best and the stack length.', 'An if (open.length > best) does the same.', 'Tracking the maximum depth of nesting.'),
      N(24, 'Otherwise, checks that c is the innermost open stroke.', 'If another colour opened after c and is still open, that colour shows inside c and c shows inside it: crossing strokes.', 'Compares the top of the stack with c; runs only when c is not new.', 'Searching the whole stack would not catch the crossing faster.', 'Checking that brackets close in the right order.'),
      N(25, 'Returns -1 because two strokes cross.', 'No painting order produces crossing visible stretches.', 'Stops the scan at once with the answer.', 'Nothing simpler: the input is impossible.', 'Reporting an impossible input.'),
      N(27, 'Checks whether this is c\'s last sighting.', 'Then c\'s stroke ends here.', 'Compares the last table with i.', 'Counting down remaining sightings works too.', 'Detecting the closing of a pair.'),
      N(28, 'Closes c\'s stroke by popping it off the stack.', 'Cells to the right are no longer covered by c.', 'pop removes the top, which is c (checked above or just pushed).', 'Nothing simpler.', 'Popping a closing bracket.'),
      N(31, 'Returns the greatest nesting depth: the fewest rounds.', 'Strokes at the same depth never overlap, so one round per depth is enough, and a colour at depth k needs k rounds.', 'best is 0 when the strip is all blank.', 'Returning the stack heights per colour would give a full schedule.', 'The end of a stack-based scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two scans over the strip, each doing O(1) stack work per cell; the tables and the stack hold at most n + 1 entries.' },
  },
  teaching: {
    statement: 'A strip of n cells was painted in rounds. Each colour (1 to n) was used for at most one continuous stroke, and later strokes may cover earlier ones partly or fully. In one round several strokes may be painted at once, but they must not overlap each other. You see only the final strip, where 0 means a cell was never painted. Find the fewest rounds that could produce it, or -1 if no painting process can.',
    inputFormat: 'colors: n whole numbers, each from 0 to n; 0 is a blank cell.',
    outputFormat: 'One number: the fewest rounds, or -1 if the strip is impossible.',
    intuition: 'A colour\'s stroke covered at least the stretch from its first to its last visible cell. Any colour visible inside that stretch was painted later. So visible stretches must nest like brackets; two that cross, or a blank cell under a stretch, make the strip impossible. A colour nested k deep needs k rounds, and strokes at equal depth never touch, so the deepest nesting is the answer.',
    bruteForce: 'Find each colour\'s stretch, rescan it for blanks, compare every pair for crossings, and count the stretches containing each colour: O(n²).',
    optimal: 'Scan once with a stack of open stretches: push at a first sighting, require the colour to be on top when it reappears, pop at its last sighting, and reject a blank cell while the stack is not empty. The tallest stack is the answer: O(n).',
    edgeCases: ['A single cell: blank needs 0 rounds, a colour needs 1.', 'An all-blank strip needs 0 rounds.', 'A blank cell between two cells of the same colour: impossible (-1).', 'Two colours alternating, like 3 2 3 2: their stretches cross, so -1.', 'With up to 100,000 cells (original), the pairwise check is too slow; the stack scan is needed.'],
    mistakes: ['Counting distinct colours instead of nesting depth (side-by-side strokes share a round).', 'Forgetting that a blank cell inside a stretch makes the strip impossible.', 'Missing crossings by only checking that each colour\'s cells are contiguous.'],
    hints: ['Over which cells must colour c\'s stroke have passed?', 'If colour d shows inside c\'s stretch, which was painted first?', 'Does this look like matching brackets?'],
    interview: 'Turn the picture into intervals (first to last sighting), argue that they must nest, then reduce the answer to the maximum nesting depth; the stack scan is the bracket-matching check. Mention the -1 cases explicitly.',
  },
  examples: [
    { name: 'One stroke over another', raw: { colors: '2, 2, 5, 3, 5, 0, 1' }, why: 'Colour 5 spans cells 2–4 and colour 3 shows inside it, so 3 came later: 2 rounds. Colours 2 and 1 fit into the first round beside 5.' },
    { name: 'Three layers deep', raw: { colors: '4, 1, 6, 6, 1, 4, 0' }, why: 'Colour 6 sits inside 1, which sits inside 4: 3 rounds.' },
    { name: 'Crossing strokes', raw: { colors: '3, 2, 3, 2' }, why: 'Each colour shows inside the other\'s stretch, so neither can be first: -1.' },
    { name: 'A gap inside a stroke', raw: { colors: '1, 0, 1' }, why: 'Colour 1 must cover the middle cell, which can then never be blank: -1.' },
    { name: 'Nothing painted', raw: { colors: '0, 0' }, why: 'An all-blank strip needs 0 rounds.' },
    { name: 'One cell', raw: { colors: '1' }, why: 'The smallest strip: one stroke, one round.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 4 : 10);
    if (rand() < 0.3) return { colors: Array.from({ length: n }, (): number => randInt(rand, 0, n)).join(', ') };
    const strip: number[] = Array.from({ length: n }, (): number => 0);
    const strokes = randInt(rand, 0, n);
    const used: number[] = [];
    for (let k = 0; k < strokes; k++) {
      const color = randInt(rand, 1, n);
      if (used.includes(color)) continue;
      used.push(color);
      const a = randInt(rand, 0, n - 1);
      const b = randInt(rand, 0, n - 1);
      for (let p = Math.min(a, b); p <= Math.max(a, b); p++) strip[p] = color;
    }
    return { colors: strip.join(', ') };
  },
});
