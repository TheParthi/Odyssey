import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';
import { xArticle } from '../x-articles.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns every 10-letter stretch of s that appears at two or more places, each listed once',
  's, a string of the letters A, C, G and T',
  'A plain function is enough: one pass (or two loops) over the string and a list or set of results.',
  'Finding repeated motifs in genome data, or repeated fixed-length chunks in logs and files.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const span = (from: number | null): number[] => (from === null ? [] : Array.from({ length: 10 }, (_, d): number => from + d));

/** The string with the window at i (and, in the brute force, the window at j being compared with it). */
function picture(v: Vars, input: In): Viz {
  const s = input.s;
  const i = num(v['i']);
  const j = num(v['j']);
  const a = i !== null && i + 10 <= s.length ? span(i) : [];
  const b = j !== null && j + 10 <= s.length ? span(j) : [];
  const rows = [{ label: 'window i', text: s, hot: a }];
  if (j !== null) rows.push({ label: 'window j', text: s, hot: b });
  return textViz(rows, 'the 10-letter stretches being looked at');
}

export const findRepeated10LetterDnaSequences = problem<In, string[]>({
  id: 'find-repeated-10-letter-dna-sequences',
  title: 'Find Repeated 10-Letter DNA Sequences',
  source: restCredit(1203, 'Find Repeated 10-Letter DNA Sequences', [tufPage('find-repeated-10-letter-dna-sequences', 'Find Repeated 10-Letter DNA Sequences'), xArticle('x069')]),
  family: 'hashing',
  catalogueIds: ['t1203', 'x069'],
  fields: [{ name: 's', label: 'DNA string s', hint: '1 to 24 letters, each A, C, G or T, with no spaces.' }],
  limits: 's has 1–24 letters from A, C, G, T. (The original allows 10^5 letters; 24 keeps every window visible.)',
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim().toUpperCase();
    if (s.length === 0) return err('s', 'Enter a DNA string, for example ACGTACGTACGT.');
    if (!/^[ACGT]+$/.test(s)) return err('s', 'Use only the letters A, C, G and T, with no spaces.');
    if (s.length > 24) return err('s', `${S(s.length)} letters is over the limit of 24.`);
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    const code: Record<string, number> = { A: 0, C: 1, G: 2, T: 3 };
    const counts = new Map<number, number>();
    const firstAt = new Map<number, number>();
    let key = 0;
    for (let p = 0; p < s.length; p++) {
      key = ((key << 2) | (code[s[p] ?? 'A'] ?? 0)) & 0xfffff;
      if (p >= 9) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
        if (!firstAt.has(key)) firstAt.set(key, p - 9);
      }
    }
    const out: string[] = [];
    for (const [k, c] of counts) if (c >= 2) out.push(s.slice(firstAt.get(k) ?? 0, (firstAt.get(k) ?? 0) + 10));
    return out;
  },
  format: (o) => (o.length === 0 ? '(none)' : [...o].sort().join(', ')),
  pic: picture,
  brute: {
    name: 'Compare every pair of windows',
    idea: 'Cut out the 10 letters starting at each position i, then compare them with the 10 letters at every later position j. When two match and the stretch is not yet listed, list it. Simple, but about n²/2 comparisons of 10 letters each.',
    watch: ['found', 'i', 'piece', 'j'],
    listing: `function solve({ s }) {
  const found = [];
  for (let i = 0; i + 10 <= s.length; i++) {
    const piece = s.slice(i, i + 10);
    for (let j = i + 1; j + 10 <= s.length; j++) {
      if (s.slice(j, j + 10) === piece && !found.includes(piece)) {
        found.push(piece);
      }
    }
  }
  return found;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of repeated stretches, found.', 'Each repeated stretch must be reported once, so the list doubles as a record of what is already reported.', 'Stretches are pushed in the order their first copy appears.', 'A Set would make the "already listed" test faster.', 'Collecting results while avoiding duplicates.'),
      N(3, 'Picks the start of the first window, i.', 'Every 10-letter stretch begins at some position, and the last one begins at length - 10.', 'i + 10 <= s.length keeps the whole window inside s; a short s skips the loop.', 'Looping to s.length and checking inside would need an extra test.', 'Enumerating fixed-length windows.'),
      N(4, 'Cuts out the 10 letters starting at i, piece.', 'This stretch is compared with every later one.', 's.slice(i, i + 10) copies letters i to i + 9.', 'Comparing letter by letter would avoid the copy but repeat the work.', 'Taking a substring to compare as a whole.'),
      N(5, 'Picks a later window start, j.', 'A repeat needs a second copy at a different position; earlier ones were checked when they were i.', 'j starts at i + 1, so windows may overlap, as they can in DNA.', 'Starting j at i + 10 would wrongly ignore overlapping copies.', 'Enumerating ordered pairs of windows.'),
      N(6, 'Checks whether the window at j equals piece and piece is not yet listed.', 'A match means piece occurs twice; the second test keeps each stretch listed once.', 'Two conditions joined by &&; includes scans the found list.', 'Breaking out of the j loop after the first match would also stop repeats.', 'Detecting a duplicate and de-duplicating the answer.'),
      N(7, 'Adds piece to the list of repeated stretches.', 'It has been seen at i and at j, so it qualifies.', 'push puts it at the end of found.', 'Storing positions instead would show where the copies are.', 'Recording a confirmed result.'),
      N(11, 'Returns the list of repeated stretches.', 'Every pair of windows has been compared.', 'The list is empty when no stretch repeats or s is shorter than 11.', 'Sorting here is optional: any order is accepted.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n² · 10)', space: 'O(n · 10)', reason: 'About n²/2 window pairs, each compared over 10 letters; the found list can hold up to n/2 stretches of 10 letters.' },
  },
  optimal: {
    name: 'Remember every window in a set',
    idea: 'Walk once along s. For each 10-letter window, ask a set of windows already seen whether it is there. If it is, the stretch repeats and goes into a second set of answers (a set, so it is listed once); if not, remember it.',
    watch: ['seen', 'repeated', 'i', 'piece'],
    listing: `function solve({ s }) {
  const seen = new Set();
  const repeated = new Set();
  for (let i = 0; i + 10 <= s.length; i++) {
    const piece = s.slice(i, i + 10);
    if (seen.has(piece)) {
      repeated.add(piece);
    } else {
      seen.add(piece);
    }
  }
  return [...repeated];
}`,
    notes: [
      header,
      N(2, 'Creates a set of the windows met so far, seen.', 'Asking a set whether it holds a string takes about constant time, so no window is compared with all the others.', 'A Set stores each distinct string once.', 'A Map from window to count would also work and give the counts.', 'Detecting repeats in one pass.'),
      N(3, 'Creates a set of the stretches found twice or more, repeated.', 'A stretch seen three times must still be reported once; a set ignores the extra adds.', 'Adding an existing value to a Set does nothing.', 'An array would need an includes test before every push.', 'De-duplicating results for free.'),
      N(4, 'Moves the window start, i, along s.', 'Each 10-letter window is visited exactly once.', 'i + 10 <= s.length keeps the window inside s; strings under 10 letters skip the loop.', 'A rolling 2-bit code would avoid building each 10-letter string.', 'The single pass of a hashing solution.'),
      N(5, 'Cuts out the 10 letters starting at i, piece.', 'The set compares whole strings, so the window is turned into one.', 's.slice copies 10 letters, a fixed cost per window.', 'Encoding the window as a number fits the 4 letters in 2 bits each.', 'Making a hashable key from a window.'),
      N(6, 'Checks whether this stretch was met earlier.', 'If it was, the stretch occurs at least twice.', 'seen.has looks the string up in the set.', 'Counting in a Map and filtering at the end also works.', 'The membership test at the core of duplicate finding.'),
      N(7, 'Records the stretch as repeated.', 'It has appeared before, so it belongs in the answer.', 'repeated.add keeps one copy even if it appears many times.', 'Pushing to an array here would list a triple copy twice.', 'Recording a confirmed duplicate.'),
      N(9, 'Remembers the stretch as seen for the first time.', 'A later copy of it must be able to find it.', 'seen.add stores the string.', 'Adding it in both branches would be harmless but pointless.', 'Remembering what has been visited.'),
      N(12, 'Returns the repeated stretches as a list.', 'The task asks for a list, and a set is not one.', 'The spread [...repeated] copies the set into an array, in the order they were added.', 'Array.from(repeated) does the same.', 'Turning a set of results into the required output.'),
    ],
    complexity: { time: 'O(n · 10)', space: 'O(n · 10)', reason: 'One pass, with a 10-letter copy and a set lookup per window; the sets hold up to n windows of 10 letters.' },
  },
  teaching: {
    statement: 'A DNA strand is written as a string s of the letters A, C, G and T. Report every stretch of exactly 10 neighbouring letters that occurs at two or more different starting positions in s. Copies may overlap. List each such stretch once, in any order.',
    inputFormat: 's: a string of the letters A, C, G and T.',
    outputFormat: 'A list of 10-letter strings, each one that occurs more than once, without repeats. (Shown here sorted and comma-separated, or "(none)".)',
    intuition: 'There are only n - 9 windows of length 10. If you remember every window you have met, a repeat is spotted the moment it comes round again, with no need to compare it against all the others.',
    bruteForce: 'Compare every window with every later window: O(n² · 10) time.',
    optimal: 'One pass with a set of seen windows and a set of repeated ones: O(n · 10) time and memory. Packing each letter into 2 bits turns a window into a 20-bit number and avoids building strings.',
    edgeCases: ['s shorter than 11 letters: there are not two windows, so the answer is empty.', 'One letter repeated many times: the same stretch repeats at every position but is listed once.', 'Overlapping copies count: in AAAAAAAAAAA the two copies share nine letters.', 'At full size (10^5 letters) the pairwise comparison is far too slow; the set is needed.'],
    mistakes: ['Listing a stretch once for every extra copy instead of once in total.', 'Skipping overlapping copies by jumping 10 letters at a time.', 'An off-by-one in the loop bound that drops the last window, which starts at length - 10.'],
    hints: ['How many 10-letter windows does a string of length n have?', 'What structure answers "have I seen this exact string before?" quickly?'],
    interview: 'Start from the set solution and say why each stretch must be reported once. Then mention the 2-bit encoding (a rolling 20-bit key) as the memory-saving refinement, and that overlap is allowed.',
  },
  examples: [
    { name: 'Two different repeats', raw: { s: 'ACGTACGTACGTACGTTT' }, why: 'The windows starting at 0, 1 and 2 reappear four letters later, so three different stretches are reported.' },
    { name: 'One letter, overlapping copies', raw: { s: 'CCCCCCCCCCCCC' }, why: 'The same stretch appears at four positions, all overlapping, and is listed once.' },
    { name: 'Too short to repeat', raw: { s: 'GATTACA' }, why: 'Fewer than 10 letters: no window at all, so the answer is empty.' },
    { name: 'Long enough but no repeat', raw: { s: 'AACCGGTTACGTAGCT' }, why: 'Seven windows, all different: the answer is empty.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 10) : randInt(rand, 10, 24);
    const alphabet = rand() < 0.5 ? 'AC' : 'ACGT';
    const s = Array.from({ length: n }, (): string => alphabet[randInt(rand, 0, alphabet.length - 1)] ?? 'A').join('');
    // Random text of this length rarely repeats a 10-letter block, so half the time plant one twice.
    if (rand() < 0.5) {
      const block = Array.from({ length: 10 }, (): string => 'ACGT'[randInt(rand, 0, 3)] ?? 'A').join('');
      const gap = s.slice(0, randInt(rand, 0, 4));
      return { s: block + gap + block };
    }
    return { s };
  },
});
