import type { Parsed } from '../../../types.js';
import { textViz, type TextRow } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import { N, S, page, problem, randInt, restCredit, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the smallest string reachable by reversing exactly one prefix or one suffix of s',
  's',
  'A plain function fits; the candidates are described by numbers, not stored strings.',
  'Choosing the best single edit among many, where each edit is cheap to describe.',
);

function candText(s: string, c: unknown): string | null {
  if (!Array.isArray(c) || c.length !== 4) return null;
  const t = s + s.split('').reverse().join('');
  const [a, la, b, lb] = c as [number, number, number, number];
  return t.slice(a, a + la) + t.slice(b, b + lb);
}

function strPic(v: Vars, input: In) {
  const rows: TextRow[] = [{ label: 's', text: input.s }];
  const lo = typeof v['lo'] === 'number' ? v['lo'] : null;
  const hot = lo !== null && lo < input.s.length ? [lo] : [];
  const cand = typeof v['front'] === 'string' ? v['front'] : candText(input.s, v['c']);
  if (cand !== null) rows.push({ label: 'candidate', text: cand, hot });
  if (typeof v['back'] === 'string') rows.push({ label: 'suffix flip', text: v['back'] });
  const best = typeof v['best'] === 'string' ? v['best'] : candText(input.s, v['best']);
  if (best !== null) rows.push({ label: 'best so far', text: best, hot });
  return textViz(rows);
}

function flip(chars: string[], from: number, to: number): void {
  let i = from;
  let j = to;
  while (i < j) {
    const tmp = chars[i] ?? '';
    chars[i] = chars[j] ?? '';
    chars[j] = tmp;
    i++;
    j--;
  }
}

export const lexicographicallySmallestStringAfterReverseII = problem<In, string>({
  id: 'lexicographically-smallest-string-after-reverse-ii',
  title: 'Lexicographically Smallest String After Reverse II',
  source: restCredit(1089, 'Lexicographically Smallest String After Reverse II', [
    page('TakeUForward practice page: "Lexicographically Smallest String After Reverse II"', 'https://takeuforward.org/practice/dsa/lexicographically-smallest-string-after-reverse-ii'),
  ]),
  family: 'string',
  catalogueIds: ['t1089'],
  fields: [{ name: 's', label: 'Text s', hint: 'Lowercase letters a to z, 1 to 8 of them.' }],
  limits: '1–8 lowercase letters. (The original allows up to 100,000; eight keeps every candidate readable.)',
  parse(raw): Parsed<In> {
    const w = word(raw['s'], 's', { min: 1, max: 8, alphabet: /^[a-z]+$/, describe: 'lowercase letters a to z' });
    if (!w.ok) return w;
    return { ok: true, input: { s: w.input } };
  },
  oracle({ s }) {
    const all: string[] = [];
    for (let k = 1; k <= s.length; k++) {
      const a = s.split('');
      flip(a, 0, k - 1);
      all.push(a.join(''));
      const b = s.split('');
      flip(b, s.length - k, s.length - 1);
      all.push(b.join(''));
    }
    all.sort();
    return all[0] ?? s;
  },
  format: (o) => o,
  pic: strPic,
  brute: {
    name: 'Build all 2n candidates',
    idea: 'For every k from 1 to n, build the string with the first k letters reversed and the string with the last k letters reversed, and keep the smallest of all 2n strings.',
    watch: ['k', 'front', 'back', 'best'],
    listing: `function solve({ s }) {
  let best = s;
  for (let k = 1; k <= s.length; k++) {
    const front = s.slice(0, k).split('').reverse().join('') + s.slice(k);
    const back = s.slice(0, s.length - k) + s.slice(s.length - k).split('').reverse().join('');
    if (front < best) best = front;
    if (back < best) best = back;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best as s itself.', 'Reversing a prefix of length 1 leaves s unchanged, so s is always reachable.', 'best holds the smallest candidate seen so far.', 'Starting from the first built candidate works too.', 'Seeding a running minimum with a reachable value.'),
      N(3, 'Tries every length k from 1 to n.', 'The operation can reverse any prefix or suffix length.', 'k grows by one each pass.', 'k = n gives the same string for prefix and suffix; it is kept for simplicity.', 'Enumerating every edit size.'),
      N(4, 'Builds s with its first k letters reversed.', 'This is the prefix-reversal candidate for this k.', 'Reverses s.slice(0, k) and appends the untouched rest.', 'Swapping in a char array avoids the split/join but is longer.', 'Constructing a candidate explicitly.'),
      N(5, 'Builds s with its last k letters reversed.', 'This is the suffix-reversal candidate for this k.', 'Keeps the first n - k letters and appends the reversed tail.', 'Same alternatives as for the prefix.', 'Constructing a candidate explicitly.'),
      N(6, 'Keeps the prefix candidate if it is smaller.', 'Only the smallest result is wanted.', 'String < compares letter by letter in JavaScript.', 'localeCompare can order letters differently by language.', 'Running minimum over strings.'),
      N(7, 'Keeps the suffix candidate if it is smaller.', 'Only the smallest result is wanted.', 'Same letter-by-letter comparison.', 'Collecting all and sorting costs more memory and time.', 'Running minimum over strings.'),
      N(9, 'Returns the smallest candidate.', 'All 2n results have been compared.', 'best holds the minimum.', 'Returning k and the side would describe the move instead.', 'Ending an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the 2n candidates is built and compared in O(n) time; only a few strings of length n exist at once.' },
  },
  optimal: {
    name: 'Compare candidates by hashing, without building them',
    idea: 'Every candidate is two pieces of t = s + reverse(s). With prefix hashes of t, the hash of any candidate prefix takes O(1), so binary search finds where a candidate first differs from the best in O(log n), and one letter there decides. A candidate whose first letter is already larger is skipped without the search.',
    watch: ['k', 'c', 'lo', 'hi', 'mid', 'a', 'b', 'mine', 'theirs', 'best'],
    listing: `function solve({ s }) {
  const n = s.length;
  const t = s + s.split('').reverse().join('');
  const M = 67108859;
  const B = 131;
  const h = [0];
  const pw = [1];
  for (let i = 0; i < 2 * n; i++) {
    h.push((h[i] * B + t.charCodeAt(i)) % M);
    pw.push((pw[i] * B) % M);
  }
  const seg = (from, len) => (h[from + len] - (h[from] * pw[len]) % M + M) % M;
  const pre = (c, len) => (len <= c[1] ? seg(c[0], len) : (seg(c[0], c[1]) * pw[len - c[1]] + seg(c[2], len - c[1])) % M);
  const at = (c, x) => (x < c[1] ? t[c[0] + x] : t[c[2] + x - c[1]]);
  let best = [0, n, n, 0];
  for (let k = 1; k <= n; k++) {
    const cands = [[2 * n - k, k, k, n - k], [0, n - k, n, k]];
    for (const c of cands) {
      if (at(c, 0) > at(best, 0)) continue;
      let lo = 0;
      let hi = n;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        const a = pre(best, mid);
        const b = pre(c, mid);
        if (a === b) {
          lo = mid;
        } else {
          hi = mid - 1;
        }
      }
      if (lo === n) continue;
      const mine = at(c, lo);
      const theirs = at(best, lo);
      if (mine < theirs) best = c;
    }
  }
  return t.slice(best[0], best[0] + best[1]) + t.slice(best[2], best[2] + best[3]);
}`,
    notes: [
      header,
      N(2, 'Stores the length of s as n.', 'Every candidate has length n, and the loops run to n.', 's.length read once.', 'Reading s.length each time works but is noisier.', 'Naming a size used in many places.'),
      N(3, 'Builds t = s followed by s reversed.', 'A reversed prefix of s is a suffix of reverse(s), so every candidate is two slices of t.', 'Concatenates s with its reverse.', 'Hashing s and reverse(s) separately works but needs two tables.', 'Turning reversals into plain substrings.'),
      N(4, 'Picks the modulus M for hashing.', 'Hashes must stay small enough that products stay exact in JavaScript numbers.', 'M is a prime below 2^26, so M · M < 2^53.', 'A modulus near 10^9 overflows double precision when multiplied.', 'Choosing safe rolling-hash parameters.'),
      N(5, 'Picks the base B for the polynomial hash.', 'Each letter becomes a digit in base B.', '131 is larger than any letter code used.', 'A random base resists crafted collisions better.', 'Choosing safe rolling-hash parameters.'),
      N(6, 'Starts the prefix-hash table with the empty prefix.', 'h[i] will be the hash of the first i letters of t.', 'h[0] = 0 for the empty string.', 'Starting at h[1] would need special cases for from = 0.', 'Prefix sums, but for hashes.'),
      N(7, 'Starts the power table with B^0 = 1.', 'Removing a prefix from a hash needs B^len.', 'pw[i] will be B^i mod M.', 'Computing powers on demand costs O(log n) each.', 'Precomputing powers for rolling hashes.'),
      N(8, 'Walks over every letter of t.', 'Both tables need one entry per letter.', 'i runs from 0 to 2n - 1.', 'Building them lazily would complicate every lookup.', 'Filling prefix tables.'),
      N(9, 'Extends the prefix hash by letter t[i].', 'Shifting by B and adding the letter appends it as the lowest digit.', 'Takes the result modulo M.', 'Adding before multiplying would give a different (still valid) scheme.', 'Polynomial rolling hash.'),
      N(10, 'Computes the next power of B.', 'Needed to remove a prefix of that length.', 'Multiplies the previous power by B, modulo M.', 'Math.pow would lose exactness.', 'Precomputing powers for rolling hashes.'),
      N(12, 'Defines seg(from, len): the hash of t[from .. from + len), in O(1).', 'Any slice of t can then be hashed without reading its letters; the subtraction is kept non-negative by adding M before the modulo.', 'Subtracts the prefix hash shifted by B^len from the longer prefix hash.', 'Hashing the slice letter by letter costs O(len); JavaScript % keeps the sign of the left side, so + M is needed.', 'Substring hash from prefix hashes.'),
      N(13, 'Defines pre(c, len): the hash of the first len letters of candidate c = [start 1, length 1, start 2, length 2].', 'Comparing two candidates needs equal-length prefix hashes. Inside piece one it is one slice; past it, hash(A) · B^len(B) + hash(B) joins the two pieces.', 'A one-line arrow function choosing between the two cases.', 'Building the candidate string would cost O(n) per comparison.', 'Hashing a string made of two pieces.'),
      N(14, 'Defines at(c, x): letter x of candidate c.', 'After the common prefix, one letter decides which string is smaller.', 'Positions before the length of the first piece come from piece one, the rest from piece two.', 'Building the candidate just to read one letter wastes O(n).', 'Random access into a virtual string.'),
      N(15, 'Starts best as s itself.', 'A length-1 reversal leaves s unchanged, so s is always reachable.', 'As pieces: all of t[0 .. n) and nothing after.', 'Starting from k = 1\'s candidate works the same.', 'Seeding a running minimum with a reachable value.'),
      N(16, 'Tries every reversal length k.', 'Each k gives one prefix and one suffix candidate.', 'k runs from 1 to n.', 'Skipping k = 1 is safe since it equals s, but keeping it is simpler.', 'Enumerating every edit size.'),
      N(17, 'Describes the two candidates for this k as pieces of t.', 'Prefix flip = last k letters of reverse(s) + s after k; suffix flip = s before n - k + first k letters of reverse(s).', 'Each is [start, length, start, length] into t.', 'Storing the strings would cost O(n) each.', 'Representing candidates by indices.'),
      N(18, 'Compares each candidate with the best so far.', 'Both candidates for this k must be considered.', 'Loops over the two descriptions.', 'Two copies of the comparison code would repeat a lot.', 'Running minimum over described candidates.'),
      N(19, 'Skips a candidate whose first letter is already larger than the first letter of best.', 'A string that starts with a larger letter is larger, whatever follows, so the binary search is not needed.', 'Reads letter 0 of both with at and compares them.', 'Always running the binary search gives the same answer with more work.', 'A cheap first check before an expensive comparison.'),
      N(20, 'Sets lo: a prefix length known to match.', 'Binary search for the longest common prefix starts from zero.', 'The empty prefix always matches.', 'Scanning letter by letter is O(n) per comparison.', 'Binary search on the answer.'),
      N(21, 'Sets hi: the largest prefix length that might match.', 'No common prefix is longer than n.', 'hi starts at n, the full length.', 'Any smaller upper bound could miss a full match.', 'Binary search on the answer.'),
      N(22, 'Narrows down while lo and hi differ.', 'When they meet, lo is the length of the common prefix.', 'Each pass halves the range.', 'Using lo <= hi needs a different update rule.', 'Binary search for the last "true".'),
      N(23, 'Picks the middle length, rounding up.', 'Rounding up guarantees progress when lo = mid is chosen.', '(lo + hi + 1) >> 1.', 'Rounding down here would loop forever when hi = lo + 1.', 'Upper-mid binary search.'),
      N(24, 'Hashes the first mid letters of the best candidate.', 'Equal hashes mean the prefixes almost certainly match.', 'Calls pre on best.', 'Comparing letters directly would be O(mid).', 'Hash comparison of prefixes.'),
      N(25, 'Hashes the first mid letters of this candidate.', 'Compared with the best\'s hash to test the prefix.', 'Calls pre on the candidate c.', 'Comparing letters directly would be O(mid).', 'Hash comparison of prefixes.'),
      N(26, 'Checks whether the two prefixes match.', 'If they do, the common prefix is at least mid long.', 'Compares the two hash values.', 'Double hashing (two moduli) makes a false match far less likely.', 'Deciding a binary-search step.'),
      N(27, 'Keeps at least mid letters as matching.', 'The first difference lies beyond mid.', 'lo moves up to mid.', 'lo = mid + 1 would skip a valid length.', 'Moving the lower bound in binary search.'),
      N(29, 'Rules out a common prefix of mid letters.', 'The first difference lies at or before mid.', 'hi moves down to mid - 1.', 'hi = mid would loop forever with an upper mid.', 'Moving the upper bound in binary search.'),
      N(32, 'Skips a candidate that equals the best.', 'An identical string can never be smaller.', 'A common prefix of length n means the whole strings match.', 'Reading position n would go past the end.', 'Handling a full match.'),
      N(33, 'Reads the candidate\'s letter where they first differ.', 'This one letter decides which string is smaller.', 'Calls at(c, lo).', 'Building the candidate to read it would cost O(n).', 'Lexicographic comparison after an LCP.'),
      N(34, 'Reads the best\'s letter at the same position.', 'It is compared with the candidate\'s letter.', 'Calls at(best, lo).', 'Building the best string to read one letter costs O(n).', 'Lexicographic comparison after an LCP.'),
      N(35, 'Keeps the candidate if its letter is smaller.', 'Equal up to lo, smaller at lo means smaller overall.', 'Replaces best\'s description with c.', 'Storing k and the side would also identify it.', 'Updating a running minimum.'),
      N(38, 'Builds and returns the winning string.', 'Only now is a candidate turned into text, once.', 'Joins the two slices of t that best describes.', 'Returning the description would leave the caller to build it.', 'Materialising only the final answer.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The hash tables take O(n) to build; each of the 2n candidates is compared in O(log n) by binary search on hashes. The tables hold O(n) numbers.' },
  },
  teaching: {
    statement: 'You get a lowercase string s and must make exactly one move: pick a length k between 1 and n and reverse either the first k letters or the last k letters. Return the alphabetically smallest string you can end up with.',
    inputFormat: 's: lowercase letters a to z.',
    outputFormat: 'The smallest string reachable with one reversal.',
    intuition: 'There are only 2n possible results, so the work is in comparing them fast. Each result is two slices of t = s + reverse(s); with prefix hashes, the first position where two results differ is found by binary search, and that single letter settles the comparison.',
    bruteForce: 'Build all 2n strings and keep the smallest: O(n²) time, fine for n up to a few thousand.',
    optimal: 'Describe each candidate as two slices of s + reverse(s); compare candidates by hashing prefixes and binary-searching the first difference: O(n log n) time, O(n) memory.',
    edgeCases: ['A single letter → reversing it changes nothing: the answer is s.', 'k = 1 always gives s back, so the answer is never larger than s.', 'Already sorted ascending → s itself is the answer.', 'Sorted descending → reversing the whole string gives the sorted order.', 'Repeated letters → many candidates tie; any tie gives the same text.'],
    mistakes: ['Forgetting the suffix reversals (or the prefix ones).', 'Using a modulus so large that hash products lose precision in JavaScript.', 'A single hash can in theory report a false match; mention double hashing for adversarial inputs.'],
    hints: ['How many different results can one move produce?', 'A reversed prefix of s is a slice of which other string?'],
    interview: 'Start with the 2n candidates and the O(n²) build-and-compare. Then reduce comparison cost: candidates are slices of s + reverse(s), so hashing with binary search (or a suffix array with LCP queries) compares two in O(log n).',
  },
  examples: [
    { name: 'Prefix flip wins', raw: { s: 'dcab' }, why: 'Reversing the first 3 letters brings the a to the front: "acdb".' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The smallest input: every move leaves "z".' },
    { name: 'Suffix flip wins', raw: { s: 'abzyx' }, why: 'The front is already smallest; reversing the last 3 letters sorts the tail: "abxyz".' },
    { name: 'Repeated letters', raw: { s: 'baab' }, why: 'Several candidates share long prefixes, so the binary search runs deep before a letter decides.' },
  ],
  generate(rand) {
    // Mostly short strings: every extra letter adds two candidates, each with its own binary search.
    const n = rand() < 0.85 ? randInt(rand, 1, 4) : randInt(rand, 5, 8);
    const letters = rand() < 0.5 ? 'ab' : 'abcdz';
    let s = '';
    for (let i = 0; i < n; i++) s += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    return { s };
  },
});
