import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly height: number[];
}

const header = solveNote(
  'returns the largest amount of water two of the walls can hold between them',
  'height',
  'A plain function is enough; the list of wall heights is the whole input.',
  'Choosing two supports that enclose the biggest area, such as two posts for the widest banner.',
);

/** Independent check: for every level h, the widest pair of walls that are both at least h tall. */
function byLevels(height: ReadonlyArray<number>): number {
  let best = 0;
  for (const h of new Set(height)) {
    const left = height.findIndex((x) => x >= h);
    let right = -1;
    height.forEach((x, k) => {
      if (x >= h) right = k;
    });
    if (left >= 0 && right > left) best = Math.max(best, h * (right - left));
  }
  return best;
}

export const containerWithMostWater = problem<In, number>({
  id: 'container-with-most-water',
  title: 'Container With Most Water',
  source: xCredit('x010', 'Container With Most Water', [
    page('TakeUForward article: "Container With Most Water"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/container-with-most-water'),
    doocs(11, 'Container With Most Water'),
    leetcode('container-with-most-water', 11, 'Container With Most Water'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['x010'],
  fields: [{ name: 'height', label: 'Wall heights', hint: 'Whole numbers from 0 to 100, separated by commas. 2 to 10 of them.' }],
  limits: '2–10 walls, each 0–100 tall. (The original allows up to 100,000 walls, each up to 10,000 tall; ten keeps every pair visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['height'], 'height', { min: 2, max: 10, lo: 0, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { height: a.input } };
  },
  oracle({ height }) {
    return byLevels(height);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'lo', 'hi']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.height.length) marks[name] = x;
    }
    const ks = Object.values(marks);
    const range: [number, number] | null = ks.length === 2 ? [Math.min(...ks), Math.max(...ks)] : null;
    return arrayViz(input.height, { marks, highlight: ks, range });
  },
  brute: {
    name: 'Try every pair of walls',
    idea: 'Every pair of walls makes a container: its width is the distance between them and the water rises only to the shorter wall. Score all n(n - 1)/2 pairs and keep the best one.',
    watch: ['i', 'j', 'area', 'best'],
    listing: `function solve({ height }) {
  let best = 0;
  for (let i = 0; i < height.length; i++) {
    for (let j = i + 1; j < height.length; j++) {
      const area = Math.min(height[i], height[j]) * (j - i);
      if (area > best) {
        best = area;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best area at 0.', 'Walls of height 0 hold nothing, so 0 is a correct floor for the answer.', 'A plain number that only ever grows during the search.', 'Starting at -1 would need a special case for "no water at all".', 'Keeping a running maximum over many candidates.'),
      N(3, 'Picks the left wall of the pair, i.', 'Every wall may be the left side of the best container.', 'i runs over every index from 0 to the last one.', 'Sorting the walls would lose their positions, which give the width.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the right wall, j, always to the right of i.', 'Each unordered pair is then scored exactly once.', 'j starts at i + 1 and runs to the last index.', 'Starting j at 0 would score every pair twice, plus a wall with itself.', 'Enumerating unordered pairs of positions.'),
      N(5, 'Computes the water this pair holds, area.', 'Water spills over the shorter wall, so the height is the minimum of the two walls.', 'Math.min of the two heights times the distance j - i.', 'Using the taller wall would count water that would spill out.', 'Scoring a candidate pair before comparing it.'),
      N(6, 'Checks whether this pair beats the best so far.', 'Only a strictly larger area changes the answer.', 'A single comparison of two numbers.', 'best = Math.max(best, area) does the same in one line without an if.', 'Updating a maximum only when it improves.'),
      N(7, 'Records this area as the new best.', 'It is the largest amount of water found among the pairs seen.', 'A plain assignment over the old best value.', 'Keeping i and j as well would let us report which walls were used.', 'Remembering the best candidate so far.'),
      N(11, 'Returns the largest area found.', 'Every pair has been scored, so nothing larger exists.', 'best holds the maximum over all n(n - 1)/2 pairs.', 'Returning the pair instead of the area answers a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(1)', reason: 'Two nested loops score n(n - 1)/2 pairs; only a few numbers are kept in memory.' },
  },
  optimal: {
    name: 'Squeeze two pointers inward from both ends',
    idea: 'Start with the widest container: the first and last walls. The shorter of the two limits the water, and any narrower container that keeps that short wall can only hold less, so it is settled: move the pointer at the shorter wall inward and repeat until the pointers meet.',
    watch: ['lo', 'hi', 'area', 'best'],
    listing: `function solve({ height }) {
  let lo = 0;
  let hi = height.length - 1;
  let best = 0;
  while (lo < hi) {
    const area = Math.min(height[lo], height[hi]) * (hi - lo);
    best = Math.max(best, area);
    if (height[lo] < height[hi]) {
      lo++;
    } else {
      hi--;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Puts lo on the first wall.', 'The widest possible container uses the two outermost walls.', 'Index 0 is the leftmost wall in the list.', 'Starting both pointers in the middle would need a rule for growing outward.', 'Opening a two-pointer squeeze from both ends.'),
      N(3, 'Puts hi on the last wall.', 'Together with lo it frames the widest container there is.', 'The last index is height.length - 1.', 'Any other start would miss the widest pair unless it is checked separately.', 'Opening a two-pointer squeeze from both ends.'),
      N(4, 'Starts the best area at 0.', 'With every wall at height 0 no water is held, and 0 is the right answer.', 'A plain number that only grows.', 'A sentinel like -1 is not needed because areas are never negative.', 'Keeping a running maximum.'),
      N(5, 'Keeps going while the pointers have not met.', 'When lo reaches hi there is no pair of walls left between them.', 'Each pass moves one pointer inward, so there are at most n - 1 passes.', 'A for loop over one pointer would hide that either side may move.', 'The main loop of a two-pointer squeeze.'),
      N(6, 'Computes the water held by walls lo and hi, area.', 'This is the container currently framed by the two pointers.', 'The shorter wall times the distance between the pointers.', 'Recomputing it inside Math.max would make the step harder to read.', 'Scoring the current pair of a squeeze.'),
      N(7, 'Keeps the larger of best and this area.', 'The current container may be the best one overall.', 'Math.max returns the bigger of the two numbers.', 'An if (area > best) block would do the same in three lines.', 'Updating a running maximum every pass.'),
      N(8, 'Checks whether the left wall is the shorter one.', 'The shorter wall caps the water; it decides which pointer is settled.', 'A comparison of the heights under the two pointers.', 'On a tie either pointer may move; this code moves hi.', 'Choosing which side of a squeeze to advance.'),
      N(9, 'Moves lo one wall to the right.', 'Every narrower container that keeps this short left wall holds less, so lo is done.', 'lo grows by one.', 'Moving hi instead could throw away the best partner of the taller wall.', 'Advancing the left pointer of a squeeze.'),
      N(11, 'Moves hi one wall to the left.', 'The right wall is no taller than the left, so it cannot do better with a narrower partner.', 'hi shrinks by one.', 'On a tie, moving either pointer is safe: neither wall can do better with a narrower partner.', 'Advancing the right pointer of a squeeze.'),
      N(14, 'Returns the largest area found.', 'The pointers met, and every container they skipped was proved no better.', 'best holds the maximum over the containers that were scored.', 'Returning the indices too would need them saved at line 7.', 'The end of a two-pointer search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each pass moves one pointer one step inward, so the loop runs at most n - 1 times; only four numbers are kept.' },
  },
  teaching: {
    statement: 'A row of vertical walls stands at positions 0, 1, 2, …; the list gives each wall\'s height. Pick any two walls: together with the ground they form a container, and water can fill it only up to the shorter of the two walls. The amount of water is that height times the distance between the two walls. Return the largest amount any pair can hold. The walls in between do not block anything.',
    inputFormat: 'height: a list of at least two whole numbers, each 0 or more (the wall heights, left to right).',
    outputFormat: 'One whole number: the largest area (shorter wall × distance) over all pairs of walls.',
    intuition: 'The widest pair is the outermost one. When you narrow the container, the only hope of more water is a taller limiting wall. So the shorter of the two current walls can be dropped: every container that keeps it is narrower and still capped by it.',
    bruteForce: 'Score every pair of walls and keep the best: O(n^2) time, O(1) memory. Fine for a few thousand walls, far too slow for 100,000.',
    optimal: 'Two pointers at the ends; score the pair, then move the pointer at the shorter wall inward. Each wall is passed once: O(n) time, O(1) memory.',
    edgeCases: ['Exactly two walls: the only container is those two.', 'A wall of height 0 holds no water with anyone.', 'All walls equal: the outermost pair wins because it is the widest.', 'n up to 100,000 in the original: the quadratic scan is too slow there, the squeeze is not.'],
    mistakes: ['Using the taller wall as the water level instead of the shorter one.', 'Moving the pointer at the taller wall, which can skip the best container.', 'Treating it like trapping rain water: walls in between do not matter here.'],
    hints: ['Which container is the widest? What limits how much it holds?', 'If the left wall is the shorter one, can any narrower container that still uses it hold more water?'],
    interview: 'State the area formula first (min height × width) and the O(n^2) baseline. Then argue why moving the shorter wall never loses the answer; interviewers usually want that proof, not just the code.',
  },
  examples: [
    { name: 'Best pair is not the outermost', raw: { height: '2, 1, 4, 1, 5, 9, 2, 6' }, why: 'Walls 4 (index 2) and 6 (index 7) hold 4 × 5 = 20, more than the outermost pair, 2 × 7 = 14; the tallest wall (9) is not in the best pair.' },
    { name: 'Just two walls', raw: { height: '7, 2' }, why: 'The smallest input: one container, 2 × 1 = 2.' },
    { name: 'Falling heights', raw: { height: '9, 8, 6, 3, 1' }, why: 'The right wall is always the shorter one, so only hi moves; the best is 6 × 2 = 12, between the walls of height 9 and 6.' },
    { name: 'Zero walls in the middle', raw: { height: '0, 5, 0, 0, 5, 0' }, why: 'Height-0 walls hold nothing; the two 5s three apart hold 15.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const hi = rand() < 0.5 ? 9 : 100;
    const h: number[] = Array.from({ length: n }, (): number => randInt(rand, 0, hi));
    return { height: h.join(', ') };
  },
});
