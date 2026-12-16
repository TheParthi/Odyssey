import type { Parsed } from '../../../types.js';
import { lower, randWord } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';
import type { Pic } from '../../rest/kit.js';

interface In {
  readonly word: string;
}

const TITLE = 'Remove Letter to Equalize Frequency';

const header = solveNote(
  'returns true when deleting exactly one letter of word leaves every remaining letter appearing the same number of times',
  'word',
  'A plain function; the word is only read, never changed.',
  'Checking whether one stray item spoils an otherwise balanced tally.',
);

type Tone = 'plain' | 'on' | 'done' | 'muted';

/** Rows of text cells padded to one width, so the grid stays rectangular. */
function rows(lines: ReadonlyArray<{ label: string; cells: string[]; tones: Tone[] }>) {
  const width = Math.max(1, ...lines.map((l) => l.cells.length));
  return gridViz(
    lines.map((l) => Array.from({ length: width }, (_, k): string => l.cells[k] ?? '')),
    {
      tones: lines.map((l) => Array.from({ length: width }, (_, k): Tone => l.tones[k] ?? 'plain')),
      rowLabels: lines.map((l) => l.label),
      colLabels: Array.from({ length: width }, (_, k) => S(k)),
      depsLabel: 'letters and their counts',
    },
  );
}

const brutePic: Pic<In> = (v, input) => {
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const rest = typeof v['rest'] === 'string' ? v['rest'] : '';
  const count = v['count'] instanceof Map ? (v['count'] as Map<string, number>) : new Map<string, number>();
  const hot = typeof v['ch'] === 'string' ? v['ch'] : '';
  const letters = [...count.keys()];
  return rows([
    { label: 'word', cells: input.word.split(''), tones: input.word.split('').map((_, k): Tone => (k === i ? 'muted' : 'plain')) },
    { label: 'after deleting', cells: rest.split(''), tones: [] },
    { label: 'letter', cells: letters, tones: letters.map((x): Tone => (x === hot ? 'on' : 'plain')) },
    { label: 'count', cells: letters.map((x) => S(count.get(x) ?? 0)), tones: letters.map((x): Tone => (x === hot ? 'on' : 'done')) },
  ]);
};

const tablePic: Pic<In> = (v) => {
  const cnt = Array.isArray(v['cnt']) ? (v['cnt'] as number[]) : [];
  const c = typeof v['c'] === 'number' ? v['c'] : -1;
  const idx: number[] = [];
  for (let k = 0; k < cnt.length; k++) if ((cnt[k] ?? 0) > 0 || k === c) idx.push(k);
  return rows([
    { label: 'letter', cells: idx.map((k) => String.fromCharCode(97 + k)), tones: idx.map((k): Tone => (k === c ? 'on' : 'plain')) },
    { label: 'count', cells: idx.map((k) => S(cnt[k] ?? 0)), tones: idx.map((k): Tone => (k === c ? 'on' : (cnt[k] ?? 0) === 0 ? 'muted' : 'done')) },
  ]);
};

export const removeLetterToEqualizeFrequency = problem<In, boolean>({
  id: 'remove-letter-to-equalize-frequency',
  title: TITLE,
  source: restCredit(1356, TITLE, [
    page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/remove-letter-to-equalize-frequency'),
    doocs(2423, 'Remove Letter To Equalize Frequency'),
    leetcode('remove-letter-to-equalize-frequency', 2423, 'Remove Letter To Equalize Frequency'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1356'],
  fields: [{ name: 'word', label: 'Word', hint: '2 to 12 lowercase letters a–z, no spaces.' }],
  limits: '2–12 lowercase letters. (The original allows up to 100 letters; twelve keep every deletion readable.)',
  parse(raw): Parsed<In> {
    const w = lower(raw['word'], 'word', 12);
    if (!w.ok) return w;
    if (w.input.length < 2) return err('word', 'Enter at least 2 letters: one is deleted and something must remain.');
    return { ok: true, input: { word: w.input } };
  },
  oracle({ word }) {
    const tally: Record<string, number> = {};
    for (const ch of word) tally[ch] = (tally[ch] ?? 0) + 1;
    const counts = Object.values(tally);
    if (counts.length === 1) return true;
    const distinct = [...new Set(counts)].sort((x, y) => x - y);
    if (distinct.length === 1) return distinct[0] === 1;
    if (distinct.length > 2) return false;
    const lo = distinct[0] ?? 0;
    const hi = distinct[1] ?? 0;
    const nLo = counts.filter((x) => x === lo).length;
    const nHi = counts.filter((x) => x === hi).length;
    return (lo === 1 && nLo === 1) || (hi === lo + 1 && nHi === 1);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: brutePic,
  brute: {
    name: 'Delete each position and recount',
    idea: 'For each position, build the word without that letter, count every letter that is left in a map, and check whether all the counts are the same number. Each of the n deletions costs a full O(n) recount.',
    watch: ['i', 'rest', 'count', 'ch', 'sizes'],
    pic: brutePic,
    listing: `function solve({ word }) {
  for (let i = 0; i < word.length; i++) {
    const rest = word.slice(0, i) + word.slice(i + 1);
    const count = new Map();
    for (const ch of rest) {
      count.set(ch, (count.get(ch) ?? 0) + 1);
    }
    const sizes = new Set(count.values());
    if (sizes.size === 1) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Picks the position i of the letter to delete.', 'The deletion is compulsory and any position might be the right one.', 'i runs over every index of word.', 'Deleting one copy per distinct letter is enough, which is what the faster version uses.', 'Trying every single edit of an input.'),
      N(3, 'Builds the word without position i, rest.', 'The counts must be taken after the deletion.', 'The slice before i and the slice after i are joined.', 'Counting the whole word once and subtracting would avoid the copy.', 'Simulating an edit before testing a property.'),
      N(4, 'Starts an empty letter-to-count map.', 'Each deletion needs its own fresh tally.', 'A Map keyed by the letter, valued by how often it appears.', 'A 26-slot array is faster for lowercase letters; the map shows only letters present.', 'Frequency counting with a hash map.'),
      N(5, 'Walks over each letter ch of rest.', 'Every remaining letter adds one to its own count.', 'for…of visits the characters of the string in order.', 'An index loop works equally well.', 'The counting pass of any frequency problem.'),
      N(6, 'Adds one to the count of ch.', 'This builds the tally that will be compared.', 'A missing letter reads as 0 through ?? and becomes 1.', 'count.has(ch) with an if/else does the same in more lines.', 'The standard increment-or-insert on a map.'),
      N(8, 'Collects the distinct counts into a set, sizes.', 'All letters share one frequency exactly when this set has one member.', 'new Set drops repeated count values.', 'Comparing every count with the first one avoids the set.', 'Checking "all equal" by counting distinct values.'),
      N(9, 'Checks whether only one distinct count remains.', 'That is the success condition for this deletion.', 'Reads the size of the set just built.', 'sizes.size <= 1 would also accept an empty word, which cannot happen here.', 'The test that ends a search early.'),
      N(10, 'Returns true: this deletion balances the word.', 'One working deletion is all the question needs.', 'Leaves the loop at once without trying other positions.', 'Collecting every working position would answer a different question.', 'Early exit from a yes/no search.'),
      N(13, 'Returns false: no deletion balanced the word.', 'Every position has been tried and failed.', 'Reached only after the loop finishes without returning.', 'A flag set inside the loop is the longer equivalent.', 'The "none found" answer of an exhaustive search.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'n deletions each copy the word and recount it in O(n); the copy and the map need O(n) memory at most.' },
  },
  optimal: {
    name: 'Count once, try lowering each letter',
    idea: 'Count all 26 letters once. Deleting any copy of the same letter has the same effect, so for each letter present, lower its count by one, check whether all non-zero counts are equal, and put it back. That is 26 tries of 26 slots, no matter how long the word is.',
    watch: ['cnt', 'ch', 'c', 'left'],
    pic: tablePic,
    listing: `function solve({ word }) {
  const cnt = new Array(26).fill(0);
  for (const ch of word) {
    cnt[ch.charCodeAt(0) - 97]++;
  }
  for (let c = 0; c < 26; c++) {
    if (cnt[c] === 0) {
      continue;
    }
    cnt[c]--;
    const left = cnt.filter((x) => x > 0);
    if (left.every((x) => x === left[0])) {
      return true;
    }
    cnt[c]++;
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Creates 26 zero counts, cnt, one per letter a–z.', 'Only lowercase letters appear, so a fixed array is enough.', 'new Array(26).fill(0) gives slots 0 for a up to 25 for z.', 'A Map would also work and skip absent letters, at some speed cost.', 'Counting over a small fixed alphabet.'),
      N(3, 'Walks over each letter ch of the word.', 'Every letter must be counted once.', 'for…of visits the characters in order.', 'An index loop is equivalent.', 'The single counting pass.'),
      N(4, 'Adds one to the slot of ch.', 'This builds the full tally the tries will adjust.', 'charCodeAt(0) - 97 turns a into 0, b into 1 and so on.', 'A lookup string "abc…z".indexOf(ch) is slower and longer.', 'Mapping letters to array slots.'),
      N(6, 'Picks a letter c to delete one copy of.', 'Which copy is deleted does not matter, only which letter.', 'c runs over all 26 slots.', 'Looping over positions of the word repeats the same tries.', 'Enumerating a small fixed set of choices.'),
      N(7, 'Checks whether letter c is absent.', 'A letter that does not appear cannot be deleted.', 'A zero count means the letter is not in the word.', 'Building a list of present letters first would avoid the check.', 'Skipping impossible choices.'),
      N(8, 'Skips to the next letter.', 'Nothing can be deleted for this c.', 'continue jumps to the loop update c++.', 'Nesting the rest inside an else would deepen the indentation.', 'Guard clauses in a loop.'),
      N(10, 'Lowers the count of c by one, simulating the deletion.', 'The balance has to be judged after the deletion.', 'Changes the shared tally in place; it is restored below.', 'Copying the array for each try avoids the undo but allocates every time.', 'Try, test, undo: backtracking on a counter.'),
      N(11, 'Keeps the counts of letters still present, left.', 'Letters at zero are gone and must not take part in the comparison.', 'filter keeps the positive counts.', 'Tracking the min and max positive counts in a loop avoids the new array.', 'Ignoring letters that dropped out.'),
      N(12, 'Checks whether every remaining count equals the first one.', 'That is exactly "every letter appears equally often".', 'every stops at the first count that differs.', 'Comparing min and max of left gives the same answer.', 'Testing a list for all-equal values.'),
      N(13, 'Returns true: deleting one c balances the word.', 'A single working deletion answers the question.', 'Stops at once without trying more letters.', 'Counting how many letters work is a different question.', 'Early exit from a yes/no search.'),
      N(15, 'Puts the deleted copy of c back.', 'The next try must start from the true tally.', 'Undoes the decrement on line 10.', 'Without it, later tries would see two deletions.', 'The undo step of try-test-undo.'),
      N(17, 'Returns false: no single deletion balances the word.', 'Every present letter has been tried.', 'Reached only when the loop ends without returning.', 'A case analysis on the counts can reach the same verdict without trying.', 'The "none works" answer of an exhaustive search.'),
    ],
    complexity: { time: 'O(n + C^2)', space: 'O(C)', reason: 'One O(n) counting pass, then up to C = 26 tries that each scan the C counts; only the C counts are stored.' },
  },
  teaching: {
    statement: 'You are given a word of lowercase letters. You must delete exactly one letter. Decide whether, after the deletion, every letter that still appears in the word appears the same number of times.',
    inputFormat: 'word: lowercase letters a–z, at least 2 of them.',
    outputFormat: 'true if some single deletion balances the letter counts, otherwise false.',
    intuition: 'Only counts matter, and deleting any copy of a letter lowers that letter\'s count by one. So there are at most 26 different deletions to try: lower one count, see whether the positive counts are all equal, then undo.',
    bruteForce: 'Delete each position in turn and recount the rest from scratch: O(n²) time.',
    optimal: 'Count once, then for each present letter lower its count, compare the positive counts, and restore: O(n + 26²) time, O(26) memory.',
    edgeCases: ['A word made of one repeated letter is always true: what remains is still one letter.', 'A word whose letters are all different is true: any deletion leaves every count at 1.', 'All counts equal and above 1 with two or more letters is false: one deletion breaks the tie.', 'Deleting a letter that appears once removes it entirely, so it no longer needs to match.'],
    mistakes: ['Treating the deletion as optional and answering true for an already balanced word like ppqq.', 'Comparing zero counts too, so a letter deleted completely seems to break the balance.', 'Forgetting to restore the count after a failed try.'],
    hints: ['Does it matter which copy of a letter you delete?', 'How many genuinely different deletions are there at most?'],
    interview: 'Point out that the deletion is mandatory, then give the 26-tries method; it is short and hard to get wrong. A case analysis on the frequency of frequencies is possible, but it has several easy-to-miss cases, so mention it rather than lead with it.',
  },
  examples: [
    { name: 'One letter has a spare copy', raw: { word: 'xyyz' }, why: 'Deleting one y leaves x, y and z once each; trying x first fails and has to be undone.' },
    { name: 'Already balanced is not enough', raw: { word: 'ppqq' }, why: 'Every deletion leaves counts 1 and 2, so the answer is false even though the word starts balanced.' },
    { name: 'Lower the bigger count', raw: { word: 'dddee' }, why: 'Deleting a d makes both counts 2.' },
    { name: 'Drop a lone letter', raw: { word: 'kkkl' }, why: 'Deleting l removes it completely; only k remains.' },
    { name: 'Three different counts', raw: { word: 'abbccc' }, why: 'Counts 1, 2 and 3 cannot all meet after one deletion: false.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.4) {
      const k = randInt(rand, 1, 3);
      const f = randInt(rand, 1, 3);
      const letters = 'abcdefg'.slice(0, k + 1).split('');
      let w = '';
      for (let x = 0; x < k; x++) w += (letters[x] ?? 'a').repeat(f);
      w += randWord(rand, randInt(rand, 1, 2), letters.join(''));
      return { word: w.length < 2 ? 'ab' : w.slice(0, 12) };
    }
    const n = randInt(rand, 2, 12);
    return { word: randWord(rand, n, r < 0.7 ? 'ab' : r < 0.9 ? 'abc' : 'abcdef') };
  },
});
