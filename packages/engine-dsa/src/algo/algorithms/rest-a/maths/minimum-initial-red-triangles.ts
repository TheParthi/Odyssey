import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns a smallest list of [row, position] triangles to colour red first so that the spreading rule turns the whole triangle red',
  'n, the side length of the big triangle',
  'A plain function is enough: the answer is a fixed pattern that depends only on n.',
  'Seeding problems: the fewest starting points from which a rule-based spread (infection, rumours, bootstrap percolation) covers everything.',
);

/** Triangles sharing a side with (i, j) in a side-n triangle; odd positions point up, even ones down. */
function neighbours(n: number, i: number, j: number): [number, number][] {
  const out: [number, number][] = [];
  if (j > 1) out.push([i, j - 1]);
  if (j < 2 * i - 1) out.push([i, j + 1]);
  if (j % 2 === 1) {
    if (i < n) out.push([i + 1, j + 1]);
  } else out.push([i - 1, j - 1]);
  return out;
}

/** Runs the spreading rule to the end: does the start set turn all n² triangles red? */
function spreadsToAll(n: number, start: ReadonlyArray<ReadonlyArray<number>>): boolean {
  const red = new Set(start.map(([i, j]) => `${S(i ?? 0)},${S(j ?? 0)}`));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= 2 * i - 1; j++) {
        if (red.has(`${S(i)},${S(j)}`)) continue;
        if (neighbours(n, i, j).filter(([a, b]) => red.has(`${S(a)},${S(b)}`)).length >= 2) {
          red.add(`${S(i)},${S(j)}`);
          changed = true;
        }
      }
    }
  }
  return red.size === n * n;
}

/** The perimeter bound: each spread removes at least one unit of red boundary, so m ≥ (n² + 3n) / 4. */
const fewest = (n: number): number => Math.ceil((n * n + 3 * n) / 4);

function trianglePic(n: number, red: unknown, i: unknown, j: unknown): Viz {
  const list = Array.isArray(red) ? (red as unknown[]).filter((p): p is number[] => Array.isArray(p)) : [];
  const set = new Set(list.map((p) => `${S(p[0] ?? 0)},${S(p[1] ?? 0)}`));
  const last = list[list.length - 1];
  const width = 2 * n - 1;
  const cells: string[][] = [];
  const tones: ('plain' | 'off' | 'on' | 'done' | 'muted')[][] = [];
  for (let r = 1; r <= n; r++) {
    const row: string[] = [];
    const tone: ('plain' | 'off' | 'on' | 'done' | 'muted')[] = [];
    for (let c = 1; c <= width; c++) {
      if (c > 2 * r - 1) {
        row.push(' ');
        tone.push('off');
        continue;
      }
      const isRed = set.has(`${S(r)},${S(c)}`);
      row.push(`${c % 2 === 1 ? '▲' : '▼'}${isRed ? ' red' : ''}`);
      tone.push(last !== undefined && last[0] === r && last[1] === c ? 'on' : isRed ? 'done' : 'plain');
    }
    cells.push(row);
    tones.push(tone);
  }
  const cur: [number, number] | null = typeof i === 'number' && typeof j === 'number' && i >= 1 && i <= n && j >= 1 && j <= 2 * i - 1 ? [i - 1, j - 1] : null;
  return gridViz(cells, {
    rowLabels: Array.from({ length: n }, (_, r) => `row ${S(r + 1)}`),
    colLabels: Array.from({ length: width }, (_, c) => `pos ${S(c + 1)}`),
    tones,
    current: cur,
    depsLabel: 'triangles chosen red so far',
  });
}

export const minimumInitialRedTriangles = problem<In, number[][]>({
  id: 'minimum-initial-red-triangles',
  title: 'Minimum Initial Red Triangles',
  source: restCredit(1053, 'Minimum Initial Red Triangles', [
    tufPage('minimum-initial-red-triangles', 'Minimum Initial Red Triangles'),
    doocs(2647, 'Color the Triangle Red'),
  ]),
  family: 'math',
  catalogueIds: ['t1053'],
  fields: [{ name: 'n', label: 'Side length n', hint: 'A whole number from 1 to 8.' }],
  limits: 'n from 1 to 8. (The related LeetCode problem allows n up to 1000; eight rows keep every triangle of the picture readable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 8);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const rule: ReadonlyArray<(j: number) => boolean> = [(j) => j % 2 === 1, (j) => j === 2, (j) => j % 2 === 1 && j >= 3, (j) => j === 1];
    const cells: number[][] = [[1, 1]];
    for (let i = 2; i <= n; i++) {
      const keep = rule[(n - i) % 4] ?? (() => false);
      for (let j = 1; j <= 2 * i - 1; j++) if (keep(j)) cells.push([i, j]);
    }
    return cells;
  },
  format(o) {
    const sorted = [...o].sort((p, q) => (p[0] ?? 0) - (q[0] ?? 0) || (p[1] ?? 0) - (q[1] ?? 0));
    const n = Math.max(1, ...sorted.map((p) => p[0] ?? 1));
    const ok = spreadsToAll(n, sorted);
    return `${S(sorted.length)} red at the start (no fewer can work: ${S(fewest(n))}); spreads to all ${S(n * n)}: ${ok ? 'yes' : 'no'}; ${sorted.map((p) => `(${S(p[0] ?? 0)},${S(p[1] ?? 0)})`).join(' ')}`;
  },
  pic(v, input) {
    return trianglePic(input.n, v['red'], v['i'], v['j']);
  },
  brute: {
    name: 'Test every triangle against the row rule',
    idea: 'Visit all n² small triangles, row by row. For each, work out which of the four repeating row patterns its row follows (counted up from the bottom row) and whether the triangle is one that pattern colours. Every white triangle is inspected too, which is the cost of this version.',
    watch: ['i', 'phase', 'j', 'up', 'pick', 'red'],
    listing: `function solve({ n }) {
  const red = [];
  for (let i = 1; i <= n; i++) {
    const phase = (n - i) % 4;
    for (let j = 1; j <= 2 * i - 1; j++) {
      const up = j % 2 === 1;
      let pick = false;
      if (i === 1) {
        pick = true;
      } else if (phase === 0) {
        pick = up;
      } else if (phase === 1) {
        pick = j === 2;
      } else if (phase === 2) {
        pick = up && j >= 3;
      } else {
        pick = j === 1;
      }
      if (pick) {
        red.push([i, j]);
      }
    }
  }
  return red;
}`,
    notes: [
      header,
      N(2, 'Creates red, the list of triangles chosen to start red.', 'Every triangle that passes the test below is added here.', 'An empty array of [row, position] pairs.', 'A boolean grid would also record the choice but the answer must be a list.', 'Collecting the cells that pass a test.'),
      N(3, 'Visits each row i from the top (1) to the bottom (n).', 'Every triangle must be inspected, row by row.', 'Row i holds 2i - 1 small triangles.', 'Going bottom-up would match the pattern\'s own counting, as the optimal version does.', 'The outer loop over a triangular grid.'),
      N(4, 'Works out which of the four row patterns row i follows.', 'The pattern repeats every four rows counted up from the bottom row.', '(n - i) % 4 is 0 for the bottom row, 1 for the row above it, and so on.', 'Counting i % 4 from the top would tie the pattern to the wrong end.', 'Using a remainder to follow a repeating cycle.'),
      N(5, 'Visits each position j in row i.', 'Every triangle of the row is tested, white or red.', 'Positions run 1 to 2i - 1; odd ones point up, even ones point down.', 'Jumping straight to the red positions skips the white ones: the optimal idea.', 'The inner loop over one row.'),
      N(6, 'Notes whether triangle j points up.', 'Several patterns colour only the upward triangles.', 'Odd positions point up, even ones point down.', 'Computing j % 2 inside each test repeats the same check.', 'Naming a property used by several branches.'),
      N(7, 'Assumes triangle j is not chosen.', 'Only one of the branches below may switch it on.', 'pick starts false for every triangle.', 'Setting pick in every branch including a default would also work.', 'A default before a chain of cases.'),
      N(8, 'Checks whether this is the single top triangle.', 'The top triangle touches only one other triangle, so it can never collect two red neighbours: it must start red.', 'Row 1 holds just position 1.', 'Adding [1, 1] before the loops, as the optimal version does, avoids this test.', 'Handling a forced cell.'),
      N(9, 'Chooses the top triangle.', 'Nothing could ever turn it red later.', 'pick = true marks it for the answer.', 'There is no alternative: every valid answer contains it.', 'Marking a forced choice.'),
      N(10, 'Takes the case of a row in pattern 0 (the bottom row, then every fourth row above).', 'In these rows every upward triangle starts red.', 'phase === 0 is tested only when the row is not row 1.', 'A lookup table of four rules would replace the chain of branches.', 'Choosing the rule for one phase of a cycle.'),
      N(11, 'Chooses the triangle if it points up.', 'Pattern 0 colours every upward triangle of its row.', 'pick = up copies the direction test.', 'Writing pick = j % 2 === 1 repeats the earlier computation.', 'Applying a phase rule.'),
      N(12, 'Takes the case of a row in pattern 1.', 'These rows need just one red triangle, at position 2.', 'phase === 1 compares the row phase.', 'A lookup table would serve as well.', 'Choosing the rule for one phase of a cycle.'),
      N(13, 'Chooses the triangle only if it is at position 2.', 'One downward triangle near the left is enough here once the row below is red.', 'pick = j === 2 is true at one place only.', 'Any single fixed position would not always work; position 2 does.', 'Applying a phase rule.'),
      N(14, 'Takes the case of a row in pattern 2.', 'These rows colour the upward triangles except the leftmost one.', 'phase === 2 compares the row phase.', 'A lookup table would serve as well.', 'Choosing the rule for one phase of a cycle.'),
      N(15, 'Chooses the triangle if it points up and is not at position 1.', 'The leftmost one is covered later from the row below; the others are needed.', 'pick = up && j >= 3.', 'Writing up && j !== 1 says the same.', 'Applying a phase rule.'),
      N(17, 'In a row of pattern 3, chooses only position 1.', 'The leftmost triangle restarts the spread for the rows above.', 'pick = j === 1 is true at the left end only.', 'A lookup table would serve as well.', 'Applying the last phase rule.'),
      N(19, 'Checks whether triangle j was chosen.', 'Only chosen triangles go into the answer.', 'Reads the pick flag.', 'Pushing inside each branch would remove this test.', 'Acting on a decision.'),
      N(20, 'Adds [i, j] to the list of starting red triangles.', 'This triangle must be red at the start.', 'red.push of the row and position, both counted from 1.', 'Storing a single number per triangle would need decoding later.', 'Recording a chosen cell.'),
      N(24, 'Returns the chosen triangles.', 'Every triangle has been tested, so the list is complete.', 'A list of [row, position] pairs, top row first.', 'Any order is accepted; this one is row by row.', 'Handing back the collected cells.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'All n² small triangles are inspected once with a constant amount of work each; the answer itself holds about n²/4 pairs.' },
  },
  optimal: {
    name: 'Write only the red triangles, four-row cycle from the bottom',
    idea: 'Colour the top triangle, then walk the rows from the bottom up, cycling through four patterns: every upward triangle; just position 2; every upward triangle except the leftmost; just position 1. Each row writes only its red triangles, never looking at the white ones.',
    watch: ['i', 'k', 'j', 'red'],
    listing: `function solve({ n }) {
  const red = [[1, 1]];
  let k = 0;
  for (let i = n; i > 1; i--) {
    if (k === 0) {
      for (let j = 1; j < 2 * i; j += 2) {
        red.push([i, j]);
      }
    } else if (k === 1) {
      red.push([i, 2]);
    } else if (k === 2) {
      for (let j = 3; j < 2 * i; j += 2) {
        red.push([i, j]);
      }
    } else {
      red.push([i, 1]);
    }
    k = (k + 1) % 4;
  }
  return red;
}`,
    notes: [
      header,
      N(2, 'Starts the answer with the top triangle [1, 1].', 'The top triangle has only one neighbour, so no spread can ever reach it: it must start red.', 'A list holding one [row, position] pair.', 'The bottom-left and bottom-right corners are forced for the same reason; the bottom row\'s pattern includes them.', 'Placing the cells every answer must contain.'),
      N(3, 'Starts the pattern counter k at 0.', 'The bottom row uses pattern 0, the next one up pattern 1, and so on, repeating every four rows.', 'k cycles through 0, 1, 2, 3.', 'Computing (n - i) % 4 inside the loop gives the same number.', 'A counter that follows a repeating cycle.'),
      N(4, 'Walks the rows from the bottom (n) up to row 2.', 'The spread climbs upward, so the pattern is defined from the bottom; row 1 is already done.', 'i runs n, n - 1, ..., 2.', 'Walking top-down needs the phase computed from n - i instead.', 'Building a pattern from its anchored end.'),
      N(5, 'Takes the case of pattern 0.', 'In these rows every upward triangle starts red.', 'k === 0 compares the cycle counter.', 'A table of four row-writers would replace the chain.', 'Choosing the rule for one phase of a cycle.'),
      N(6, 'Walks the upward positions 1, 3, 5, ... of the row.', 'Only the red triangles are visited; the downward ones fill in by spreading.', 'j starts at 1 and jumps by 2, stopping before 2i.', 'Testing every position as the brute force does visits twice as many.', 'Jumping straight to the cells that matter.'),
      N(7, 'Adds the upward triangle [i, j].', 'Pattern 0 needs every upward triangle of its row red.', 'red.push of the pair.', 'Storing row and position packed in one number would need decoding.', 'Recording a chosen cell.'),
      N(9, 'Takes the case of pattern 1.', 'These rows need only one starting triangle.', 'k === 1 compares the cycle counter.', 'A table of row-writers would serve as well.', 'Choosing the rule for one phase of a cycle.'),
      N(10, 'Adds the triangle at position 2.', 'With the row below fully red, one downward triangle here lets the whole row fill in.', 'red.push([i, 2]).', 'Choosing a different single triangle can leave part of the row stuck.', 'Recording a chosen cell.'),
      N(11, 'Takes the case of pattern 2.', 'These rows colour the upward triangles except the leftmost.', 'k === 2 compares the cycle counter.', 'A table of row-writers would serve as well.', 'Choosing the rule for one phase of a cycle.'),
      N(12, 'Walks the upward positions 3, 5, ..., skipping position 1.', 'The leftmost upward triangle is reached later from the row below.', 'j starts at 3 and jumps by 2.', 'Starting at 1 would add a triangle that is not needed and break minimality.', 'Jumping straight to the cells that matter.'),
      N(13, 'Adds the upward triangle [i, j].', 'Pattern 2 needs these triangles red.', 'red.push of the pair.', 'Nothing simpler records it.', 'Recording a chosen cell.'),
      N(16, 'In pattern 3, adds only the leftmost triangle [i, 1].', 'One corner triangle is enough to restart the spread on this row.', 'red.push([i, 1]).', 'A table of row-writers would serve as well.', 'Recording a chosen cell.'),
      N(18, 'Moves to the next pattern in the cycle.', 'The next row up follows the next of the four patterns.', '(k + 1) % 4 wraps 3 back to 0.', 'An if (k === 4) k = 0 does the same in two lines.', 'Advancing a cyclic counter.'),
      N(20, 'Returns the chosen triangles.', 'Every row has written its red triangles, so the list is complete.', 'The top triangle first, then the rows from the bottom up.', 'Any order is accepted.', 'Handing back the collected cells.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'The answer itself holds about n²/4 pairs, so writing it takes that long; no white triangle is ever looked at.' },
  },
  teaching: {
    statement: 'A large equilateral triangle with side n is cut into n² small triangles, in rows 1 to n from the top; row i holds 2i - 1 of them, numbered from 1 on the left, alternately pointing up and down. You may paint some small triangles red at the start. After that, any white triangle that shares a side with at least two red triangles may be painted red, again and again. Choose as few starting triangles as possible so that the whole large triangle ends up red, and return them as [row, position] pairs. Any smallest set is accepted.',
    inputFormat: 'n: the side length of the large triangle, a positive whole number.',
    outputFormat: 'A list of [row, position] pairs, both counted from 1. Shown here sorted, with the count, the proven minimum and a replay of the spread.',
    intuition: 'Count the red boundary. Painting a triangle that has two red neighbours adds one new outside edge and removes two, so the red outline shrinks by at least one every time. It ends as the outline of the whole triangle, 3n edges, and starts at most 3 edges per starting triangle. That forces at least (n² + 3n) / 4 starting triangles, and a pattern repeating every four rows from the bottom reaches exactly that.',
    bruteForce: 'Inspect every one of the n² triangles and decide from its row\'s place in the four-row cycle whether it starts red. O(n²).',
    optimal: 'Write only the red triangles: the top one, then each row from the bottom using the four-row cycle. Still O(n²), because the answer itself has about n²/4 entries.',
    edgeCases: ['n = 1 → the single triangle must be red: [[1, 1]].', 'n = 2 → three triangles: the top one and the two bottom corners.', 'The top triangle and the two bottom corners each have only one neighbour, so every valid answer contains them.', 'The answer is not unique; a mirror image works as well, so checking must replay the spread, not compare lists.'],
    mistakes: ['Colouring every other triangle everywhere: it spreads, but uses more than the minimum.', 'Forgetting the top triangle, which can never be reached by spreading.', 'Counting the four-row cycle from the top instead of the bottom, which breaks for most n.'],
    hints: ['Which triangles have only one neighbour, and what does that force?', 'When a white triangle with two red neighbours turns red, what happens to the length of the red outline?'],
    interview: 'Start from the forced cells and the perimeter argument for the lower bound ⌈(n² + 3n) / 4⌉; then present the four-row construction and argue it spreads row by row from the bottom. Mention that any minimum set is accepted, so a checker replays the spreading rule.',
  },
  examples: [
    { name: 'Five rows: every pattern appears', raw: { n: '5' }, why: 'Rows 5, 4, 3 and 2 use the four patterns once each, giving 10 starting triangles, which is the minimum ⌈(25 + 15) / 4⌉.' },
    { name: 'A single triangle', raw: { n: '1' }, why: 'The smallest input: the only triangle has no neighbours and must start red.' },
    { name: 'Two rows', raw: { n: '2' }, why: 'The top triangle and both bottom corners are forced; the middle one then has two red neighbours: 3 in all.' },
    { name: 'Eight rows: the cycle repeats', raw: { n: '8' }, why: 'Rows 8 and 4 both use pattern 0, showing the four-row repetition: 22 starting triangles out of 64.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, 8)) };
  },
});
