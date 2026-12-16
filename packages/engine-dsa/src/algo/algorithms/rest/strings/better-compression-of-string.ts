import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly compressed: string;
}

const MAX_LEN = 14;
const MAX_FREQ = 99;

const header = solveNote(
  'returns the compressed text rewritten with each letter once, in alphabetical order, carrying its total count',
  'compressed',
  'A plain function fits: one string goes in and one string comes out.',
  'Merging tallies: combining stock counts recorded in several batches into one sorted summary.',
);

/** The group being read (letter plus digits) is lit; the answer so far is shown below. */
function readPic(v: Vars, input: In): Viz {
  const c = input.compressed;
  const hot: number[] = [];
  if (typeof v['i'] === 'number' && v['i'] < c.length) {
    const end = typeof v['j'] === 'number' ? Math.min(v['j'], c.length) : v['i'] + 1;
    for (let x = v['i']; x < end; x++) hot.push(x);
  }
  const rows = [{ label: 'compressed', text: c, hot }];
  if (v['totals'] instanceof Map) {
    rows.push({ label: 'totals', text: [...(v['totals'] as Map<string, number>)].map(([k, n]) => `${k}${S(n)}`).join(' '), hot: [] });
  }
  if (typeof v['ch'] === 'string') rows.push({ label: 'letter', text: `${v['ch']} → ${typeof v['total'] === 'number' ? S(v['total']) : '0'}`, hot: [] });
  rows.push({ label: 'answer', text: typeof v['out'] === 'string' ? v['out'] : '', hot: [] });
  return textViz(rows, 'the group being read (lit)');
}

export const betterCompressionOfString = problem<In, string>({
  id: 'better-compression-of-string',
  title: 'Better Compression of String',
  source: restCredit(455, 'Better Compression of String', [
    tufPage('better-compression-of-string', 'Better Compression of String'),
    doocs(3167, 'Better Compression of String'),
    leetcode('better-compression-of-string', 3167, 'Better Compression of String'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0455'],
  fields: [{ name: 'compressed', label: 'Compressed text', hint: `Groups of one lowercase letter followed by its count (1–${S(MAX_FREQ)}, no leading zero), e.g. p3q12. Up to ${S(MAX_LEN)} characters.` }],
  limits: `Up to ${S(MAX_LEN)} characters; each count 1–${S(MAX_FREQ)}. (The original allows 50,000 characters and counts up to 10,000; these sizes keep every group readable.)`,
  parse(raw): Parsed<In> {
    const v = (raw['compressed'] ?? '').trim();
    if (v.length === 0) return err('compressed', 'Enter the compressed text, e.g. p3q12.');
    if (v.length > MAX_LEN) return err('compressed', `${S(v.length)} characters is over the limit of ${S(MAX_LEN)}.`);
    if (!/^([a-z][1-9][0-9]*)+$/.test(v)) return err('compressed', 'compressed must be groups of a lowercase letter followed by a count with no leading zero, like p3q12.');
    for (const m of v.matchAll(/[0-9]+/g)) {
      if (Number(m[0]) > MAX_FREQ) return err('compressed', `The count ${m[0]} is over the limit of ${S(MAX_FREQ)}.`);
    }
    return { ok: true, input: { compressed: v } };
  },
  oracle({ compressed }) {
    const sum: Record<string, number> = {};
    for (const m of compressed.matchAll(/([a-z])([0-9]+)/g)) {
      const letter = m[1] ?? '';
      sum[letter] = (sum[letter] ?? 0) + Number(m[2]);
    }
    return Object.keys(sum)
      .sort()
      .map((k) => `${k}${S(sum[k] ?? 0)}`)
      .join('');
  },
  format: (o) => JSON.stringify(o),
  pic: readPic,
  brute: {
    name: 'One full pass per letter of the alphabet',
    idea: 'For each letter from a to z in order, read the whole compressed text group by group and add up the counts of that letter. If the total is above zero, append the letter and its total. Alphabetical order comes for free, but the text is read 26 times.',
    watch: ['ch', 'total', 'i', 'letter', 'j', 'out'],
    listing: `function solve({ compressed }) {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  let out = '';
  for (const ch of letters) {
    let total = 0;
    let i = 0;
    while (i < compressed.length) {
      const letter = compressed[i];
      let j = i + 1;
      while (j < compressed.length && compressed[j] >= '0' && compressed[j] <= '9') {
        j++;
      }
      if (letter === ch) {
        total += Number(compressed.slice(i + 1, j));
      }
      i = j;
    }
    if (total > 0) {
      out += ch + total;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists the 26 letters in alphabetical order.', 'Walking this list makes the output come out sorted without any sort call.', 'A plain string; a for...of loop reads it one letter at a time.', 'Collecting only the letters that occur would skip useless passes.', 'Producing output in a fixed order by walking that order.'),
      N(3, 'Starts the answer text out as empty.', 'Each letter that occurs is appended with its total, in order.', 'A string grown with +=.', 'Collecting parts in an array and joining them reads the same.', 'Building an output string piece by piece.'),
      N(4, 'Picks the letter ch whose total is computed in this pass.', 'Letters are handled one at a time, from a to z.', 'for...of over a string yields its characters.', 'An index loop over char codes 97 to 122 does the same.', 'Driving one pass per candidate value.'),
      N(5, 'Starts this letter\'s total at 0.', 'Its counts may be spread over several groups and must be added up.', 'A fresh number for each pass.', 'A table of totals filled in one pass is the optimal approach.', 'Accumulating a sum over a scan.'),
      N(6, 'Puts the reading position i at the start of the text.', 'Every pass rereads the whole compressed text.', 'i always points at the letter that starts a group.', 'Splitting the text into groups once would avoid re-parsing.', 'Starting a scan over the input.'),
      N(7, 'Keeps reading while groups remain.', 'Each round of this loop reads one letter-and-count group.', 'i jumps from one group start to the next, so it ends at the length exactly.', 'A regular expression could find the groups, but this shows the parsing.', 'Reading a stream of variable-length records.'),
      N(8, 'Reads the letter of the current group.', 'It decides whether this group counts towards ch.', 'The character at i is always a letter, by the input format.', 'Peeking at it inside the if works but names it less clearly.', 'Reading the key of a record.'),
      N(9, 'Places j just after the letter, where the digits start.', 'j will walk to the end of this group\'s count.', 'Counts are at least one digit long, so i + 1 is a digit.', 'Reading exactly one digit would break on counts like 12.', 'Marking the start of a number to read.'),
      N(10, 'Moves past every digit of the count.', 'Counts may have more than one digit; they end at the next letter or the end of the text.', 'j < length is tested first so compressed[j] is real; the two comparisons accept 0–9.', 'A regular expression test /[0-9]/ reads the same.', 'Scanning to the end of a multi-digit number.'),
      N(11, 'Steps j over one more digit.', 'The character at j was a digit, so it belongs to the count.', 'j grows by one, onto the next character.', 'Building the number digit by digit (n = n * 10 + d) also works.', 'Advancing through a number while reading it.'),
      N(13, 'Checks whether this group is for the letter ch.', 'Only groups of ch add to its total in this pass.', 'A strict equality between two one-letter strings.', 'A lookup table would let one pass serve every letter.', 'Filtering records by key.'),
      N(14, 'Adds this group\'s count to the total.', 'The same letter may appear in several groups, and all of them count.', 'slice(i + 1, j) is the digits; Number turns them into a number.', 'parseInt does the same here because there are only digits.', 'Summing values for one key.'),
      N(16, 'Jumps i to the start of the next group.', 'j stopped at the next letter, or at the end of the text.', 'A plain assignment; the while test then decides whether to continue.', 'Moving one character at a time would re-read the digits as letters.', 'Advancing a reader to the next record.'),
      N(18, 'Checks whether ch appeared at all.', 'Letters with no groups must not show up in the answer.', 'Every real count is at least 1, so a positive total means ch occurred.', 'Tracking a separate "seen" flag says the same.', 'Skipping values that never occurred.'),
      N(19, 'Appends the letter and its total to the answer.', 'Letters are visited in alphabetical order, so the answer stays sorted.', 'ch + total turns the number into text and joins them.', 'A template string `${ch}${total}` reads the same.', 'Writing one merged record to the output.'),
      N(22, 'Returns the rewritten compressed text.', 'All 26 letters have been summed and written in order.', 'out holds the letter-count groups with nothing between them.', 'Returning an array of pairs would leave the formatting to the caller.', 'Returning a built string.'),
    ],
    complexity: { time: 'O(26·N)', space: 'O(K)', reason: 'Each of the 26 passes reads all N characters once; besides the answer of K groups only a few numbers are kept.' },
  },
  optimal: {
    name: 'One pass into a table, then sort the letters',
    idea: 'Read the text once, adding each group\'s count to a running total for its letter in a map. Then sort the K distinct letters and write each with its total. One read of the text replaces 26.',
    watch: ['i', 'letter', 'j', 'totals', 'keys', 'key', 'out'],
    listing: `function solve({ compressed }) {
  const totals = new Map();
  let i = 0;
  while (i < compressed.length) {
    const letter = compressed[i];
    let j = i + 1;
    while (j < compressed.length && compressed[j] >= '0' && compressed[j] <= '9') {
      j++;
    }
    totals.set(letter, (totals.get(letter) ?? 0) + Number(compressed.slice(i + 1, j)));
    i = j;
  }
  const keys = [...totals.keys()].sort();
  let out = '';
  for (const key of keys) {
    out += key + totals.get(key);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map from letter to its total count.', 'Groups of the same letter can be anywhere, so totals are collected as they are met.', 'new Map() with letters as keys.', 'An array of 26 numbers indexed by letter works too and needs no sort.', 'Building a tally table in one pass.'),
      N(3, 'Puts the reading position i at the start of the text.', 'The text is read once from left to right.', 'i always points at the letter that starts a group.', 'Splitting with a regular expression first would hide the parsing.', 'Starting a scan over the input.'),
      N(4, 'Keeps reading while groups remain.', 'Each round reads one letter-and-count group.', 'i jumps from group to group and ends exactly at the length.', 'A for loop with a manual jump reads worse.', 'Reading a stream of variable-length records.'),
      N(5, 'Reads the letter of the current group.', 'It is the key whose total grows.', 'The character at i is always a letter, by the input format.', 'Reading it inside the set call would make that line harder to follow.', 'Reading the key of a record.'),
      N(6, 'Places j just after the letter, where the digits start.', 'j will walk to the end of this group\'s count.', 'Counts are at least one digit, so i + 1 is a digit.', 'Reading a single digit would break on counts like 12.', 'Marking the start of a number to read.'),
      N(7, 'Moves past every digit of the count.', 'The count ends at the next letter or at the end of the text.', 'j < length is tested first; the two comparisons accept 0–9.', 'A regular expression test reads the same.', 'Scanning to the end of a multi-digit number.'),
      N(8, 'Steps j over one more digit.', 'The character at j was a digit, so it belongs to the count.', 'j grows by one, onto the next character.', 'Building the number digit by digit also works.', 'Advancing through a number while reading it.'),
      N(10, 'Adds this group\'s count to its letter\'s total.', 'Repeated letters must be merged into one total.', 'get returns undefined the first time, ?? makes it 0, and the digits slice becomes a number.', 'An if (!totals.has(letter)) branch says the same in more lines.', 'Merging values that share a key.'),
      N(11, 'Jumps i to the start of the next group.', 'j stopped at the next letter, or at the end of the text.', 'A plain assignment; the while test decides whether to continue.', 'Moving one character at a time would misread digits as letters.', 'Advancing a reader to the next record.'),
      N(13, 'Lists the distinct letters in alphabetical order.', 'The answer must list letters from a to z.', 'Spread the map keys into an array; sort() orders one-letter strings alphabetically.', 'Walking a to z and checking the map skips the sort, at 26 steps each time.', 'Sorting keys before writing output.'),
      N(14, 'Starts the answer text out as empty.', 'Each letter is appended with its total in sorted order.', 'A string grown with +=.', 'map + join builds the same string in one expression.', 'Building an output string piece by piece.'),
      N(15, 'Walks over the sorted letters.', 'Each distinct letter is written exactly once.', 'for...of visits the array in order.', 'An index loop does the same.', 'Writing output in sorted key order.'),
      N(16, 'Appends the letter and its total to the answer.', 'This is the merged group for that letter.', 'key + number turns the total into text and joins them.', 'A template string reads the same.', 'Writing one merged record to the output.'),
      N(18, 'Returns the rewritten compressed text.', 'Every letter has been written once, in order, with its total.', 'out holds the groups with nothing between them.', 'Returning the map would leave formatting to the caller.', 'Returning a built string.'),
    ],
    complexity: { time: 'O(N + K log K)', space: 'O(K)', reason: 'One pass over the N characters fills the map; sorting its K distinct letters costs K log K (K is at most 26). The map and the answer hold K entries.' },
  },
  teaching: {
    statement: 'A text is stored as groups, each a lowercase letter followed by how many times it occurs, like p3q12p1. The same letter may appear in several groups and in any order. Rewrite it so each letter appears once, in alphabetical order, followed by its total count.',
    inputFormat: 'compressed: groups of one lowercase letter and a count with no leading zero, written one after another.',
    outputFormat: 'One string in the same format: each letter once, sorted a to z, with its summed count.',
    intuition: 'The only hard part is that one letter\'s count is spread over several groups. A table keyed by letter merges them as they are read; the sorting is a separate, tiny step because there are at most 26 letters.',
    bruteForce: 'For each of the 26 letters, read the whole text and add up that letter\'s counts: O(26·N) time.',
    optimal: 'Read the text once into a letter → total map, then sort the K letters and write them out: O(N + K log K) time, O(K) memory.',
    edgeCases: ['A single group → the answer is the same text.', 'The same letter in every group → one group with the sum.', 'Counts with two or more digits must be read whole, not one digit at a time.', 'Letters already in order but repeated still have to be merged.'],
    mistakes: ['Reading only one digit after each letter, which breaks counts like 12.', 'Keeping the order of first appearance instead of sorting alphabetically.', 'Concatenating counts as text ("3" + "1" = "31") instead of adding them as numbers.'],
    hints: ['Where can you keep a running total for each letter while you read?', 'How do you know where a count ends when it can have several digits?'],
    interview: 'Confirm that counts can have several digits and that output must be alphabetical. Mention that a 26-slot array removes the sort entirely, making it O(N + 26).',
  },
  examples: [
    { name: 'Repeated letter, two-digit count', raw: { compressed: 'k2a10k3' }, why: 'k appears twice (2 + 3 = 5) and a has a two-digit count; sorted: a10k5.' },
    { name: 'Many groups out of order', raw: { compressed: 'm7c2q3c40' }, why: 'c is merged to 42 and the letters are sorted: c42m7q3.' },
    { name: 'One letter in every group', raw: { compressed: 'b4b5b1' }, why: 'All groups merge into one: b10.' },
    { name: 'A single group', raw: { compressed: 'z1' }, why: 'The smallest input: nothing to merge or sort.' },
  ],
  generate(rand) {
    const alpha = rand() < 0.5 ? 'abc' : 'abcdwxyz';
    let out = '';
    const groups = randInt(rand, 1, 4);
    for (let g = 0; g < groups; g++) {
      const piece = `${alpha[randInt(rand, 0, alpha.length - 1)] ?? 'a'}${S(rand() < 0.6 ? randInt(rand, 1, 9) : randInt(rand, 10, MAX_FREQ))}`;
      if (out.length + piece.length > MAX_LEN) break;
      out += piece;
    }
    return { compressed: out };
  },
});
