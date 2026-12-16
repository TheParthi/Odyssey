import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the 1-based positions of the longest subsequence whose values go up by exactly 1 each step, choosing the lexicographically smallest positions on a tie',
  'nums',
  'A plain function is enough; the DP table and the answer are local arrays.',
  'Longest-chain questions where each next item must have one exact value.',
);

function marksOf(v: Readonly<Record<string, unknown>>, n: number): Record<string, number> {
  const marks: Record<string, number> = {};
  for (const name of ['i', 'j', 'start', 'cur']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < n) marks[name] = x;
  }
  return marks;
}

function pickedOf(v: Readonly<Record<string, unknown>>): number[] {
  return Array.isArray(v['picked']) ? (v['picked'] as unknown[]).filter((x): x is number => typeof x === 'number').map((x): number => x - 1) : [];
}

export const consecutiveSubsequence = problem<In, number[]>({
  id: 'consecutive-subsequence',
  title: 'Consecutive Subsequence',
  source: restCredit(1241, 'Consecutive Subsequence', [
    tufPage('consecutive-subsequence', 'Consecutive Subsequence'),
    page('Codeforces 977F "Consecutive Subsequence" (related: any longest chain is accepted there)', 'https://codeforces.com/problemset/problem/977/F', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t1241'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 1–100. (The original allows 2 × 10^5 numbers up to 10^9; ten keeps every chain visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    let bestSet: number[] = [];
    for (let mask = 1; mask < 1 << n; mask++) {
      const idx: number[] = [];
      for (let b = 0; b < n; b++) if ((mask >> b) & 1) idx.push(b + 1);
      let okChain = true;
      for (let t = 1; t < idx.length; t++) if ((nums[(idx[t] ?? 1) - 1] ?? 0) !== (nums[(idx[t - 1] ?? 1) - 1] ?? 0) + 1) okChain = false;
      if (!okChain) continue;
      if (idx.length > bestSet.length) bestSet = idx;
      else if (idx.length === bestSet.length) {
        const diff = idx.findIndex((x, t) => x !== bestSet[t]);
        if (diff >= 0 && (idx[diff] ?? 0) < (bestSet[diff] ?? 0)) bestSet = idx;
      }
    }
    return bestSet;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const marks = marksOf(v, input.nums.length);
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: pickedOf(v) });
  },
  brute: {
    name: 'Quadratic DP on chain length, then greedy rebuild',
    idea: 'f[i] is the longest chain that starts at position i. Going from right to left, f[i] = 1 + the largest f[j] over later positions j holding nums[i] + 1, found by checking every later j. The leftmost position with the largest f starts the answer; then take, each time, the first later position that continues the chain at full length.',
    watch: ['n', 'f', 'i', 'j', 'start', 'picked', 'cur'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const f = new Array(n).fill(1);
  const picked = [];
  let start = 0;
  let cur = 0;
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) {
      if (nums[j] === nums[i] + 1 && f[j] + 1 > f[i]) {
        f[i] = f[j] + 1;
      }
    }
  }
  for (let i = 1; i < n; i++) {
    if (f[i] > f[start]) {
      start = i;
    }
  }
  picked.push(start + 1);
  cur = start;
  for (let j = start + 1; j < n; j++) {
    if (nums[j] === nums[cur] + 1 && f[j] === f[cur] - 1) {
      picked.push(j + 1);
      cur = j;
    }
  }
  return picked;
}`,
    notes: [
      header,
      N(2, 'Stores the number of values in n.', 'All loops below are bounded by it.', 'nums.length is copied into a constant.', 'Reading nums.length each time works the same.', 'Naming a bound used in several loops.'),
      N(3, 'Creates f with 1 everywhere.', 'Every single value is a chain of length 1 on its own.', 'An array of n ones, improved from right to left.', 'Starting at 0 would need a +1 everywhere it is read.', 'Seeding a longest-chain DP table.'),
      N(4, 'Creates picked, the empty list of chosen positions.', 'It is filled by the rebuild once the DP table is complete.', 'An empty array that push will fill in order.', 'Declaring it here keeps it visible in every step of the trace.', 'Preparing the output of a reconstruction.'),
      N(5, 'Starts start, the first position, at index 0.', 'Position 0 is the leftmost, so it wins every tie unless beaten.', 'start will hold an index whose f is largest so far.', 'Math.max over f gives the length, not the position.', 'Finding the first index of the maximum.'),
      N(6, 'Starts cur, the last position taken, at index 0.', 'It is set properly once the start is known.', 'A let that will follow the chain during the rebuild.', 'Declaring it up front keeps every watched name in scope.', 'A cursor for walking a chain.'),
      N(7, 'Visits positions i from right to left.', 'f[i] depends on positions after i, which must be finished first.', 'i runs from n - 1 down to 0.', 'Left to right would compute "chains ending at i", which makes the lexicographic rebuild harder.', 'Filling a DP table in dependency order.'),
      N(8, 'Checks every later position j as a next step after i.', 'The chain may skip positions, so any later j can follow.', 'j runs from i + 1 to the end.', 'A map from value to best f removes this inner loop.', 'The inner loop of a quadratic DP.'),
      N(9, 'Checks that j holds nums[i] + 1 and gives a longer chain.', 'Only an exact +1 step may follow, and only a longer chain improves f[i].', 'Both tests joined with &&.', 'Math.max inside an equality test does the same.', 'Relaxing a DP entry from a valid predecessor.'),
      N(10, 'Sets f[i] to one more than f[j].', 'Starting at i and continuing with j\'s chain is the longest found so far.', 'A plain assignment.', 'Storing j as a "next" pointer would also allow a rebuild, but not the smallest one.', 'Improving a DP value.'),
      N(14, 'Scans the remaining positions for a longer chain.', 'The longest chain overall starts where f is largest.', 'i runs from 1 to the end.', 'Using >= in the test below would pick the last start instead.', 'Locating a maximum.'),
      N(15, 'Checks whether position i starts a strictly longer chain.', 'Strictly longer keeps the leftmost start on ties, which makes the positions smallest.', 'A strict comparison of two f values.', 'Using >= would break the tie towards the right.', 'Keeping the first maximum.'),
      N(16, 'Moves start to position i.', 'Its chain is the longest found so far.', 'A plain assignment.', 'Recording the length too is not needed; f[start] has it.', 'Updating an argmax.'),
      N(19, 'Starts the answer with the 1-based start position.', 'The answer lists positions counted from 1.', 'push adds start + 1, converting from a 0-based index.', 'Listing values instead of positions answers another question.', 'Converting to 1-based output.'),
      N(20, 'Sets cur, the last position taken so far, to start.', 'The next step must come after cur and hold nums[cur] + 1.', 'cur moves each time a position is taken.', 'Reading the last entry of picked each time also works.', 'Following a chain through a DP table.'),
      N(21, 'Scans the positions after start, left to right.', 'Taking the first suitable position at each step gives the smallest positions.', 'j runs once over the rest of the array.', 'Restarting from cur + 1 each time gives the same result.', 'A greedy rebuild of a DP answer.'),
      N(22, 'Checks that j continues the chain at full length.', 'It must hold nums[cur] + 1 and still allow the remaining f[cur] - 1 steps.', 'Both tests joined with &&.', 'Checking only the value could take a position whose chain is too short.', 'Choosing a step that keeps the optimum reachable.'),
      N(23, 'Adds position j (1-based) to the answer.', 'It is the earliest position that keeps the chain longest.', 'push appends j + 1.', 'Building the answer backwards would need a reverse at the end.', 'Recording a step of a rebuild.'),
      N(24, 'Moves the cursor cur to position j.', 'The next position must follow j and hold one more.', 'A plain assignment.', 'Leaving cur unchanged would look for the same value again.', 'Advancing along a chain.'),
      N(27, 'Returns the chosen positions.', 'The chain has been rebuilt to its full length.', 'picked holds f[start] positions in increasing order.', 'Returning only the length would drop the positions asked for.', 'The end of a DP with reconstruction.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'Each position checks every later position once while filling f; the rebuild is one more pass. f and the answer take O(n).' },
  },

  optimal: {
    name: 'Right-to-left DP with a value map, then greedy rebuild',
    idea: 'Walk from right to left keeping a map best: value → longest chain that starts at some later position holding that value. Then f[i] = 1 + best[nums[i] + 1] in O(1). The leftmost position with the largest f starts the answer, and one left-to-right pass takes the first position that keeps the chain at full length.',
    watch: ['n', 'f', 'best', 'picked', 'start', 'cur', 'i', 'j'],
    pic(v, input) {
      const best = v['best'];
      const i = v['i'];
      if (best instanceof Map && typeof i === 'number' && i >= 0 && i < input.nums.length) {
        const rows: Array<readonly [string, string]> = [...best].map(([key, len]): readonly [string, string] => [S(key), `longest chain starting with it: ${S(len)}`]);
        const want = (input.nums[i] ?? 0) + 1;
        return hashViz(input.nums, rows, i, S(want), best.has(want));
      }
      const marks = marksOf(v, input.nums.length);
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: pickedOf(v) });
    },
    listing: `function solve({ nums }) {
  const n = nums.length;
  const f = new Array(n).fill(0);
  const best = new Map();
  const picked = [];
  let start = 0;
  let cur = 0;
  for (let i = n - 1; i >= 0; i--) {
    f[i] = 1 + (best.get(nums[i] + 1) ?? 0);
    best.set(nums[i], Math.max(best.get(nums[i]) ?? 0, f[i]));
    if (f[i] >= f[start]) {
      start = i;
    }
  }
  picked.push(start + 1);
  cur = start;
  for (let j = start + 1; j < n; j++) {
    if (nums[j] === nums[cur] + 1 && f[j] === f[cur] - 1) {
      picked.push(j + 1);
      cur = j;
    }
  }
  return picked;
}`,
    notes: [
      header,
      N(2, 'Stores the number of values in n.', 'The loops and the table size use it.', 'nums.length is copied into a constant.', 'Reading nums.length each time works the same.', 'Naming a bound used more than once.'),
      N(3, 'Creates f, the chain length starting at each position.', 'The rebuild needs f for every position, not just the best.', 'An array of n zeros, filled right to left.', 'Keeping only the map would lose which position gives which length.', 'A DP table kept for reconstruction.'),
      N(4, 'Creates best: for each value, the longest chain starting with it further right.', 'It answers "how long can a chain go after value v + 1" in O(1).', 'A Map from value to length; values can be large, so not an array.', 'An array indexed by value would need room up to 10^9 in the original.', 'A value-keyed DP instead of an index-keyed scan.'),
      N(5, 'Creates picked, the empty list of chosen positions.', 'The rebuild fills it after the DP pass.', 'An empty array that push fills in order.', 'Declaring it here keeps it visible in every step.', 'Preparing the output of a reconstruction.'),
      N(6, 'Starts start, the chosen first position, at index 0.', 'It is replaced by the right-to-left pass below.', 'A let that ends up as the leftmost best start.', 'Finding it in a separate pass also works.', 'Tracking an argmax during the main pass.'),
      N(7, 'Starts cur, the last position taken, at index 0.', 'It is set properly once the start is known.', 'A let that follows the chain during the rebuild.', 'Declaring it up front keeps every watched name in scope.', 'A cursor for walking a chain.'),
      N(8, 'Visits positions from right to left.', 'best must only describe positions after i when f[i] is computed.', 'i runs from n - 1 down to 0.', 'Left to right would compute chains ending at i instead.', 'Processing so that the map holds only later items.'),
      N(9, 'Sets f[i] to 1 plus the best chain starting with nums[i] + 1.', 'A chain starting at i continues with the best later chain of the next value.', 'best.get gives that length, or 0 if the value never appears later.', 'Scanning every later j finds the same length in O(n).', 'A DP step answered by a hash lookup.'),
      N(10, 'Records f[i] for value nums[i] in best.', 'Positions further left that hold nums[i] - 1 will read it.', 'Math.max keeps the longest chain for that value.', 'Overwriting without max would be wrong if a shorter chain came later.', 'Updating a value-keyed DP entry.'),
      N(11, 'Checks whether i starts a chain at least as long as start\'s.', 'Moving left, >= keeps the leftmost of equally long chains.', 'A comparison of two f values.', 'Using > would keep the rightmost start on ties.', 'Leftmost argmax in a right-to-left pass.'),
      N(12, 'Moves start to position i.', 'Its chain is the longest seen, and it is the furthest left.', 'A plain assignment.', 'Storing the length separately is not needed; f[start] has it.', 'Updating an argmax.'),
      N(15, 'Adds the 1-based start position to the answer.', 'The answer lists positions counted from 1.', 'push adds start + 1.', 'Listing values instead of positions answers another question.', 'Converting to 1-based output.'),
      N(16, 'Sets cur to the start position.', 'The next step must come after it and hold one more.', 'A plain assignment.', 'Reading the last entry of picked each time also works.', 'Starting to walk a chain.'),
      N(17, 'Scans the positions after start, left to right.', 'The first suitable position at each step gives the smallest positions.', 'j passes once over the rest of the array.', 'Jumping with a stored "next" pointer may not give the smallest positions.', 'A greedy rebuild of a DP answer.'),
      N(18, 'Checks that j continues the chain at full length.', 'It must hold nums[cur] + 1 and still allow f[cur] - 1 more values.', 'Both tests joined with &&.', 'Checking only the value could take a position whose chain is too short.', 'Choosing a step that keeps the optimum reachable.'),
      N(19, 'Adds position j (1-based) to the answer.', 'It is the earliest position that keeps the chain longest.', 'push appends j + 1.', 'Building the answer backwards would need a reverse.', 'Recording a step of a rebuild.'),
      N(20, 'Moves the cursor cur to position j.', 'The next position must follow j and hold one more.', 'A plain assignment.', 'Leaving cur unchanged would look for the same value again.', 'Advancing along a chain.'),
      N(23, 'Returns the chosen positions.', 'The chain has been rebuilt to its full length.', 'picked holds f[start] positions in increasing order.', 'Returning only the length would drop the positions asked for.', 'The end of a DP with reconstruction.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One right-to-left pass with O(1) expected map work per position and one rebuild pass; f, the map and the answer take O(n).' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers. Pick a subsequence (keep the order, skipping is allowed) in which every value is exactly one more than the value before it, and make it as long as possible. Return the 1-based positions of the picked values. If several longest choices exist, return the one whose list of positions is lexicographically smallest.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'A list of positions (counted from 1), in increasing order.',
    intuition: 'Count, for each position, the longest chain that starts there: it is one more than the longest chain starting at a later position that holds the next value. Going right to left with a map from value to that length makes each step O(1). Starting the chain as far left as possible and then always taking the earliest position that keeps the full length gives the smallest positions.',
    bruteForce: 'Fill the same table by checking every later position for each position: O(n²) time. Trying every subsequence would be O(2^n · n).',
    optimal: 'Right-to-left DP with a value → length map, then a single greedy rebuild pass: O(n) time, O(n) memory.',
    edgeCases: ['A single number → the answer is [1].', 'No two values differ by exactly 1 → the best chain has length 1; the answer is [1], the first position.', 'Repeated values: only one copy can be used per step, and the earliest one that keeps the chain longest is taken.', 'A value may appear before the value one less than it; such a pair cannot be used in that order.'],
    mistakes: ['Returning values instead of positions, or 0-based positions.', 'Breaking ties towards a later start, which does not give the smallest positions.', 'During the rebuild, taking the first position with the right value even when its own chain is too short.'],
    hints: ['If position i starts a chain, which value must come next, and where?', 'Can a map from value to "longest chain starting with it" replace the inner loop?', 'To make the positions smallest, which start and which next step should you prefer?'],
    interview: 'Clarify that the step must be exactly +1 and that ties go to the smallest positions. Present the value-keyed DP, explain why going right to left suits the lexicographic rebuild, and note the O(n) expected time with a hash map.',
  },
  examples: [
    { name: 'Two chains of equal length', raw: { nums: '3, 4, 1, 5, 2, 3' }, why: '3, 4, 5 and 1, 2, 3 both have length 3; the first starts further left, so its positions [1, 2, 4] win.' },
    { name: 'A single number', raw: { nums: '7' }, why: 'The smallest input: the only chain is the number itself, [1].' },
    { name: 'Interleaved chain', raw: { nums: '5, 1, 6, 2, 7, 3, 8' }, why: '5, 6, 7, 8 skips over the other values and is the longest chain.' },
    { name: 'Repeated values', raw: { nums: '2, 2, 3, 3, 4' }, why: 'Either copy of 2 and of 3 could be used; the earliest copies give the smallest positions.' },
    { name: 'Chain starts late', raw: { nums: '9, 4, 1, 2, 3' }, why: 'The longest chain 1, 2, 3 starts at position 3, so the start has to move past position 1.' },
    { name: 'Decreasing values', raw: { nums: '10, 9, 8' }, why: 'No value is followed later by its successor, so every chain has length 1 and the first position is returned.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.75 ? 6 : 100;
    return { nums: Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', ') };
  },
});
