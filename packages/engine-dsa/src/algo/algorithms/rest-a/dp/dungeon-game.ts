import type { Parsed } from '../../../types.js';
import type { Vars } from '../../rest/kit.js';
import { N, S, doocs, err, gridViz, intList, leetcode, nums, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly dungeon: number[][];
}

const MAX_SIDE = 4;
const LIM = 20;

const header = solveNote(
  'returns the smallest starting health that lets a hero walk right/down from the top-left room to the bottom-right room without health ever dropping to 0',
  'dungeon',
  'A plain function (the brute force adds a recursive helper); nothing outlives one call.',
  'Path problems where the constraint must hold at every step, so the answer has to be worked out backwards from the goal.',
);

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

function picture(v: Vars, input: In) {
  const g = input.dungeon;
  const r = typeof v['r'] === 'number' ? v['r'] : -1;
  const c = typeof v['c'] === 'number' ? v['c'] : -1;
  const inside = r >= 0 && r < g.length && c >= 0 && c < (g[0] ?? []).length;
  const need = nums(v['need']);
  const deps: Array<readonly [number, number]> = [];
  if (inside && r + 1 < g.length) deps.push([r + 1, c]);
  if (inside && c + 1 < (g[0] ?? []).length) deps.push([r, c + 1]);
  const cells = g.map((line) => line.map((val): string => (val > 0 ? `+${S(val)}` : S(val))));
  if (need.length > 0) {
    const tones = [...g.map((line, i) => line.map((_, j): Tone => (i === r && j === c ? 'on' : i > r ? 'done' : 'plain'))), need.map((): Tone => 'done')];
    const below = need.map((x): string => (Number.isFinite(x) ? S(x) : '∞'));
    return gridViz([...cells, below], { rowLabels: [...g.map((_, i) => S(i)), 'need'], colLabels: below.map((_, j) => (j < (g[0] ?? []).length ? S(j) : 'edge')), tones, current: inside ? [r, c] : null, deps, depsLabel: 'rooms whose needed health is compared (below and right)' });
  }
  const tones = g.map((line, i) => line.map((_, j): Tone => (i === r && j === c ? 'on' : i >= r && j >= c ? 'plain' : 'muted')));
  return gridViz(cells, { tones, current: inside ? [r, c] : null, deps, depsLabel: 'rooms the hero can go to next' });
}

export const dungeonGame = problem<In, number>({
  id: 'dungeon-game',
  title: 'Dungeon Game',
  source: xCredit('x039', 'Dungeon Game', [
    page('TakeUForward article: "Dungeon Game"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/dungeon-game'),
    doocs(174, 'Dungeon Game'),
    leetcode('dungeon-game', 174, 'Dungeon Game'),
  ]),
  family: 'dp',
  catalogueIds: ['x039'],
  fields: [{ name: 'dungeon', label: 'Dungeon', hint: `Rows separated by semicolons, rooms by commas: e.g. -3, 2; 5, -6. 1–${S(MAX_SIDE)} rows and 1–${S(MAX_SIDE)} columns, each room from -${S(LIM)} to ${S(LIM)}.`, multiline: true }],
  limits: `1–${S(MAX_SIDE)} rows and 1–${S(MAX_SIDE)} columns, every row the same length, each room from -${S(LIM)} to ${S(LIM)}. (The original allows up to 200 × 200 rooms from -1000 to 1000; four by four keeps the plain recursion, 69 calls at most, short enough to watch.)`,
  parse(raw): Parsed<In> {
    const text = (raw['dungeon'] ?? '').trim();
    if (text === '') return err('dungeon', 'Enter at least one row of numbers, rows separated by semicolons.');
    const rows = text.split(/[;\n]/).map((x) => x.trim()).filter((x) => x.length > 0);
    if (rows.length > MAX_SIDE) return err('dungeon', `${S(rows.length)} rows is over the limit of ${S(MAX_SIDE)}.`);
    const dungeon: number[][] = [];
    for (const line of rows) {
      const p = intList(line, 'dungeon', { min: 1, max: MAX_SIDE, lo: -LIM, hi: LIM });
      if (!p.ok) return p;
      if (dungeon.length > 0 && p.input.length !== (dungeon[0] ?? []).length) return err('dungeon', 'Every row must have the same number of rooms.');
      dungeon.push(p.input);
    }
    return { ok: true, input: { dungeon } };
  },
  oracle({ dungeon }) {
    const m = dungeon.length;
    const n = (dungeon[0] ?? []).length;
    const moves = m + n - 2;
    let answer = Number.MAX_SAFE_INTEGER;
    for (let mask = 0; mask < 1 << moves; mask++) {
      let downs = 0;
      for (let k = 0; k < moves; k++) downs += (mask >> k) & 1;
      if (downs !== m - 1) continue;
      let r = 0;
      let c = 0;
      let running = dungeon[0]?.[0] ?? 0;
      let lowest = running;
      for (let k = 0; k < moves; k++) {
        if ((mask >> k) & 1) r++;
        else c++;
        running += dungeon[r]?.[c] ?? 0;
        lowest = Math.min(lowest, running);
      }
      answer = Math.min(answer, Math.max(1, 1 - lowest));
    }
    return answer;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Recurse forward, answer backward',
    idea: 'Let need(r, c) be the health required when stepping into room (r, c). In the last room you must leave with at least 1. Elsewhere you must leave with enough for the easier of the two next rooms. Recursing without memo solves the same rooms again and again, about C(m + n, m) calls.',
    watch: ['m', 'n', 'r', 'c', 'after'],
    listing: `function solve({ dungeon }) {
  const m = dungeon.length;
  const n = dungeon[0].length;
  function need(r, c) {
    if (r === m - 1 && c === n - 1) return Math.max(1, 1 - dungeon[r][c]);
    let after = Infinity;
    if (r + 1 < m) after = Math.min(after, need(r + 1, c));
    if (c + 1 < n) after = Math.min(after, need(r, c + 1));
    return Math.max(1, after - dungeon[r][c]);
  }
  return need(0, 0);
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The princess room is in the last row.', 'dungeon.length counts the rows.', 'Reading dungeon.length in every check is the same.', 'Caching grid dimensions.'),
      N(3, 'Reads the number of columns, n.', 'The princess room is in the last column.', 'Every row has the same length, so row 0 is enough.', 'Checking each row only matters for ragged grids.', 'Caching grid dimensions.'),
      N(4, 'Declares need, the least health needed when stepping into room (r, c).', 'The answer is need at the first room.', 'It depends only on the rooms below and to the right.', 'Asking "most health left" going forward fails: the best leftover path may dip to 0 on the way.', 'A recurrence that runs from the goal back.'),
      N(5, 'Answers the last room directly.', 'After its effect the hero must still have at least 1 health.', 'Entering with 1 - value gives exactly 1 after it; at least 1 is needed to be alive on entry.', 'Returning 1 - value without the max would allow entering with 0 or less.', 'The base case of a backward recurrence.'),
      N(6, 'Starts after, the health needed on leaving this room, at Infinity.', 'A room on the last row or column has only one way out.', 'Infinity loses every Math.min against a real need.', 'Separate border branches would duplicate the formula below.', 'A sentinel for a running minimum.'),
      N(7, 'Tries moving down, if there is a row below.', 'Going down means leaving with need(r + 1, c) health.', 'The recursive call returns that room\'s need.', 'Calling it on the last row would leave the grid.', 'One branch of the recurrence.'),
      N(8, 'Tries moving right, if there is a column to the right.', 'Going right means leaving with need(r, c + 1) health.', 'Math.min keeps the easier of the two exits.', 'Without memo, rooms near the goal are solved many times.', 'The other branch of the recurrence.'),
      N(9, 'Returns the health needed on entering this room.', 'Entering with after - value leaves exactly after once the room acts.', 'Math.max with 1 because health on entry must be at least 1 even when the room heals a lot.', 'Dropping the max would let a big healing room make the need 0 or negative.', 'Combining a backward recurrence.'),
      N(11, 'Asks for the need at the first room.', 'The hero starts there.', 'need(0, 0) runs the whole recursion.', 'Starting from the goal would need a forward formulation, which does not work here.', 'Starting a top-down recursion.'),
    ],
    complexity: { time: 'O(2^(m + n))', space: 'O(m + n)', reason: 'Each call branches into two until it reaches the last room, so the calls grow like the number of paths; the recursion is m + n deep.' },
  },
  optimal: {
    name: 'One row of needs, filled from the bottom-right',
    idea: 'Fill the needed health from the last room back to the first, one row at a time from the bottom. A room needs its own row\'s right neighbour (already updated) and the room below (still in the same slot from the previous pass), so one array of n + 1 numbers is enough; the extra slot is an edge that is never chosen.',
    watch: ['m', 'n', 'need', 'r', 'c', 'after'],
    listing: `function solve({ dungeon }) {
  const m = dungeon.length;
  const n = dungeon[0].length;
  const need = new Array(n + 1).fill(Infinity);
  need[n - 1] = 1;
  for (let r = m - 1; r >= 0; r--) {
    for (let c = n - 1; c >= 0; c--) {
      const after = Math.min(need[c], need[c + 1]);
      need[c] = Math.max(1, after - dungeon[r][c]);
    }
  }
  return need[0];
}`,
    notes: [
      header,
      N(2, 'Reads the number of rows, m.', 'The outer loop runs once per row, from the bottom.', 'dungeon.length counts the rows.', 'Rolling over columns instead suits grids much wider than tall.', 'Caching grid dimensions.'),
      N(3, 'Reads the number of columns, n.', 'The rolling array needs one slot per column plus an edge.', 'Every row has the same length.', 'Using the smaller side for the array saves memory.', 'Caching grid dimensions.'),
      N(4, 'Makes need, n + 1 slots of Infinity.', 'Infinity marks a way out that does not exist (below the last row, right of the last column).', 'Slot n is the right edge and stays Infinity forever.', 'A full (m + 1) × (n + 1) table is the same DP with more memory.', 'A rolling one-row DP table with a padding slot.'),
      N(5, 'Pretends the hero must leave the last room with 1 health.', 'That is exactly the rule for the princess room.', 'Slot n - 1 stands for "the room below the last room" before the first pass.', 'Special-casing the last room inside the loop adds a branch.', 'Seeding a backward DP through padding.'),
      N(6, 'Walks the rows from the bottom up.', 'A room needs the room below it finished first.', 'r runs from m - 1 down to 0.', 'Walking top-down would read rooms not yet solved.', 'Filling a grid DP in reverse order.'),
      N(7, 'Walks the columns from right to left.', 'A room needs the room to its right finished first.', 'c runs from n - 1 down to 0.', 'Left to right would read the right neighbour from the old row.', 'Filling a grid DP in reverse order.'),
      N(8, 'Computes after, the health needed on leaving room (r, c).', 'need[c] is still the room below; need[c + 1] is the room to the right, already updated.', 'Math.min picks the easier exit; Infinity loses for a missing exit.', 'Reading need[c] after overwriting it would mix up the two rows.', 'The backward recurrence in place.'),
      N(9, 'Stores the health needed on entering room (r, c).', 'Entering with after - value leaves exactly after.', 'Math.max with 1 keeps the hero alive on entry when the room heals.', 'Storing after - value without the max would let need fall to 0 or below.', 'Clamping a DP state to a feasible minimum.'),
      N(12, 'Returns the need at the first room.', 'The hero starts in room (0, 0).', 'After the last pass, need[0] is that room.', 'Returning need[n - 1] would give the top-right room instead.', 'Reading the final DP state.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(n)', reason: 'Each room is filled once with constant work; only one row of n + 1 needs is kept.' },
  },
  teaching: {
    statement: 'A hero starts in the top-left room of a rectangular dungeon and must reach the bottom-right room, moving only right or down. Each room holds a whole number: a negative number takes that much health away, a positive number gives health, 0 does nothing. The first and last rooms count too. If the hero\'s health is ever 0 or less, the run fails. Return the smallest whole-number starting health that makes some path succeed.',
    inputFormat: 'dungeon: m rows of n whole numbers each, negative for damage and positive for healing (rows separated by semicolons in this playground).',
    outputFormat: 'One whole number, at least 1: the minimum starting health.',
    intuition: 'Going forward, the best path is not the one with the most health left: a path can end rich but dip to 0 in the middle. Going backward fixes that. The health you need on entering a room depends only on what you need after it, which depends only on the rooms below and to the right.',
    bruteForce: 'Recurse from the first room: need(r, c) = max(1, min(need below, need right) - value). Without memo the same rooms are solved many times, which is exponential.',
    optimal: 'Fill the needs from the bottom-right corner in one array of n + 1 numbers: need[c] = max(1, min(need[c], need[c + 1]) - value). O(m · n) time and O(n) space.',
    edgeCases: ['A single room: the answer is max(1, 1 - value).', 'Every room heals: the answer is 1, since health must still start positive.', 'A huge healing room late on cannot rescue a path that dips to 0 earlier.', 'Negative rooms everywhere: the answer is one more than the least total damage along a path.'],
    mistakes: ['Running the DP forward and keeping the most remaining health, which ignores dips along the way.', 'Forgetting the max(1, …): a healing room would make the needed health 0 or negative.', 'Leaving out the first or the last room\'s effect.'],
    hints: ['If you knew how much health you needed when leaving a room, how much would you need when entering it?', 'Why does the most-health-left-at-the-end idea fail? Try a path that dips first.', 'Which corner do you know the answer for without any other room?'],
    interview: 'Explain why the forward DP fails (two quantities, minimum dip and final health, conflict), then switch to the backward DP with the clamp at 1. Mention the padding slot set to Infinity, and that binary searching the start health with a forward check is a valid but slower alternative.',
  },
  examples: [
    { name: 'Single healing room', raw: { dungeon: '7' }, why: 'Healing never lowers health, so the minimum start is still 1.' },
    { name: 'Single trap', raw: { dungeon: '-5' }, why: 'Losing 5 must leave at least 1, so the hero needs 6.' },
    { name: 'Dip before the reward', raw: { dungeon: '-4, 9; -6, -1' }, why: 'Right then down passes -4, +9, -1: a start of 5 never drops below 1. Down first passes -4, -6 and -1 and needs 12.' },
    { name: 'Rich path that dips', raw: { dungeon: '-1, -8, 20; -2, -3, -1; 3, -2, -1' }, why: 'The path through +20 ends with the most health but first needs 10 to survive -1 and -8; going down the left side and along the bottom needs only 4.' },
    { name: 'One row', raw: { dungeon: '2, -5, 1, -3' }, why: 'Only one path: the lowest running total is -5, so the start must be 6.' },
  ],
  generate(rand) {
    const m = rand() < 0.15 ? 1 : randInt(rand, 1, MAX_SIDE);
    const n = randInt(rand, 1, MAX_SIDE);
    const rows: string[] = [];
    for (let i = 0; i < m; i++) rows.push(Array.from({ length: n }, (): number => randInt(rand, -LIM, rand() < 0.3 ? LIM : 5)).join(', '));
    return { dungeon: rows.join('; ') };
  },
});
