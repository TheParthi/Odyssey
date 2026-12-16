import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, doocs, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly word: string;
}

const header = solveNote(
  'returns every generalized abbreviation of word, sorted as text',
  'word',
  'A plain function is enough; the search state fits in a few local variables.',
  'Listing every way to shorten a token, e.g. fuzzy matching of abbreviated names.',
);

/** Independent answer: split the word into every sequence of kept letters and hidden runs, recursively by cut points. */
function allAbbreviations(w: string): string[] {
  if (w.length === 0) return [''];
  const out: string[] = [];
  for (const rest of allAbbreviations(w.slice(1))) out.push((w[0] ?? '') + rest);
  for (let len = 1; len <= w.length; len++) {
    const after = w.slice(len);
    if (after.length === 0) out.push(String(len));
    else for (const rest of allAbbreviations(after.slice(1))) out.push(String(len) + (after[0] ?? '') + rest);
  }
  return out;
}

export const generalizedAbbreviation = problem<In, string[]>({
  id: 'generalized-abbreviation',
  title: 'Generalized Abbreviation',
  source: restCredit(545, 'Generalized Abbreviation', [
    page('TakeUForward practice page: "Generalized Abbreviation"', 'https://takeuforward.org/practice/dsa/generalized-abbreviation'),
    doocs(320, 'Generalized Abbreviation'),
    leetcode('generalized-abbreviation', 320, 'Generalized Abbreviation'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0545'],
  fields: [{ name: 'word', label: 'Word', hint: '1 to 6 lowercase letters a–z.' }],
  limits: 'A word of 1–6 lowercase letters (at most 64 abbreviations). (The original allows 15 letters, which makes 32,768 abbreviations.)',
  parse(raw): Parsed<In> {
    const w = lower(raw['word'], 'word', 6);
    if (!w.ok) return w;
    return { ok: true, input: { word: w.input } };
  },
  oracle({ word }) {
    return [...new Set(allAbbreviations(word))].sort();
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    if (typeof v['mask'] === 'number') {
      const mask = v['mask'];
      const j = typeof v['j'] === 'number' ? v['j'] : -1;
      const hidden = Array.from({ length: input.word.length }, (_, k) => k).filter((k) => ((mask >> k) & 1) === 1);
      const s = typeof v['s'] === 'string' ? v['s'] : '';
      return textViz([{ label: 'word (dim = hidden by mask)', text: input.word, off: hidden, hot: j >= 0 && j < input.word.length ? [j] : [] }, { label: 'abbreviation so far', text: s === '' ? ' ' : s }], 'positions');
    }
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const cur = typeof v['cur'] === 'string' ? v['cur'] : '';
    const count = typeof v['count'] === 'number' ? v['count'] : 0;
    return textViz([{ label: 'word (lit = letter being decided)', text: input.word, hot: i >= 0 && i < input.word.length ? [i] : [], done: Array.from({ length: Math.max(0, i) }, (_, k) => k) }, { label: `built so far (+${String(count)} hidden pending)`, text: cur === '' ? ' ' : cur }], 'positions');
  },
  brute: {
    name: 'One bit per letter: try every mask',
    idea: 'Each letter is either kept or hidden, so a number from 0 to 2ⁿ − 1 can say which letters are hidden (bit j set = letter j hidden). For each mask, scan the letters, count each run of hidden letters and write the count before the next kept letter. Finally sort the list.',
    watch: ['mask', 'j', 'run', 's', 'res.length'],
    listing: `function solve({ word }) {
  const n = word.length;
  const res = [];
  let s = '';
  let run = 0;
  let j = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    s = '';
    run = 0;
    for (j = 0; j < n; j++) {
      if ((mask >> j) & 1) {
        run++;
      } else {
        s += (run > 0 ? run : '') + word[j];
        run = 0;
      }
    }
    if (run > 0) s += run;
    res.push(s);
  }
  return res.sort();
}`,
    notes: [
      header,
      N(2, 'Stores the word length n.', 'There are n letters to decide and 2ⁿ masks to try.', 'word.length read once.', 'Reading word.length in every loop test works the same.', 'Naming a size used in several places.'),
      N(3, 'Creates res, the list of abbreviations.', 'Every mask gives exactly one abbreviation.', 'An empty array filled once per mask.', 'A Set is not needed: different masks give different abbreviations.', 'Collecting the outputs of an enumeration.'),
      N(4, 'Declares s, the abbreviation being built.', 'It is rebuilt from scratch for each mask.', 'Declared once before the loops so it is always in view.', 'Declaring it inside the loop is equally correct.', 'Building a string piece by piece.'),
      N(5, 'Declares run, the length of the current stretch of hidden letters.', 'A stretch of hidden letters is written as one number, not one per letter.', 'run counts up while letters are hidden.', 'Writing "1" for each hidden letter would make adjacent numbers, which are not allowed.', 'Run-length counting.'),
      N(6, 'Declares j, the letter index.', 'The inner loop reuses it for every mask.', 'Declared once before the loops.', 'A let inside the for header is the same logic.', 'Keeping loop indices visible during a trace.'),
      N(7, 'Tries every mask from 0 to 2ⁿ − 1.', 'Each mask is one choice of hidden letters, and all choices are needed.', '1 << n is 2ⁿ; mask counts up to it.', 'Recursion over keep/hide makes the same choices one letter at a time.', 'Enumerating all subsets with a bitmask.'),
      N(8, 'Clears s for this mask.', 'Each abbreviation starts empty.', 'Assigns the empty string.', 'Building into an array and joining avoids string copies, a small gain here.', 'Resetting per-iteration state.'),
      N(9, 'Clears the hidden-run counter.', 'No letters have been hidden yet for this mask.', 'Sets run back to 0.', 'Forgetting this would carry a count over from the previous mask.', 'Resetting per-iteration state.'),
      N(10, 'Looks at each letter position j.', 'Each letter is either kept or hidden by this mask.', 'j runs from 0 to n − 1.', 'Reading bits from the top would build the string right to left.', 'Scanning the bits of a mask.'),
      N(11, 'Checks whether bit j of the mask is set: letter j is hidden.', 'Hidden letters are counted, kept letters are written.', 'Shift the mask right by j and keep the lowest bit.', 'mask & (1 << j) tests the same bit.', 'Reading one bit of a bitmask.'),
      N(12, 'Counts one more hidden letter.', 'The stretch of hidden letters just grew by one.', 'run goes up by one.', 'Writing a digit now would split one stretch into several numbers.', 'Extending a run.'),
      N(14, 'Writes any pending count, then the kept letter.', 'A kept letter ends the hidden stretch, so its length is written first.', 'Adds run (if above 0) and word[j] to s.', 'Writing the count when the stretch starts is impossible: its length is not known yet.', 'Flushing a run when it ends.'),
      N(15, 'Resets the hidden-run counter.', 'The stretch has been written; a new one may start later.', 'Sets run back to 0 after the flush.', 'Leaving it would add old letters to the next stretch.', 'Starting a fresh run.'),
      N(18, 'Writes the count of hidden letters at the end of the word, if any.', 'A stretch that runs to the last letter has no kept letter to flush it.', 'A one-line if appends run to s.', 'Adding a sentinel kept letter would avoid this line but complicate the output.', 'Flushing the final run after a scan.'),
      N(19, 'Saves this mask\'s abbreviation.', 'Each mask is one answer.', 'push adds s to res.', 'Printing it instead would lose the list.', 'Recording one result per enumeration step.'),
      N(21, 'Returns the abbreviations sorted as text.', 'Odyssey asks for the list sorted, so the order is the same whatever method is used.', 'Default sort compares strings character by character (digits before letters).', 'Sorting with numeric awareness would order "10" after "9"; plain text order is what is asked.', 'Making an any-order answer deterministic.'),
    ],
    complexity: { time: 'O(n² · 2ⁿ)', space: 'O(n)', reason: 'There are 2ⁿ masks and each is scanned letter by letter, n steps; sorting the 2ⁿ strings takes about n · 2ⁿ comparisons of up to n characters, which dominates. Apart from the output, only the string being built is held.' },
  },
  optimal: {
    name: 'Backtrack: hide or keep each letter',
    idea: 'Walk the word left to right carrying the text built so far and how many letters are hidden but not yet written. At each letter branch twice: hide it (count + 1) or keep it (write the pending count, then the letter). At the end, write any pending count. Shared prefixes are built once.',
    watch: ['i', 'cur', 'count', 'res.length'],
    listing: `function solve({ word }) {
  const res = [];
  function go(i, cur, count) {
    if (i === word.length) {
      res.push(count > 0 ? cur + count : cur);
      return;
    }
    go(i + 1, cur, count + 1);
    go(i + 1, cur + (count > 0 ? count : '') + word[i], 0);
  }
  go(0, '', 0);
  return res.sort();
}`,
    notes: [
      header,
      N(2, 'Creates res, the list of abbreviations.', 'Every complete path of choices is one answer.', 'An empty array filled at the leaves.', 'A Set is not needed: each path gives a different abbreviation.', 'Collecting the outputs of a backtracking search.'),
      N(3, 'Declares go(i, cur, count): decide letters from i on, given the text so far and the hidden letters not yet written.', 'Carrying count lets a stretch of hidden letters become one number.', 'cur is a string, so each call gets its own copy and nothing must be undone.', 'A shared array with push and pop saves copies but needs undo steps.', 'Backtracking with the state passed as arguments.'),
      N(4, 'Checks whether every letter has been decided.', 'Then the abbreviation is complete except for a pending count.', 'i equal to word.length means no letters remain.', 'Checking cur.length cannot work: numbers make cur shorter than the word.', 'The leaf test of backtracking.'),
      N(5, 'Saves the finished abbreviation, adding the pending count if any.', 'Hidden letters at the end of the word have not been written yet.', 'A conditional chooses cur + count or cur, then push.', 'Always appending count would add a stray "0".', 'Flushing state at a leaf.'),
      N(6, 'Returns to try the other branch higher up.', 'This path is finished.', 'A bare return ends this call.', 'Falling through would read past the end of the word.', 'Ending a leaf call.'),
      N(8, 'Branch 1: hides letter i.', 'Hidden letters are only counted; the count is written when the stretch ends.', 'Recurses with i + 1, the same text, count + 1.', 'Writing a digit right away would put two numbers next to each other.', 'The "hide" choice of a two-way branch.'),
      N(9, 'Branch 2: keeps letter i, writing the pending count first.', 'A kept letter ends any stretch of hidden letters, so its length goes before it.', 'Recurses with i + 1, the text plus count (if any) plus word[i], and count 0.', 'Keeping before hiding just changes the order answers are found; they are sorted at the end.', 'The "keep" choice of a two-way branch.'),
      N(11, 'Starts at the first letter with nothing built and nothing hidden.', 'Every abbreviation grows from the empty one.', 'go(0, "", 0) explores the whole tree.', 'An iterative stack of (i, cur, count) states works the same.', 'The first call of a recursive search.'),
      N(12, 'Returns the abbreviations sorted as text.', 'Odyssey asks for the list sorted so the answer is deterministic.', 'Default sort compares strings character by character (digits before letters).', 'Emitting in sorted order directly would need a careful branch order; one sort is simpler.', 'Making an any-order answer deterministic.'),
    ],
    complexity: { time: 'O(n² · 2ⁿ)', space: 'O(n)', reason: 'The search tree has 2ⁿ leaves and about 2ⁿ⁺¹ calls, each copying a string of up to n characters; the final sort of 2ⁿ strings costs about n · 2ⁿ comparisons of up to n characters. The recursion is n calls deep (output not counted).' },
  },
  teaching: {
    statement: 'Abbreviate a word by hiding some of its letters: every maximal stretch of hidden, consecutive letters is replaced by its length. You may hide any set of letters, none or all of them; two numbers never touch, because neighbouring hidden letters form one stretch. List every possible abbreviation, sorted as text.',
    inputFormat: 'word: lowercase letters a–z (here 1 to 6 of them).',
    outputFormat: 'A list of 2ⁿ abbreviation strings, sorted lexicographically as text (digits sort before letters).',
    intuition: 'Each letter is independently hidden or kept, so there are exactly 2ⁿ abbreviations: one per subset of positions. The only subtlety is writing a stretch of hidden letters as one number, which means counting until a kept letter (or the end) arrives.',
    bruteForce: 'Count a mask from 0 to 2ⁿ − 1; bit j says whether letter j is hidden. Scan each mask, counting hidden runs and writing the count before each kept letter and at the end.',
    optimal: 'Backtrack letter by letter carrying (position, text so far, pending hidden count): hide → count + 1; keep → write the count and the letter. Same O(n · 2ⁿ) output work, but shared prefixes are built once and no bit tricks are needed.',
    edgeCases: ['A one-letter word has two abbreviations: the letter itself and "1".', 'Hiding every letter gives just the length, e.g. "4" for a four-letter word.', 'Hiding nothing gives the word itself.', 'Repeated letters (as in "moon") still give 2ⁿ different abbreviations.'],
    mistakes: ['Writing a count per hidden letter ("11" instead of "2"), which makes numbers touch.', 'Forgetting the pending count at the end of the word.', 'Appending "0" when no letters were hidden before a kept letter.', 'Sorting numerically or leaving the order unspecified when a fixed order is required.'],
    hints: ['How many choices does each letter have, and how many abbreviations does that make in total?', 'When can you write the number for a stretch of hidden letters?'],
    interview: 'Confirm that neighbouring hidden letters merge into one number and whether an order is required. Show the 2ⁿ count first, then either the bitmask enumeration or the hide/keep backtracking; both are O(n · 2ⁿ) because the output itself is that big.',
  },
  examples: [
    { name: 'Repeated letters', raw: { word: 'moon' }, why: 'Four letters give 16 abbreviations, from "moon" to "4"; the doubled o shows letters are told apart by position.' },
    { name: 'One letter', raw: { word: 'z' }, why: 'The smallest word: just "z" and "1".' },
    { name: 'Six letters', raw: { word: 'banana' }, why: 'The largest allowed word: 64 abbreviations, including several hidden stretches in one.' },
  ],
  generate(rand) {
    return { word: randWord(rand, randInt(rand, 1, 6), 'abcdefgh') };
  },
});
