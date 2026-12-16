import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 16;

const header = solveNote(
  'writes the whole knockout bracket as one nested string, strongest against weakest in every round',
  'n',
  'A plain function; the rounds are a simple loop, so no class is needed.',
  'Seeding a knockout tournament so the top seeds meet as late as possible.',
);

const strs = (x: unknown): string[] => (Array.isArray(x) ? x.map((y) => String(y)) : []);

export const outputContestMatches = problem<In, string>({
  id: 'output-contest-matches',
  title: 'Output Contest Matches',
  source: restCredit(594, 'Output Contest Matches', [
    page('TakeUForward practice page: "Output Contest Matches"', 'https://takeuforward.org/practice/dsa/output-contest-matches'),
    doocs(544, 'Output Contest Matches'),
    leetcode('output-contest-matches', 544, 'Output Contest Matches'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0594'],
  fields: [{ name: 'n', label: 'Teams n', hint: 'A power of two: 2, 4, 8 or 16. Team 1 is the strongest, team n the weakest.' }],
  limits: 'n is 2, 4, 8 or 16. (The original allows n = 2^x for x up to 12; sixteen teams keep the string short enough to read.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    if ((n.input & (n.input - 1)) !== 0) return err('n', `n must be a power of two (2, 4, 8 or 16); ${S(n.input)} is not.`);
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const bracket = (size: number): string => {
      if (size === 1) return '1';
      const inner = bracket(size / 2);
      return inner.replace(/\d+/g, (d) => `(${d},${S(size + 1 - Number(d))})`);
    };
    return bracket(n);
  },
  format: (o) => o,
  pic(v, input) {
    const teams = strs(v['teams']);
    const rows = [teams.length > 0 ? teams : Array.from({ length: input.n }, () => '')];
    const labels = ['teams'];
    if (Array.isArray(v['next'])) {
      rows.push(strs(v['next']));
      labels.push('next round');
    }
    const width = Math.max(1, ...rows.map((r) => r.length));
    const cells = rows.map((r) => Array.from({ length: width }, (_, j) => r[j] ?? ''));
    const size = typeof v['size'] === 'number' ? v['size'] : null;
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const tones = cells.map((r, ri) =>
      r.map((_, j) => (ri === 0 && size !== null && j >= size ? ('muted' as const) : ri === 0 && i !== null && size !== null && (j === i || j === size - 1 - i) ? ('on' as const) : ('plain' as const))),
    );
    return gridViz(cells, { rowLabels: labels, tones, current: i !== null && i < width ? [0, i] : null });
  },
  brute: {
    name: 'Build a new list every round',
    idea: 'Write the teams as strings. In each round, repeatedly take the first (strongest) and last (weakest) entries of the list, join them into "(a,b)" and add that to a new list. The new list is the next round; stop when one string is left.',
    watch: ['t', 'teams', 'next', 'strong', 'weak'],
    listing: `function solve({ n }) {
  let teams = [];
  let next = [];
  let strong = '';
  let weak = '';
  for (let t = 1; t <= n; t++) {
    teams.push(String(t));
  }
  while (teams.length > 1) {
    next = [];
    while (teams.length > 0) {
      strong = teams.shift();
      weak = teams.pop();
      next.push('(' + strong + ',' + weak + ')');
    }
    teams = next;
  }
  return teams[0];
}`,
    notes: [
      header,
      N(2, 'Starts the list of entries in the current round, teams.', 'Each entry is a team number or an already-written match.', 'An array of strings, filled next.', 'Numbers alone cannot hold the nested matches of later rounds.', 'Simulating rounds of a tournament.'),
      N(3, 'Starts next, the list for the following round.', 'Winners of this round\'s matches are written here in order.', 'An empty array, replaced at the start of every round.', 'Declared here so it exists before the loop shows it.', 'Double-buffering two generations of a simulation.'),
      N(4, 'Prepares strong, the entry taken from the front.', 'The front of the list is always the strongest entry left.', 'An empty string until the first match is formed.', 'Declaring it once avoids a new name on every pass.', 'Holding one side of a pairing.'),
      N(5, 'Prepares weak, the entry taken from the back.', 'The back of the list is always the weakest entry left.', 'An empty string until the first match is formed.', 'Declaring it once avoids a new name on every pass.', 'Holding the other side of a pairing.'),
      N(6, 'Visits every team number t from 1 to n.', 'Round one lists all teams in strength order.', 't runs upward, so the strongest team comes first.', 'Array.from with a mapper does the same on one line.', 'Setting up the first round.'),
      N(7, 'Adds team t to the list as text.', 'Matches are built by joining text, so every entry is a string.', 'String(t) turns the number into text.', 'Keeping numbers would need a conversion at every join.', 'Preparing the entries of a bracket.'),
      N(9, 'Plays rounds while more than one entry remains.', 'One entry left is the final, which is the answer.', 'Each round halves the list, since n is a power of two.', 'Counting rounds as log2(n) gives the same loop.', 'Repeating a halving step until one item is left.'),
      N(10, 'Starts an empty list for this round\'s matches.', 'The new round is built from scratch.', 'A fresh array each round.', 'Reusing the old array in place is the optimal version.', 'Starting a new generation.'),
      N(11, 'Keeps pairing while entries remain in this round.', 'Every entry plays exactly one match.', 'Each pass removes two entries, so the list empties.', 'An index loop over the first half avoids moving the array.', 'Draining a list from both ends.'),
      N(12, 'Takes the strongest entry from the front.', 'The strongest left must face the weakest left.', 'shift removes and returns the first element.', 'shift moves every other element, which is why this version is slower.', 'Taking from the front of a list.'),
      N(13, 'Takes the weakest entry from the back.', 'It is the opponent of strong in this round.', 'pop removes and returns the last element.', 'Reading by index would leave the list unchanged.', 'Taking from the back of a list.'),
      N(14, 'Writes the match "(strong,weak)" into the next round.', 'The match string stands for its winner in the next round.', 'Plain string joining with brackets and a comma, no spaces.', 'A template string gives the same text.', 'Building a nested bracket.'),
      N(16, 'Makes the next round the current one.', 'The matches just written now play each other.', 'teams points at the new list.', 'Copying the list is unnecessary; the old one is empty.', 'Advancing a simulation by one generation.'),
      N(18, 'Returns the single remaining entry: the final.', 'It contains every earlier match nested inside it.', 'teams[0] is the only string left.', 'Joining the list would also work with one entry.', 'The end of a round-by-round simulation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n log n)', reason: 'shift moves every remaining entry, so the first round alone costs about n²/4 moves; later rounds are smaller. The strings themselves total O(n log n) characters across the two lists.' },
  },
  optimal: {
    name: 'Pair in place, halving the list',
    idea: 'Keep one array and a size. In each round, entry i of the first half becomes "(entry i, entry size-1-i)", overwriting itself; then size halves. No new lists and no shifting, so each round costs only the joins.',
    watch: ['t', 'size', 'i', 'teams'],
    listing: `function solve({ n }) {
  const teams = [];
  let size = n;
  let i = 0;
  for (let t = 1; t <= n; t++) {
    teams.push(String(t));
  }
  while (size > 1) {
    for (i = 0; i < size / 2; i++) {
      teams[i] = '(' + teams[i] + ',' + teams[size - 1 - i] + ')';
    }
    size = size / 2;
  }
  return teams[0];
}`,
    notes: [
      header,
      N(2, 'Makes the one list of entries, teams.', 'Every round is written into the front of this same array.', 'An array of strings, filled next.', 'A second array per round is what the brute force pays for.', 'In-place simulation.'),
      N(3, 'Sets size, how many entries take part in this round.', 'Only the first size entries are live; the rest are leftovers.', 'It starts at n and halves each round.', 'Slicing the array instead would allocate a copy every round.', 'Shrinking a live prefix of an array.'),
      N(4, 'Prepares the pairing index i.', 'i walks the first half of the live entries.', 'Declared once so the loop can reuse it every round.', 'A let inside the for header works the same.', 'A reusable loop index.'),
      N(5, 'Visits every team number t from 1 to n.', 'Round one lists all teams in strength order.', 't runs upward, so the strongest team comes first.', 'Array.from with a mapper does the same on one line.', 'Setting up the first round.'),
      N(6, 'Adds team t to the list as text.', 'Matches are built by joining text, so every entry is a string.', 'String(t) turns the number into text.', 'Keeping numbers would need a conversion at every join.', 'Preparing the entries of a bracket.'),
      N(8, 'Plays rounds while more than one entry is live.', 'When size is 1, teams[0] is the final.', 'size halves each round: log2(n) rounds.', 'A for loop over the round number works the same.', 'Repeating a halving step.'),
      N(9, 'Walks i over the first half of the live entries.', 'Entry i pairs with its mirror size - 1 - i; each match is formed once.', 'i runs from 0 up to size / 2 - 1.', 'Running i over the whole list would pair everyone twice.', 'Mirror pairing from both ends.'),
      N(10, 'Writes the match of entry i and its mirror into slot i.', 'Slot i becomes the next round\'s entry i, keeping strength order.', 'Reads both entries before writing, so overwriting slot i is safe; the mirror lies in the second half, never written this round.', 'Writing into a new array is the brute-force version.', 'Overwriting in place when the source is read first.'),
      N(12, 'Halves the number of live entries.', 'The winners of this round are the first size / 2 slots.', 'size is a power of two, so the halving is exact.', 'A right shift by one does the same.', 'Moving to the next round.'),
      N(14, 'Returns the final match string.', 'It nests every earlier match.', 'teams[0] is the only live entry.', 'Returning teams would print leftovers from earlier rounds.', 'The end of an in-place simulation.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the log n rounds joins half the live entries; the work is dominated by copying the strings, about n log n characters in all. One array of n entries is kept.' },
  },
  teaching: {
    statement: 'Teams 1 to n are ranked by strength, 1 the strongest, and n is a power of two. In every round the strongest remaining entry plays the weakest, the second strongest plays the second weakest, and so on; each match is written "(a,b)" and moves on in place of its winner. Return the string of the final match, which nests every match played.',
    inputFormat: 'n: the number of teams, a power of two.',
    outputFormat: 'One string: the final match, with every earlier match nested inside brackets, entries separated by a comma and no spaces.',
    intuition: 'Treat each written match as a single entry of the next round, still in strength order (the match holding the stronger seeds is stronger). Then every round is the same step: pair the ends of the list moving inward.',
    bruteForce: 'Build a new list each round by taking the first and last entries again and again: O(n²) because removing from the front shifts the list.',
    optimal: 'Overwrite the first half in place: slot i becomes "(slot i, slot size-1-i)", then halve size: O(n log n) time for the string joins, O(n) array.',
    edgeCases: ['n = 2 → a single match, "(1,2)".', 'Team numbers with two digits (n = 16) must be written in full, not digit by digit.', 'n that is not a power of two cannot be paired evenly in every round.'],
    mistakes: ['Pairing neighbours (1 with 2) instead of the two ends (1 with n).', 'Writing into slot i before reading slot size-1-i when they could overlap (they cannot here, but the order matters).', 'Adding spaces after the comma, which changes the expected string.'],
    hints: ['After round one, can a match string be treated like one team of the next round?', 'Where in the list does the strongest remaining entry sit after each round?'],
    interview: 'Confirm the output format (brackets, comma, no spaces). The simulation is the whole problem; show the in-place halving and mention that the recursion "replace each seed t by (t, size+1-t)" builds the same string.',
  },
  examples: [
    { name: 'Eight teams', raw: { n: '8' }, why: 'Three rounds: the nesting shows the strongest and weakest seeds paired at every level.' },
    { name: 'Two teams', raw: { n: '2' }, why: 'The smallest bracket: one match and no later rounds.' },
    { name: 'Sixteen teams', raw: { n: '16' }, why: 'Two-digit team numbers and four rounds of nesting.' },
    { name: 'Four teams', raw: { n: '4' }, why: 'Two rounds: (1,4) and (2,3) meet in the final.' },
  ],
  generate(rand) {
    return { n: S(2 ** randInt(rand, 1, 4)) };
  },
});
