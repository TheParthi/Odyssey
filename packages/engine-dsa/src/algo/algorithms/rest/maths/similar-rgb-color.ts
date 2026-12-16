import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly color: string;
}

const header = solveNote(
  'returns the shorthand colour (#xyz written as #xxyyzz) closest to the given colour',
  'color',
  'A plain function: each of the three channels is handled on its own.',
  'Snapping a value to the nearest point of a coarse grid, as a palette reducer does.',
);

const HEX = '0123456789abcdef';

export const similarRgbColor = problem<In, string>({
  id: 'similar-rgb-color',
  title: 'Similar RGB Color',
  source: restCredit(606, 'Similar RGB Color', [
    page('TakeUForward practice page: "Similar RGB Color"', 'https://takeuforward.org/practice/dsa/similar-rgb-color'),
    doocs(800, 'Similar RGB Color'),
    leetcode('similar-rgb-color', 800, 'Similar RGB Color'),
  ]),
  family: 'math',
  catalogueIds: ['t0606'],
  fields: [{ name: 'color', label: 'Colour', hint: 'A # followed by six hex digits (0-9, a-f), for example #3c9e01.' }],
  limits: 'Exactly "#" plus six lowercase hex digits (upper case is accepted and lowered). Same as the original.',
  parse(raw): Parsed<In> {
    const text = (raw['color'] ?? '').trim().toLowerCase();
    if (text === '') return err('color', 'Enter a colour such as #3c9e01.');
    if (!/^#[0-9a-f]{6}$/.test(text)) return err('color', `"${text}" is not a # followed by six hex digits (0-9, a-f).`);
    return { ok: true, input: { color: text } };
  },
  oracle({ color }) {
    const parts = [1, 3, 5].map((p) => parseInt(color.slice(p, p + 2), 16));
    let best = '';
    let bestScore = -Infinity;
    for (let a = 0; a < 16; a++) {
      for (let b = 0; b < 16; b++) {
        for (let c = 0; c < 16; c++) {
          const score = -[a, b, c].reduce((sum, d, j) => sum + (d * 17 - (parts[j] ?? 0)) ** 2, 0);
          if (score > bestScore) {
            bestScore = score;
            best = `#${HEX.charAt(a).repeat(2)}${HEX.charAt(b).repeat(2)}${HEX.charAt(c).repeat(2)}`;
          }
        }
      }
    }
    return best;
  },
  format: (o) => o,
  pic(v, input) {
    const p = typeof v['p'] === 'number' && v['p'] < 7 ? v['p'] : -1;
    const rows = [{ label: 'color', text: input.color, hot: p > 0 ? [p, p + 1] : [], done: p > 0 ? Array.from({ length: p }, (_, j) => j) : [] }];
    if (typeof v['out'] === 'string') rows.push({ label: 'out', text: v['out'], hot: [], done: [] });
    return textViz(rows, 'the colour and the shorthand built so far');
  },
  brute: {
    name: 'Try all 16 shorthand values per channel',
    idea: 'The closeness score is a sum over the three channels, so each channel can be chosen alone. For each channel, try all 16 doubled digits 00, 11, …, ff and keep the one with the smallest squared distance.',
    watch: ['p', 'value', 'd', 'gap', 'bestGap', 'bestDigit', 'out'],
    listing: `function solve({ color }) {
  const hex = '0123456789abcdef';
  let out = '#';
  let value = 0;
  let bestDigit = 0;
  let bestGap = 0;
  let gap = 0;
  for (let p = 1; p < 7; p += 2) {
    value = parseInt(color.slice(p, p + 2), 16);
    bestDigit = 0;
    bestGap = 65536;
    for (let d = 0; d < 16; d++) {
      gap = (value - d * 17) * (value - d * 17);
      if (gap < bestGap) {
        bestGap = gap;
        bestDigit = d;
      }
    }
    out += hex[bestDigit] + hex[bestDigit];
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists the 16 hex digits in order.', 'A digit d is written as hex[d] when the answer is built.', 'Index 10 is a, 15 is f.', 'd.toString(16) would do the same per call.', 'Turning numbers back into hex text.'),
      N(3, 'Starts the answer with the # sign.', 'Every colour in the answer format begins with #.', 'Two digits are appended per channel.', 'Collecting the parts in an array and joining also works.', 'Building a result string piece by piece.'),
      N(4, 'Declares value, the current channel as a number 0-255.', 'Distances are measured on numbers, not on text.', 'It is set from two hex characters each pass.', 'Declaring it inside the loop would hide it between passes.', 'Loop variables shown in a trace.'),
      N(5, 'Declares bestDigit, the closest shorthand digit so far.', 'The winning digit is written twice into the answer.', 'Reset to 0 for each channel.', 'Storing the value d * 17 instead would need converting back.', 'Remembering the argmin of a search.'),
      N(6, 'Declares bestGap, the smallest squared distance so far.', 'A candidate wins only if it is strictly closer.', 'Reset to a large number for each channel.', 'Using Infinity is equivalent; 65536 is above any real gap (at most 255²).', 'The running minimum of a search.'),
      N(7, 'Declares gap, the squared distance of the candidate being tried.', 'Keeping it in a variable shows it in each step.', 'Recomputed for every candidate digit.', 'Absolute difference ranks candidates the same way as the square.', 'Scoring a candidate before comparing.'),
      N(8, 'Visits the red, green and blue channels.', 'Each channel is two characters at positions 1, 3 and 5.', 'p starts at 1 and steps by 2.', 'Splitting the string into three parts first works too.', 'Walking fixed-width fields in a string.'),
      N(9, 'Reads the channel as a number from its two hex characters.', 'The distance needs the numeric value, 0 to 255.', 'parseInt with base 16 converts "9e" to 158.', 'Number("0x" + text) also works.', 'Decoding hex text.'),
      N(10, 'Resets the best digit for this channel.', 'Each channel picks its own digit.', 'Starts from 0, the first candidate.', 'Forgetting the reset could carry an old winner over.', 'Restarting a search per group.'),
      N(11, 'Resets the best distance above any possible gap.', 'The first candidate must always win the first comparison.', 'Larger than 255², the biggest real squared gap.', 'Infinity would also work but prints poorly.', 'Seeding a minimum search with a sentinel.'),
      N(12, 'Tries each of the 16 shorthand digits d.', 'Shorthand channels are dd in hex, worth d * 17.', 'd runs from 0 (00) to 15 (ff).', 'A direct formula avoids the loop; that is the optimal approach.', 'Exhaustive search over a small set.'),
      N(13, 'Measures the squared distance from value to d * 17.', 'The closeness score subtracts exactly this square per channel.', '0x11 = 17, so the shorthand value of digit d is 17d.', 'Math.abs would rank the same; the square matches the stated score.', 'Scoring a candidate by squared error.'),
      N(14, 'Checks whether this digit is closer than the best so far.', 'Only a strictly smaller gap improves the answer.', 'A single comparison with bestGap.', 'Ties cannot happen here, so < and <= agree.', 'Updating a running minimum.'),
      N(15, 'Records the new smallest gap.', 'Later candidates must beat this one.', 'A plain assignment.', 'Math.min would need a separate digit update.', 'Keeping the best score.'),
      N(16, 'Records the digit that gave it.', 'The answer needs the digit, not the distance.', 'A plain assignment of d.', 'Tracking only the gap would lose which digit won.', 'Keeping the argmin alongside the min.'),
      N(19, 'Appends the winning digit twice.', 'A shorthand channel writes its digit two times.', 'hex[bestDigit] gives the character.', 'repeat(2) does the same.', 'Writing a decoded choice back as text.'),
      N(21, 'Returns the closest shorthand colour.', 'All three channels have been chosen.', 'out is # plus six characters.', 'Returning the three digits only would not match the expected format.', 'The end of a per-field search.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Always 3 channels times 16 candidates, 48 distance checks, whatever the colour; only a few numbers and a 7-character string are kept.' },
  },
  optimal: {
    name: 'Round each channel to the nearest multiple of 17',
    idea: 'Shorthand channel values are exactly the multiples of 17 from 0 to 255. The closest multiple of 17 to a value is found by dividing by 17 and rounding; that quotient is the digit to write twice. A tie would need value / 17 to end in .5, which never happens for a whole number value.',
    watch: ['p', 'value', 'd', 'out'],
    listing: `function solve({ color }) {
  const hex = '0123456789abcdef';
  let out = '#';
  let value = 0;
  let d = 0;
  for (let p = 1; p < 7; p += 2) {
    value = parseInt(color.slice(p, p + 2), 16);
    d = Math.round(value / 17);
    out += hex[d] + hex[d];
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Lists the 16 hex digits in order.', 'The chosen digit is turned back into a character with it.', 'hex[d] is the character for d.', 'd.toString(16) is an alternative.', 'Encoding numbers as hex text.'),
      N(3, 'Starts the answer with #.', 'The output format begins with the # sign.', 'Each channel then appends two characters.', 'Joining an array of parts is equivalent.', 'Building a result string.'),
      N(4, 'Declares value, the current channel 0-255.', 'The rounding works on the number.', 'Set from two hex characters each pass.', 'A const inside the loop would hide it from the trace.', 'Loop variables visible in every step.'),
      N(5, 'Declares d, the chosen shorthand digit.', 'It is written twice into the answer.', 'Set by rounding each pass.', 'Computing it inline twice would repeat the division.', 'Holding a computed choice.'),
      N(6, 'Visits the three channels at positions 1, 3 and 5.', 'Each channel is chosen independently of the others.', 'p steps by 2 over the string.', 'Three explicit lines would also work but repeat code.', 'Walking fixed-width fields.'),
      N(7, 'Reads the channel value from its two hex characters.', 'The distance is between numbers.', 'parseInt with base 16.', 'A lookup table of 256 entries is overkill.', 'Decoding hex text.'),
      N(8, 'Rounds value / 17 to the nearest whole digit.', 'The nearest multiple of 17 is 17 times the rounded quotient.', 'Math.round; a .5 tie cannot occur because 2 * value is even and 17 times an odd number is odd.', 'Integer form: Math.floor((value + 8) / 17) gives the same digit.', 'Snapping to a uniform grid.'),
      N(9, 'Appends the digit twice.', 'A shorthand channel is its digit doubled.', 'hex[d] is the character.', 'repeat(2) is equivalent.', 'Writing the chosen value back.'),
      N(11, 'Returns the closest shorthand colour.', 'Every channel has its nearest shorthand value.', 'out holds # and six characters.', 'Uppercase output would not match the expected lowercase format.', 'Finishing a per-field computation.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Exactly three channels, one division and rounding each; a fixed-size string is built.' },
  },
  teaching: {
    statement: 'A colour is written #rrggbb with two hex digits per channel. A shorthand colour is one whose channels each repeat a digit, like #33aa00, which can be written #3a0. The closeness of two colours is minus the sum of the squared differences of their three channel values. Given a colour, return the shorthand colour (in full six-digit form) that is closest to it.',
    inputFormat: 'color: a string of "#" followed by six hex digits 0-9 and a-f.',
    outputFormat: 'A string "#" plus six lowercase hex digits, each channel a doubled digit, for example "#449900".',
    intuition: 'The score is a sum over channels, so each channel can be fixed on its own. Doubled digits dd are worth 17 × d, so the best choice is the multiple of 17 closest to the channel value.',
    bruteForce: 'For every channel, try the 16 doubled digits and keep the one with the smallest squared distance (or, even more naively, try all 4,096 shorthand colours).',
    optimal: 'Per channel, digit = round(value / 17); write it twice. Constant time.',
    edgeCases: ['A colour that is already shorthand, such as #ffffff, maps to itself.', 'Values on either side of a midpoint, like 0x7f (127 → 77) and 0x80 (128 → 88), round in different directions.', 'Black #000000 stays black.'],
    mistakes: ['Rounding each hex digit separately instead of the two-digit value.', 'Forgetting that dd is 17d, not 16d or 11d.', 'Returning uppercase digits or dropping the #.'],
    hints: ['Can the three channels be chosen independently?', 'What is the numeric value of hex "aa", "bb", ...? What do they have in common?'],
    interview: 'Point out that the objective separates by channel, then that the candidates are the multiples of 17. Mention that ties are impossible, so the answer is unique.',
  },
  examples: [
    { name: 'Mixed channels', raw: { color: '#3c9e01' }, why: '0x3c = 60 rounds to 4 (68), 0x9e = 158 to 9 (153), 0x01 = 1 to 0, giving #449900.' },
    { name: 'Either side of a midpoint', raw: { color: '#7f8081' }, why: '127 goes down to 77 while 128 and 129 go up to 88: the rounding boundary falls between them.' },
    { name: 'Already shorthand', raw: { color: '#ffffff' }, why: 'White is its own closest shorthand colour.' },
  ],
  generate(rand) {
    let c = '#';
    for (let i = 0; i < 6; i++) c += HEX.charAt(randInt(rand, 0, 15));
    return { color: c };
  },
});
