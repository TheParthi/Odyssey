import type { Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 10;

const header = solveNote(
  'returns how many different substrings of the digit string s are balanced (every digit that appears, appears equally often)',
  's',
  'A plain function fits: one string goes in and one count comes out.',
  'Counting distinct patterns in a sequence while removing repeats, e.g. distinct balanced codes in a log of digits.',
);

const range = (from: number, to: number): number[] => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, k) => from + k));

/** The digit string with the current substring lit (`end` is inclusive). */
function draw(s: string, start: unknown, end: unknown): Viz {
  const hot = typeof start === 'number' && typeof end === 'number' ? range(start, Math.min(end, s.length - 1)) : [];
  return textViz([{ label: 's', text: s, hot }], 'the substring being judged is lit');
}

function picture(v: Vars, input: In): Viz {
  return draw(input.s, v['i'], v['j']);
}

export const uniqueSubstringsWithEqualDigitFrequency = problem<In, number>({
  id: 'unique-substrings-with-equal-digit-frequency',
  title: 'Unique Substrings With Equal Digit Frequency',
  source: restCredit(628, 'Unique Substrings With Equal Digit Frequency', [
    tufPage('unique-substrings-with-equal-digit-frequency', 'Unique Substrings With Equal Digit Frequency'),
    doocs(2168, 'Unique Substrings With Equal Digit Frequency'),
    leetcode('unique-substrings-with-equal-digit-frequency', 2168, 'Unique Substrings With Equal Digit Frequency'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0628'],
  fields: [{ name: 's', label: 'Digit string s', hint: '1 to 10 digits (0-9), no spaces.' }],
  limits: 's has 1–10 digits. (The original allows up to 1000 digits; ten keeps every substring visible.)',
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: MAX_LEN, alphabet: /^[0-9]+$/, describe: 'digits 0-9' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const all = new Set<string>();
    for (let a = 0; a < s.length; a++) for (let b = a + 1; b <= s.length; b++) all.add(s.substring(a, b));
    let total = 0;
    for (const sub of all) {
      const sizes = '0123456789'
        .split('')
        .map((d) => sub.split(d).length - 1)
        .filter((c) => c > 0);
      if (new Set(sizes).size === 1) total++;
    }
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Check every substring, keep the distinct ones in a set',
    idea: 'Cut out every substring, count its digits from scratch, and if all the non-zero counts are equal put the substring text into a set. The set drops repeats, so its size is the answer. Each check recounts the whole substring.',
    watch: ['i', 'j', 'sub', 'ch', 'cnt', 'used', 'found'],
    listing: `function solve({ s }) {
  const found = new Set();
  for (let i = 0; i < s.length; i++) {
    for (let j = i + 1; j <= s.length; j++) {
      const sub = s.slice(i, j);
      const cnt = new Array(10).fill(0);
      for (const ch of sub) {
        cnt[Number(ch)]++;
      }
      const used = cnt.filter((c) => c > 0);
      if (used.every((c) => c === used[0])) {
        found.add(sub);
      }
    }
  }
  return found.size;
}`,
    pic: (v, input) => draw(input.s, v['i'], typeof v['j'] === 'number' ? v['j'] - 1 : null),
    notes: [
      header,
      N(2, 'Starts an empty set of balanced substrings, found.', 'The same text can appear at several places; a set keeps each text once.', 'Set.add ignores a value that is already inside.', 'An array plus an includes check would also drop repeats, but slower.', 'Counting distinct values: put them in a set and read its size.'),
      N(3, 'Picks the start index i of the substring.', 'Every position can be where a balanced substring begins.', 'i runs from 0 to the last index.', 'Starting from the end works the same; left to right reads naturally.', 'The outer loop of an all-substrings search.'),
      N(4, 'Picks the end j, one past the last character.', 'With i fixed, every end from i + 1 to the length gives one substring.', 'j is exclusive, matching how slice reads its second argument.', 'An inclusive end would need j + 1 inside slice instead.', 'Enumerating every substring as a pair of indices.'),
      N(5, 'Cuts out the substring s[i..j-1], sub.', 'The text is needed both for counting and as the set key.', 'slice copies the characters from i up to, not including, j.', 'Counting straight from s would avoid the copy; the copy is kept for the set.', 'Materialising a candidate before judging it.'),
      N(6, 'Makes ten zero counters, cnt, one per digit.', 'Each substring is counted from nothing in this version.', 'Index d holds how many times digit d appears.', 'A Map would also work; ten fixed slots are simpler for digits.', 'Frequency counting over a small fixed alphabet.'),
      N(7, 'Walks over the characters of the substring.', 'Every character must be counted.', 'for...of gives each character of sub in turn.', 'An index loop from i to j - 1 over s does the same without the copy.', 'Building a frequency table.'),
      N(8, 'Adds one to the counter of this digit.', 'The counts decide whether the substring is balanced.', 'Number turns the character into 0-9, which is the counter index.', 'charCodeAt minus 48 gives the same index.', 'Counting one occurrence.'),
      N(10, 'Keeps only the counts of digits that actually appear, used.', 'Digits that never appear must not spoil the comparison with zero.', 'filter keeps the entries above 0.', 'Tracking the number of distinct digits while counting avoids this pass.', 'Dropping empty buckets before comparing.'),
      N(11, 'Checks that every used count equals the first one.', 'Balanced means all appearing digits share one count.', 'every compares each count with used[0].', 'Comparing the smallest and largest count is an equal test.', 'Testing that all values in a list are the same.'),
      N(12, 'Puts the balanced substring into the set.', 'Only its text matters; a repeat of the same text is ignored by the set.', 'Set.add stores the string once.', 'Counting with a number here would count repeats twice.', 'Collecting distinct answers.'),
      N(16, 'Returns how many different balanced substrings were found.', 'Every substring has been judged; the set holds each balanced text once.', 'size is the number of entries in the set.', 'Returning the set itself would list them instead of counting.', 'Ending a count of distinct items.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n³)', reason: 'There are about n²/2 substrings and each is copied and counted in O(n); the set can hold O(n²) strings of length up to n.' },
  },
  optimal: {
    name: 'Grow each substring by one digit, dedupe with a trie',
    idea: 'Fix a start i and extend the end one digit at a time, updating the digit counts, the number of different digits (kinds) and the largest count (top). The substring is balanced exactly when top × kinds equals its length. To count each text once, walk a trie of digits alongside: each trie node is one distinct substring, and a node is counted the first time it is reached balanced.',
    watch: ['i', 'j', 'd', 'cnt', 'kinds', 'top', 'node', 'next.length', 'counted', 'answer'],
    listing: `function solve({ s }) {
  const next = [new Map()];
  const counted = [false];
  let answer = 0;
  for (let i = 0; i < s.length; i++) {
    const cnt = new Array(10).fill(0);
    let kinds = 0;
    let top = 0;
    let node = 0;
    for (let j = i; j < s.length; j++) {
      const d = Number(s[j]);
      if (cnt[d] === 0) {
        kinds++;
      }
      cnt[d]++;
      top = Math.max(top, cnt[d]);
      if (!next[node].has(d)) {
        next.push(new Map());
        counted.push(false);
        next[node].set(d, next.length - 1);
      }
      node = next[node].get(d);
      if (!counted[node] && top * kinds === j - i + 1) {
        counted[node] = true;
        answer++;
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates the trie with only its root, node 0; next[x] maps a digit to a child node.', 'Each path from the root spells a substring, so each node stands for one distinct substring text.', 'Nodes are numbered by their position in the next array.', 'A set of substring strings would also dedupe, but every lookup would hash a whole string.', 'Deduplicating many substrings that share prefixes.'),
      N(3, 'Marks the root as not counted, in the parallel array counted.', 'counted[x] remembers whether node x\'s substring was already added to the answer.', 'The array grows together with next, one flag per node.', 'Storing an object per node with both fields reads the same.', 'Keeping one flag per trie node.'),
      N(4, 'Starts the answer at 0.', 'Nothing has been counted yet.', 'It grows by one for each new balanced substring.', 'Counting the flags at the end would need one more pass.', 'A running count.'),
      N(5, 'Picks the start index i.', 'All substrings starting at i are grown from here, one digit at a time.', 'i runs over every index of s.', 'Fixing the end and growing leftwards also works with a reversed trie.', 'The outer loop of a grow-the-substring scan.'),
      N(6, 'Resets the ten digit counters, cnt, for this start.', 'A new start means a new, empty substring.', 'Ten zeros, one slot per digit.', 'A Map is fine too; fixed slots are simpler for digits.', 'Fresh counts for each starting point.'),
      N(7, 'Resets kinds, the number of different digits seen.', 'Balance is judged with kinds, so it must start at 0 for every start.', 'It grows when a digit appears for the first time.', 'Recounting non-zero slots each time costs ten steps per character.', 'Tracking the number of distinct values incrementally.'),
      N(8, 'Resets top, the largest count of any digit.', 'A substring is balanced when top times kinds equals its length.', 'It only ever grows while the substring grows.', 'Taking the max over cnt each time costs ten steps.', 'A running maximum.'),
      N(9, 'Puts the trie walk back at the root.', 'The substrings from this start begin with an empty prefix.', 'node 0 is the root.', 'Keeping a separate trie per start would lose the deduplication across starts.', 'Restarting a trie walk.'),
      N(10, 'Extends the substring to end at j.', 'Each step adds one digit, so counts are updated, not rebuilt.', 'j runs from i to the last index.', 'Rebuilding counts for each end is the brute force.', 'Growing a window one element at a time.'),
      N(11, 'Reads the new digit d.', 'It is both the counter index and the trie edge label.', 'Number turns "0"-"9" into 0-9.', 'charCodeAt(j) - 48 gives the same number.', 'Turning a character into an index.'),
      N(12, 'Checks whether d is new to this substring.', 'A first appearance raises the number of different digits.', 'Its counter is still 0 before the increment.', 'Checking after the increment would compare with 1 instead.', 'Detecting a first occurrence.'),
      N(13, 'Counts one more kind of digit.', 'd is now part of the substring for the first time.', 'kinds grows by one.', 'A Set of digits would also give the size.', 'Counting distinct values.'),
      N(15, 'Adds one to d\'s counter.', 'The substring now holds one more d.', 'Increment of cnt[d].', 'No simpler way to count it.', 'Updating a frequency table.'),
      N(16, 'Updates top, the largest count so far.', 'Counts only grow, so the new maximum is either the old one or d\'s count.', 'Math.max of the two.', 'An if comparison does the same.', 'Maintaining a running maximum.'),
      N(17, 'Checks whether the trie has an edge for d from the current node.', 'If not, this substring text has never been seen from any start.', 'Map.has looks up the edge.', 'Creating the child unconditionally would throw away existing subtrees.', 'Walking a trie, creating nodes on demand.'),
      N(18, 'Adds a new empty node to the trie.', 'The new substring text needs its own node.', 'Its number is the new last index of next.', 'Objects with a children Map would work the same.', 'Allocating a trie node.'),
      N(19, 'Marks the new node as not counted yet.', 'counted must stay the same length as next.', 'push adds false at the matching index.', 'Using undefined for "not counted" would skip this line but read worse.', 'Keeping parallel arrays aligned.'),
      N(20, 'Links the new node under the current node with edge d.', 'Later walks with the same digits will now find it.', 'The child id is next.length - 1, the node just pushed.', 'Storing the child id before pushing would be off by one.', 'Linking a trie child.'),
      N(22, 'Moves the walk to the child for d.', 'That node now stands for the substring s[i..j].', 'Map.get returns the child id.', 'Keeping the node object instead of an id works the same.', 'Following a trie edge.'),
      N(23, 'Checks that this text was not counted before and is balanced.', 'Balanced means every kind appears top times, which fills exactly top × kinds characters.', 'The flag is tested first; the length is j - i + 1.', 'Comparing every counter with top costs ten steps.', 'An O(1) balance test from two running numbers.'),
      N(24, 'Marks this substring text as counted.', 'The same text may come up again from a later start; it must not be counted twice.', 'The flag lives on the trie node for this text.', 'A Set of strings would do this with more work per check.', 'Remembering what has been counted.'),
      N(25, 'Counts one more distinct balanced substring.', 'This text is balanced and new.', 'answer grows by one.', 'Collecting the texts and counting at the end gives the same number.', 'Counting a hit in a scan.'),
      N(29, 'Returns the number of distinct balanced substrings.', 'Every substring was visited once and each balanced text counted once.', 'answer is the final count.', 'Counting true flags in counted would give the same value.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Each of the n²/2 (start, end) pairs costs O(1): one counter update, one Map lookup and one check. The trie can hold one node per distinct substring, O(n²).' },
  },
  teaching: {
    statement: 'You are given a string s made only of digits. Call a substring balanced when every digit that occurs in it occurs the same number of times (for example "3434" or "905" are balanced, "335" is not). Count how many different balanced substrings s has; two equal texts at different places count once.',
    inputFormat: 's: a non-empty string of the digits 0-9.',
    outputFormat: 'One whole number: the count of different balanced substrings of s.',
    intuition: 'Grow a substring digit by digit and keep two numbers: how many different digits it has (kinds) and the largest count (top). It is balanced exactly when top × kinds equals its length. To avoid counting the same text twice, walk a trie of digits in step: one trie node per distinct text.',
    bruteForce: 'Enumerate every substring, count its digits from scratch, test equality, and put balanced ones into a set of strings: O(n³) time.',
    optimal: 'For each start, extend the end with running counts, kinds and top, testing balance in O(1); dedupe through a digit trie walked alongside: O(n²) time and space. A rolling hash of the substring is the other common way to dedupe.',
    edgeCases: ['A single digit (s of length 1) → that one digit is balanced: the answer is 1.', 'All digits the same, like "777" → every substring is balanced but there are only 3 different texts.', 'All digits different → every substring is balanced and all are different texts.', 'Repeated texts at different places (like "12" twice in "1212") count once.'],
    mistakes: ['Counting positions instead of distinct texts, so a repeated balanced substring is counted twice.', 'Comparing zero counts of absent digits with the others, which makes nearly nothing balanced.', 'Using a weak numeric hash for dedupe without handling collisions.'],
    hints: ['If a substring has k different digits and each occurs c times, how long must it be?', 'How can you tell, while growing a substring, that you have met the same text before from an earlier start?'],
    interview: 'Ask whether equal texts count once (they do). Give the O(n²) grow-and-test with the top × kinds check, then discuss dedupe: a set of strings is simple but costs O(n) per insert; a trie or rolling hash keeps it O(n²) overall.',
  },
  examples: [
    { name: 'Repeated texts count once', raw: { s: '2323' }, why: '"23" appears twice and "2", "3" twice each, but each text is counted once: 2, 3, 23, 32, 2323 → 5.' },
    { name: 'A single digit', raw: { s: '6' }, why: 'The smallest input: the only substring is balanced, answer 1.' },
    { name: 'Same digit repeated', raw: { s: '5550' }, why: 'Texts 5, 55, 555 and 0, 50 are balanced; 550 and 5550 are not: 5.' },
    { name: 'All different', raw: { s: '8146' }, why: 'Every one of the 10 substrings has distinct digits, so all are balanced and different.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_LEN);
    const pool = rand() < 0.5 ? '12' : rand() < 0.5 ? '3907' : '0123456789';
    let s = '';
    for (let k = 0; k < len; k++) s += pool[randInt(rand, 0, pool.length - 1)] ?? '1';
    return { s };
  },
});
