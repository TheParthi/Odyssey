import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, doocs, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const LIMIT = 4;

const header = solveNote(
  'returns every different palindrome that uses all the letters of s exactly once, in alphabetical order',
  's',
  'A plain function with one inner recursive helper that shares the used flags, the path and the results.',
  'Rearrangement problems with a symmetry rule: palindromes, mirrored codes, balanced layouts.',
);

/** The letters being arranged (used ones done, the one tried lit) and the path built so far. */
function palPic(v: Vars, input: In): Viz {
  const pool = Array.isArray(v['half']) ? (v['half'] as string[]).join('') : Array.isArray(v['letters']) ? (v['letters'] as string[]).join('') : input.s;
  const used = Array.isArray(v['used']) ? (v['used'] as boolean[]).flatMap((u, i) => (u ? [i] : [])) : [];
  const hot = typeof v['i'] === 'number' ? [v['i']] : [];
  const path = typeof v['path'] === 'string' ? v['path'] : '';
  const rows = [
    { label: Array.isArray(v['half']) ? 'half' : 'letters', text: pool, done: used, hot },
    { label: 'path', text: path },
  ];
  if (typeof v['mid'] === 'string' && v['mid'] !== '') rows.push({ label: 'middle', text: v['mid'] });
  return textViz(rows, 'letters (used ones done, the one being tried lit) and the arrangement so far');
}

/** Every ordering by inserting each letter into every gap of the orderings so far, then the palindromes. */
function oracle({ s }: In): string[] {
  let all = new Set<string>(['']);
  for (const ch of s) {
    const next = new Set<string>();
    for (const w of all) for (let g = 0; g <= w.length; g++) next.add(w.slice(0, g) + ch + w.slice(g));
    all = next;
  }
  return [...all].filter((w) => w === w.split('').reverse().join('')).sort();
}

export const palindromePermutationIi = problem<In, string[]>({
  id: 'palindrome-permutation-ii',
  title: 'Palindrome Permutation II',
  source: restCredit(788, 'Palindrome Permutation II', [
    page('TakeUForward practice page: "Palindrome Permutation II"', 'https://takeuforward.org/practice/dsa/palindrome-permutation-ii'),
    doocs(267, 'Palindrome Permutation II'),
    leetcode('palindrome-permutation-ii', 267, 'Palindrome Permutation II'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0788'],
  fields: [{ name: 's', label: 'Letters s', hint: `1 to ${String(LIMIT)} lowercase letters a–z; repeats are allowed.` }],
  limits: `s: 1–${String(LIMIT)} lowercase letters. (The original allows 16 letters; ${String(LIMIT)} keeps the try-every-ordering brute force inside the step budget.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', LIMIT);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle,
  format: (o) => (o.length === 0 ? '(none)' : [...o].sort().join(', ')),
  pic: palPic,
  brute: {
    name: 'Every distinct ordering, keep the palindromes',
    idea: 'Sort the letters and build every distinct ordering with used flags, skipping a letter equal to an unused one just before it so repeats are not rebuilt. At each full ordering, keep it if it reads the same backwards. Correct, but most orderings are not palindromes and are built only to be thrown away.',
    watch: ['letters', 'used', 'path', 'i', 'out'],
    listing: `function solve({ s }) {
  const letters = s.split('').sort();
  const used = new Array(letters.length).fill(false);
  const out = [];
  let path = '';
  function build() {
    if (path.length === letters.length) {
      if (path === path.split('').reverse().join('')) out.push(path);
      return;
    }
    for (let i = 0; i < letters.length; i++) {
      if (used[i] || (i > 0 && letters[i] === letters[i - 1] && !used[i - 1])) continue;
      used[i] = true;
      path += letters[i];
      build();
      path = path.slice(0, -1);
      used[i] = false;
    }
  }
  build();
  return out;
}`,
    notes: [
      header,
      N(2, 'Sorts the letters into a list, letters.', 'Equal letters side by side make repeated orderings easy to skip.', 'split gives single characters; sort puts them in alphabetical order.', 'A set of finished strings would also remove repeats, after building them.', 'Distinct permutations of a multiset.'),
      N(3, 'Marks every letter as not used yet, used.', 'Each position of letters may appear once in an ordering.', 'An array of false, one flag per letter.', 'Removing letters from a list and putting them back costs copies.', 'Backtracking over choices that may be used once.'),
      N(4, 'Starts the list of answers, out.', 'Palindromes are collected here as they are found.', 'A new empty array literal.', 'A set would also work but is not needed with the skip rule.', 'Collecting results in a search.'),
      N(5, 'Starts the ordering being built, path, empty.', 'Letters are appended and removed as the search goes down and back.', 'One shared string, changed in place by the helper.', 'Passing a new string to each call avoids the undo line but copies more.', 'Backtracking with one shared partial answer.'),
      N(6, 'Declares build, which extends path by one more letter.', 'Each call level chooses the letter for the next position.', 'It reads and changes the shared letters, used, path and out.', 'An explicit stack of states would avoid recursion.', 'Recursive generation of orderings.'),
      N(7, 'Checks whether path already uses every letter.', 'A full ordering is ready to be tested.', 'The path length equals the number of letters.', 'Counting used flags would give the same answer more slowly.', 'The base case of a permutation search.'),
      N(8, 'Keeps path if it reads the same backwards.', 'Only palindromes are answers; every other ordering is wasted work.', 'The reversed text is built and compared with path.', 'Comparing letters from both ends avoids building the reverse.', 'Filtering complete candidates.'),
      N(9, 'Returns to the caller to try other letters.', 'Nothing longer than a full ordering exists.', 'return ends this call; the caller undoes its letter.', 'Falling through to the loop would find every letter used anyway.', 'Ending a base case.'),
      N(11, 'Tries each letter position i for the next place.', 'Every unused letter could come next.', 'i runs over all letter positions.', 'Looping over distinct letters with counts does the same with fewer skips.', 'The choice loop of backtracking.'),
      N(12, 'Skips a used letter, or a letter equal to an unused one just before it.', 'Using equal letters in only one order stops the same string being built twice.', 'used[i] or (same as the previous letter and that one is still unused) → continue.', 'Without the second part, "aab" would build "aab" twice.', 'Removing duplicate permutations.'),
      N(13, 'Marks letter i as used.', 'It cannot appear again deeper in this ordering.', 'Sets its flag to true.', 'Removing it from the list would need it put back in the same place.', 'Choosing in backtracking.'),
      N(14, 'Appends letter i to path.', 'This letter takes the next position.', 'String concatenation onto the shared path.', 'An array path with push and pop is the same idea.', 'Extending the partial answer.'),
      N(15, 'Recurses to fill the next position.', 'The rest of the ordering is built the same way.', 'A call to build with the shared state.', 'Loops nested by hand would fix the length in advance.', 'Exploring after a choice.'),
      N(16, 'Removes the last letter from path.', 'The next value of i must start from the same shorter path.', 'slice(0, -1) drops the final character.', 'Keeping a copy of path before appending also works.', 'Undoing a choice when backtracking.'),
      N(17, 'Marks letter i as free again.', 'Other orderings may use it at a later position.', 'Sets its flag back to false.', 'Forgetting this would lose all orderings after the first.', 'Undoing a choice when backtracking.'),
      N(20, 'Starts the search from the empty path.', 'The helper fills position 0 first.', 'One call; everything else happens inside it.', 'An iterative version would need its own stack.', 'Kicking off a recursive search.'),
      N(21, 'Returns the palindromes found, in alphabetical order.', 'Sorted letters and the in-order loop build orderings alphabetically.', 'The out array, possibly empty.', 'Sorting out at the end would also guarantee the order.', 'Returning collected results.'),
    ],
    complexity: { time: 'O(n · n!)', space: 'O(n)', reason: 'Up to n! distinct orderings are built, each checked in O(n); the path, flags and recursion depth are O(n), apart from the answers themselves.' },
  },
  optimal: {
    name: 'Count letters, arrange only the left half',
    idea: 'A palindrome is a left half, an optional middle letter and the mirror of the left half. Count each letter: if more than one letter has an odd count there is no answer. Otherwise every letter gives half its count to the left half, the odd one (if any) becomes the middle, and only the distinct orderings of the half are built and mirrored.',
    watch: ['count', 'ch', 'c', 'mid', 'halfText', 'half', 'used', 'path', 'i', 'out'],
    listing: `function solve({ s }) {
  const count = new Map();
  for (const ch of [...s].sort()) {
    count.set(ch, (count.get(ch) ?? 0) + 1);
  }
  let mid = '';
  let halfText = '';
  for (const [ch, c] of count) {
    if (c % 2 === 1 && mid !== '') {
      return [];
    }
    if (c % 2 === 1) {
      mid = ch;
    }
    halfText += ch.repeat(Math.floor(c / 2));
  }
  const half = halfText.split('');
  const used = new Array(half.length).fill(false);
  const out = [];
  let path = '';
  function build() {
    if (path.length === half.length) {
      out.push(path + mid + path.split('').reverse().join(''));
      return;
    }
    for (let i = 0; i < half.length; i++) {
      if (used[i] || (i > 0 && half[i] === half[i - 1] && !used[i - 1])) continue;
      used[i] = true;
      path += half[i];
      build();
      path = path.slice(0, -1);
      used[i] = false;
    }
  }
  build();
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts a map from each letter to how often it appears, count.', 'Whether a palindrome exists depends only on these counts.', 'A Map keeps keys in the order they were first added.', 'An array of 26 counters works too but shows many zeros.', 'Frequency counting.'),
      N(3, 'Walks the letters of s in alphabetical order, ch.', 'Adding letters in order makes the map, and later the half, alphabetical.', '[...s] splits the string into letters; sort orders them.', 'Sorting the half later gives the same order.', 'Counting with a predictable key order.'),
      N(4, 'Adds one to the count of ch.', 'Each occurrence must be counted.', 'get returns undefined for a new letter, so ?? 0 starts it at zero.', 'An if (!count.has(ch)) before setting is the same in two lines.', 'Updating a frequency map.'),
      N(6, 'Starts the middle letter, mid, as empty.', 'Only an odd-count letter can sit in the middle, and at most one may.', 'An empty string means "no middle letter".', 'A counter of odd letters plus a variable works too.', 'Remembering a single special item.'),
      N(7, 'Starts the left-half letters, halfText, as empty.', 'Each letter gives half of its copies to the left side.', 'A string grown letter by letter.', 'An array with push does the same.', 'Building a reduced problem.'),
      N(8, 'Walks the letters with their counts, ch and c.', 'Each letter decides the middle and its share of the half.', 'for … of over a Map yields [key, value] pairs in insertion order.', 'Iterating Object.entries of a plain object is similar.', 'Visiting a frequency table.'),
      N(9, 'Checks for a second letter with an odd count.', 'A palindrome has at most one unpaired letter, in the middle.', 'c is odd and mid is already taken.', 'Counting odd letters first and testing > 1 is the same test.', 'The palindrome-possible test.'),
      N(10, 'Returns an empty list: no palindrome can be made.', 'Two unpaired letters cannot both sit in the middle.', 'An empty array is the "none" answer.', 'Building orderings anyway would find nothing after much work.', 'Early exit on an impossible input.'),
      N(12, 'Checks whether this letter has an odd count.', 'Its spare copy goes in the middle.', 'The remainder of c by 2.', 'The previous line already handled a second odd letter.', 'Placing the unpaired letter.'),
      N(13, 'Makes ch the middle letter.', 'Its extra copy cannot be mirrored, so it sits in the centre.', 'A plain assignment.', 'Leaving it out would drop a letter from the answer.', 'Placing the unpaired letter.'),
      N(15, 'Adds half of the copies of ch to the left half.', 'The other half will appear in the mirror.', 'repeat with Math.floor(c / 2) copies; an odd count loses its middle copy.', 'Pushing letters one by one in a loop does the same.', 'Halving a symmetric problem.'),
      N(17, 'Splits the half into a list of letters, half.', 'The search picks letters by position.', 'split gives single characters, already in alphabetical order.', 'Working on the string with indices is the same.', 'Preparing a multiset for permutation.'),
      N(18, 'Marks every half letter as unused.', 'Each copy can appear once in the left half.', 'An array of false, one per letter.', 'Counts per letter could replace the flags.', 'Backtracking over single-use choices.'),
      N(19, 'Starts the list of palindromes, out.', 'Each full left half becomes one answer.', 'A new empty array literal.', 'A set is not needed: the skip rule prevents repeats.', 'Collecting results in a search.'),
      N(20, 'Starts the left half being built, path.', 'Letters are appended and removed as the search goes.', 'One shared string, changed by the helper.', 'Passing new strings down avoids undo lines but copies more.', 'Backtracking with one shared partial answer.'),
      N(21, 'Declares build, which extends the left half by one letter.', 'Each call level picks the next letter of the half.', 'It changes the shared used, path and out.', 'An explicit stack could replace the recursion.', 'Recursive generation of orderings.'),
      N(22, 'Checks whether the left half is complete.', 'A full half fixes the whole palindrome.', 'path is as long as half.', 'Counting used flags is slower and says the same.', 'The base case of the search.'),
      N(23, 'Adds the half, the middle and the mirrored half as one answer.', 'That string uses every letter and reads the same both ways, by construction.', 'Reversing path gives the right side; no palindrome check is needed.', 'Building the whole string and checking it, as the brute force does, wastes work.', 'Turning a half answer into a whole one.'),
      N(24, 'Returns to try other letters for earlier positions.', 'Nothing longer than a full half exists.', 'return ends this call.', 'Continuing would find every letter used.', 'Ending a base case.'),
      N(26, 'Tries each half letter i for the next position.', 'Any unused letter could come next.', 'i runs over the half positions.', 'Looping over distinct letters with counts is an alternative.', 'The choice loop of backtracking.'),
      N(27, 'Skips a used letter, or a repeat of an unused letter just before it.', 'Equal letters are used in one fixed order, so no half is built twice.', 'continue moves on to the next i.', 'Without the skip, "nnoo" would build "noon" twice.', 'Removing duplicate permutations.'),
      N(28, 'Marks letter i as used.', 'It cannot appear again in this half.', 'Sets its flag to true.', 'Splicing it out of the list would need putting back.', 'Choosing in backtracking.'),
      N(29, 'Appends letter i to the half.', 'This letter takes the next position.', 'String concatenation onto path.', 'An array path with push and pop is the same.', 'Extending the partial answer.'),
      N(30, 'Recurses to fill the next position.', 'The rest of the half is built the same way.', 'A call to build with the shared state.', 'Fixed nested loops would need the length in advance.', 'Exploring after a choice.'),
      N(31, 'Removes the last letter from the half.', 'The next i must start from the same shorter path.', 'slice(0, -1) drops the final character.', 'Saving path before appending also works.', 'Undoing a choice when backtracking.'),
      N(32, 'Marks letter i as free again.', 'Later orderings may use it in another position.', 'Sets its flag back to false.', 'Forgetting it would stop after the first answer.', 'Undoing a choice when backtracking.'),
      N(35, 'Starts the search from an empty half.', 'The helper fills position 0 first.', 'One call; the work happens inside it.', 'An iterative version would need its own stack.', 'Kicking off a recursive search.'),
      N(36, 'Returns the palindromes, in alphabetical order.', 'Halves are built alphabetically, and equal-length palindromes compare by their halves first.', 'The out array (a single empty half gives just the middle letter).', 'Sorting at the end also guarantees the order.', 'Returning collected results.'),
    ],
    complexity: { time: 'O(n · (n/2)!)', space: 'O(n)', reason: 'Counting is O(n); at most (n/2)! distinct halves are built, each turned into an n-letter answer. The counts, flags, path and recursion depth take O(n), apart from the answers.' },
  },
  teaching: {
    statement: 'Given a string of lowercase letters, list every different palindrome that uses all of its letters, each letter exactly as often as it appears in the string. If no such palindrome exists, return an empty list. List the answers in alphabetical order.',
    inputFormat: 's: a string of lowercase letters a–z.',
    outputFormat: 'The palindromes in alphabetical order, separated by commas, or "(none)" when there are none.',
    intuition: 'A palindrome mirrors around its centre, so every letter appears in pairs except perhaps one middle letter. Decide the left half and the right half is forced. So count letters, reject inputs with more than one odd count, and permute only the left half.',
    bruteForce: 'Build every distinct ordering of all the letters and keep those that read the same backwards: up to n! orderings, each checked in O(n).',
    optimal: 'Count letters; at most one odd count is allowed. Build the distinct orderings of the half letters (with the skip-equal-neighbour rule) and mirror each around the middle letter: (n/2)! halves at most.',
    edgeCases: ['A single letter → the answer is that letter.', 'Two or more letters with odd counts → no palindrome, an empty list.', 'All letters equal → exactly one palindrome.', 'An even length with every count even → no middle letter.'],
    mistakes: ['Producing the same palindrome twice when letters repeat.', 'Forgetting the middle letter when one count is odd.', 'Allowing two odd-count letters and building broken strings.'],
    hints: ['Which letters can sit in the middle of a palindrome?', 'Once the left half is fixed, how many choices are left for the right half?', 'How do you avoid building the same arrangement twice when letters repeat?'],
    interview: 'Start from the "at most one odd count" test (Palindrome Permutation I), then explain why permuting the half is enough. Mention the duplicate-skip rule for permutations of a multiset and the (n/2)! bound.',
  },
  examples: [
    { name: 'Odd length with a middle letter', raw: { s: 'xyy' }, why: 'Counts x1 y2: x is the middle and the half is "y", giving yxy only.' },
    { name: 'Even length, no middle', raw: { s: 'nnoo' }, why: 'Both counts are even; the half "no" orders as no and on, giving noon and onno.' },
    { name: 'No palindrome possible', raw: { s: 'dog' }, why: 'Three letters each appear once, so more than one is unpaired.' },
    { name: 'Single letter', raw: { s: 'z' }, why: 'The smallest input: the letter itself is a palindrome.' },
    { name: 'All the same letter', raw: { s: 'cccc' }, why: 'Only one arrangement exists; the skip rule stops it being built more than once.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, LIMIT);
    const letters = rand() < 0.5 ? 'ab' : rand() < 0.5 ? 'abc' : 'abcdef';
    return { s: randWord(rand, n, letters) };
  },
});
