import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Run = [number, number];

interface In {
  readonly encoded1: Run[];
  readonly encoded2: Run[];
}

const MAX_RUNS = 8;
const MAX_TOTAL = 12;
const INT = /^\d+$/;

const header = solveNote(
  'returns the run-length encoding of the position-by-position product of two run-length encoded arrays',
  'encoded1 and encoded2, each a list of [value, count] runs',
  'A plain function fits: two lists come in, one list of runs goes out, and no state outlives the call.',
  'Working on compressed data without unpacking it: sensor logs, images and bitmaps stored as runs.',
);

/** Reads "value count" runs, one per line or separated by ;. */
function parseRuns(raw: string | undefined, field: string): Parsed<Run[]> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err(field, 'Enter at least one run as "value count", one run per line.');
  if (parts.length > MAX_RUNS) return err(field, `${String(parts.length)} runs is over the limit of ${String(MAX_RUNS)}.`);
  const runs: Run[] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err(field, `"${part}" should be two whole numbers: the value and how many times it repeats.`);
    const [vs, fs] = t as [string, string];
    if (!INT.test(vs) || !INT.test(fs)) return err(field, `"${part}" should be two whole numbers: the value and how many times it repeats.`);
    const val = Number(vs);
    const freq = Number(fs);
    if (val < 1 || val > 10) return err(field, `Value ${vs} is outside 1 to 10.`);
    if (freq < 1 || freq > MAX_TOTAL) return err(field, `Count ${fs} is outside 1 to ${String(MAX_TOTAL)}.`);
    runs.push([val, freq]);
  }
  const total = runs.reduce((s, r) => s + r[1], 0);
  if (total > MAX_TOTAL) return err(field, `These runs unpack to ${String(total)} values; the limit is ${String(MAX_TOTAL)}.`);
  return { ok: true, input: runs };
}

/** The runs written out in full. */
function unpack(runs: ReadonlyArray<Run>): number[] {
  return runs.flatMap(([v, f]) => Array.from({ length: f }, () => v));
}

/** Random runs that unpack to exactly `total` values. */
function randRuns(rand: () => number, total: number, hiVal: number): string {
  const out: string[] = [];
  let rem = total;
  while (rem > 0) {
    const f = out.length === MAX_RUNS - 1 ? rem : randInt(rand, 1, Math.min(rem, 4));
    out.push(`${S(randInt(rand, 1, hiVal))} ${S(f)}`);
    rem -= f;
  }
  return out.join('; ');
}

/** Both arrays unpacked, with the product row filled in as far as the answer covers. */
function table(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const a = unpack(input.encoded1);
  const b = unpack(input.encoded2);
  const ans = Array.isArray(v['ans']) ? (v['ans'] as Run[]) : [];
  const done = ans.reduce((s, r) => s + (Array.isArray(r) && typeof r[1] === 'number' ? r[1] : 0), 0);
  const prod = a.map((x, k) => (k < done ? S(x * (b[k] ?? 0)) : ''));
  const tone = (k: number): 'done' | 'plain' => (k < done ? 'done' : 'plain');
  const pos = typeof v['pos'] === 'number' && v['pos'] < a.length ? v['pos'] : null;
  return gridViz([a.map(S), b.map(S), prod], {
    rowLabels: ['array 1', 'array 2', 'product'],
    tones: [a.map((_, k) => tone(k)), b.map((_, k) => tone(k)), a.map((_, k) => (k < done ? 'on' : 'plain'))],
    current: pos === null ? null : [2, pos],
    depsLabel: 'positions already covered by the answer',
  });
}

export const productOfTwoRunLengthEncodedArrays = problem<In, Run[]>({
  id: 'product-of-two-run-length-encoded-arrays',
  title: 'Product of Two Run-Length Encoded Arrays',
  source: restCredit(463, 'Product of Two Run-Length Encoded Arrays', [
    tufPage('product-of-two-run-length-encoded-arrays', 'Product of Two Run-Length Encoded Arrays'),
    doocs(1868, 'Product of Two Run-Length Encoded Arrays'),
    leetcode('product-of-two-run-length-encoded-arrays', 1868, 'Product of Two Run-Length Encoded Arrays'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0463'],
  fields: [
    { name: 'encoded1', label: 'First array, as runs', hint: 'One run per line (or separated by ;) as "value count", e.g. "3 2" for 3, 3. Values 1 to 10; at most 8 runs and 12 values in total.', multiline: true },
    { name: 'encoded2', label: 'Second array, as runs', hint: 'Same format. It must unpack to as many values as the first array.', multiline: true },
  ],
  limits: '1–8 runs per array, values 1–10, both arrays unpacking to the same length of at most 12. (The original allows 100,000 runs with values and counts up to 10,000; twelve values keep every position drawable.)',
  parse(raw): Parsed<In> {
    const a = parseRuns(raw['encoded1'], 'encoded1');
    if (!a.ok) return a;
    const b = parseRuns(raw['encoded2'], 'encoded2');
    if (!b.ok) return b;
    const la = a.input.reduce((s, r) => s + r[1], 0);
    const lb = b.input.reduce((s, r) => s + r[1], 0);
    if (la !== lb) return err('encoded2', `This array unpacks to ${String(lb)} values but the first one unpacks to ${String(la)}; they must be the same length.`);
    return { ok: true, input: { encoded1: a.input, encoded2: b.input } };
  },
  oracle({ encoded1, encoded2 }) {
    const a = unpack(encoded1);
    const b = unpack(encoded2);
    const prod = a.map((x, k) => x * (b[k] ?? 0));
    const out: Run[] = [];
    let start = 0;
    for (let k = 1; k <= prod.length; k++) {
      if (k === prod.length || prod[k] !== prod[start]) {
        out.push([prod[start] ?? 0, k - start]);
        start = k;
      }
    }
    return out;
  },
  format: (o) => `[${o.map(([v, f]) => `[${S(v)}, ${S(f)}]`).join(', ')}]`,
  pic: table,
  brute: {
    name: 'Unpack, multiply, pack again',
    idea: 'Write both arrays out in full, multiply them position by position, and pack the products back into runs, joining a product to the last run when it has the same value. Clear, but the work grows with the unpacked length, which can be far larger than the number of runs.',
    watch: ['val', 'freq', 't', 'a', 'b', 'pos', 'p', 'ans'],
    listing: `function solve({ encoded1, encoded2 }) {
  const a = [];
  for (const [val, freq] of encoded1) {
    for (let t = 0; t < freq; t++) {
      a.push(val);
    }
  }
  const b = [];
  for (const [val, freq] of encoded2) {
    for (let t = 0; t < freq; t++) {
      b.push(val);
    }
  }
  const ans = [];
  for (let pos = 0; pos < a.length; pos++) {
    const p = a[pos] * b[pos];
    if (ans.length > 0 && ans[ans.length - 1][0] === p) {
      ans[ans.length - 1][1]++;
    } else {
      ans.push([p, 1]);
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list a for the first array written out in full.', 'Multiplying position by position is easiest once every value sits at its own index.', 'A new empty array that the next loop fills value by value.', 'Keeping the runs and walking them with pointers avoids this copy; that is the optimal approach.', 'Unpacking compressed data before working on it.'),
      N(3, 'Visits each run of the first array, naming its value and count.', 'Every run contributes its value count times to the unpacked array.', 'Array destructuring splits each [value, count] pair into two names.', 'Indexing run[0] and run[1] works too but reads less clearly.', 'Reading a list of pairs one pair at a time.'),
      N(4, 'Repeats once for every copy of this value.', 'A run of count c stands for c equal values in a row.', 't counts from 0 up to freq - 1.', 'a.push(...Array(freq).fill(val)) does it in one call but hides the steps.', 'Expanding a run-length code.'),
      N(5, 'Appends one copy of the value to a.', 'After the inner loop the whole run is written out.', 'push adds at the end, so the order of the runs is kept.', 'Writing into a preallocated array by index works equally well.', 'Building an array in order.'),
      N(8, 'Starts an empty list b for the second array written out in full.', 'The second array must be unpacked the same way to line up with the first.', 'A new empty array, filled by the next loop.', 'A shared helper would remove the repeated loop; it is written twice to keep the listing flat.', 'Unpacking the second input the same way.'),
      N(9, 'Visits each run of the second array, naming its value and count.', 'Every run of the second array is unpacked in the same way.', 'The same destructuring of a [value, count] pair.', 'Reusing the names val and freq is fine because the first loop has finished.', 'Reading a list of pairs one pair at a time.'),
      N(10, 'Repeats once for every copy of this value.', 'The run stands for freq equal values in a row.', 't counts from 0 up to freq - 1.', 'A fill-based one-liner does the same with less to see.', 'Expanding a run-length code.'),
      N(11, 'Appends one copy of the value to b.', 'After all runs, b lines up position by position with a.', 'push keeps the original order.', 'Index writes into a sized array are an equal choice.', 'Building an array in order.'),
      N(14, 'Starts the answer as an empty list of runs.', 'The products are packed into runs as they are made.', 'Each entry will be a [value, count] pair.', 'Building the full product array first and packing it later costs one more pass.', 'Producing run-length output on the fly.'),
      N(15, 'Walks every position of the unpacked arrays.', 'Each position has one product to place in the answer.', 'pos runs from 0 to the last index; both arrays have the same length.', 'A for...of over a with an index counter works the same.', 'A position-by-position pass over two aligned arrays.'),
      N(16, 'Multiplies the two values at this position.', 'The product array is defined as a[pos] times b[pos].', 'A plain multiplication of two small whole numbers.', 'Nothing simpler gives the product at one position.', 'Combining aligned values.'),
      N(17, 'Checks whether this product matches the value of the last run.', 'Equal neighbours must share one run so the encoding is as short as possible.', 'The last run is ans[ans.length - 1]; its value is at index 0; an empty answer has no last run.', 'Comparing with the previous product instead needs one more variable.', 'Packing a stream of values into runs.'),
      N(18, 'Adds one to the count of the last run.', 'This product continues the same run instead of starting a new one.', 'The count sits at index 1 of the last pair and grows by one.', 'Pushing a new [p, 1] here would leave two neighbouring runs with the same value.', 'Extending the current run.'),
      N(20, 'Starts a new run holding this product once.', 'The product differs from the last run, or the answer is still empty.', 'push adds the pair [p, 1] at the end.', 'Storing value and count in two parallel arrays works too but is easier to get out of step.', 'Opening a new run.'),
      N(23, 'Returns the packed product.', 'Every position has been multiplied and placed in a run.', 'ans holds [value, count] pairs with no two neighbours sharing a value.', 'Returning the unpacked products would answer a different question.', 'The end of a pack-as-you-go pass.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'L is the unpacked length: both arrays are written out in full (O(L) memory) and then walked once.' },
  },
  optimal: {
    name: 'Two pointers over the runs',
    idea: 'Keep one pointer on a run of each array and how much of each run is still unused. Take the smaller leftover: that many positions share one product. Add it to the answer (merging with the last run if the value is the same), use it up from both runs, and step past any run that is now empty.',
    watch: ['i', 'j', 'left1', 'left2', 'take', 'p', 'ans'],
    listing: `function solve({ encoded1, encoded2 }) {
  const ans = [];
  let i = 0;
  let j = 0;
  let left1 = encoded1[0][1];
  let left2 = encoded2[0][1];
  while (i < encoded1.length) {
    const take = Math.min(left1, left2);
    const p = encoded1[i][0] * encoded2[j][0];
    if (ans.length > 0 && ans[ans.length - 1][0] === p) {
      ans[ans.length - 1][1] += take;
    } else {
      ans.push([p, take]);
    }
    left1 -= take;
    left2 -= take;
    if (left1 === 0) {
      i++;
      left1 = i < encoded1.length ? encoded1[i][1] : 0;
    }
    if (left2 === 0) {
      j++;
      left2 = j < encoded2.length ? encoded2[j][1] : 0;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the answer as an empty list of runs.', 'Products are added as whole stretches, never one value at a time.', 'Each entry will be a [value, count] pair.', 'Collecting unmerged pieces and merging later costs another pass.', 'Producing run-length output on the fly.'),
      N(3, 'Points i at the first run of the first array.', 'The runs are consumed from left to right.', 'i is an index into encoded1.', 'Shifting runs off the front of the array would change the input.', 'Opening a two-pointer walk over two lists.'),
      N(4, 'Points j at the first run of the second array.', 'The second array is consumed in step with the first.', 'j is an index into encoded2.', 'One shared position counter would not say which run each array is in.', 'Opening a two-pointer walk over two lists.'),
      N(5, 'Records how much of the first array\'s current run is still unused.', 'A run may be split across several runs of the other array.', 'It starts as the full count of run 0.', 'Changing encoded1[i][1] in place would avoid the variable but would alter the input.', 'Tracking partial consumption of a run.'),
      N(6, 'Records how much of the second array\'s current run is still unused.', 'The second array\'s runs can also be split.', 'It starts as the full count of run 0.', 'Same reason as left1: the input stays untouched.', 'Tracking partial consumption of a run.'),
      N(7, 'Keeps going while the first array has runs left.', 'Both arrays unpack to the same length, so they run out at the same moment.', 'Checking i alone is enough for that reason.', 'Writing i < encoded1.length && j < encoded2.length is safer if the lengths could differ.', 'The main loop of a merge-style walk.'),
      N(8, 'Takes the length both current runs can still cover.', 'Over that stretch both values stay the same, so the product does too.', 'Math.min of the two leftovers.', 'Stepping one position at a time would bring back the unpacked cost.', 'Jumping over a stretch where nothing changes.'),
      N(9, 'Multiplies the two current run values.', 'This one product holds for the whole stretch just measured.', 'Value of run i times value of run j.', 'Nothing simpler gives the stretch\'s product.', 'Combining aligned values.'),
      N(10, 'Checks whether this product matches the value of the last answer run.', 'Neighbouring stretches with the same product must merge to keep the encoding minimal.', 'An empty answer has no last run, so the length is tested first.', 'Merging afterwards in a second pass gives the same result with more code.', 'Packing pieces into runs.'),
      N(11, 'Adds the stretch\'s length to the last run\'s count.', 'The stretch continues a run with the same value.', 'The count at index 1 of the last pair grows by take.', 'Adding 1 here instead would lose the rest of the stretch.', 'Extending the current run.'),
      N(13, 'Starts a new run with this product and length.', 'The product differs from the last run, or the answer is empty.', 'push adds [p, take] at the end.', 'Two parallel arrays of values and counts would also work.', 'Opening a new run.'),
      N(15, 'Uses up take values of the first array\'s current run.', 'Those positions are now covered by the answer.', 'left1 shrinks by take and may reach 0.', 'Recomputing leftovers from positions would need more bookkeeping.', 'Consuming part of a run.'),
      N(16, 'Uses up take values of the second array\'s current run.', 'The same positions are covered in the second array.', 'left2 shrinks by take; at least one of the two is now 0.', 'Same as left1: the leftover is the simplest state.', 'Consuming part of a run.'),
      N(17, 'Checks whether the first array\'s run is used up.', 'An empty run cannot supply more values; the next run takes over.', 'A comparison of the leftover with 0.', 'A while loop is not needed: counts are at least 1, so one step reaches a non-empty run.', 'Advancing a pointer when its item is spent.'),
      N(18, 'Moves i to the next run of the first array.', 'The current run has been fully consumed.', 'i grows by one, to the next run.', 'Moving both pointers every pass would skip parts of runs.', 'Advancing one pointer of a merge.'),
      N(19, 'Loads the new run\'s count, or 0 past the end.', 'The next stretch is measured against this fresh leftover.', 'The ternary avoids reading past the last run.', 'Leaving left1 untouched past the end is harmless here, but 0 states clearly that nothing is left.', 'Refilling the state for the next item.'),
      N(21, 'Checks whether the second array\'s run is used up.', 'Both runs may end at the same position, so this is a separate test, not an else.', 'A comparison of the leftover with 0.', 'Using else here would leave an empty run in place for one extra pass.', 'Advancing a pointer when its item is spent.'),
      N(22, 'Moves j to the next run of the second array.', 'The current run of the second array is spent.', 'j grows by one, to the next run.', 'Nothing simpler moves on to the next run.', 'Advancing one pointer of a merge.'),
      N(23, 'Loads the new run\'s count, or 0 past the end.', 'The next stretch is measured against this fresh leftover.', 'The ternary avoids reading past the last run.', 'Reading encoded2[j] unguarded would fail after the last run.', 'Refilling the state for the next item.'),
      N(26, 'Returns the packed product.', 'Every run of both arrays has been consumed.', 'ans holds [value, count] pairs with no two neighbours sharing a value.', 'Returning unmerged stretches would not be the shortest encoding.', 'The end of a two-pointer merge.'),
    ],
    complexity: { time: 'O(r1 + r2)', space: 'O(1)', reason: 'Each pass uses up at least one run of one array, so there are at most r1 + r2 passes; apart from the answer only a few counters are kept.' },
  },
  teaching: {
    statement: 'An array can be stored as runs: [value, count] means "this value, count times in a row". You get two arrays stored this way that stand for arrays of the same length. Multiply them position by position and return the product, also stored as runs, using as few runs as possible (no two neighbouring runs may share a value).',
    inputFormat: 'encoded1, encoded2: lists of [value, count] runs, values and counts at least 1; both unpack to the same length.',
    outputFormat: 'A list of [value, count] runs for the product, with neighbouring runs always having different values.',
    intuition: 'Inside the overlap of one run from each array, both values are fixed, so the product is fixed too. So the product can be produced one overlap at a time without ever unpacking: the overlap is as long as the shorter of the two leftovers.',
    bruteForce: 'Unpack both arrays, multiply position by position, and pack the products into runs: time and memory grow with the unpacked length L, which can be about 10^9 in the original limits.',
    optimal: 'Walk both run lists with two pointers, taking min(leftover1, leftover2) positions at a time and merging equal neighbouring products: O(r1 + r2) time.',
    edgeCases: ['Each array is a single run → the answer is one run of the two values\' product.', 'Different runs can give the same product (2 × 3 and 3 × 2) and must merge into one run.', 'Runs of the two arrays end at the same position, so both pointers move in the same pass.', 'With 100,000 runs of count 10,000 the unpacked arrays have 10^9 values: unpacking is far too slow.'],
    mistakes: ['Forgetting to merge equal neighbouring products, giving a longer encoding than allowed.', 'Using else between the two "run used up" checks, so when both end together one pointer lags.', 'Unpacking the arrays, which runs out of time and memory on the real limits.'],
    hints: ['While both pointers stay inside the same two runs, does the product change?', 'How many positions can you handle at once before one of the two runs ends?', 'What must happen when a new stretch has the same product as the run you just wrote?'],
    interview: 'Point out early that unpacking is too big. Walk the runs with two pointers and handle the merge of equal products. Mention that both arrays end together because their unpacked lengths are equal.',
  },
  examples: [
    { name: 'Equal products merge', raw: { encoded1: '1 3; 2 3', encoded2: '6 3; 3 3' }, why: 'The stretches 1 × 6 and 2 × 3 both give 6, so they must merge into one run: the answer is [[6, 6]].' },
    { name: 'Uneven runs', raw: { encoded1: '1 3; 2 1; 3 2', encoded2: '2 1; 3 3; 4 2' }, why: 'Runs end at different places, so stretches of 1, 2, 1 and 2 values appear; the last run of each ends together.' },
    { name: 'Single runs', raw: { encoded1: '4 5', encoded2: '2 5' }, why: 'The smallest shape: one run each, so the product is one run [[8, 5]].' },
    { name: 'One value each', raw: { encoded1: '7 1', encoded2: '3 1' }, why: 'The smallest case of all: one position, answer [[21, 1]].' },
  ],
  generate(rand) {
    const total = randInt(rand, 1, MAX_TOTAL);
    const hiVal = rand() < 0.5 ? 3 : 10;
    return { encoded1: randRuns(rand, total, hiVal), encoded2: randRuns(rand, total, hiVal) };
  },
});
