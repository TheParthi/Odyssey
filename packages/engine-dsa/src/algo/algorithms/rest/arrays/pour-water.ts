import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly heights: number[];
  readonly volume: number;
  readonly k: number;
}

const header = solveNote(
  'returns the terrain heights after volume units of water are poured one at a time at index k',
  'heights, volume and k',
  'A plain function fits: the terrain copy and a few indexes are the whole state.',
  'Step-by-step physical simulations on a 1-D profile: water, sand piles, settling particles.',
);

/** Where one unit poured at k comes to rest on terrain h, found by listing every reachable cell. */
function restingPlace(h: ReadonlyArray<number>, k: number): number {
  for (const dir of [-1, 1]) {
    const path: number[] = [];
    let at = k;
    while (h[at + dir] !== undefined && (h[at + dir] ?? 0) <= (h[at] ?? 0)) {
      at += dir;
      path.push(at);
    }
    if (path.length === 0) continue;
    const low = Math.min(...path.map((p) => h[p] ?? 0));
    if (low < (h[k] ?? 0)) return path.find((p) => h[p] === low) ?? k;
  }
  return k;
}

export const pourWater = problem<In, number[]>({
  id: 'pour-water',
  title: 'Pour Water',
  source: restCredit(493, 'Pour Water', [tufPage('pour-water', 'Pour Water'), doocs(755, 'Pour Water'), leetcode('pour-water', 755, 'Pour Water')]),
  family: 'array',
  catalogueIds: ['t0493'],
  fields: [
    { name: 'heights', label: 'Terrain heights', hint: 'Whole numbers from 0 to 9, separated by commas. 1 to 8 of them.' },
    { name: 'volume', label: 'Units of water', hint: 'A whole number from 0 to 10.' },
    { name: 'k', label: 'Pour index k', hint: 'The index where the water lands, from 0 to the last index.' },
  ],
  limits: '1–8 heights, each 0–9; volume 0–10; 0 ≤ k < number of heights. (The original allows 100 heights up to 99 and a volume up to 2,000; small values keep every droplet visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['heights'], 'heights', { min: 1, max: 8, lo: 0, hi: 9 });
    if (!a.ok) return a;
    const v = intValue(raw['volume'], 'volume', 0, 10);
    if (!v.ok) return v;
    const k = intValue(raw['k'], 'k', 0, a.input.length - 1);
    if (!k.ok) return k;
    return { ok: true, input: { heights: a.input, volume: v.input, k: k.input } };
  },
  oracle({ heights, volume, k }) {
    const h = [...heights];
    for (let u = 0; u < volume; u++) {
      const at = restingPlace(h, k);
      h[at] = (h[at] ?? 0) + 1;
    }
    return h;
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic(v, input) {
    const h = Array.isArray(v['h']) ? (v['h'] as number[]) : input.heights;
    const marks: Record<string, number> = { k: input.k };
    if (typeof v['spot'] === 'number') marks['spot'] = v['spot'];
    for (const name of ['i', 'p', 'q']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < h.length) marks[name] = x;
    }
    return arrayViz(h, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Check every cell as a landing place',
    idea: 'For each unit, look at every cell to the left of k: it is a candidate if the walk from k to it never goes uphill and it is lower than k; keep the lowest candidate, nearest first. If none, do the same on the right. If still none, the unit stays at k. Each check re-walks the path, so one unit costs about n² steps.',
    watch: ['drop', 'spot', 'p', 'q', 'ok', 'h'],
    listing: `function solve({ heights, volume, k }) {
  const h = heights.slice();
  for (let drop = 0; drop < volume; drop++) {
    let spot = k;
    for (let p = k - 1; p >= 0; p--) {
      let ok = true;
      for (let q = p; q < k; q++) {
        if (h[q] > h[q + 1]) {
          ok = false;
        }
      }
      if (ok && h[p] < h[spot]) {
        spot = p;
      }
    }
    if (spot === k) {
      for (let p = k + 1; p < h.length; p++) {
        let ok = true;
        for (let q = k; q < p; q++) {
          if (h[q + 1] > h[q]) {
            ok = false;
          }
        }
        if (ok && h[p] < h[spot]) {
          spot = p;
        }
      }
    }
    h[spot]++;
  }
  return h;
}`,
    notes: [
      header,
      N(2, 'Copies the heights into h.', 'Every unit of water raises one cell, and the caller\'s array should stay unchanged.', 'slice makes a shallow copy of the numbers.', 'Changing heights directly works but surprises the caller.', 'Simulating on a private copy of the input.'),
      N(3, 'Pours the units one at a time, drop.', 'Each unit settles on the terrain left by the ones before it.', 'drop counts from 0 to volume - 1; with volume 0 nothing happens.', 'Pouring all units at once needs a water-level argument that is easy to get wrong.', 'One iteration per simulated event.'),
      N(4, 'Assumes the unit stays at k until a better place is found.', 'If neither side lets it fall lower, it rises in place at k.', 'spot is the index where this unit will land.', 'Using -1 for "not found" needs a separate fallback line.', 'A default answer that later checks may replace.'),
      N(5, 'Tries each cell to the left of k, nearest first, as the landing place p.', 'The rules prefer the left side, and among equally low places the one nearest to k.', 'p walks from k - 1 down to 0.', 'Walking from 0 upwards would need a different tie rule.', 'Enumerating candidates in priority order.'),
      N(6, 'Assumes the way from k to p never goes uphill.', 'Water can only flow over level or falling ground.', 'ok starts true and is cleared by any uphill step.', 'Returning early from a helper would be shorter but hides the walk.', 'A flag that a loop may disprove.'),
      N(7, 'Walks each step between p and k, q.', 'Every step on the way must be checked, not only the end points.', 'q runs from p up to k - 1 and compares cells q and q + 1.', 'Stopping at the first uphill step saves time but adds a break.', 'Checking a property along a path.'),
      N(8, 'Checks whether moving left from q + 1 to q would go uphill.', 'Water moving left cannot climb onto a higher cell.', 'Uphill means the left cell, h[q], is higher than h[q + 1].', 'Testing >= would also forbid flat ground, which water may cross.', 'Testing one step of a path.'),
      N(9, 'Marks the way to p as blocked.', 'One uphill step means the water cannot reach p.', 'Sets ok to false.', 'A counter of uphill steps works but a flag is enough.', 'Disproving a property inside a loop.'),
      N(12, 'Checks whether p is reachable and lower than the best place so far.', 'The unit goes to the lowest reachable place; strictly lower keeps the nearest one on ties.', 'spot starts at k, so p must also be lower than k itself.', 'Using <= would move the unit to a farther place of the same height.', 'Keeping the best candidate with a tie rule.'),
      N(13, 'Takes p as the landing place for now.', 'It is the lowest reachable cell found so far on the left.', 'spot takes the value of p.', 'Storing the height as well saves a lookup but is not needed.', 'Updating a best candidate.'),
      N(16, 'Checks whether the left side gave no lower place.', 'Only then may the unit try the right side.', 'spot is still k when no left cell qualified.', 'A separate found flag says the same thing with one more variable.', 'Falling back to a second option.'),
      N(17, 'Tries each cell to the right of k, nearest first, as p.', 'The right side follows the same rules as the left.', 'p walks from k + 1 to the last index.', 'Mirroring the array and reusing the left code is clever but harder to trace.', 'Enumerating candidates in priority order.'),
      N(18, 'Assumes the way from k to p never goes uphill.', 'Water still cannot climb on the right side.', 'ok starts true for this p.', 'A helper function would avoid repeating the left-side code.', 'A flag that a loop may disprove.'),
      N(19, 'Walks each step between k and p, q.', 'Every step on the way must be checked.', 'q runs from k to p - 1 and compares cells q and q + 1.', 'Breaking at the first uphill step is a small speed-up.', 'Checking a property along a path.'),
      N(20, 'Checks whether moving right from q to q + 1 would go uphill.', 'Water moving right cannot climb onto a higher cell.', 'Uphill means h[q + 1] is higher than h[q].', 'Comparing with >= would wrongly block flat ground.', 'Testing one step of a path.'),
      N(21, 'Marks the way to p as blocked.', 'One uphill step on the way is enough to block it.', 'Sets ok to false.', 'A counter would also work; a flag is simpler.', 'Disproving a property inside a loop.'),
      N(24, 'Checks whether p is reachable and lower than the best place so far.', 'The lowest reachable cell wins; strictly lower keeps the nearest on ties.', 'spot is still k here, so p must be lower than k.', 'Using <= would pick a farther cell of the same height.', 'Keeping the best candidate with a tie rule.'),
      N(25, 'Takes p as the landing place for now.', 'It is the lowest reachable cell found so far on the right.', 'spot takes the value of p.', 'Nothing simpler records the candidate.', 'Updating a best candidate.'),
      N(29, 'Adds the unit of water at its landing place.', 'The unit settles there, raising that cell by one.', 'h[spot] grows by one; spot is k if neither side was lower.', 'Keeping a separate water array and adding it at the end also works.', 'Applying the result of one simulated event.'),
      N(31, 'Returns the heights with all the water added.', 'Every unit has settled.', 'h holds terrain plus water.', 'Returning only the water amounts would answer a different question.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(v·n²)', space: 'O(n)', reason: 'Each of the v units checks up to n cells, and each check walks up to n steps; the copy of the heights takes O(n).' },
  },
  optimal: {
    name: 'Walk downhill once per side',
    idea: 'For each unit, walk left from k as long as the next cell is not higher, remembering the last place where the ground dropped: that is the nearest lowest reachable cell. If the ground never dropped, try the same walk to the right. If neither side dropped, the unit stays at k.',
    watch: ['drop', 'spot', 'i', 'h'],
    listing: `function solve({ heights, volume, k }) {
  const h = heights.slice();
  for (let drop = 0; drop < volume; drop++) {
    let spot = k;
    let i = k;
    while (i > 0 && h[i - 1] <= h[i]) {
      if (h[i - 1] < h[i]) {
        spot = i - 1;
      }
      i--;
    }
    if (spot === k) {
      i = k;
      while (i < h.length - 1 && h[i + 1] <= h[i]) {
        if (h[i + 1] < h[i]) {
          spot = i + 1;
        }
        i++;
      }
    }
    h[spot]++;
  }
  return h;
}`,
    notes: [
      header,
      N(2, 'Copies the heights into h.', 'The terrain changes as water settles; the caller\'s array should not.', 'slice makes a copy of the numbers.', 'Changing heights in place surprises the caller.', 'Simulating on a private copy of the input.'),
      N(3, 'Pours the units one at a time, drop.', 'Each unit lands on the terrain shaped by the earlier ones.', 'drop counts from 0 to volume - 1; with volume 0 the loop does nothing.', 'A closed-form water level is hard to get right with the left-first rule.', 'One iteration per simulated event.'),
      N(4, 'Assumes the unit stays at k.', 'If neither side lets it fall, it rises in place.', 'spot is the landing index.', 'Using -1 for "none yet" needs an extra fallback.', 'A default answer that later checks may replace.'),
      N(5, 'Starts the left walk at k.', 'The unit begins where it was poured.', 'i is the cell the walk has reached.', 'Starting at k - 1 needs an extra bounds check up front.', 'Starting a scan from a fixed point.'),
      N(6, 'Keeps walking left while the next cell is not higher.', 'Water can cross level or falling ground but cannot climb.', 'i > 0 keeps h[i - 1] inside the array; <= allows flat steps.', 'Using < would stop at the first flat step and miss lower ground beyond it.', 'Following a monotone path.'),
      N(7, 'Checks whether the ground drops at this step.', 'Each drop reaches a new lowest level; flat steps do not.', 'Strictly lower than the current cell.', 'Comparing with h[spot] instead gives the same answer on a non-rising walk.', 'Spotting a new minimum on a monotone path.'),
      N(8, 'Remembers this lower cell as the landing place.', 'It is the nearest cell at the lowest level seen so far.', 'spot takes the index of the cell just stepped onto.', 'Recording every flat cell would move the unit too far.', 'Tracking the first position of a minimum.'),
      N(10, 'Moves the walk one cell left.', 'The next cell may lead lower still.', 'i shrinks by one.', 'Nothing simpler advances a leftward scan.', 'Advancing a scan.'),
      N(12, 'Checks whether the left side found no lower place.', 'Only then may the unit try the right side.', 'spot is still k when the ground never dropped on the left.', 'A found flag says the same with one more variable.', 'Falling back to a second option.'),
      N(13, 'Restarts the walk at k for the right side.', 'The left walk moved i away from k.', 'i is reset before the second walk.', 'A second variable j would avoid the reset.', 'Reusing a scan variable.'),
      N(14, 'Keeps walking right while the next cell is not higher.', 'The same flow rule applies on the right.', 'i < h.length - 1 keeps h[i + 1] inside the array.', 'Using < would stop at the first flat step.', 'Following a monotone path.'),
      N(15, 'Checks whether the ground drops at this step.', 'Only a drop reaches a new lowest level.', 'Strictly lower than the current cell.', 'Flat steps must not move spot, or ties would go to the farther cell.', 'Spotting a new minimum on a monotone path.'),
      N(16, 'Remembers this lower cell as the landing place.', 'It is the nearest cell at the lowest level so far on the right.', 'spot takes the index of the cell just stepped onto.', 'Storing the level as well is not needed.', 'Tracking the first position of a minimum.'),
      N(18, 'Moves the walk one cell right.', 'The next cell may lead lower still.', 'i grows by one, towards the right end.', 'Nothing simpler advances a rightward scan.', 'Advancing a scan.'),
      N(21, 'Adds the unit of water at its landing place.', 'The unit settles there and raises that cell by one.', 'h[spot] grows by one.', 'A separate water array added at the end works too.', 'Applying the result of one simulated event.'),
      N(23, 'Returns the heights with all the water added.', 'Every unit has settled.', 'h holds terrain plus water.', 'Returning only the water would answer a different question.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(v·n)', space: 'O(n)', reason: 'Each of the v units walks at most n cells on each side; only the copy of the heights is stored (O(1) extra if the input may be changed).' },
  },
  teaching: {
    statement: 'A strip of ground is given as heights, one per cell, with walls of unlimited height beyond both ends. volume units of water are poured one at a time onto cell k; each unit takes one cell of space. A unit first tries to move left: if walking left over level or falling ground would bring it lower than k, it settles at the lowest such cell (the nearest one if several are equally low). Otherwise it tries the same to the right. If neither side is lower, it stays on top of cell k. Return the heights after all units have settled.',
    inputFormat: 'heights: a list of whole numbers 0 or more. volume: a whole number 0 or more. k: an index into heights.',
    outputFormat: 'The list of heights (ground plus water) after every unit has settled.',
    intuition: 'Each unit follows a simple rule, so simulate it. On one side, the unit can only travel over a non-rising stretch, and along such a stretch the lowest level is reached at the last drop. That turns "lowest reachable cell, nearest first" into a single walk.',
    bruteForce: 'For each unit and each cell, re-walk the path from k to check it is never uphill, then keep the lowest candidate: O(v·n²).',
    optimal: 'For each unit, walk left over non-rising ground remembering the last drop; if none, do the same to the right; else stay at k: O(v·n).',
    edgeCases: ['volume = 0 → the heights come back unchanged.', 'A single cell → every unit stacks on it.', 'Flat ground beyond a drop: the unit stops at the first cell of the lowest level, not the farthest.', 'Both sides lower: the left side always wins.'],
    mistakes: ['Moving to the farthest cell of the lowest level instead of the nearest.', 'Letting water climb: walks must stop at the first higher cell.', 'Trying the right side even when the left side already found a lower place.'],
    hints: ['If water may only cross level or falling ground, what shape does the reachable part of one side have?', 'On a stretch that never rises, where is the nearest cell at its lowest level?'],
    interview: 'Clarify the tie rules (left before right, nearest lowest cell) and that the ends act as high walls. Then simulate unit by unit with one walk per side; note the cost is O(v·n), fine for the given limits.',
  },
  examples: [
    { name: 'Water fills both sides', raw: { heights: '2, 1, 1, 2, 1, 2, 2', volume: '4', k: '3' }, why: 'The first two units go left into the dip, the third goes right, the fourth rises at k: [2, 2, 2, 3, 2, 2, 2].' },
    { name: 'Right side only', raw: { heights: '3, 2, 1, 0', volume: '3', k: '0' }, why: 'Nothing is to the left of k, so every unit flows right and fills the slope from its lowest point.' },
    { name: 'No water', raw: { heights: '1, 2, 3', volume: '0', k: '1' }, why: 'volume = 0: the heights come back unchanged.' },
    { name: 'One cell', raw: { heights: '5', volume: '3', k: '0' }, why: 'The smallest strip: every unit stacks on the only cell, giving [8].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.5 ? 3 : 9;
    const heights = Array.from({ length: n }, () => randInt(rand, 0, hi));
    return { heights: heights.join(', '), volume: S(randInt(rand, 0, 10)), k: S(randInt(rand, 0, n - 1)) };
  },
});
