import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';
import type { Pic } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const TITLE = 'Making Array Parity Alternating';

const header = solveNote(
  'returns [fewest ±1 steps to make the parities alternate, smallest max - min among the arrays reached in that many steps]',
  'nums',
  'A plain function; the list is only read (the brute force edits its own copies).',
  'Repairing a sequence that must alternate between two kinds while disturbing it as little as possible.',
);

const parityOf = (x: number): number => Math.abs(x % 2);

const brutePic: Pic<In> = (v, input) => {
  const b = Array.isArray(v['b']) ? (v['b'] as number[]) : input.nums;
  const wrong = Array.isArray(v['wrong']) ? (v['wrong'] as number[]) : [];
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
  return arrayViz(b, { marks, highlight: wrong.length > 0 ? wrong : Object.values(marks) });
};

const scanPic: Pic<In> = (v, input) => {
  const start = typeof v['start'] === 'number' ? v['start'] : 0;
  const wrong: number[] = [];
  input.nums.forEach((x, k) => {
    if (parityOf(x) !== (k + start) % 2) wrong.push(k);
  });
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
  return arrayViz(input.nums, { marks, highlight: wrong });
};

export const makingArrayParityAlternating = problem<In, number[]>({
  id: 'making-array-parity-alternating',
  title: TITLE,
  source: restCredit(1358, TITLE, [page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/making-array-parity-alternating')]),
  family: 'greedy',
  catalogueIds: ['t1358'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 8 whole numbers from -1000000000 to 1000000000, separated by commas.' }],
  limits: '1–8 numbers, each from -10^9 to 10^9. (The original allows 100,000 numbers; eight keep every ±1 choice of the brute force visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: -1_000_000_000, hi: 1_000_000_000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const costs = [0, 1].map((start) => nums.filter((x, k) => parityOf(x) !== (k + start) % 2).length);
    const ops = Math.min(costs[0] ?? 0, costs[1] ?? 0);
    let best = Infinity;
    for (const start of [0, 1]) {
      if (costs[start] !== ops) continue;
      const options = nums.map((x, k): number[] => (parityOf(x) === (k + start) % 2 ? [x] : [x - 1, x + 1]));
      const candidates = options.flat();
      for (const low of candidates) {
        let top = -Infinity;
        let ok = true;
        for (const opts of options) {
          const pick = opts.filter((o) => o >= low);
          if (pick.length === 0) {
            ok = false;
            break;
          }
          top = Math.max(top, Math.min(...pick));
        }
        if (ok) best = Math.min(best, top - low);
      }
    }
    return [ops, best];
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic: brutePic,
  brute: {
    name: 'Try every ±1 choice for the misplaced entries',
    idea: 'An entry with the wrong parity must change, and one step (+1 or -1) is the cheapest change; an entry with the right parity should not move, since fixing it again costs two steps. So for each starting parity with the fewest misplaced entries, try every +1/-1 combination and keep the smallest spread.',
    watch: ['n', 'wrongs', 'i', 'ops', 'range', 'wrong', 'mask', 'b', 'k'],
    pic: brutePic,
    listing: `function solve({ nums }) {
  const n = nums.length;
  const wrongs = [[], []];
  for (let i = 0; i < n; i++) {
    wrongs[Math.abs(nums[i] % 2) === i % 2 ? 1 : 0].push(i);
  }
  const ops = Math.min(wrongs[0].length, wrongs[1].length);
  let range = Infinity;
  for (const wrong of wrongs) {
    if (wrong.length !== ops) {
      continue;
    }
    for (let mask = 0; mask < (1 << wrong.length); mask++) {
      const b = nums.slice();
      for (let k = 0; k < wrong.length; k++) {
        b[wrong[k]] += (mask >> k) & 1 ? 1 : -1;
      }
      range = Math.min(range, Math.max(...b) - Math.min(...b));
    }
  }
  return [ops, range];
}`,
    notes: [
      header,
      N(2, 'Stores the count of numbers as n.', 'Both the classification loop and the patterns run over all positions.', 'A plain read of nums.length.', 'Reading nums.length each time is equivalent.', 'Naming the input size up front.'),
      N(3, 'Starts two lists of misplaced positions, wrongs.', 'wrongs[0] is for the pattern even-odd-even…, wrongs[1] for odd-even-odd….', 'Two empty arrays inside one array, indexed by the pattern.', 'Two separately named arrays work but need duplicated loops below.', 'Comparing a small number of target patterns.'),
      N(4, 'Visits every position i.', 'Each entry is misplaced for exactly one of the two patterns.', 'i runs from 0 to n - 1.', 'for…of with entries() is the same walk.', 'Classifying every element once.'),
      N(5, 'Files position i under the pattern it breaks.', 'If its parity equals i % 2 it fits even-first and breaks odd-first, and the other way round.', 'Math.abs makes -3 % 2 (which is -1) count as odd; the ternary picks list 1 or 0.', 'Two if statements, one per pattern, say the same thing more slowly.', 'Sorting items into buckets by a test.'),
      N(7, 'Takes the cheaper pattern\'s count as the fewest steps, ops.', 'Each misplaced entry needs exactly one step, and nothing else needs any.', 'Math.min of the two list lengths.', 'Simulating the edits is not needed to count them.', 'Choosing the cheaper of two targets.'),
      N(8, 'Starts the smallest spread found at Infinity.', 'Any real array will have a smaller spread.', 'Infinity loses every Math.min.', 'Using the first array\'s spread needs a special first step.', 'A running minimum with a sentinel.'),
      N(9, 'Takes each pattern\'s misplaced list in turn, wrong.', 'Both patterns may tie on the fewest steps.', 'for…of over the two lists.', 'An index loop over 0 and 1 is the same.', 'Trying every candidate target.'),
      N(10, 'Checks whether this pattern costs more than the fewest.', 'Only arrays reached in exactly ops steps may be compared.', 'Compares the list length with ops.', 'Filtering the lists first is the same idea.', 'Restricting a second objective to optimal first choices.'),
      N(11, 'Skips this pattern.', 'It needs more steps than the best, so it cannot be used.', 'continue moves on to the next pattern.', 'Nesting the loop in an else block is equivalent.', 'Guard clauses in a loop.'),
      N(13, 'Walks through every +1/-1 combination, mask.', 'Each misplaced entry can go up or down, and the best mix is not obvious yet.', 'Bit k of mask set means entry wrong[k] goes up.', 'Recursion over the entries gives the same combinations.', 'Enumerating binary choices with a bitmask.'),
      N(14, 'Copies the numbers into b.', 'Each combination must start from the original values.', 'slice makes a fresh copy.', 'Editing nums and undoing afterwards saves memory but is easier to get wrong.', 'Simulating one choice on a scratch copy.'),
      N(15, 'Visits each misplaced entry k of this pattern.', 'All of them must change by one step.', 'k indexes into wrong, which holds the positions.', 'for…of with entries() works too.', 'Applying a combination item by item.'),
      N(16, 'Moves that entry up or down by one, as bit k says.', 'One step flips its parity, fixing it.', '(mask >> k) & 1 reads bit k; 1 means +1, 0 means -1.', 'Storing the choice in an array is clearer but longer.', 'Decoding a bitmask into actions.'),
      N(18, 'Keeps the smaller of the best spread and this array\'s spread.', 'The second goal is the smallest max - min among cheapest arrays.', 'Math.max and Math.min over b, then subtract.', 'Tracking min and max in the loop above avoids a rescan.', 'Updating a running minimum.'),
      N(21, 'Returns [fewest steps, smallest spread].', 'Every cheapest array has been tried.', 'A two-number array, as the question asks.', 'An object with names would read better but changes the expected shape.', 'Returning a pair of answers.'),
    ],
    complexity: { time: 'O(2^(n/2) · n)', space: 'O(n)', reason: 'The cheaper pattern has at most n/2 misplaced entries, so at most 2^(n/2) combinations per pattern, each copied and scanned in O(n).' },
  },
  optimal: {
    name: 'Pull every misplaced entry toward the rest',
    idea: 'For a pattern, the correctly placed entries stay put and span [lo, hi]. A misplaced entry below lo should step up, one above hi should step down, and one inside has a choice that stays inside. So the spread is max(hi, x - 1) - min(lo, x + 1) over misplaced x, with one exception: if lo = hi and only entries equal to it are misplaced, they must leave by 1.',
    watch: ['ops', 'range', 'start', 'lo', 'hi', 'wrong', 'i', 'low', 'high', 'stuck', 'r'],
    pic: scanPic,
    listing: `function solve({ nums }) {
  let ops = Infinity;
  let range = Infinity;
  for (let start = 0; start < 2; start++) {
    let lo = Infinity;
    let hi = -Infinity;
    let wrong = 0;
    for (let i = 0; i < nums.length; i++) {
      if (Math.abs(nums[i] % 2) === (i + start) % 2) {
        lo = Math.min(lo, nums[i]);
        hi = Math.max(hi, nums[i]);
      } else {
        wrong++;
      }
    }
    let low = lo;
    let high = hi;
    let stuck = false;
    for (let i = 0; i < nums.length; i++) {
      if (Math.abs(nums[i] % 2) !== (i + start) % 2) {
        low = Math.min(low, nums[i] + 1);
        high = Math.max(high, nums[i] - 1);
        stuck = stuck || (nums[i] === lo && nums[i] === hi);
      }
    }
    const r = stuck && high === low ? 1 : high - low;
    if (wrong < ops) {
      ops = wrong;
      range = r;
    } else if (wrong === ops) {
      range = Math.min(range, r);
    }
  }
  return [ops, range];
}`,
    notes: [
      header,
      N(2, 'Starts the fewest steps found at Infinity.', 'The first pattern always improves on it.', 'Infinity is larger than any count.', 'Computing pattern 0 before the loop avoids the sentinel but duplicates code.', 'A running minimum with a sentinel.'),
      N(3, 'Starts the best spread at Infinity.', 'It is replaced when a cheaper pattern appears and lowered on a tie.', 'Infinity loses every Math.min.', 'null with special cases would do the same, less neatly.', 'A second running minimum, tied to the first.'),
      N(4, 'Tries both patterns: start 0 means even first, start 1 means odd first.', 'Either alternation is allowed, and either may be cheaper.', 'Position i must have parity (i + start) % 2.', 'Writing the two patterns out by hand doubles the code.', 'Checking a fixed small set of targets.'),
      N(5, 'Starts the smallest correctly placed value, lo, at Infinity.', 'The entries that stay put fix part of the final range.', 'Math.min will lower it to the first such entry.', 'Sorting the staying values gives the same minimum more slowly.', 'Tracking a minimum in one pass.'),
      N(6, 'Starts the largest correctly placed value, hi, at -Infinity.', 'Together with lo it is the range nobody can shrink.', 'Math.max will raise it to the first such entry.', 'A single pass with both min and max is the cheapest way.', 'Tracking a maximum in one pass.'),
      N(7, 'Starts the misplaced count for this pattern at 0.', 'Each misplaced entry costs exactly one step.', 'Incremented once per entry with the wrong parity.', 'Counting with filter is the same in one line but a separate pass.', 'Counting the cost of a target.'),
      N(8, 'Walks every position i for the first pass.', 'The correctly placed range must be known before misplaced entries can be judged against it.', 'i runs over all indices.', 'One pass is possible only by ignoring the lo = hi corner case.', 'A first pass that gathers fixed facts.'),
      N(9, 'Checks whether entry i already has the parity this pattern wants.', 'Correct entries stay put; moving one would cost two steps.', 'Math.abs turns the -1 remainder of negative odd numbers into 1.', 'Using & 1 also handles negatives in JavaScript, but less obviously.', 'Classifying elements against a target.'),
      N(10, 'Lowers lo to include this staying entry.', 'The final array must contain it unchanged.', 'Math.min of lo and the entry.', 'An if comparison does the same.', 'Updating a running minimum.'),
      N(11, 'Raises hi to include this staying entry.', 'The final array must contain it unchanged.', 'Math.max of hi and the entry.', 'An if comparison does the same.', 'Updating a running maximum.'),
      N(13, 'Counts entry i as misplaced.', 'It will need exactly one step.', 'wrong grows by one.', 'Storing its position too would help print the final array.', 'Counting the cost of a target.'),
      N(16, 'Starts the final minimum, low, at lo.', 'Misplaced entries can only extend the range, never shrink it.', 'A copy, so lo stays available for the corner-case check.', 'Overwriting lo would lose the value line 23 needs.', 'Separating fixed facts from running results.'),
      N(17, 'Starts the final maximum, high, at hi.', 'Same reason as low, on the other side.', 'A copy of hi, taken before any misplaced entry is seen.', 'Overwriting hi would lose the value line 23 needs.', 'Separating fixed facts from running results.'),
      N(18, 'Starts the corner-case flag, stuck, as false.', 'It records whether some misplaced entry equals a one-value fixed range.', 'Set on line 23 when that happens.', 'Counting such entries works too; only "any" matters.', 'Remembering a special case during a scan.'),
      N(19, 'Walks every position i for the second pass.', 'Now each misplaced entry can be judged against [lo, hi].', 'i runs over all indices again.', 'Saving the misplaced positions in pass one would skip the others here.', 'A second pass using facts from the first.'),
      N(20, 'Checks whether entry i is misplaced for this pattern.', 'Only misplaced entries move.', 'The same parity test as line 9, negated.', 'Reusing a stored list from pass one avoids recomputing it.', 'Selecting the elements to adjust.'),
      N(21, 'Lets the entry stepped up, x + 1, lower the minimum if it is smaller.', 'An entry below the fixed range should step up; its x + 1 is then the lowest value. Inside the range, x + 1 changes nothing.', 'Math.min of low and nums[i] + 1.', 'Branching on where x lies says the same with more lines.', 'Greedy: move each item toward the fixed block.'),
      N(22, 'Lets the entry stepped down, x - 1, raise the maximum if it is larger.', 'An entry above the fixed range should step down; x - 1 is then the highest value.', 'Math.max of high and nums[i] - 1.', 'Branching on where x lies says the same with more lines.', 'Greedy: move each item toward the fixed block.'),
      N(23, 'Notes when the fixed range is a single value equal to this entry.', 'Then both x - 1 and x + 1 sit outside the range, so the entry must widen it by 1.', 'True if it was already true, or if nums[i] equals both lo and hi.', 'Checking lo === hi once and counting equal entries is equivalent.', 'Catching the one case the greedy rule misses.'),
      N(26, 'Works out this pattern\'s spread, r.', 'Usually high - low; if every value collapsed onto one stuck point, the stuck entries add 1.', 'When stuck and high === low, all stuck entries move the same way, giving spread 1.', 'If other entries already widened the range, the stuck ones fit inside it at no cost.', 'Applying a correction to a greedy result.'),
      N(27, 'Checks whether this pattern needs fewer steps than the best so far.', 'The step count is the main goal; the spread only breaks ties.', 'Compares the two counts.', 'Sorting the two patterns by cost first is the same.', 'Lexicographic comparison of (steps, spread).'),
      N(28, 'Records this pattern\'s step count as the best.', 'It is strictly cheaper.', 'A plain assignment.', 'Math.min would lose the link to the spread.', 'Replacing the leader of a two-part comparison.'),
      N(29, 'Takes this pattern\'s spread as the best spread.', 'The old spread belonged to a more expensive pattern and no longer counts.', 'A plain assignment.', 'Keeping the old spread would mix spreads from different step counts.', 'Resetting the tie-breaker with the leader.'),
      N(30, 'Handles a pattern that ties on the step count.', 'Both patterns are cheapest, so the smaller spread wins.', 'Reached only when wrong equals ops.', 'Collecting both results and sorting them is the same.', 'Breaking ties by a second goal.'),
      N(31, 'Keeps the smaller spread of the tied patterns.', 'The question wants the smallest spread among cheapest arrays.', 'Math.min of the two spreads.', 'An if comparison does the same.', 'Updating a running minimum.'),
      N(34, 'Returns [fewest steps, smallest spread].', 'Both patterns have been judged.', 'A two-number array.', 'Returning the final array as well would need the choices recorded.', 'Returning a pair of answers.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two patterns, each with two linear passes and constant work per entry; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers. One step adds 1 to an entry or subtracts 1 from it. Make the parities alternate along the list (even, odd, even, … or odd, even, odd, …) using as few steps as possible. Among all lists reachable with that fewest number of steps, find the smallest possible difference between the largest and smallest entry. Return both numbers.',
    inputFormat: 'nums: whole numbers (they may be negative), at least one.',
    outputFormat: 'Two numbers written like [2, 5]: the fewest steps, then the smallest max - min.',
    intuition: 'An entry with the wrong parity needs one step and an entry with the right parity needs none, so the step count is just the number of misplaced entries for the cheaper pattern. The entries that stay put form a fixed block; every misplaced one should step toward that block.',
    bruteForce: 'For each cheapest pattern, try all 2^w ways to send the w misplaced entries up or down: O(2^(n/2) · n).',
    optimal: 'Two linear passes per pattern: one finds the fixed block [lo, hi], the next pulls each misplaced entry toward it, with one corner case when the block is a single value. O(n) time, O(1) memory.',
    edgeCases: ['One entry: it already alternates, so the answer is [0, 0].', 'Negative odd numbers give remainder -1 in JavaScript; take the absolute value before comparing.', 'Both patterns may tie on steps; the smaller spread of the two counts.', 'All entries equal: the misplaced ones must leave the shared value, so the spread is at least 1.', 'Values near ±10^9 are fine in JavaScript numbers; in a 32-bit language x + 1 or the difference can overflow, so use 64-bit integers.'],
    mistakes: ['Checking only the even-first pattern.', 'Moving a correctly placed entry, which costs two steps.', 'Assuming a misplaced entry inside the fixed block never matters, missing the single-value block case.', 'Using x % 2 === 1 to test oddness, which fails for negative numbers.'],
    hints: ['How many steps does a misplaced entry need at the least, and what about a correctly placed one?', 'Once you know which entries stay put, which way should each misplaced entry move?'],
    interview: 'Ask whether the alternation may start with odd; here both are allowed and the cheaper is used. Show the step count first, then argue that each misplaced entry has an obvious best direction relative to the fixed block, and point out the one tie case where it does not.',
  },
  examples: [
    { name: 'Pull toward the fixed block', raw: { nums: '7, 7, 8, 1, 12' }, why: 'Misplaced entries sit outside the staying range and must step toward it.' },
    { name: 'Tie and a stuck block', raw: { nums: '8, 8, 8, 8' }, why: 'Both patterns need 2 steps, and the moved entries cannot stay at 8, so the spread is 1.' },
    { name: 'Single entry', raw: { nums: '-3' }, why: 'One number already alternates: [0, 0].' },
    { name: 'Negative numbers', raw: { nums: '-4, 0, -9, 3' }, why: 'Odd negatives give remainder -1, which must still count as odd.' },
    { name: 'Far-apart values', raw: { nums: '-1000000000, 999999999, 5, 1000000000' }, why: 'Values near the limits: the spread is close to 2 · 10^9, beyond a 32-bit integer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const r = rand();
    const lo = r < 0.3 ? 0 : r < 0.6 ? -5 : r < 0.9 ? -30 : -1_000_000_000;
    const hi = r < 0.3 ? 3 : r < 0.6 ? 5 : r < 0.9 ? 30 : 1_000_000_000;
    const nums = Array.from({ length: n }, (): number => randInt(rand, lo, hi));
    return { nums: nums.join(', ') };
  },
});
