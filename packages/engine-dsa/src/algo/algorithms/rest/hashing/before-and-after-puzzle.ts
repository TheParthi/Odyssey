import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly phrases: string[];
}

const MAX_PHRASES = 6;
const MAX_WORDS = 4;
const MAX_LEN = 6;
const POOL = ['red', 'apple', 'pie', 'time', 'out', 'side', 'car'];

const header = solveNote(
  'returns every distinct phrase made by joining two different phrases where the first ends with the word the second starts with, sorted',
  'phrases, a list of short phrases of lowercase words separated by single spaces',
  'A plain function fits: a list goes in and a sorted list of strings comes out.',
  'Chaining items whose end matches another\'s start: word chains, route legs, compound-word games.',
);

function parsePhrases(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('phrases', 'Enter at least one phrase: lowercase words separated by spaces, one phrase per line (or separated by ;).');
  if (lines.length > MAX_PHRASES) return err('phrases', `${S(lines.length)} phrases is over the limit of ${S(MAX_PHRASES)}.`);
  const out: string[] = [];
  for (const [k, line] of lines.entries()) {
    const words = line.split(/\s+/);
    const at = `Phrase ${S(k + 1)} ("${line}")`;
    if (words.length > MAX_WORDS) return err('phrases', `${at} has ${S(words.length)} words; the limit is ${S(MAX_WORDS)}.`);
    for (const w of words) {
      if (!/^[a-z]+$/.test(w)) return err('phrases', `${at}: "${w}" is not made of lowercase letters a–z only.`);
      if (w.length > MAX_LEN) return err('phrases', `${at}: "${w}" is longer than ${S(MAX_LEN)} letters.`);
    }
    out.push(words.join(' '));
  }
  return { ok: true, input: { phrases: out } };
}

export const beforeAndAfterPuzzle = problem<In, string[]>({
  id: 'before-and-after-puzzle',
  title: 'Before and After Puzzle',
  source: restCredit(627, 'Before and After Puzzle', [
    tufPage('before-and-after-puzzle', 'Before and After Puzzle'),
    doocs(1181, 'Before and After Puzzle'),
    leetcode('before-and-after-puzzle', 1181, 'Before and After Puzzle'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0627'],
  fields: [
    {
      name: 'phrases',
      label: 'Phrases',
      hint: `One phrase per line (or separated by ;): lowercase words separated by spaces. 1 to ${S(MAX_PHRASES)} phrases of 1 to ${S(MAX_WORDS)} words, each word up to ${S(MAX_LEN)} letters.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_PHRASES)} phrases of 1–${S(MAX_WORDS)} words, each word 1–${S(MAX_LEN)} lowercase letters. (The original allows 100 phrases of up to 100 characters.)`,
  parse: (raw) => parsePhrases(raw['phrases']),
  oracle({ phrases }) {
    const results: string[] = [];
    phrases.forEach((a, i) => {
      phrases.forEach((b, j) => {
        if (i === j) return;
        const lastA = a.slice(a.lastIndexOf(' ') + 1);
        const cut = b.indexOf(' ');
        const firstB = cut < 0 ? b : b.slice(0, cut);
        if (lastA !== firstB) return;
        const merged = cut < 0 ? a : `${a} ${b.slice(cut + 1)}`;
        if (!results.includes(merged)) results.push(merged);
      });
    });
    return results.sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
  },
  format: (o) => (o.length === 0 ? '(none)' : o.join(' | ')),
  pic(v, input) {
    const found = v['found'] instanceof Set ? [...(v['found'] as Set<string>)] : [];
    const byFirst = v['byFirst'] instanceof Map ? (v['byFirst'] as Map<string, number[]>) : null;
    const table = byFirst !== null && found.length === 0 ? [...byFirst].map(([w, js]) => [w, `starts phrase ${js.join(', ')}`] as const) : found.map((p, k) => [`#${S(k + 1)}`, p] as const);
    const i = typeof v['i'] === 'number' && v['i'] < input.phrases.length ? v['i'] : typeof v['j'] === 'number' && v['j'] < input.phrases.length ? v['j'] : null;
    const hot = typeof v['tail'] === 'string' ? v['tail'] : typeof v['head'] === 'string' ? v['head'] : null;
    return hashViz(
      input.phrases.map((p) => p.split(' ').length),
      table,
      i,
      hot,
      hot === null || byFirst === null ? null : byFirst.has(hot),
    );
  },
  brute: {
    name: 'Try every ordered pair of phrases',
    idea: 'For every ordered pair (i, j) with i ≠ j, split both phrases into words and compare the last word of phrase i with the first word of phrase j. On a match, join them, writing the shared word once, and add the result to a set so repeats collapse. Finally sort. n² pairs, each split again from scratch.',
    watch: ['i', 'j', 'a', 'b', 'found'],
    listing: `function solve({ phrases }) {
  const found = new Set();
  for (let i = 0; i < phrases.length; i++) {
    for (let j = 0; j < phrases.length; j++) {
      const a = phrases[i].split(' ');
      const b = phrases[j].split(' ');
      if (i !== j && a[a.length - 1] === b[0]) {
        found.add(a.concat(b.slice(1)).join(' '));
      }
    }
  }
  return [...found].sort();
}`,
    notes: [
      header,
      N(2, 'Starts found, the set of joined phrases.', 'Different pairs can produce the same text, and each result is listed once.', 'A Set ignores an add of text it already holds.', 'An array with an includes check before each push costs O(size) per add.', 'Collecting distinct results.'),
      N(3, 'Picks phrase i to go first.', 'Any phrase may be the "before" half.', 'i runs over every index.', 'Only phrases whose last word starts some other phrase can match; the optimal version uses that.', 'The outer loop of an all-ordered-pairs search.'),
      N(4, 'Picks phrase j to go second.', 'Order matters: "a b" + "b c" differs from "b c" + "a b", so both orders are tried.', 'j runs over every index, including i (skipped by the test below).', 'Starting j at i + 1 would miss the reversed pairs.', 'Enumerating ordered pairs.'),
      N(5, 'Splits phrase i into its words, a.', 'Its last word is what must match.', 'split(\' \') works because words are separated by single spaces.', 'Splitting every phrase once before the loops would save repeated work.', 'Tokenising a phrase.'),
      N(6, 'Splits phrase j into its words, b.', 'Its first word is what must match.', 'split(\' \') again, once per pair.', 'Precomputing first and last words is exactly the optimal version\'s saving.', 'Tokenising a phrase.'),
      N(7, 'Checks that the phrases differ and that a\'s last word equals b\'s first word.', 'A phrase may not be joined with itself, and the words must meet exactly.', 'a[a.length - 1] is the last word, b[0] the first; i !== j rules out the same phrase.', 'Comparing by text instead of index would wrongly forbid two equal phrases at different positions.', 'Testing a join condition on a pair.'),
      N(8, 'Joins the two phrases, writing the shared word once, and records the result.', 'This pair forms a valid puzzle answer.', 'a plus b without its first word, joined with spaces; the Set drops repeats.', 'String slicing on the raw text avoids splitting but needs care with one-word phrases.', 'Merging overlapping sequences.'),
      N(12, 'Returns the distinct results in sorted order.', 'The answer must be sorted, and a Set has no order of its own.', 'Spreading the Set into an array and sorting compares the strings character by character.', 'Sorting with localeCompare would treat letters case-insensitively, which is not needed here.', 'Turning a set of results into a sorted list.'),
    ],
    complexity: { time: 'O(n²·m + R log R·m)', space: 'O(n²·m)', reason: 'n² ordered pairs each split two phrases of up to m characters; up to n² results of length up to 2m are stored and sorted (R results).' },
  },
  optimal: {
    name: 'Index phrases by first word, look up each last word',
    idea: 'First build a hash map from each first word to the positions of the phrases that start with it. Then for each phrase take its last word and look it up: only the phrases listed there can follow it. Join each such pair (skipping the phrase itself), collect the results in a set and sort them. Pairs that cannot match are never touched.',
    watch: ['j', 'head', 'byFirst', 'i', 'tail', 'found'],
    listing: `function solve({ phrases }) {
  const byFirst = new Map();
  for (let j = 0; j < phrases.length; j++) {
    const head = phrases[j].split(' ')[0];
    if (!byFirst.has(head)) {
      byFirst.set(head, []);
    }
    byFirst.get(head).push(j);
  }
  const found = new Set();
  for (let i = 0; i < phrases.length; i++) {
    const words = phrases[i].split(' ');
    const tail = words[words.length - 1];
    for (const j of byFirst.get(tail) ?? []) {
      if (j !== i) {
        found.add(phrases[i] + phrases[j].slice(tail.length));
      }
    }
  }
  return [...found].sort();
}`,
    notes: [
      header,
      N(2, 'Starts byFirst, from a first word to the phrases that start with it.', 'Each phrase will then find its possible followers with one lookup.', 'A Map from word to a list of phrase positions.', 'Indexing by last word and looking up first words works just as well, mirrored.', 'Grouping items by a key for fast matching.'),
      N(3, 'Takes phrase j to index it.', 'Every phrase can be the second half of a join.', 'j runs over every index.', 'for…of with entries() gives the same pairs.', 'Building an index in one pass.'),
      N(4, 'Finds head, the first word of phrase j.', 'That is the word a preceding phrase must end with.', 'split(\' \')[0] takes the text before the first space (the whole phrase if there is none).', 'indexOf(\' \') plus slice avoids building the word list.', 'Extracting a key from a record.'),
      N(5, 'Checks whether head has no list yet.', 'The first phrase starting with this word needs a new list.', 'has is an O(1) map test.', 'get(head) ?? [] with a set afterwards does the same.', 'Create-if-missing on a map of lists.'),
      N(6, 'Creates an empty list for head.', 'Without it, the next line would have nothing to push to.', 'set stores a new array under the word.', 'A Set of positions would work; a list keeps them in order.', 'Lazily creating a group in an index.'),
      N(8, 'Adds j to the list of phrases starting with head.', 'Phrase j can follow any phrase that ends with head.', 'push appends the position.', 'Storing the phrase text instead of j would lose the "not itself" check.', 'Filling a group in an index.'),
      N(10, 'Starts found, the set of joined phrases.', 'Different pairs can produce the same text, and each result is listed once.', 'A Set ignores an add of text it already holds.', 'An array with includes before each push costs O(size) per add.', 'Collecting distinct results.'),
      N(11, 'Takes phrase i to go first.', 'Any phrase may be the "before" half.', 'i runs over every index.', 'Skipping phrases whose last word is not in byFirst happens naturally below.', 'Driving lookups from one side of a join.'),
      N(12, 'Splits phrase i into words.', 'Its last word decides which phrases can follow.', 'split(\' \') on single spaces.', 'lastIndexOf(\' \') plus slice avoids building the list.', 'Tokenising a phrase.'),
      N(13, 'Takes tail, the last word of phrase i.', 'It is the key to look up in byFirst.', 'words[words.length - 1] is the last word (the whole phrase if it has one word).', 'words.at(-1) says the same in newer JavaScript.', 'Extracting the lookup key.'),
      N(14, 'Takes each phrase j that starts with tail.', 'Only these phrases can follow phrase i.', 'byFirst.get(tail) is their list; ?? [] makes the loop do nothing when there is none.', 'Looping over all phrases and testing each is the brute force.', 'A hash join: probe the index with a key.'),
      N(15, 'Checks that j is not the same phrase as i.', 'A phrase may not be joined with itself.', 'Positions are compared, so two equal phrases at different positions may still join.', 'Comparing the texts would wrongly block equal phrases at different positions.', 'Excluding self-pairs in a join.'),
      N(16, 'Joins phrase i with phrase j minus its first word and records the result.', 'The shared word must appear only once.', 'phrases[j] starts with tail, so slicing off tail.length characters leaves " rest" or "".', 'Rebuilding from word arrays with concat and join works too, at a little more cost.', 'Merging overlapping sequences with string slicing.'),
      N(20, 'Returns the distinct results in sorted order.', 'The answer must be sorted, and a Set has no order of its own.', 'Spreading the Set into an array and sorting compares the strings character by character.', 'Inserting into a sorted structure as you go would avoid the final sort.', 'Turning a set of results into a sorted list.'),
    ],
    complexity: { time: 'O(n·m + R·m + R log R·m)', space: 'O(n + R·m)', reason: 'Indexing and splitting cost O(m) per phrase; only the R matching pairs are joined (R ≤ n²), then the results are sorted. The index takes O(n) entries and the results O(R·m) characters.' },
  },
  teaching: {
    statement: 'You get a list of phrases, each a few lowercase words separated by single spaces. Two different phrases (different positions in the list) can be chained when the last word of the first equals the first word of the second; the chain is the first phrase followed by the rest of the second, with the shared word written only once. Return every distinct chain you can make from an ordered pair of phrases, sorted alphabetically.',
    inputFormat: 'phrases: one phrase per line, lowercase words separated by single spaces.',
    outputFormat: 'The distinct chains in sorted order, separated by " | ", or "(none)" if no pair chains.',
    intuition: 'A chain only depends on the first phrase\'s last word and the second phrase\'s first word. Index the phrases by first word in a hash map; then each phrase looks up its last word and meets only the phrases that can follow it. A set removes repeated chains and a final sort orders them.',
    bruteForce: 'Try all n² ordered pairs, splitting both phrases each time, and keep matches in a set: O(n²·m) plus the sort.',
    optimal: 'Index phrases by first word, then probe with each last word, joining only matching pairs: O(n·m) to index plus the cost of the R matches and their sort.',
    edgeCases: ['A single phrase cannot chain with itself: the answer is empty.', 'A one-word phrase is both its own first and last word, so "pie" + "pie chart" gives "pie chart".', 'Two identical phrases at different positions can chain with each other.', 'Different pairs can yield the same chain; it is listed once.'],
    mistakes: ['Allowing a phrase to chain with itself.', 'Writing the shared word twice ("red apple apple pie").', 'Forgetting to remove duplicate chains, or forgetting to sort.'],
    hints: ['Which two words of a pair decide whether they chain?', 'If you could ask "which phrases start with this word?" in O(1), how many pairs would you still need to look at?'],
    interview: 'Clarify ordered pairs, the "different positions" rule and that output is distinct and sorted. Show the first-word index as a hash join and say the work now depends on the number of matches, not on n².',
  },
  examples: [
    { name: 'Chains both ways', raw: { phrases: 'red apple\napple pie\npie time\ntime out\nout red' }, why: 'Each phrase chains to the next, and the last chains back to the first; order matters.' },
    { name: 'Repeated chain listed once', raw: { phrases: 'car side\nside out\ncar side\nside' }, why: 'Equal phrases at different positions chain with each other, the one-word phrase "side" chains on both sides, and duplicate chains collapse to one.' },
    { name: 'Smallest case', raw: { phrases: 'a' }, why: 'One phrase of one letter: it may not chain with itself, so the answer is empty.' },
    { name: 'Nothing chains', raw: { phrases: 'red car\napple pie' }, why: 'No last word is anyone\'s first word, so the answer is empty.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_PHRASES);
    const phrases: string[] = [];
    for (let k = 0; k < n; k++) {
      const w = randInt(rand, 1, MAX_WORDS);
      phrases.push(Array.from({ length: w }, () => POOL[randInt(rand, 0, rand() < 0.6 ? 3 : POOL.length - 1)] ?? 'red').join(' '));
    }
    return { phrases: phrases.join('\n') };
  },
});
