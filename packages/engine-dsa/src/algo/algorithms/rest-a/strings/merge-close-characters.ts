import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const MAX = 8;

const header = solveNote(
  'returns the string left after every close pair of equal letters has been merged',
  's (lowercase letters) and k (the largest gap that still counts as close)',
  'A plain function over one string; strings are rebuilt rather than edited in place.',
  'Collapsing repeated marks that sit near each other, such as de-duplicating nearby events in a log.',
);

const at = (v: unknown, limit: number): number[] => (typeof v === 'number' && v < limit ? [v] : []);

export const mergeCloseCharacters = problem<In, string>({
  id: 'merge-close-characters',
  title: 'Merge Close Characters',
  source: restCredit(1291, 'Merge Close Characters', [tufPage('merge-close-characters', 'Merge Close Characters')]),
  family: 'string',
  catalogueIds: ['t1291'],
  fields: [
    { name: 's', label: 'Text s', hint: `Lowercase letters a–z only, 1 to ${S(MAX)} of them.` },
    { name: 'k', label: 'Closeness k', hint: 'A whole number from 1 up to the length of s.' },
  ],
  limits: `s has 1–${S(MAX)} lowercase letters; 1 ≤ k ≤ length of s. (The original allows 100 letters; eight keeps every merge pass readable.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX);
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 1, MAX);
    if (!k.ok) return k;
    if (k.input > s.input.length) return err('k', `k is ${S(k.input)} but s has only ${S(s.input.length)} letters; k may not exceed the length.`);
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle({ s, k }) {
    const letters = s.split('');
    for (;;) {
      let done = true;
      for (let i = 0; i < letters.length && done; i++) {
        const next = letters.indexOf(letters[i] ?? '', i + 1);
        if (next !== -1 && next - i <= k) {
          letters.splice(next, 1);
          done = false;
        }
      }
      if (done) return letters.join('');
    }
  },
  format: (o) => o,
  pic(v, input) {
    if (typeof v['out'] === 'string') {
      const out = v['out'];
      const last = v['last'] instanceof Map && typeof v['c'] === 'string' ? (v['last'] as Map<string, number>).get(v['c']) : undefined;
      return textViz([
        { label: 'kept so far', text: out, hot: last === undefined ? [] : [last] },
        { label: 'input s', text: input.s },
      ]);
    }
    const t = typeof v['t'] === 'string' ? v['t'] : input.s;
    const i = at(v['i'], t.length);
    const j = at(v['j'], t.length);
    return textViz([
      { label: 'current string', text: t, hot: [...i, ...j] },
      { label: 'input s', text: input.s },
    ]);
  },
  brute: {
    name: 'Simulate the merges one at a time',
    idea: 'Repeatedly scan the current string for the valid pair with the smallest left index (and, for that left index, the smallest right index) whose letters match and whose gap is at most k. Delete the right letter and start again. Each merge costs a scan of up to n·k pairs, so O(n²·k) overall.',
    watch: ['t', 'merged', 'i', 'j'],
    listing: `function solve({ s, k }) {
  let t = s;
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < t.length && !merged; i++) {
      for (let j = i + 1; j <= i + k && j < t.length && !merged; j++) {
        if (t[i] === t[j]) {
          t = t.slice(0, j) + t.slice(j + 1);
          merged = true;
        }
      }
    }
  }
  return t;
}`,
    notes: [
      header,
      N(2, 'Copies s into t, the current string.', 'Merges change the string; t holds its latest form.', 'Strings are immutable, so t is just a new name for the same text until it is rebuilt.', 'An array of letters with splice would also work, at the same cost.', 'Simulations that rewrite their state each round.'),
      N(3, 'Sets merged to true so the first round runs.', 'The loop below repeats as long as the previous round merged something.', 'A boolean flag that each round resets and sets again on a merge.', 'A for (;;) with break would do the same without the starting value.', 'The "repeat until nothing changes" pattern.'),
      N(4, 'Runs another round while the last one merged a pair.', 'A merge shifts letters left, which can bring new pairs within k, so the scan must restart.', 'Stops after a round with no merge: the string is stable.', 'Continuing the scan in place would break the rule that the smallest left index goes first.', 'Fixed-point loops.'),
      N(5, 'Clears the flag at the start of the round.', 'Only a merge in this round may set it again.', 'A plain assignment to false.', 'Counting merges instead of a flag works too.', 'Resetting a change flag per pass.'),
      N(6, 'Tries each left index i, smallest first.', 'The rule says the pair with the smallest left index merges first.', 'i runs over the current string and stops once a merge happened.', 'Scanning from the right would pick the wrong pair when several are valid.', 'Searching for the first valid pair in a fixed order.'),
      N(7, 'Tries each right index j from i + 1 up to i + k.', 'Only letters at most k apart are close, and the smallest j wins a tie.', 'j stops at i + k, at the end of the string, or after a merge.', 'Looking past i + k would merge letters that are too far apart.', 'Bounded-distance pair search.'),
      N(8, 'Checks whether the two letters match.', 'Only identical letters may merge.', 'Compares one character with another.', 'Comparing case-insensitively is not needed: the text is all lowercase.', 'Testing a candidate pair.'),
      N(9, 'Deletes the right letter of the pair, t[j].', 'Merging keeps the left copy; the letters after j shift one place left.', 'Two slices around j are joined into a new string.', 'Deleting the left copy instead would change later distances and the result.', 'Removing one character from a string.'),
      N(10, 'Flags that a merge happened.', 'The loops stop and the next round starts from the left again.', 'Sets merged to true, which ends both for loops.', 'A labelled break would exit both loops without the flag test.', 'Signalling a change to an outer loop.'),
      N(15, 'Returns the string once no close pair is left.', 'The last round found nothing, so no further merge is possible.', 't holds the final text.', 'Returning its length would answer a different question.', 'The end of a fixed-point simulation.'),
    ],
    complexity: { time: 'O(n²·k)', space: 'O(n)', reason: 'Up to n - 1 merges, each preceded by a scan of at most n·k pairs and an O(n) rebuild; the current string takes O(n).' },
  },
  optimal: {
    name: 'Build the result left to right, remembering each letter\'s last kept position',
    idea: 'Merges only ever delete letters on the right, so the kept prefix never changes again. Read s once; keep a letter unless the same letter was kept at most k places back in the result, measured in the result itself. A map from letter to its last kept position makes each check O(1).',
    watch: ['out', 'last', 'c'],
    listing: `function solve({ s, k }) {
  let out = '';
  const last = new Map();
  for (const c of s) {
    if (last.has(c) && out.length - last.get(c) <= k) {
      continue;
    }
    last.set(c, out.length);
    out += c;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the result string out empty.', 'Letters that survive are appended in order.', 'An empty string that grows by one letter at a time.', 'An array joined at the end is faster for long text; eight letters do not need it.', 'Building an output with a stack-like scan.'),
      N(3, 'Creates last: letter → index of its latest copy in out.', 'Closeness is measured in the merged string, so positions are taken from out, not from s.', 'A Map with at most 26 keys.', 'An array of 26 numbers indexed by letter code works the same.', 'Remembering the most recent position of each key.'),
      N(4, 'Reads each letter c of s in order.', 'Every kept letter to the left is final by the time c arrives, so c can be judged now.', 'for…of over a string yields its characters.', 'An index loop works the same; the index into s is not needed.', 'One-pass scans that settle each item when it is read.'),
      N(5, 'Checks whether c was kept at most k places back.', 'If so, c would sit within k of that copy (its position would be out.length) and be merged into it.', 'has guards the lookup; the gap is out.length minus the stored index.', 'Measuring the gap in s would ignore letters already deleted between them.', 'Distance checks against the latest occurrence.'),
      N(6, 'Skips c: it merges into the earlier copy.', 'A merged letter disappears, so it is not added and not recorded.', 'continue jumps to the next letter.', 'Recording its position anyway would make later gaps wrong.', 'Dropping an item that fails a filter.'),
      N(8, 'Records that c is now kept at position out.length.', 'Later copies of c measure their gap from this, the nearest kept copy.', 'set overwrites the older position: only the latest copy matters.', 'Keeping every position in a list wastes memory; only the last one is ever compared.', 'Updating a last-seen table.'),
      N(9, 'Appends c to the result.', 'It survived the check, so it is part of the final string.', 'String concatenation adds one letter.', 'Pushing to an array is the same idea.', 'Growing an output string.'),
      N(11, 'Returns the merged string.', 'Every letter of s was kept or merged exactly once.', 'out holds the survivors in their original order.', 'Returning out.length would only give the count.', 'The end of a one-pass build.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each letter is read once with O(1) map work (the map holds at most 26 entries); the result string takes O(n).' },
  },
  teaching: {
    statement: 'You get a string of lowercase letters and a number k. Two equal letters are "close" when their positions in the current string differ by at most k. While some close pair exists, take the one whose left position is smallest (break ties by the smaller right position), delete its right letter, and let the later letters shift left. Return the string once no close pair is left.',
    inputFormat: 's: lowercase letters. k: a whole number from 1 to the length of s.',
    outputFormat: 'The final string after all merges.',
    intuition: 'A merge only ever removes the right-hand letter, so once a letter has no earlier close copy, nothing to its left can change again. That means the result can be built left to right: each new letter either lands within k of its own latest kept copy (and vanishes) or is kept.',
    bruteForce: 'Simulate: find the first close pair by scanning, delete its right letter, rescan from the start. Up to n merges, each with an O(n·k) scan: O(n²·k).',
    optimal: 'Scan once, keeping the result and each letter\'s last position in it. Skip a letter whose last kept copy is at most k back; otherwise append it. O(n) time.',
    edgeCases: ['A single letter → it is returned unchanged.', 'k = 1: only directly adjacent equal letters merge, so "aab" becomes "ab".', 'Deleting letters can bring two equal letters close that were far apart in s.', 'No repeated letters → the string is unchanged.'],
    mistakes: ['Measuring the gap in the original string instead of the current one.', 'Deleting the left letter of the pair instead of the right one.', 'Recording a merged letter\'s position, which shortens later gaps by mistake.'],
    hints: ['After a merge, can anything to the left of the deleted letter change?', 'When a new letter arrives, which earlier copy is the only one worth checking?', 'Where would the new letter sit in the result if it were kept?'],
    interview: 'Start with the direct simulation and its rule for choosing a pair. Then argue that the kept prefix is final, which turns the simulation into a one-pass scan with a last-position table. Test it on a case where deletions bring two far-apart letters together.',
  },
  examples: [
    { name: 'Deletions bring letters closer', raw: { s: 'abbaab', k: '2' }, why: 'Removing the second b pulls the later a\'s within 2 of the first a, so the result shrinks to "ab".' },
    { name: 'Too far apart', raw: { s: 'abca', k: '2' }, why: 'The two a\'s are 3 apart and nothing between them merges: unchanged.' },
    { name: 'Adjacent only, k = 1', raw: { s: 'aabcc', k: '1' }, why: 'Only neighbours merge: "abc".' },
    { name: 'Single letter', raw: { s: 'z', k: '1' }, why: 'The smallest input: nothing can merge.' },
    { name: 'Interleaved repeats', raw: { s: 'xyxyzx', k: '3' }, why: 'Several merges in a row; each changes the distances for the next.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const s = randWord(rand, n, rand() < 0.5 ? 'ab' : 'abcd');
    const k = randInt(rand, 1, n);
    return { s, k: S(k) };
  },
});
