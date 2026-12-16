import { err, intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { hashViz } from './basics/kit.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let candidate = nums[0];
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    if (count === 0) {
      candidate = nums[i];
    }
    if (nums[i] === candidate) {
      count++;
    } else {
      count--;
    }
  }
  return candidate;
}`;

const S = String;
const fnNote = N(1, 'Declares solve, which returns the value filling more than half the list.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured; nums is only read, never changed.', 'Returning the index of a majority copy is a variant some tasks ask for.', 'Voting and "dominant item" questions.');

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Count every value by rescanning',
  idea: 'For each position, count how often its value appears by scanning the whole list; the first value counted more than n / 2 times is the answer. Uses no extra memory, but each count is a full scan, so it is O(n²).',
  listing: `function solve({ nums }) {
  const n = nums.length;
  let answer = nums[0];
  for (let i = 0; i < n; i++) {
    let count = 0;
    for (let j = 0; j < n; j++) {
      if (nums[j] === nums[i]) {
        count++;
      }
    }
    if (count * 2 > n) {
      answer = nums[i];
      break;
    }
  }
  return answer;
}`,
  syntaxLines: [9, 10, 14, 15, 17],
  notes: [
    fnNote,
    N(2, 'Names the length of the list n.', 'The majority test compares a count with half of n.', 'A constant read once from nums.length.', 'Writing nums.length in both places works but reads worse.', 'Whenever a size is used more than once.'),
    N(3, 'Gives answer a starting value before the search.', 'The variable must exist after the loop; the search always overwrites it.', 'nums[0] is a real value from the list, never undefined.', 'Returning straight from the loop would avoid the variable.', 'Holding a result that a loop fills in.'),
    N(4, 'Picks each position i whose value will be counted.', 'Any position might hold the majority value.', 'i runs from 0 up to the last index, unless the break stops it.', 'Counting only distinct values would skip repeats but needs memory.', 'Trying every candidate answer in turn.'),
    N(5, 'Starts the count for the value at i at zero.', 'Each candidate gets a fresh tally.', 'A plain counter, reset for every i.', 'A map of counts avoids recounting (the better approach).', 'Tallying one value at a time.'),
    N(6, 'Scans the whole list to count copies of nums[i].', 'Copies can be anywhere because the list is in no order.', 'j runs over all n positions.', 'Sorting first would put copies together, at O(n log n).', 'Counting occurrences by linear scan.'),
    N(7, 'Checks whether position j holds the same value.', 'Only matching values add to the tally.', 'Strict equality between two whole numbers.', 'Nothing simpler tests whether two numbers are equal.', 'Matching items against a target value.'),
    N(8, 'Adds one to the tally for nums[i].', 'Another copy of the candidate was found.', 'count grows by one per matching position.', 'Nothing simpler records one more match.', 'Counting the items that pass a test.'),
    N(11, 'Checks whether the tally is more than half of n.', 'That is exactly what makes a value the majority.', 'count * 2 > n avoids fractions when n is odd.', 'count > Math.floor(n / 2) is the same test written differently.', 'Threshold checks on a count.'),
    N(12, 'Records the majority value as the answer.', 'It passed the more-than-half test, and only one value can.', 'A plain assignment from nums[i].', 'Returning here directly would skip the variable.', 'Saving the result of a successful search.'),
    N(13, 'Stops trying further candidates.', 'Only one value can fill more than half the list.', 'break leaves the outer loop and goes to the return.', 'Continuing would only recount values already ruled in or out.', 'Early exit once a search succeeds.'),
    N(16, 'Returns the majority value.', 'The search found the value counted more than n / 2 times.', 'A single number, set by line 12.', 'Returning -1 would signal "no majority" in a variant without the promise.', 'The end of a count-each-candidate search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each candidate is counted with a full scan of n values; only a few counters are stored.' },
  run({ nums }, t) {
    const n = nums.length;
    t.emit('n', 2, `n = ${S(n)}: the majority must appear more than ${S(n / 2)} times.`, arrayViz(nums), [['n', n]]);
    let answer = nums[0] ?? 0;
    t.emit('answer', 3, `answer starts as ${S(answer)} until the search sets it.`, arrayViz(nums), [['answer', answer]]);
    for (let i = 0; i < n; i++) {
      t.emit('candidate', 4, `Candidate: ${S(nums[i])} at position ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i]]);
      let count = 0;
      t.emit('reset', 5, `Count copies of ${S(nums[i])}, starting from 0.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['count', 0]]);
      const matches: number[] = [];
      for (let j = 0; j < n; j++) {
        t.emit('scan', 6, `j = ${S(j)}: look at ${S(nums[j])}.`, arrayViz(nums, { marks: { i, j }, highlight: [j], settled: [...matches] }), [['j', j], ['count', count]]);
        const same = nums[j] === nums[i];
        t.emit('compare', 7, same ? `${S(nums[j])} matches the candidate.` : `${S(nums[j])} is a different value.`, arrayViz(nums, { marks: { i, j }, highlight: [j], settled: [...matches] }), [['j', j]]);
        if (same) {
          count++;
          matches.push(j);
          t.emit('count', 8, `count = ${S(count)} copies so far.`, arrayViz(nums, { marks: { i, j }, settled: [...matches] }), [['count', count]]);
        }
      }
      const major = count * 2 > n;
      t.emit('test', 11, major ? `${S(count)} copies is more than half of ${S(n)}.` : `${S(count)} copies is not more than half of ${S(n)}.`, arrayViz(nums, { marks: { i }, settled: [...matches] }), [['count', count]]);
      if (major) {
        answer = nums[i] ?? 0;
        t.emit('set', 12, `answer = ${S(answer)}, the majority value.`, arrayViz(nums, { marks: { i }, settled: [...matches] }), [['answer', answer]]);
        t.emit('stop', 13, 'Stop: no other value can also fill over half.', arrayViz(nums, { settled: [...matches] }), [['answer', answer]]);
        break;
      }
    }
    t.emit('return', 16, `The majority value is ${S(answer)}.`, arrayViz(nums, { settled: nums.map((_, k) => k) }), [['answer', answer]]);
    return answer;
  },
};

const better: Approach<In, number> = {
  key: 'better',
  name: 'Count every value in a map',
  idea: 'One pass builds a map from each value to how many times it appears; a walk over the map picks the value counted more than n / 2 times. That is O(n) time, but the map can hold every distinct value, which voting avoids.',
  listing: `function solve({ nums }) {
  const count = new Map();
  for (let i = 0; i < nums.length; i++) {
    count.set(nums[i], (count.get(nums[i]) || 0) + 1);
  }
  let answer = nums[0];
  for (const [value, c] of count) {
    if (c * 2 > nums.length) {
      answer = value;
    }
  }
  return answer;
}`,
  syntaxLines: [5, 10, 11, 13],
  notes: [
    fnNote,
    N(2, 'Creates count, a map from each value to its tally.', 'Looking up and bumping a tally is constant time in a map.', 'new Map() starts empty; get reads a tally, set writes it.', 'Rescanning the list for every value (the brute approach) costs O(n²).', 'Frequency counting over a list.'),
    N(3, 'Reads every value of the list once.', 'Every copy must be added to its value\'s tally.', 'i runs from 0 up to the last index.', 'A for...of loop over nums reads the same values.', 'Building a frequency table in one pass.'),
    N(4, 'Adds one to the tally of nums[i].', 'Another copy of this value was found.', 'get returns undefined for a new value, so || 0 starts it at zero.', 'The ?? operator works the same here, since tallies are never 0.', 'Incrementing a counter stored in a map.'),
    N(6, 'Gives answer a starting value before the walk.', 'The variable must exist after the loop; the walk always overwrites it.', 'nums[0] is a real value from the list, never undefined.', 'Returning from inside the loop would avoid the variable.', 'Holding a result that a loop fills in.'),
    N(7, 'Walks every value and its tally in the map.', 'One of them is counted more than n / 2 times.', 'A Map iterates its entries in the order they were first added.', 'Tracking the largest tally while counting would skip this walk.', 'Reading results out of a frequency table.'),
    N(8, 'Checks whether this tally is more than half of n.', 'That is exactly what makes a value the majority.', 'c * 2 > nums.length avoids fractions when n is odd.', 'c > Math.floor(nums.length / 2) is the same test.', 'Threshold checks on a count.'),
    N(9, 'Records this value as the answer.', 'It passed the more-than-half test, and only one value can.', 'A plain assignment from the map entry.', 'Returning here directly would also be correct.', 'Saving the result of a successful search.'),
    N(12, 'Returns the majority value.', 'The walk found the value whose tally is over n / 2.', 'A single number, set by line 9.', 'Returning -1 would signal "no majority" in a variant without the promise.', 'The end of a count-then-pick search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to count and one walk over the map, but the map can hold up to n distinct values.' },
  run({ nums }, t) {
    const count = new Map<number, number>();
    t.emit('map', 2, 'count starts empty: no value tallied yet.', hashViz(nums, count, null, null), [['count', '{}']]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 3, `i = ${S(i)}: the value here is ${S(x)}.`, hashViz(nums, count, i, null), [['i', i]]);
      const had = count.has(x);
      count.set(x, (count.get(x) ?? 0) + 1);
      t.emit('tally', 4, had ? `Tally of ${S(x)} rises to ${S(count.get(x))}.` : `${S(x)} is new: its tally starts at 1.`, hashViz(nums, count, i, S(x), had), [['i', i], [S(x), count.get(x)]]);
    }
    let answer = nums[0] ?? 0;
    t.emit('answer', 6, `answer starts as ${S(answer)} until the walk sets it.`, hashViz(nums, count, null, null), [['answer', answer]]);
    for (const [value, c] of count) {
      t.emit('entry', 7, `Entry: ${S(value)} appears ${S(c)} time(s).`, hashViz(nums, count, null, S(value)), [['value', value], ['c', c]]);
      const major = c * 2 > nums.length;
      t.emit('test', 8, major ? `${S(c)} is more than half of ${S(nums.length)}.` : `${S(c)} is not more than half of ${S(nums.length)}.`, hashViz(nums, count, null, S(value), major), [['c', c]]);
      if (major) {
        answer = value;
        t.emit('set', 9, `answer = ${S(answer)}, the majority value.`, hashViz(nums, count, null, S(value), true), [['answer', answer]]);
      }
    }
    t.emit('return', 12, `The majority value is ${S(answer)}.`, hashViz(nums, count, null, S(answer), true), [['answer', answer]]);
    return answer;
  },
};

export const majorityElement: AlgorithmDef<In, number> = {
  id: 'majority-element',
  title: 'Majority element (more than half)',
  source: tufCredit(83, 'Majority Element-I', 102, [tufPage('majority-element-i', 'Majority Element-I'), leetcode('majority-element', 169, 'Majority Element')]),
  family: 'array',
  catalogueIds: ['t0083'],
  optimalName: 'Boyer–Moore voting',
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers; one value must fill more than half the list. Up to 16.' }],
  limits: '1–16 numbers from -99 to 99, one of which appears more than n/2 times.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    const counts = new Map<number, number>();
    for (const v of nums.input) counts.set(v, (counts.get(v) ?? 0) + 1);
    const top = Math.max(...counts.values());
    if (top * 2 <= nums.input.length) {
      return err('nums', `No value appears more than ${String(Math.floor(nums.input.length / 2))} times (the most frequent appears ${String(top)}). This method assumes a majority exists and would return a wrong answer without one, so it is not run.`);
    }
    return { ok: true, input: { nums: nums.input } };
  },
  run({ nums }, t) {
    let candidate = nums[0] ?? 0;
    let count = 0;
    t.emit('candidate', 2, `candidate starts as ${String(candidate)}; it will be replaced the moment count is 0.`, arrayViz(nums), [['candidate', candidate]]);
    t.emit('count', 3, 'count = 0: the candidate has no votes yet.', arrayViz(nums), [['candidate', candidate], ['count', count]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      const v = (): Array<[string, unknown]> => [['i', i], ['candidate', candidate], ['count', count]];
      t.emit('visit', 4, `i = ${String(i)}: the vote is ${String(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: Array.from({ length: i }, (_, k) => k) }), v());
      t.emit('empty?', 5, count === 0 ? 'count is 0: every earlier vote has been cancelled out, so start over with this value.' : `count is ${String(count)}: ${String(candidate)} is still ahead.`, arrayViz(nums, { marks: { i }, highlight: [i] }), v());
      if (count === 0) {
        candidate = x;
        t.emit('pick', 6, `candidate = ${String(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), v());
      }
      t.emit('match?', 8, x === candidate ? `${String(x)} matches the candidate: a vote for it.` : `${String(x)} differs from the candidate ${String(candidate)}: the two votes cancel.`, arrayViz(nums, { marks: { i }, highlight: [i] }), v());
      if (x === candidate) {
        count++;
        t.emit('vote', 9, `count rises to ${String(count)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), v());
      } else {
        count--;
        t.emit('cancel', 11, `count falls to ${String(count)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), v());
      }
    }
    t.emit('done', 14, `${String(candidate)} survives with count ${String(count)}. A value filling more than half the list cannot be cancelled out entirely, so it is the majority.`, arrayViz(nums, { settled: nums.map((_, k) => k) }), [['candidate', candidate], ['count', count]]);
    return candidate;
  },
  oracle({ nums }) {
    for (const v of nums) if (nums.filter((x) => x === v).length * 2 > nums.length) return v;
    return Number.NaN;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [7, 10, 12, 13, 15],
  notes: [
    { line: 1, what: 'Declares the function; the input is promised to have a majority value.', why: 'The method only finds the majority; it does not prove one exists.', how: 'Odyssey refuses inputs without one rather than show a wrong answer.', choice: 'If the promise may fail, add a second pass that counts the candidate.', when: 'Voting, leader election, "dominant item" questions.' },
    { line: 2, what: 'Sets an initial candidate.', why: 'A variable must exist before the loop; line 6 replaces it at i = 0 anyway.', how: 'Any value works because count starts at 0.', choice: '`nums[0]` is a real value, which keeps types simple in typed languages.', when: 'Initialising state that the first iteration overwrites.' },
    { line: 3, what: 'Starts the vote count at 0.', why: 'count is the candidate\'s lead over all the values it has been paired against.', how: 'Grows on a match, shrinks on a mismatch.', choice: 'One counter instead of a frequency map (O(n) memory).', when: 'Boyer–Moore voting.' },
    { line: 4, what: 'Reads each vote once.', why: 'Every value must either support or cancel the candidate.', how: 'n iterations, constant work each.', choice: 'One pass; a frequency map is also one pass but needs memory per distinct value.', when: 'Streaming data you can see only once.' },
    { line: 5, what: 'Checks whether the candidate has lost its lead.', why: 'At count 0, the prefix so far has no majority, so it can be thrown away.', how: 'The majority of the whole still holds a majority in the remaining suffix.', choice: 'This is the key insight; it is why a wrong early candidate does no harm.', when: 'Resetting a greedy choice once its evidence is exhausted.' },
    { line: 6, what: 'Adopts the current value as the candidate.', why: 'With nothing ahead, this value is as good a guess as any.', how: 'Assignment; the following lines then count its own vote.', choice: 'Adopting before counting keeps one code path for the vote.', when: 'Restarting a greedy guess.' },
    { line: 8, what: 'Compares this value with the candidate.', why: 'A match is a vote for it, a mismatch cancels one vote.', how: 'Strict equality.', choice: 'Pairing off different values is what makes the method correct: the majority outnumbers all others combined.', when: 'Pair-cancellation arguments.' },
    { line: 9, what: 'Adds a vote for the candidate.', why: 'The candidate gained support.', how: 'count grows by one.', choice: 'No need to remember which values voted.', when: 'Tallying support.' },
    { line: 11, what: 'Cancels one of the candidate\'s votes.', why: 'This value and one supporter of the candidate eliminate each other.', how: 'Decrement; count never goes below 0 because line 5 resets first.', choice: 'Cancelling rather than counting every value is what keeps memory O(1).', when: 'Tallying opposition.' },
    { line: 14, what: 'Returns the surviving candidate.', why: 'The majority cannot be fully cancelled, so it must be the survivor.', how: 'A single value, the survivor.', choice: 'Verify with a second counting pass if a majority is not guaranteed.', when: 'End of a voting scan.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with two variables — no map of counts.' },
  teaching: {
    statement: 'A list of whole numbers contains one value that appears more than half the time. Return that value.',
    inputFormat: 'A non-empty list of whole numbers with a value occurring more than n/2 times.',
    outputFormat: 'The value that fills more than half the list.',
    intuition: 'Pair each majority value with a different value and remove the pair. Because the majority is more than half, some of it is always left over.',
    bruteForce: 'Count each value by scanning the list: O(n²). Or a frequency map: O(n) time, O(n) memory.',
    optimal: 'Boyer–Moore voting: a candidate and a count, one pass, O(1) memory.',
    edgeCases: ['One element → that element.', 'The majority appears only after the first half → the candidate changes before it settles.', 'Exactly n/2 copies is not a majority (refused here).'],
    mistakes: ['Thinking the candidate is valid without a majority guarantee.', 'Forgetting to count the vote of a newly adopted candidate.'],
    hints: ['What happens if you cross out two different values from the list?', 'Can the majority value be crossed out entirely?'],
    interview: 'Explain the pairing argument, then add: "If a majority is not guaranteed, I verify with a second pass."',
  },
  examples: [
    { name: 'Majority wins late', raw: { nums: '7, 7, 4, 4, 4, 7, 7, 7' }, why: 'The candidate switches to 4 and back to 7.' },
    { name: 'Single value', raw: { nums: '5' }, why: 'Trivial majority.' },
    { name: 'Majority at the back', raw: { nums: '1, 3, 3, 3' }, why: 'count reaches 0 at i = 1, and 3 is adopted.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 15);
    const major = randInt(rand, -9, 9);
    const k = randInt(rand, Math.floor(n / 2) + 1, n);
    const vals = [...Array<number>(k).fill(major), ...Array.from({ length: n - k }, () => randInt(rand, -9, 9))];
    for (let x = vals.length - 1; x > 0; x--) {
      const j = randInt(rand, 0, x);
      [vals[x], vals[j]] = [vals[j] ?? 0, vals[x] ?? 0];
    }
    return { nums: vals.join(', ') };
  },
};
