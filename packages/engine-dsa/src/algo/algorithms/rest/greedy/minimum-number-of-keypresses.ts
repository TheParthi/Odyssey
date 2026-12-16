import type { Parsed } from '../../../types.js';
import { lower, randWord } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the fewest key presses needed to type s on the best possible nine-key layout',
  's',
  'A plain function returning one number; the layout itself never has to be built.',
  'Designing shortcuts or keypads: the most used items get the cheapest spots.',
);

export const minimumNumberOfKeypresses = problem<In, number>({
  id: 'minimum-number-of-keypresses',
  title: 'Minimum Number of Keypresses',
  source: restCredit(775, 'Minimum Number of Keypresses', [
    tufPage('minimum-number-of-keypresses', 'Minimum Number of Keypresses'),
    doocs(2268, 'Minimum Number of Keypresses'),
    leetcode('minimum-number-of-keypresses', 2268, 'Minimum Number of Keypresses'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0775'],
  fields: [{ name: 's', label: 'Text s', hint: 'Lowercase letters a–z only, 1 to 16 of them.' }],
  limits: '1–16 lowercase letters. (The original allows 100,000 letters; sixteen keeps the counting loops readable.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 16);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const freq = new Map<string, number>();
    for (const ch of s) freq.set(ch, (freq.get(ch) ?? 0) + 1);
    const slots: number[] = [];
    for (let press = 1; press <= 3; press++) for (let key = 0; key < 9; key++) slots.push(press);
    const counts = [...freq.values()].sort((x, y) => y - x);
    return counts.reduce((acc, c, k) => acc + c * (slots[k] ?? 0), 0);
  },
  format: (o) => S(o),
  pic(v) {
    const marks: Record<string, number> = {};
    if (Array.isArray(v['cnt'])) {
      if (typeof v['i'] === 'number' && v['i'] < 26) marks['i'] = v['i'];
      return arrayViz(v['cnt'] as number[], { marks, highlight: Object.values(marks) });
    }
    const counts = Array.isArray(v['counts']) ? (v['counts'] as number[]) : [];
    if (typeof v['top'] === 'number' && v['top'] < counts.length) marks['top'] = v['top'];
    if (typeof v['k'] === 'number' && v['k'] < counts.length) marks['k'] = v['k'];
    return arrayViz(counts, { marks, highlight: Object.values(marks), settled: counts.flatMap((c, j) => (c < 0 ? [j] : [])) });
  },
  brute: {
    name: 'Count each letter by rescanning, then pick the most frequent repeatedly',
    idea: 'List the distinct letters, count each one by scanning the whole text again, then repeatedly take the most frequent letter not yet placed: the first nine cost 1 press each, the next nine 2, the rest 3.',
    watch: ['letters', 'ch', 'counts', 'k', 'c', 'j', 'total', 'rank', 'top'],
    listing: `function solve({ s }) {
  const letters = [];
  for (const ch of s) {
    if (!letters.includes(ch)) letters.push(ch);
  }
  const counts = [];
  for (let k = 0; k < letters.length; k++) {
    let c = 0;
    for (let j = 0; j < s.length; j++) {
      if (s[j] === letters[k]) c++;
    }
    counts.push(c);
  }
  let total = 0;
  for (let rank = 0; rank < counts.length; rank++) {
    let top = 0;
    for (let k = 1; k < counts.length; k++) {
      if (counts[k] > counts[top]) top = k;
    }
    total += counts[top] * (Math.floor(rank / 9) + 1);
    counts[top] = -1;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of the distinct letters.', 'Only letters that occur in s need a place on the keypad that matters.', 'A plain array, filled in order of first appearance.', 'A Set would skip the includes scan below.', 'Collecting distinct items the plain way.'),
      N(3, 'Reads the text one letter at a time, ch.', 'Every letter of s may be a new distinct letter.', 'for…of walks the characters of the string.', 'An index loop over s works the same.', 'A single pass over a string.'),
      N(4, 'Adds ch to the list if it is not there yet.', 'Each distinct letter must appear once in the list.', 'includes scans the list; push appends when the letter is new.', 'A Set or a 26-slot table makes this check O(1).', 'De-duplicating while scanning.'),
      N(6, 'Starts an empty list of counts, one per distinct letter.', 'The number of times a letter is typed decides how valuable a cheap slot is for it.', 'counts[k] will be the count of letters[k].', 'Counting in the first pass would be faster; this version keeps the steps separate.', 'Building a frequency table the slow way.'),
      N(7, 'Takes the distinct letters one by one, index k.', 'Each letter needs its own count.', 'k runs over the positions of the letters list.', 'One counting pass over s for all letters at once is the faster way.', 'An outer loop over the items to count.'),
      N(8, 'Starts this letter\'s count c at 0.', 'The scan below adds one for every match.', 'A fresh counter per letter.', 'Reusing one counter would need a reset anyway.', 'A per-item counter.'),
      N(9, 'Scans the whole text again, position j.', 'Every position may hold this letter.', 'j runs from 0 to the end of s.', 'This rescan is what makes the brute force O(n · d).', 'Counting one value by a full scan.'),
      N(10, 'Adds one when s[j] is the letter being counted.', 'Each occurrence costs one more set of presses.', 'c grows by one on a match.', 'A regular expression count is shorter but hides the work.', 'Counting matches.'),
      N(12, 'Stores the finished count of letters[k].', 'The selection below needs every count.', 'push keeps counts in the same order as letters.', 'A Map from letter to count would also work.', 'Saving a computed count.'),
      N(14, 'Starts the total number of presses at 0.', 'Each letter adds its count times its press cost.', 'A plain number accumulator.', 'Nothing simpler sums the costs.', 'Summing costs over a loop.'),
      N(15, 'Hands out slots in order of cost, rank 0 first.', 'Ranks 0–8 are first positions on the nine keys (1 press), 9–17 second (2), 18–25 third (3).', 'rank runs once per distinct letter.', 'Sorting the counts once replaces this repeated selection.', 'Greedy assignment of the cheapest slot to the biggest demand.'),
      N(16, 'Starts the search for the most frequent unplaced letter at index 0.', 'top will end on the largest count still in play.', 'Placed letters hold -1, so any real count beats them.', 'Starting at -1 needs an extra check for "none yet".', 'Selection: finding a maximum.'),
      N(17, 'Compares every other letter with the current top, index k.', 'The biggest count left must get the cheapest slot left.', 'k runs from 1 to the last letter.', 'A heap would find the maximum in O(log d).', 'A linear scan for a maximum.'),
      N(18, 'Moves top to k when k has a larger count.', 'The larger count deserves the cheaper slot.', 'A strict > keeps the earlier letter on a tie; either choice gives the same total.', 'Using >= would pick the later letter, with the same total.', 'Updating the position of a maximum.'),
      N(20, 'Adds the presses for every use of the top letter.', 'Each of its counts[top] uses costs floor(rank / 9) + 1 presses.', 'Math.floor(rank / 9) is 0, 1 or 2 for the three slot levels.', 'A table of slot costs would also work.', 'Charging a letter for its slot.'),
      N(21, 'Marks the top letter as placed.', 'It must not be chosen again for a later rank.', 'Setting its count to -1 makes it lose every later comparison.', 'Removing it from the array would shift indices.', 'Retiring a selected item.'),
      N(23, 'Returns the total presses.', 'Every distinct letter has been given the cheapest slot left for its count.', 'total holds the sum of count × cost.', 'The layout itself is not needed for the answer.', 'The end of a greedy assignment.'),
    ],
    complexity: { time: 'O(n · d + d²)', space: 'O(d)', reason: 'Each of the d distinct letters is counted by a full scan of the n letters, and the selection scans the d counts d times. The lists hold d entries.' },
  },
  optimal: {
    name: 'Count once, sort the counts, charge by rank',
    idea: 'Count all 26 letters in one pass, sort the counts from largest to smallest, and charge the count at rank i the cost floor(i / 9) + 1: the nine most used letters go first on the keys.',
    watch: ['cnt', 'ch', 'total', 'i'],
    listing: `function solve({ s }) {
  const cnt = new Array(26).fill(0);
  for (const ch of s) {
    cnt[ch.charCodeAt(0) - 97]++;
  }
  cnt.sort((x, y) => y - x);
  let total = 0;
  for (let i = 0; i < 26; i++) {
    if (cnt[i] === 0) break;
    total += cnt[i] * (Math.floor(i / 9) + 1);
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Makes 26 counters, one per letter, all 0.', 'How often each letter is typed decides which slot it deserves.', 'Index 0 is a, index 25 is z.', 'A Map works for any alphabet but is slower for a fixed 26.', 'Counting over a small fixed alphabet.'),
      N(3, 'Reads the text one letter at a time, ch.', 'Every typed letter adds one to its counter.', 'for…of walks the characters of the string.', 'An index loop over s works the same.', 'A single counting pass.'),
      N(4, 'Adds one to the counter of ch.', 'Each occurrence of the letter costs presses once it has a slot.', 'charCodeAt(0) - 97 turns a…z into 0…25.', 'Looking letters up in a string with indexOf is slower.', 'Turning a letter into an array index.'),
      N(6, 'Sorts the counts from largest to smallest.', 'The most typed letters must take the cheapest slots.', 'The comparator y - x sorts numbers in decreasing order.', 'Counting sort over counts, or a heap, also work; 26 values make sort fine.', 'Greedy order: biggest demand first.'),
      N(7, 'Starts the total number of presses at 0.', 'Each letter adds its count times its press cost.', 'A plain number accumulator.', 'reduce would hide the loop the trace shows.', 'Summing costs over a loop.'),
      N(8, 'Walks the sorted counts by rank i.', 'Ranks 0–8 cost 1 press, 9–17 cost 2 and 18–25 cost 3.', 'i runs over the 26 counts.', 'A slot-cost table indexed by i does the same.', 'Assigning ranked slots.'),
      N(9, 'Stops at the first count of 0.', 'The counts are sorted, so every letter after this one is never typed.', 'break leaves the loop early.', 'Letting the loop run would only add zeros.', 'Cutting a sorted scan short.'),
      N(10, 'Adds the presses for the letter at rank i.', 'All its uses cost floor(i / 9) + 1 presses each.', 'Math.floor(i / 9) is 0, 1 or 2 for the three slot levels.', 'An if-chain on i < 9, i < 18 says the same at more length.', 'Charging a letter for its slot.'),
      N(12, 'Returns the total presses.', 'Giving the cheapest slots to the largest counts minimises the sum (exchange argument).', 'total holds the sum of count × cost.', 'The layout itself is not needed for the answer.', 'The end of a greedy assignment.'),
    ],
    complexity: { time: 'O(n + Σ log Σ)', space: 'O(Σ)', reason: 'One pass over the n letters, then a sort of the Σ = 26 counts; the memory is the 26 counters.' },
  },
  teaching: {
    statement: 'A phone keypad has nine keys. You choose which letters go on which key: every one of the 26 lowercase letters goes on exactly one key, and a key holds at most three letters. Typing the first letter on a key takes 1 press, the second 2 presses, the third 3 presses. Given a text s, choose the layout that makes typing s take the fewest presses, and return that number of presses.',
    inputFormat: 's: a word of lowercase letters a–z (the text to type).',
    outputFormat: 'One number: the smallest total number of key presses needed to type all of s.',
    intuition: 'There are nine 1-press slots, nine 2-press slots and eight 3-press slots. A letter typed many times should sit in a cheap slot. Sort the letters by how often they appear and fill the slots cheapest first; letters that never appear take whatever is left.',
    bruteForce: 'Count each distinct letter by rescanning the text and pick the most frequent unplaced letter again and again: O(n · d + d²) for d distinct letters.',
    optimal: 'One counting pass, a sort of the 26 counts, and a pass charging rank i the cost floor(i / 9) + 1: O(n + 26 log 26).',
    edgeCases: ['A single letter: it takes a 1-press slot, so the answer is 1.', 'Nine or fewer distinct letters: every letter gets a 1-press slot and the answer is the length of s.', 'Ten or more distinct letters: the tenth most frequent letter is the first to cost 2 presses.', 'Text length up to 100,000 in the original: rescanning per letter is still fine (26 scans) but per-position work must stay linear.'],
    mistakes: ['Charging by letter order (a, b, c …) instead of by frequency.', 'Using floor(i / 3) + 1, as if one key held the slots in a row; the nine keys each offer a 1-press slot first.', 'Sorting counts in increasing order, which gives the most used letters the dearest slots.'],
    hints: ['How many letters can be typed with a single press, whatever the layout?', 'If letter x is typed more often than letter y but sits in a dearer slot, what happens when you swap them?'],
    interview: 'Point out the slot structure (9 × 1, 9 × 2, 8 × 3) and the exchange argument: swapping a more frequent letter into a cheaper slot never costs more. Then the answer is a count, a sort of 26 numbers and one sum.',
  },
  examples: [
    { name: 'Single letter', raw: { s: 'q' }, why: 'The smallest input: one letter, one press.' },
    { name: 'Few distinct letters', raw: { s: 'bookkeeper' }, why: 'Six distinct letters all fit on 1-press slots, so the answer is the length, 10.' },
    { name: 'Twelve distinct letters', raw: { s: 'quickbrownfx' }, why: 'Nine letters take 1 press, the other three need 2: 9 + 6 = 15.' },
    { name: 'Frequent letters first', raw: { s: 'zzzzaabcdefghijk' }, why: 'z (4 uses) and a (2 uses) take 1-press slots, seven single letters take the rest, and three singles pay 2 presses: 4 + 2 + 7 + 6 = 19.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 16);
    const letters = rand() < 0.5 ? 'abcdef' : 'abcdefghijklmnopqrstuvwxyz';
    return { s: randWord(rand, len, letters) };
  },
});
