import type { Parsed } from '../../../types.js';
import { lower, textViz } from '../../basics/kit.js';
import { N, S, err, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the smallest string in dictionary order that s can become by deleting at most one letter',
  's',
  'A plain function is enough: the work is one scan over the letters.',
  'Shortening a code or label while keeping it as early as possible in a sorted list.',
);

function picture(v: Vars, input: In) {
  const hot: number[] = [];
  if (typeof v['i'] === 'number' && v['i'] < input.s.length) hot.push(v['i']);
  if (typeof v['i'] === 'number' && v['i'] + 1 < input.s.length && v['best'] === undefined) hot.push(v['i'] + 1);
  const rows = [{ label: 's', text: input.s, hot }];
  if (typeof v['cand'] === 'string') rows.push({ label: 'candidate', text: v['cand'], hot: [] });
  if (typeof v['best'] === 'string') rows.push({ label: 'best', text: v['best'], hot: [] });
  return textViz(rows, 'letters, by index');
}

export const minimizingTheString = problem<In, string>({
  id: 'minimizing-the-string',
  title: 'Minimizing the String',
  source: restCredit(1107, 'Minimizing the String', [
    page('TakeUForward practice page: "Minimizing the String"', 'https://takeuforward.org/practice/dsa/minimizing-the-string'),
    page('Codeforces 1076A (a similar task)', 'https://codeforces.com/problemset/problem/1076/A', 'related'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1107'],
  fields: [{ name: 's', label: 'Letters s', hint: '2 to 10 lowercase letters a–z, with no spaces.' }],
  limits: '2–10 lowercase letters. (The original allows up to 2 × 10⁵ letters; ten keep every candidate visible.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 10);
    if (!s.ok) return s;
    if (s.input.length < 2) return err('s', 'Enter at least 2 letters.');
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const kept: string[] = [];
    let removed = false;
    for (const ch of s) {
      const top = kept[kept.length - 1];
      if (!removed && top !== undefined && top > ch) {
        kept.pop();
        removed = true;
      }
      kept.push(ch);
    }
    if (!removed) kept.pop();
    return kept.join('');
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try deleting each letter',
    idea: 'Build every string you can get by deleting one letter, compare each with the best so far in dictionary order, and keep the smallest. The untouched string is the starting best, so "delete nothing" is covered too.',
    watch: ['best', 'i', 'cand'],
    listing: `function solve({ s }) {
  let best = s;
  for (let i = 0; i < s.length; i++) {
    const cand = s.slice(0, i) + s.slice(i + 1);
    if (cand < best) {
      best = cand;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best as the string itself, unchanged.', 'Deleting nothing is allowed, so the original is a valid answer to beat.', 'A plain copy of the reference; strings in JavaScript cannot be changed in place.', 'Starting from an empty string would wrongly win every comparison.', 'Seeding a running minimum with a real candidate.'),
      N(3, 'Picks the position i of the letter to delete.', 'Any single letter could be the one worth removing.', 'i runs over every index from 0 to the last one.', 'Only checking the first and last letters would miss deletions in the middle.', 'The outer loop of an exhaustive search over choices.'),
      N(4, 'Builds the string with letter i left out, cand.', 'This is the result of one possible deletion.', 'slice(0, i) keeps the letters before i, slice(i + 1) keeps those after.', 'Splitting into an array and splicing does the same with more copying.', 'Forming one candidate answer to score.'),
      N(5, 'Checks whether this candidate comes earlier in dictionary order than best.', 'Only a strictly smaller string improves the answer.', 'The < operator compares strings letter by letter; a prefix counts as smaller.', 'localeCompare also works but may follow language rules instead of plain a–z order.', 'Comparing candidates in lexicographic order.'),
      N(6, 'Keeps this candidate as the new best.', 'It is the smallest string found so far.', 'A plain assignment over the old best.', 'Storing i as well would let you report which letter was removed.', 'Updating a running minimum.'),
      N(9, 'Returns the smallest string found.', 'Every single deletion has been tried, plus the original.', 'best holds the winner of all comparisons.', 'Returning the index of the deleted letter is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n candidates are built, each by copying about n letters and comparing up to n letters; one candidate is kept at a time.' },
  },
  optimal: {
    name: 'Delete the first letter that is bigger than its right neighbour',
    idea: 'Scan from the left for the first place where a letter is larger than the one after it. Deleting that letter puts a smaller letter at the earliest possible position. If no such place exists, the letters never go down, so deleting the last one gives a shorter prefix, which is smaller.',
    watch: ['i'],
    listing: `function solve({ s }) {
  for (let i = 0; i + 1 < s.length; i++) {
    if (s[i] > s[i + 1]) {
      return s.slice(0, i) + s.slice(i + 1);
    }
  }
  return s.slice(0, s.length - 1);
}`,
    notes: [
      header,
      N(2, 'Walks i along every pair of neighbouring letters.', 'The first drop from one letter to the next decides the answer.', 'i stops at the second-to-last index so that s[i + 1] always exists.', 'Comparing each letter with the one before it works the same with shifted indices.', 'Scanning for the first descent in a sequence.'),
      N(3, 'Checks whether letter i is bigger than the letter after it.', 'Deleting it would bring a smaller letter to position i, the earliest change possible.', 'Single characters compare by alphabet position with >.', 'Using >= would delete one of two equal letters, which changes nothing useful and can delete too early.', 'Detecting a strict decrease.'),
      N(4, 'Returns the string with letter i removed.', 'Every earlier position keeps its letter, and position i gets a smaller one, so no other deletion can do better.', 'The two slices skip exactly index i.', 'Building candidates for later positions is unnecessary: they keep the bigger letter at i.', 'Greedy choice at the first improvable position.'),
      N(7, 'Returns the string without its last letter.', 'The letters never decrease, so any deletion moves a letter that is no smaller forward; dropping the last gives a prefix, which sorts first.', 'slice(0, length - 1) keeps all but the final letter.', 'Keeping the string unchanged is worse, because a proper prefix is always smaller.', 'The fallback when no descent exists.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One left-to-right scan finds the first descent; building the answer copies the string once (O(1) extra if you only report the index).' },
  },
  teaching: {
    statement: 'You get a word s made of lowercase letters. You may delete one letter from it, or leave it as it is. Return the result that comes first in dictionary order (a word that is a prefix of another comes before it).',
    inputFormat: 's: a string of 2 or more lowercase letters a–z.',
    outputFormat: 'One string: the smallest result in dictionary order.',
    intuition: 'Dictionary order is decided at the first position where two strings differ. To make the result small, change the earliest position you can, and change it to something smaller. Deleting letter i shifts s[i + 1] into position i, which helps only when s[i] > s[i + 1]. The first such i is the earliest helpful change.',
    bruteForce: 'Build all n strings with one letter removed, compare each with the original and with each other, keep the smallest: O(n²).',
    optimal: 'Find the first i with s[i] > s[i + 1] and delete s[i]; if the letters never go down, delete the last letter. One scan: O(n).',
    edgeCases: ['Letters never decrease (like "abcz") → delete the last letter.', 'All letters equal (like "aaaa") → deleting any one gives the same result; the last is fine.', 'The first two letters already drop (like "ba") → delete the first letter.', 'Two letters only → the result is a single letter.'],
    mistakes: ['Returning the string unchanged when the letters never decrease: a shorter prefix is always smaller.', 'Deleting the biggest letter overall instead of the first one that is larger than its neighbour.', 'Using >= so that an equal pair triggers the deletion too early.'],
    hints: ['Where does dictionary order first look when comparing two strings?', 'Deleting letter i replaces it with the letter after it. When does that make position i smaller?'],
    interview: 'State the exchange argument: the earliest position you can lower wins, and only a drop s[i] > s[i + 1] lowers position i. Remember the no-drop case, and mention that the stack form of this idea generalises to deleting k letters.',
  },
  examples: [
    { name: 'A drop in the middle', raw: { s: 'abdcz' }, why: 'The first drop is d → c, so deleting d gives "abcz".' },
    { name: 'Letters never decrease', raw: { s: 'acfx' }, why: 'No drop exists, so the last letter goes: "acf".' },
    { name: 'All the same letter', raw: { s: 'bbb' }, why: 'Every deletion gives "bb"; the fallback deletes the last letter.' },
    { name: 'Drop at the very start', raw: { s: 'ca' }, why: 'The smallest size: deleting c leaves "a".' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const letters = rand() < 0.5 ? 'abc' : 'abcdefgh';
    let s = '';
    for (let i = 0; i < n; i++) s += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    return { s };
  },
});
