import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the letters of s sorted by character code (all uppercase letters before all lowercase ones), dropping every non-letter',
  's',
  'A plain function is enough; the answer is built from a list or a small table of counts.',
  'Canonical forms of words: anagram keys, sorted signatures, or tidy display of letter sets.',
);

const MAX = 20;

function parseText(raw: string | undefined, field: string): Parsed<string> {
  const t = raw ?? '';
  if (t.length === 0) return err(field, 'Enter at least one character.');
  if (t.length > MAX) return err(field, `${String(t.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[\x20-\x7E]+$/.test(t)) return err(field, 'Only printable ASCII characters (letters, digits, punctuation and spaces) are accepted.');
  return { ok: true, input: t };
}

export const sortCharactersInAString = problem<In, string>({
  id: 'sort-characters-in-a-string',
  title: 'Sort Characters in a String',
  source: restCredit(1009, 'Sort Characters in a String', [tufPage('sort-characters-in-a-string', 'Sort Characters in a String')]),
  family: 'search-sort',
  catalogueIds: ['t1009'],
  fields: [{ name: 's', label: 'Text', hint: `1 to ${String(MAX)} printable characters: letters, digits, punctuation, spaces.` }],
  limits: `1–${String(MAX)} printable ASCII characters. (The original allows up to 100,000; ${String(MAX)} keeps the quadratic brute force readable.)`,
  parse(raw): Parsed<In> {
    const t = parseText(raw['s'], 's');
    if (!t.ok) return t;
    return { ok: true, input: { s: t.input } };
  },
  oracle({ s }) {
    const upper = [...s].filter((ch) => ch >= 'A' && ch <= 'Z');
    const lowerCase = [...s].filter((ch) => ch >= 'a' && ch <= 'z');
    const byCode = (x: string, y: string): number => x.charCodeAt(0) - y.charCodeAt(0);
    return upper.sort(byCode).join('') + lowerCase.sort(byCode).join('');
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const out = Array.isArray(v['out']) ? (v['out'] as string[]).join('') : '';
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const count = Array.isArray(v['count']) ? (v['count'] as number[]) : [];
    const seen = Array.from({ length: 58 }, (_, k) => k).filter((k) => (count[k] ?? 0) > 0);
    const table = seen.map((k) => `${String.fromCharCode(k + 65)}${String(count[k])}`).join(' ');
    return textViz([
      { label: 's', text: input.s, hot: i === null ? [] : [i], done: i === null ? [] : Array.from({ length: Math.min(i, input.s.length) }, (_, k) => k) },
      { label: 'counts', text: table },
      { label: 'out', text: out },
    ]);
  },
  brute: {
    name: 'Collect the letters, then selection sort',
    idea: 'First copy the letters into a list. Then sort it the slow, obvious way: for each position, scan the rest for the smallest character and swap it into place. About k²/2 comparisons for k letters.',
    watch: ['i', 'a', 'm', 'j', 't'],
    pic(v) {
      const a = Array.isArray(v['a']) ? (v['a'] as string[]) : [];
      const i = typeof v['i'] === 'number' ? v['i'] : null;
      const hot = [v['m'], v['j']].filter((x): x is number => typeof x === 'number' && x < a.length);
      const done = typeof v['m'] === 'number' && i !== null ? Array.from({ length: Math.min(i, a.length) }, (_, k) => k) : [];
      return textViz([{ label: 'letters', text: a.join(''), hot, done }], 'letters, by index in the list');
    },
    listing: `function solve({ s }) {
  const a = [];
  for (let i = 0; i < s.length; i++) {
    if (/[A-Za-z]/.test(s[i])) {
      a.push(s[i]);
    }
  }
  for (let i = 0; i < a.length; i++) {
    let m = i;
    for (let j = i + 1; j < a.length; j++) {
      if (a[j] < a[m]) {
        m = j;
      }
    }
    const t = a[i];
    a[i] = a[m];
    a[m] = t;
  }
  return a.join('');
}`,
    notes: [
      header,
      N(2, 'Starts a, the list of letters to be sorted.', 'Non-letters never reach the sort, so it has less to do.', 'An empty array literal.', 'Sorting everything and filtering afterwards gives the same letters but sorts more.', 'Filter first, then sort.'),
      N(3, 'Visits each character of s by position i.', 'Every character must be checked for being a letter.', 'i runs from 0 up to s.length - 1.', 'for...of would read the characters without an index.', 'A single filtering scan.'),
      N(4, 'Checks whether s[i] is a letter.', 'Digits, spaces and punctuation are not part of the answer.', 'The pattern [A-Za-z] matches exactly one ASCII letter.', 'Comparing character codes against 65–90 and 97–122 does the same without a regex.', 'Classifying characters with a character class.'),
      N(5, 'Adds the letter to a.', 'It will be sorted together with the other letters.', 'push appends at the end.', 'Counting letters here instead of storing them leads to the optimal approach.', 'Collecting items that passed a filter.'),
      N(8, 'Chooses position i of the list to fill next.', 'Selection sort puts the smallest remaining letter at i, then moves on.', 'i runs over every position of a, left to right.', 'Stopping at a.length - 1 saves one pointless pass.', 'The outer loop of selection sort.'),
      N(9, 'Assumes the smallest remaining letter is at i, m = i.', 'The scan below will move m if it finds something smaller.', 'm holds an index, not a letter, so the swap knows where to take from.', 'Storing the letter itself would lose its position.', 'Seeding a running minimum with the first candidate.'),
      N(10, 'Scans every later position j for something smaller.', 'Only letters after i are still unsorted.', 'j runs from i + 1 to the end of a.', 'Starting j at i would just compare a[i] with itself.', 'The inner scan of selection sort.'),
      N(11, 'Checks whether a[j] comes before the current minimum a[m].', 'A smaller character code means it belongs earlier.', 'Comparing one-character strings with < compares their codes, so "Z" < "a".', 'localeCompare would mix uppercase and lowercase together, which is not the asked order.', 'Updating a running minimum.'),
      N(12, 'Moves m to j, the new smallest letter.', 'a[j] beat every letter seen so far in this scan.', 'A plain index assignment.', 'Swapping immediately on every improvement works too but swaps far more often.', 'Remembering where the minimum is.'),
      N(15, 'Saves a[i] in t before the swap.', 'a[i] is about to be overwritten and must not be lost.', 'A temporary variable for a three-step swap.', 'Destructuring [a[i], a[m]] = [a[m], a[i]] swaps in one line.', 'The classic swap through a temporary.'),
      N(16, 'Puts the smallest remaining letter at position i.', 'Everything before i is now sorted and final.', 'a[m] is copied into slot i.', 'Shifting elements right instead would turn this into insertion sort.', 'Placing the selected element.'),
      N(17, 'Moves the old a[i] to where the minimum was.', 'It is still unsorted and must stay in the list.', 't, the saved value, goes into slot m.', 'When m equals i this writes the same letter back, which is harmless.', 'Finishing the swap.'),
      N(19, 'Joins the sorted letters into the answer.', 'The problem asks for a string.', 'join with an empty separator; no letters gives "".', 'Returning the array would not match the expected output.', 'Turning a character list back into text.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Selection sort compares about k²/2 pairs for k letters (k up to n); the letter list holds up to n characters.' },
  },
  optimal: {
    name: 'Count each letter, then write them out in code order',
    idea: 'There are only 52 letters. Count how often each one occurs in a table indexed by its code minus 65 (A–Z at 0–25, a–z at 32–57). Then walk the table from the smallest code up and write each letter as many times as it was counted: a counting sort.',
    watch: ['i', 'c', 'count', 'r', 'out'],
    listing: `function solve({ s }) {
  const count = new Array(58).fill(0);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i) - 65;
    if ((c >= 0 && c < 26) || (c >= 32 && c < 58)) {
      count[c]++;
    }
  }
  const out = [];
  for (let c = 0; c < 58; c++) {
    for (let r = 0; r < count[c]; r++) {
      out.push(String.fromCharCode(c + 65));
    }
  }
  return out.join('');
}`,
    notes: [
      header,
      N(2, 'Creates count, 58 zeros, one slot per code from A (65) to z (122).', 'A letter\'s slot is its code minus 65, so the table is already in sorted order.', 'new Array(58).fill(0) gives 58 counters at zero; slots 26–31 stay unused.', 'A Map from letter to count works too but then the keys need sorting.', 'Counting sort over a small known range of keys.'),
      N(3, 'Visits each character of s by position i.', 'Every letter must be counted exactly once.', 'i runs from 0 up to s.length - 1.', 'for...of reads the same characters without an index.', 'The counting pass of a counting sort.'),
      N(4, 'Turns s[i] into a slot number c (its code minus 65).', 'A maps to 0 and a maps to 32, so slots follow code order.', 'charCodeAt(i) gives the code; subtracting 65 shifts A to 0.', 'Two separate 26-slot tables for each case would also work, written out one after the other.', 'Mapping keys onto array indices.'),
      N(5, 'Checks that c is the slot of a letter.', 'Digits, spaces and symbols land outside 0–25 and 32–57 and are not counted.', 'Two range tests joined by ||; slots 26–31 are the symbols between Z and a.', 'A single range 0–57 would count [ \\ ] ^ _ and the backtick as letters.', 'Rejecting keys outside the alphabet.'),
      N(6, 'Adds one to the count of this letter.', 'The output must contain the letter as many times as it occurs.', 'count[c]++ increments the slot in place.', 'Storing positions instead of counts is only needed when other data rides along.', 'Building a frequency table.'),
      N(9, 'Starts out, the list of letters in sorted order.', 'Letters are pushed in slot order, which is the sorted order.', 'An empty array literal; it ends with one entry per letter.', 'String += also works; the array keeps it linear in every language.', 'Collecting output before joining it.'),
      N(10, 'Walks the slots c from 0 (A) to 57 (z).', 'Slot order is code order, so the output comes out sorted.', 'A fixed 58 passes, whatever the length of s.', 'Walking only the slots of letters that appeared would need the keys sorted first.', 'The output pass of a counting sort.'),
      N(11, 'Repeats once for every occurrence of this letter, r = 0 … count[c] - 1.', 'A letter that appeared three times must be written three times.', 'The loop body is skipped entirely when count[c] is 0.', 'out.push(...Array(count[c]).fill(letter)) writes them in one call.', 'Expanding counts back into items.'),
      N(12, 'Writes the letter for slot c into out.', 'This is the next letter in sorted order.', 'String.fromCharCode(c + 65) turns the slot back into its letter.', 'Keeping a 58-letter lookup string and indexing it avoids the conversion.', 'Emitting a key from its index.'),
      N(15, 'Joins the sorted letters into the answer.', 'The problem asks for a string.', 'join with an empty separator; no letters gives "".', 'Returning out itself would be a list, not the asked string.', 'Turning a character list back into text.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over n characters plus a fixed 58-slot pass; the counts take constant space and the output holds up to n letters.' },
  },
  teaching: {
    statement: 'You are given a line of text. Keep only its letters and return them sorted by character code, which puts every uppercase letter (A–Z) before every lowercase letter (a–z). Repeated letters are all kept. Digits, spaces and punctuation are left out.',
    inputFormat: 's: one line of printable ASCII text, at least one character long.',
    outputFormat: 'The sorted letters as one string, shown in quotes; "" when s has no letters.',
    intuition: 'Only 52 different letters can appear, so a general comparison sort is more than needed. Count each letter, then read the counts back in code order: that is already sorted.',
    bruteForce: 'Collect the letters and selection sort them: O(n²) comparisons, too slow at 100,000 characters.',
    optimal: 'Counting sort: a 58-slot table indexed by code minus 65, one counting pass and one output pass. O(n) time; the table is constant size and the output is O(n).',
    edgeCases: ['One character → that letter, or "" if it is not a letter.', 'No letters at all → "".', 'Uppercase and lowercase of the same letter → the uppercase one comes first ("Ba" sorts to "Ba", "bA" to "Ab").', 'Symbols [ \\ ] ^ _ ` have codes between Z and a and must not be counted.', 'At 100,000 characters a quadratic sort is too slow.'],
    mistakes: ['Sorting case-insensitively (or with localeCompare), which interleaves a and A instead of putting all capitals first.', 'Counting with one 65–122 range, which lets the six symbols between Z and a into the output.', 'Forgetting to drop digits and punctuation before sorting.'],
    hints: ['How many different characters can be in the answer at most?', 'If you know how many times each letter occurs, can you write the sorted answer without comparing anything?'],
    interview: 'Ask how case is ordered (here: by code, capitals first) and what happens to non-letters. A built-in sort after filtering is O(n log n) and fine; counting sort gives O(n) because the alphabet is fixed.',
  },
  examples: [
    { name: 'Mixed case and symbols', raw: { s: 'Cab, 9 Zeb!' }, why: 'Capitals C and Z come first, then a b b e; the comma, digit, spaces and ! are dropped.' },
    { name: 'No letters', raw: { s: '42 [_]' }, why: 'Nothing is kept; the brackets and underscore sit between Z and a in the code table but are not letters.' },
    { name: 'One letter', raw: { s: 'k' }, why: 'The smallest input.' },
    { name: 'Reverse order with repeats', raw: { s: 'zzyB aA' }, why: 'Selection sort has to swap; repeated z is written twice from its count.' },
  ],
  generate(rand) {
    const pool = 'abzABZmQ09 _[!`';
    const n = randInt(rand, 1, rand() < 0.3 ? 4 : MAX);
    let t = '';
    for (let k = 0; k < n; k++) t += pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
    return { s: t };
  },
});
