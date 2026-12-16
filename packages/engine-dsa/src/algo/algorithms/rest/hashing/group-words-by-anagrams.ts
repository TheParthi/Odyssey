import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';
import { randWord } from '../../basics/kit.js';

interface In {
  readonly strs: string[];
}

const MAX_WORDS = 8;
const MAX_LEN = 6;

const header = solveNote(
  'returns the words split into groups of anagrams, groups in order of first appearance and words in input order',
  'strs',
  'A plain function is enough: the words are only read and a new list of groups comes back.',
  'Bucketing items that are equal up to rearrangement: anagram puzzles, duplicate detection, canonical forms.',
);

const shown = (w: string): string => (w === '' ? '""' : w);

/** Which group (by position) holds each word, -1 while it has none; the groups as table rows. */
function picture(groups: string[][], input: In, upTo: number | null): Viz {
  const values = input.strs.map((w, idx) => (upTo !== null && idx > upTo ? -1 : groups.findIndex((g) => g.includes(w))));
  return {
    kind: 'hash',
    values,
    marks: upTo !== null && upTo < input.strs.length ? { i: upTo } : {},
    highlight: upTo !== null && upTo < input.strs.length ? [upTo] : [],
    table: groups.map((g, gi) => ({ key: `group ${S(gi)}`, value: g.map(shown).join(' ') })),
    hot: null,
    found: null,
  };
}

function mapPicture(v: Vars, input: In): Viz {
  const m = v['groups'] instanceof Map ? (v['groups'] as Map<string, string[]>) : new Map<string, string[]>();
  const groups = [...m.values()];
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const key = typeof v['key'] === 'string' ? v['key'] : null;
  const base = picture(groups, input, i);
  if (base.kind !== 'hash') return base;
  return {
    ...base,
    table: [...m].map(([k, g]) => ({ key: k === '' ? '(empty)' : k, value: g.map(shown).join(' ') })),
    hot: key === null ? null : key === '' ? '(empty)' : key,
    found: key === null ? null : m.has(key),
  };
}

export const groupWordsByAnagrams = problem<In, string[][]>({
  id: 'group-words-by-anagrams',
  title: 'Group Words by Anagrams',
  source: restCredit(137, 'Group Words by Anagrams', [
    tufPage('group-words-by-anagrams', 'Group Words by Anagrams'),
    page('TakeUForward article: "Group Anagrams"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/group-anagrams'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0137'],
  fields: [{ name: 'strs', label: 'Words', hint: '1 to 8 lowercase words of up to 6 letters, separated by commas or spaces. Write "" for an empty word.' }],
  limits: '1–8 words, each 0–6 lowercase letters. (The original allows 10,000 words of up to 100 characters; a few short words keep every key readable.)',
  parse(raw): Parsed<In> {
    const parts = (raw['strs'] ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length === 0) return err('strs', 'Enter at least one word, separated by commas or spaces (write "" for an empty word).');
    if (parts.length > MAX_WORDS) return err('strs', `${S(parts.length)} words is over the limit of ${S(MAX_WORDS)}.`);
    const words: string[] = [];
    for (const p of parts) {
      const w = p === '""' ? '' : p;
      if (!/^[a-z]*$/.test(w)) return err('strs', `"${p}" is not made of lowercase letters a–z only (write "" for an empty word).`);
      if (w.length > MAX_LEN) return err('strs', `"${p}" is longer than ${S(MAX_LEN)} letters.`);
      words.push(w);
    }
    return { ok: true, input: { strs: words } };
  },
  oracle({ strs }) {
    const sig = (w: string): number[] => {
      const c = Array.from({ length: 26 }, () => 0);
      for (const ch of w) c[ch.charCodeAt(0) - 97] = (c[ch.charCodeAt(0) - 97] ?? 0) + 1;
      return c;
    };
    const out: { sig: number[]; words: string[] }[] = [];
    for (const w of strs) {
      const s = sig(w);
      const home = out.find((g) => g.sig.every((x, j) => x === s[j]));
      if (home === undefined) out.push({ sig: s, words: [w] });
      else home.words.push(w);
    }
    return out.map((g) => g.words);
  },
  format: (o) => o.map((g) => `[${g.map(shown).join(', ')}]`).join(' '),
  pic: mapPicture,
  brute: {
    name: 'Compare each unused word with every later one',
    idea: 'Walk through the words. A word not yet placed starts a new group; sort its letters to get its key, then compare it with every later unplaced word by sorting that word\'s letters too. Matching words join the group and are marked as used. Every pair of words can be compared, and each comparison sorts a word, so the work is about n² × k log k.',
    watch: ['used', 'result', 'i', 'key', 'group', 'j'],
    pic(v, input) {
      const result = Array.isArray(v['result']) ? (v['result'] as string[][]) : [];
      const group = Array.isArray(v['group']) ? (v['group'] as string[]) : null;
      const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
      const last = result[result.length - 1];
      const groups = group !== null && (last === undefined || JSON.stringify(last) !== JSON.stringify(group)) ? [...result, group] : result;
      const view = picture(groups, input, null);
      if (view.kind !== 'hash') return view;
      const values = input.strs.map((_, idx) => (used[idx] === true ? groups.findIndex((g) => g.includes(input.strs[idx] ?? '')) : -1));
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < input.strs.length) marks['i'] = v['i'];
      if (typeof v['j'] === 'number' && v['j'] < input.strs.length) marks['j'] = v['j'];
      return { ...view, values, marks, highlight: Object.values(marks) };
    },
    listing: `function solve({ strs }) {
  const used = new Array(strs.length).fill(false);
  const result = [];
  for (let i = 0; i < strs.length; i++) {
    if (used[i]) {
      continue;
    }
    const key = strs[i].split('').sort().join('');
    const group = [strs[i]];
    used[i] = true;
    for (let j = i + 1; j < strs.length; j++) {
      if (!used[j] && strs[j].split('').sort().join('') === key) {
        group.push(strs[j]);
        used[j] = true;
      }
    }
    result.push(group);
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Marks every word as not yet placed in a group.', 'Each word must end up in exactly one group.', 'used[i] turns true once word i has a group.', 'Removing words from the list instead would shift the indices.', 'Visited flags for a pairwise grouping.'),
      N(3, 'Starts the list of finished groups.', 'Groups are added in the order their first word appears.', 'Each entry will be a list of words.', 'A Map would also keep that order, which is the faster idea.', 'Collecting the answer as it is built.'),
      N(4, 'Visits each word i in input order.', 'The first unplaced word of each kind starts its group.', 'i runs over every index.', 'Visiting in another order would change the order of groups.', 'The outer loop of a pairwise comparison.'),
      N(5, 'Checks whether word i already has a group.', 'A placed word was matched to an earlier word and must not start a new group.', 'Reads the flag for i.', 'Checking membership in result instead would be slower.', 'Skipping items already handled.'),
      N(6, 'Skips to the next word.', 'This word is already in an earlier group.', 'continue jumps to the next pass of the loop.', 'Wrapping the rest in an else block works but nests deeper.', 'Early skip inside a loop.'),
      N(8, 'Sorts the letters of word i to make its key.', 'Two words are anagrams exactly when their sorted letters are equal.', 'split makes a letter list, sort orders it, join glues it back.', 'Counting letters gives a key without sorting, as the optimal does.', 'A canonical form for comparing rearrangements.'),
      N(9, 'Starts a new group holding word i.', 'Word i is the first of its kind.', 'group is a fresh list with one word.', 'Adding word i after the inner loop would put it last.', 'Starting a bucket.'),
      N(10, 'Marks word i as placed.', 'It now belongs to this group.', 'used[i] becomes true.', 'Leaving it false is harmless here, since later loops start past i.', 'Updating visited flags.'),
      N(11, 'Visits every later word j.', 'Any later word may be an anagram of word i.', 'j starts just after i; earlier words were handled already.', 'Starting j at 0 would compare pairs twice.', 'The inner loop of a pairwise comparison.'),
      N(12, 'Checks whether word j is unplaced and has the same sorted letters.', 'Matching words belong in this group.', 'Word j is sorted afresh on every comparison.', 'Sorting every word once beforehand would save repeated work.', 'Comparing two items by a canonical form.'),
      N(13, 'Adds word j to the group.', 'It is an anagram of word i.', 'push keeps the words in input order.', 'Collecting indices and mapping later works too.', 'Filling a bucket.'),
      N(14, 'Marks word j as placed.', 'It must not start or join another group later.', 'used[j] becomes true.', 'Without this, word j would start a duplicate group.', 'Updating visited flags.'),
      N(17, 'Adds the finished group to the result.', 'All anagrams of word i have been found.', 'push keeps groups in order of first appearance.', 'Sorting groups afterwards would give a different but valid order.', 'Closing a bucket.'),
      N(19, 'Returns the list of groups.', 'Every word has been placed exactly once.', 'Reached after the outer loop ends.', 'Returning only the count of groups would answer a different question.', 'Returning the built answer.'),
    ],
    complexity: { time: 'O(n² · k log k)', space: 'O(n · k)', reason: 'Up to n²/2 pairs are compared, and each comparison sorts a word of length k; the groups hold all n words.' },
  },
  better: {
    name: 'Sorted letters as a map key',
    idea: 'Sort each word\'s letters once to get its key, and use a map from key to the list of words with that key. Every word is sorted once and dropped into its bucket in constant time, so the work is n sorts of k letters. A Map keeps keys in the order they were first added, which gives the groups in order of first appearance.',
    watch: ['i', 'key', 'groups'],
    listing: `function solve({ strs }) {
  const groups = new Map();
  for (let i = 0; i < strs.length; i++) {
    const key = strs[i].split('').sort().join('');
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(strs[i]);
  }
  return [...groups.values()];
}`,
    notes: [
      header,
      N(2, 'Makes the map from key to group.', 'Words with the same key land in the same list.', 'A Map keeps its keys in insertion order.', 'A plain object would also work for string keys, with less clear ordering rules.', 'Bucketing by a computed key.'),
      N(3, 'Visits each word i once.', 'Every word needs a key and a bucket.', 'i runs over every index in input order.', 'A for...of loop works too; the index helps the picture.', 'One pass over the input.'),
      N(4, 'Sorts the letters of word i to make its key.', 'Anagrams share exactly the same sorted letters.', 'split, sort and join build the key; an empty word gives "".', 'A letter-count key avoids the sort, as the optimal does.', 'A canonical form for comparing rearrangements.'),
      N(5, 'Checks whether this key has no group yet.', 'The first word with a key must create its bucket.', 'has looks the key up without changing the map.', 'Using get(key) ?? [] and set each time also works.', 'Creating a bucket on first use.'),
      N(6, 'Creates an empty group for the new key.', 'The word below needs a list to join.', 'set adds the key at the end of the map\'s order.', 'Creating it with the word already inside would skip the next line.', 'Creating a bucket on first use.'),
      N(8, 'Adds word i to its group.', 'It is an anagram of every word already there.', 'push keeps words in input order.', 'Storing indices instead of words also works.', 'Filling a bucket.'),
      N(10, 'Returns the groups in order of first appearance.', 'Each map value is one complete group.', 'The spread turns the map\'s values into an array.', 'Returning the map would expose the keys, which are not asked for.', 'Reading out buckets.'),
    ],
    complexity: { time: 'O(n · k log k)', space: 'O(n · k)', reason: 'Each of the n words is sorted once in O(k log k); the map stores every word and one key per group.' },
  },
  optimal: {
    name: 'Letter counts as a map key',
    idea: 'Instead of sorting, count how often each of the 26 letters appears and write the counts as the key, such as a1e1t1 for "tea". Anagrams have identical counts, so they get identical keys. Counting a word takes one pass over its letters plus 26 slots, so the work is about n × k.',
    watch: ['i', 'counts', 'ch', 'c', 'key', 'groups'],
    listing: `function solve({ strs }) {
  const groups = new Map();
  for (let i = 0; i < strs.length; i++) {
    const counts = new Array(26).fill(0);
    for (const ch of strs[i]) {
      counts[ch.charCodeAt(0) - 97]++;
    }
    let key = '';
    for (let c = 0; c < 26; c++) {
      if (counts[c] > 0) {
        key += String.fromCharCode(97 + c) + counts[c];
      }
    }
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(strs[i]);
  }
  return [...groups.values()];
}`,
    notes: [
      header,
      N(2, 'Makes the map from key to group.', 'Words with the same letter counts land in the same list.', 'A Map keeps its keys in insertion order.', 'A plain object would also work for string keys, with less clear ordering rules.', 'Bucketing by a computed key.'),
      N(3, 'Visits each word i once.', 'Every word needs a key and a bucket.', 'i runs over every index in input order.', 'A for...of loop works too; the index helps the picture.', 'One pass over the input.'),
      N(4, 'Makes 26 zero counters, one per letter.', 'The key is built from how often each letter appears.', 'Slot 0 is a, slot 25 is z.', 'A Map of letter counts works but its key order would need sorting.', 'A fixed-size frequency table.'),
      N(5, 'Visits each letter ch of word i.', 'Every letter must be counted.', 'A for...of loop over a string yields its characters.', 'An index loop over the string does the same.', 'Counting characters.'),
      N(6, 'Adds one to the counter for ch.', 'The counts describe the word without caring about letter order.', 'charCodeAt(0) - 97 turns a to 0, b to 1, and so on.', 'Indexing an object by the letter itself works too.', 'Building a frequency table.'),
      N(8, 'Starts the key as an empty string.', 'The key will list each letter present with its count.', 'An empty word keeps the empty key.', 'Joining all 26 counts with commas also works but gives long keys.', 'Building a canonical form.'),
      N(9, 'Visits the 26 letters in alphabet order.', 'A fixed order makes equal counts produce equal keys.', 'c runs from 0 (a) to 25 (z).', 'Visiting the word\'s letters instead would depend on their order.', 'Serialising a frequency table.'),
      N(10, 'Checks whether letter c appears in the word.', 'Absent letters are left out to keep the key short.', 'Compares the count with 0.', 'Writing every count, zeros included, also gives a valid key.', 'Skipping empty slots.'),
      N(11, 'Appends the letter and its count to the key.', 'Letter followed by count, such as e2, cannot be confused with another word\'s key.', 'fromCharCode(97 + c) turns c back into a letter.', 'Repeating the letter count times would rebuild the sorted word.', 'Serialising a frequency table.'),
      N(14, 'Checks whether this key has no group yet.', 'The first word with a key must create its bucket.', 'has looks the key up without changing the map.', 'Using get(key) ?? [] and set each time also works.', 'Creating a bucket on first use.'),
      N(15, 'Creates an empty group for the new key.', 'The word below needs a list to join.', 'set adds the key at the end of the map\'s order.', 'Creating it with the word already inside would skip the next line.', 'Creating a bucket on first use.'),
      N(17, 'Adds word i to its group.', 'It is an anagram of every word already there.', 'push keeps words in input order.', 'Storing indices instead of words also works.', 'Filling a bucket.'),
      N(19, 'Returns the groups in order of first appearance.', 'Each map value is one complete group.', 'The spread turns the map\'s values into an array.', 'Returning the map would expose the keys, which are not asked for.', 'Reading out buckets.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(n · k)', reason: 'Each word is counted in O(k) and its key built in 26 steps, a constant; the map stores every word once.' },
  },
  teaching: {
    statement: 'Given a list of words, put words that are anagrams of each other into the same group. Two words are anagrams when one can be turned into the other by rearranging its letters, using every letter exactly once; the empty word is an anagram only of another empty word. List the groups in the order their first word appears, with the words of each group in their input order.',
    inputFormat: 'strs: the words (lowercase letters, possibly empty, written "").',
    outputFormat: 'The groups, each in brackets, in order of first appearance.',
    intuition: 'Give every word a fingerprint that is the same for all its rearrangements and different otherwise: its sorted letters, or its letter counts. Then grouping is just putting words with equal fingerprints into the same bucket of a hash map.',
    bruteForce: 'Compare every unplaced word with every later one by sorting both: O(n² · k log k) time.',
    optimal: 'Use letter counts as the key of a map from key to group: O(n · k) time and O(n · k) memory. Sorted letters as the key is the O(n · k log k) middle step.',
    edgeCases: [
      'A single word → one group holding it.',
      'Empty words → they form their own group, since they share the empty fingerprint.',
      'The same word several times → all copies go in one group.',
      'No two words are anagrams → every group has one word.',
      'With 10,000 words the pairwise comparison is too slow.',
    ],
    mistakes: [
      'Using the set of letters as the key, which wrongly groups "aab" with "ab".',
      'Building a count key without separators or letters, so counts like 1,11 and 11,1 collide.',
      'Starting a new group for a word that was already placed.',
    ],
    hints: [
      'What stays the same when you rearrange the letters of a word?',
      'If every word had a fingerprint shared only by its anagrams, which data structure groups equal fingerprints fast?',
      'Can you build the fingerprint without sorting?',
    ],
    interview: 'Ask about the alphabet (here lowercase only) and the required order. Present the pairwise check, then sorted keys in a hash map, then letter-count keys, and say why the count key needs letters or separators. Test empty words and repeated words.',
  },
  examples: [
    { name: 'Three kinds', raw: { strs: 'listen, silent, enlist, google, gogole, cat' }, why: 'Two groups of anagrams and one word on its own; later members are skipped once placed.' },
    { name: 'Empty and repeated words', raw: { strs: 'ab, "", ba, "", ab' }, why: 'The empty words form their own group, and the repeated "ab" joins its anagram group.' },
    { name: 'One word', raw: { strs: 'abc' }, why: 'The smallest case: a single group holding the only word.' },
    { name: 'Mixed short words', raw: { strs: 'tea, eat, tan, ate, nat, bat' }, why: 'Groups appear in the order of their first word: tea, tan, then bat.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_WORDS);
    const pool = Array.from({ length: randInt(rand, 1, 3) }, () => randWord(rand, randInt(rand, 0, 4), 'abcd'));
    const words = Array.from({ length: n }, () => {
      const base = pool[randInt(rand, 0, pool.length - 1)] ?? '';
      if (rand() < 0.3) return randWord(rand, randInt(rand, 0, MAX_LEN), 'abc');
      const letters = [...base];
      for (let a = letters.length - 1; a > 0; a--) {
        const b = randInt(rand, 0, a);
        const t = letters[a] ?? '';
        letters[a] = letters[b] ?? '';
        letters[b] = t;
      }
      return letters.join('');
    });
    return { strs: words.map(shown).join(', ') };
  },
});
