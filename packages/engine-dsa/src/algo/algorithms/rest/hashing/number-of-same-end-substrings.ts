import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Query = [number, number];

interface In {
  readonly s: string;
  readonly queries: Query[];
}

const MAX_LEN = 10;
const MAX_Q = 4;
const INT = /^\d+$/;

const header = solveNote(
  'returns, for each query range of s, how many substrings inside it start and end with the same letter',
  's (a lowercase word) and queries (a list of [l, r] index pairs)',
  'A plain function fits: the word and the ranges go in and one list of counts comes out.',
  'Answering many range questions about the same text, such as palindrome-style or bracket-style counts.',
);

function parseQueries(raw: string | undefined, n: number): Parsed<Query[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', 'Enter at least one query as "l r", one per line (0-based indices).');
  if (lines.length > MAX_Q) return err('queries', `${S(lines.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const out: Query[] = [];
  for (const [k, line] of lines.entries()) {
    const t = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Query ${S(k + 1)} ("${line}")`;
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('queries', `${at} should be two whole numbers: l r.`);
    const [l, r] = t.map(Number) as Query;
    if (r >= n) return err('queries', `${at}: indices run from 0 to ${S(n - 1)} for this word.`);
    if (l > r) return err('queries', `${at}: l must not be larger than r.`);
    out.push([l, r]);
  }
  return { ok: true, input: out };
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.s.length;
  const l = typeof v['l'] === 'number' ? v['l'] : null;
  const r = typeof v['r'] === 'number' ? v['r'] : null;
  const done: number[] = [];
  if (l !== null && r !== null) for (let k = l; k <= r; k++) done.push(k);
  const hot: number[] = [];
  const c = v['c'];
  if (typeof c === 'number' && l !== null && r !== null) {
    for (let k = l; k <= r; k++) if (input.s.charCodeAt(k) - 97 === c) hot.push(k);
  } else {
    for (const key of ['i', 'j']) {
      const x = v[key];
      if (typeof x === 'number' && x < n) hot.push(x);
    }
  }
  return textViz([{ label: 's', text: input.s, hot, done }], typeof c === 'number' ? `letter ${String.fromCharCode(97 + c)} inside the range is lit` : 'the query range is marked; the letters being compared are lit');
}

export const numberOfSameEndSubstrings = problem<In, number[]>({
  id: 'number-of-same-end-substrings',
  title: 'Number of Same-End Substrings',
  source: restCredit(491, 'Number of Same-End Substrings', [
    tufPage('number-of-same-end-substrings', 'Number of Same-End Substrings'),
    doocs(2955, 'Number of Same-End Substrings'),
    leetcode('number-of-same-end-substrings', 2955, 'Number of Same-End Substrings'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0491'],
  fields: [
    { name: 's', label: 'Word s', hint: `Lowercase letters a–z only, 1 to ${S(MAX_LEN)} of them.` },
    { name: 'queries', label: 'Queries', hint: `One query per line as "l r" (0-based, l ≤ r). 1 to ${S(MAX_Q)} queries.` },
  ],
  limits: `A word of 1–${S(MAX_LEN)} lowercase letters and 1–${S(MAX_Q)} queries. (The original allows 30,000 letters and 30,000 queries, with words of at least 2 letters; these sizes keep every comparison visible.)`,
  parse(raw): Parsed<In> {
    const w = lower(raw['s'], 's', MAX_LEN);
    if (!w.ok) return w;
    const q = parseQueries(raw['queries'], w.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { s: w.input, queries: q.input } };
  },
  oracle({ s, queries }) {
    return queries.map(([l, r]) => {
      let total = 0;
      for (let a = l; a <= r; a++) {
        for (let b = a + 1; b <= r + 1; b++) {
          const piece = s.slice(a, b);
          if (piece[0] === piece[piece.length - 1]) total++;
        }
      }
      return total;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic,
  brute: {
    name: 'Compare both ends of every substring in the range',
    idea: 'For each query, try every start i and every end j inside [l, r] with i ≤ j and count the pairs where s[i] equals s[j]. Each such pair is exactly one same-end substring. A range of length L costs about L²/2 comparisons per query.',
    watch: ['answer', 'l', 'r', 'count', 'i', 'j'],
    listing: `function solve({ s, queries }) {
  const answer = [];
  for (const [l, r] of queries) {
    let count = 0;
    for (let i = l; i <= r; i++) {
      for (let j = i; j <= r; j++) {
        if (s[i] === s[j]) {
          count++;
        }
      }
    }
    answer.push(count);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates the list that will hold one count per query.', 'The output is a list in the same order as the queries.', 'An empty array; each query pushes its count at the end.', 'Pre-sizing an array and writing by index works the same way.', 'Collecting one answer per query in order.'),
      N(3, 'Takes the next query and unpacks its range into l and r.', 'Every query is answered on its own, without help from the others.', 'for...of walks the queries; [l, r] destructures each pair.', 'An index loop with queries[q][0] and queries[q][1] reads less clearly.', 'Processing a list of independent range questions.'),
      N(4, 'Starts this query\'s count at 0.', 'Each matching (start, end) pair inside the range adds one.', 'A fresh counter per query, declared inside the loop.', 'Reusing one counter would carry the previous query\'s total over.', 'Resetting a tally for each new question.'),
      N(5, 'Picks the start i of the substring, inside the range.', 'Every position from l to r can start a substring.', 'i runs from l up to r inclusive.', 'Looping over lengths first is equivalent but harder to follow.', 'The outer loop of an all-substrings search in a range.'),
      N(6, 'Picks the end j, at or after i, still inside the range.', 'Starting j at i includes the one-letter substrings, which always count.', 'j runs from i up to r inclusive.', 'Starting at i + 1 would miss every single-letter substring.', 'Enumerating ordered (start, end) pairs once each.'),
      N(7, 'Checks whether the substring s[i..j] starts and ends with the same letter.', 'Only the two end letters matter for this question, not the middle.', 'Compares the characters at positions i and j.', 'Slicing the substring first would copy letters for nothing.', 'Testing a property that depends only on the endpoints.'),
      N(8, 'Counts this substring.', 'Its first and last letters match.', 'count grows by one.', 'Nothing simpler records a match.', 'Counting a match during an exhaustive search.'),
      N(12, 'Stores this query\'s count at the end of the answer list.', 'Every pair inside the range has been checked, so the count is final.', 'push appends, keeping the queries\' order.', 'Returning early per query is impossible because all queries are answered together.', 'Finishing one item of a batch of answers.'),
      N(14, 'Returns the list of counts, one per query.', 'All queries have been answered.', 'answer is in the same order as queries.', 'Printing each count as it is found answers the same question differently.', 'The end of a batch of range queries.'),
    ],
    complexity: { time: 'O(q · L²)', space: 'O(1)', reason: 'Each query compares every start with every end inside its range of length L; apart from the output, only a few counters are kept.' },
  },
  optimal: {
    name: 'Prefix letter counts, then a formula per letter',
    idea: 'Inside a range, a letter that appears k times gives k one-letter substrings plus one substring for every pair of its copies: k(k + 1)/2 in all. Prefix counts of each letter give k for any range in O(1), so each query just sums that formula over the 26 letters.',
    watch: ['pre', 'row', 'i', 'answer', 'l', 'r', 'count', 'c', 'k'],
    listing: `function solve({ s, queries }) {
  const pre = [new Array(26).fill(0)];
  for (let i = 0; i < s.length; i++) {
    const row = pre[i].slice();
    row[s.charCodeAt(i) - 97]++;
    pre.push(row);
  }
  const answer = [];
  for (const [l, r] of queries) {
    let count = 0;
    for (let c = 0; c < 26; c++) {
      const k = pre[r + 1][c] - pre[l][c];
      count += k * (k + 1) / 2;
    }
    answer.push(count);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the prefix table with a row of 26 zeros, for the empty prefix.', 'Row t will hold how many of each letter appear in the first t letters of s.', 'An array of 26 zeros, one slot per letter a to z, wrapped in the outer list.', 'A Map per letter works too, but 26 fixed slots are simpler and faster.', 'Seeding a prefix-count table so ranges starting at 0 work.'),
      N(3, 'Walks the word once, letter by letter.', 'Each letter adds one new prefix row.', 'i runs from 0 to the last index.', 'Building all rows inside each query would bring back the slow cost.', 'The single pass that builds a prefix table.'),
      N(4, 'Copies the previous prefix row.', 'The new prefix has the same counts plus one more letter.', 'slice makes an independent copy of row i.', 'Writing into pre[i] directly would change the earlier prefix too.', 'Building each prefix row from the one before.'),
      N(5, 'Adds one to the count of letter s[i] in the copy.', 'The prefix now includes the letter at position i.', 'charCodeAt(i) - 97 turns a to z into slot 0 to 25.', 'indexOf on an alphabet string finds the slot too, but more slowly.', 'Updating a frequency vector by one item.'),
      N(6, 'Appends the new row as prefix i + 1.', 'Row i + 1 describes the first i + 1 letters.', 'push puts it at the end of pre.', 'A pre-sized table filled by index is the same idea.', 'Growing a prefix table one row at a time.'),
      N(8, 'Creates the list that will hold one count per query.', 'The output follows the order of the queries.', 'An empty array filled with push.', 'Mapping over the queries would need a multi-line callback, which the listing avoids.', 'Collecting one answer per query.'),
      N(9, 'Takes the next query and unpacks its range into l and r.', 'Each query is answered from the prefix table alone.', 'for...of with [l, r] destructuring.', 'An index loop reads less clearly.', 'Processing a list of range questions.'),
      N(10, 'Starts this query\'s count at 0.', 'The 26 letters\' contributions are added to it.', 'A fresh counter for each query.', 'One shared counter would mix queries.', 'Resetting a tally per question.'),
      N(11, 'Picks the letter c to count, from a (0) to z (25).', 'Same-end substrings start and end on one letter, so letters can be counted separately.', 'c runs over all 26 slots, including letters that never appear.', 'Looping only over letters that appear needs a list of them; 26 is already small.', 'Splitting a count by a small alphabet.'),
      N(12, 'Finds how many times letter c appears inside s[l..r].', 'The prefix up to r + 1 minus the prefix up to l leaves exactly the range.', 'Two lookups and a subtraction: pre[r + 1][c] - pre[l][c].', 'Counting the letter by scanning the range would cost O(L) per letter.', 'Any range count answered from prefix sums.'),
      N(13, 'Adds k(k + 1)/2 same-end substrings for this letter.', 'k copies give k single letters plus k(k - 1)/2 pairs of copies, each pair a substring.', 'k * (k + 1) / 2 is always a whole number because k or k + 1 is even.', 'Adding 1, 2, …, k in a loop gives the same total more slowly.', 'Counting pairs (with repeats allowed) by a closed formula.'),
      N(15, 'Stores this query\'s count at the end of the answer list.', 'All 26 letters have been added up.', 'push keeps the queries\' order.', 'Storing by index is equivalent.', 'Finishing one answer of a batch.'),
      N(17, 'Returns the list of counts, one per query.', 'Every query has been answered.', 'answer is in the same order as queries.', 'Returning the prefix table too would allow more queries later.', 'The end of a prefix-sum query batch.'),
    ],
    complexity: { time: 'O((n + q) · 26)', space: 'O(n · 26)', reason: 'Building each of the n + 1 prefix rows copies 26 counts, and each query adds up 26 letters; the table stores 26 counts per prefix.' },
  },
  teaching: {
    statement: 'You get a lowercase word s and a list of queries. Each query is a pair [l, r] of 0-based positions with l ≤ r. For each query, look only at the part of s from position l to position r (both included) and count its substrings whose first letter equals its last letter. A single letter counts, since it starts and ends with itself. Return the counts in query order.',
    inputFormat: 's: a word of lowercase letters a–z. queries: one "l r" pair per line, 0-based, with 0 ≤ l ≤ r < length of s.',
    outputFormat: 'A list of whole numbers, one per query and in query order: the number of same-end substrings inside that range.',
    intuition: 'A same-end substring is fixed by choosing its two ends, and the ends must be the same letter. So split by letter: if letter c appears k times in the range, choose the same copy twice (k ways) or two different copies (k(k - 1)/2 ways), giving k(k + 1)/2. Prefix counts tell k for any range in one subtraction.',
    bruteForce: 'For each query compare s[i] with s[j] for every i ≤ j inside the range: O(L²) per query, which is too slow for long ranges and many queries.',
    optimal: 'Build prefix counts of every letter once (O(26n)), then answer each query by summing k(k + 1)/2 over the 26 letters (O(26) per query).',
    edgeCases: ['A query with l = r covers one letter, so the answer is 1.', 'A range made of one repeated letter of length L gives L(L + 1)/2.', 'A range with all different letters gives just its length.', 'Different queries may overlap or repeat; each is answered on its own.'],
    mistakes: ['Forgetting that single letters count, giving k(k - 1)/2 instead of k(k + 1)/2.', 'Using pre[r] instead of pre[r + 1], which drops the letter at position r.', 'Sharing one prefix row between steps instead of copying it, so every row ends up the same.'],
    hints: ['Does the middle of a substring matter here, or only its two ends?', 'If a letter appears k times in the range, how many (start, end) pairs of that letter are there, counting start = end?'],
    interview: 'Clarify that single letters count and that indices are inclusive. Start with the O(L²) pair check per query, then split the count by letter and use per-letter prefix counts for O(26) per query.',
  },
  examples: [
    { name: 'Two overlapping ranges', raw: { s: 'abcaab', queries: '0 3\n1 5\n0 5' }, why: 'Range "abca" has a twice (3) plus b and c (1 each) = 5; "bcaab" has a and b twice each: 3 + 3 + 1 = 7; the whole word has a three times: 6 + 3 + 1 = 10.' },
    { name: 'One-letter range', raw: { s: 'zz', queries: '1 1' }, why: 'A range of one letter holds just one substring, which counts: the answer is 1.' },
    { name: 'Repeated letter', raw: { s: 'aaaa', queries: '0 3\n1 2' }, why: 'Every substring of a one-letter run counts: 4 × 5 / 2 = 10, and the middle two give 3.' },
    { name: 'All letters different', raw: { s: 'abcde', queries: '0 4' }, why: 'No two positions share a letter, so only the five single letters count.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const s = randWord(rand, n, rand() < 0.6 ? 'abc' : 'abcdefghijklmnopqrstuvwxyz');
    const q = randInt(rand, 1, MAX_Q);
    const lines = Array.from({ length: q }, () => {
      const l = randInt(rand, 0, n - 1);
      const r = randInt(rand, l, n - 1);
      return `${S(l)} ${S(r)}`;
    });
    return { s, queries: lines.join('\n') };
  },
});
