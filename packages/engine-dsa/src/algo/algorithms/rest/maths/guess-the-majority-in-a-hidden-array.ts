import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the smallest index holding the more common value of a hidden 0/1 array, or -1 on a tie, reading the array only through query',
  'nums (the hidden array, touched only inside query)',
  'A plain function with a one-line query helper standing in for the original reader API.',
  'Interactive problems: learning about hidden data through a limited, coarse question.',
);

const queryNote = N(
  3,
  'Defines query, the only way the solution reads the hidden array.',
  'The original hides the array behind query(a, b, c, d); this one-line helper plays that API and counts every call in asked.',
  'It adds the four bits: 4 or 0 ones → 4, 1 or 3 ones → 2, 2 ones → 0.',
  'Reading nums[i] directly would answer the question but skip the whole puzzle.',
  'Testing an interactive solution offline with a fake judge.',
);

const askedNote = N(2, 'Starts the query counter at 0.', 'The original allows at most 2n queries, so the count matters.', 'query adds one to it on every call.', 'A counter outside the solution is how a judge would enforce the limit.', 'Measuring the cost of an interactive strategy.');

const QUERY = `  const query = (a, b, c, d) => { asked += 1; const ones = nums[a] + nums[b] + nums[c] + nums[d]; return ones === 2 ? 0 : (ones === 0 || ones === 4 ? 4 : 2); };`;

export const guessTheMajorityInAHiddenArray = problem<In, number>({
  id: 'guess-the-majority-in-a-hidden-array',
  title: 'Guess the Majority in a Hidden Array',
  source: restCredit(645, 'Guess the Majority in a Hidden Array', [
    page('TakeUForward practice page: "Guess the Majority in a Hidden Array"', 'https://takeuforward.org/practice/dsa/guess-the-majority-in-a-hidden-array'),
    doocs(1538, 'Guess the Majority in a Hidden Array'),
    leetcode('guess-the-majority-in-a-hidden-array', 1538, 'Guess the Majority in a Hidden Array'),
  ]),
  family: 'math',
  catalogueIds: ['t0645'],
  fields: [{ name: 'nums', label: 'Hidden array', hint: '5 to 10 values, each 0 or 1, separated by commas. The solution may only read it through query.' }],
  limits: '5–10 values, each 0 or 1. (The original allows up to 100,000 values and at most 2n queries; the array is given here so the hidden reader can be simulated.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 5, max: 10, lo: 0, hi: 1 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const ones = nums.filter((x) => x === 1).length;
    if (ones * 2 === nums.length) return -1;
    return nums.indexOf(ones * 2 > nums.length ? 1 : 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Compare every pair',
    idea: 'Two queries that share the same three other indices differ only in one slot, and they always give different answers when that slot holds different bits. So any pair i, j can be compared with two queries. Compare every pair, count how many indices match each one, and pick the first index whose group is more than half. This needs about n² queries, far over the allowed 2n.',
    watch: ['i', 'j', 'withI', 'withJ', 'same', 'asked'],
    listing: `function solve({ nums }) {
  let asked = 0;
${QUERY}
  const n = nums.length;
  const same = new Array(n).fill(1);
  let others = [];
  let withI = 0;
  let withJ = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      others = [0, 1, 2, 3, 4].filter((x) => x !== i && x !== j).slice(0, 3);
      withI = query(...[...others, i].sort((x, y) => x - y));
      withJ = query(...[...others, j].sort((x, y) => x - y));
      if (withI === withJ) {
        same[i] += 1;
        same[j] += 1;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (same[i] * 2 > n) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      askedNote,
      queryNote,
      N(4, 'Stores the array length n.', 'The original API exposes the length; only the values are hidden.', 'nums.length stands in for the reader\'s length().', 'Reading the length is allowed and costs no query.', 'Bounding loops in an interactive problem.'),
      N(5, 'Gives every index a group size of 1 (itself).', 'same[i] will count how many indices hold the same bit as i.', 'An array of n ones.', 'Starting at 0 and adding self later is equivalent.', 'Counting class sizes by pairwise comparison.'),
      N(6, 'Declares others, the three helper indices for a comparison.', 'Both queries of a comparison must share them.', 'Rebuilt for each pair.', 'A fixed triple fails when i or j is in it.', 'Holding temporary query arguments.'),
      N(7, 'Declares withI, the answer with i in the free slot.', 'Compared against withJ to decide if i and j match.', 'Set by a query each pair.', 'Comparing inside the if would call query twice per test.', 'Holding an oracle answer.'),
      N(8, 'Declares withJ, the answer with j in the free slot.', 'The other half of the comparison.', 'Set by a query each pair.', 'Same reason as withI.', 'Holding an oracle answer.'),
      N(9, 'Takes each index i.', 'Every index must be compared with every later one.', 'i runs over the whole array.', 'Comparing only with one reference index is the optimal idea.', 'The outer loop of an all-pairs scan.'),
      N(10, 'Takes each later index j.', 'Each unordered pair is compared once.', 'j starts after i.', 'Starting at 0 doubles the queries.', 'Enumerating unordered pairs.'),
      N(11, 'Picks the first three indices from 0-4 that are neither i nor j.', 'They fill three slots of both queries, so only i versus j differs.', 'n is at least 5, so three such indices always exist.', 'Any three other indices work; the smallest are simplest.', 'Building a controlled experiment.'),
      N(12, 'Asks the query with i in the fourth slot.', 'Its answer depends on the three shared bits and nums[i].', 'The indices are sorted because the API demands a < b < c < d.', 'Passing them unsorted would break the original API\'s rule.', 'Calling an interactive oracle.'),
      N(13, 'Asks the same query with j instead of i.', 'If the answers are equal, nums[i] equals nums[j].', 'Again sorted to respect the API order.', 'One query per pair is not enough: the four-slot answer mixes in the other bits.', 'Calling an interactive oracle.'),
      N(14, 'Checks whether the two answers agree.', 'For any three shared bits, swapping a 0 for a 1 always changes the answer, so equal answers mean equal bits.', 'A single comparison of the two numbers.', 'Comparing to a stored table of patterns is unnecessary.', 'Deciding equality through an indirect measurement.'),
      N(15, 'Adds j to i\'s group size.', 'They hold the same bit.', 'same[i] grows by one.', 'A union-find would also group them.', 'Counting matches per element.'),
      N(16, 'Adds i to j\'s group size.', 'The relation is symmetric.', 'same[j] grows by one.', 'Skipping this undercounts later indices.', 'Counting matches per element.'),
      N(20, 'Scans indices from the left.', 'The first index in the majority group is the answer this version returns.', 'i runs from 0 upward to n - 1.', 'Any majority index is accepted by the original; the smallest is chosen here for a fixed output.', 'Picking a deterministic representative.'),
      N(21, 'Checks whether i\'s group is more than half the array.', 'Then i holds the more common value.', 'same[i] * 2 > n avoids fractions.', 'Comparing with n / 2 directly misreads odd n with integer thinking.', 'Testing for a strict majority.'),
      N(22, 'Returns i, the smallest index of the majority value.', 'Its group is larger than half.', 'Stops at the first such index.', 'Returning any later index of the group would also be accepted by the original.', 'Early exit with an answer.'),
      N(25, 'Returns -1: the two values are tied.', 'No group is larger than half, which for two groups means equal size.', 'Reached only for even n with n / 2 of each bit.', 'Returning 0 here would claim a majority that does not exist.', 'Reporting a tie.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n(n - 1)/2 pairs, two queries each, so about n² queries; the group sizes take n slots.' },
  },
  optimal: {
    name: 'Compare everything with index 3',
    idea: 'Fix index 3 as the reference. For i from 4 up, query(0, 1, 2, i) equals query(0, 1, 2, 3) exactly when nums[i] equals nums[3]. For i = 0, 1, 2, compare the query of {0, 1, 2, 3, 4} without i against query(0, 1, 2, 4): those two share three indices and differ only by i versus 3. That sorts every index into "same as 3" or "different" with n + 1 queries, within the 2n allowed.',
    watch: ['i', 'q', 'base', 'ref', 'sameAs3', 'otherCount', 'firstSame', 'firstOther', 'asked'],
    listing: `function solve({ nums }) {
  let asked = 0;
${QUERY}
  const n = nums.length;
  const base = query(0, 1, 2, 3);
  let sameAs3 = 1;
  let otherCount = 0;
  let firstSame = 3;
  let firstOther = n;
  let q = 0;
  for (let i = 4; i < n; i++) {
    q = query(0, 1, 2, i);
    if (q === base) {
      sameAs3 += 1;
    } else {
      otherCount += 1;
      firstOther = Math.min(firstOther, i);
    }
  }
  const ref = query(0, 1, 2, 4);
  for (let i = 0; i < 3; i++) {
    q = query(...[0, 1, 2, 3, 4].filter((x) => x !== i));
    if (q === ref) {
      sameAs3 += 1;
      firstSame = Math.min(firstSame, i);
    } else {
      otherCount += 1;
      firstOther = Math.min(firstOther, i);
    }
  }
  if (sameAs3 === otherCount) {
    return -1;
  }
  return sameAs3 > otherCount ? firstSame : firstOther;
}`,
    notes: [
      header,
      askedNote,
      queryNote,
      N(4, 'Stores the length n.', 'The length is public; only the values are hidden.', 'nums.length stands in for the reader\'s length().', 'Reading it costs no query.', 'Bounding loops in an interactive problem.'),
      N(5, 'Asks query(0, 1, 2, 3) as the baseline.', 'Swapping index 3 for any i and comparing with this tells whether nums[i] equals nums[3].', 'One query, kept for the whole first loop.', 'Using a different reference index works with matching triples.', 'Fixing a reference measurement.'),
      N(6, 'Counts index 3 itself in the "same as 3" group.', 'Index 3 trivially matches itself.', 'The counter starts at 1, not 0.', 'Starting at 0 would undercount that group by one.', 'Counting class sizes against a reference.'),
      N(7, 'Starts the "different from 3" count at 0.', 'Indices are added as comparisons find them.', 'Grows by one per differing index.', 'Computing it as n - sameAs3 at the end works too.', 'Counting the other class.'),
      N(8, 'Records 3 as the smallest known index of the "same" group.', 'The answer is the smallest index of the larger group.', 'Lowered if 0, 1 or 2 turns out to match.', 'Indices 4 and up can never be smaller than 3, so only the second loop updates it.', 'Tracking a group\'s first member.'),
      N(9, 'Sets the smallest "different" index to n, meaning none yet.', 'Any real index found is smaller, so Math.min replaces it.', 'n is past the last index.', 'Using -1 would need an extra if before each Math.min.', 'A sentinel for "not found".'),
      N(10, 'Declares q, the latest query answer.', 'Kept outside the loops so every step shows it.', 'Set by each comparison query.', 'Calling query inside the if would run it again for the record and miscount.', 'Holding an oracle answer.'),
      N(11, 'Visits indices 4 to n - 1.', 'Each needs one query to compare with index 3.', 'i starts at 4 and runs to n - 1.', 'Indices 0-2 need a different triple, handled after.', 'One query per element.'),
      N(12, 'Asks query(0, 1, 2, i).', 'It shares 0, 1, 2 with the baseline and differs only by i versus 3.', 'Indices are already in increasing order, as the API requires.', 'Any fixed triple below 3 would work.', 'Swapping one element in a controlled experiment.'),
      N(13, 'Checks whether the answer matches the baseline.', 'Changing one slot from 0 to 1 always changes the answer, so equal answers mean nums[i] equals nums[3].', 'One equality test of two answers.', 'Comparing numeric differences is unnecessary.', 'Equality through an indirect measurement.'),
      N(14, 'Counts i in the "same as 3" group.', 'It holds the same bit as index 3.', 'sameAs3 grows by one.', 'firstSame needs no update: i > 3.', 'Counting class sizes.'),
      N(16, 'Counts i in the "different" group.', 'It holds the other bit.', 'otherCount grows by one.', 'Storing the index list would cost O(n) memory.', 'Counting class sizes.'),
      N(17, 'Keeps the smallest "different" index.', 'The answer may come from this group.', 'Math.min with the current best.', 'Since i only grows here, the first hit is the minimum; Math.min keeps it simple.', 'Tracking a group\'s first member.'),
      N(20, 'Asks query(0, 1, 2, 4) as the second reference.', 'For i in 0-2, {0, 1, 2, 4} and {0, 1, 2, 3, 4} without i share three indices and differ by i versus 3.', 'One query, reused three times.', 'Re-asking it inside the loop would waste two queries.', 'A second reference measurement.'),
      N(21, 'Visits indices 0, 1 and 2.', 'They are inside the baseline triple, so they need their own comparison.', 'i runs from 0 to 2.', 'Skipping them would leave three indices unclassified.', 'Handling the reference set itself.'),
      N(22, 'Asks the query of 0-4 without i.', 'It holds index 3 where the reference holds i, the other three shared.', 'filter drops i, leaving four indices in order.', 'Writing the three cases by hand is clearer for some readers but longer.', 'Swapping one element in a controlled experiment.'),
      N(23, 'Checks whether the answer matches the second reference.', 'Equal answers mean nums[i] equals nums[3].', 'One equality test of two answers.', 'The same one-slot argument as the first loop.', 'Equality through an indirect measurement.'),
      N(24, 'Counts i in the "same as 3" group.', 'It holds the same bit as index 3.', 'sameAs3 grows by one.', 'Kept in the same counter as the first loop.', 'Counting class sizes.'),
      N(25, 'Lowers the smallest "same" index if i is smaller.', 'Indices 0-2 are below 3.', 'Math.min with firstSame.', 'Setting it unconditionally would pick the last match, not the first.', 'Tracking a group\'s first member.'),
      N(27, 'Counts i in the "different" group.', 'It holds the other bit.', 'otherCount grows by one.', 'Kept in the same counter as the first loop.', 'Counting class sizes.'),
      N(28, 'Lowers the smallest "different" index.', 'Indices 0-2 are smaller than any found in the first loop.', 'Math.min with firstOther.', 'A plain assignment would also be right only for the first hit.', 'Tracking a group\'s first member.'),
      N(31, 'Checks for a tie between the two groups.', 'The original asks for -1 when the counts are equal.', 'Compares the two counters.', 'Testing 2 * sameAs3 === n is the same.', 'Detecting a tie.'),
      N(32, 'Returns -1 for a tie.', 'Neither value is the majority.', 'Only possible for even n.', 'Returning an index would be wrong here.', 'Reporting a tie.'),
      N(34, 'Returns the smallest index of the larger group.', 'That index holds the majority value.', 'A ternary chooses firstSame or firstOther.', 'Returning any member of the group would also satisfy the original.', 'Choosing between two candidates.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Exactly n + 1 queries (1 baseline, n - 4 in the first loop, 1 reference, 3 in the second loop), each O(1); only counters are kept.' },
  },
  teaching: {
    statement: 'An array of 0s and 1s is hidden from you. You can learn its length, and you can ask query(a, b, c, d) for indices a < b < c < d: it answers 4 if the four values are all equal, 2 if three agree and one differs, and 0 if two are 0 and two are 1. Using at most 2n queries, return an index holding the more common value, or -1 if the two values appear equally often. Here the answer is fixed to the smallest such index.',
    inputFormat: 'nums: the hidden array, 5 to 10 values each 0 or 1. The solution may read it only through query, which counts its calls.',
    outputFormat: 'One whole number: the smallest index of the majority value, or -1 when 0s and 1s are tied.',
    intuition: 'Hold three indices fixed and change the fourth. Whatever the three fixed bits are, putting a 0 or a 1 in the fourth slot always changes the answer. So two queries that differ in one slot reveal whether those two slots hold the same bit, and comparing every index with one reference splits the array into two groups.',
    bruteForce: 'Compare every pair with two queries sharing three helper indices, count each index\'s group, and return the first index whose group is over half: about n² queries, well beyond the 2n limit.',
    optimal: 'Compare every index with index 3: n - 4 queries against query(0,1,2,3) for indices 4 and up, and three queries against query(0,1,2,4) for indices 0-2. Count both groups and return the first index of the larger one: n + 1 queries, O(1) memory.',
    edgeCases: ['n = 5, the smallest length: the first loop runs once and indices 0-2 still need the second reference.', 'A tie (even n, half 0s and half 1s) must return -1.', 'All values equal: every query answers 4 and the answer is index 0.', 'The majority may be the group not containing index 3; the answer is then from the other group.'],
    mistakes: ['Assuming the answer to one query reveals the bits directly; it only describes a mix of four.', 'Forgetting indices 0, 1 and 2, which sit inside the baseline query.', 'Calling query inside an if and again elsewhere, silently spending extra queries.', 'Forgetting the tie case.'],
    hints: ['If three of the four indices stay the same, what happens to the answer when the fourth changes from a 0 to a 1?', 'Can you compare every index against one fixed index? Which triple works for the indices inside it?'],
    interview: 'State the key fact (one-slot swaps always change the answer) and prove it for the four possible counts in the fixed three. Count your queries out loud: n + 1 against the 2n limit. Clarify which index to return when several are valid.',
  },
  examples: [
    { name: 'Majority shares index 3\'s bit', raw: { nums: '1, 0, 1, 1, 0, 1, 0' }, why: 'Four 1s against three 0s; index 0 matches index 3 and is the answer, index 1 does not.' },
    { name: 'Tie', raw: { nums: '0, 1, 1, 0, 1, 0' }, why: 'Three of each value, so the answer is -1.' },
    { name: 'Majority is the other group', raw: { nums: '1, 1, 0, 1, 1, 0, 0, 0, 0' }, why: 'Index 3 holds a 1, but the 0s are the majority; the first 0 is at index 2.' },
    { name: 'All equal, shortest array', raw: { nums: '0, 0, 0, 0, 0' }, why: 'n = 5 and every query answers 4; the answer is index 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 5, 10);
    let a: number[];
    if (n % 2 === 0 && rand() < 0.25) {
      a = Array.from({ length: n }, (_, i) => (i < n / 2 ? 1 : 0));
      for (let i = n - 1; i > 0; i--) {
        const j = randInt(rand, 0, i);
        const t = a[i] ?? 0;
        a[i] = a[j] ?? 0;
        a[j] = t;
      }
    } else {
      const p = rand();
      a = Array.from({ length: n }, () => (rand() < p ? 1 : 0));
    }
    return { nums: a.join(', ') };
  },
});
