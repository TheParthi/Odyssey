import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly m: number;
}

const MAX_M = 4;
const MAX_LEN = 8;

const header = solveNote(
  'returns, for every number, the largest count of differing bits between it and any number of the list',
  'nums (numbers below 2^m) and m (the bit width)',
  'A plain function; the answer is a new list in the order of nums.',
  'Finding the most different item for each item: error-correcting codes, diverse picks, feature flags.',
);

const num = (v: unknown): number => (typeof v === 'number' ? v : -1);

function brutePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = num(v['i']);
  const j = num(v['j']);
  const a = input.nums[i];
  const b = input.nums[j];
  const rows: { label: string; value: number }[] = [];
  if (a !== undefined) rows.push({ label: `nums[${S(i)}] = ${S(a)}`, value: a });
  if (b !== undefined) rows.push({ label: `nums[${S(j)}] = ${S(b)}`, value: b });
  if (a !== undefined && b !== undefined) rows.push({ label: 'bits that differ', value: a ^ b });
  return { kind: 'bits', width: input.m, rows, hot: rows.length === 3 ? 2 : null };
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const dist = Array.isArray(v['dist']) ? (v['dist'] as number[]) : new Array<number>(1 << input.m).fill(-1);
  const marks: Record<string, number> = {};
  const x = num(v['x']);
  const y = num(v['y']);
  if (x >= 0 && x < dist.length) marks['x'] = x;
  if (y >= 0 && y < dist.length) marks['y'] = y;
  const head = num(v['head']);
  const queue = Array.isArray(v['queue']) ? (v['queue'] as number[]) : [];
  return arrayViz(dist, { marks, highlight: Object.values(marks), settled: queue.slice(0, Math.max(0, head)) });
}

export const maximumHammingDistances = problem<In, number[]>({
  id: 'maximum-hamming-distances',
  title: 'Maximum Hamming Distances',
  source: restCredit(829, 'Maximum Hamming Distances', [
    tufPage('maximum-hamming-distances', 'Maximum Hamming Distances'),
    doocs(3141, 'Maximum Hamming Distances'),
    leetcode('maximum-hamming-distances', 3141, 'Maximum Hamming Distances'),
  ]),
  family: 'bits',
  catalogueIds: ['t0829'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `2 to ${S(MAX_LEN)} whole numbers from 0 to 2^m − 1, separated by commas (no more than 2^m of them). Repeats are allowed.` },
    { name: 'm', label: 'Bit width m', hint: `A whole number from 1 to ${S(MAX_M)}. Every number is written with exactly m bits.` },
  ],
  limits: `m from 1 to ${S(MAX_M)}; 2 to min(${S(MAX_LEN)}, 2^m) numbers, each from 0 to 2^m − 1. (The original allows m up to 17 and up to 2^m numbers; the picture of all 2^m bit patterns stays readable at m ≤ 4.)`,
  parse(raw): Parsed<In> {
    const m = intValue(raw['m'], 'm', 1, MAX_M);
    if (!m.ok) return m;
    const a = intList(raw['nums'], 'nums', { min: 2, max: Math.min(MAX_LEN, 1 << m.input), lo: 0, hi: (1 << m.input) - 1 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input, m: m.input } };
  },
  oracle({ nums }) {
    const ones = (v: number): number => [...v.toString(2)].filter((ch) => ch === '1').length;
    return nums.map((a) => nums.reduce((best, b) => Math.max(best, ones(a ^ b)), 0));
  },
  format: (o) => o.join(', '),
  pic,
  brute: {
    name: 'Compare every pair bit by bit',
    idea: 'For each number, compare it with every number of the list, counting the bit positions where they differ, and keep the largest count. With n numbers of m bits that is n² · m bit checks.',
    watch: ['answer', 'i', 'j', 'b', 'diff', 'best'],
    pic: brutePic,
    listing: `function solve({ nums, m }) {
  const answer = [];
  let i = 0;
  let j = 0;
  let b = 0;
  let diff = 0;
  let best = 0;
  for (i = 0; i < nums.length; i++) {
    best = 0;
    for (j = 0; j < nums.length; j++) {
      diff = 0;
      for (b = 0; b < m; b++) {
        if (((nums[i] >> b) & 1) !== ((nums[j] >> b) & 1)) {
          diff++;
        }
      }
      best = Math.max(best, diff);
    }
    answer.push(best);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list, empty.', 'One largest distance per number is pushed, in the order of nums.', 'An array filled by push.', 'Preallocating n slots and writing answer[i] works the same.', 'Building a per-item result list.'),
      N(3, 'Declares i, the number whose answer is being found.', 'Declared once so the picture can show it at every step.', 'The outer loop assigns it.', 'A let in the loop header would hide it between loops.', 'Keeping a loop variable visible for tracing.'),
      N(4, 'Declares j, the number it is compared with.', 'Every other number is a candidate partner.', 'The middle loop assigns it.', 'Same reason as i.', 'Keeping a loop variable visible for tracing.'),
      N(5, 'Declares b, the bit position being compared.', 'Distances are counted one bit at a time.', 'The inner loop assigns it.', 'Counting set bits of nums[i] ^ nums[j] does all positions at once.', 'Keeping a loop variable visible for tracing.'),
      N(6, 'Declares diff, the count of differing bits for one pair.', 'That count is the pair\'s Hamming distance.', 'Reset to 0 for each pair.', 'Storing every pair\'s distance in a table costs n² memory for nothing.', 'A per-pair counter.'),
      N(7, 'Declares best, the largest distance found for nums[i].', 'Only the maximum is asked for.', 'Reset to 0 for each i.', 'Collecting all distances and taking Math.max at the end uses more memory.', 'A running maximum.'),
      N(8, 'Picks each number nums[i] in turn.', 'Every number needs its own answer.', 'i runs over every index.', 'Computing only distinct values and copying answers would save work for repeats.', 'The outer loop of an all-pairs comparison.'),
      N(9, 'Resets best for this number.', 'The answer for nums[i] starts from nothing.', 'Sets best to 0; a distance is never negative.', 'Starting at -1 would also work; 0 is the distance to itself anyway.', 'Resetting a running maximum.'),
      N(10, 'Compares nums[i] with each number nums[j].', 'The farthest one could be anywhere in the list.', 'j runs over every index, including i itself (distance 0).', 'Starting j at i + 1 halves the work but needs answers updated for both sides.', 'The inner loop of an all-pairs comparison.'),
      N(11, 'Resets the differing-bit count for this pair.', 'Each pair is counted from zero.', 'Sets diff back to 0.', 'Keeping a running total across pairs would be wrong.', 'Resetting a per-pair counter.'),
      N(12, 'Walks over the m bit positions.', 'Every position may differ.', 'b runs from 0 (lowest bit) to m − 1.', 'Only m bits matter; higher bits are 0 in every number.', 'Looping over the bits of a fixed-width number.'),
      N(13, 'Checks whether the two numbers differ at bit b.', 'Each differing bit adds one to the distance.', 'Shifts right by b and keeps the last bit with & 1, for both numbers.', 'XOR the numbers once and test (x >> b) & 1 instead.', 'Reading one bit of an integer.'),
      N(14, 'Counts this differing bit.', 'The distance is the number of differing positions.', 'diff grows by one.', 'Adding the XOR bit itself would avoid the if.', 'Counting matches of a condition.'),
      N(17, 'Keeps the larger of best and this pair\'s distance.', 'The answer is the largest distance over all partners.', 'Math.max returns the bigger of the two values.', 'An if (diff > best) best = diff is equivalent.', 'Updating a running maximum.'),
      N(19, 'Stores the largest distance for nums[i].', 'All partners have been compared.', 'push appends best to the answer list.', 'Writing into a preallocated array is equivalent.', 'Recording a per-item result.'),
      N(21, 'Returns the list of largest distances.', 'Each entry belongs to the number at the same position.', 'Reads the answer list.', 'Returning only the overall maximum answers a different question.', 'The end of an all-pairs scan.'),
    ],
    complexity: { time: 'O(n² · m)', space: 'O(1)', reason: 'Every one of the n² ordered pairs is compared bit by bit over m positions; apart from the answer list only counters are stored.' },
  },
  optimal: {
    name: 'Flip the question: BFS over all 2^m patterns for the nearest number to the complement',
    idea: 'The bits where x differs from y are exactly the bits where x\'s complement agrees with y, so distance(x, y) = m − distance(~x, y). The farthest number from x is therefore the nearest number to ~x. One multi-source BFS over all 2^m bit patterns, starting from every number and flipping one bit per step, gives every pattern\'s distance to its nearest number.',
    watch: ['full', 'dist', 'queue', 'answer', 'head', 'x', 'y', 'b'],
    listing: `function solve({ nums, m }) {
  const full = (1 << m) - 1;
  const dist = new Array(1 << m).fill(-1);
  const queue = [];
  const answer = [];
  let head = 0;
  let x = 0;
  let y = 0;
  let b = 0;
  for (x of nums) {
    if (dist[x] === -1) {
      dist[x] = 0;
      queue.push(x);
    }
  }
  while (head < queue.length) {
    x = queue[head];
    head++;
    for (b = 0; b < m; b++) {
      y = x ^ (1 << b);
      if (dist[y] === -1) {
        dist[y] = dist[x] + 1;
        queue.push(y);
      }
    }
  }
  for (x of nums) {
    answer.push(m - dist[x ^ full]);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Builds full, the number with all m bits set.', 'XOR with full flips every bit, giving the complement of a number.', '1 << m is 2^m; subtracting 1 turns on the m lower bits.', '~x would also set the bits above m, giving a negative number.', 'Masks for fixed-width bit patterns.'),
      N(3, 'Makes a distance slot for every m-bit pattern, all -1.', 'Each pattern will hold its distance to the nearest number of the list.', '1 << m patterns; -1 means "not reached yet".', 'A Map would work but every pattern is visited anyway.', 'Distance arrays over a hypercube.'),
      N(4, 'Starts the BFS queue, empty.', 'Patterns are expanded in order of distance.', 'An array read by the head index.', 'queue.shift() would cost O(length) per call.', 'An array used as a queue.'),
      N(5, 'Starts the answer list, empty.', 'One answer per number of nums, in order.', 'An array filled by push.', 'Writing answer[i] into a preallocated array is the same.', 'Building a per-item result list.'),
      N(6, 'Points head at the front of the queue.', 'Reading by index keeps dequeuing O(1).', 'Starts at index 0.', 'A linked queue would also be O(1), with more code.', 'An index-based queue.'),
      N(7, 'Declares x, the pattern being read or expanded.', 'Declared once so the picture can show it at every step.', 'The loops below assign it.', 'A const in each loop would hide it between loops.', 'Keeping a loop variable visible for tracing.'),
      N(8, 'Declares y, a pattern one bit away from x.', 'Each BFS step flips one bit.', 'Assigned inside the bit loop.', 'Computing it inline twice would repeat the XOR.', 'Naming a neighbour in a graph search.'),
      N(9, 'Declares b, the bit being flipped.', 'Each of the m bits gives one neighbour.', 'The bit loop assigns it.', 'Same reason as x.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Goes through every number of the list.', 'Every number is a BFS source at distance 0.', 'for…of over nums.', 'Running one BFS per number would cost n · 2^m · m.', 'Seeding a multi-source BFS.'),
      N(11, 'Checks whether this value is not queued yet.', 'Repeated values must enter the queue only once.', 'Compares dist[x] with -1.', 'Pushing repeats is harmless but expands the same pattern twice.', 'Avoiding duplicate sources.'),
      N(12, 'Sets the number\'s own distance to 0.', 'A number is at distance 0 from itself.', 'Writes 0 into dist[x].', 'Leaving it -1 would let a neighbour overwrite it with 1.', 'Seeding distances in a BFS.'),
      N(13, 'Queues the number as a starting point.', 'All sources spread together, one bit flip per level.', 'push appends x to the queue.', 'A separate queue per source loses the "nearest of all" property.', 'Seeding a multi-source BFS.'),
      N(16, 'Expands patterns while some wait in the queue.', 'When it empties, every pattern has its nearest distance.', 'Compares head with the queue length.', 'Looping exactly 2^m times works only if every pattern is reachable, which it is.', 'The main loop of a BFS.'),
      N(17, 'Reads the next pattern x from the queue.', 'Patterns leave in order of distance.', 'A plain array read at head.', 'shift would remove it at a higher cost.', 'Dequeuing in a BFS.'),
      N(18, 'Moves head past that pattern.', 'It is now being expanded.', 'head grows by one.', 'Popping from the front would also advance the queue.', 'Advancing an index-based queue.'),
      N(19, 'Tries flipping each of the m bits.', 'Patterns that differ in one bit are neighbours.', 'b runs from 0 to m − 1.', 'Enumerating all patterns and comparing would cost 2^m per step.', 'Neighbours on a hypercube.'),
      N(20, 'Flips bit b of x to get the neighbour y.', 'y is one bit further from the sources than x (or closer to another).', 'XOR with 1 << b toggles exactly that bit.', 'Adding or subtracting 1 << b needs a test of the bit first.', 'Toggling one bit of a mask.'),
      N(21, 'Checks whether y has no distance yet.', 'The first time BFS reaches a pattern is the shortest way.', 'Compares dist[y] with -1.', 'Overwriting with a larger value would break the distances.', 'Visited test in a BFS.'),
      N(22, 'Gives y the distance one more than x.', 'One bit flip separates them.', 'Writes dist[x] + 1 into dist[y].', 'A minimum is unnecessary in BFS order.', 'Distance relaxation in an unweighted BFS.'),
      N(23, 'Queues y to be expanded later.', 'Patterns further away are reached through it.', 'push appends y to the queue.', 'A stack would break the distance order.', 'Enqueuing in a BFS.'),
      N(27, 'Goes through every number again, in the original order.', 'Each number needs its own answer.', 'for…of over nums.', 'Answering per distinct value then mapping back saves nothing at this size.', 'Producing the per-item answers.'),
      N(28, 'Answers m minus the nearest distance to the complement of x.', 'The farthest number from x is the nearest number to ~x, and the two distances add up to m.', 'x ^ full is the complement; dist gives its nearest distance.', 'Looking up dist[x] would give the nearest, not the farthest.', 'Turning a max question into a min question by complementing.'),
      N(30, 'Returns the list of largest distances.', 'Each entry belongs to the number at the same position.', 'Reads the answer list.', 'Returning only the overall maximum answers a different question.', 'The end of a lookup pass.'),
    ],
    complexity: { time: 'O(2^m · m + n)', space: 'O(2^m)', reason: 'The BFS visits each of the 2^m patterns once and tries m bit flips from each; answering is one lookup per number. The distance array and queue hold 2^m entries.' },
  },
  teaching: {
    statement: 'You are given a list of numbers, each below 2^m, so each one is a pattern of m bits. The Hamming distance between two numbers is the count of bit positions where their patterns differ. For every number of the list, return the largest Hamming distance between it and any number of the list.',
    inputFormat: 'nums: whole numbers from 0 to 2^m − 1, separated by commas (repeats allowed). m: the bit width.',
    outputFormat: 'A list of whole numbers, one per entry of nums in the same order: that entry\'s largest Hamming distance.',
    intuition: 'Maximising is hard to search directly, but minimising is easy with BFS. Flipping every bit of x gives its complement ~x, and a number that differs from x in d bits differs from ~x in m − d bits. So the farthest number from x is the nearest number to ~x, and nearest distances for all 2^m patterns come from one BFS that starts at every number at once.',
    bruteForce: 'Compare every pair bit by bit and keep each number\'s largest count: O(n² · m), too slow when n is 2^17.',
    optimal: 'Multi-source BFS over the m-bit hypercube from all numbers, then answer m − dist[x XOR full] for each x: O(2^m · m).',
    edgeCases: [
      'm = 1 → numbers are 0 or 1, and the answer is 1 for each if both appear.',
      'All numbers equal → every answer is 0.',
      'Repeated numbers each get their own answer, the same one.',
      'A number and its complement both present → that number\'s answer is m.',
    ],
    mistakes: [
      'Using ~x without masking, which turns on bits above m and goes negative in JavaScript.',
      'Reading dist[x] instead of dist[x ^ full], which gives the nearest distance (0) instead of the farthest.',
      'Running a separate BFS from each number, which is no faster than the brute force.',
    ],
    hints: [
      'If x and y differ in d bits, in how many bits do ~x and y differ?',
      'Can you turn "farthest from x" into "nearest to something"?',
      'With only 2^m possible patterns, what graph could a BFS run on?',
    ],
    interview: 'State the complement trick (max distance to x = m − min distance to ~x), then the multi-source BFS on the m-dimensional hypercube with O(2^m · m) time and O(2^m) memory. Mention masking the complement to m bits.',
  },
  examples: [
    { name: 'Two far pairs', raw: { nums: '3, 12, 5, 9', m: '4' }, why: '3 and 12 are complements, so both reach 4; 5 and 9 differ from every other number in only 2 bits.' },
    { name: 'Smallest width, m = 1', raw: { nums: '0, 1', m: '1' }, why: 'With one bit, 0 and 1 differ in that bit: [1, 1].' },
    { name: 'Repeated values', raw: { nums: '6, 6, 2', m: '3' }, why: 'The two 6s enter the BFS once; 6 and 2 differ in one bit, so every answer is 1.' },
    { name: 'All zeros against all ones', raw: { nums: '0, 7, 1', m: '3' }, why: '0 and 7 are complements (3 each); 1 is farthest from 7, differing in 2 bits.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX_M);
    const n = randInt(rand, 2, Math.min(MAX_LEN, 1 << m));
    const nums = Array.from({ length: n }, () => randInt(rand, 0, (1 << m) - 1));
    return { nums: nums.join(', '), m: S(m) };
  },
});
