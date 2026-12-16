import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

type Out = number[][];

const listing = `function solve({ nums }) {
  const a = [...nums].sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i < a.length - 2; i++) {
    if (i > 0 && a[i] === a[i - 1]) continue;
    let lo = i + 1;
    let hi = a.length - 1;
    while (lo < hi) {
      const sum = a[i] + a[lo] + a[hi];
      if (sum < 0) {
        lo++;
      } else if (sum > 0) {
        hi--;
      } else {
        out.push([a[i], a[lo], a[hi]]);
        lo++;
        hi--;
        while (lo < hi && a[lo] === a[lo - 1]) lo++;
      }
    }
  }
  return out;
}`;

const S = String;
const tripText = (x: ReadonlyArray<number>): string => `[${x.join(', ')}]`;
/** Shown in the order found, while tracing. */
const listText = (o: Out): string => (o.length === 0 ? 'none' : o.map(tripText).join(' '));
/** Any order of triplets is accepted, so the printed answer lists them sorted. */
function fmtTriplets(o: Out): string {
  const cmp = (x: number[], y: number[]) => (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0) || (x[2] ?? 0) - (y[2] ?? 0);
  return listText(o.map((x) => [...x]).sort(cmp));
}

const brute: Approach<In, Out> = {
  key: 'brute',
  name: 'Try every three positions',
  idea: 'Three nested loops try every set of three different positions; a triplet that sums to zero is sorted and recorded once, using a set of text keys to drop repeats. Easy to trust, but O(n³).',
  listing: `function solve({ nums }) {
  const seen = new Set();
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      for (let k = j + 1; k < nums.length; k++) {
        if (nums[i] + nums[j] + nums[k] === 0) {
          const tri = [nums[i], nums[j], nums[k]].sort((x, y) => x - y);
          const key = tri.join(',');
          if (!seen.has(key)) {
            seen.add(key);
            out.push(tri);
          }
        }
      }
    }
  }
  return out;
}`,
  syntaxLines: [13, 14, 15, 16, 17, 19],
  notes: [
    N(1, 'Declares solve, which lists every distinct triplet of values summing to zero.', 'The playground and the tests call solve with the list of numbers.', 'The input object is destructured so the list can be used by name.', 'Returning values, not positions, matches what the task asks for.', 'k-sum problems in general.'),
    N(2, 'Starts an empty set of triplets already recorded.', 'The same three values can come from different positions; each must be listed once.', 'A Set of text keys such as "-1,0,1" answers "seen before?" in one step.', 'Sorting the input and skipping repeats avoids the set (the optimal approach).', 'Removing duplicate results.'),
    N(3, 'Starts the result list empty.', 'There can be several triplets, or none.', 'An array that grows by one triplet at a time.', 'Nothing simpler collects a variable number of results.', 'Collecting results as they are found.'),
    N(4, 'Chooses the first position i.', 'Every group of three positions has a smallest one; i runs over all of them.', 'i runs from 0 to the last index.', 'Nothing simpler tries every first position.', 'Enumerating combinations with nested loops.'),
    N(5, 'Chooses the second position j, after i.', 'Starting after i means each group of positions is tried once, in increasing order.', 'j runs from i + 1 to the last index.', 'Starting at 0 would try the same group several times.', 'Enumerating combinations with nested loops.'),
    N(6, 'Chooses the third position k, after j.', 'This completes one group of three different positions.', 'k runs from j + 1 to the last index.', 'A set lookup can replace this loop (the better approach).', 'Enumerating combinations with nested loops.'),
    N(7, 'Checks whether the three values add up to zero.', 'Only matching groups are recorded.', 'Two additions and one comparison with 0.', 'Values here are small; in Java or C++ watch for overflow with large inputs.', 'Testing a candidate against the goal.'),
    N(8, 'Sorts the three matching values into ascending order.', 'Groups with the same values in a different order must look identical.', 'A numeric comparator; the default sort would compare as text.', 'Sorting the whole input once makes every triplet come out sorted already.', 'Putting results into a canonical form.'),
    N(9, 'Turns the sorted triplet into a text key.', 'Two arrays with equal values are different objects; their keys are equal text.', "join(',') writes the three values with commas between.", 'JSON.stringify works too but is longer.', 'Hashing a small tuple.'),
    N(10, 'Checks whether this triplet was recorded before.', 'Only a new combination of values may be added to the answer.', 'One set lookup on the key.', 'Nothing simpler drops repeats once they have been generated.', 'Removing duplicates as results arrive.'),
    N(11, 'Remembers the key as recorded.', 'A later group with the same values will be skipped.', 'Adds the key to the seen set.', 'Nothing simpler keeps the memory of what was recorded.', 'Removing duplicates as results arrive.'),
    N(12, 'Adds the triplet to the answer.', 'It sums to zero and has not been listed before.', 'Pushes the sorted three-value array.', 'Nothing simpler adds a new result.', 'Collecting results as they are found.'),
    N(18, 'Returns every distinct triplet found.', 'All groups of three positions have been tried.', 'A plain return of the result list.', 'The order of the list does not matter for this task.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(k)', reason: 'Three nested loops try about n³ / 6 groups; the set and the answer hold the k distinct triplets.' },
  run({ nums }, t) {
    const seen = new Set<string>();
    const out: Out = [];
    const pic = (marks: Record<string, number>, hl: number[] = []) => arrayViz(nums, { marks, highlight: hl });
    t.emit('seen', 2, 'seen starts empty: it will hold each recorded triplet as text.', pic({}), [['seen', []]]);
    t.emit('out', 3, 'out starts empty and collects the distinct triplets.', pic({}), [['out', listText(out)]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('i', 4, `First position i = ${S(i)} (value ${S(nums[i])}).`, pic({ i }, [i]), [['i', i]]);
      for (let j = i + 1; j < nums.length; j++) {
        t.emit('j', 5, `Second position j = ${S(j)} (value ${S(nums[j])}).`, pic({ i, j }, [i, j]), [['i', i], ['j', j]]);
        for (let k = j + 1; k < nums.length; k++) {
          const a = nums[i] ?? 0;
          const b = nums[j] ?? 0;
          const c = nums[k] ?? 0;
          t.emit('k', 6, `Third position k = ${S(k)} (value ${S(c)}).`, pic({ i, j, k }, [i, j, k]), [['i', i], ['j', j], ['k', k]]);
          const sum = a + b + c;
          t.emit('sum', 7, sum === 0 ? `${S(a)} + ${S(b)} + ${S(c)} = 0: a match.` : `${S(a)} + ${S(b)} + ${S(c)} = ${S(sum)}, not 0.`, pic({ i, j, k }, [i, j, k]), [['sum', sum]]);
          if (sum === 0) {
            const tri = [a, b, c].sort((x, y) => x - y);
            t.emit('sort', 8, `Sorted, the three values read ${tripText(tri)}.`, pic({ i, j, k }, [i, j, k]), [['tri', tri]]);
            const key = tri.join(',');
            t.emit('key', 9, `Its key is "${key}".`, pic({ i, j, k }, [i, j, k]), [['key', key]]);
            const fresh = !seen.has(key);
            t.emit('seen?', 10, fresh ? 'Not recorded before: it is new.' : `"${key}" was already recorded from other positions: skip it.`, pic({ i, j, k }, [i, j, k]), [['key', key]]);
            if (fresh) {
              seen.add(key);
              t.emit('remember', 11, `Remember "${key}" as recorded.`, pic({ i, j, k }, [i, j, k]), [['seen', [...seen]]]);
              out.push(tri);
              t.emit('push', 12, `Add ${tripText(tri)} to the answer.`, pic({ i, j, k }, [i, j, k]), [['out', listText(out)]]);
            }
          }
        }
      }
    }
    t.emit('return', 18, `Distinct triplets summing to zero: ${listText(out)}.`, pic({}), [['answer', listText(out)]]);
    return out;
  },
};

const better: Approach<In, Out> = {
  key: 'better',
  name: 'Two loops and a set for the third',
  idea: 'Fix positions i and j; the third value must be 0 − nums[i] − nums[j], and a set of the values seen between i and j says in one step whether it exists. One loop fewer than brute force, O(n²), but the sets and the duplicate check cost memory.',
  listing: `function solve({ nums }) {
  const seen = new Set();
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    const between = new Set();
    for (let j = i + 1; j < nums.length; j++) {
      const third = 0 - nums[i] - nums[j];
      if (between.has(third)) {
        const tri = [nums[i], nums[j], third].sort((x, y) => x - y);
        const key = tri.join(',');
        if (!seen.has(key)) {
          seen.add(key);
          out.push(tri);
        }
      }
      between.add(nums[j]);
    }
  }
  return out;
}`,
  syntaxLines: [14, 15, 17, 18, 20],
  notes: [
    N(1, 'Declares solve, which lists every distinct triplet of values summing to zero.', 'The playground and the tests call solve with the list of numbers.', 'The input object is destructured so the list can be used by name.', 'Returning values, not positions, matches what the task asks for.', 'k-sum problems in general.'),
    N(2, 'Starts an empty set of triplets already recorded.', 'The same three values can be found from different positions; each must be listed once.', 'A Set of text keys answers "recorded before?" in one step.', 'Sorting the input and skipping repeats avoids this set (the optimal approach).', 'Removing duplicate results.'),
    N(3, 'Starts the result list empty.', 'There can be several triplets, or none.', 'An array that grows by one triplet at a time.', 'Nothing simpler collects a variable number of results.', 'Collecting results as they are found.'),
    N(4, 'Fixes the first position i.', 'With one value fixed, the other two form a two-sum problem.', 'i runs from 0 to the last index.', 'Nothing simpler tries every first position.', 'Reducing 3-sum to two-sum.'),
    N(5, 'Starts an empty set of the values seen after i.', 'It holds candidates for the middle value: positions strictly between i and j.', 'A fresh Set for every i.', 'Reusing one set for all i would let values from before i sneak in.', 'Two-sum with a hash set.'),
    N(6, 'Walks the last position j from i + 1 to the end.', 'Each j asks whether some value between i and j completes the triplet.', 'j runs from i + 1 to the last index.', 'Two pointers on sorted data make this set unnecessary (the optimal approach).', 'Scanning while remembering what came before.'),
    N(7, 'Works out the one value that would complete the triplet.', 'Asking for the exact value needed replaces a whole loop.', 'Written as 0 − a − b rather than −(a + b), which in JavaScript can give −0.', 'Trying every middle position instead is the brute approach, one loop deeper.', 'Complement lookups in sum problems.'),
    N(8, 'Checks whether that value appeared between i and j.', 'If it did, three different positions sum to zero.', 'One set lookup; only positions after i and before j have been added.', 'Nothing simpler answers "did this value appear in that window?" in one step.', 'Membership tests with a hash set.'),
    N(9, 'Sorts the three values into ascending order.', 'Groups with the same values in a different order must look identical.', 'A numeric comparator; the default sort would compare as text.', 'Sorting the whole input first makes every triplet come out sorted.', 'Putting results into a canonical form.'),
    N(10, 'Turns the sorted triplet into a text key.', 'Two arrays with equal values are different objects; their keys are equal text.', "join(',') writes the three values with commas between.", 'JSON.stringify works too but is longer.', 'Hashing a small tuple.'),
    N(11, 'Checks whether this triplet was recorded before.', 'Only a new combination of values may be added to the answer.', 'One set lookup on the key.', 'Nothing simpler drops repeats once they have been generated.', 'Removing duplicates as results arrive.'),
    N(12, 'Remembers the key as recorded.', 'A later group with the same values will be skipped.', 'Adds the key to the seen set.', 'Nothing simpler keeps the memory of what was recorded.', 'Removing duplicates as results arrive.'),
    N(13, 'Adds the triplet to the answer.', 'It sums to zero and has not been listed before.', 'Pushes the sorted three-value array.', 'Nothing simpler adds a new result.', 'Collecting results as they are found.'),
    N(16, 'Adds nums[j] to the values seen after i.', 'For every later j, this value lies between i and j.', 'Added after the lookup, so a value is never paired with its own position.', 'Adding before the lookup could use position j twice.', 'Look up first, then remember.'),
    N(19, 'Returns every distinct triplet found.', 'Every first position and every later position has been tried.', 'A plain return of the result list.', 'The order of the list does not matter for this task.', 'The end of a hashed search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n + k)', reason: 'Two nested loops with constant-time set work inside; the between set holds up to n values and the answer k triplets.' },
  run({ nums }, t) {
    const seen = new Set<string>();
    const out: Out = [];
    let between = new Map<number, number>();
    const pic = (marks: Record<string, number>, hl: number[], hot: string | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: nums,
      marks,
      highlight: hl,
      table: [...between].map(([k, v]) => ({ key: S(k), value: `first at ${S(v)}` })),
      hot,
      found,
    });
    t.emit('seen', 2, 'seen starts empty: it will hold each recorded triplet as text.', pic({}, [], null, null), [['seen', []]]);
    t.emit('out', 3, 'out starts empty and collects the distinct triplets.', pic({}, [], null, null), [['out', listText(out)]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('i', 4, `Fix position i = ${S(i)} (value ${S(nums[i])}).`, pic({ i }, [i], null, null), [['i', i]]);
      between = new Map<number, number>();
      t.emit('between', 5, `An empty set for the values found after position ${S(i)}.`, pic({ i }, [i], null, null), [['between', []]]);
      for (let j = i + 1; j < nums.length; j++) {
        const a = nums[i] ?? 0;
        const b = nums[j] ?? 0;
        t.emit('j', 6, `Last position j = ${S(j)} (value ${S(b)}).`, pic({ i, j }, [i, j], null, null), [['i', i], ['j', j]]);
        const third = 0 - a - b;
        t.emit('third', 7, `third = 0 − ${S(a)} − ${S(b)} = ${S(third)}.`, pic({ i, j }, [i, j], S(third), null), [['third', third]]);
        const has = between.has(third);
        t.emit('lookup', 8, has ? `${S(third)} appeared between i and j: a triplet is found.` : `${S(third)} has not appeared between i and j.`, pic({ i, j }, [i, j], S(third), has), [['third', third]]);
        if (has) {
          const tri = [a, b, third].sort((x, y) => x - y);
          t.emit('sort', 9, `Sorted, the three values read ${tripText(tri)}.`, pic({ i, j }, [i, j], S(third), true), [['tri', tri]]);
          const key = tri.join(',');
          t.emit('key', 10, `Its key is "${key}".`, pic({ i, j }, [i, j], S(third), true), [['key', key]]);
          const fresh = !seen.has(key);
          t.emit('seen?', 11, fresh ? 'Not recorded before: it is new.' : `"${key}" was already recorded: skip it.`, pic({ i, j }, [i, j], S(third), true), [['key', key]]);
          if (fresh) {
            seen.add(key);
            t.emit('remember', 12, `Remember "${key}" as recorded.`, pic({ i, j }, [i, j], S(third), true), [['seen', [...seen]]]);
            out.push(tri);
            t.emit('push', 13, `Add ${tripText(tri)} to the answer.`, pic({ i, j }, [i, j], S(third), true), [['out', listText(out)]]);
          }
        }
        if (!between.has(b)) between.set(b, j);
        t.emit('add', 16, `Add ${S(b)} to the set: it lies between i and any later j.`, pic({ i, j }, [j], S(b), null), [['between', [...between.keys()]]]);
      }
    }
    t.emit('return', 19, `Distinct triplets summing to zero: ${listText(out)}.`, pic({}, [], null, null), [['answer', listText(out)]]);
    return out;
  },
};

export const threeSum: AlgorithmDef<In, Out> = {
  id: 'three-sum',
  title: '3 Sum — all triplets that add to zero',
  source: tufCredit(21, '3 Sum', 112, [tufPage('3-sum', '3 Sum'), leetcode('3sum', 15, '3Sum')]),
  family: 'two-pointer',
  catalogueIds: ['t0021'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, commas between. 3 to 12 of them.' }],
  limits: '3–12 numbers, each from -20 to 20.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 3, max: 12, lo: -20, hi: 20 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  optimalName: 'Sort, fix one, squeeze with two pointers',
  approaches: [brute, better],
  run({ nums }, t) {
    const a = [...nums].sort((x, y) => x - y);
    const out: Out = [];
    const pic = (m: Record<string, number>, hl: number[] = []) => arrayViz(a, { marks: m, highlight: hl, range: m['lo'] !== undefined && m['hi'] !== undefined && (m['lo'] ?? 0) <= (m['hi'] ?? 0) ? [m['lo'] ?? 0, m['hi'] ?? 0] : null });
    const shown = (): string => (out.length === 0 ? 'none' : out.map((x) => `[${x.join(', ')}]`).join(' '));
    t.emit('sort', 2, `Sort a copy: [${a.join(', ')}]. Sorted order lets two pointers steer the sum and makes duplicates adjacent.`, pic({}), []);
    t.emit('out', 3, 'out will collect each distinct triplet once.', pic({}), [['found', shown()]]);
    for (let i = 0; i < a.length - 2; i++) {
      t.emit('fix', 4, `Fix a[${String(i)}] = ${String(a[i])} as the smallest of the three.`, pic({ i }, [i]), [['i', i], ['found', shown()]]);
      const dup = i > 0 && a[i] === a[i - 1];
      t.emit('dup?', 5, dup ? `${String(a[i])} equals the previous fixed value; every triplet it could start was already found. Skip.` : i === 0 ? 'The first fixed value cannot be a repeat.' : `${String(a[i])} differs from ${String(a[i - 1])}: a new starting value.`, pic({ i }, [i]), [['i', i], ['found', shown()]]);
      if (dup) continue;
      let lo = i + 1;
      t.emit('lo', 6, `lo = ${String(lo)}: the smallest value after i.`, pic({ i, lo }), [['i', i], ['lo', lo]]);
      let hi = a.length - 1;
      t.emit('hi', 7, `hi = ${String(hi)}: the largest value.`, pic({ i, lo, hi }), [['i', i], ['lo', lo], ['hi', hi]]);
      for (;;) {
        const go = lo < hi;
        t.emit('window', 8, go ? `lo (${String(lo)}) < hi (${String(hi)}): pairs remain to try with a[i] = ${String(a[i])}.` : `The pointers met: no more pairs for a[i] = ${String(a[i])}.`, pic({ i, lo, hi }), [['i', i], ['lo', lo], ['hi', hi]]);
        if (!go) break;
        const sum = (a[i] ?? 0) + (a[lo] ?? 0) + (a[hi] ?? 0);
        t.emit('sum', 9, `sum = ${String(a[i])} + ${String(a[lo])} + ${String(a[hi])} = ${String(sum)}.`, pic({ i, lo, hi }, [i, lo, hi]), [['i', i], ['lo', lo], ['hi', hi], ['sum', sum]]);
        t.emit('neg?', 10, sum < 0 ? 'Too small: only raising lo can increase it.' : 'Not too small.', pic({ i, lo, hi }, [i, lo, hi]), [['i', i], ['lo', lo], ['hi', hi], ['sum', sum]]);
        if (sum < 0) {
          lo++;
          t.emit('lo++', 11, `lo moves right to ${String(lo)}.`, pic({ i, lo, hi }), [['i', i], ['lo', lo], ['hi', hi]]);
          continue;
        }
        t.emit('pos?', 12, sum > 0 ? 'Too large: only lowering hi can decrease it.' : 'Exactly zero: a triplet.', pic({ i, lo, hi }, [i, lo, hi]), [['i', i], ['lo', lo], ['hi', hi], ['sum', sum]]);
        if (sum > 0) {
          hi--;
          t.emit('hi--', 13, `hi moves left to ${String(hi)}.`, pic({ i, lo, hi }), [['i', i], ['lo', lo], ['hi', hi]]);
          continue;
        }
        out.push([a[i] ?? 0, a[lo] ?? 0, a[hi] ?? 0]);
        t.emit('found', 15, `Record [${String(a[i])}, ${String(a[lo])}, ${String(a[hi])}].`, pic({ i, lo, hi }, [i, lo, hi]), [['i', i], ['lo', lo], ['hi', hi], ['found', shown()]]);
        lo++;
        t.emit('lo++', 16, `Move lo right to ${String(lo)}: this pair is used up.`, pic({ i, lo, hi }), [['i', i], ['lo', lo], ['hi', hi]]);
        hi--;
        t.emit('hi--', 17, `Move hi left to ${String(hi)} as well — with lo changed, the old hi can only match a repeat.`, pic({ i, lo, hi }), [['i', i], ['lo', lo], ['hi', hi]]);
        while (lo < hi && a[lo] === a[lo - 1]) lo++;
        t.emit('skip', 18, `Skip repeats of ${String(a[lo - 1])} on the left so the same triplet is not recorded twice: lo = ${String(lo)}.`, pic({ i, lo, hi }), [['i', i], ['lo', lo], ['hi', hi]]);
      }
    }
    t.emit('done', 22, `Distinct triplets summing to zero: ${shown()}.`, pic({}), [['found', shown()]]);
    return out;
  },
  oracle({ nums }) {
    const a = [...nums].sort((x, y) => x - y);
    const seen = new Set<string>();
    const out: Out = [];
    for (let i = 0; i < a.length; i++)
      for (let j = i + 1; j < a.length; j++)
        for (let k = j + 1; k < a.length; k++) {
          const tr = [a[i] ?? 0, a[j] ?? 0, a[k] ?? 0];
          const key = tr.join(',');
          if ((a[i] ?? 0) + (a[j] ?? 0) + (a[k] ?? 0) === 0 && !seen.has(key)) {
            seen.add(key);
            out.push(tr);
          }
        }
    return out.sort((x, y) => (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0));
  },
  format: fmtTriplets,
  listing,
  syntaxLines: [14, 19, 20, 21, 23],
  notes: [
    { line: 1, what: 'Declares the function; it returns every distinct triplet summing to zero.', why: '"Distinct" means no triplet of values is reported twice, even if values repeat.', how: 'The input is copied before sorting, so the caller\'s array is untouched.', choice: 'Returning values, not indices, matches the usual statement.', when: 'k-sum problems in general.' },
    { line: 2, what: 'Sorts a copy of the numbers.', why: 'Sorted order makes the two-pointer squeeze possible and puts duplicates side by side.', how: 'Numeric comparator — the default sort compares as strings.', choice: 'O(n log n) here is cheaper than the O(n²) that follows, so it costs nothing overall.', when: 'Preprocessing for two-pointer searches.' },
    { line: 3, what: 'Creates the result list.', why: 'There can be many triplets.', how: 'Triplets are added in ascending order of their first, then second value.', choice: 'A Set of string keys would also deduplicate, but skipping repeats avoids generating them at all.', when: 'Collecting results.' },
    { line: 4, what: 'Fixes the smallest element of the triplet.', why: 'With one value fixed, the rest is a two-sum on the part to its right.', how: 'Stops two before the end so two values remain.', choice: 'Fixing the smallest keeps every triplet in sorted order.', when: 'Reducing k-sum to (k − 1)-sum.' },
    { line: 5, what: 'Skips a fixed value equal to the previous one.', why: 'It would find exactly the same triplets again.', how: 'Compares with the previous sorted value.', choice: 'Skipping here, not after the fact, keeps the output distinct without a set.', when: 'Deduplication in sorted data.' },
    { line: 6, what: 'Left pointer just after i.', why: 'The middle value comes from the right of i.', how: 'lo = i + 1, just right of the fixed value.', choice: 'Starting at i + 1 avoids reusing index i.', when: 'Two-pointer setup.' },
    { line: 7, what: 'Right pointer at the end.', why: 'The largest candidate.', how: 'hi = n − 1, the last index.', choice: 'Opposite ends let one comparison decide which pointer moves.', when: 'Two-pointer setup.' },
    { line: 8, what: 'Continues while the pointers have not met.', why: 'Each pair is considered at most once.', how: 'Each iteration moves at least one pointer.', choice: 'O(n) per fixed i, O(n²) overall.', when: 'Converging two-pointer loops.' },
    { line: 9, what: 'Computes the triplet\'s sum.', why: 'Its sign decides which pointer to move.', how: 'Three reads and two additions.', choice: 'Values are small here; in Java or C++ watch for overflow with large inputs.', when: 'Two-pointer comparisons.' },
    { line: 10, what: 'Checks whether the sum is too small.', why: 'Only a larger middle value can raise it.', how: 'Compare with zero.', choice: 'Moving hi would only lower it further.', when: 'Steering a sorted two-pointer search.' },
    { line: 11, what: 'Moves the left pointer right.', why: 'A larger middle value raises the sum.', how: 'lo grows by one.', choice: 'Every pair with this lo and a smaller hi is also too small, so lo is done.', when: 'Discarding a dominated candidate.' },
    { line: 12, what: 'Otherwise checks whether the sum is too large.', why: 'Only a smaller right value can lower it.', how: 'Compare with zero.', choice: '`else if` because the too-small case is handled.', when: 'Steering a sorted two-pointer search.' },
    { line: 13, what: 'Moves the right pointer left.', why: 'A smaller right value lowers the sum.', how: 'hi shrinks by one.', choice: 'Every pair with this hi and a larger lo is also too large.', when: 'Discarding a dominated candidate.' },
    { line: 15, what: 'Records a triplet that sums to zero.', why: 'All three values are fixed and the sum matches.', how: 'Pushes a new three-element array.', choice: 'Values are already sorted inside the triplet.', when: 'Reporting a match.' },
    { line: 16, what: 'Moves lo right after a match.', why: 'This exact pair is used up.', how: 'lo grows by one.', choice: 'Moving only one pointer would just re-check sums that cannot be zero with distinct values.', when: 'Continuing after a match.' },
    { line: 17, what: 'Moves hi left after a match.', why: 'With a new lo, the same hi could only pair with an equal lo value — a repeat.', how: 'hi shrinks by one.', choice: 'Moving both is safe and faster.', when: 'Continuing after a match.' },
    { line: 18, what: 'Skips repeated lo values.', why: 'They would produce the same triplet again.', how: 'Advances lo while it equals the value just used.', choice: 'Skipping repeated hi values too is equivalent; one side is enough.', when: 'Deduplication in two-pointer scans.' },
    { line: 22, what: 'Returns every distinct triplet.', why: 'All fixed values and all their pairs have been tried.', how: 'Ascending order of triplets.', choice: 'O(n²) time instead of the O(n³) brute force used as the oracle.', when: 'End of a k-sum search.' },
  ],
  complexity: { time: 'O(n²)', space: 'O(n) for the sorted copy', reason: 'Sorting is O(n log n); for each of n fixed values the two pointers sweep at most n positions.' },
  teaching: {
    statement: 'Given a list of whole numbers, list every distinct triplet of values (taken from three different positions) whose sum is zero. Each triplet is written in ascending order, and no triplet appears twice. Any order of the triplets is accepted; Odyssey prints them sorted.',
    inputFormat: 'A list of at least three whole numbers.',
    outputFormat: 'The distinct triplets in ascending order, or "none".',
    intuition: 'Sort. Fix the smallest value, then squeeze two pointers from both ends of the rest: too small → move left pointer right, too big → move right pointer left.',
    bruteForce: 'Try every triple of positions, sort each match and drop repeats with a set of text keys: O(n³). A set of the values seen between i and j finds the third value in one lookup, bringing it to O(n²) with extra memory.',
    optimal: 'Sort, then one two-pointer sweep per fixed value with duplicate skipping: O(n²) time.',
    edgeCases: ['All zeros → one triplet [0, 0, 0].', 'No triplet → none.', 'Many repeats → each triplet once.'],
    mistakes: ['Forgetting to skip repeated fixed values.', 'Not skipping repeated lo values after a match.', 'Sorting with the default (string) comparator in JavaScript.'],
    hints: ['If one value is fixed, what problem remains?', 'In a sorted array, how do you steer a pair sum up or down?'],
    interview: 'Reduce to two-sum on a sorted array; explain both duplicate-skipping points.',
  },
  examples: [
    { name: 'Repeated value', raw: { nums: '-2, 0, 2, 3, -2, -5' }, why: 'Two triplets; the repeated −2 must not create a third.' },
    { name: 'All zeros', raw: { nums: '0, 0, 0, 0' }, why: 'Exactly one triplet despite four zeros.' },
    { name: 'None', raw: { nums: '1, 2, -2, -1' }, why: 'No three values sum to zero.' },
    { name: 'Many repeats', raw: { nums: '-2, 0, 0, 2, 2' }, why: 'Exercises the skip after a match.' },
  ],
  generate(rand) {
    const n = randInt(rand, 3, 11);
    return { nums: Array.from({ length: n }, () => randInt(rand, -6, 6)).join(', ') };
  },
};
