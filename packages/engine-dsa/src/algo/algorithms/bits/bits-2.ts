import { err, intList, intValue, randInt } from '../../inputs.js';
import { arrayViz } from '../../viz.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { N, credit } from '../maths/kit.js';

/** Bit Manipulation problems of the Odyssey sheet, positions 248–252 (247 is single-number.ts). */

const S = String;

type Row = { label: string; value: number };

/** Numbers drawn as rows of bits, lowest bit on the right. `hot` is the row this step produced. */
function bitsPic(width: number, rows: Row[], hot: number | null): Viz {
  return { kind: 'bits', width, rows, hot };
}

/** A list beside a value → count map, for the hash-map approaches. */
function countPic(nums: ReadonlyArray<number>, count: ReadonlyMap<number, number>, i: number | null, hot: number | null, found: boolean | null): Viz {
  return {
    kind: 'hash',
    values: [...nums],
    marks: i === null ? {} : { i },
    highlight: i === null ? [] : [i],
    table: [...count].map(([k, c]) => ({ key: S(k), value: S(c) })),
    hot: hot === null ? null : S(hot),
    found,
  };
}

function counts(nums: ReadonlyArray<number>): Map<number, number> {
  const m = new Map<number, number>();
  for (const v of nums) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
}

/** Distinct random values from lo..hi. */
function distinct(rand: () => number, k: number, lo: number, hi: number): number[] {
  const used = new Set<number>();
  const out: number[] = [];
  while (out.length < k) {
    const v = randInt(rand, lo, hi);
    if (used.has(v)) continue;
    used.add(v);
    out.push(v);
  }
  return out;
}

function shuffle(rand: () => number, a: number[]): number[] {
  for (let k = a.length - 1; k > 0; k--) {
    const j = randInt(rand, 0, k);
    [a[k], a[j]] = [a[j] ?? 0, a[k] ?? 0];
  }
  return a;
}

/** Checks the "every value appears `times` times except `singles` values that appear once" promise. */
function checkPromise(nums: number[], times: number, singles: number): Parsed<{ nums: number[] }> {
  const c = counts(nums);
  const bad = [...c].find(([, k]) => k !== 1 && k !== times);
  if (bad !== undefined) return err('nums', `${S(bad[0])} appears ${S(bad[1])} times; each value must appear once or exactly ${times === 2 ? 'twice' : `${S(times)} times`}.`);
  const ones = [...c].filter(([, k]) => k === 1).map(([v]) => v);
  if (ones.length !== singles) {
    const want = singles === 1 ? 'exactly one value should appear once' : `exactly ${S(singles)} values should appear once`;
    return err('nums', ones.length === 0 ? `No value appears once; ${want}.` : `${S(ones.length)} values appear once (${ones.join(', ')}); ${want}.`);
  }
  return { ok: true, input: { nums } };
}

const W8 = 8;

// ───────────────────────────── 248 · Single Number - II ─────────────────────────────

interface NumsIn {
  readonly nums: number[];
}

const sn2Brute: Approach<NumsIn, number> = {
  key: 'brute',
  name: 'Count every value in a hash map',
  idea: 'One pass fills a map from value to how many times it appears; the key whose count is 1 is the answer. Linear time, but the map needs memory for every distinct value.',
  listing: `function solve({ nums }) {
  const count = new Map();
  for (const v of nums) {
    count.set(v, (count.get(v) || 0) + 1);
  }
  let answer = 0;
  for (const [v, c] of count) {
    if (c === 1) {
      answer = v;
    }
  }
  return answer;
}`,
  syntaxLines: [5, 10, 11, 13],
  notes: [
    N(1, 'Declares solve, which finds the value that appears once among triples.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function; the map lives only inside this call.', 'The first, plainest attempt at a frequency question.'),
    N(2, 'Creates an empty map from value to count.', 'Counting every value directly answers "which one appears once".', 'A JavaScript Map keyed by the number itself, negatives included.', 'Sorting and comparing neighbours needs no map but costs O(n log n).', 'Any time you need how often each value occurs.'),
    N(3, 'Visits every value in the list once.', 'Each value must add one to its own count.', 'A for...of loop reads the values in order.', 'An index loop would work the same; the index is not needed.', 'Building a frequency table in one pass.'),
    N(4, 'Adds one to the count stored for v.', 'After the loop, each value maps to how many times it appeared.', 'get returns undefined for a new value, so || 0 starts it at zero.', 'Checking has(v) first is longer but says the same thing.', 'The update step of every frequency count.'),
    N(6, 'Starts the answer at 0 before the map is searched.', 'The second loop overwrites it when the single value is met.', 'The promise guarantees exactly one value with count 1, so it is always replaced or already right.', 'Returning from inside the loop also works; one exit is easier to trace.', 'A result that a later search fills in.'),
    N(7, 'Walks the map, one distinct value with its count at a time.', 'The answer is the key whose count is 1.', 'Destructuring each [key, value] entry into v and c.', 'Walking nums again and looking each value up works too, but repeats lookups.', 'Searching a frequency table for a qualifying entry.'),
    N(8, 'Checks whether this value was seen exactly once.', 'Every other value was seen exactly three times.', 'Compares the stored count with 1.', 'Checking c !== 3 is the same under the input promise.', 'Filtering entries of a frequency table.'),
    N(9, 'Records the value counted once as the answer.', 'It is the only value that is not part of a triple.', 'Plain assignment into the answer variable.', 'Breaking out of the loop here would save a few iterations.', 'Saving the result of a successful search.'),
    N(12, 'Returns the value that appeared once.', 'Every entry of the map has been checked.', 'The integer stored in answer is handed back.', 'No checks are needed afterwards because the input promise guarantees one single value.', 'The end of a frequency-table search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to count and one pass over the map, but the map keeps an entry for each of about n / 3 distinct values.' },
  run({ nums }, t) {
    const count = new Map<number, number>();
    t.emit('map', 2, 'count starts as an empty map from value to how often it appears.', countPic(nums, count, null, null, null), [['count', '{}']]);
    for (const [i, v] of nums.entries()) {
      t.emit('next', 3, `Value ${S(i + 1)} of ${S(nums.length)}: ${S(v)}.`, countPic(nums, count, i, v, count.has(v)), [['v', v]]);
      count.set(v, (count.get(v) ?? 0) + 1);
      t.emit('set', 4, `${S(v)} has now been seen ${S(count.get(v))} time(s).`, countPic(nums, count, i, v, true), [['v', v], ['count[v]', count.get(v) ?? 0]]);
    }
    let answer = 0;
    t.emit('init', 6, 'answer starts at 0 until the single value is found in the map.', countPic(nums, count, null, null, null), [['answer', answer]]);
    for (const [v, c] of count) {
      t.emit('entry', 7, `Map entry: ${S(v)} was seen ${S(c)} time(s).`, countPic(nums, count, null, v, true), [['v', v], ['c', c]]);
      t.emit('test', 8, c === 1 ? `${S(v)} was seen exactly once.` : `${S(v)} was seen ${S(c)} times: part of a triple.`, countPic(nums, count, null, v, c === 1), [['c', c]]);
      if (c === 1) {
        answer = v;
        t.emit('found', 9, `answer = ${S(v)}.`, countPic(nums, count, null, v, true), [['answer', answer]]);
      }
    }
    t.emit('return', 12, `The value outside every triple is ${S(answer)}.`, countPic(nums, count, null, null, null), [['answer', answer]]);
    return answer;
  },
};

const sn2Better: Approach<NumsIn, number> = {
  key: 'better',
  name: 'Count each of the 32 bits modulo 3',
  idea: 'Look at one bit position at a time and count how many values have that bit set. Triples add a multiple of 3, so the count modulo 3 is the single value\'s bit. Constant memory, but 32 passes over the list.',
  listing: `function solve({ nums }) {
  let ans = 0;
  for (let b = 0; b < 32; b++) {
    let cnt = 0;
    for (const v of nums) {
      if ((v >> b) & 1) {
        cnt++;
      }
    }
    if (cnt % 3 === 1) {
      ans |= 1 << b;
    }
  }
  return ans;
}`,
  syntaxLines: [8, 9, 12, 13, 15],
  notes: [
    N(1, 'Declares solve, which rebuilds the single value bit by bit.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function; only two small counters are kept.', 'Bit-counting answers to "appears k times except one" problems.'),
    N(2, 'Starts the answer with every bit cleared.', 'Bits are switched on one at a time as they are discovered.', 'ans is a 32-bit integer built with OR.', 'Collecting bits in an array and joining them would need a conversion step.', 'Building a number from individual bits.'),
    N(3, 'Visits each of the 32 bit positions, lowest first.', 'Every bit of the answer, including the sign bit 31, must be decided.', 'b runs from 0 to 31, the width of a 32-bit integer.', 'Stopping early at the highest used bit would break negative answers.', 'Per-bit processing of 32-bit integers.'),
    N(4, 'Resets the count of values that have bit b set.', 'Each bit position is counted on its own.', 'A plain integer increased by the inner loop.', 'Thirty-two counters in an array would allow a single pass over nums instead.', 'Counting how many items share a property.'),
    N(5, 'Visits every value for this bit position.', 'Every value contributes its bit b to the count.', 'A for...of loop over the whole list.', 'An index loop would do the same; the index is not needed.', 'The inner pass of a per-bit scan.'),
    N(6, 'Tests whether bit b of v is a 1.', 'Only values with that bit set add to the count.', 'v >> b moves bit b to the lowest place; & 1 keeps only that bit.', 'v & (1 << b) works too but gives the bit\'s weight, not 0 or 1.', 'Reading a single bit of a number.'),
    N(7, 'Adds one to the count for this bit.', 'cnt ends as the number of values with bit b set.', 'The ++ operator increases cnt by one.', 'Adding ((v >> b) & 1) directly skips the if but reads less plainly.', 'Tallying in a scan.'),
    N(10, 'Checks whether the count leaves remainder 1 when divided by 3.', 'Each triple adds 0 or 3 to the count, so the remainder is the single value\'s bit.', 'The % operator gives the remainder; it is 0 or 1 under the promise.', 'Checking cnt % 3 !== 0 is the same under the input promise.', 'Cancelling repeated contributions with modular arithmetic.'),
    N(11, 'Switches bit b on in the answer.', 'The single value has a 1 in this position.', '1 << b is a number with only bit b set; OR adds it to ans.', 'Adding 2 ** b would also work for low bits but goes wrong at the sign bit.', 'Setting one bit of a number.'),
    N(14, 'Returns the rebuilt single value.', 'All 32 bits have been decided, the sign bit included.', 'ans is a signed 32-bit integer, so a set bit 31 makes it negative.', 'No conversion is needed because JavaScript bit operations already work on 32-bit integers.', 'The end of a bit-by-bit reconstruction.'),
  ],
  complexity: { time: 'O(32 · n)', space: 'O(1)', reason: 'Thirty-two passes over the n values, one per bit position, with only two integer counters kept.' },
  run({ nums }, t) {
    let ans = 0;
    t.emit('init', 2, 'ans starts at 0: no bits switched on yet.', arrayViz(nums), [['ans', 0]]);
    for (let b = 0; b < 32; b++) {
      t.emit('bit', 3, `Bit position b = ${S(b)} (weight 2^${S(b)}).`, arrayViz(nums), [['b', b], ['ans', ans]]);
      let cnt = 0;
      const set: number[] = [];
      t.emit('reset', 4, `cnt = 0 before counting values with bit ${S(b)} set.`, arrayViz(nums), [['cnt', 0]]);
      for (const [i, v] of nums.entries()) {
        t.emit('next', 5, `Look at ${S(v)} for bit ${S(b)}.`, arrayViz(nums, { marks: { i }, highlight: [...set] }), [['v', v]]);
        const on = ((v >> b) & 1) === 1;
        t.emit('test', 6, on ? `Bit ${S(b)} of ${S(v)} is 1.` : `Bit ${S(b)} of ${S(v)} is 0.`, arrayViz(nums, { marks: { i }, highlight: [...set] }), [['v', v], ['bit', on ? 1 : 0]]);
        if (on) {
          cnt++;
          set.push(i);
          t.emit('inc', 7, `cnt = ${S(cnt)} values with bit ${S(b)} set so far.`, arrayViz(nums, { marks: { i }, highlight: [...set] }), [['cnt', cnt]]);
        }
      }
      const keep = cnt % 3 === 1;
      t.emit('mod', 10, keep ? `${S(cnt)} % 3 = 1: the single value has bit ${S(b)} set.` : `${S(cnt)} % 3 = 0: triples only, the single value has bit ${S(b)} clear.`, arrayViz(nums, { highlight: [...set] }), [['cnt', cnt]]);
      if (keep) {
        ans |= 1 << b;
        t.emit('set', 11, `Switch bit ${S(b)} on: ans = ${S(ans)}.`, arrayViz(nums, { highlight: [...set] }), [['ans', ans]]);
      }
    }
    t.emit('return', 14, `All 32 bits decided: the single value is ${S(ans)}.`, arrayViz(nums), [['ans', ans]]);
    return ans;
  },
};

export const singleNumberII: AlgorithmDef<NumsIn, number> = {
  id: 'single-number-ii',
  title: 'Single Number II',
  source: credit(225, 'Single Number - II', 248, 'single-number---ii'),
  family: 'bits',
  catalogueIds: ['t0225'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Every value exactly three times except one. -64 to 63, up to 10 numbers.' }],
  limits: '1–10 numbers from -64 to 63; every value appears exactly three times except one, which appears once. (The original allows 30,000 numbers across the whole 32-bit range.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -64, hi: 63 });
    if (!nums.ok) return nums;
    return checkPromise(nums.input, 3, 1);
  },
  optimalName: 'Two bit masks: ones and twos',
  approaches: [sn2Brute, sn2Better],
  listing: `function solve({ nums }) {
  let ones = 0;
  let twos = 0;
  for (const v of nums) {
    ones = (ones ^ v) & ~twos;
    twos = (twos ^ v) & ~ones;
  }
  return ones;
}`,
  syntaxLines: [7, 9],
  notes: [
    N(1, 'Declares solve, which finds the value outside every triple.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function with two integers of state.', 'Constant-memory answers to "appears three times except one".'),
    N(2, 'Starts ones: the bits seen once (mod 3) so far.', 'A bit sits in ones after its first and fourth appearance, and so on.', 'Every bit of ones starts at 0, meaning "seen zero times".', 'Thirty-two separate counters would do the same job with more memory.', 'Bitwise counters that count every bit position at once.'),
    N(3, 'Starts twos: the bits seen twice (mod 3) so far.', 'Together ones and twos count each bit 0, 1, 2 and back to 0.', 'Every bit of twos starts at 0.', 'A third mask for "three times" is not needed: three means reset to zero.', 'A two-bit counter spread across two integers.'),
    N(4, 'Visits every value once.', 'Each value moves the counter of every bit it has set.', 'A for...of loop reads the values in order.', 'The order does not matter; every bit just counts its appearances.', 'Single-pass folding over a list.'),
    N(5, 'Moves the bits of v into ones, unless they are already in twos.', 'A bit seen a first time enters ones; a bit already counted twice must not.', 'ones ^ v toggles v\'s bits; & ~twos clears any bit that twos holds.', 'Spelling out the 0→1→2→0 counter with ifs per bit takes 32 times longer.', 'Updating several small state machines at once with bit masks.'),
    N(6, 'Moves the bits of v into twos, unless they just landed in ones.', 'A bit seen a second time leaves ones and enters twos; a third time clears both.', 'twos ^ v toggles v\'s bits; & ~ones clears bits that the new ones holds.', 'Using the old ones here instead of the new one breaks the counting order.', 'The second half of a bitwise mod-3 counter.'),
    N(8, 'Returns ones, the bits seen once more than a multiple of three.', 'Triples leave both masks at 0, so ones holds exactly the single value.', 'Returned as a signed 32-bit integer, so negatives come out right.', 'twos would be 0 at the end; only ones carries the answer.', 'Reading the result out of a bitwise counter.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n values with a constant number of bit operations each, and two integers of state.' },
  run({ nums }, t) {
    let ones = 0;
    let twos = 0;
    const pic = (v: number | null, hot: number): Viz =>
      bitsPic(W8, [{ label: 'ones', value: ones }, { label: 'twos', value: twos }, ...(v === null ? [] : [{ label: 'v', value: v }])], hot);
    t.emit('ones', 2, 'ones = 0: no bit has been seen once yet.', pic(null, 0), [['ones', 0]]);
    t.emit('twos', 3, 'twos = 0: no bit has been seen twice yet.', pic(null, 1), [['twos', 0]]);
    for (const [k, v] of nums.entries()) {
      t.emit('next', 4, `Value ${S(k + 1)} of ${S(nums.length)}: ${S(v)}.`, pic(v, 2), [['v', v]]);
      ones = (ones ^ v) & ~twos;
      t.emit('ones', 5, `ones = (ones ^ ${S(v)}) & ~twos = ${S(ones)}.`, pic(v, 0), [['ones', ones], ['twos', twos]]);
      twos = (twos ^ v) & ~ones;
      t.emit('twos', 6, `twos = (twos ^ ${S(v)}) & ~ones = ${S(twos)}.`, pic(v, 1), [['ones', ones], ['twos', twos]]);
    }
    t.emit('return', 8, `Triples cancelled to zero; ones holds the single value ${S(ones)}.`, pic(null, 0), [['ones', ones]]);
    return ones;
  },
  oracle({ nums }) {
    // Sort, then find the value whose run of equal neighbours has length 1.
    const a = [...nums].sort((x, y) => x - y);
    let i = 0;
    while (i < a.length) {
      let j = i;
      while (j < a.length && a[j] === a[i]) j++;
      if (j - i === 1) return a[i] ?? 0;
      i = j;
    }
    return 0;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'In a list of whole numbers, every value appears exactly three times except one, which appears once. Find that one value, ideally in one pass with constant extra memory.',
    inputFormat: 'A list of whole numbers (negatives allowed) that keeps the three-times-except-one promise.',
    outputFormat: 'The value that appears once.',
    intuition: 'XOR alone fails because three copies of a value XOR to the value itself. Instead count each bit modulo 3: triples add 0 or 3, so what is left over is the single value\'s bit.',
    bruteForce: 'Count each value in a hash map and return the key with count 1: O(n) time but O(n) memory. Counting each of the 32 bits modulo 3 needs only O(1) memory but makes 32 passes.',
    optimal: 'Keep two masks, ones and twos, that together count every bit position 0 → 1 → 2 → 0 as values arrive. After the pass, ones is the answer. O(n) time, O(1) memory.',
    edgeCases: ['A single value and nothing else: it is the answer.', 'The single value is negative: bit 31 must be decided too.', 'The single value is 0: every bit count is a multiple of 3.'],
    mistakes: ['XOR-ing everything, which leaves every tripled value in the result.', 'Looping over only 31 bits, which loses the sign of a negative answer.', 'Updating twos with the old value of ones instead of the freshly updated one.'],
    hints: ['What does XOR do to three copies of the same value?', 'For one bit position, how many values can have that bit set if everything comes in triples?', 'Can two integers act as a two-bit counter for every bit position at once?'],
    interview: 'Start with the hash map, then the per-bit mod-3 count (O(32n), O(1)), then derive the ones/twos update. Explain it as a counter 0 → 1 → 2 → 0 per bit and mention it generalises to "every value k times".',
  },
  examples: [
    { name: 'One triple and a single', raw: { nums: '6, 6, 11, 6' }, why: 'Every bit of 6 is counted three times; 11 is what is left.' },
    { name: 'Negative single value', raw: { nums: '4, -9, 4, 0, 4, 0, 0' }, why: 'The answer is negative, so the sign bit 31 is switched on.' },
    { name: 'Only one value', raw: { nums: '13' }, why: 'With no triples at all, the only value is the answer.' },
    { name: 'The single value is 0', raw: { nums: '-5, 0, -5, -5' }, why: 'Every bit count is a multiple of 3, so the answer is 0.' },
  ],
  generate(rand) {
    const triples = randInt(rand, 0, 3);
    const vals = distinct(rand, triples + 1, -64, 63);
    const nums = [vals[0] ?? 0];
    for (const v of vals.slice(1)) nums.push(v, v, v);
    return { nums: shuffle(rand, nums).join(', ') };
  },
};

// ───────────────────────────── 249 · Single Number - III ─────────────────────────────

const pairText = (o: ReadonlyArray<number>): string => `[${o.join(', ')}]`;

const sn3Brute: Approach<NumsIn, number[]> = {
  key: 'brute',
  name: 'Count every value in a hash map',
  idea: 'One pass fills a map from value to count, a second pass collects the two keys counted once, and they are sorted. Linear time, but the map needs memory for every distinct value.',
  listing: `function solve({ nums }) {
  const count = new Map();
  for (const v of nums) {
    count.set(v, (count.get(v) || 0) + 1);
  }
  const out = [];
  for (const [v, c] of count) {
    if (c === 1) {
      out.push(v);
    }
  }
  return out.sort((x, y) => x - y);
}`,
  syntaxLines: [5, 10, 11, 13],
  notes: [
    N(1, 'Declares solve, which finds the two values that appear once.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function; the map lives only inside this call.', 'The first, plainest attempt at a frequency question.'),
    N(2, 'Creates an empty map from value to count.', 'Counting every value directly shows which two appear once.', 'A JavaScript Map keyed by the number itself, negatives included.', 'Sorting and comparing neighbours needs no map but costs O(n log n).', 'Any time you need how often each value occurs.'),
    N(3, 'Visits every value in the list once.', 'Each value must add one to its own count.', 'A for...of loop reads the values in order.', 'An index loop would work the same; the index is not needed.', 'Building a frequency table in one pass.'),
    N(4, 'Adds one to the count stored for v.', 'After the loop, each value maps to how many times it appeared.', 'get returns undefined for a new value, so || 0 starts it at zero.', 'Checking has(v) first is longer but says the same thing.', 'The update step of every frequency count.'),
    N(6, 'Starts an empty list for the values seen once.', 'Exactly two values will be collected into it.', 'An array literal that grows with push.', 'Two separate variables work too but need a "first or second" check.', 'Collecting the entries that pass a filter.'),
    N(7, 'Walks the map, one distinct value with its count at a time.', 'The answers are the keys whose count is 1.', 'Destructuring each [key, value] entry into v and c.', 'Walking nums again and looking each value up works too, but repeats lookups.', 'Searching a frequency table for qualifying entries.'),
    N(8, 'Checks whether this value was seen exactly once.', 'Every other value was seen exactly twice.', 'Compares the stored count with 1.', 'Checking c !== 2 is the same under the input promise.', 'Filtering entries of a frequency table.'),
    N(9, 'Adds the value to the answer list.', 'It is one of the two values without a partner.', 'push appends it after any value already found.', 'The map\'s order is first-appearance order, hence the sort below.', 'Gathering every match of a filter.'),
    N(12, 'Returns the two values in ascending order.', 'The task asks for the smaller value first.', 'sort with a numeric comparator; the default sort compares text.', 'Comparing the two values by hand works too, since there are only two.', 'Putting a small result into a required order.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to count and one over the map, but the map keeps an entry for each of about n / 2 distinct values.' },
  run({ nums }, t) {
    const count = new Map<number, number>();
    t.emit('map', 2, 'count starts as an empty map from value to how often it appears.', countPic(nums, count, null, null, null), [['count', '{}']]);
    for (const [i, v] of nums.entries()) {
      t.emit('next', 3, `Value ${S(i + 1)} of ${S(nums.length)}: ${S(v)}.`, countPic(nums, count, i, v, count.has(v)), [['v', v]]);
      count.set(v, (count.get(v) ?? 0) + 1);
      t.emit('set', 4, `${S(v)} has now been seen ${S(count.get(v))} time(s).`, countPic(nums, count, i, v, true), [['v', v], ['count[v]', count.get(v) ?? 0]]);
    }
    const out: number[] = [];
    t.emit('init', 6, 'out starts empty; it will hold the two values seen once.', countPic(nums, count, null, null, null), [['out', []]]);
    for (const [v, c] of count) {
      t.emit('entry', 7, `Map entry: ${S(v)} was seen ${S(c)} time(s).`, countPic(nums, count, null, v, true), [['v', v], ['c', c]]);
      t.emit('test', 8, c === 1 ? `${S(v)} was seen exactly once.` : `${S(v)} was seen twice: it has a partner.`, countPic(nums, count, null, v, c === 1), [['c', c]]);
      if (c === 1) {
        out.push(v);
        t.emit('push', 9, `out is now ${pairText(out)}.`, countPic(nums, count, null, v, true), [['out', [...out]]]);
      }
    }
    out.sort((x, y) => x - y);
    t.emit('return', 12, `Sorted ascending, the answer is ${pairText(out)}.`, countPic(nums, count, null, null, null), [['answer', [...out]]]);
    return out;
  },
};

export const singleNumberIII: AlgorithmDef<NumsIn, number[]> = {
  id: 'single-number-iii',
  title: 'Single Number III',
  source: credit(346, 'Single Number - III', 249, 'single-number---iii'),
  family: 'bits',
  catalogueIds: ['t0346'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Every value exactly twice except two. -64 to 63, 2 to 12 numbers.' }],
  limits: '2–12 numbers from -64 to 63; every value appears exactly twice except two values, which appear once each. The answer lists those two in ascending order. (The original allows 100,000 numbers from -300,000 to 300,000.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 2, max: 12, lo: -64, hi: 63 });
    if (!nums.ok) return nums;
    return checkPromise(nums.input, 2, 2);
  },
  optimalName: 'XOR everything, then split by one differing bit',
  approaches: [sn3Brute],
  listing: `function solve({ nums }) {
  let xor = 0;
  for (const v of nums) {
    xor ^= v;
  }
  const low = xor & -xor;
  let a = 0;
  let b = 0;
  for (const v of nums) {
    if (v & low) {
      a ^= v;
    } else {
      b ^= v;
    }
  }
  return a < b ? [a, b] : [b, a];
}`,
  syntaxLines: [5, 12, 14, 15, 17],
  notes: [
    N(1, 'Declares solve, which finds the two values without a partner.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function with a few integers of state.', 'Constant-memory answers to "everything paired except two".'),
    N(2, 'Starts the XOR of the whole list at 0.', '0 does not change a XOR, so it is the neutral starting value.', 'One integer that every value is folded into.', 'Starting from nums[0] works too but needs a separate case for the loop.', 'Initialising any XOR fold.'),
    N(3, 'Visits every value once for the first pass.', 'All values must be folded into xor.', 'A for...of loop; the order does not matter for XOR.', 'Any traversal order gives the same XOR.', 'Single-pass aggregation.'),
    N(4, 'Folds the value into xor.', 'Pairs cancel (v ^ v = 0), so xor ends as a ^ b of the two singles.', 'Bit by bit, the result is 1 where exactly one input bit is 1.', 'A sum would not cancel pairs; XOR does it with no memory.', 'Cancelling paired values.'),
    N(6, 'Keeps only the lowest set bit of xor.', 'The two singles differ, so xor is not 0, and they differ at this bit.', 'In two\'s complement, -xor flips every bit above the lowest 1, so & leaves only that 1.', 'Any set bit of xor would do; the lowest one is the cheapest to isolate.', 'Isolating the lowest set bit (also used in Fenwick trees).'),
    N(7, 'Starts a, the XOR of the group whose values have that bit set.', 'One single lands in this group, with only whole pairs beside it.', 'An integer folded with XOR, starting at 0.', 'Collecting the group in an array first would cost memory.', 'Splitting a XOR fold into two groups.'),
    N(8, 'Starts b, the XOR of the group whose values have that bit clear.', 'The other single lands here, again with only whole pairs.', 'An integer folded with XOR, starting at 0.', 'b could also be computed afterwards as xor ^ a.', 'The second half of a two-group XOR split.'),
    N(9, 'Visits every value again for the second pass.', 'Each value must be sent to one of the two groups.', 'A for...of loop over the whole list.', 'The first pass cannot do this because low is not known until it ends.', 'A second pass that uses what the first pass learned.'),
    N(10, 'Tests whether v has the chosen bit set.', 'Equal values share the bit, so both copies of a pair go to the same group.', 'v & low is non-zero exactly when that bit of v is 1.', 'Shifting and masking with 1 gives the same test.', 'Partitioning values by one bit.'),
    N(11, 'Folds v into group a.', 'Pairs in this group cancel, leaving its single value.', 'XOR assignment into a.', 'Adding instead of XOR would not cancel the pairs.', 'Accumulating a XOR per group.'),
    N(13, 'Folds v into group b.', 'Pairs in this group cancel, leaving the other single value.', 'XOR assignment into b.', 'Adding instead of XOR would not cancel the pairs.', 'Accumulating a XOR per group.'),
    N(16, 'Returns the two singles, the smaller one first.', 'The task asks for ascending order.', 'A conditional expression picks the order with one comparison.', 'Sorting a two-item array does the same with more machinery.', 'Putting a pair of results into a required order.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes over the n values with one XOR or AND each, and only four integers of state.' },
  run({ nums }, t) {
    let xor = 0;
    t.emit('init', 2, 'xor starts at 0, the neutral value for XOR.', bitsPic(W8, [{ label: 'xor', value: 0 }], 0), [['xor', 0]]);
    for (const [k, v] of nums.entries()) {
      t.emit('next', 3, `Pass 1, value ${S(k + 1)} of ${S(nums.length)}: ${S(v)}.`, bitsPic(W8, [{ label: 'xor', value: xor }, { label: 'v', value: v }], 1), [['v', v]]);
      const before = xor;
      xor ^= v;
      t.emit('xor', 4, `Fold it in: xor = ${S(before)} ^ ${S(v)} = ${S(xor)}.`, bitsPic(W8, [{ label: 'before', value: before }, { label: 'v', value: v }, { label: 'xor', value: xor }], 2), [['xor', xor]]);
    }
    const low = xor & -xor;
    t.emit('low', 6, `Pairs cancelled, so xor = a ^ b = ${S(xor)}. Its lowest set bit is ${S(low)}: the two singles differ there.`, bitsPic(W8, [{ label: 'xor', value: xor }, { label: '-xor', value: -xor }, { label: 'low', value: low }], 2), [['xor', xor], ['low', low]]);
    let a = 0;
    t.emit('a', 7, 'a = 0: it will collect the values that have that bit set.', bitsPic(W8, [{ label: 'low', value: low }, { label: 'a', value: 0 }], 1), [['a', 0]]);
    let b = 0;
    t.emit('b', 8, 'b = 0: it will collect the values that have that bit clear.', bitsPic(W8, [{ label: 'low', value: low }, { label: 'b', value: 0 }], 1), [['b', 0]]);
    for (const [k, v] of nums.entries()) {
      t.emit('next', 9, `Pass 2, value ${S(k + 1)} of ${S(nums.length)}: ${S(v)}.`, bitsPic(W8, [{ label: 'low', value: low }, { label: 'v', value: v }], 1), [['v', v]]);
      const on = (v & low) !== 0;
      t.emit('test', 10, on ? `${S(v)} has the bit ${S(low)} set, so it joins group a.` : `${S(v)} has the bit ${S(low)} clear, so it joins group b.`, bitsPic(W8, [{ label: 'low', value: low }, { label: 'v', value: v }, { label: 'v & low', value: v & low }], 2), [['v', v]]);
      if (on) {
        a ^= v;
        t.emit('a', 11, `a ^= ${S(v)} gives a = ${S(a)}.`, bitsPic(W8, [{ label: 'v', value: v }, { label: 'a', value: a }, { label: 'b', value: b }], 1), [['a', a], ['b', b]]);
      } else {
        b ^= v;
        t.emit('b', 13, `b ^= ${S(v)} gives b = ${S(b)}.`, bitsPic(W8, [{ label: 'v', value: v }, { label: 'a', value: a }, { label: 'b', value: b }], 2), [['a', a], ['b', b]]);
      }
    }
    const out = a < b ? [a, b] : [b, a];
    t.emit('return', 16, `Each group's pairs cancelled, leaving ${S(a)} and ${S(b)}; ascending, the answer is ${pairText(out)}.`, bitsPic(W8, [{ label: 'a', value: a }, { label: 'b', value: b }], null), [['answer', out]]);
    return out;
  },
  oracle({ nums }) {
    // Sort, then keep each value whose run of equal neighbours has length 1.
    const s = [...nums].sort((x, y) => x - y);
    return s.filter((v, i) => s[i - 1] !== v && s[i + 1] !== v);
  },
  format: pairText,
  teaching: {
    statement: 'In a list of whole numbers, every value appears exactly twice except two different values, which appear once each. Return those two values, smaller first, using constant extra memory.',
    inputFormat: 'A list of whole numbers (negatives allowed) that keeps the twice-except-two promise.',
    outputFormat: 'The two values that appear once, in ascending order, as a list of two.',
    intuition: 'XOR of everything leaves a ^ b. Since a and b differ, some bit of a ^ b is 1, and a has it while b does not. Splitting the list by that bit puts a and b in different groups, each of which is a Single Number I problem.',
    bruteForce: 'Count every value in a hash map and collect the two keys with count 1, then sort them: O(n) time but O(n) memory.',
    optimal: 'XOR all values to get a ^ b, isolate its lowest set bit with x & -x, then XOR each group (bit set / bit clear) separately. O(n) time, O(1) memory.',
    edgeCases: ['Only two values in the list: both are the answer.', 'One of the singles is 0: it ends up alone in the "bit clear" group.', 'Negative singles: x & -x still isolates a bit, and the ascending order puts the negative first.'],
    mistakes: ['Returning the pair in the order found instead of ascending order.', 'Splitting by a bit that a and b share, which puts both in the same group.', 'Isolating the lowest bit with x & (x - 1), which clears that bit instead of keeping it.'],
    hints: ['What is the XOR of the whole list once the pairs cancel?', 'If a ^ b has a 1 in some bit, what does that say about a and b at that bit?', 'Where do the two copies of a paired value go when you split by one bit?'],
    interview: 'Reduce to Single Number I: one XOR pass gives a ^ b, pick a set bit (x & -x), and split. Mention why pairs never straddle the split and remember the required output order.',
  },
  examples: [
    { name: 'Two singles among pairs', raw: { nums: '4, 7, 4, 10, 2, 2' }, why: '4 and 2 cancel; 7 and 10 differ at bit 0, which splits them apart.' },
    { name: 'Only two values', raw: { nums: '-3, 0' }, why: 'Both appear once; the negative one comes first in ascending order.' },
    { name: 'Larger single found in group a', raw: { nums: '9, 6, 6, 4' }, why: '9 ^ 4 = 13, lowest set bit 1: group a ends as 9 and group b as 4, so the pair is swapped to [4, 9].' },
  ],
  generate(rand) {
    const pairs = randInt(rand, 0, 5);
    const vals = distinct(rand, pairs + 2, -64, 63);
    const nums = [vals[0] ?? 0, vals[1] ?? 0];
    for (const v of vals.slice(2)) nums.push(v, v);
    return { nums: shuffle(rand, nums).join(', ') };
  },
};

// ───────────────────────────── 250 · Divide two integers ─────────────────────────────

interface DivIn {
  readonly dividend: number;
  readonly divisor: number;
}

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;
const MAX_Q = 200;

/** Bits wide enough to show every value of this division, 8 to 32. */
const divWidth = ({ dividend, divisor }: DivIn): number =>
  Math.min(32, Math.max(8, Math.abs(dividend).toString(2).length, Math.abs(divisor).toString(2).length));

const divHead = [
  N(1, 'Declares solve, which divides without using *, / or %.', 'The playground and the tests call solve with the parsed dividend and divisor.', 'The input object is destructured so both numbers can be used by name.', 'A plain function; only a few integers of state are needed.', 'Re-deriving arithmetic from simpler operations.'),
  N(2, 'Checks for the one division whose answer does not fit in 32 bits.', '-2147483648 / -1 would be 2147483648, one more than the largest 32-bit integer.', 'Both values are compared exactly; every other pair of 32-bit inputs fits.', 'Checking after the loop works too, but this case would make the loop run 2³¹ times.', 'Guarding the overflow corner of signed integer arithmetic.'),
  N(3, 'Returns the largest 32-bit integer for that one case.', 'The task says answers above 2147483647 are clamped to it.', 'A literal 2147483647, which is 2³¹ − 1.', 'Throwing an error is what some languages do; this task asks for clamping.', 'Saturating a result at the edge of its range.'),
  N(5, 'Works out whether the answer is negative.', 'The quotient is negative exactly when one input is negative and the other is not.', '!== on two booleans is an exclusive or: true when they differ.', 'Multiplying the signs is not allowed here, and would overflow in some languages.', 'Splitting a signed problem into a sign and a magnitude.'),
  N(6, 'Takes the size of the dividend, ignoring its sign.', 'Working with non-negative numbers makes "how many times does it fit" simple.', 'Math.abs gives the magnitude; JavaScript numbers hold 2³¹ exactly.', 'In a 32-bit language this needs a 64-bit type because |−2³¹| does not fit.', 'Reducing a signed problem to an unsigned one.'),
  N(7, 'Takes the size of the divisor, ignoring its sign.', 'Both magnitudes are compared and subtracted below.', 'Math.abs again; d is never 0 because the input forbids it.', 'Keeping both values negative is another way to dodge the overflow.', 'The other half of making a division unsigned.'),
  N(8, 'Starts the quotient at 0.', 'Each time some copies of d are taken out of n, their number is added here.', 'A plain integer counter.', 'Building q bit by bit with OR is equivalent when chunks are powers of two.', 'Counting how many times something fits.'),
] as const;

const divBrute: Approach<DivIn, number> = {
  key: 'brute',
  name: 'Subtract the divisor one copy at a time',
  idea: 'Take the divisor away from the dividend again and again, counting how many times it fits. Simple and exact, but the loop runs as many times as the quotient, which can be two billion.',
  listing: `function solve({ dividend, divisor }) {
  if (dividend === -2147483648 && divisor === -1) {
    return 2147483647;
  }
  const negative = (dividend < 0) !== (divisor < 0);
  let n = Math.abs(dividend);
  const d = Math.abs(divisor);
  let q = 0;
  while (n >= d) {
    n -= d;
    q++;
  }
  return negative ? -q : q;
}`,
  syntaxLines: [4, 12, 14],
  notes: [
    ...divHead,
    N(9, 'Keeps going while another whole copy of d fits in what is left.', 'Each pass removes exactly one copy of the divisor.', 'Compares the remaining magnitude with the divisor\'s magnitude.', 'Removing bigger chunks at once is what the optimal approach adds.', 'Repeated subtraction, the oldest way to divide.'),
    N(10, 'Takes one copy of d away from n.', 'What is left over shrinks by the divisor each pass.', 'Subtraction is allowed; only *, / and % are banned.', 'Doubling the chunk each time would finish in far fewer passes.', 'Peeling equal pieces off a total.'),
    N(11, 'Counts that copy in the quotient.', 'q ends as the number of whole copies of d inside n.', 'The ++ operator adds one.', 'Adding a whole power of two at once is the optimal approach\'s trick.', 'Counting the steps of a repeated operation.'),
    N(13, 'Returns the quotient with the right sign.', 'The magnitude was counted; the sign was decided before the loop.', 'A conditional expression negates q when exactly one input was negative.', 'Truncating toward zero comes for free: the leftover n is simply dropped.', 'Re-attaching a sign after unsigned arithmetic.'),
  ],
  complexity: { time: 'O(|quotient|)', space: 'O(1)', reason: 'The loop subtracts one divisor per pass, so it runs once for every unit of the quotient; only four integers are kept.' },
  run(input, t) {
    const { dividend, divisor } = input;
    const w = divWidth(input);
    const pic = (rows: Row[], hot: number | null): Viz => bitsPic(w, rows, hot);
    const over = dividend === INT_MIN && divisor === -1;
    t.emit('check', 2, over ? 'This is -2147483648 / -1, whose true answer 2147483648 does not fit in 32 bits.' : `${S(dividend)} / ${S(divisor)} fits in 32 bits, so no clamping is needed.`, pic([{ label: 'dividend', value: dividend }, { label: 'divisor', value: divisor }], null), [['dividend', dividend], ['divisor', divisor]]);
    if (over) {
      t.emit('clamp', 3, 'Clamp to the largest 32-bit integer, 2147483647.', pic([{ label: 'answer', value: INT_MAX }], 0), [['answer', INT_MAX]]);
      return INT_MAX;
    }
    const negative = dividend < 0 !== divisor < 0;
    t.emit('sign', 5, negative ? 'Exactly one input is negative, so the answer will be negative.' : 'The signs agree, so the answer will not be negative.', pic([{ label: 'dividend', value: dividend }, { label: 'divisor', value: divisor }], null), [['negative', negative]]);
    let n = Math.abs(dividend);
    t.emit('n', 6, `n = |${S(dividend)}| = ${S(n)}.`, pic([{ label: 'n', value: n }], 0), [['n', n]]);
    const d = Math.abs(divisor);
    t.emit('d', 7, `d = |${S(divisor)}| = ${S(d)}.`, pic([{ label: 'n', value: n }, { label: 'd', value: d }], 1), [['d', d]]);
    let q = 0;
    t.emit('q', 8, 'q = 0: no copies of d taken out yet.', pic([{ label: 'n', value: n }, { label: 'd', value: d }, { label: 'q', value: 0 }], 2), [['q', 0]]);
    for (;;) {
      const fits = n >= d;
      t.emit('test', 9, fits ? `${S(n)} ≥ ${S(d)}: another copy of d fits.` : `${S(n)} < ${S(d)}: no whole copy fits any more.`, pic([{ label: 'n', value: n }, { label: 'd', value: d }, { label: 'q', value: q }], 0), [['n', n], ['q', q]]);
      if (!fits) break;
      n -= d;
      t.emit('sub', 10, `Take one d away: n = ${S(n)}.`, pic([{ label: 'n', value: n }, { label: 'd', value: d }, { label: 'q', value: q }], 0), [['n', n]]);
      q++;
      t.emit('count', 11, `q = ${S(q)} copies taken so far.`, pic([{ label: 'n', value: n }, { label: 'd', value: d }, { label: 'q', value: q }], 2), [['q', q]]);
    }
    const ans = negative ? -q : q;
    t.emit('return', 13, `The leftover ${S(n)} is dropped (truncation toward zero); the answer is ${S(ans === 0 ? 0 : ans)}.`, pic([{ label: 'answer', value: ans }], 0), [['answer', ans]]);
    return ans;
  },
};

export const divideTwoIntegers: AlgorithmDef<DivIn, number> = {
  id: 'divide-two-integers',
  title: 'Divide two integers without *, / or %',
  source: credit(314, 'Divide two numbers without multiplication and division', 250, 'divide-two-numbers-without-multiplication-and-division'),
  family: 'bits',
  catalogueIds: ['t0314'],
  fields: [
    { name: 'dividend', label: 'Dividend', hint: 'A 32-bit whole number, -2147483648 to 2147483647.' },
    { name: 'divisor', label: 'Divisor', hint: 'A non-zero 32-bit whole number.' },
  ],
  limits: `Both numbers are 32-bit (-2147483648 to 2147483647) and the divisor is not 0. Odyssey also keeps the quotient between -${S(MAX_Q)} and ${S(MAX_Q)} so the one-at-a-time brute force stays short, except the overflowing pair -2147483648 / -1, which is allowed. (The original allows any quotient.)`,
  parse(raw): Parsed<DivIn> {
    const a = intValue(raw['dividend'], 'dividend', INT_MIN, INT_MAX);
    if (!a.ok) return a;
    const b = intValue(raw['divisor'], 'divisor', INT_MIN, INT_MAX);
    if (!b.ok) return b;
    if (b.input === 0) return err('divisor', 'The divisor cannot be 0.');
    const over = a.input === INT_MIN && b.input === -1;
    if (!over && Math.abs(Math.trunc(a.input / b.input)) > MAX_Q)
      return err('dividend', `The quotient ${S(Math.trunc(a.input / b.input))} is outside -${S(MAX_Q)} to ${S(MAX_Q)}; Odyssey keeps it small so the brute force stays short.`);
    return { ok: true, input: { dividend: a.input, divisor: b.input } };
  },
  optimalName: 'Subtract the largest doubled divisor that fits',
  approaches: [divBrute],
  listing: `function solve({ dividend, divisor }) {
  if (dividend === -2147483648 && divisor === -1) {
    return 2147483647;
  }
  const negative = (dividend < 0) !== (divisor < 0);
  let n = Math.abs(dividend);
  const d = Math.abs(divisor);
  let q = 0;
  while (n >= d) {
    let chunk = d;
    let count = 1;
    while (chunk + chunk <= n) {
      chunk += chunk;
      count += count;
    }
    n -= chunk;
    q += count;
  }
  return negative ? -q : q;
}`,
  syntaxLines: [4, 15, 18, 20],
  notes: [
    ...divHead,
    N(9, 'Keeps going while at least one copy of d still fits.', 'Each pass removes the biggest power-of-two number of copies that fits.', 'Compares the remaining magnitude with the divisor\'s magnitude.', 'The brute force removes one copy per pass; this removes up to half of n per pass.', 'Long division in base 2.'),
    N(10, 'Starts the chunk at one copy of d.', 'The chunk will grow to d, 2d, 4d, ... as long as it fits.', 'A plain integer equal to the divisor\'s magnitude.', 'Starting from the largest shift and walking down is the other common way.', 'The start of a doubling (exponential) search.'),
    N(11, 'Starts count at 1: the chunk is one copy of d.', 'count always says how many copies of d the chunk holds.', 'A plain integer that doubles alongside the chunk.', 'Tracking a shift amount k and using 1 << k is equivalent.', 'Keeping a power of two beside the value it scales.'),
    N(12, 'Checks whether doubling the chunk would still fit inside n.', 'The aim is the largest d · 2ᵏ that is not more than n.', 'chunk + chunk is chunk << 1 written so it cannot overflow 32 bits.', 'Using << directly overflows once the chunk passes 2³⁰ in a 32-bit language.', 'Growing a step size until it would overshoot.'),
    N(13, 'Doubles the chunk.', 'Shifting left by one bit multiplies by two without using *.', 'Adding a number to itself is the same as one left shift.', 'chunk <<= 1 reads more like bits but can overflow for large values.', 'Doubling a quantity in exponential search.'),
    N(14, 'Doubles the count to match the chunk.', 'The chunk now holds twice as many copies of d.', 'Adding count to itself, the same as a left shift by one.', 'count <<= 1 is equivalent here because count stays small.', 'Keeping a counter in step with a doubled value.'),
    N(16, 'Takes the whole chunk away from n.', 'Those count copies of d are now accounted for.', 'One subtraction removes many copies at once.', 'Subtracting d count times would bring back the brute force.', 'Long division: subtract the biggest multiple that fits.'),
    N(17, 'Adds those copies to the quotient.', 'q collects one power of two per pass, like setting a bit.', 'Plain addition of a power of two.', 'q |= count gives the same result, since each power is added once at most.', 'Building a number from its binary digits.'),
    N(19, 'Returns the quotient with the right sign.', 'The magnitude was built; the sign was decided before the loop.', 'A conditional expression negates q when exactly one input was negative.', 'Truncating toward zero comes for free: the leftover n is simply dropped.', 'Re-attaching a sign after unsigned arithmetic.'),
  ],
  complexity: { time: 'O(log² |dividend|)', space: 'O(1)', reason: 'Each outer pass at least halves what is left of n, and each pass doubles the chunk at most 31 times; only a few integers are kept.' },
  run(input, t) {
    const { dividend, divisor } = input;
    const w = divWidth(input);
    const pic = (rows: Row[], hot: number | null): Viz => bitsPic(w, rows, hot);
    const over = dividend === INT_MIN && divisor === -1;
    t.emit('check', 2, over ? 'This is -2147483648 / -1, whose true answer 2147483648 does not fit in 32 bits.' : `${S(dividend)} / ${S(divisor)} fits in 32 bits, so no clamping is needed.`, pic([{ label: 'dividend', value: dividend }, { label: 'divisor', value: divisor }], null), [['dividend', dividend], ['divisor', divisor]]);
    if (over) {
      t.emit('clamp', 3, 'Clamp to the largest 32-bit integer, 2147483647.', pic([{ label: 'answer', value: INT_MAX }], 0), [['answer', INT_MAX]]);
      return INT_MAX;
    }
    const negative = dividend < 0 !== divisor < 0;
    t.emit('sign', 5, negative ? 'Exactly one input is negative, so the answer will be negative.' : 'The signs agree, so the answer will not be negative.', pic([{ label: 'dividend', value: dividend }, { label: 'divisor', value: divisor }], null), [['negative', negative]]);
    let n = Math.abs(dividend);
    t.emit('n', 6, `n = |${S(dividend)}| = ${S(n)}.`, pic([{ label: 'n', value: n }], 0), [['n', n]]);
    const d = Math.abs(divisor);
    t.emit('d', 7, `d = |${S(divisor)}| = ${S(d)}.`, pic([{ label: 'n', value: n }, { label: 'd', value: d }], 1), [['d', d]]);
    let q = 0;
    t.emit('q', 8, 'q = 0: no copies of d taken out yet.', pic([{ label: 'n', value: n }, { label: 'd', value: d }, { label: 'q', value: 0 }], 2), [['q', 0]]);
    for (;;) {
      const fits = n >= d;
      t.emit('test', 9, fits ? `${S(n)} ≥ ${S(d)}: at least one more copy of d fits.` : `${S(n)} < ${S(d)}: no whole copy fits any more.`, pic([{ label: 'n', value: n }, { label: 'd', value: d }, { label: 'q', value: q }], 0), [['n', n], ['q', q]]);
      if (!fits) break;
      let chunk = d;
      t.emit('chunk', 10, `chunk = ${S(d)}, one copy of d.`, pic([{ label: 'n', value: n }, { label: 'chunk', value: chunk }], 1), [['chunk', chunk]]);
      let count = 1;
      t.emit('count', 11, 'count = 1: the chunk holds one copy of d.', pic([{ label: 'n', value: n }, { label: 'chunk', value: chunk }, { label: 'count', value: count }], 2), [['count', count]]);
      for (;;) {
        const grow = chunk + chunk <= n;
        t.emit('try', 12, grow ? `${S(chunk + chunk)} ≤ ${S(n)}: the doubled chunk still fits.` : `${S(chunk + chunk)} > ${S(n)}: doubling again would overshoot.`, pic([{ label: 'n', value: n }, { label: 'chunk', value: chunk }, { label: 'count', value: count }], 1), [['chunk', chunk], ['count', count]]);
        if (!grow) break;
        chunk += chunk;
        t.emit('dbl', 13, `chunk doubles (one left shift) to ${S(chunk)}.`, pic([{ label: 'n', value: n }, { label: 'chunk', value: chunk }, { label: 'count', value: count }], 1), [['chunk', chunk]]);
        count += count;
        t.emit('dblc', 14, `count doubles to ${S(count)} copies of d.`, pic([{ label: 'n', value: n }, { label: 'chunk', value: chunk }, { label: 'count', value: count }], 2), [['count', count]]);
      }
      n -= chunk;
      t.emit('sub', 16, `Take ${S(count)} copies (${S(chunk)}) away at once: n = ${S(n)}.`, pic([{ label: 'n', value: n }, { label: 'chunk', value: chunk }, { label: 'q', value: q }], 0), [['n', n]]);
      q += count;
      t.emit('add', 17, `q = ${S(q)} after adding ${S(count)}.`, pic([{ label: 'n', value: n }, { label: 'count', value: count }, { label: 'q', value: q }], 2), [['q', q]]);
    }
    const ans = negative ? -q : q;
    t.emit('return', 19, `The leftover ${S(n)} is dropped (truncation toward zero); the answer is ${S(ans === 0 ? 0 : ans)}.`, pic([{ label: 'answer', value: ans }], 0), [['answer', ans]]);
    return ans;
  },
  oracle({ dividend, divisor }) {
    // Ordinary division, truncated toward zero, then clamped to 32 bits.
    const exact = Math.trunc(dividend / divisor);
    return Math.min(INT_MAX, Math.max(INT_MIN, exact));
  },
  format: (o) => S(o === 0 ? 0 : o),
  teaching: {
    statement: 'Divide one 32-bit whole number by another without using multiplication, division or remainder. Drop any fraction (round toward zero), and clamp an answer that does not fit in 32 bits to the nearest 32-bit limit.',
    inputFormat: 'Two whole numbers, dividend and divisor, both in the 32-bit range; the divisor is not 0.',
    outputFormat: 'The quotient, truncated toward zero and clamped to -2147483648 … 2147483647.',
    intuition: 'Division asks how many copies of d fit in n. Instead of removing one copy at a time, remove d · 2ᵏ for the largest k that fits; each such chunk is one binary digit of the quotient.',
    bruteForce: 'Subtract |divisor| from |dividend| until it no longer fits, counting the subtractions. Correct, but O(quotient) passes: 2 billion for 2147483647 / 1.',
    optimal: 'Repeatedly double a copy of d (by adding it to itself) until doubling again would overshoot, subtract that chunk and add its power of two to the quotient. Each pass at least halves what is left, so it finishes in O(log² n) steps.',
    edgeCases: ['-2147483648 / -1 overflows 32 bits and must return 2147483647.', 'Mixed signs give a negative answer that is truncated toward zero: -29 / 6 is -4, not -5.', 'A dividend smaller in size than the divisor gives 0.', 'Divisor 1 or -1: the quotient is the dividend itself (or its negation).'],
    mistakes: ['Rounding toward minus infinity (floor) instead of toward zero for negative answers.', 'Taking |−2147483648| in a 32-bit type, which overflows back to a negative number.', 'Shifting the chunk with << until it overflows and turns negative, which never stops the loop.'],
    hints: ['How many times does d fit in n if you are only allowed to subtract?', 'Instead of subtracting d, could you subtract 2d, 4d, 8d … when they fit?', 'Which input pair has an answer that does not fit in 32 bits?'],
    interview: 'Handle the overflow pair first, split off the sign, work on magnitudes in a wider type (or with negatives), and use doubling to subtract the largest d · 2ᵏ each pass. State the O(log² n) cost and that truncation toward zero falls out naturally.',
  },
  examples: [
    { name: 'Positive with a remainder', raw: { dividend: '45', divisor: '4' }, why: '45 = 32 + 8 + 4 + 1: chunks of 8, 2 and 1 copies give 11; the 1 left over is dropped.' },
    { name: 'Mixed signs', raw: { dividend: '-29', divisor: '6' }, why: '29 / 6 is 4 and a bit; the answer is negative and truncated toward zero: -4.' },
    { name: 'The overflowing pair', raw: { dividend: '-2147483648', divisor: '-1' }, why: 'The true answer 2147483648 does not fit in 32 bits, so it is clamped to 2147483647.' },
    { name: 'Dividend smaller than divisor', raw: { dividend: '5', divisor: '-9' }, why: 'Not even one copy fits, so the answer is 0.' },
  ],
  generate(rand) {
    const roll = randInt(rand, 0, 19);
    if (roll === 0) return { dividend: S(INT_MIN), divisor: '-1' };
    const big = roll < 4;
    const size = big ? randInt(rand, 1000, 10000000) : randInt(rand, 1, 30);
    const divisor = randInt(rand, 0, 1) === 0 ? size : -size;
    const reach = Math.min(INT_MAX, MAX_Q * size);
    const dividend = randInt(rand, -reach, reach);
    return { dividend: S(dividend), divisor: S(divisor) };
  },
};

// ───────────────────────────── 251 · Power set with bit masks ─────────────────────────────

const subsetText = (s: ReadonlyArray<number>): string => `[${s.join(', ')}]`;

/** Any order of subsets is accepted: print them by size, then by values, each subset sorted. */
function formatSubsets(out: ReadonlyArray<ReadonlyArray<number>>): string {
  const rows = out.map((s) => [...s].sort((x, y) => x - y));
  rows.sort((p, q) => {
    if (p.length !== q.length) return p.length - q.length;
    for (let k = 0; k < p.length; k++) if (p[k] !== q[k]) return (p[k] ?? 0) - (q[k] ?? 0);
    return 0;
  });
  return `[${rows.map(subsetText).join(', ')}]`;
}

const psBrute: Approach<NumsIn, number[][]> = {
  key: 'brute',
  name: 'Grow the list of subsets one number at a time',
  idea: 'Start from the empty subset; for each number, copy every subset found so far and add the number to each copy. Same O(n · 2ⁿ) total, but it rebuilds and copies a growing list every round, and subset k cannot be produced on its own.',
  listing: `function solve({ nums }) {
  let out = [[]];
  for (const v of nums) {
    const grown = [];
    for (const s of out) {
      grown.push([...s, v]);
    }
    out = out.concat(grown);
  }
  return out;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    N(1, 'Declares solve, which lists every subset of the numbers.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function; no recursion and no bit tricks in this version.', 'Generating all combinations of a small set.'),
    N(2, 'Starts with one subset: the empty one.', 'Every set has the empty subset, and every other subset grows from it.', 'A list holding a single empty list.', 'Starting from [] would leave nothing to copy and produce no subsets.', 'Seeding an iterative construction.'),
    N(3, 'Takes the numbers one at a time.', 'Each number doubles the subsets: every old one, with and without it.', 'A for...of loop over nums in order.', 'The order of the numbers only changes the order of the subsets.', 'Building a result round by round, one input at a time.'),
    N(4, 'Starts an empty list for this round\'s new subsets.', 'They are kept apart so the loop below does not read its own additions.', 'A fresh array each round.', 'Pushing straight into out while looping over it would never finish.', 'Separating new items from the ones being read.'),
    N(5, 'Visits every subset found before this number.', 'Each of them gets a copy with v added.', 'A for...of loop over out, which is not changed during this loop.', 'An index loop up to the old length would allow pushing into out directly.', 'Extending every existing item by one choice.'),
    N(6, 'Adds a copy of s with v appended.', 's itself must stay as it is, because it is also a subset without v.', 'Spread copies s into a new array and v goes on the end.', 'Pushing v into s would change an existing subset by mistake.', 'Copying before changing shared data.'),
    N(8, 'Joins the new subsets onto the old ones.', 'The list now holds every subset of the numbers seen so far.', 'concat builds a new array of the old ones followed by the new ones.', 'Pushing each new subset into out would avoid the extra array.', 'Doubling a collection each round.'),
    N(10, 'Returns all 2ⁿ subsets.', 'After the last number every combination is in the list.', 'The array of arrays built round by round.', 'Any order of subsets is accepted by the task.', 'The end of an iterative construction.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)', reason: 'There are 2ⁿ subsets of up to n numbers each, and every round copies all the subsets made so far into a new list.' },
  run({ nums }, t) {
    let out: number[][] = [[]];
    const show = (k: number | null) => arrayViz(nums, k === null ? {} : { marks: { v: k }, highlight: [k], settled: Array.from({ length: k }, (_, j) => j) });
    t.emit('init', 2, 'out holds just the empty subset [].', show(null), [['out', out.map(subsetText).join(' ')]]);
    for (const [k, v] of nums.entries()) {
      t.emit('next', 3, `Number ${S(k + 1)} of ${S(nums.length)}: ${S(v)}. Every subset so far gets a copy with it.`, show(k), [['v', v]]);
      const grown: number[][] = [];
      t.emit('grown', 4, `grown starts empty; ${S(out.length)} new subsets will go into it.`, show(k), [['grown', '']]);
      for (const s of out) {
        t.emit('each', 5, `Old subset ${subsetText(s)}.`, show(k), [['s', subsetText(s)]]);
        grown.push([...s, v]);
        t.emit('push', 6, `Copy it with ${S(v)} added: ${subsetText([...s, v])}.`, show(k), [['grown', grown.map(subsetText).join(' ')]]);
      }
      out = out.concat(grown);
      t.emit('concat', 8, `out now holds ${S(out.length)} subsets: ${out.map(subsetText).join(' ')}.`, show(k), [['out', out.map(subsetText).join(' ')]]);
    }
    t.emit('return', 10, `All ${S(out.length)} subsets are listed.`, arrayViz(nums, { settled: nums.map((_, j) => j) }), [['out', out.map(subsetText).join(' ')]]);
    return out;
  },
};

export const powerSetBits: AlgorithmDef<NumsIn, number[][]> = {
  id: 'power-set-bits',
  title: 'Power set with bit masks',
  source: credit(266, 'Power Set Bit Manipulation', 251, 'power-set-bit-manipulation'),
  family: 'bits',
  catalogueIds: ['t0266'],
  fields: [{ name: 'nums', label: 'Distinct numbers', hint: '1 to 4 different whole numbers from -10 to 10, commas between.' }],
  limits: '1–4 distinct numbers, each from -10 to 10. (The original allows 10; four already make 16 subsets.) Any order of subsets is accepted; Odyssey prints them sorted by size, then by values.',
  parse(raw): Parsed<NumsIn> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 4, lo: -10, hi: 10 });
    if (!nums.ok) return nums;
    if (new Set(nums.input).size !== nums.input.length) return err('nums', 'The numbers must all be different.');
    return { ok: true, input: { nums: nums.input } };
  },
  optimalName: 'Count from 0 to 2ⁿ − 1 and read each mask',
  approaches: [psBrute],
  listing: `function solve({ nums }) {
  const n = nums.length;
  const out = [];
  for (let mask = 0; mask < (1 << n); mask++) {
    const subset = [];
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        subset.push(nums[i]);
      }
    }
    out.push(subset);
  }
  return out;
}`,
  syntaxLines: [9, 10, 12, 14],
  notes: [
    N(1, 'Declares solve, which lists every subset using bit masks.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function; two loops replace the recursion of the classic version.', 'Generating all combinations of a small set.'),
    N(2, 'Remembers how many numbers there are.', 'There will be one bit per number, so n bits in every mask.', 'The length of the list, read once.', 'Reading nums.length each time works too; a name makes 1 << n clearer.', 'Naming the size of a bit mask.'),
    N(3, 'Starts the list of subsets, empty.', 'Each mask adds exactly one subset here.', 'An array literal that grows with push.', 'Pre-sizing to 2ⁿ entries is possible but not needed.', 'Collecting results of an enumeration.'),
    N(4, 'Counts mask from 0 up to 2ⁿ − 1.', 'Every n-bit pattern is one subset: bit i says whether nums[i] is in it.', '1 << n is 2ⁿ, so the loop visits each pattern exactly once.', 'Recursion with skip/pick makes the same 2ⁿ decisions with a call stack.', 'Enumerating every subset of a small set (n up to about 20).'),
    N(5, 'Starts the subset for this mask, empty.', 'It is filled from the bits that are set in mask.', 'A fresh array for every mask.', 'Reusing one array would need copying before each push into out.', 'Building one result per enumerated item.'),
    N(6, 'Visits each position i, one per bit of the mask.', 'Bit i decides whether nums[i] belongs to this subset.', 'i runs from 0 to n − 1, matching bits 0 to n − 1.', 'Peeling the lowest set bit with mask & (mask − 1) skips the zero bits.', 'Reading every bit of a mask.'),
    N(7, 'Tests whether bit i of mask is set.', 'A 1 there means nums[i] is picked for this subset.', '1 << i has only bit i set; & keeps it only if mask has it too.', '(mask >> i) & 1 is the same test written the other way round.', 'Checking membership in a bit-mask set.'),
    N(8, 'Adds nums[i] to the subset.', 'Its bit is on, so it belongs to this subset.', 'push appends it, so the subset keeps the list\'s order.', 'Building a string key instead would lose the numbers themselves.', 'Turning a mask back into the items it stands for.'),
    N(11, 'Records the finished subset.', 'Every bit of this mask has been read.', 'push adds the subset array to out.', 'Yielding subsets one at a time (a generator) avoids storing them all.', 'Collecting one result per enumerated mask.'),
    N(13, 'Returns all 2ⁿ subsets.', 'Every mask from 0 to 2ⁿ − 1 has been turned into its subset.', 'The array of arrays, in mask order.', 'Any order of subsets is accepted by the task.', 'The end of a bit-mask enumeration.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)', reason: 'There are 2ⁿ masks and each is read bit by bit across n positions; the answer itself holds 2ⁿ subsets of up to n numbers.' },
  run({ nums }, t) {
    const n = nums.length;
    const w = Math.max(n, 1);
    t.emit('n', 2, `n = ${S(n)} numbers, so each mask has ${S(n)} bit(s) and there are ${S(1 << n)} masks.`, arrayViz(nums), [['n', n]]);
    const out: number[][] = [];
    t.emit('out', 3, 'out starts empty; one subset per mask will be added.', arrayViz(nums), [['out', '']]);
    for (let mask = 0; mask < 1 << n; mask++) {
      t.emit('mask', 4, `mask = ${S(mask)}: its bits choose which numbers go in.`, bitsPic(w, [{ label: 'mask', value: mask }], 0), [['mask', mask]]);
      const subset: number[] = [];
      t.emit('subset', 5, `Start the subset for mask ${S(mask)}, empty.`, bitsPic(w, [{ label: 'mask', value: mask }], 0), [['subset', '[]']]);
      for (let i = 0; i < n; i++) {
        t.emit('bit', 6, `Position i = ${S(i)}, the number ${S(nums[i])}.`, bitsPic(w, [{ label: 'mask', value: mask }, { label: '1 << i', value: 1 << i }], 1), [['i', i]]);
        const on = (mask & (1 << i)) !== 0;
        t.emit('test', 7, on ? `Bit ${S(i)} of mask is 1: ${S(nums[i])} is in.` : `Bit ${S(i)} of mask is 0: ${S(nums[i])} is left out.`, bitsPic(w, [{ label: 'mask', value: mask }, { label: '1 << i', value: 1 << i }, { label: 'mask & (1 << i)', value: mask & (1 << i) }], 2), [['i', i]]);
        if (on) {
          subset.push(nums[i] ?? 0);
          t.emit('push', 8, `subset is now ${subsetText(subset)}.`, bitsPic(w, [{ label: 'mask', value: mask }], 0), [['subset', subsetText(subset)]]);
        }
      }
      out.push(subset);
      t.emit('record', 11, `Mask ${S(mask)} gives the subset ${subsetText(subset)}; ${S(out.length)} recorded.`, bitsPic(w, [{ label: 'mask', value: mask }], 0), [['out', out.map(subsetText).join(' ')]]);
    }
    t.emit('return', 13, `All ${S(out.length)} masks read: every subset is listed.`, arrayViz(nums, { settled: nums.map((_, j) => j) }), [['out', out.map(subsetText).join(' ')]]);
    return out;
  },
  oracle({ nums }) {
    // Recursion: each number is either left out or put in.
    const res: number[][] = [];
    const go = (k: number, cur: number[]): void => {
      if (k === nums.length) {
        res.push(cur);
        return;
      }
      go(k + 1, cur);
      go(k + 1, [...cur, nums[k] ?? 0]);
    };
    go(0, []);
    return res;
  },
  format: formatSubsets,
  teaching: {
    statement: 'Given a list of different whole numbers, return every subset of it (the power set), including the empty subset and the whole list. Build them by treating each number from 0 to 2ⁿ − 1 as a pattern of picks.',
    inputFormat: 'A list of distinct whole numbers.',
    outputFormat: 'All 2ⁿ subsets, in any order. Odyssey prints them by size, then by values.',
    intuition: 'With n numbers, a subset is n yes/no choices — exactly the n bits of a number. Counting from 0 to 2ⁿ − 1 visits every bit pattern once, so it visits every subset once.',
    bruteForce: 'Grow the answer: start with [[]], and for each number copy every subset so far with that number added. Same total work, but it rebuilds the list each round and cannot produce subset k directly.',
    optimal: 'Loop mask from 0 to 2ⁿ − 1; for each mask, take nums[i] for every bit i that is set. O(n · 2ⁿ) time, which is the size of the answer.',
    edgeCases: ['One number: two subsets, [] and [x].', 'Negative numbers and 0 are ordinary members; only their positions matter.', 'mask 0 is the empty subset and mask 2ⁿ − 1 is the whole list.'],
    mistakes: ['Looping mask up to 2ⁿ inclusive, which adds a subset with a bit that has no number.', 'Writing 2 ^ n for 2ⁿ: in most languages ^ is XOR, not a power.', 'Testing mask & 1 << i without brackets in a language where & binds weaker than <<.'],
    hints: ['How many yes/no choices make one subset of n numbers?', 'What does the binary form of 5 say about a 3-number list?', 'Which number stands for "pick nothing" and which for "pick everything"?'],
    interview: 'Point out the one-to-one match between subsets and n-bit masks, write the two loops, and state O(n · 2ⁿ) — optimal because the output itself is that big. Mention it is fine for n up to about 20.',
  },
  examples: [
    { name: 'Three numbers', raw: { nums: '4, 7, 9' }, why: 'Masks 0 to 7 give the 8 subsets; mask 5 = 101 picks 4 and 9.' },
    { name: 'One number', raw: { nums: '-6' }, why: 'Masks 0 and 1: the empty subset and [-6].' },
    { name: 'Four numbers with 0', raw: { nums: '0, -2, 5, 1' }, why: '16 masks give 16 subsets; 0 is an ordinary member.' },
  ],
  generate(rand) {
    return { nums: distinct(rand, randInt(rand, 1, 4), -10, 10).join(', ') };
  },
};

// ───────────────────────────── 252 · XOR of the numbers L to R ─────────────────────────────

interface RangeIn {
  readonly l: number;
  readonly r: number;
}

const MAX_SPAN = 40;
const rangeWidth = (r: number): number => Math.min(31, Math.max(4, (r + 1).toString(2).length));

const xrBrute: Approach<RangeIn, number> = {
  key: 'brute',
  name: 'XOR every number from L to R',
  idea: 'Walk from L to R and fold each number into a running XOR. Correct and simple, but it takes R − L + 1 steps, which is a billion for the widest range.',
  listing: `function solve({ l, r }) {
  let x = 0;
  for (let v = l; v <= r; v++) {
    x ^= v;
  }
  return x;
}`,
  syntaxLines: [5, 7],
  notes: [
    N(1, 'Declares solve, which XORs every whole number from l to r.', 'The playground and the tests call solve with the parsed l and r.', 'The input object is destructured so both ends can be used by name.', 'A plain function keeps the direct idea visible.', 'The first, plainest attempt at a range aggregate.'),
    N(2, 'Starts the running XOR at 0.', '0 ^ v = v, so 0 does not disturb the result.', 'One integer of state.', 'Starting at l and looping from l + 1 also works but splits the first case off.', 'Initialising any XOR fold.'),
    N(3, 'Visits every number from l to r, both ends included.', 'Each of them must be folded into x.', 'v starts at l and stops after r.', 'The prefix formula of the optimal approach skips this loop entirely.', 'Aggregating over an integer range.'),
    N(4, 'Folds v into the running XOR.', 'After the loop x is l ^ (l + 1) ^ ... ^ r.', 'Bit by bit, the result is 1 where exactly one input bit is 1.', 'Only XOR is asked for; a sum would need a different formula.', 'Accumulating a XOR over many values.'),
    N(6, 'Returns the XOR of the whole range.', 'Every number from l to r has been folded in.', 'A single 32-bit integer handed back to the caller.', 'No further work is needed once the loop ends.', 'The end of a fold over a range.'),
  ],
  complexity: { time: 'O(R − L + 1)', space: 'O(1)', reason: 'One XOR per number in the range, so the time grows with its length; only one integer of state is kept.' },
  run({ l, r }, t) {
    const w = rangeWidth(r);
    let x = 0;
    t.emit('init', 2, 'x starts at 0, the neutral value for XOR.', bitsPic(w, [{ label: 'x', value: 0 }], 0), [['x', 0]]);
    for (let v = l; v <= r; v++) {
      t.emit('next', 3, `v = ${S(v)}, number ${S(v - l + 1)} of ${S(r - l + 1)}.`, bitsPic(w, [{ label: 'x', value: x }, { label: 'v', value: v }], 1), [['v', v]]);
      const before = x;
      x ^= v;
      t.emit('xor', 4, `Fold it in: x = ${S(before)} ^ ${S(v)} = ${S(x)}.`, bitsPic(w, [{ label: 'before', value: before }, { label: 'v', value: v }, { label: 'x', value: x }], 2), [['x', x]]);
    }
    t.emit('return', 6, `The XOR of ${S(l)} to ${S(r)} is ${S(x)}.`, bitsPic(w, [{ label: 'x', value: x }], 0), [['x', x]]);
    return x;
  },
};

export const xorRange: AlgorithmDef<RangeIn, number> = {
  id: 'xor-range',
  title: 'XOR of the numbers from L to R',
  source: credit(710, 'XOR of numbers in a given range', 252, 'xor-of-numbers-in-a-given-range'),
  family: 'bits',
  catalogueIds: ['t0710'],
  fields: [
    { name: 'l', label: 'L', hint: 'The first number of the range, 1 to 1000000000.' },
    { name: 'r', label: 'R', hint: `The last number, at least L and at most L + ${S(MAX_SPAN)}.` },
  ],
  limits: `1 ≤ L ≤ R ≤ 1000000000, and Odyssey keeps R − L ≤ ${S(MAX_SPAN)} so the one-by-one brute force stays short. (The original allows any range up to 10⁹.)`,
  parse(raw): Parsed<RangeIn> {
    const l = intValue(raw['l'], 'l', 1, 1000000000);
    if (!l.ok) return l;
    const r = intValue(raw['r'], 'r', 1, 1000000000);
    if (!r.ok) return r;
    if (r.input < l.input) return err('r', `R (${S(r.input)}) must be at least L (${S(l.input)}).`);
    if (r.input - l.input > MAX_SPAN) return err('r', `The range holds ${S(r.input - l.input + 1)} numbers; Odyssey allows at most ${S(MAX_SPAN + 1)} so the brute force stays short.`);
    return { ok: true, input: { l: l.input, r: r.input } };
  },
  optimalName: 'Prefix XOR from the n % 4 pattern',
  approaches: [xrBrute],
  listing: `function solve({ l, r }) {
  function upTo(n) {
    const m = n % 4;
    if (m === 0) {
      return n;
    }
    if (m === 1) {
      return 1;
    }
    if (m === 2) {
      return n + 1;
    }
    return 0;
  }
  return upTo(l - 1) ^ upTo(r);
}`,
  syntaxLines: [6, 9, 12, 14, 16],
  notes: [
    N(1, 'Declares solve, which XORs every number from l to r in constant time.', 'The playground and the tests call solve with the parsed l and r.', 'The input object is destructured so both ends can be used by name.', 'A helper inside solve keeps the prefix formula next to its one use.', 'Range questions answered with prefix values.'),
    N(2, 'Defines upTo(n): the XOR of every number from 1 to n.', 'XOR of l..r equals upTo(r) with upTo(l − 1) cancelled out.', 'A nested function returning one of four simple values.', 'A loop from 1 to n would be correct but as slow as the brute force.', 'Prefix aggregates, like prefix sums but for XOR.'),
    N(3, 'Takes n modulo 4.', 'The prefix XOR 1 ^ 2 ^ ... ^ n repeats a pattern every four numbers.', 'The remainder 0, 1, 2 or 3 picks the case below (n & 3 gives the same).', 'Working out the pattern bit by bit is possible but much longer.', 'Spotting a periodic pattern in a running result.'),
    N(4, 'Handles n a multiple of 4.', 'Then the XOR of 1..n is n itself.', 'Each block 4k, 4k+1, 4k+2, 4k+3 XORs to 0, leaving the last number.', 'A lookup table [n, 1, n + 1, 0] indexed by m is the compact version.', 'Case analysis on a remainder.'),
    N(5, 'Returns n for this case.', 'Everything before n cancelled in blocks of four.', 'The value n is handed back unchanged.', 'No loop is needed: the pattern is proved once.', 'Returning a closed-form answer.'),
    N(7, 'Handles n one past a multiple of 4.', 'Then the XOR of 1..n is 1.', 'The previous answer n − 1 XOR n differ only in the lowest bit.', 'The lookup-table version covers this case in the same line.', 'Case analysis on a remainder.'),
    N(8, 'Returns 1 for this case.', '(n − 1) ^ n is 1 when n − 1 is a multiple of 4.', 'A literal 1, the same for every such n.', 'Computing (n − 1) ^ n would give the same value.', 'Returning a closed-form answer.'),
    N(10, 'Handles n two past a multiple of 4.', 'Then the XOR of 1..n is n + 1.', 'The previous answer 1 XOR n (an even number) sets the lowest bit of n.', 'Writing n | 1 says the same thing in bits.', 'Case analysis on a remainder.'),
    N(11, 'Returns n + 1 for this case.', '1 ^ n with n even is n + 1.', 'Plain addition, safe because n is at most 10⁹.', 'n ^ 1 is the bitwise way to write it.', 'Returning a closed-form answer.'),
    N(13, 'Returns 0 when n is three past a multiple of 4.', 'The block 4k .. 4k + 3 has just closed, and it XORs to 0.', 'A literal 0 is the only case left.', 'An explicit if (m === 3) would add a line without changing anything.', 'The last case of a remainder table.'),
    N(15, 'Cancels the prefix before l out of the prefix up to r.', 'upTo(r) = upTo(l − 1) ^ (l ^ ... ^ r), and XOR undoes itself.', 'Two calls and one XOR; upTo(0) is 0 because 0 % 4 is 0.', 'Subtraction is how prefix sums cancel; for XOR the inverse is XOR itself.', 'Turning two prefix answers into a range answer.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two remainder checks and one XOR, whatever the size of the range; no memory grows with the input.' },
  run({ l, r }, t) {
    const w = rangeWidth(r);
    const upTo = (n: number, who: string): number => {
      t.emit('call', 2, `upTo(${S(n)}): the XOR of every number from 1 to ${S(n)} (${who}).`, bitsPic(w, [{ label: 'n', value: n }], 0), [['n', n]]);
      const m = n % 4;
      t.emit('mod', 3, `Remainder: ${S(n)} % 4 = ${S(m)}.`, bitsPic(w, [{ label: 'n', value: n }, { label: 'n % 4', value: m }], 1), [['m', m]]);
      t.emit('c0', 4, m === 0 ? `${S(n)} is a multiple of 4.` : `${S(n)} is not a multiple of 4.`, bitsPic(w, [{ label: 'n', value: n }, { label: 'n % 4', value: m }], 1), [['m', m]]);
      if (m === 0) {
        t.emit('r0', 5, `Blocks of four cancel, so upTo(${S(n)}) = ${S(n)}.`, bitsPic(w, [{ label: 'n', value: n }, { label: 'upTo(n)', value: n }], 1), [['upTo', n]]);
        return n;
      }
      t.emit('c1', 7, m === 1 ? `${S(n)} is one past a multiple of 4.` : `${S(n)} is not one past a multiple of 4.`, bitsPic(w, [{ label: 'n', value: n }, { label: 'n % 4', value: m }], 1), [['m', m]]);
      if (m === 1) {
        t.emit('r1', 8, `upTo(${S(n)}) = 1.`, bitsPic(w, [{ label: 'n', value: n }, { label: 'upTo(n)', value: 1 }], 1), [['upTo', 1]]);
        return 1;
      }
      t.emit('c2', 10, m === 2 ? `${S(n)} is two past a multiple of 4.` : `${S(n)} is three past a multiple of 4.`, bitsPic(w, [{ label: 'n', value: n }, { label: 'n % 4', value: m }], 1), [['m', m]]);
      if (m === 2) {
        t.emit('r2', 11, `upTo(${S(n)}) = ${S(n)} + 1 = ${S(n + 1)}.`, bitsPic(w, [{ label: 'n', value: n }, { label: 'upTo(n)', value: n + 1 }], 1), [['upTo', n + 1]]);
        return n + 1;
      }
      t.emit('r3', 13, `A block of four just closed, so upTo(${S(n)}) = 0.`, bitsPic(w, [{ label: 'n', value: n }, { label: 'upTo(n)', value: 0 }], 1), [['upTo', 0]]);
      return 0;
    };
    const a = upTo(l - 1, 'everything before L');
    const b = upTo(r, 'everything up to R');
    const x = a ^ b;
    t.emit('return', 15, `upTo(${S(l - 1)}) ^ upTo(${S(r)}) = ${S(a)} ^ ${S(b)} = ${S(x)}: the numbers below L cancel out.`, bitsPic(w, [{ label: 'upTo(L-1)', value: a }, { label: 'upTo(R)', value: b }, { label: 'answer', value: x }], 2), [['answer', x]]);
    return x;
  },
  oracle({ l, r }) {
    // Bit by bit: bit b of the answer is the parity of how many numbers in l..r have bit b set.
    const setUpTo = (n: number, b: number): number => {
      // How many of 0..n have bit b set.
      const period = 2 ** (b + 1);
      const half = 2 ** b;
      return Math.floor((n + 1) / period) * half + Math.max(0, ((n + 1) % period) - half);
    };
    let ans = 0;
    for (let b = 0; b < 31; b++) {
      if ((setUpTo(r, b) - setUpTo(l - 1, b)) % 2 === 1) ans += 2 ** b;
    }
    return ans;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given two whole numbers L ≤ R, return L ^ (L + 1) ^ ... ^ R, the XOR of every whole number from L to R inclusive, without walking the whole range.',
    inputFormat: 'Two whole numbers L and R with 1 ≤ L ≤ R.',
    outputFormat: 'The XOR of all numbers from L to R as one whole number.',
    intuition: 'Like prefix sums: XOR(L..R) = XOR(1..R) ^ XOR(1..L−1), because the shared part cancels. And XOR(1..n) follows a four-step pattern: n, 1, n + 1, 0 for n % 4 = 0, 1, 2, 3.',
    bruteForce: 'Fold every number from L to R into a running XOR: O(R − L + 1) time, which is up to a billion steps.',
    optimal: 'Compute the prefix XOR up to R and up to L − 1 with the n % 4 pattern and XOR them together. O(1) time and memory.',
    edgeCases: ['L = 1: the prefix before L is upTo(0) = 0, so the answer is just upTo(R).', 'L = R: the answer is that single number.', 'Large L and R near 10⁹: the formula never loops, and the values still fit in 32 bits.'],
    mistakes: ['Using upTo(L) instead of upTo(L − 1), which wrongly cancels L itself.', 'Subtracting the prefixes as with sums instead of XOR-ing them.', 'Mixing up the order of the pattern (n, 1, n + 1, 0) for remainders 0 to 3.'],
    hints: ['How do prefix sums answer a range-sum question? Is there an XOR version?', 'Write out 1 ^ 2 ^ ... ^ n for n = 1 to 8. What repeats?', 'What is 4k ^ (4k + 1) ^ (4k + 2) ^ (4k + 3)?'],
    interview: 'Derive the four-case pattern for XOR(1..n) (blocks of four cancel), then use the prefix trick upTo(R) ^ upTo(L − 1). State O(1), and check L = 1 and L = R.',
  },
  examples: [
    { name: 'A short range', raw: { l: '6', r: '9' }, why: 'upTo(5) = 1 (remainder 1) and upTo(9) = 1 cancel, so 6 ^ 7 ^ 8 ^ 9 = 0.' },
    { name: 'Starting at 1', raw: { l: '1', r: '6' }, why: 'upTo(0) = 0 (remainder 0) and upTo(6) = 7 (remainder 2).' },
    { name: 'One number', raw: { l: '11', r: '11' }, why: 'upTo(10) = 11 and upTo(11) = 0 (remainder 3): the answer is 11 itself.' },
    { name: 'Near a billion', raw: { l: '999999990', r: '1000000000' }, why: 'The formula takes the same few steps however large the numbers are.' },
  ],
  generate(rand) {
    const big = randInt(rand, 0, 3) === 0;
    const l = big ? randInt(rand, 1, 1000000000 - MAX_SPAN) : randInt(rand, 1, 60);
    const span = randInt(rand, 0, randInt(rand, 0, 1) === 0 ? 5 : MAX_SPAN);
    return { l: S(l), r: S(l + span) };
  },
};
