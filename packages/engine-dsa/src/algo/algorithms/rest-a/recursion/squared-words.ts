import type { Parsed } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly words: string[];
}

type Out = string[][];

const MAX = 5;

const header = solveNote(
  'returns every choice of four different words that form the edges of a square frame with matching corners, sorted',
  'words (distinct four-letter words)',
  'A plain function with nested choices; each level picks one edge of the frame.',
  'Fitting pieces whose ends must meet, like the border of a crossword or a picture frame made of labelled strips.',
);

const word = (v: unknown): string | null => (typeof v === 'string' && v.length === 4 ? v : null);

export const squaredWords = problem<In, Out>({
  id: 'squared-words',
  title: 'Squared Words',
  source: restCredit(1293, 'Squared Words', [tufPage('squared-words', 'Squared Words')]),
  family: 'recursion',
  catalogueIds: ['t1293'],
  fields: [{ name: 'words', label: 'Words', hint: `4 to ${S(MAX)} different four-letter lowercase words, separated by spaces or commas.` }],
  limits: `4–${S(MAX)} distinct words, each exactly 4 lowercase letters. (The original allows 15 words; five keeps the brute force\'s n⁴ choices traceable.)`,
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 4, max: MAX, maxLen: 4 });
    if (!w.ok) return w;
    const short = w.input.find((x) => x.length !== 4);
    if (short !== undefined) return err('words', `"${short}" has ${S(short.length)} letters; every word must have exactly 4.`);
    if (new Set(w.input).size !== w.input.length) return err('words', 'The words must all be different.');
    return { ok: true, input: { words: w.input } };
  },
  oracle({ words }) {
    const result: string[][] = [];
    for (const left of words) {
      for (const right of words) {
        if (left === right) continue;
        const tops = words.filter((t) => t !== left && t !== right && t[0] === left[0] && t[3] === right[0]);
        const bottoms = words.filter((b) => b !== left && b !== right && b[0] === left[3] && b[3] === right[3]);
        for (const t of tops) for (const b of bottoms) if (t !== b) result.push([t, left, right, b]);
      }
    }
    const before = (p: string[], q: string[]): number => {
      for (let i = 0; i < 4; i++) {
        const x = p[i] ?? '';
        const y = q[i] ?? '';
        if (x !== y) return x < y ? -1 : 1;
      }
      return 0;
    };
    return result.sort(before);
  },
  format: (o) => (o.length === 0 ? '[]' : o.map((c) => `[${c.join(', ')}]`).join('\n')),
  pic(v) {
    const top = word(v['top']);
    const left = word(v['left']);
    const right = word(v['right']);
    const bottom = word(v['bottom']);
    const cells = Array.from({ length: 4 }, (): string[] => ['', '', '', '']);
    const tones = Array.from({ length: 4 }, (): Array<'plain' | 'on' | 'muted'> => ['plain', 'plain', 'plain', 'plain']);
    const put = (r: number, c: number, ch: string | undefined): void => {
      const row = cells[r];
      const toneRow = tones[r];
      if (row === undefined || toneRow === undefined || ch === undefined) return;
      const old = row[c] ?? '';
      row[c] = old === '' || old === ch ? ch : `${old}≠${ch}`;
      toneRow[c] = old !== '' && old !== ch ? 'muted' : r === 0 || r === 3 ? (c === 0 || c === 3 ? 'on' : 'plain') : 'plain';
    };
    for (let k = 0; k < 4; k++) {
      if (top !== null) put(0, k, top[k]);
      if (left !== null) put(k, 0, left[k]);
      if (right !== null) put(k, 3, right[k]);
      if (bottom !== null) put(3, k, bottom[k]);
    }
    return gridViz(cells, { rowLabels: ['top', '', '', 'bottom'], colLabels: ['left', '', '', 'right'], tones, depsLabel: 'corner letters shared by two edges (≠ marks a clash)' });
  },
  brute: {
    name: 'Try every ordered choice of four words',
    idea: 'Pick a word for each edge in every possible way (n⁴ ordered choices), keep the choices where all four words differ and all four corners match, then sort. Simple, but the work grows with the fourth power of the word count.',
    watch: ['found', 'top', 'left', 'right', 'bottom'],
    listing: `function solve({ words }) {
  const found = [];
  for (const top of words) {
    for (const left of words) {
      for (const right of words) {
        for (const bottom of words) {
          if (new Set([top, left, right, bottom]).size === 4 && top[0] === left[0] && top[3] === right[0] && left[3] === bottom[0] && right[3] === bottom[3]) {
            found.push([top, left, right, bottom]);
          }
        }
      }
    }
  }
  found.sort((p, q) => (p.join(' ') < q.join(' ') ? -1 : 1));
  return found;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of valid frames, found.', 'Every valid [top, left, right, bottom] choice is collected here.', 'An empty array that grows with push.', 'Counting only would lose the frames the problem asks for.', 'Collecting all solutions of a search.'),
      N(3, 'Chooses the top edge, top.', 'Every word may be the top of some frame.', 'for…of over all words.', 'Choosing left first gives the same set of frames in another order.', 'The first level of an exhaustive choice.'),
      N(4, 'Chooses the left edge, left.', 'Any word could go down the left side.', 'for…of over all words again, including top itself for now.', 'Filtering by the corner letter here would prune early, as the optimal version does.', 'The second level of an exhaustive choice.'),
      N(5, 'Chooses the right edge, right.', 'Any word could go down the right side.', 'A third loop over every word.', 'Skipping repeats here would cut work; this version checks everything at the end.', 'The third level of an exhaustive choice.'),
      N(6, 'Chooses the bottom edge, bottom.', 'With all four edges chosen, the frame can be judged.', 'The fourth nested loop; n⁴ passes in total.', 'Four loops are easy to read but cost n⁴ checks.', 'The last level of a brute-force enumeration.'),
      N(7, 'Checks that the words differ and all four corners match.', 'A frame needs four different words, and each corner letter is shared by two edges.', 'A Set of the four words has size 4 only when they are all different; then the four corner equalities.', 'Checking each corner at its own loop level would stop hopeless choices early.', 'Validating a complete candidate.'),
      N(8, 'Records this frame.', 'It passed every rule.', 'push adds a new four-word array.', 'Pushing a joined string would make the sort simpler but changes the output shape.', 'Saving a solution.'),
      N(14, 'Sorts the frames in dictionary order.', 'The problem wants the list in ascending lexicographic order.', 'Every word has 4 letters, so comparing the space-joined texts compares word by word.', 'localeCompare would also work but depends on locale rules.', 'Making the output order deterministic.'),
      N(15, 'Returns every valid frame.', 'All n⁴ choices have been checked.', 'An empty list when no frame exists.', 'Returning only the first frame would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n⁴)', reason: 'Four nested loops make n⁴ choices with an O(1) check each; in the worst case many of them are valid and stored.' },
  },
  optimal: {
    name: 'Choose edge by edge, only from words with the right first letter',
    idea: 'Group the words by first letter. Once top is chosen, left must start with top[0] and right with top[3]; once left is chosen, bottom must start with left[3]. Each level only looks at its bucket and skips words already used, so dead choices are never explored.',
    watch: ['byFirst', 'w', 'found', 'top', 'left', 'right', 'bottom'],
    listing: `function solve({ words }) {
  const byFirst = new Map();
  for (const w of words) {
    byFirst.set(w[0], (byFirst.get(w[0]) ?? []).concat([w]));
  }
  const found = [];
  for (const top of words) {
    for (const left of byFirst.get(top[0]) ?? []) {
      if (left === top) continue;
      for (const right of byFirst.get(top[3]) ?? []) {
        if (right === top || right === left) continue;
        for (const bottom of byFirst.get(left[3]) ?? []) {
          if (bottom !== top && bottom !== left && bottom !== right && bottom[3] === right[3]) {
            found.push([top, left, right, bottom]);
          }
        }
      }
    }
  }
  found.sort((p, q) => (p.join(' ') < q.join(' ') ? -1 : 1));
  return found;
}`,
    notes: [
      header,
      N(2, 'Creates byFirst: first letter → words starting with it.', 'Three of the four corners say "this edge starts with that letter", so a bucket lookup finds the candidates.', 'A Map from a letter to an array of words.', 'Filtering all words at every level costs O(n) per choice; the buckets avoid that.', 'Indexing items by a key before a search.'),
      N(3, 'Visits every word w once.', 'Each word goes into the bucket of its first letter.', 'for…of over the input.', 'A trie would index longer prefixes too; one letter is all this needs.', 'Building an index in one pass.'),
      N(4, 'Adds w to the bucket for its first letter.', 'After this loop, every bucket lists its words in input order.', 'get with ?? [] gives an empty list for a new letter; concat returns a new array that set stores.', 'push on an existing array mutates in place and needs a separate has check.', 'Grouping into a hash map of lists.'),
      N(6, 'Starts an empty list of valid frames, found.', 'Each complete frame is collected here.', 'An empty array that grows with push.', 'A Set of joined strings would also prevent duplicates, but none can occur here.', 'Collecting all solutions of a search.'),
      N(7, 'Chooses the top edge, top.', 'top fixes two corner letters: top[0] and top[3].', 'for…of over all words.', 'Starting from left would work symmetrically.', 'The first decision of a pruned search.'),
      N(8, 'Chooses left from the words starting with top[0].', 'The top-left corner forces left[0] to equal top[0].', 'Looks up the bucket; ?? [] handles a letter no word starts with.', 'Scanning all words and testing left[0] would visit useless words.', 'Pruning a choice with an index lookup.'),
      N(9, 'Skips left when it is the top word itself.', 'All four edges must be different words.', 'A one-line if with continue moves to the next candidate.', 'Removing top from the bucket would change the shared map.', 'Rejecting a reused choice.'),
      N(10, 'Chooses right from the words starting with top[3].', 'The top-right corner forces right[0] to equal top[3].', 'Another bucket lookup.', 'Choosing bottom before right would need an index on last letters too.', 'Pruning the next choice by a corner rule.'),
      N(11, 'Skips right when it repeats top or left.', 'Each edge needs its own word.', 'Two equality tests, then continue.', 'A Set of used words would scale to more edges but is heavier for four.', 'Rejecting a reused choice.'),
      N(12, 'Chooses bottom from the words starting with left[3].', 'The bottom-left corner forces bottom[0] to equal left[3].', 'A bucket lookup keyed by left\'s last letter.', 'A map keyed by first-and-last letter would also settle the last corner by lookup.', 'The final pruned choice.'),
      N(13, 'Checks bottom is new and its last letter matches right\'s last letter.', 'The bottom-right corner is the only rule not settled by a bucket.', 'Three inequality tests and one letter comparison.', 'Testing the corner first would reject most candidates sooner; both orders are correct.', 'Final validation of a complete candidate.'),
      N(14, 'Records this frame as [top, left, right, bottom].', 'All four corners match and all words differ.', 'push adds a new four-word array.', 'Returning early after one frame would answer "does one exist?".', 'Saving a solution.'),
      N(20, 'Sorts the frames in dictionary order.', 'The problem asks for ascending lexicographic order.', 'Words all have 4 letters, so comparing the joined texts compares word by word.', 'A word-by-word comparator gives the same order with more code.', 'Making the output deterministic.'),
      N(21, 'Returns every valid frame.', 'Every choice that could still succeed was explored.', 'An empty list when nothing fits.', 'Returning the count would lose the frames.', 'The end of a pruned search.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n⁴)', reason: 'In the worst case every word starts with the same letter and no pruning happens, so it is still n⁴ choices; typically the buckets are small and far fewer choices are made. The output can hold O(n⁴) frames.' },
  },
  teaching: {
    statement: 'You get a list of different four-letter words. Choose four different words to be the top, left, right and bottom edges of a 4×4 square frame. The corners are shared: the top word\'s first letter must equal the left word\'s first letter, the top word\'s last letter must equal the right word\'s first letter, the left word\'s last letter must equal the bottom word\'s first letter, and the right word\'s last letter must equal the bottom word\'s last letter. Return every valid [top, left, right, bottom] choice, sorted in dictionary order.',
    inputFormat: 'words: 4 or more different lowercase words of exactly 4 letters each.',
    outputFormat: 'A list of [top, left, right, bottom] lists in dictionary order; an empty list if there are none.',
    intuition: 'Choosing the top word already decides which letter left and right must start with, and choosing left decides bottom\'s first letter. Grouping words by first letter turns each of those rules into a lookup, so impossible choices are never tried.',
    bruteForce: 'Four nested loops over all words (n⁴ ordered choices), keeping those with four different words and four matching corners, then sort: O(n⁴).',
    optimal: 'Group words by first letter; choose top, then left and right from the buckets for top\'s first and last letters, then bottom from the bucket for left\'s last letter, checking only the last corner. Worst case still O(n⁴), but usually far less.',
    edgeCases: ['No frame exists → an empty list.', 'A frame read along the other diagonal (top and left swapped, right and bottom swapped) is a different answer and must also be listed.', 'Words are all different, so a word can be reused only by mistake: the distinctness checks matter.', 'A word that starts and ends with the same letter can still only be used once.'],
    mistakes: ['Forgetting that the same word cannot fill two edges.', 'Matching the wrong ends: bottom must start with left\'s last letter and end with right\'s last letter.', 'Returning the frames unsorted, or sorting each frame\'s words instead of the list of frames.'],
    hints: ['Once you choose the top word, what do you know about the left and right words?', 'How can you find "all words that start with r" without scanning the whole list?', 'If a frame is valid, is its mirror image across the main diagonal also valid?'],
    interview: 'State the four corner rules clearly first, then show the n⁴ brute force. Improve it by indexing on first letters so each level only tries compatible words. Mention that the worst case is unchanged but the typical search shrinks a lot, and that sorting the output is part of the contract.',
  },
  examples: [
    { name: 'A frame and its mirror', raw: { words: 'milk, mean, keen, noun' }, why: 'milk/mean/keen/noun fit as a frame, and swapping across the diagonal (mean on top, milk on the left) gives a second answer.' },
    { name: 'Nothing fits', raw: { words: 'bird, fish, goat, duck' }, why: 'No word starts with another\'s first or last letter in the needed way: an empty list.' },
    { name: 'Many shared letters', raw: { words: 'abba, aabb, baab, abab' }, why: 'Words built from two letters share corners in many ways, so several frames appear and many candidates are skipped as reused.' },
    { name: 'Five words, one spare', raw: { words: 'zero, milk, mean, keen, noun' }, why: 'The extra word zero starts with a letter no other word ends with, so it fits nowhere and the answer matches the first example.' },
  ],
  generate(rand) {
    const n = randInt(rand, 4, rand() < 0.85 ? 4 : MAX);
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const chosen = new Set<string>();
    while (chosen.size < n) chosen.add(randWord(rand, 4, letters));
    return { words: [...chosen].join(', ') };
  },
});
