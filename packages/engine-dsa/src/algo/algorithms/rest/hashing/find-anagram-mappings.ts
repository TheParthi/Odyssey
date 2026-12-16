import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const MAX_LEN = 8;
const HI = 100000;

const header = solveNote(
  'returns, for each position of nums1, a position of nums2 holding the same value, using every position of nums2 once',
  'nums1 and nums2',
  'A plain function fits: two lists go in and one list of positions comes out.',
  'Matching two shuffled copies of the same records: which row of the new file is which row of the old one.',
);

const sameValues = (a: ReadonlyArray<number>, b: ReadonlyArray<number>): boolean => {
  const x = [...a].sort((p, q) => p - q);
  const y = [...b].sort((p, q) => p - q);
  return x.length === y.length && x.every((v, k) => v === y[k]);
};

export const findAnagramMappings = problem<In, number[]>({
  id: 'find-anagram-mappings',
  title: 'Find Anagram Mappings',
  source: restCredit(531, 'Find Anagram Mappings', [
    tufPage('find-anagram-mappings', 'Find Anagram Mappings'),
    doocs(760, 'Find Anagram Mappings'),
    leetcode('find-anagram-mappings', 760, 'Find Anagram Mappings'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0531'],
  fields: [
    { name: 'nums1', label: 'First list, nums1', hint: `1 to ${S(MAX_LEN)} whole numbers from 0 to ${S(HI)}, separated by commas.` },
    { name: 'nums2', label: 'Shuffled list, nums2', hint: 'The same numbers as nums1 (same copies of each), in any order.' },
  ],
  limits: `1–${S(MAX_LEN)} numbers, each 0–${S(HI)}; nums2 holds exactly the values of nums1. (The original allows 100 numbers; eight keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: MAX_LEN, lo: 0, hi: HI });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: MAX_LEN, lo: 0, hi: HI });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `nums2 has ${S(b.input.length)} numbers but nums1 has ${S(a.input.length)}; they must match.`);
    if (!sameValues(a.input, b.input)) return err('nums2', 'nums2 must hold exactly the same numbers as nums1, with the same number of copies of each.');
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    return nums1.map((x, i) => {
      const copyNo = nums1.slice(0, i).filter((y) => y === x).length;
      const spots = nums2.map((y, j) => (y === x ? j : -1)).filter((j) => j >= 0);
      return spots[copyNo] ?? -1;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.nums1.length ? v['i'] : null;
    const where = v['where'] instanceof Map ? (v['where'] as Map<number, number[]>) : new Map<number, number[]>();
    const want = i === null ? null : S(input.nums1[i]);
    const table = [...where].map(([k, js]) => ({ key: S(k), value: js.length === 0 ? '(used up)' : `positions ${js.join(', ')}` }));
    const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
    table.push({ key: 'answer so far', value: `[${out.join(', ')}]` });
    if (typeof v['j'] === 'number' && v['j'] < input.nums2.length && i === null) {
      return { kind: 'hash', values: [...input.nums2], marks: { j: v['j'] }, highlight: [v['j']], table, hot: S(input.nums2[v['j']]), found: null };
    }
    return { kind: 'hash', values: [...input.nums1], marks: i === null ? {} : { i }, highlight: i === null ? [] : [i], table, hot: want, found: want === null ? null : where.has(Number(want)) };
  },
  brute: {
    name: 'Search nums2 for each value',
    idea: 'For each position of nums1, walk nums2 from the left and take the first position that holds the same value and has not been used yet. Marking positions as used makes repeated values map to different positions.',
    watch: ['used', 'out', 'i', 'j'],
    pic(v, input) {
      const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
      const marks: Record<string, number> = {};
      if (typeof v['j'] === 'number' && v['j'] < input.nums2.length) marks['j'] = v['j'];
      const settled = used.flatMap((u, k) => (u ? [k] : []));
      return arrayViz(input.nums2, { marks, highlight: Object.values(marks), settled });
    },
    listing: `function solve({ nums1, nums2 }) {
  const used = new Array(nums2.length).fill(false);
  const out = [];
  for (let i = 0; i < nums1.length; i++) {
    for (let j = 0; j < nums2.length; j++) {
      if (!used[j] && nums2[j] === nums1[i]) {
        used[j] = true;
        out.push(j);
        break;
      }
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Marks every position of nums2 as not used yet.', 'A position may be handed out only once, so repeated values get different positions.', 'new Array(n).fill(false) makes one flag per position.', 'Allowing reuse would also satisfy nums1[i] = nums2[p], but this version keeps a true one-to-one match.', 'Tracking which resources are taken.'),
      N(3, 'Starts the answer list out empty.', 'One position is added for each position of nums1, in order.', 'An empty array literal, filled with push.', 'Preallocating with new Array(n) and writing out[i] is the same.', 'Collecting results in input order.'),
      N(4, 'Picks the value at position i of nums1 to place.', 'Every position of nums1 needs a partner in nums2.', 'i runs from 0 to the last index.', 'Going right to left would hand out positions in a different order.', 'The outer loop of a search per item.'),
      N(5, 'Walks nums2 from the left looking for a partner.', 'The partner may be anywhere in nums2.', 'j runs from 0 to the last index.', 'Starting from the right would match copies the other way round.', 'A linear search inside a loop.'),
      N(6, 'Checks that position j is free and holds the same value.', 'Both are needed: the right value and a position nobody has taken.', 'The && stops early when the position is already used.', 'Checking the value first gives the same result.', 'Testing a candidate match.'),
      N(7, 'Marks position j as used.', 'A later copy of the same value must take a different position.', 'A plain assignment of true.', 'Removing the value from a copy of nums2 would shift positions.', 'Claiming a resource.'),
      N(8, 'Records j as the partner of position i.', 'out[i] must be a position of nums2 holding nums1[i].', 'push appends, so out keeps the order of nums1.', 'Writing out[i] = j says the same.', 'Recording a match.'),
      N(9, 'Stops searching for this value.', 'One partner per position is enough; taking more would waste them.', 'break leaves the inner loop only.', 'A found flag in the loop condition works too.', 'Ending a search at the first hit.'),
      N(13, 'Returns the list of partner positions.', 'Every position of nums1 has been matched.', 'out[i] is the chosen position in nums2 for nums1[i].', 'Returning pairs (i, j) holds the same facts in another shape.', 'The end of a matching pass.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n positions may scan all n positions of nums2; the used flags and the answer take O(n).' },
  },
  optimal: {
    name: 'Map each value to its positions',
    idea: 'One pass over nums2 builds a map from each value to the list of positions holding it, filled from the right so the smallest position sits at the end. Then each value of nums1 simply pops its next position, in constant time.',
    watch: ['where', 'j', 'out', 'i'],
    listing: `function solve({ nums1, nums2 }) {
  const where = new Map();
  for (let j = nums2.length - 1; j >= 0; j--) {
    if (!where.has(nums2[j])) {
      where.set(nums2[j], []);
    }
    where.get(nums2[j]).push(j);
  }
  const out = [];
  for (let i = 0; i < nums1.length; i++) {
    out.push(where.get(nums1[i]).pop());
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from value to the positions that hold it.', 'One lookup will then find a partner instead of a scan of nums2.', 'new Map() starts empty; each value gets a list of positions.', 'Storing only one position per value is enough if positions may be reused.', 'Indexing one list by value before matching.'),
      N(3, 'Walks nums2 from the right end to the left.', 'Pushing positions from the right leaves the smallest one at the end of each list, ready to pop first.', 'j starts at the last index and goes down to 0.', 'Walking left to right and taking from the front with shift costs more per take.', 'Ordering a stack so pops come out in a chosen order.'),
      N(4, 'Checks whether this value has no position list yet.', 'A list must exist before a position can be pushed onto it.', 'has is a constant-time lookup.', 'Using get(...) ?? [] with a set call is the same in one line.', 'Lazy creation of a map entry.'),
      N(5, 'Creates an empty position list for this value.', 'This is the first time (from the right) the value is seen.', 'set stores a new empty array under the value.', 'A plain object keyed by value works too but turns keys into strings.', 'Lazy creation of a map entry.'),
      N(7, 'Adds position j to this value\'s list.', 'The list collects every position holding the value.', 'push appends; since j falls, the smallest position ends up last.', 'unshift would keep left-to-right order but costs O(length) each time.', 'Building a stack of positions.'),
      N(9, 'Starts the answer list out empty.', 'One position is added per position of nums1, in order.', 'An empty array literal, filled with push.', 'Preallocating and writing out[i] is the same.', 'Collecting results in input order.'),
      N(10, 'Walks nums1 from left to right.', 'Each position of nums1 needs its partner.', 'i runs from 0 to the last index.', 'Any order gives a valid answer; left to right gives the order the oracle defines.', 'A single pass of lookups.'),
      N(11, 'Takes the next free position of this value and records it.', 'pop hands out the smallest unused position and removes it, so it is never reused.', 'get finds the list in constant time; pop removes its last item in constant time.', 'Peeking without popping would give every copy the same position.', 'Consuming a prebuilt index.'),
      N(13, 'Returns the list of partner positions.', 'Every position of nums1 has taken one position of nums2.', 'out[i] is the chosen position in nums2 for nums1[i].', 'Returning the map is not the asked shape.', 'The end of a matching pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to build the map and one pass of constant-time pops; the map stores all n positions.' },
  },
  teaching: {
    statement: 'Two lists hold the same numbers, the second one shuffled. For every position i of the first list, give a position p of the second list where the same number sits, so that nums1[i] equals nums2[p]. Use each position of the second list once; when a number repeats, its copies are matched in order (the first copy in nums1 gets the leftmost copy in nums2, and so on).',
    inputFormat: 'nums1: 1 or more whole numbers from 0 to 100000. nums2: the same numbers, with the same counts, in any order.',
    outputFormat: 'A list of positions (0-based) in nums2, one for each position of nums1.',
    intuition: 'Each question is "where in nums2 is this value?". Asking it by scanning is slow; index nums2 once by value and every question becomes a lookup. Keeping a list of positions per value handles repeats.',
    bruteForce: 'For each value of nums1, scan nums2 for the first unused position with that value: O(n²) time.',
    optimal: 'Map each value to a stack of its positions in nums2 (smallest on top), then pop one per position of nums1: O(n) time, O(n) memory.',
    edgeCases: ['A single number → the answer is [0].', 'All numbers equal → positions 0, 1, 2, … in order.', 'Repeated values must not all map to the same position in this version.', 'Values up to 100000 are fine as map keys; an array indexed by value would be large.'],
    mistakes: ['Storing one position per value and giving every copy of a repeated value the same position.', 'Using shift on the front of each list, which is slow on long lists.', 'Returning positions in nums1 instead of positions in nums2.'],
    hints: ['If you knew, for every value, where it sits in nums2, how fast could you answer each position?', 'How do you hand out different positions to repeated copies of the same value?'],
    interview: 'Ask whether repeated values may share a position (the original accepts any valid mapping). Give the scan, then the value-to-positions map; say which deterministic order you use for repeats.',
  },
  examples: [
    { name: 'Repeated value', raw: { nums1: '40, 7, 40, 15', nums2: '15, 40, 7, 40' }, why: 'The two 40s take positions 1 and 3 in order, giving [1, 2, 3, 0].' },
    { name: 'All values equal', raw: { nums1: '3, 3, 3', nums2: '3, 3, 3' }, why: 'Every copy needs its own position, handed out left to right: [0, 1, 2].' },
    { name: 'Distinct values', raw: { nums1: '5, 1, 8', nums2: '8, 5, 1' }, why: 'Each value has exactly one partner: [1, 2, 0].' },
    { name: 'A single number', raw: { nums1: '9', nums2: '9' }, why: 'The smallest input: the only position maps to 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const hi = rand() < 0.6 ? 4 : HI;
    const nums1 = Array.from({ length: n }, () => randInt(rand, 0, hi));
    const nums2 = [...nums1];
    for (let k = nums2.length - 1; k > 0; k--) {
      const r = randInt(rand, 0, k);
      const t = nums2[k] ?? 0;
      nums2[k] = nums2[r] ?? 0;
      nums2[r] = t;
    }
    return { nums1: nums1.join(', '), nums2: nums2.join(', ') };
  },
});
