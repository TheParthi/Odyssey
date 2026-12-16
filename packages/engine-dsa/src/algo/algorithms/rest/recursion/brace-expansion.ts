import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

const MAX_LEN = 20;
const MAX_WORDS = 24;

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns every word the brace pattern s can spell, in alphabetical order',
  's',
  'A plain function: first read the pattern into groups of choices, then combine the groups.',
  'Expanding templates: shell-style {a,b} patterns, product variants, test-case grids.',
);

function parseBraces(raw: string | undefined): Parsed<In> {
  const s = (raw ?? '').trim();
  if (s === '') return err('s', 'Enter a pattern of letters and {x,y} choices, such as b{a,o}t.');
  if (s.length > MAX_LEN) return err('s', `${String(s.length)} characters is over the limit of ${String(MAX_LEN)}.`);
  if (!/^[a-z{},]+$/.test(s)) return err('s', 'Only lowercase letters, curly braces { } and commas are accepted.');
  let words = 1;
  let i = 0;
  while (i < s.length) {
    const ch = s[i] ?? '';
    if (ch === '{') {
      const close = s.indexOf('}', i);
      if (close < 0) return err('s', `The brace opened at position ${String(i)} is never closed.`);
      const inner = s.slice(i + 1, close);
      if (inner.includes('{')) return err('s', 'Braces cannot be nested inside other braces.');
      const opts = inner.split(',');
      if (opts.some((o) => !/^[a-z]$/.test(o))) return err('s', `Inside {${inner}} each choice must be a single letter, with commas between choices.`);
      if (new Set(opts).size !== opts.length) return err('s', `{${inner}} repeats a letter; the choices in one pair of braces must all differ.`);
      words *= opts.length;
      i = close + 1;
    } else if (/^[a-z]$/.test(ch)) {
      i++;
    } else {
      return err('s', `"${ch}" at position ${String(i)} is outside any braces; only letters may stand there.`);
    }
  }
  if (words > MAX_WORDS) return err('s', `This pattern spells ${String(words)} words; the limit is ${String(MAX_WORDS)} so every step stays readable.`);
  return { ok: true, input: { s } };
}

/** The pattern with the reading position lit, and the word being built. */
function bracePic(v: Vars, input: In): Viz {
  const hot = typeof v['i'] === 'number' && v['i'] < input.s.length ? [v['i']] : [];
  const word = typeof v['path'] === 'string' ? v['path'] : typeof v['w'] === 'string' ? v['w'] + (typeof v['c'] === 'string' ? v['c'] : '') : '';
  return textViz(
    [
      { label: 'pattern', text: input.s, hot },
      { label: 'word', text: word },
    ],
    'the pattern (reading position lit) and the word being built',
  );
}

/** Cartesian product of the groups found by a regular expression, then sorted. */
function oracle({ s }: In): string[] {
  const groups = [...s.matchAll(/\{([^}]*)\}|([a-z])/g)].map((m) => (m[1] !== undefined ? m[1].split(',') : [m[2] ?? '']));
  return groups.reduce<string[]>((acc, g) => acc.flatMap((w) => g.map((c) => w + c)), ['']).sort();
}

export const braceExpansion = problem<In, string[]>({
  id: 'brace-expansion',
  title: 'Brace Expansion',
  source: restCredit(371, 'Brace Expansion', [
    page('TakeUForward practice page: "Brace Expansion"', 'https://takeuforward.org/practice/dsa/brace-expansion'),
    doocs(1087, 'Brace Expansion'),
    leetcode('brace-expansion', 1087, 'Brace Expansion'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0371'],
  fields: [{ name: 's', label: 'Pattern s', hint: `Letters and {x,y,...} choices of single letters, up to ${String(MAX_LEN)} characters and ${String(MAX_WORDS)} resulting words. Example shape: b{a,o}t.` }],
  limits: `s: 1–${String(MAX_LEN)} characters (lowercase letters, braces, commas), no nesting, distinct single-letter choices in each pair of braces, at most ${String(MAX_WORDS)} resulting words. (The original allows 50 characters; the word cap keeps every step on screen.)`,
  parse: (raw) => parseBraces(raw['s']),
  oracle,
  format: (o) => o.join(', '),
  pic: bracePic,
  brute: {
    name: 'Grow every word group by group, then sort',
    idea: 'Read the pattern into groups of choices. Start from one empty word; for each group, replace the word list by every word extended with every choice. The words come out in pattern order, not alphabetical order, so sort them at the end.',
    watch: ['i', 'close', 'groups', 'words', 'next', 'w', 'c'],
    listing: `function solve({ s }) {
  const groups = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === '{') {
      const close = s.indexOf('}', i);
      groups.push(s.slice(i + 1, close).split(','));
      i = close + 1;
    } else {
      groups.push([s[i]]);
      i++;
    }
  }
  let words = [''];
  for (const options of groups) {
    const next = [];
    for (const w of words) {
      for (const c of options) {
        next.push(w + c);
      }
    }
    words = next;
  }
  return words.sort();
}`,
    notes: [
      header,
      N(2, 'Creates the list of groups, one per position of the output words.', 'Each group holds the letters allowed at that position.', 'An array of arrays of single letters.', 'Expanding while reading is possible but mixes two jobs.', 'Splitting a parse step from a generate step.'),
      N(3, 'Starts reading the pattern at position 0.', 'i walks the pattern from left to right.', 'A plain index into s.', 'A regular expression could find the groups in one call, but hides the reading.', 'Hand-written scanning of a small format.'),
      N(4, 'Keeps reading while characters remain.', 'Every character belongs to some group.', 'Compares i with the pattern length.', 'A for loop does not fit, because a brace group moves i by more than one.', 'A scanner loop that advances by variable steps.'),
      N(5, 'Checks whether a brace group starts here.', 'A brace means several choices; a plain letter is one choice.', 'Compares s[i] with an opening brace.', 'Checking for a letter first works just as well.', 'Branching on token type while scanning.'),
      N(6, 'Finds the closing brace of this group.', 'The choices lie between the two braces.', 'indexOf searches forward from i; braces are never nested, so the first one found closes this group.', 'Walking character by character to the brace does the same work in more steps.', 'Finding the end of a delimited section.'),
      N(7, 'Adds the group\'s choices as one group.', 'The letters between the braces, split at the commas, are the options for this position.', 'slice takes the inside, split(\',\') makes an array of letters.', 'Sorting here would let the final sort go; the optimal version does that.', 'Parsing a comma-separated list.'),
      N(8, 'Jumps past the closing brace.', 'The whole group has been read.', 'i becomes one past close.', 'Moving one step at a time would read the choices again as letters.', 'Advancing a scanner past a token.'),
      N(10, 'Adds a plain letter as a group with one choice.', 'A letter outside braces must appear as it is.', 'An array holding just s[i].', 'Treating fixed letters separately would need a second kind of group.', 'Uniform handling: a fixed item is a group of one.'),
      N(11, 'Moves to the next character.', 'The letter has been used.', 'i grows by one, to the next character.', 'Forgetting it loops forever.', 'Advancing a scanner.'),
      N(14, 'Starts the word list with one empty word.', 'Extending the empty word by the first group gives the first letters.', 'An array holding the empty string.', 'Starting from an empty array would make every product empty.', 'The seed of an iterative cartesian product.'),
      N(15, 'Takes the groups in order, left to right.', 'Each group adds one letter to every word.', 'options is the current group\'s choices.', 'Recursion over groups is the other way; the optimal version uses it.', 'Building a cartesian product one factor at a time.'),
      N(16, 'Starts the next, longer word list.', 'Every current word will produce one new word per choice.', 'A fresh empty array.', 'Changing words in place while looping over it would break the loop.', 'Double buffering a growing list.'),
      N(17, 'Takes each word built so far.', 'Each must be extended by every choice of this group.', 'w runs over the current words.', 'The loop order decides the output order; any order is fine here because of the final sort.', 'The outer loop of a product step.'),
      N(18, 'Takes each choice of the current group.', 'Every choice makes a different word.', 'c runs over the group\'s letters.', 'Indexing with a counter would do the same.', 'The inner loop of a product step.'),
      N(19, 'Adds the word extended by the choice.', 'It is one of the words one letter longer.', 'String concatenation w + c.', 'Arrays of letters joined at the end would avoid string copies, but the words are short.', 'Producing one combination.'),
      N(22, 'Replaces the word list by the longer one.', 'The next group extends these words.', 'words now points at next.', 'Copying elements over would cost time for nothing.', 'Swapping buffers in an iterative product.'),
      N(24, 'Returns the words in alphabetical order.', 'The words come out in the order the choices were written, which may not be alphabetical.', 'All words have equal length, so the default sort is alphabetical.', 'Sorting each group first makes the product come out already sorted.', 'Normalising the output order.'),
    ],
    complexity: { time: 'O(W · L · log W)', space: 'O(W · L)', reason: 'W words of length L are built, each by one concatenation per group; the final sort compares words of length L about W log W times. All W words are kept.' },
  },
  optimal: {
    name: 'Sort each group, then backtrack left to right',
    idea: 'Read the pattern into groups and sort the choices inside each group. A depth-first walk that picks the first group\'s letter, then the second\'s, and so on, trying choices in sorted order, writes the words out already in alphabetical order, so no final sort is needed.',
    watch: ['i', 'close', 'groups', 'g', 'path', 'out'],
    listing: `function solve({ s }) {
  const groups = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === '{') {
      const close = s.indexOf('}', i);
      groups.push(s.slice(i + 1, close).split(',').sort());
      i = close + 1;
    } else {
      groups.push([s[i]]);
      i++;
    }
  }
  const out = [];
  function walk(g, path) {
    if (g === groups.length) {
      out.push(path);
      return;
    }
    for (const c of groups[g]) {
      walk(g + 1, path + c);
    }
  }
  walk(0, '');
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the list of groups, one per position of the output words.', 'Each group holds the letters allowed at that position.', 'An array of arrays of single letters.', 'Expanding while reading mixes two jobs.', 'Splitting a parse step from a generate step.'),
      N(3, 'Starts reading the pattern at position 0.', 'i walks the pattern from left to right.', 'A plain index into s.', 'A regular expression could find the groups, but hides the reading.', 'Hand-written scanning of a small format.'),
      N(4, 'Keeps reading while characters remain.', 'Every character belongs to some group.', 'Compares i with the pattern length.', 'A for loop does not fit, since a brace group moves i by several places.', 'A scanner loop that advances by variable steps.'),
      N(5, 'Checks whether a brace group starts here.', 'A brace means several choices; a letter is one choice.', 'Compares s[i] with an opening brace.', 'Checking for a letter first works too.', 'Branching on token type while scanning.'),
      N(6, 'Finds the closing brace of this group.', 'The choices lie between the braces.', 'indexOf from i; with no nesting, the first closing brace ends this group.', 'Stepping one character at a time does the same in more steps.', 'Finding the end of a delimited section.'),
      N(7, 'Adds the group\'s choices, sorted alphabetically.', 'Trying choices in sorted order makes the words come out in sorted order.', 'slice the inside, split at commas, sort the letters.', 'Leaving them unsorted forces a sort of all the words at the end.', 'Sorting small pieces instead of the large result.'),
      N(8, 'Jumps past the closing brace.', 'The whole group has been read.', 'i becomes one past close.', 'Moving by one would read the choices again as letters.', 'Advancing a scanner past a token.'),
      N(10, 'Adds a plain letter as a group with one choice.', 'A letter outside braces must appear as it is.', 'An array holding just s[i].', 'A separate kind of fixed group would complicate the walk.', 'Uniform handling: a fixed item is a group of one.'),
      N(11, 'Moves to the next character.', 'The letter has been used.', 'i grows by one, to the next character.', 'Forgetting it loops forever.', 'Advancing a scanner.'),
      N(14, 'Creates the list of finished words.', 'Words are appended in the order the walk finishes them, which is alphabetical.', 'An empty array that leaves are pushed onto.', 'A set is not needed: choices in a group differ, so no word repeats.', 'Collecting results of a search.'),
      N(15, 'Declares walk(g, path): extend path with a choice from group g and onward.', 'Each level of the recursion fixes one position of the word.', 'g is the group index, path the letters chosen so far.', 'The iterative product in the brute force does the same breadth first.', 'Depth-first generation of a cartesian product.'),
      N(16, 'Checks whether every group has a letter.', 'Then path is a finished word.', 'Compares g with the number of groups.', 'Checking path.length works too, since each group adds one letter.', 'The base case of a product walk.'),
      N(17, 'Adds the finished word.', 'It is the next word in alphabetical order.', 'out.push(path) appends the string.', 'Sorting later is unnecessary because of the order of the walk.', 'Recording a leaf.'),
      N(18, 'Returns to try the next choice one level up.', 'No groups remain to extend this word.', 'A plain return ends the call.', 'Falling through would index past the last group.', 'Ending a branch at the base case.'),
      N(20, 'Tries each choice of group g, smallest letter first.', 'Every choice gives different words, and smaller letters must come first.', 'c runs over the sorted group.', 'Looping by index would do the same.', 'Branching over the options of one position.'),
      N(21, 'Extends the word by c and fills the later positions.', 'All words with this prefix come out of this call, together and in order.', 'Recursion with g + 1 and the longer path.', 'Pushing and popping letters on an array avoids string copies for long words.', 'The recursive step of a product walk.'),
      N(24, 'Starts the walk at the first group with an empty word.', 'Every word is built from the empty prefix.', 'walk(0, \'\') with nothing chosen yet.', 'An iterative stack would do the same with more bookkeeping.', 'Kicking off a depth-first search.'),
      N(25, 'Returns the words, already in alphabetical order.', 'Sorted groups walked left to right give sorted words.', 'out exactly as filled.', 'Sorting again would be harmless but wasted.', 'Returning results that are ordered by construction.'),
    ],
    complexity: { time: 'O(W · L)', space: 'O(W · L)', reason: 'Each of the W words is built once along a path of L recursive calls (sorting the small groups costs little); the answer itself holds W words of length L, and the recursion is L deep.' },
  },
  teaching: {
    statement: 'A pattern mixes plain letters with groups of choices written in curly braces, like {r,c}. Each brace group stands for one letter, picked from its choices; a plain letter stands for itself. List every word the pattern can produce, in alphabetical order.',
    inputFormat: 's: lowercase letters, commas and curly braces. Braces are never nested, and the choices inside one pair of braces are different single letters.',
    outputFormat: 'Every word the pattern can spell, in alphabetical order, separated by commas.',
    intuition: 'Every position of the output word is either fixed or a small set of choices, so the words are all combinations of one choice per position. Pick positions left to right with the choices sorted, and the words appear in alphabetical order by themselves.',
    bruteForce: 'Build all words group by group (each word extended by every choice), then sort the whole list: O(W · L · log W) for W words of length L.',
    optimal: 'Sort each group\'s choices and walk the groups depth first; words come out sorted, so no final sort: O(W · L).',
    edgeCases: ['A single plain letter gives exactly one word.', 'A pattern with no braces gives just itself.', 'A pattern that is only one brace group gives its letters, sorted.', 'Choices written out of order, like {t,d}, must still produce sorted output.'],
    mistakes: ['Returning the words in the order the choices were written instead of alphabetical order.', 'Treating commas or braces as letters of the word.', 'Moving the reading position by one after a brace group, so its letters are read again.'],
    hints: ['What does each position of the output word look like: one fixed letter, or a small set of choices?', 'If you choose letters left to right and always try the smallest first, in what order do the words appear?'],
    interview: 'Clarify that braces do not nest and that the output must be sorted. Parse into groups first, then either build breadth first and sort, or sort the groups and generate depth first so the result is sorted for free. The output size bounds the work.',
  },
  examples: [
    { name: 'Choices out of order', raw: { s: 'k{o,a}t{s,e}' }, why: 'Two groups written out of alphabetical order: the four words must still come out sorted (kate, kats, kote, kots).' },
    { name: 'One letter', raw: { s: 'm' }, why: 'The smallest case: a single plain letter is the only word.' },
    { name: 'Only a group', raw: { s: '{z,b,q}' }, why: 'One position with three choices: the answer is those letters in alphabetical order.' },
    { name: 'Fixed letters around a group', raw: { s: 'pl{u,a}m' }, why: 'Letters before and after the braces stay as they are: plam, plum.' },
  ],
  generate(rand) {
    const letters = 'abcdefghij';
    const parts: string[] = [];
    let words = 1;
    const groups = randInt(rand, 1, 5);
    for (let g = 0; g < groups; g++) {
      const k = rand() < 0.5 ? 1 : randInt(rand, 2, 3);
      if (words * k > MAX_WORDS) break;
      const start = randInt(rand, 0, letters.length - 3);
      const pick = [...letters].slice(start, start + k);
      if (rand() < 0.5) pick.reverse();
      const part = k === 1 ? (pick[0] ?? 'a') : `{${pick.join(',')}}`;
      if (parts.join('').length + part.length > MAX_LEN) break;
      parts.push(part);
      words *= k;
    }
    if (parts.length === 0) parts.push(letters[randInt(rand, 0, 9)] ?? 'a');
    return { s: parts.join('') };
  },
});
