import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly k: number;
}

const MAX_N = 10;

const header = solveNote(
  'returns the k-th string, in dictionary order, among all strings of n letters with exactly two b and the rest a',
  'n (length) and k (1-based rank)',
  'A plain function; the strings are built from an array of letters joined at the end.',
  'Ranking and unranking combinations: jumping straight to the k-th choice of 2 positions out of n.',
);

export const kThBeautifulString = problem<In, string>({
  id: 'k-th-beautiful-string',
  title: 'K-th Beautiful String',
  source: restCredit(1180, 'K-th Beautiful String', [
    tufPage('k-th-beautiful-string', 'K-th Beautiful String'),
    page('Codeforces 1328B "K-th Beautiful String" (similar)', 'https://codeforces.com/problemset/problem/1328/B', 'related'),
  ]),
  family: 'math',
  catalogueIds: ['t1180'],
  fields: [
    { name: 'n', label: 'Length n', hint: `A whole number from 3 to ${S(MAX_N)}.` },
    { name: 'k', label: 'Rank k', hint: 'A whole number from 1 to n(n - 1)/2 (1 is the first string in dictionary order).' },
  ],
  limits: `3 ≤ n ≤ ${S(MAX_N)} and 1 ≤ k ≤ n(n - 1)/2. (The original allows n up to 100,000 and k up to 2·10^9; the brute force lists every string, so the playground keeps n small.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 3, MAX_N);
    if (!n.ok) return n;
    const k = intValue(raw['k'], 'k', 1, (MAX_N * (MAX_N - 1)) / 2);
    if (!k.ok) return k;
    const count = (n.input * (n.input - 1)) / 2;
    if (k.input > count) return err('k', `Only ${S(count)} strings of length ${S(n.input)} have exactly two b, so k must be at most ${S(count)}.`);
    return { ok: true, input: { n: n.input, k: k.input } };
  },
  oracle({ n, k }) {
    let seen = 0;
    for (let mask = 0; mask < 2 ** n; mask++) {
      let ones = 0;
      for (let bit = 0; bit < n; bit++) if ((mask >> bit) & 1) ones++;
      if (ones !== 2) continue;
      seen++;
      if (seen === k) {
        let text = '';
        for (let bit = n - 1; bit >= 0; bit--) text += (mask >> bit) & 1 ? 'b' : 'a';
        return text;
      }
    }
    return '';
  },
  format: (o) => o,
  pic(v, input) {
    if (Array.isArray(v['chars'])) {
      const chars = v['chars'] as string[];
      const hot = chars.flatMap((c, x) => (c === 'b' ? [x] : []));
      return textViz([{ label: 'string', text: chars.join(''), hot }]);
    }
    if (typeof v['first'] === 'number') {
      const first = v['first'];
      const text = Array.from({ length: input.n }, (_, x) => (x === first ? 'b' : 'a')).join('');
      return textViz([{ label: 'first b at', text, hot: [first] }]);
    }
    return textViz([{ label: 'string', text: 'a'.repeat(input.n) }]);
  },
  brute: {
    name: 'List every string, sort, pick',
    idea: 'Place the two b letters at every pair of positions i < j, build each string, sort the whole list in dictionary order and take entry k - 1. Simple and clearly right, but it builds n(n - 1)/2 strings of length n.',
    watch: ['all', 'i', 'j', 'chars'],
    listing: `function solve({ n, k }) {
  const all = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const chars = Array(n).fill('a');
      chars[i] = 'b';
      chars[j] = 'b';
      all.push(chars.join(''));
    }
  }
  all.sort();
  return all[k - 1];
}`,
    notes: [
      header,
      N(2, 'Creates all, the list of every valid string.', 'Sorting needs every candidate in one place.', 'An empty array filled by push in the loops.', 'Generating the strings already in order would remove the sort, which is the optimal idea.', 'Collecting candidates before ranking them.'),
      N(3, 'Chooses i, the position of the first b.', 'Every valid string has its first b somewhere from 0 to n - 2.', 'i runs over all positions; for the last one the inner loop is empty.', 'Stopping at n - 2 saves one empty pass.', 'The outer loop over pairs of positions.'),
      N(4, 'Chooses j, the position of the second b, after i.', 'Starting after i lists each pair of positions once.', 'j runs from i + 1 to the last position.', 'Starting j at 0 would list each string twice and put both b on one cell.', 'Enumerating unordered pairs.'),
      N(5, 'Builds a row of n letters a.', 'Every position is a except the two chosen ones.', 'Array(n).fill(\'a\') makes n cells holding a.', 'String repeat plus slicing builds the same text with more index arithmetic.', 'Building a string from a template.'),
      N(6, 'Puts the first b at position i.', 'This is one of the two b letters of this string.', 'A plain assignment into the letter array.', 'Strings are immutable in JavaScript, so an array is easier to edit.', 'Marking a chosen position.'),
      N(7, 'Puts the second b at position j.', 'Now the string has exactly two b letters.', 'A plain assignment into the letter array.', 'A bitmask with bits i and j set would describe the same string.', 'Marking a chosen position.'),
      N(8, 'Adds the finished string to the list.', 'It is one of the n(n - 1)/2 valid strings.', 'join(\'\') glues the letters into one string.', 'Storing the pair (i, j) and comparing pairs would skip building strings.', 'Collecting a candidate.'),
      N(11, 'Sorts all strings in dictionary order.', 'The k-th string is defined by this order.', 'The default sort compares strings letter by letter, which is dictionary order here.', 'A custom comparator is unnecessary because all strings have the same length.', 'Ranking candidates by sorting.'),
      N(12, 'Returns the string at rank k.', 'Ranks start at 1, array indices at 0.', 'all[k - 1] is the k-th entry.', 'all[k] would be off by one and return the next string.', 'Reading a 1-based rank from a 0-based list.'),
    ],
    complexity: { time: 'O(n³ log n)', space: 'O(n³)', reason: 'n(n - 1)/2 strings of length n are built (O(n³) letters) and sorted with O(n²·log n) comparisons of O(n) each; all of them are kept in memory.' },
  },
  optimal: {
    name: 'Count strings per first-b position',
    idea: 'A later first b means more leading a letters, so that string comes earlier. With the first b at position p there are n - 1 - p choices for the second b. Walk p from n - 2 down, skipping whole groups until k falls inside one; inside the group the second b sits at n - left.',
    watch: ['left', 'first', 'second', 'chars'],
    listing: `function solve({ n, k }) {
  let left = k;
  let first = n - 2;
  while (left > n - 1 - first) {
    left -= n - 1 - first;
    first--;
  }
  const second = n - left;
  const chars = Array(n).fill('a');
  chars[first] = 'b';
  chars[second] = 'b';
  return chars.join('');
}`,
    notes: [
      header,
      N(2, 'Starts left at k, the rank still to be found.', 'Each skipped group lowers the rank that remains inside the later groups.', 'A copy of k that the loop can reduce.', 'Changing k itself would lose the original rank for the record.', 'Unranking by subtracting group sizes.'),
      N(3, 'Starts first at n - 2, the latest place the first b can be.', 'The string aa…abb comes first in dictionary order, and its first b is at n - 2.', 'Groups are visited from the latest first-b position to the earliest.', 'Starting at 0 would visit groups from the last string to the first.', 'Walking groups in output order.'),
      N(4, 'Checks whether rank left lies beyond the current group.', 'With the first b at first, there are n - 1 - first strings (one per second-b spot).', 'If left is larger, the whole group comes before the answer.', 'A square-root formula finds the group in O(1), at the cost of rounding care.', 'Skipping whole blocks while unranking.'),
      N(5, 'Skips the whole group by subtracting its size from left.', 'All strings in this group come before the answer.', 'left drops by n - 1 - first.', 'Skipping one string at a time would cost O(k) instead of O(n).', 'Counting past a block.'),
      N(6, 'Moves the first b one place to the left.', 'An earlier first b means a later group in dictionary order.', 'first decreases by one; the next group is one string larger.', 'Moving it right would revisit earlier groups.', 'Advancing to the next block.'),
      N(8, 'Places the second b at n - left.', 'Inside a group, a later second b gives a smaller string, so rank 1 has it at n - 1.', 'Rank left within the group puts the second b at n - left.', 'Counting from the left would need first + (group size - left + 1).', 'Unranking inside the final block.'),
      N(9, 'Builds a row of n letters a.', 'Every position is a except the two b letters just found.', 'Array(n).fill(\'a\') makes n cells holding a.', 'String repeat plus slicing builds the same text with more index arithmetic.', 'Building the answer from positions.'),
      N(10, 'Puts the first b at position first.', 'The loop found which group holds the answer.', 'A plain assignment into the letter array.', 'Building the string with slices around the positions works too.', 'Writing an unranked choice into the output.'),
      N(11, 'Puts the second b at position second.', 'Now the string matches rank k exactly.', 'A plain assignment into the letter array.', 'Building the string with slices around the positions works too.', 'Writing an unranked choice into the output.'),
      N(12, 'Returns the finished string.', 'It is the k-th string in dictionary order.', 'join(\'\') glues the letters together.', 'Returning the two positions would answer a different question.', 'Ending an unranking routine.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The loop skips at most n - 2 groups and the answer has n letters to build; only the answer itself is stored.' },
  },
  teaching: {
    statement: 'Consider every string of length n made of letters a and b that contains exactly two b letters. Put them in dictionary (alphabetical) order and number them from 1. Return the string with number k.',
    inputFormat: 'n: the length of the strings, at least 3. k: the 1-based rank, from 1 to n(n - 1)/2.',
    outputFormat: 'One string of n letters with exactly two b.',
    intuition: 'In dictionary order, more leading a letters means earlier. So strings are grouped by where the first b sits, latest first, and the group with the first b at p holds n - 1 - p strings. Skip whole groups instead of listing strings.',
    bruteForce: 'Build all n(n - 1)/2 strings, sort them, return entry k - 1: about O(n³ log n) time and O(n³) memory, hopeless for n = 100,000.',
    optimal: 'Walk the first-b position from n - 2 down, subtracting group sizes until k fits, then place the second b at n - k_left: O(n) time, only the answer stored.',
    edgeCases: ['k = 1 → the two b are at the very end: aa…abb.', 'k = n(n - 1)/2 → the two b are at the very start: bba…a.', 'n = 3 → only three strings: abb, bab, bba.', 'n up to 100,000: listing the strings (quadratic count) is too slow; group skipping is linear.'],
    mistakes: ['Thinking a later b makes the string later; in fact more leading a letters make it earlier.', 'Off-by-one in the group size: with the first b at p there are n - 1 - p places for the second b.', 'Mixing 0-based and 1-based ranks.'],
    hints: ['Which string comes first? Where are its two b letters?', 'If the first b is at position p, how many valid strings share that first b?'],
    interview: 'Explain the grouping by the first b, then the walk. Mention that the group can also be found in O(1) with the triangular-number square root, and that k up to 2·10^9 needs care with integer types.',
  },
  examples: [
    { name: 'Middle of the order', raw: { n: '6', k: '8' }, why: 'Groups of 1, 2 and 3 strings are skipped whole: 8 - 1 - 2 - 3 = 2 lands in the group with the first b at position 1.' },
    { name: 'First string', raw: { n: '5', k: '1' }, why: 'Rank 1 is in the very first group: both b are at the end.' },
    { name: 'Last string', raw: { n: '4', k: '6' }, why: 'The largest rank puts both b at the front; every earlier group is skipped.' },
    { name: 'Smallest length', raw: { n: '3', k: '2' }, why: 'Only three strings exist; rank 2 is the middle one.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? 3 : randInt(rand, 3, MAX_N);
    const k = randInt(rand, 1, (n * (n - 1)) / 2);
    return { n: S(n), k: S(k) };
  },
});
