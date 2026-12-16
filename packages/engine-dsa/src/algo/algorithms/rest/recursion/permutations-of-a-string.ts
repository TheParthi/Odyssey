import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns every different arrangement of the letters of s, in alphabetical order',
  's',
  'A plain function with one inner recursive helper; the helper shares the used flags and the results.',
  'Arrangement problems: seating orders, schedules, anagrams, brute-force over orderings.',
);

/** The letters (used ones marked done) and the arrangement built so far. */
function permPic(v: Vars, input: In): Viz {
  const letters = Array.isArray(v['chars']) ? (v['chars'] as string[]).join('') : input.s;
  const used = Array.isArray(v['used']) ? (v['used'] as boolean[]).flatMap((u, i) => (u ? [i] : [])) : [];
  const hot = typeof v['i'] === 'number' ? [v['i']] : [];
  const path = typeof v['path'] === 'string' ? v['path'] : '';
  return textViz(
    [
      { label: 'letters', text: letters, done: used, hot },
      { label: 'path', text: path },
    ],
    'letters (used ones done, the one being tried lit) and the arrangement so far',
  );
}

/** Every arrangement by repeatedly stepping to the next one in order (no recursion). */
function oracle({ s }: In): string[] {
  const a = s.split('').sort();
  const out = [a.join('')];
  for (;;) {
    let i = a.length - 2;
    while (i >= 0 && (a[i] ?? '') >= (a[i + 1] ?? '')) i--;
    if (i < 0) return out;
    let j = a.length - 1;
    while ((a[j] ?? '') <= (a[i] ?? '')) j--;
    [a[i], a[j]] = [a[j] ?? '', a[i] ?? ''];
    const tail = a.splice(i + 1).reverse();
    a.push(...tail);
    out.push(a.join(''));
  }
}

export const permutationsOfAString = problem<In, string[]>({
  id: 'permutations-of-a-string',
  title: 'Permutations of a String',
  source: restCredit(222, 'Permutations of a String', [
    page('TakeUForward practice page: "Permutations of a String"', 'https://takeuforward.org/practice/dsa/permutations-of-a-string'),
    page('TakeUForward article: "Permutations of a String"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/permutations-of-a-string'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0222'],
  fields: [{ name: 's', label: 'Letters s', hint: '1 to 4 lowercase letters a–z; repeats are allowed.' }],
  limits: 's: 1–4 lowercase letters, repeats allowed. (The original allows 8 letters; four keeps every recursive call on screen within the step budget.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 4);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle,
  format: (o) => o.join(', '),
  pic: permPic,
  brute: {
    name: 'All orderings, then remove repeats and sort',
    idea: 'Build every ordering of the letter positions with used flags, collect the strings in a set so equal strings (from equal letters) count once, then sort the set. Simple, but repeated letters make many identical strings that are built only to be thrown away.',
    watch: ['path', 'i', 'used', 'found'],
    listing: `function solve({ s }) {
  const used = new Array(s.length).fill(false);
  const found = new Set();
  function build(path) {
    if (path.length === s.length) {
      found.add(path);
      return;
    }
    for (let i = 0; i < s.length; i++) {
      if (!used[i]) {
        used[i] = true;
        build(path + s[i]);
        used[i] = false;
      }
    }
  }
  build('');
  return [...found].sort();
}`,
    notes: [
      header,
      N(2, 'Creates one used flag per letter position, all false.', 'Each position may appear once in an arrangement; the flags say which are taken on the current path.', 'new Array(n).fill(false) makes n false values.', 'Removing letters from a copy of the string works too but copies at every call.', 'Backtracking over orderings with "taken" marks.'),
      N(3, 'Creates the set of finished arrangements.', 'Repeated letters produce the same string more than once; a set keeps one copy.', 'A Set of strings ignores a second add of an equal string.', 'An array plus an includes check would cost a scan per add.', 'Removing duplicates from generated results.'),
      N(4, 'Declares build(path): extends the arrangement path by every unused letter.', 'Each call fixes one more position of the arrangement.', 'path is the string built so far; its length is the depth.', 'Swapping letters in place is the other classic way to generate orderings.', 'The recursive step of permutation generation.'),
      N(5, 'Checks whether every letter has been placed.', 'A full-length path is one finished arrangement.', 'Compares path.length with s.length.', 'Counting placed letters separately would duplicate what the length already says.', 'The base case of a backtracking search.'),
      N(6, 'Adds the finished arrangement to the set.', 'It is one answer; the set drops it if it is already there.', 'found.add(path).', 'Pushing to an array would keep the duplicates.', 'Recording a leaf of the search.'),
      N(7, 'Returns to the caller to try other letters.', 'Nothing can be added after all letters are used.', 'A plain return ends this call.', 'Falling through to the loop would find every flag set and do nothing, more slowly.', 'Ending a branch at the base case.'),
      N(9, 'Tries each letter position for the next place.', 'Any unused letter may come next.', 'i runs over every index of s.', 'Looping over distinct letters only is what the optimal version does.', 'Choosing the next item of a permutation.'),
      N(10, 'Checks that position i is not already on the path.', 'A letter position can be used only once per arrangement.', 'used[i] is true while i is on the path.', 'Searching path for the letter fails when letters repeat.', 'Skipping taken items in backtracking.'),
      N(11, 'Marks position i as taken.', 'Deeper calls must not use it again.', 'Sets used[i] to true.', 'Passing a new flags array down would copy it at every call.', 'The "choose" step of choose, explore, unchoose.'),
      N(12, 'Places s[i] next and fills the remaining places.', 'Every arrangement that starts with path + s[i] comes from this call.', 'A recursive call with the longer path.', 'An explicit stack would need the flags saved per level.', 'The "explore" step of backtracking.'),
      N(13, 'Frees position i again.', 'Other branches at this level may use it in a later place.', 'Sets used[i] back to false.', 'Forgetting it leaves letters blocked and loses arrangements.', 'The "unchoose" step of backtracking.'),
      N(17, 'Starts the search with an empty arrangement.', 'The first call chooses the first letter.', 'build(\'\') with nothing placed yet.', 'Starting with each letter in an outer loop repeats the loop already inside build.', 'Kicking off a recursive search.'),
      N(18, 'Returns the distinct arrangements in alphabetical order.', 'The set has no repeats but its order follows generation, so it is sorted.', 'Spread the set into an array and sort; all strings have the same length, so the default sort is alphabetical.', 'Sorting the letters first would make the order alphabetical without this sort.', 'Normalising the output of a search.'),
    ],
    complexity: { time: 'O(n × n! × log(n!))', space: 'O(n × n!)', reason: 'All n! orderings are built (each O(n) long), even repeated ones; sorting up to n! strings adds the log(n!) factor. The set holds up to n! strings of length n.' },
  },
  optimal: {
    name: 'Sort the letters, skip repeated choices',
    idea: 'Sort the letters so equal ones sit side by side. At each place, use a letter only if it is the first unused copy of its value: a second copy would start exactly the same arrangements again. Trying letters in sorted order also produces the answers already in alphabetical order.',
    watch: ['chars', 'path', 'i', 'used', 'out'],
    listing: `function solve({ s }) {
  const chars = s.split('').sort();
  const used = new Array(chars.length).fill(false);
  const out = [];
  function build(path) {
    if (path.length === chars.length) {
      out.push(path);
      return;
    }
    for (let i = 0; i < chars.length; i++) {
      if (used[i]) {
        continue;
      }
      if (i > 0 && chars[i] === chars[i - 1] && !used[i - 1]) {
        continue;
      }
      used[i] = true;
      build(path + chars[i]);
      used[i] = false;
    }
  }
  build('');
  return out;
}`,
    notes: [
      header,
      N(2, 'Splits s into letters and sorts them.', 'Sorted, equal letters are neighbours, and trying letters left to right yields arrangements in alphabetical order.', 'split(\'\') gives single letters; sort orders them alphabetically.', 'Counting each letter in a map and choosing by distinct letter is another way to avoid repeats.', 'Generating distinct permutations of a multiset.'),
      N(3, 'Creates one used flag per sorted letter, all false.', 'The flags tell which copies are on the current path.', 'new Array(n).fill(false).', 'A bitmask number would do the same for short strings.', 'Backtracking with "taken" marks.'),
      N(4, 'Creates the list of finished arrangements.', 'Every arrangement is found exactly once, so a plain array is enough.', 'An empty array that leaves are pushed onto.', 'A set is not needed: no duplicate is ever built.', 'Collecting results of a search.'),
      N(5, 'Declares build(path): extends path by each allowed letter.', 'Each call fixes the next place of the arrangement.', 'path holds the letters placed so far.', 'Swapping in place with a "seen at this level" set is the other usual way.', 'The recursive step of permutation generation.'),
      N(6, 'Checks whether every letter has been placed.', 'A full-length path is a finished arrangement.', 'Compares path.length with chars.length.', 'A separate depth counter would repeat the same fact.', 'The base case of a backtracking search.'),
      N(7, 'Adds the finished arrangement to the answers.', 'It is new: the skip rule below stops any repeat being built.', 'out.push(path) appends the string.', 'A set here would only hide a bug in the skip rule.', 'Recording a leaf of the search.'),
      N(8, 'Returns to try other letters at the level above.', 'No letters remain to place.', 'A plain return ends the call.', 'Falling through would scan flags that are all set.', 'Ending a branch at the base case.'),
      N(10, 'Tries each letter for the next place, in sorted order.', 'Sorted order makes the answers come out alphabetically.', 'i runs over every index of chars.', 'Looping over distinct letters with counts avoids the skip test.', 'Choosing the next item of a permutation.'),
      N(11, 'Checks whether letter i is already on the path.', 'Each copy may be used once per arrangement.', 'used[i] is true while i is on the path.', 'Checking path for the letter fails when letters repeat.', 'Skipping taken items in backtracking.'),
      N(12, 'Skips a letter that is already placed.', 'Using it twice would make an arrangement with too many copies.', 'continue moves to the next i.', 'Nesting the rest of the loop in an else works the same.', 'Pruning an illegal choice.'),
      N(14, 'Checks whether letter i equals the one before it while that earlier copy is still unused.', 'Choosing this copy would start exactly the arrangements the earlier copy already started at this place.', 'Equal neighbours after sorting; the earlier copy unused means it was tried here and released.', 'A per-level set of letters tried here is an equal-strength alternative.', 'Removing duplicate branches in permutations of repeated items.'),
      N(15, 'Skips the repeated copy.', 'Its subtree would only repeat answers already produced.', 'continue moves to the next i.', 'Generating and deduplicating afterwards is the brute force.', 'Pruning a duplicate branch.'),
      N(17, 'Marks letter i as taken.', 'Deeper calls must not use this copy again.', 'used[i] becomes true.', 'Copying the flags per call would cost O(n) each time.', 'The "choose" step of backtracking.'),
      N(18, 'Places chars[i] next and fills the remaining places.', 'Every arrangement starting with path + chars[i] comes from this call.', 'A recursive call with the longer path.', 'An explicit stack would need the flags saved per level.', 'The "explore" step of backtracking.'),
      N(19, 'Frees letter i again.', 'Later choices at this level may place it further along.', 'used[i] back to false.', 'Without it letters stay blocked and arrangements are lost.', 'The "unchoose" step of backtracking.'),
      N(22, 'Starts the search with an empty arrangement.', 'The first call chooses the first letter.', 'build(\'\') with nothing placed yet.', 'An outer loop over first letters would repeat the inner loop\'s work.', 'Kicking off a recursive search.'),
      N(23, 'Returns the arrangements, already distinct and in order.', 'Sorted letters tried left to right give alphabetical output, and the skip rule removed repeats.', 'out as built; no sort needed.', 'Sorting again would be harmless but wasted.', 'Returning results that are ordered by construction.'),
    ],
    complexity: { time: 'O(n × n!)', space: 'O(n × n!)', reason: 'At most n! arrangements are built, each of length n, and no branch is repeated; the answers themselves take O(n × n!) memory and the recursion is n deep.' },
  },
  teaching: {
    statement: 'Given a short word s of lowercase letters, list every different way to arrange all of its letters. If a letter appears more than once, equal arrangements are listed only once. Give the list in alphabetical order.',
    inputFormat: 's: a word of lowercase letters a–z (letters may repeat).',
    outputFormat: 'All distinct arrangements of the letters of s, in alphabetical order, separated by commas.',
    intuition: 'Fill the places one at a time: for the first place try every letter, and for each choice fill the rest the same way. Equal letters are interchangeable, so for each place only the first unused copy of a letter needs trying.',
    bruteForce: 'Generate all n! orderings of the positions, put the strings in a set to drop repeats, then sort: O(n × n! × log(n!)).',
    optimal: 'Sort the letters and backtrack, skipping a letter that equals its unused left neighbour. Each distinct arrangement is built once, in alphabetical order: O(n × n!).',
    edgeCases: ['A single letter has exactly one arrangement, itself.', 'All letters the same (like "zzz") gives one arrangement.', 'All letters different gives n! arrangements.', 'Two pairs of equal letters (like "abab") give 4!/(2!·2!) = 6.'],
    mistakes: ['Returning repeats when letters are equal.', 'Skipping a copy when the earlier equal copy IS used (that removes real answers); the rule needs the earlier copy unused.', 'Forgetting to clear the used flag after the recursive call.', 'Assuming generation order is alphabetical without sorting the letters first.'],
    hints: ['If two letters are equal, does it matter which copy goes in a given place?', 'After sorting, how can you tell that a copy is a repeat of a choice already tried at this place?', 'Does trying letters in sorted order give the answers in sorted order?'],
    interview: 'Confirm whether repeats should be removed and whether order matters. Start with used-flag backtracking plus a set, then remove the set with the sorted-neighbour skip rule. Mention that the output size, n!, bounds every method.',
  },
  examples: [
    { name: 'One repeated letter', raw: { s: 'ebe' }, why: 'Six orderings of positions but only three different words: bee, ebe, eeb. The skip rule fires for the second e.' },
    { name: 'All different', raw: { s: 'tow' }, why: 'Three different letters give 3! = 6 words, none skipped.' },
    { name: 'Single letter', raw: { s: 'q' }, why: 'The smallest case: one word, the letter itself.' },
    { name: 'Two pairs', raw: { s: 'noon' }, why: 'Two n and two o: 4!/(2!·2!) = 6 distinct words out of 24 orderings.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    return { s: randWord(rand, n, rand() < 0.5 ? 'ab' : 'abcdef') };
  },
});
