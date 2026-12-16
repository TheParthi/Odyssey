import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the fewest lights that must be switched off so that no dark flat sits between two lit ones',
  'nums',
  'A plain function is enough; the state is one copy of the row and a counter.',
  'Removing a forbidden local pattern from a row with as few edits as possible.',
);

export const disturbedPeople = problem<In, number>({
  id: 'disturbed-people',
  title: 'Disturbed People',
  source: restCredit(1106, 'Disturbed People', [
    page('TakeUForward practice page: "Disturbed People"', 'https://takeuforward.org/practice/dsa/disturbed-people'),
    page('Codeforces 1077B: a similar row-of-flats problem', 'https://codeforces.com/problemset/problem/1077/B', 'related'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1106'],
  fields: [{ name: 'nums', label: 'Lights', hint: 'Only 0 (off) and 1 (on), separated by commas. 3 to 7 flats.' }],
  limits: '3–7 flats, each 0 or 1. (The original allows up to 100 flats; seven keeps the try-every-choice search under the step budget.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 3, max: 7, lo: 0, hi: 1 });
    if (!a.ok) return a;
    if (a.input.some((x) => x !== 0 && x !== 1)) return err('nums', 'Every light must be 0 or 1.');
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    let states = new Map<string, number>();
    const first = nums[0] === 1 ? [0, 1] : [0];
    const second = nums[1] === 1 ? [0, 1] : [0];
    for (const x of first) {
      for (const y of second) {
        const cost = (nums[0] === 1 && x === 0 ? 1 : 0) + (nums[1] === 1 && y === 0 ? 1 : 0);
        const key = `${S(x)}${S(y)}`;
        states.set(key, Math.min(states.get(key) ?? Infinity, cost));
      }
    }
    for (let k = 2; k < nums.length; k++) {
      const next = new Map<string, number>();
      const options = nums[k] === 1 ? [0, 1] : [0];
      for (const [key, cost] of states) {
        const x = Number(key[0]);
        const y = Number(key[1]);
        for (const z of options) {
          if (y === 0 && x === 1 && z === 1) continue;
          const c = cost + (nums[k] === 1 && z === 0 ? 1 : 0);
          const nk = `${S(y)}${S(z)}`;
          next.set(nk, Math.min(next.get(nk) ?? Infinity, c));
        }
      }
      states = next;
    }
    return Math.min(...states.values());
  },
  format: (o) => S(o),
  pic(v, input) {
    const row = Array.isArray(v['a']) ? (v['a'] as number[]) : Array.isArray(v['after']) ? (v['after'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < row.length) marks['i'] = v['i'];
    const highlight = typeof v['i'] === 'number' ? [v['i'] - 1, v['i'], v['i'] + 1].filter((x) => x >= 0 && x < row.length) : [];
    return arrayViz(row, { marks, highlight });
  },
  brute: {
    name: 'Try every set of lights to switch off',
    idea: 'Each bit of a mask says whether that flat is switched off. For every mask, build the resulting row, count how many lit flats it really changed, and check the row for a dark flat between two lit ones. Keep the smallest count that leaves nobody disturbed. Exponential, but it cannot miss the answer.',
    watch: ['n', 'best', 'mask', 'after', 'changed', 'calm', 'i'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  let best = n;
  for (let mask = 0; mask < 1 << n; mask++) {
    const after = nums.map((x, i) => ((mask >> i) & 1) === 1 ? 0 : x);
    const changed = nums.filter((x, i) => ((mask >> i) & 1) === 1 && x === 1).length;
    if (changed >= best) {
      continue;
    }
    let calm = true;
    for (let i = 1; i < n - 1; i++) {
      if (after[i] === 0 && after[i - 1] === 1 && after[i + 1] === 1) {
        calm = false;
        break;
      }
    }
    if (calm) {
      best = changed;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of flats as n.', 'The mask range and the checking loop both depend on the row length.', 'Reads nums.length once into a constant.', 'Writing nums.length everywhere works but reads more noisily.', 'Naming a size that several loops share.'),
      N(3, 'Starts best at n, more than any real answer can need.', 'Switching off every light always leaves nobody disturbed, so the answer is at most n.', 'Any mask that works with fewer changes replaces this start value.', 'Infinity would also work, but n is a true upper bound and prints nicely.', 'A running minimum seeded with a safe upper bound.'),
      N(4, 'Walks over every mask from 0 to 2^n - 1.', 'Each mask is one choice of which flats to switch off, so all choices get tried.', 'Bit i of mask set means flat i is switched off; 1 << n is 2 to the power n.', 'Recursion that decides flat by flat would enumerate the same choices.', 'Exhaustive search over subsets of a small set.'),
      N(5, 'Builds the row as it looks after this mask is applied.', 'The disturbance check must look at the lights after the switching, not before.', 'map keeps a light unless its bit is set, in which case it becomes 0.', 'Editing a shared copy and undoing it later would save memory but invite bugs.', 'Applying a candidate choice before testing it.'),
      N(6, 'Counts how many lit flats this mask actually switches off.', 'Setting the bit of a dark flat changes nothing, so it must not count as an edit.', 'filter keeps flats whose bit is set and whose light was 1; length counts them.', 'Counting set bits of the mask would overcount flats that were already dark.', 'Measuring the true cost of a candidate.'),
      N(7, 'Skips this mask when it cannot beat the best so far.', 'A choice that costs as much as the best known one cannot improve the answer.', 'Compares changed with best before doing the slower check.', 'Checking every mask fully gives the same answer with many more steps.', 'Pruning in an exhaustive search.'),
      N(8, 'Moves on to the next mask.', 'This mask is already too expensive to matter.', 'continue jumps back to the mask loop.', 'Wrapping the rest of the body in an else would nest the code deeper.', 'Early exit from one round of a search.'),
      N(10, 'Assumes the new row is calm until a disturbed flat is found.', 'One disturbed flat is enough to reject the mask.', 'A boolean flag that the check below may turn false.', 'A helper function returning true or false would hide the check.', 'Checking that no position breaks a rule.'),
      N(11, 'Visits every inner flat, the only ones that have two neighbours.', 'A flat at either end has only one neighbour and can never be disturbed.', 'i runs from 1 to n - 2.', 'Starting at 0 would read outside the row at i - 1.', 'Scanning windows of three neighbours.'),
      N(12, 'Checks whether flat i is dark with both neighbours lit.', 'That is exactly the disturbed pattern the task forbids.', 'Three comparisons joined by &&, on the row after switching.', 'Comparing a joined string to "101" also works but is slower to read.', 'Spotting a forbidden local pattern.'),
      N(13, 'Marks this row as not calm.', 'A disturbed flat means this mask fails.', 'Sets the flag to false.', 'Returning early is impossible here, since other masks still need trying.', 'Recording a failed check.'),
      N(14, 'Stops checking this row.', 'One disturbed flat already rules the mask out.', 'break leaves the inner loop only.', 'Checking the remaining flats would just waste steps.', 'Short-circuiting a validity check.'),
      N(17, 'Checks whether the row passed the test.', 'Only a calm row is an allowed result.', 'Reads the flag set by the scan.', 'Folding this into the loop condition would be harder to follow.', 'Accepting a candidate after validation.'),
      N(18, 'Records this mask\'s cost as the new best.', 'It is calm and cheaper than anything found before, thanks to the earlier skip.', 'A plain assignment to best.', 'Math.min would also work but the skip already guarantees changed is smaller.', 'Updating a running minimum.'),
      N(21, 'Returns the fewest switches found.', 'Every choice has been considered, so best is optimal.', 'best holds the smallest cost of any calm row.', 'Returning the mask instead would answer which lights, not how many.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n)', reason: 'There are 2^n masks and each one builds and scans a row of n flats; only one row is stored at a time.' },
  },
  optimal: {
    name: 'Fix each pattern by switching off its right-hand light',
    idea: 'Scan left to right. When flat i is dark between two lit flats, switch off the light at i + 1. That light is the only choice that can also fix the next pattern to the right (as in 1 0 1 0 1), and nothing to the left still needs it.',
    watch: ['a', 'count', 'i'],
    listing: `function solve({ nums }) {
  const a = nums.slice();
  let count = 0;
  for (let i = 1; i < a.length - 1; i++) {
    if (a[i] === 0 && a[i - 1] === 1 && a[i + 1] === 1) {
      a[i + 1] = 0;
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Copies the row into a so it can be edited.', 'Switching lights off changes later checks, so the edits must be visible to the scan.', 'slice makes a shallow copy of the array of numbers.', 'Editing nums directly would change the caller\'s data.', 'Working on a scratch copy of the input.'),
      N(3, 'Starts the switch counter at zero.', 'No light has been switched off yet.', 'A plain number that grows by one per switch.', 'Comparing a and nums at the end would also count the changes.', 'Counting greedy actions as they happen.'),
      N(4, 'Visits every inner flat from left to right.', 'Only inner flats can be disturbed, and the left-to-right order makes the greedy choice safe.', 'i runs from 1 to the second-to-last index.', 'Scanning right to left would need the mirror rule (switch off the left light).', 'One pass of a left-to-right greedy.'),
      N(5, 'Checks whether flat i is disturbed right now.', 'Earlier switches may already have fixed it, so the current row is read.', 'Three comparisons on the edited copy a.', 'Checking the original nums would repeat fixes that were already made.', 'Detecting a pattern on live, edited data.'),
      N(6, 'Switches off the light on the right of flat i.', 'The left light can only help flats to the left, which are settled; the right light may also fix flat i + 2.', 'Writes 0 into a at i + 1, which later checks will see.', 'Switching off i - 1 also fixes flat i but can never help a later pattern.', 'The exchange argument behind many greedy choices.'),
      N(7, 'Counts this switch.', 'Each switch is one unit of the answer.', 'count grows by one.', 'Counting at the end would need a second pass.', 'Tallying greedy actions.'),
      N(10, 'Returns the number of lights switched off.', 'After the scan no inner flat is disturbed, and no fewer switches could do it.', 'count is the answer.', 'Returning a would show which lights, not how many.', 'Reporting the cost of a greedy plan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over the flats with constant work per flat; the edited copy of the row takes O(n) memory.' },
  },
  teaching: {
    statement: 'A row of flats is written as 0 (light off) and 1 (light on). A flat whose light is off is disturbed when the flats on both sides have their lights on; the two end flats have only one neighbour and are never disturbed. You may switch lights off (turn a 1 into a 0), never on. Find the smallest number of lights to switch off so that nobody is disturbed.',
    inputFormat: 'nums: a list of 0s and 1s, one per flat, at least 3 long.',
    outputFormat: 'One number: the fewest lights to switch off.',
    intuition: 'Every disturbed flat sits in a 1 0 1 window and needs one of its two lights gone. Reading left to right, the left light only matters to windows already handled, while the right light can also be the left light of the next 1 0 1. So the right one is never a worse pick.',
    bruteForce: 'Try every subset of lights to switch off (2^n of them), check each resulting row for a 1 0 1 window, and keep the cheapest calm one: O(2^n · n).',
    optimal: 'One left-to-right scan: whenever a 1 0 1 window is centred at i, switch off the light at i + 1 and count it. O(n) time.',
    edgeCases: ['No 1 0 1 window at all (such as all lights off) → 0.', 'Overlapping windows like 1 0 1 0 1 → one switch at the shared middle light fixes both.', 'A disturbed flat right next to the end still needs one switch.', 'Windows far apart need one switch each.'],
    mistakes: ['Switching off the left light, which misses the chance to fix two windows at once.', 'Checking the original row instead of the edited one, so a fixed window is counted again.', 'Treating the end flats as possibly disturbed.'],
    hints: ['A disturbed flat needs one of exactly two lights to go out. Which one can help later windows?', 'When you scan from left to right, can a light to the left of flat i matter to any flat after i?'],
    interview: 'State the window rule, give the exponential baseline, then argue the greedy with an exchange: replacing any fix of the leftmost window by its right-hand light never makes the plan worse.',
  },
  examples: [
    { name: 'Overlapping and separate windows', raw: { nums: '1, 0, 1, 0, 1, 0, 1' }, why: 'The first two windows share a light; the third needs its own switch, so the answer is 2.' },
    { name: 'Nobody disturbed', raw: { nums: '0, 1, 1, 0, 0, 1, 1' }, why: 'Dark flats never have two lit neighbours, so nothing needs switching: 0.' },
    { name: 'One window in the middle', raw: { nums: '1, 1, 0, 1, 1' }, why: 'A single 1 0 1 window needs exactly one switch.' },
    { name: 'All dark', raw: { nums: '0, 0, 0' }, why: 'The smallest row; no light is on, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, 7);
    const lit = rand() < 0.5 ? 0.5 : 0.7;
    return { nums: Array.from({ length: n }, () => (rand() < lit ? 1 : 0)).join(', ') };
  },
});
