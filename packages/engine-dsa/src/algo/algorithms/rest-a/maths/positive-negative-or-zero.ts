import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const LIMIT = 1_000_000_000;

const header = solveNote(
  'returns "Positive", "Negative" or "Zero" depending on which side of zero N lies',
  'N, one whole number that may be negative',
  'A plain function is enough: the answer depends on one number and at most two tests.',
  'Sign checks before a square root, a division or a log; validating amounts and offsets.',
);

/** N, what the code has read from it so far, and the verdict once known. */
function picture(v: Vars, input: In, verdict: string): Viz {
  const shown = (name: string): string => (v[name] === undefined ? '—' : S(v[name]));
  return gridViz([[S(input.N), shown('text'), shown('ch'), shown('allZero'), verdict]], {
    rowLabels: ['value'],
    colLabels: ['N', 'text', 'ch', 'allZero', 'verdict'],
    tones: [['plain', v['text'] === undefined ? 'muted' : 'on', v['ch'] === undefined ? 'muted' : 'on', v['allZero'] === undefined ? 'muted' : 'on', verdict === '?' ? 'plain' : 'done']],
    depsLabel: 'the number and what the code has worked out about it',
  });
}

export const positiveNegativeOrZero = problem<In, string>({
  id: 'positive-negative-or-zero',
  title: 'Positive, Negative, or Zero',
  source: restCredit(1386, 'Positive, Negative, or Zero', [tufPage('positive-negative-or-zero', 'Positive, Negative, or Zero')]),
  family: 'math',
  catalogueIds: ['t1386'],
  fields: [{ name: 'N', label: 'Number N', hint: 'A whole number from -1000000000 to 1000000000.' }],
  limits: 'N from -1000000000 to 1000000000, the same as the original limit.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', -LIMIT, LIMIT);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: value }) {
    const words: string[] = ['Negative', 'Zero', 'Positive'];
    return words[Math.sign(value) + 1] ?? 'Zero';
  },
  format: (o) => o,
  pic: (v, input) => picture(v, input, '?'),
  brute: {
    name: 'Read the written number',
    idea: 'Write N out as text, the way a person would read it. A leading minus sign means negative; otherwise, if every digit is 0 the number is zero, and anything else is positive. It works, but it reads characters to answer a question that one comparison settles.',
    watch: ['text', 'allZero', 'ch'],
    pic: (v, input, line) => picture(v, input, line === 4 ? 'Negative' : line === 13 ? 'Zero' : line === 15 ? 'Positive' : '?'),
    listing: `function solve({ N }) {
  const text = String(N);
  if (text[0] === '-') {
    return 'Negative';
  }
  let allZero = true;
  for (const ch of text) {
    if (ch !== '0') {
      allZero = false;
    }
  }
  if (allZero) {
    return 'Zero';
  }
  return 'Positive';
}`,
    notes: [
      header,
      N(2, 'Turns N into its written form, such as "-42" or "305".', 'This approach answers by looking at the characters, as a person reading the number would.', 'String(N) writes the digits with a leading minus sign only for negative values.', 'Comparing N with 0 directly skips the text entirely; that is the optimal approach.', 'Problems that ask about the digits or symbols of a number rather than its size.'),
      N(3, 'Checks whether the first character is a minus sign.', 'Only negative numbers are written with a leading minus, so this one test finds all of them.', 'text[0] is the first character of the string; for 0 it is the digit 0.', 'Checking text.startsWith(\'-\') would read the same and do the same work.', 'Reading a sign from text input before converting it to a number.'),
      N(4, 'Returns "Negative" because N was written with a minus sign.', 'A minus sign means the value lies below zero, so no digit needs to be read.', 'The exact word with a capital N, nothing before or after it.', 'Carrying on to read the digits would waste work once the sign is known.', 'Returning early as soon as the answer is certain.'),
      N(6, 'Starts by assuming every digit seen so far is a zero.', 'The only non-negative number whose digits are all 0 is zero itself.', 'allZero begins true and flips to false at the first digit that is not 0.', 'Counting the zero digits and comparing with the length would also work.', 'The "assume true until a counter-example" pattern for an all-of check.'),
      N(7, 'Visits each character of the written number in turn.', 'Every digit has to be looked at before we can say they are all zero.', 'for...of over a string hands over one character at a time, left to right.', 'A classic index loop over text.length does the same with more noise.', 'Scanning a short string character by character.'),
      N(8, 'Checks whether the current character is something other than 0.', 'One non-zero digit is enough to prove the number is not zero.', 'Compares the character with the text "0", not the number 0.', 'Breaking out of the loop here would save steps but hide the full scan.', 'Looking for a counter-example while scanning.'),
      N(9, 'Records that a non-zero digit was found.', 'From now on the number cannot be zero, so the flag must say so.', 'allZero becomes false and never turns back to true.', 'Returning "Positive" right here would also be correct for this input.', 'Flipping a flag on the first counter-example.'),
      N(12, 'Checks whether the scan found only zeros.', 'With no minus sign and only zero digits, the number is exactly 0.', 'allZero is still true only if no character other than 0 was seen.', 'Testing text === \'0\' would be shorter but hides the general idea.', 'Reading off the result of an all-of scan.'),
      N(13, 'Returns "Zero" because no digit was other than 0.', 'Zero is neither positive nor negative; the task gives it its own word.', 'The exact word with a capital Z, nothing before or after it.', 'Folding zero into "Positive" is the most common wrong answer here.', 'Handling the boundary value separately.'),
      N(15, 'Returns "Positive" for every remaining number.', 'No minus sign and at least one non-zero digit means a value above zero.', 'Reached only after both earlier tests were false.', 'An extra explicit check here would never be false, so it is left out.', 'The fall-through answer after the special cases.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'd is the number of characters in N (at most 11 here): each is read once and the text copy holds them all.' },
  },
  optimal: {
    name: 'Compare with zero twice',
    idea: 'Compare N with 0. If it is larger the answer is Positive; if it is smaller the answer is Negative; if neither holds it must be 0 itself. Two comparisons answer every case, with no text and no loop.',
    watch: [],
    pic: (v, input, line) => picture(v, input, line === 3 ? 'Positive' : line === 6 ? 'Negative' : line === 8 ? 'Zero' : '?'),
    listing: `function solve({ N }) {
  if (N > 0) {
    return 'Positive';
  }
  if (N < 0) {
    return 'Negative';
  }
  return 'Zero';
}`,
    notes: [
      header,
      N(2, 'Checks whether N is greater than zero.', 'Greater than zero is exactly what positive means, so this test finds every positive N.', 'One comparison; zero fails it because 0 > 0 is false.', 'Using >= here would wrongly call zero positive.', 'Any decision that splits values around a threshold.'),
      N(3, 'Returns "Positive" for N above zero.', 'The task wants that exact word for values greater than zero.', 'Capital P, no spaces or extra text around the word.', 'Printing inside solve would mix the logic with input and output.', 'Returning as soon as the answer is known.'),
      N(5, 'Checks whether N is less than zero.', 'Values below zero are negative; positive ones were already handled above.', 'Reached only for N <= 0, so this test separates negatives from zero.', 'An else-if chain says the same thing; separate ifs read just as well here.', 'The second branch of a three-way split.'),
      N(6, 'Returns "Negative" for N below zero.', 'The task wants that exact word for values less than zero.', 'Capital N, no spaces or extra text around the word.', 'Math.sign could pick the word from a table, at the cost of plainness.', 'Returning early once a branch matches.'),
      N(8, 'Returns "Zero" when N is neither above nor below zero.', 'A whole number that is not greater and not less than 0 can only be 0.', 'Reached only after both comparisons were false.', 'A third test (N === 0) would always be true here, so it is not written.', 'The leftover case of a three-way split.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most two comparisons, whatever the size of N, and nothing is stored.' },
  },
  teaching: {
    statement: 'You get one whole number N. Say which side of zero it is on: above zero, below zero, or exactly zero.',
    inputFormat: 'N: one whole number from -1000000000 to 1000000000.',
    outputFormat: 'One word, exactly as written: Positive, Negative or Zero.',
    intuition: 'There are only three possible answers, and two comparisons with 0 separate them: bigger, smaller, or neither.',
    bruteForce: 'Write N as text: a leading minus means Negative, all-zero digits mean Zero, anything else is Positive. O(number of digits).',
    optimal: 'Test N > 0, then N < 0, and answer Zero when both fail: O(1) time and memory.',
    edgeCases: ['N = 0 is neither positive nor negative and gets its own word.', 'The ends of the range, -1000000000 and 1000000000, still fit easily in a normal number.', 'N = 1 and N = -1, the values closest to zero on each side.'],
    mistakes: ['Writing N >= 0 for the positive test, which calls zero Positive.', 'Printing "positive" in lower case or with extra spaces when an exact match is checked.', 'Forgetting the zero case entirely and answering only Positive or Negative.'],
    hints: ['How many different answers are there, and how many comparisons do you need to tell three cases apart?', 'Which value fails both "greater than 0" and "less than 0"?'],
    interview: 'A warm-up: write the three-way branch cleanly, mention that zero is its own case, and note that Math.sign gives -1, 0 or 1 if you prefer a table lookup.',
  },
  examples: [
    { name: 'A positive number', raw: { N: '305' }, why: 'No minus sign and non-zero digits: the answer is Positive.' },
    { name: 'A negative number', raw: { N: '-58' }, why: 'The minus sign settles it in the text approach; N < 0 in the comparison approach.' },
    { name: 'Exactly zero', raw: { N: '0' }, why: 'Zero fails both comparisons and gets the word Zero.' },
    { name: 'Lowest allowed value', raw: { N: '-1000000000' }, why: 'The edge of the range: still one comparison, still Negative.' },
    { name: 'Highest allowed value', raw: { N: '1000000000' }, why: 'Many zero digits but a leading 1, so the text scan must not stop early: Positive.' },
  ],
  generate(rand) {
    const pick = randInt(rand, 0, 3);
    if (pick === 0) return { N: '0' };
    if (pick === 1) return { N: S(randInt(rand, -20, 20)) };
    return { N: S(randInt(rand, -LIMIT, LIMIT)) };
  },
});
