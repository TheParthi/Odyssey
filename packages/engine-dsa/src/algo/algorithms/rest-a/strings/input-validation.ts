import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly text: string;
}

const header = solveNote(
  'decides whether the typed text is a whole number from -100 to 100 and returns "Valid" or "Invalid"',
  'text, the raw line the user typed',
  'A plain function that returns early as soon as a rule fails keeps every rule visible.',
  'Checking user input before using it: forms, command-line arguments, config values.',
);

const show = (s: string): string => s.replace(/ /g, '·');

function parseText(raw: string | undefined, field: string): Parsed<string> {
  const s = (raw ?? '').replace(/[\r\n]+$/, '');
  if (s.length === 0) return err(field, 'Type something to check, such as 42, -7, abc or 12x (spaces alone are allowed too, but not nothing).');
  if (s.length > 12) return err(field, `The text is ${S(s.length)} characters long; keep it to 12 or fewer.`);
  if (/[^\x20-\x7e]/.test(s)) return err(field, 'Use one line of plain keyboard characters (letters, digits, symbols, spaces).');
  return { ok: true, input: s };
}

export const inputValidation = problem<In, string>({
  id: 'input-validation',
  title: 'Input Validation',
  source: restCredit(1162, 'Input Validation', [tufPage('input-4', 'Input Validation')]),
  family: 'string',
  catalogueIds: ['t1162'],
  fields: [{ name: 'text', label: 'Typed input', hint: 'Any one line of up to 12 characters: a number like -100 or +7, or text like abc, 4.5 or 12x.' }],
  limits: 'One line of 1–12 plain keyboard characters. It counts as valid when, after dropping the spaces around it, it is an optional + or - sign followed by digits only, with a value from -100 to 100 (the original range).',
  parse(raw): Parsed<In> {
    const t = parseText(raw['text'], 'text');
    if (!t.ok) return t;
    return { ok: true, input: { text: t.input } };
  },
  oracle({ text }) {
    const core = text.trim();
    const body = core.startsWith('+') || core.startsWith('-') ? core.slice(1) : core;
    const allDigits = body.length > 0 && [...body].every((c) => '0123456789'.includes(c));
    if (!allDigits) return 'Invalid';
    const size = Number(body);
    return size <= 100 ? 'Valid' : 'Invalid';
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const lo = typeof v['lo'] === 'number' ? v['lo'] : 0;
    const hi = typeof v['hi'] === 'number' ? v['hi'] : input.text.length - 1;
    const off = Array.from({ length: input.text.length }, (_, k) => k).filter((k) => k < lo || k > hi);
    return textViz([
      { label: 'typed', text: show(input.text), hot: i === null || i >= input.text.length ? [] : [i], off },
      { label: 'trimmed', text: typeof v['t'] === 'string' ? show(v['t']) : '' },
      { label: 'value', text: typeof v['value'] === 'number' ? S(v['value']) : '' },
    ]);
  },
  brute: {
    name: 'Check every character by hand',
    idea: 'Move two markers inward past the spaces at both ends, allow one sign, then demand that every remaining character is a digit while building the value. Reject at the first bad character, and finally check the range.',
    watch: ['lo', 'hi', 'i', 'sign', 'value', 'code'],
    listing: `function solve({ text }) {
  let lo = 0;
  let hi = text.length - 1;
  while (lo <= hi && text[lo] === ' ') {
    lo++;
  }
  while (hi >= lo && text[hi] === ' ') {
    hi--;
  }
  let i = lo;
  let sign = 1;
  if (i <= hi && (text[i] === '-' || text[i] === '+')) {
    sign = text[i] === '-' ? -1 : 1;
    i++;
  }
  if (i > hi) {
    return 'Invalid';
  }
  let value = 0;
  while (i <= hi) {
    const code = text.charCodeAt(i);
    if (code < 48 || code > 57) {
      return 'Invalid';
    }
    value = value * 10 + (code - 48);
    i++;
  }
  value = sign * value;
  if (value < -100 || value > 100) {
    return 'Invalid';
  }
  return 'Valid';
}`,
    notes: [
      header,
      N(2, 'Puts the left marker lo at the first character.', 'Spaces at the start are not part of the value and will be skipped.', 'lo is an index that only moves right.', 'Calling trim() would copy the text; two markers copy nothing.', 'Trimming text in place with two indices.'),
      N(3, 'Puts the right marker hi at the last character.', 'Spaces at the end are not part of the value either.', 'hi is an index that only moves left.', 'Scanning to the end and remembering the last non-space works too.', 'Trimming text in place with two indices.'),
      N(4, 'Keeps going while the left marker sits on a space.', 'Leading spaces must be skipped before the real check starts.', 'The bound lo <= hi stops it on text made only of spaces.', 'A regular expression could strip them in one call.', 'Skipping leading whitespace.'),
      N(5, 'Moves the left marker past one space.', 'That space carries no information.', 'lo grows by one.', 'Nothing simpler moves the marker.', 'Skipping leading whitespace.'),
      N(7, 'Keeps going while the right marker sits on a space.', 'Trailing spaces must be ignored too.', 'The bound hi >= lo keeps the markers from crossing.', 'trimEnd() would do it in one call.', 'Skipping trailing whitespace.'),
      N(8, 'Moves the right marker before one trailing space.', 'That space carries no information.', 'hi shrinks by one.', 'Nothing simpler moves the marker.', 'Skipping trailing whitespace.'),
      N(10, 'Starts reading at the left marker.', 'The trimmed text lies between lo and hi.', 'i is the reading position, starting at lo.', 'Reusing lo would work but blurs its meaning.', 'Scanning the part of the text that matters.'),
      N(11, 'Assumes the number is positive until a sign says otherwise.', 'The sign must be known to check the range at the end.', 'sign is +1 or -1 and multiplies the value later.', 'A boolean flag works the same.', 'Reading signed numbers from text by hand.'),
      N(12, 'Checks whether the trimmed text starts with a sign.', 'One leading + or - is allowed; it is not a digit.', 'The bound i <= hi guards text that is empty after trimming.', 'Allowing a sign anywhere would accept "1-2".', 'Handling an optional sign before the digits.'),
      N(13, 'Records -1 for a minus sign and +1 for a plus sign.', 'The digits are read as a size and the sign applied at the end.', 'A conditional expression picks the factor.', 'Two if statements would say the same at more length.', 'Separating a number\'s sign from its size.'),
      N(14, 'Moves past the sign.', 'The digit check must start at the first character after it.', 'i grows by one, past the sign.', 'Slicing the text would copy it; moving i copies nothing.', 'Skipping a prefix already handled.'),
      N(16, 'Checks whether nothing is left to read.', 'Empty text, only spaces, or a lone sign has no digits and is not a number.', 'i has passed hi, so no character remains.', 'Treating an empty value as 0 would wrongly accept "-".', 'Rejecting input with no digits at all.'),
      N(17, 'Answers Invalid: there are no digits.', 'A number needs at least one digit.', 'Returns at once; nothing else needs checking.', 'Setting a flag and continuing would do pointless work.', 'Early exit in a validator.'),
      N(19, 'Starts the value at 0, before any digit is read.', 'Each accepted digit is appended to it.', 'A running number that begins empty.', 'Comparing the text against "100" digit by digit is possible but much fiddlier.', 'Building a number from its digits.'),
      N(20, 'Keeps checking while characters remain.', 'Every remaining character must be a digit for the text to be a whole number.', 'i runs up to hi, the last non-space character.', 'A for loop would do the same.', 'Validating every character of a token.'),
      N(21, 'Takes the character code at position i.', 'Digits are the codes 48 to 57, which makes the test a simple range check.', 'charCodeAt returns the code of one character.', 'Comparing with "0" and "9" as strings works too.', 'Classifying characters by code.'),
      N(22, 'Checks whether this character is not a digit.', 'A letter, a dot, a space inside or a second sign makes the text not a whole number.', 'Outside 48..57 means not "0" to "9".', 'Number(text) would wrongly accept 1e2 or 0x10.', 'Rejecting the first bad character.'),
      N(23, 'Answers Invalid: a non-digit was found.', 'One bad character is enough to reject the whole input.', 'Returns at once; the rest is not read.', 'Collecting all errors is useful in forms but not needed here.', 'Early exit in a validator.'),
      N(25, 'Appends this digit to the value.', 'The range check at the end needs the number\'s size.', 'Multiplying by 10 shifts the earlier digits left; code - 48 is the digit.', 'Stopping once the value passes 100 would also work and avoid big numbers.', 'Turning text into a number by hand.'),
      N(26, 'Moves to the next character.', 'Without it the loop would check the same character forever.', 'i grows by one, to the next character.', 'Nothing simpler moves the scan.', 'Advancing a reading position.'),
      N(28, 'Applies the sign to the value.', 'The range check needs the real signed number.', 'Multiplying by sign makes it negative after a minus.', 'Checking the size against 100 alone works too, since the range is symmetric.', 'Finishing a signed number read as a size.'),
      N(29, 'Checks whether the number is outside -100 to 100.', 'Only numbers in the range count as valid input.', 'Two comparisons against the bounds.', 'Math.abs(value) > 100 says the same because the range is symmetric.', 'Range checks after parsing.'),
      N(30, 'Answers Invalid: the number is out of range.', 'It is a whole number, but not an allowed one.', 'Returns at once.', 'Clamping the value would hide the error from the user.', 'Rejecting out-of-range values.'),
      N(32, 'Answers Valid: every rule passed.', 'The text is a signed whole number inside the range.', 'Reached only when no check returned early.', 'Returning true and printing later works the same.', 'The success path of a validator.'),
    ],
    complexity: { time: 'O(L)', space: 'O(1)', reason: 'Each of the L typed characters is looked at once; only the markers, the sign and the value are kept.' },
  },
  optimal: {
    name: 'One pattern, then a range check',
    idea: 'Trim the spaces, test the rest against the pattern "optional sign, then one or more digits" with a regular expression, and if it matches, turn it into a number and check -100 ≤ value ≤ 100.',
    watch: ['t', 'value'],
    listing: `function solve({ text }) {
  const t = text.trim();
  if (!/^[+-]?\\d+$/.test(t)) {
    return 'Invalid';
  }
  const value = Number(t);
  if (value < -100 || value > 100) {
    return 'Invalid';
  }
  return 'Valid';
}`,
    notes: [
      header,
      N(2, 'Drops the spaces around the typed text.', 'Spaces before or after the value do not make it invalid.', 'trim removes blanks from both ends and keeps the middle.', 'Putting \\s* into the pattern at both ends works too.', 'Cleaning user input before checking it.'),
      N(3, 'Checks whether the text is not "an optional sign, then digits only".', 'Letters, dots, inner spaces or an empty value all fail this shape.', 'The pattern is anchored with ^ and $ so the whole text must match.', 'Number(t) alone would accept "1e2", "0x1A" and "" (as 0), which are not whole numbers as typed.', 'Validating the format of input with a regular expression.'),
      N(4, 'Answers Invalid: the text is not a whole number.', 'The format is wrong, so the value is never read.', 'Returns at once.', 'Throwing an error is the choice when a caller must handle it.', 'Early exit in a validator.'),
      N(6, 'Turns the checked text into a number.', 'The format is known to be good, so the conversion is safe.', 'Number reads the sign and digits; leading zeros are fine.', 'parseInt(t, 10) gives the same here.', 'Converting input after its format is checked.'),
      N(7, 'Checks whether the number is outside -100 to 100.', 'Only numbers in the range count as valid.', 'Two comparisons against the bounds.', 'Math.abs(value) > 100 says the same because the range is symmetric.', 'Range checks after parsing.'),
      N(8, 'Answers Invalid: the number is out of range.', 'It is a whole number, but not an allowed one.', 'Returns at once.', 'Clamping would silently change what the user typed.', 'Rejecting out-of-range values.'),
      N(10, 'Answers Valid: both the format and the range are right.', 'Every rule has passed.', 'Reached only when neither check returned early.', 'Returning true and printing later works the same.', 'The success path of a validator.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Trimming and matching the pattern each look at the L characters once; the trimmed copy holds up to L characters.' },
  },
  teaching: {
    statement: 'A user types one line that may be anything: a number, a word, symbols. Decide whether it is a whole number from -100 to 100. Spaces around it are ignored; it may start with one + or - sign and must otherwise be digits only. Print Valid or Invalid.',
    inputFormat: 'text: the typed line, 1 to 12 characters.',
    outputFormat: 'Valid if the text is a whole number in -100..100 as described, otherwise Invalid.',
    intuition: 'Validation has two layers: is it the right shape (sign, then digits), and is the value allowed (the range)? Check the shape first; only then is it safe to read the number.',
    bruteForce: 'Trim with two markers, allow one sign, check each character is a digit while building the value, then check the range. O(L).',
    optimal: 'trim, one anchored regular expression for the shape, Number for the value, two comparisons for the range. Also O(L), with less code to get wrong.',
    edgeCases: ['A lone sign such as "-" has no digits: Invalid.', 'Decimals like 4.5 and forms like 1e2 are not whole numbers as typed: Invalid.', 'The bounds -100 and 100 are Valid; 101 and -101 are not.', 'Spaces around the number are fine, but a space inside, as in "1 2", is Invalid.', 'Leading zeros, as in 007, still form a valid whole number.'],
    mistakes: ['Using Number() or parseInt() alone: Number accepts "1e2" and "" (as 0), parseInt accepts "12abc" as 12.', 'Checking the range before the shape, so "abc" turns into NaN and slips through comparisons that are all false.', 'Forgetting that the bounds themselves are allowed (using < 100 instead of <= 100).'],
    hints: ['Split the job in two: what must the characters look like, and what values are allowed?', 'Why does parseInt("12abc") not tell you the input was a number?'],
    interview: 'Show that you separate format checks from range checks, and that you know which library parsers are lenient. Mention that, with huge inputs, you would stop building the value once it passes 100 to avoid overflow.',
  },
  examples: [
    { name: 'Spaced negative number', raw: { text: '  -42 ' }, why: 'The spaces are dropped; a minus sign then digits is a whole number, and -42 is in range: Valid.' },
    { name: 'Digits then letters', raw: { text: '12x' }, why: 'The x is not a digit, so the text is not a whole number, even though it starts like one: Invalid.' },
    { name: 'Just above the range', raw: { text: '101' }, why: 'A proper whole number, but 101 is larger than 100: Invalid.' },
    { name: 'A lone sign', raw: { text: '+' }, why: 'After the sign nothing is left, so there are no digits: Invalid.' },
    { name: 'Lower bound with zeros', raw: { text: '-0100' }, why: 'Leading zeros are allowed and -100 is the lowest allowed value: Valid.' },
  ],
  generate(rand) {
    const pick = rand();
    if (pick < 0.45) {
      const v = randInt(rand, -130, 130);
      const sign = v < 0 ? '-' : rand() < 0.15 ? '+' : '';
      return { text: `${rand() < 0.2 ? ' ' : ''}${sign}${rand() < 0.1 ? '0' : ''}${S(Math.abs(v))}${rand() < 0.2 ? '  ' : ''}` };
    }
    const odd = ['abc', '4.5', '1e2', '-', '+', ' ', '12x', 'x12', '1 2', '--5', '+-3', '0x1A', '#!', '99a', '7.', 'hello', '-1000', '  ', '00', '-+'];
    return { text: odd[randInt(rand, 0, odd.length - 1)] ?? 'abc' };
  },
});
