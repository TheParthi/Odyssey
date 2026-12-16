import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s1: string;
  readonly s2: string;
}

const MAX_LEN = 10;

const header = solveNote(
  'returns the shortest string holding both s1 and s2 as unbroken pieces, the alphabetically smallest one on a tie',
  's1 and s2',
  'A plain function fits: the two words are only read and one string comes back.',
  'Merging two fragments that may overlap, as in joining DNA reads or log chunks.',
);

function draw(v: Vars, input: In): Viz {
  const rows = [
    { label: 's1', text: input.s1 },
    { label: 's2', text: input.s2 },
  ];
  if (typeof v['t'] === 'string') {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const j = typeof v['j'] === 'number' ? v['j'] : -1;
    const hot = [i, j].filter((x) => x >= 0 && x < (v['t'] as string).length);
    return textViz([...rows, { label: 'b#a', text: v['t'], hot }], 'lit: the two characters being compared (i and j)');
  }
  if (typeof v['cand'] === 'string' && v['cand'] !== '') rows.push({ label: 'candidate', text: v['cand'] });
  if (typeof v['best'] === 'string' && v['best'] !== '') rows.push({ label: 'best', text: v['best'] });
  if (typeof v['first'] === 'string') rows.push({ label: 's1 then s2', text: v['first'] });
  if (typeof v['second'] === 'string') rows.push({ label: 's2 then s1', text: v['second'] });
  return textViz(rows, 'characters, by index');
}

export const shortestSuperstringII = problem<In, string>({
  id: 'shortest-superstring-ii',
  title: 'Shortest Superstring II',
  source: restCredit(271, 'Shortest Superstring II', [tufPage('shortest-superstring-II', 'Shortest Superstring II')]),
  family: 'dp',
  catalogueIds: ['t0271'],
  fields: [
    { name: 's1', label: 'First string s1', hint: `Lowercase letters a to z, 1 to ${S(MAX_LEN)} of them.` },
    { name: 's2', label: 'Second string s2', hint: `Lowercase letters a to z, 1 to ${S(MAX_LEN)} of them.` },
  ],
  limits: `Each string 1–${S(MAX_LEN)} lowercase letters. (The original allows 100 each; ten keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = word(raw['s1'], 's1', { min: 1, max: MAX_LEN, alphabet: /^[a-z]+$/, describe: 'lowercase letters a to z' });
    if (!a.ok) return a;
    const b = word(raw['s2'], 's2', { min: 1, max: MAX_LEN, alphabet: /^[a-z]+$/, describe: 'lowercase letters a to z' });
    if (!b.ok) return b;
    return { ok: true, input: { s1: a.input, s2: b.input } };
  },
  oracle({ s1, s2 }) {
    let top: string | null = null;
    for (let d = -s2.length; d <= s1.length; d++) {
      const lo = Math.min(0, d);
      const hi = Math.max(s1.length, d + s2.length);
      const cells: (string | null)[] = new Array<string | null>(hi - lo).fill(null);
      let fits = true;
      for (let p = 0; p < s1.length; p++) cells[p - lo] = s1.charAt(p);
      for (let p = 0; p < s2.length; p++) {
        const at = d + p - lo;
        const have = cells[at];
        if (have !== null && have !== undefined && have !== s2.charAt(p)) fits = false;
        cells[at] = s2.charAt(p);
      }
      if (!fits || cells.some((c) => c === null)) continue;
      const str = cells.join('');
      if (top === null || str.length < top.length || (str.length === top.length && str < top)) top = str;
    }
    return top ?? s1 + s2;
  },
  format: (o) => o,
  pic: draw,
  brute: {
    name: 'Try every overlap in both orders',
    idea: 'If one string already contains the other, the longer one is the answer. Otherwise the answer starts with one string and ends with the other, sharing some overlap. Try both orders and every overlap length t, keep the merges that line up, and pick the shortest (alphabetically first on a tie).',
    watch: ['a', 'b', 't', 'cand', 'best'],
    listing: `function solve({ s1, s2 }) {
  if (s1.includes(s2)) {
    return s1;
  }
  if (s2.includes(s1)) {
    return s2;
  }
  const pairs = [[s1, s2], [s2, s1]];
  let best = '';
  let a = '';
  let b = '';
  let t = 0;
  let cand = '';
  for (const pair of pairs) {
    a = pair[0];
    b = pair[1];
    for (t = 0; t < Math.min(a.length, b.length); t++) {
      if (a.endsWith(b.slice(0, t))) {
        cand = a + b.slice(t);
        if (best === '' || cand.length < best.length || (cand.length === best.length && cand < best)) {
          best = cand;
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Checks whether s2 already sits inside s1.', 'Then s1 itself contains both, and nothing shorter than s1 can contain s1.', 'includes looks for s2 as an unbroken piece of s1.', 'Searching with a hand-written loop would do the same, more slowly to read.', 'Handling the "one fragment swallows the other" case first.'),
      N(3, 'Returns s1, which already contains s2.', 'Any answer must be at least as long as s1, and s1 itself works.', 'It is the only string of that length containing s1, so no tie-break is needed.', 'Merging anyway would give s1 back in a roundabout way.', 'An early exit for a special case.'),
      N(5, 'Checks whether s1 already sits inside s2.', 'Then s2 alone is the answer, by the same reasoning.', 'includes looks for s1 as an unbroken piece of s2.', 'Comparing lengths first would only skip a cheap call.', 'Handling containment in the other direction.'),
      N(6, 'Returns s2, which already contains s1.', 'Nothing shorter than s2 can contain s2.', 'The only string of that length containing s2 is s2.', 'Merging anyway would give s2 back in a roundabout way.', 'An early exit for a special case.'),
      N(8, 'Lists the two orders: s1 then s2, and s2 then s1.', 'Without containment, the answer begins with one string and ends with the other.', 'Each pair is [left, right]; the loop below treats both the same way.', 'Writing the loop body twice would also work but repeats code.', 'Trying both orders of a two-piece join.'),
      N(9, 'Starts best empty: no merge found yet.', 'The first merge tried must replace it.', 'The empty string stands for "none yet"; real merges are never empty.', 'null would also work as the "none yet" marker.', 'A running best with a sentinel value.'),
      N(10, 'Declares a, the string placed on the left.', 'Declaring it once lets the panel show it for both orders.', 'Set from each pair at the top of the loop.', 'Destructuring the pair in the for header is shorter.', 'Preparing watched variables before a loop.'),
      N(11, 'Declares b, the string placed on the right.', 'Its start may overlap the end of a.', 'Set from each pair at the top of the loop.', 'Destructuring the pair in the for header is shorter.', 'Preparing watched variables before a loop.'),
      N(12, 'Declares t, the number of shared characters being tried.', 'Each overlap length gives a different merge to test.', 'The inner loop sets it from 0 up.', 'let t inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(13, 'Declares cand, the merge built for the current overlap.', 'It is compared with best before being kept.', 'An empty string until the first merge is built.', 'Building it inside the condition would hide it from the panel.', 'Preparing watched variables before a loop.'),
      N(14, 'Takes each order in turn.', 'Both orders can give the shortest or the alphabetically smallest answer.', 'pairs holds exactly two entries.', 'A for loop over indices 0 and 1 is the same.', 'Iterating over a short list of cases.'),
      N(15, 'Puts the first string of the pair on the left, a.', 'The merge will be a followed by the rest of b.', 'pair[0] is the left string.', 'Destructuring const [a, b] = pair is equivalent.', 'Unpacking a pair.'),
      N(16, 'Puts the second string of the pair on the right, b.', 'b\'s first t characters must match a\'s last t characters.', 'pair[1] is the right string.', 'Destructuring const [a, b] = pair is equivalent.', 'Unpacking a pair.'),
      N(17, 'Tries every overlap length t that is shorter than both strings.', 'A full overlap would mean one string contains the other, which was handled above.', 't runs from 0 (no overlap) up to the shorter length minus one.', 'Trying only the largest overlap is the faster idea used by the optimal version.', 'Enumerating every possible way to line two strings up.'),
      N(18, 'Checks that a ends with b\'s first t characters.', 'Only then can the two strings share those t characters.', 'b.slice(0, t) is b\'s prefix of length t; endsWith compares it with a\'s tail.', 'Comparing character by character in a loop does the same.', 'Testing whether two strings can be glued with an overlap.'),
      N(19, 'Builds the merge: a, then b without its shared first t characters.', 'The shared part appears once, so the result is shorter by t.', 'String concatenation of a and b.slice(t).', 'Building it from b\'s side gives the same text.', 'Gluing two overlapping strings.'),
      N(20, 'Checks whether this merge beats the best: first one, shorter, or equally long and alphabetically smaller.', 'The problem wants the shortest answer, and the smallest one when several tie.', 'Length is compared first; < on strings compares them alphabetically.', 'Sorting all candidates at the end works too but stores them all.', 'Picking a winner by two keys: length, then alphabetical order.'),
      N(21, 'Keeps this merge as the best so far.', 'It wins on length, or ties on length and comes first alphabetically.', 'A plain assignment.', 'Storing the overlap length would let the merge be rebuilt later.', 'Updating a running best.'),
      N(26, 'Returns the best merge.', 'Both orders and every overlap were tried.', 'best can never stay empty: t = 0 (plain joining) always fits.', 'Returning the two-order comparison directly is what the optimal version does.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(m · (n + m))', space: 'O(n + m)', reason: 'For each order, each of up to m overlap lengths costs an O(m) suffix check and an O(n + m) merge; the merges take O(n + m) memory. (n and m are the two lengths.)' },
  },
  optimal: {
    name: 'Largest overlap with the prefix function (KMP)',
    idea: 'For a fixed order, the shortest merge uses the largest overlap: the longest prefix of b that is also a suffix of a. The KMP prefix function of b + "#" + a gives exactly that in one linear pass. Do it for both orders and compare the two merges by length, then alphabetically.',
    watch: ['a', 'b', 't', 'pi', 'i', 'j', 'x', 'y', 'first', 'second'],
    listing: `function solve({ s1, s2 }) {
  if (s1.includes(s2)) {
    return s1;
  }
  if (s2.includes(s1)) {
    return s2;
  }
  function overlap(a, b) {
    const t = b + '#' + a;
    const pi = [0];
    let j = 0;
    let i = 1;
    for (i = 1; i < t.length; i++) {
      j = pi[i - 1];
      while (j > 0 && t[i] !== t[j]) {
        j = pi[j - 1];
      }
      if (t[i] === t[j]) {
        j++;
      }
      pi.push(j);
    }
    return pi[t.length - 1];
  }
  const x = overlap(s1, s2);
  const y = overlap(s2, s1);
  const first = s1 + s2.slice(x);
  const second = s2 + s1.slice(y);
  if (first.length !== second.length) {
    return first.length < second.length ? first : second;
  }
  return first < second ? first : second;
}`,
    notes: [
      header,
      N(2, 'Checks whether s2 already sits inside s1.', 'Then s1 is the shortest string containing both.', 'includes looks for s2 as an unbroken piece of s1.', 'A KMP search of s2 in s1 would give the same answer in guaranteed linear time.', 'Handling containment before merging.'),
      N(3, 'Returns s1, which already contains s2.', 'No string shorter than s1 can contain s1.', 'The only string of that length containing s1 is s1 itself.', 'Merging anyway would give s1 back in a roundabout way.', 'An early exit for a special case.'),
      N(5, 'Checks whether s1 already sits inside s2.', 'Then s2 alone is the answer.', 'includes looks for s1 as an unbroken piece of s2.', 'A KMP search would give the same answer in guaranteed linear time.', 'Handling containment in the other direction.'),
      N(6, 'Returns s2, which already contains s1.', 'No string shorter than s2 can contain s2.', 'The only string of that length containing s2 is s2 itself.', 'Merging anyway would give s2 back in a roundabout way.', 'An early exit for a special case.'),
      N(8, 'Declares overlap(a, b): the length of the longest prefix of b that is also a suffix of a.', 'That length is the most characters a and b can share when a comes first.', 'It runs the KMP prefix function over b + "#" + a.', 'Trying every length with endsWith is the brute-force way.', 'Reusing string-matching machinery to measure an overlap.'),
      N(9, 'Joins b, a separator #, and a into one text t.', 'A match that runs into a\'s end must start at b\'s start; # stops it from running past b.', '# never appears in lowercase input, so no match can cross it.', 'Without the separator the result could exceed b\'s length.', 'The classic "pattern # text" trick for KMP.'),
      N(10, 'Starts the prefix-function table pi with 0 for the first character.', 'pi[i] is the longest proper prefix of t that ends at position i; one character has none.', 'The table grows by one entry per character.', 'Allocating it at full length first is the same.', 'Initialising the KMP failure table.'),
      N(11, 'Declares j, the length of the current matched prefix.', 'Declared once so the panel can show it at every step.', 'It is reset from pi at the top of each pass.', 'Declaring it inside the loop is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(12, 'Declares i, the position in t being processed.', 'Declared once so the panel can show it at every step.', 'The for loop sets it from 1 up.', 'let i inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(13, 'Walks t from its second character to its end.', 'Each position needs its own pi value, built from earlier ones.', 'i runs from 1 to t.length - 1.', 'Starting at 0 would compare the first character with itself.', 'The main loop of the KMP prefix function.'),
      N(14, 'Starts from the match length that ended at the previous position.', 'The match ending at i can only extend the one ending at i - 1.', 'A table read: j = pi[i - 1].', 'Recomputing matches from scratch is the quadratic way.', 'Reusing earlier answers: the dynamic-programming heart of KMP.'),
      N(15, 'While a partial match exists but the next character does not fit, falls back.', 'A shorter prefix that is also a suffix might still extend with t[i].', 'The loop stops at j = 0 or when t[i] equals t[j].', 'Dropping straight to 0 would miss shorter overlaps.', 'The failure step of KMP.'),
      N(16, 'Falls back to the next shorter border, pi[j - 1].', 'That is the longest prefix that is also a suffix of the current match.', 'A table read; j always gets smaller, so the loop ends.', 'Decreasing j by one each time would be slower and wrong.', 'Following the failure links of KMP.'),
      N(18, 'Checks whether t[i] extends the current match.', 'If it does, the match ending here is one longer.', 'Compares the character at i with the one just after the matched prefix.', 'Folding this into the while condition makes the code harder to read.', 'The extend step of KMP.'),
      N(19, 'Grows the match length by one.', 't[i] continued the matched prefix.', 'j++ adds one to the match length.', 'Writing j = j + 1 is the same.', 'Extending a match.'),
      N(21, 'Records the match length ending at i.', 'Later positions fall back through these values.', 'pi.push(j) appends it at index i.', 'Writing pi[i] = j into a pre-sized array is the same.', 'Filling the KMP table.'),
      N(23, 'Returns the match length at the very end of t.', 'It is the longest prefix of b that ends exactly where a ends, so it is the overlap.', 'The last entry of pi.', 'Taking the largest value anywhere in pi would be wrong: it must end at a\'s end.', 'Reading the answer off a prefix-function table.'),
      N(25, 'Measures the overlap when s1 comes first, x.', 's1 + s2 without its first x characters is the shortest merge in that order.', 'One call to overlap(s1, s2).', 'Trying smaller overlaps can only give longer merges.', 'Solving each order separately.'),
      N(26, 'Measures the overlap when s2 comes first, y.', 'The other order might be shorter, or tie and be alphabetically smaller.', 'One call to overlap(s2, s1).', 'Skipping this order would miss the better merge in many inputs.', 'Solving each order separately.'),
      N(27, 'Builds the merge with s1 first.', 'The x shared characters appear once.', 's1 followed by s2 without its first x characters.', 'Building it from s2\'s side gives the same text.', 'Gluing two overlapping strings.'),
      N(28, 'Builds the merge with s2 first.', 'The y shared characters appear once.', 's2 followed by s1 without its first y characters.', 'Building it from s1\'s side gives the same text.', 'Gluing two overlapping strings.'),
      N(29, 'Checks whether the two merges have different lengths.', 'The shorter one wins outright.', 'A length comparison.', 'Comparing alphabetically first would break the "shortest" rule.', 'Comparing by the main key first.'),
      N(30, 'Returns the shorter of the two merges.', 'The problem asks for the shortest superstring.', 'A conditional expression picks it.', 'Math.min cannot compare strings by length directly.', 'Picking a winner by the first key.'),
      N(32, 'Returns the alphabetically smaller of two equally long merges.', 'On a tie in length, the problem asks for the smallest one.', 'The < operator compares strings character by character.', 'localeCompare would also work for plain lowercase letters.', 'Breaking a tie with a second key.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Each prefix function runs over n + m + 1 characters, and the fall-backs are paid for by earlier increases of j; the table and merges take O(n + m) memory. (includes is linear in practice.)' },
  },
  teaching: {
    statement: 'Given two lowercase strings s1 and s2, build the shortest string that contains each of them as an unbroken piece (a substring). If several shortest strings exist, return the one that comes first in alphabetical order.',
    inputFormat: 's1 and s2: two strings of lowercase letters a to z.',
    outputFormat: 'One string: the shortest string containing both, alphabetically smallest on a tie.',
    intuition: 'If one string contains the other, the longer is the answer. Otherwise the answer starts with one and ends with the other, sharing as many middle characters as possible. That shared part is the longest prefix of the right string that is also a suffix of the left one.',
    bruteForce: 'For both orders, try every overlap length, keep the merges whose ends line up, and pick the shortest (then smallest): about O(m · (n + m)) time.',
    optimal: 'For each order, find the largest overlap with the KMP prefix function of right + "#" + left, then compare the two merges: O(n + m) time.',
    edgeCases: ['Both strings are a single letter → the answer is the two letters in alphabetical order.', 'One string contains the other → return the longer one unchanged.', 'Both orders give the same length → return the alphabetically smaller merge.', 'The two strings are equal → either one is the answer.'],
    mistakes: ['Trying only one order (s1 then s2) and missing a shorter or smaller merge the other way.', 'Forgetting the containment case: the overlap method alone can miss that s2 sits in the middle of s1.', 'Running KMP on b + a without a separator, which can report an overlap longer than b.'],
    hints: ['If neither string contains the other, what must the first and last characters of the answer belong to?', 'For a fixed order, is a larger overlap ever worse?'],
    interview: 'Clarify "substring, not subsequence" and the tie-break. Handle containment first, then explain that only the largest overlap per order matters. The brute overlap scan is fine at these sizes; mention KMP (or Z-function) for linear time.',
  },
  examples: [
    { name: 'Overlap of three letters', raw: { s1: 'tomato', s2: 'atoms' }, why: '"tomato" ends with "ato", which starts "atoms", so they merge into "tomatoms"; the other order shares nothing.' },
    { name: 'Both orders tie', raw: { s1: 'ba', s2: 'ab' }, why: 'Both merges have length 3: "bab" and "aba". The alphabetically smaller "aba" wins.' },
    { name: 'Single letters', raw: { s1: 'q', s2: 'p' }, why: 'The smallest input: nothing overlaps, and "pq" comes before "qp".' },
    { name: 's2 inside s1', raw: { s1: 'kayak', s2: 'yak' }, why: '"yak" is already part of "kayak", so "kayak" is the answer.' },
    { name: 's1 inside s2', raw: { s1: 'ana', s2: 'banana' }, why: '"ana" is already part of "banana", so "banana" is the answer.' },
  ],
  generate(rand) {
    const letters = 'abcdefghijklmnopqrstuvwxyz'.slice(0, randInt(rand, 1, 4));
    const make = (len: number): string => Array.from({ length: len }, () => letters.charAt(randInt(rand, 0, letters.length - 1))).join('');
    const s1 = make(randInt(rand, 1, MAX_LEN));
    if (rand() < 0.15) {
      const from = randInt(rand, 0, s1.length - 1);
      return { s1, s2: s1.slice(from, randInt(rand, from + 1, s1.length)) };
    }
    return { s1, s2: make(randInt(rand, 1, MAX_LEN)) };
  },
});
