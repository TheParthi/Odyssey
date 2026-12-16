import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly sweetness: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the largest total sweetness you can guarantee for your own piece when the bar is cut into k + 1 runs and you take the least sweet one',
  'sweetness and k',
  'A plain function fits: a list of chunk values and a friend count go in, one number comes out.',
  'Fair-split problems: dividing a sequence of work, pages or stock into consecutive parts so the smallest part is as big as possible.',
);

/** Every way to place k cuts in the n - 1 gaps; the best smallest piece. Independent of the listings. */
function bestByCuts(sweetness: ReadonlyArray<number>, k: number): number {
  const n = sweetness.length;
  let best = 0;
  const walk = (start: number, cutsLeft: number, smallest: number): void => {
    if (cutsLeft === 0) {
      const rest = sweetness.slice(start).reduce((a, b) => a + b, 0);
      best = Math.max(best, Math.min(smallest, rest));
      return;
    }
    for (let end = start + 1; end <= n - cutsLeft; end++) {
      const piece = sweetness.slice(start, end).reduce((a, b) => a + b, 0);
      walk(end, cutsLeft - 1, Math.min(smallest, piece));
    }
  };
  walk(0, k, Infinity);
  return best;
}

export const divideChocolate = problem<In, number>({
  id: 'divide-chocolate',
  title: 'Divide Chocolate',
  source: restCredit(480, 'Divide Chocolate', [
    tufPage('divide-chocolate', 'Divide Chocolate'),
    doocs(1231, 'Divide Chocolate'),
    leetcode('divide-chocolate', 1231, 'Divide Chocolate'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0480'],
  fields: [
    { name: 'sweetness', label: 'Chunk sweetness', hint: 'Whole numbers from 1 to 20, separated by commas, in the order the chunks sit on the bar. 1 to 8 of them.' },
    { name: 'k', label: 'Friends k', hint: 'A whole number from 0 up to one less than the number of chunks. The bar is cut into k + 1 pieces.' },
  ],
  limits: '1–8 chunks, each sweetness 1–20; 0 ≤ k < number of chunks. (The original allows up to 10⁴ chunks of up to 10⁵ each; eight keeps every cut visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['sweetness'], 'sweetness', { min: 1, max: 8, lo: 1, hi: 20 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, 7);
    if (!k.ok) return k;
    if (k.input >= a.input.length) return err('k', `k must be smaller than the number of chunks (${S(a.input.length)}), so everyone gets at least one chunk.`);
    return { ok: true, input: { sweetness: a.input, k: k.input } };
  },
  oracle({ sweetness, k }) {
    return bestByCuts(sweetness, k);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const i = v['i'];
    if (typeof i === 'number' && i >= 0 && i < input.sweetness.length) marks['i'] = i;
    return arrayViz(input.sweetness, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every target from the top down',
    idea: 'No piece can beat total / (k + 1). Try each target x from that bound downwards; for each, cut greedily (close a piece as soon as it reaches x) and count the pieces. The first x that gives k + 1 pieces is the answer. The work grows with the size of the sweetness values, not just their count.',
    watch: ['total', 'x', 'i', 'cur', 'pieces'],
    listing: `function solve({ sweetness, k }) {
  let total = 0;
  for (let i = 0; i < sweetness.length; i++) {
    total += sweetness[i];
  }
  for (let x = Math.floor(total / (k + 1)); x > 1; x--) {
    let pieces = 0;
    let cur = 0;
    for (let i = 0; i < sweetness.length; i++) {
      cur += sweetness[i];
      if (cur >= x) {
        pieces++;
        cur = 0;
      }
    }
    if (pieces >= k + 1) {
      return x;
    }
  }
  return 1;
}`,
    notes: [
      header,
      N(2, 'Starts the running total of all sweetness at 0.', 'The total bounds the answer: k + 1 pieces cannot all exceed total / (k + 1).', 'total will collect every chunk value in the next loop.', 'sweetness.reduce would compute it in one expression.', 'Summing a list before using it as a bound.'),
      N(3, 'Visits each chunk once to add it up.', 'Every chunk counts towards the total.', 'i runs over every index of sweetness.', 'A for-of loop over the values does the same without an index.', 'Accumulating a sum over a list.'),
      N(4, 'Adds this chunk to the total.', 'After the loop, total is the sweetness of the whole bar.', 'The += operator adds sweetness[i] to total.', 'Prefix sums would also give the total, but are not needed here.', 'Running sums over a list of values.'),
      N(6, 'Tries each target x from the largest possible down to 2.', 'Going downwards, the first target that works is the largest one.', 'x starts at floor(total / (k + 1)) and drops by one; x = 1 always works, so it is the fallback below.', 'Counting upwards would have to try every target and keep the last that works.', 'Linear search over candidate answers.'),
      N(7, 'Starts the count of finished pieces at 0 for this target.', 'Each target gets its own fresh greedy cut.', 'pieces counts runs of chunks whose sum reached x.', 'Reusing the count from the last target would mix two different cuts.', 'Resetting state per candidate.'),
      N(8, 'Starts the sweetness of the open piece at 0.', 'No chunk has been placed in the first piece yet.', 'cur grows as chunks are added and resets after each cut.', 'Tracking start and end indices would allow showing the pieces too.', 'Greedy grouping of a sequence.'),
      N(9, 'Walks the chunks from left to right.', 'Pieces are consecutive runs, so chunks are taken in bar order.', 'i runs over every chunk index.', 'Any other order would build pieces that are not consecutive.', 'Greedy scan for a feasibility check.'),
      N(10, 'Adds this chunk to the open piece.', 'The piece keeps growing until it is sweet enough.', 'cur increases by sweetness[i].', 'Cutting before adding would leave the chunk out of every piece.', 'Growing a group in a greedy split.'),
      N(11, 'Asks whether the open piece has reached the target.', 'A piece worth at least x is good enough; growing it further only steals from the next one.', 'A >= comparison; equality is enough.', 'Using > would demand more than x and undercount the pieces.', 'Closing a group as early as possible.'),
      N(12, 'Counts the open piece as finished.', 'It is sweet enough, so it can be a guaranteed piece.', 'pieces goes up by one.', 'Stopping once pieces reaches k + 1 would save a few steps.', 'Counting groups in a greedy split.'),
      N(13, 'Starts a new empty piece after the cut.', 'The next chunks belong to the next piece.', 'cur is reset to 0.', 'Keeping the overflow would make pieces overlap.', 'Starting the next group in a greedy split.'),
      N(16, 'Asks whether this target produced at least k + 1 pieces.', 'Extra pieces can be merged into neighbours without lowering any below x, so enough pieces means x is reachable.', 'A >= comparison with the k + 1 pieces needed.', 'Testing === would wrongly reject cuts that leave spare pieces.', 'A feasibility test for a candidate answer.'),
      N(17, 'Returns x, the largest target that works.', 'Every larger target was already tried and failed.', 'The scan stops at the first success.', 'Continuing downwards would only find smaller working targets.', 'Early exit from a top-down search.'),
      N(20, 'Returns 1 when no target above 1 worked.', 'Every chunk is at least 1 and there are at least k + 1 chunks, so a target of 1 always works.', 'A fixed fallback after the loop.', 'Running the greedy check for x = 1 as well would only confirm this.', 'The guaranteed floor of a search over answers.'),
    ],
    complexity: { time: 'O(n · S / (k + 1))', space: 'O(1)', reason: 'Up to total / (k + 1) targets are tried, each with an O(n) greedy pass; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Binary search on the answer with a greedy check',
    idea: 'If a target x can be met, every smaller target can too. So the targets that work form a prefix 1..answer. Binary search for the end of that prefix, checking each probe with the same greedy cut: O(n log S).',
    watch: ['total', 'lo', 'hi', 'mid', 'i', 'cur', 'pieces', 'best'],
    listing: `function solve({ sweetness, k }) {
  let total = 0;
  for (let i = 0; i < sweetness.length; i++) {
    total += sweetness[i];
  }
  let lo = 1;
  let hi = Math.floor(total / (k + 1));
  let best = 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    let pieces = 0;
    let cur = 0;
    for (let i = 0; i < sweetness.length; i++) {
      cur += sweetness[i];
      if (cur >= mid) {
        pieces++;
        cur = 0;
      }
    }
    if (pieces >= k + 1) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the running total of all sweetness at 0.', 'The total gives the upper end of the search range.', 'total collects every chunk value in the loop below.', 'Using a fixed upper bound like 10⁹ works too but costs more probes.', 'Bounding a search over answers.'),
      N(3, 'Visits each chunk once to add it up.', 'Every chunk counts towards the bar\'s total sweetness.', 'i runs over every index of sweetness.', 'sweetness.reduce would do it in one line.', 'Accumulating a sum.'),
      N(4, 'Adds this chunk to the total.', 'After the loop, total is the whole bar.', 'total grows by sweetness[i].', 'A prefix-sum array is not needed for just the total.', 'Running sums over a list of values.'),
      N(6, 'Sets lo to 1, the smallest possible answer.', 'Every chunk is at least 1, so a target of 1 is always reachable.', 'lo is the left end of the range of targets still in doubt.', 'Starting at the smallest chunk is also valid but needs one more pass.', 'Opening a binary search on the answer.'),
      N(7, 'Sets hi to total / (k + 1), the largest possible answer.', 'k + 1 pieces cannot all be sweeter than an equal share.', 'Math.floor keeps the bound a whole number.', 'total itself is a looser bound that wastes a few probes.', 'Opening a binary search on the answer.'),
      N(8, 'Starts best at 1, the answer that always works.', 'If every probe above 1 fails, 1 is still correct.', 'best is raised each time a probe succeeds.', 'Returning hi after the loop gives the same result without this variable.', 'Binary searches that keep the last success.'),
      N(9, 'Keeps probing while some target is still undecided.', 'When lo passes hi, every target is known to work or fail.', 'Each pass halves the range of targets.', 'Stopping early would need a separate proof that the probe is the largest.', 'The loop of a binary search on the answer.'),
      N(10, 'Picks mid, the target to test this round.', 'Testing the middle halves the doubt whatever the outcome.', 'Math.floor keeps mid a whole number.', 'lo + Math.floor((hi - lo) / 2) is the overflow-safe form.', 'Every binary search step.'),
      N(11, 'Starts the count of finished pieces at 0 for this probe.', 'Each probe runs its own fresh greedy cut.', 'pieces counts runs whose sweetness reached mid.', 'Reusing an old count would mix two different targets.', 'Resetting state per probe.'),
      N(12, 'Starts the open piece\'s sweetness at 0.', 'Nothing is in the first piece yet.', 'cur grows with each chunk and resets after a cut.', 'Storing cut positions would let the picture show the pieces.', 'Greedy grouping.'),
      N(13, 'Walks the chunks in bar order.', 'Pieces must be consecutive chunks.', 'i runs from the first chunk to the last.', 'Skipping around would break the "consecutive" rule.', 'A greedy feasibility scan.'),
      N(14, 'Adds this chunk to the open piece.', 'The piece grows until it reaches the target.', 'cur increases by sweetness[i].', 'Cutting first would drop the chunk from every piece.', 'Growing a group in a greedy split.'),
      N(15, 'Asks whether the open piece is sweet enough for target mid.', 'Closing a piece the moment it reaches mid leaves the most sweetness for the rest.', 'A >= comparison; reaching mid exactly is enough.', 'Using > would undercount pieces for exact fits.', 'Closing groups as early as possible.'),
      N(16, 'Counts the piece as finished.', 'It meets the target, so it can serve as one of the k + 1 pieces.', 'pieces goes up by one.', 'Breaking out once pieces reaches k + 1 saves steps on long bars.', 'Counting groups in a greedy split.'),
      N(17, 'Starts a new empty piece.', 'The following chunks go into the next piece.', 'cur is reset to 0.', 'Carrying the overflow forward would count sweetness twice.', 'Starting the next group.'),
      N(20, 'Asks whether the greedy cut made at least k + 1 pieces.', 'Spare pieces can be merged into a neighbour without dropping any piece below mid.', 'A >= comparison with the number of people.', 'Requiring exactly k + 1 would wrongly reject good targets.', 'The feasibility test of a binary search on the answer.'),
      N(21, 'Records mid as the best target that works so far.', 'mid is reachable, and later successes will only be larger.', 'best is overwritten with mid.', 'Math.max(best, mid) is unnecessary because successes only grow.', 'Keeping the last success.'),
      N(22, 'Moves lo above mid to try sweeter targets.', 'mid works, so the answer is mid or more.', 'lo becomes mid + 1.', 'lo = mid would stall when lo and hi are neighbours.', 'Searching for the largest target that works.'),
      N(24, 'Moves hi below mid.', 'mid cannot be met, so no larger target can be either.', 'hi becomes mid - 1.', 'Keeping mid in range is useless because it already failed.', 'Discarding the failing half.'),
      N(27, 'Returns the largest target that worked.', 'The range is empty, so best is the end of the "works" prefix.', 'best is at least 1.', 'Returning hi is equivalent here.', 'The end of a binary search on the answer.'),
    ],
    complexity: { time: 'O(n log S)', space: 'O(1)', reason: 'About log₂(S / (k + 1)) probes are made, S being the total sweetness, and each probe is one O(n) greedy pass; only counters are stored.' },
  },
  teaching: {
    statement: 'A chocolate bar is a row of chunks, each with a sweetness value. You share it with k friends, so you make k cuts and get k + 1 pieces, each a run of consecutive chunks. You keep the piece with the lowest total sweetness. Choose the cuts so your piece is as sweet as possible and return its sweetness.',
    inputFormat: 'sweetness: positive whole numbers in bar order, separated by commas. k: the number of friends, from 0 to one less than the number of chunks.',
    outputFormat: 'One number: the largest possible total sweetness of the least sweet piece.',
    intuition: 'Turn the question around: "can every piece have at least x?" is easy to answer greedily, closing a piece as soon as it reaches x. If x works, any smaller x works too, so the working targets form a range 1..answer and binary search finds its end.',
    bruteForce: 'Try targets from total / (k + 1) downwards, each checked with the greedy cut, and return the first that works: O(n · S / (k + 1)) time. Trying every set of cut positions directly is even slower: C(n - 1, k) ways.',
    optimal: 'Binary search the target between 1 and total / (k + 1), checking each probe greedily: O(n log S) time, O(1) memory.',
    edgeCases: ['k = 0 → no cuts; you get the whole bar, so the answer is the total.', 'k = n - 1 → every chunk is its own piece; the answer is the smallest chunk.', 'A single chunk (so k must be 0) → its own sweetness.', 'All chunks equal → pieces of near-equal size.'],
    mistakes: ['Treating it as "maximise your piece" instead of "maximise the smallest piece".', 'Requiring exactly k + 1 greedy pieces instead of at least k + 1.', 'Cutting into k pieces instead of k + 1 (you are a person too).', 'Starting the search at 0, which makes every probe trivially true and can return 0.'],
    hints: ['If every piece can have at least 10, can every piece have at least 9?', 'Given a target x, how would you check it in one left-to-right pass?'],
    interview: 'Name the pattern: "maximise the minimum" with a monotone yes/no check means binary search on the answer. Prove the greedy check is right (closing a piece early never hurts) and mention its twin, Split Array Largest Sum, which minimises the maximum.',
  },
  examples: [
    { name: 'Two friends, uneven chunks', raw: { sweetness: '4, 2, 7, 1, 3, 5, 6', k: '2' }, why: 'Three pieces from seven chunks; the best cut is 4+2+7 | 1+3+5 | 6, so the answer is 6 and several probes fail first.' },
    { name: 'No friends', raw: { sweetness: '3, 9, 1', k: '0' }, why: 'k = 0 means no cuts: you keep the whole bar, total 13.' },
    { name: 'One piece each', raw: { sweetness: '5, 2, 8, 6', k: '3' }, why: 'k = n - 1 forces every chunk to be a piece, so the answer is the smallest chunk, 2.' },
    { name: 'Only 1 is reachable', raw: { sweetness: '1, 1', k: '1' }, why: 'The equal-share bound is already 1, so the fallback answer 1 is returned.' },
    { name: 'Single chunk', raw: { sweetness: '17', k: '0' }, why: 'The smallest bar: one chunk, no cuts, answer 17.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const top = rand() < 0.5 ? 5 : 12;
    const sweetness = Array.from({ length: n }, () => randInt(rand, 1, top));
    const k = randInt(rand, 0, n - 1);
    return { sweetness: sweetness.join(', '), k: S(k) };
  },
});
