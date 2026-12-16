import { intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach } from '../../types.js';
import { N, credit, digitViz, digitsOf, fnNote, listViz, peelNote, whileNote } from './kit.js';

/** Digit problems of the A2Z sheet's Basic Maths section (positions 44–48 and 50). */

interface In {
  readonly n: number;
}

const S = String;

function oneNumber(lo: number, hi: number, hint: string) {
  return {
    fields: [{ name: 'n', label: 'n', hint }],
    limits: `${S(lo)} ≤ n ≤ ${hi.toLocaleString('en-US')}.`,
    parse(raw: Readonly<Record<string, string>>) {
      const n = intValue(raw['n'], 'n', lo, hi);
      return n.ok ? { ok: true as const, input: { n: n.input } } : n;
    },
  };
}

function genSmall(rand: () => number): Record<string, string> {
  const pick = rand();
  if (pick < 0.15) return { n: S(randInt(rand, 0, 9)) };
  if (pick < 0.3) return { n: S(randInt(rand, 1, 50) * 100) };
  return { n: S(randInt(rand, 0, 5000)) };
}

// ───────────────────────────── Count all digits ─────────────────────────────

const countBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Divide by 10 until nothing is left',
  idea: 'Remove the last digit again and again by dividing by 10, counting each removal, until the number reaches 0. Zero is handled first because it has one digit but would skip the loop.',
  listing: `function solve({ n }) {
  if (n === 0) {
    return 1;
  }
  let count = 0;
  while (n > 0) {
    n = Math.floor(n / 10);
    count++;
  }
  return count;
}`,
  syntaxLines: [4, 9, 11],
  notes: [
    fnNote('counts how many digits n has'),
    N(2, 'Checks for the one input the loop cannot handle: n = 0.', 'Zero is written with one digit, but a loop that runs while n > 0 would never start and count 0.', 'A strict equality test against 0.', 'Starting the count at 1 and looping while n ≥ 10 also covers it, but reads less directly.', 'Any digit loop where 0 is a valid input.'),
    N(3, 'Answers 1 for n = 0.', '"0" has exactly one digit.', 'An early return skips the loop.', 'String(n).length gives 1 too, but that is the text approach.', 'Special cases handled at the top of a function.'),
    N(5, 'Starts the digit count at zero.', 'No digit has been removed yet.', 'A let, because it grows inside the loop.', 'Counting down from an estimate would be more complex for no gain.', 'Any counter that grows inside a loop.'),
    whileNote(6, 'n'),
    peelNote(7, 'n'),
    N(8, 'Counts the digit that was just removed.', 'One pass of the loop removes exactly one digit.', 'count++ adds one.', 'Counting before or after the division gives the same total.', 'Counting loop passes.'),
    N(10, 'Returns how many digits were removed.', 'The loop stopped when no digits were left, so the count is the length of n.', 'Plain return of the counter.', 'Nothing else needs computing.', 'End of a counting loop.'),
  ],
  complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass per digit d of n (d is about log10 n), and only a counter is kept.' },
  run({ n }, t) {
    const n0 = n;
    t.emit('zero?', 2, n === 0 ? 'n is 0: the loop would never run, so handle it here.' : `n = ${S(n)} is not 0, so the loop will count its digits.`, digitViz(n0, 0), [['n', n]]);
    if (n === 0) {
      t.emit('return', 3, 'Return 1: zero is written with one digit.', digitViz(n0, 1), [['answer', 1]]);
      return 1;
    }
    let count = 0;
    t.emit('init', 5, 'count = 0: no digit removed yet.', digitViz(n0, 0), [['n', n], ['count', 0]]);
    let m = n;
    for (;;) {
      t.emit('check', 6, m > 0 ? `n = ${S(m)} is above 0: there is still a digit to remove.` : 'n has reached 0: every digit has been removed.', digitViz(n0, count), [['n', m], ['count', count]]);
      if (m <= 0) break;
      m = Math.floor(m / 10);
      t.emit('peel', 7, `Divide by 10 and round down: n becomes ${S(m)}.`, digitViz(n0, count + 1), [['n', m], ['count', count]]);
      count++;
      t.emit('count', 8, `count is now ${S(count)}.`, digitViz(n0, count), [['n', m], ['count', count]]);
    }
    t.emit('return', 10, `Return ${S(count)}: that is how many digits ${S(n0)} has.`, digitViz(n0, count), [['answer', count]]);
    return count;
  },
};

export const countDigits: AlgorithmDef<In, number> = {
  id: 'count-digits',
  title: 'Count the digits of a number',
  source: credit(781, 'Count all Digits of a Number', 44, 'count-all-digits-of-a-number'),
  family: 'math',
  catalogueIds: ['t0781'],
  ...oneNumber(0, 5000, 'A whole number from 0 to 5,000.'),
  optimalName: 'Use the base-10 logarithm',
  approaches: [countBrute],
  listing: `function solve({ n }) {
  if (n === 0) {
    return 1;
  }
  return Math.floor(Math.log10(n)) + 1;
}`,
  syntaxLines: [4, 6],
  notes: [
    fnNote('counts how many digits n has'),
    N(2, 'Checks for n = 0 first.', 'The logarithm of 0 is minus infinity, so the formula below cannot be used for it.', 'A strict equality test against 0.', 'Math.max(1, …) does not help: log10(0) is -Infinity, not a number to clamp.', 'Guarding a formula against an input outside its domain.'),
    N(3, 'Answers 1 for n = 0.', '"0" has exactly one digit.', 'An early return.', 'This is the only input the formula cannot answer.', 'Special cases before a closed formula.'),
    N(5, 'Counts the digits with a formula: floor(log10 n) + 1.', 'A number with d digits lies between 10^(d−1) and 10^d − 1, so log10 n lies between d − 1 and d.', 'Math.log10 gives that power; rounding down gives d − 1, and adding 1 gives d.', 'The division loop gives the same answer in O(d) steps; the formula is one step.', 'Sizing buffers, padding numbers, estimating how big a number is.'),
  ],
  complexity: { time: 'O(1)', space: 'O(1)', reason: 'One logarithm and one rounding, whatever the size of n.' },
  run({ n }, t) {
    t.emit('zero?', 2, n === 0 ? 'n is 0: log10(0) is not a number of digits, so handle it here.' : `n = ${S(n)} is not 0, so the formula works.`, digitViz(n, 0), [['n', n]]);
    if (n === 0) {
      t.emit('return', 3, 'Return 1: zero is written with one digit.', digitViz(n, 1), [['answer', 1]]);
      return 1;
    }
    const lg = Math.log10(n);
    const d = Math.floor(lg) + 1;
    t.emit('formula', 5, `log10(${S(n)}) ≈ ${lg.toFixed(3)}; round down to ${S(Math.floor(lg))} and add 1: ${S(d)} digits.`, digitViz(n, d), [['log10(n)', Number(lg.toFixed(3))], ['answer', d]]);
    return d;
  },
  oracle: ({ n }) => S(n).length,
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (0 or more), find how many digits it has when written in base 10 without leading zeros.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'The number of digits of n.',
    intuition: 'Each division by 10 removes exactly one digit, so counting divisions counts digits. Or use the fact that a d-digit number lies between 10^(d−1) and 10^d.',
    bruteForce: 'Divide by 10 until the number is 0, counting the steps (after handling 0 itself).',
    optimal: 'floor(log10 n) + 1 for n ≥ 1, and 1 for n = 0.',
    edgeCases: ['n = 0 has one digit, but loops and logarithms both need it handled separately.', 'Exact powers of ten (10, 100, 1000) are where an off-by-one shows up.'],
    mistakes: ['Returning 0 for n = 0.', 'Using Math.ceil(log10 n), which is wrong for exact powers of ten (log10 100 = 2, but 100 has 3 digits).'],
    hints: ['What does dividing by 10 do to the number of digits?', 'Between which two powers of ten does a 4-digit number lie?'],
    interview: 'Mention both methods and the n = 0 special case; for very large numbers, note floating-point limits of the logarithm.',
  },
  examples: [
    { name: 'Four digits', raw: { n: '4528' }, why: 'A typical number: four passes of the loop.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The special case: one digit, but no loop passes.' },
    { name: 'A power of ten', raw: { n: '1000' }, why: 'Exact powers of ten are where off-by-one mistakes show.' },
  ],
  generate: genSmall,
};

// ───────────────────────────── Count odd digits ─────────────────────────────

const oddBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Turn the number into text',
  idea: 'Write the number as a string and look at each character; convert it back to a digit and count the odd ones. Easy, but it builds a copy of the number as text.',
  listing: `function solve({ n }) {
  const text = String(n);
  let odd = 0;
  for (const ch of text) {
    if (Number(ch) % 2 === 1) {
      odd++;
    }
  }
  return odd;
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    fnNote('counts the odd digits of n'),
    N(2, 'Writes the number as text, one character per digit.', 'Characters can be walked one by one, which makes each digit easy to reach.', 'String(n) gives the decimal digits with no leading zeros.', 'Arithmetic with % 10 reaches the digits without building any text (the optimal approach).', 'Quick digit work when memory does not matter.'),
    N(3, 'Starts the count of odd digits at zero.', 'None have been seen yet.', 'A let that grows in the loop.', 'Filtering the characters and taking the length also works, but builds another list.', 'Counting matches in a scan.'),
    N(4, 'Visits every character of the text in order.', 'Every digit has to be checked.', 'for…of walks a string one character at a time.', 'An index loop over text.length works the same.', 'Scanning every character of a string.'),
    N(5, 'Checks whether this digit is odd.', 'Odd digits leave a remainder of 1 when divided by 2.', 'Number(ch) turns the character back into a digit; % 2 gives its remainder.', 'Comparing against the characters "1", "3", "5", "7", "9" also works.', 'Parity tests: even/odd checks anywhere.'),
    N(6, 'Counts the odd digit.', 'The test just passed.', 'odd++ adds one to the counter.', 'Nothing simpler fits.', 'Counting matches.'),
    N(9, 'Returns the number of odd digits.', 'Every digit has been checked.', 'Plain return of the counter.', 'Nothing else to compute.', 'End of a counting scan.'),
  ],
  complexity: { time: 'O(d)', space: 'O(d)', reason: 'One check per digit, but the text copy of the number takes d characters of memory.' },
  run({ n }, t) {
    const text = S(n);
    t.emit('text', 2, `Write n as text: "${text}" (${S(text.length)} characters).`, digitViz(n, 0), [['text', text]]);
    let odd = 0;
    t.emit('init', 3, 'odd = 0: no odd digit seen yet.', digitViz(n, 0), [['odd', 0]]);
    const ds = digitsOf(n);
    ds.forEach((d, i) => {
      t.emit('visit', 4, `Next character: "${S(d)}" at position ${S(i)}.`, listViz(ds, [i]), [['ch', S(d)], ['odd', odd]]);
      t.emit('test', 5, d % 2 === 1 ? `${S(d)} % 2 = 1: odd.` : `${S(d)} % 2 = 0: even, skip it.`, listViz(ds, [i]), [['ch', S(d)]]);
      if (d % 2 === 1) {
        odd++;
        t.emit('count', 6, `The odd count is now ${S(odd)}.`, listViz(ds, [i]), [['odd', odd]]);
      }
    });
    t.emit('return', 9, `Return ${S(odd)} odd digit(s).`, listViz(ds), [['answer', odd]]);
    return odd;
  },
};

export const countOddDigits: AlgorithmDef<In, number> = {
  id: 'count-odd-digits',
  title: 'Count the odd digits of a number',
  source: credit(950, 'Count number of odd digits in a number', 45, 'count-number-of-odd-digits-in-a-number'),
  family: 'math',
  catalogueIds: ['t0950'],
  ...oneNumber(0, 5000, 'A whole number from 0 to 5,000.'),
  optimalName: 'Peel digits off with % 10',
  approaches: [oddBrute],
  listing: `function solve({ n }) {
  let odd = 0;
  while (n > 0) {
    const d = n % 10;
    if (d % 2 === 1) {
      odd++;
    }
    n = Math.floor(n / 10);
  }
  return odd;
}`,
  syntaxLines: [7, 9, 11],
  notes: [
    fnNote('counts the odd digits of n'),
    N(2, 'Starts the count of odd digits at zero.', 'None have been seen yet; for n = 0 this is also the answer.', 'A let that grows in the loop.', 'There is nothing to precompute.', 'Counting matches in a scan.'),
    whileNote(3, 'n'),
    N(4, 'Reads the last digit of n.', 'The remainder after dividing by 10 is exactly the units digit.', 'n % 10 gives a value from 0 to 9.', 'Reading characters of String(n) works too but builds text.', 'Taking a number apart digit by digit.'),
    N(5, 'Checks whether that digit is odd.', 'Odd digits leave remainder 1 when divided by 2.', 'd % 2 === 1 is true for 1, 3, 5, 7 and 9.', 'Bitwise d & 1 gives the same answer for non-negative digits.', 'Parity tests: even/odd checks anywhere.'),
    N(6, 'Counts the odd digit.', 'The test just passed.', 'odd++ adds one to the counter.', 'Nothing simpler fits.', 'Counting matches.'),
    peelNote(8, 'n'),
    N(10, 'Returns the number of odd digits.', 'The loop ends when no digits are left.', 'Plain return of the counter.', 'Nothing else to compute.', 'End of a digit loop.'),
  ],
  complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass per digit, keeping only the counter and the current digit.' },
  run({ n }, t) {
    const n0 = n;
    let odd = 0;
    let peeled = 0;
    t.emit('init', 2, 'odd = 0: no odd digit seen yet.', digitViz(n0, 0), [['n', n], ['odd', 0]]);
    let m = n;
    for (;;) {
      t.emit('check', 3, m > 0 ? `n = ${S(m)} still has digits.` : 'n is 0: no digits left.', digitViz(n0, peeled), [['n', m], ['odd', odd]]);
      if (m <= 0) break;
      const d = m % 10;
      peeled++;
      t.emit('digit', 4, `Last digit: ${S(m)} % 10 = ${S(d)}.`, digitViz(n0, peeled), [['d', d]]);
      t.emit('test', 5, d % 2 === 1 ? `The digit ${S(d)} is odd.` : `${S(d)} is even, skip it.`, digitViz(n0, peeled), [['d', d]]);
      if (d % 2 === 1) {
        odd++;
        t.emit('count', 6, `The odd count is now ${S(odd)}.`, digitViz(n0, peeled), [['odd', odd]]);
      }
      m = Math.floor(m / 10);
      t.emit('peel', 8, `Drop that digit: n = ${S(m)}.`, digitViz(n0, peeled), [['n', m]]);
    }
    t.emit('return', 10, `Return ${S(odd)} odd digit(s).`, digitViz(n0, peeled), [['answer', odd]]);
    return odd;
  },
  oracle: ({ n }) => S(n).split('').filter((c) => '13579'.includes(c)).length,
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (0 or more), count how many of its digits are odd (1, 3, 5, 7 or 9).',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'How many digits of n are odd.',
    intuition: 'n % 10 is the last digit and dividing by 10 drops it, so a loop can look at every digit without turning the number into text.',
    bruteForce: 'Convert n to a string and test each character.',
    optimal: 'Loop while n > 0: test n % 10 for oddness, then divide n by 10.',
    edgeCases: ['n = 0: zero is even, so the answer is 0 (the loop never runs, which gives exactly that).', 'All digits even (2468) → 0.'],
    mistakes: ['Testing n % 2 (the whole number) instead of the digit.', 'Forgetting to divide n by 10, which loops forever.'],
    hints: ['How do you get the last digit of a number with arithmetic?', 'How do you throw the last digit away?'],
    interview: 'This digit loop (% 10, then / 10) is the building block for most "digits of a number" questions.',
  },
  examples: [
    { name: 'Mixed digits', raw: { n: '4527' }, why: 'Two odd and two even digits.' },
    { name: 'Zero', raw: { n: '0' }, why: 'No loop passes; zero is even, answer 0.' },
    { name: 'All odd', raw: { n: '1357' }, why: 'Every digit is counted.' },
    { name: 'All even', raw: { n: '2468' }, why: 'Every digit is skipped.' },
  ],
  generate: genSmall,
};

// ───────────────────────────── Reverse a number ─────────────────────────────

const revBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Reverse the text of the number',
  idea: 'Write the number as text, reverse its characters and read the result back as a number. Reading it back drops any zeros that end up in front.',
  listing: `function solve({ n }) {
  const digits = String(n).split('');
  const reversed = digits.reverse().join('');
  return Number(reversed);
}`,
  syntaxLines: [5],
  notes: [
    fnNote('reverses the digits of n'),
    N(2, 'Splits the number\'s text into a list of digit characters.', 'Lists can be reversed directly; numbers cannot.', 'String(n) makes the text and split(\'\') makes one entry per character.', 'Arithmetic with % 10 avoids the list (the optimal approach).', 'Reversing or rearranging the digits of a number.'),
    N(3, 'Reverses the list and glues it back into text.', 'The last digit must come first.', 'reverse flips the list in place; join(\'\') joins it with nothing between.', 'A loop that reads the text from the end works the same.', 'Reversing a string in JavaScript.'),
    N(4, 'Reads the reversed text back as a number.', 'The answer is a number, and leading zeros (from trailing zeros of n) must disappear.', 'Number("0021") is 21.', 'parseInt(reversed, 10) gives the same result.', 'Turning digit text back into a value.'),
  ],
  complexity: { time: 'O(d)', space: 'O(d)', reason: 'Each of the d digits is copied into a list and back into text.' },
  run({ n }, t) {
    const digits = S(n).split('');
    t.emit('split', 2, `As text, n is "${S(n)}": the list ${JSON.stringify(digits)}.`, listViz(digits.map(Number)), [['digits', digits]]);
    const reversed = [...digits].reverse().join('');
    t.emit('reverse', 3, `Reversed and joined: "${reversed}".`, listViz(reversed.split('').map(Number)), [['reversed', reversed]]);
    const out = Number(reversed);
    t.emit('return', 4, reversed.startsWith('0') && reversed.length > 1 ? `Number("${reversed}") = ${S(out)}: the leading zeros fall away.` : `Return the reversed number ${S(out)}.`, listViz(digitsOf(out)), [['answer', out]]);
    return out;
  },
};

export const reverseNumber: AlgorithmDef<In, number> = {
  id: 'reverse-number',
  title: 'Reverse the digits of a number',
  source: credit(101, 'Reverse a number', 46, 'reverse-a-number'),
  family: 'math',
  catalogueIds: ['t0101', 't1379'],
  ...oneNumber(0, 5000, 'A whole number from 0 to 5,000.'),
  optimalName: 'Build the reverse digit by digit',
  approaches: [revBrute],
  listing: `function solve({ n }) {
  let rev = 0;
  while (n > 0) {
    rev = rev * 10 + (n % 10);
    n = Math.floor(n / 10);
  }
  return rev;
}`,
  syntaxLines: [6, 8],
  notes: [
    fnNote('reverses the digits of n'),
    N(2, 'Starts the reversed number at 0.', 'No digit has been moved across yet; for n = 0 this is the answer.', 'A let that grows in the loop.', 'Collecting digits in a list first would cost memory.', 'Building a number one digit at a time.'),
    whileNote(3, 'n'),
    N(4, 'Moves the last digit of n onto the end of rev.', 'Multiplying rev by 10 makes room for a new units digit; n % 10 is that digit.', 'rev * 10 shifts its digits left; adding n % 10 fills the gap.', 'String concatenation then Number() works but builds text.', 'Reversing, or building a number from digits read one at a time.'),
    peelNote(5, 'n'),
    N(7, 'Returns the reversed number.', 'Every digit has been moved across.', 'Plain return; zeros that were at the end of n were added to rev while it was still 0, so they vanish.', 'Nothing else needs computing.', 'End of a digit loop.'),
  ],
  complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass per digit, keeping only two numbers.' },
  run({ n }, t) {
    const n0 = n;
    let rev = 0;
    let peeled = 0;
    t.emit('init', 2, 'rev = 0: nothing moved yet.', digitViz(n0, 0), [['n', n], ['rev', 0]]);
    let m = n;
    for (;;) {
      t.emit('check', 3, m > 0 ? `n = ${S(m)} still has digits.` : 'n is 0: every digit has been moved.', digitViz(n0, peeled), [['n', m], ['rev', rev]]);
      if (m <= 0) break;
      const d = m % 10;
      rev = rev * 10 + d;
      peeled++;
      t.emit('move', 4, `Last digit ${S(d)}: rev = ${S((rev - d) / 10)} × 10 + ${S(d)} = ${S(rev)}.`, digitViz(n0, peeled), [['d', d], ['rev', rev]]);
      m = Math.floor(m / 10);
      t.emit('peel', 5, `Drop that digit: n = ${S(m)}.`, digitViz(n0, peeled), [['n', m], ['rev', rev]]);
    }
    t.emit('return', 7, `Return the reversed number ${S(rev)}.`, listViz(digitsOf(rev)), [['answer', rev]]);
    return rev;
  },
  oracle: ({ n }) => {
    let s = '';
    for (const ch of S(n)) s = ch + s;
    return parseInt(s, 10);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (0 or more), return the number whose digits are those of n in reverse order. Zeros that end up at the front disappear, so 1200 becomes 21.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'The number with its digits reversed.',
    intuition: 'Take digits off the end of n (% 10, then / 10) and add them onto the end of a new number (× 10, then +).',
    bruteForce: 'Reverse the string form and convert back to a number.',
    optimal: 'rev = rev × 10 + n % 10, then n = floor(n / 10), until n is 0.',
    edgeCases: ['n = 0 → 0.', 'Trailing zeros vanish: 1200 → 21.', 'A single digit reverses to itself.'],
    mistakes: ['Writing rev = rev + n % 10 (forgetting × 10).', 'Returning the text "0021" instead of the number 21.'],
    hints: ['How do you take the last digit off n?', 'How do you add a digit onto the right end of a number?'],
    interview: 'In languages with fixed-size integers, mention overflow: the reverse of a large number may not fit.',
  },
  examples: [
    { name: 'Three digits', raw: { n: '123' }, why: 'A typical number.' },
    { name: 'Trailing zeros', raw: { n: '1200' }, why: 'The zeros move to the front and disappear.' },
    { name: 'Zero', raw: { n: '0' }, why: 'No loop passes; answer 0.' },
    { name: 'Single digit', raw: { n: '7' }, why: 'One pass; reverses to itself.' },
  ],
  generate: genSmall,
};

// ───────────────────────────── Palindrome number ─────────────────────────────

const palBrute: Approach<In, boolean> = {
  key: 'brute',
  name: 'Compare the text with its reverse',
  idea: 'Write the number as text, build the reversed text, and compare the two. A palindrome reads the same both ways.',
  listing: `function solve({ n }) {
  const text = String(n);
  const back = text.split('').reverse().join('');
  return text === back;
}`,
  syntaxLines: [5],
  notes: [
    fnNote('says whether n reads the same forwards and backwards'),
    N(2, 'Writes the number as text.', 'Text can be reversed and compared character by character.', 'String(n) gives the digits with no leading zeros.', 'Arithmetic avoids the text (the optimal approach).', 'Digit questions where memory is not a concern.'),
    N(3, 'Builds the text read backwards.', 'A palindrome equals its own reverse.', 'split, reverse, join: list of characters, flipped, glued back.', 'Comparing text[i] with text[len − 1 − i] avoids the copy.', 'Reversing a string.'),
    N(4, 'Answers whether the text equals its reverse.', 'Equal means the digits read the same both ways.', 'Strict string comparison.', 'Nothing else is needed.', 'Palindrome checks on strings.'),
  ],
  complexity: { time: 'O(d)', space: 'O(d)', reason: 'The d digits are copied twice (text and reversed text) and compared once.' },
  run({ n }, t) {
    const text = S(n);
    t.emit('text', 2, `As text: "${text}".`, listViz(digitsOf(n)), [['text', text]]);
    const back = text.split('').reverse().join('');
    t.emit('back', 3, `Reversed: "${back}".`, listViz(back.split('').map(Number)), [['back', back]]);
    const ok = text === back;
    t.emit('return', 4, ok ? `"${text}" equals "${back}": a palindrome.` : `"${text}" differs from "${back}": not a palindrome.`, listViz(digitsOf(n)), [['answer', ok]]);
    return ok;
  },
};

export const palindromeNumber: AlgorithmDef<In, boolean> = {
  id: 'palindrome-number',
  title: 'Is the number a palindrome?',
  source: credit(211, 'Palindrome Number', 47, 'palindrome-number'),
  family: 'math',
  catalogueIds: ['t0211'],
  ...oneNumber(0, 5000, 'A whole number from 0 to 5,000.'),
  optimalName: 'Reverse it with arithmetic and compare',
  approaches: [palBrute],
  listing: `function solve({ n }) {
  const original = n;
  let rev = 0;
  while (n > 0) {
    rev = rev * 10 + (n % 10);
    n = Math.floor(n / 10);
  }
  return rev === original;
}`,
  syntaxLines: [7, 9],
  notes: [
    fnNote('says whether n reads the same forwards and backwards'),
    N(2, 'Keeps a copy of n before the loop changes it.', 'The loop uses n up; the reverse is compared with the original value.', 'A const holding the starting value.', 'Looping over a second variable and keeping n intact is the same idea.', 'Any loop that consumes its input but needs it again at the end.'),
    N(3, 'Starts the reversed number at 0.', 'No digit has been moved yet.', 'A let that grows in the loop.', 'A list of digits would cost memory.', 'Building a number digit by digit.'),
    whileNote(4, 'n'),
    N(5, 'Moves the last digit of n onto the end of rev.', 'Building the reverse lets us compare it with the original.', 'rev * 10 makes room; n % 10 is the digit added.', 'Reversing only half the digits stops earlier, at the cost of a trickier stop rule.', 'Reversing a number.'),
    peelNote(6, 'n'),
    N(8, 'Answers whether the reverse equals the original.', 'A palindrome is its own reverse.', 'Number comparison.', 'Comparing digit lists would need memory.', 'Palindrome checks on numbers.'),
  ],
  complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass per digit, keeping only three numbers.' },
  run({ n }, t) {
    const original = n;
    t.emit('keep', 2, `original = ${S(n)}.`, digitViz(original, 0), [['original', original]]);
    let rev = 0;
    t.emit('init', 3, 'rev = 0: nothing reversed yet.', digitViz(original, 0), [['rev', 0]]);
    let m = n;
    let peeled = 0;
    for (;;) {
      t.emit('check', 4, m > 0 ? `n = ${S(m)} still has digits.` : 'n is 0: the reverse is complete.', digitViz(original, peeled), [['n', m], ['rev', rev]]);
      if (m <= 0) break;
      const d = m % 10;
      rev = rev * 10 + d;
      peeled++;
      t.emit('move', 5, `Move digit ${S(d)}: rev = ${S(rev)}.`, digitViz(original, peeled), [['rev', rev]]);
      m = Math.floor(m / 10);
      t.emit('peel', 6, `Drop it from n: n = ${S(m)}.`, digitViz(original, peeled), [['n', m]]);
    }
    const ok = rev === original;
    t.emit('return', 8, ok ? `${S(rev)} equals ${S(original)}: a palindrome.` : `${S(rev)} differs from ${S(original)}: not a palindrome.`, digitViz(original, peeled), [['answer', ok]]);
    return ok;
  },
  oracle: ({ n }) => {
    const s = S(n);
    for (let i = 0, j = s.length - 1; i < j; i++, j--) if (s[i] !== s[j]) return false;
    return true;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (0 or more), decide whether it reads the same from left to right as from right to left.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'true if n is a palindrome, otherwise false.',
    intuition: 'Reverse the number and compare it with the original. Keep a copy first, because the reversing loop uses n up.',
    bruteForce: 'Compare String(n) with its reversed string.',
    optimal: 'Reverse n arithmetically (rev = rev × 10 + n % 10) and compare with a saved copy.',
    edgeCases: ['n = 0 and every single digit are palindromes.', 'A number ending in 0 (other than 0) is never a palindrome: 1210 reversed is 121.'],
    mistakes: ['Comparing rev with n after the loop, when n has become 0.', 'Treating 10 as a palindrome because "01" looks like "10" with a zero dropped.'],
    hints: ['You already know how to reverse a number.', 'What happens to n during the loop, and what do you need to compare against?'],
    interview: 'Mention the half-reverse variant: stop when the reversed half is at least the remaining half; it avoids overflow in fixed-size integers.',
  },
  examples: [
    { name: 'Palindrome', raw: { n: '1221' }, why: 'Reads the same both ways: true.' },
    { name: 'Not a palindrome', raw: { n: '1210' }, why: 'Ends in 0: the reverse is 121, so false.' },
    { name: 'Zero', raw: { n: '0' }, why: 'A single digit is a palindrome.' },
    { name: 'Odd length', raw: { n: '121' }, why: 'The middle digit pairs with itself.' },
  ],
  generate(rand) {
    if (rand() < 0.35) {
      const half = S(randInt(rand, 1, 70));
      const s = half + half.split('').reverse().join('').slice(rand() < 0.5 ? 1 : 0);
      return { n: S(Math.min(5000, Number(s))) };
    }
    return genSmall(rand);
  },
};

// ───────────────────────────── Largest digit ─────────────────────────────

const largestBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Sort the digits',
  idea: 'List the digits, sort them from largest to smallest and take the first. Correct, but sorting does more work than needed to find one maximum.',
  listing: `function solve({ n }) {
  const digits = String(n).split('').map(Number);
  digits.sort((a, b) => b - a);
  return digits[0];
}`,
  syntaxLines: [5],
  notes: [
    fnNote('finds the largest digit of n'),
    N(2, 'Makes a list of n\'s digits as numbers.', 'A list can be sorted.', 'String, split into characters, then map(Number) turns each into a digit.', 'Peeling digits with % 10 avoids the list.', 'Getting the digits of a number as a list.'),
    N(3, 'Sorts the digits from largest to smallest.', 'After sorting, the largest digit is first.', 'The compare function b − a puts bigger values first.', 'Sorting costs d log d; a single max scan costs d.', 'When the whole order matters, not just the top value.'),
    N(4, 'Returns the first digit after sorting: the largest.', 'Sorted largest-first, position 0 holds the maximum.', 'Index 0 of the list.', 'Math.max(...digits) gives the same without sorting.', 'Reading the top of a sorted list.'),
  ],
  complexity: { time: 'O(d log d)', space: 'O(d)', reason: 'The d digits are copied into a list and sorted.' },
  run({ n }, t) {
    const digits = digitsOf(n);
    t.emit('list', 2, `The digits of ${S(n)}: ${JSON.stringify(digits)}.`, listViz(digits), [['digits', digits]]);
    const sorted = [...digits].sort((a, b) => b - a);
    t.emit('sort', 3, `Sorted largest first: ${JSON.stringify(sorted)}.`, listViz(sorted, [0]), [['digits', sorted]]);
    const out = sorted[0] ?? 0;
    t.emit('return', 4, `The first one, ${S(out)}, is the largest.`, listViz(sorted, [0]), [['answer', out]]);
    return out;
  },
};

export const largestDigit: AlgorithmDef<In, number> = {
  id: 'largest-digit',
  title: 'Largest digit of a number',
  source: credit(957, 'Return the Largest Digit in a Number', 48, 'return-the-largest-digit-in-a-number'),
  family: 'math',
  catalogueIds: ['t0957'],
  ...oneNumber(0, 5000, 'A whole number from 0 to 5,000.'),
  optimalName: 'Keep a running maximum while peeling digits',
  approaches: [largestBrute],
  listing: `function solve({ n }) {
  let best = 0;
  while (n > 0) {
    best = Math.max(best, n % 10);
    n = Math.floor(n / 10);
  }
  return best;
}`,
  syntaxLines: [6, 8],
  notes: [
    fnNote('finds the largest digit of n'),
    N(2, 'Starts the best digit seen at 0.', '0 is the smallest digit, so any real digit can only raise it; for n = 0 it is the answer.', 'A let updated in the loop.', 'Starting at -1 would need a fix-up for n = 0.', 'Running maximum over a sequence.'),
    whileNote(3, 'n'),
    N(4, 'Compares the last digit with the best so far and keeps the larger.', 'After every digit has been seen, best is the maximum.', 'n % 10 is the last digit; Math.max keeps the bigger.', 'An if statement does the same comparison.', 'Finding a maximum in one pass.'),
    peelNote(5, 'n'),
    N(7, 'Returns the largest digit.', 'Every digit has been compared.', 'A plain return of the value already computed.', 'Nothing else to compute.', 'End of a running-maximum scan.'),
  ],
  complexity: { time: 'O(d)', space: 'O(1)', reason: 'One comparison per digit and no list.' },
  run({ n }, t) {
    const n0 = n;
    let best = 0;
    let peeled = 0;
    t.emit('init', 2, 'best = 0: no digit seen yet.', digitViz(n0, 0), [['best', 0]]);
    let m = n;
    for (;;) {
      t.emit('check', 3, m > 0 ? `n = ${S(m)} still has digits.` : 'n is 0: all digits seen.', digitViz(n0, peeled), [['n', m], ['best', best]]);
      if (m <= 0) break;
      const d = m % 10;
      const was = best;
      best = Math.max(best, d);
      peeled++;
      t.emit('max', 4, d > was ? `Digit ${S(d)} beats ${S(was)}: best = ${S(best)}.` : `Digit ${S(d)} does not beat ${S(was)}.`, digitViz(n0, peeled), [['d', d], ['best', best]]);
      m = Math.floor(m / 10);
      t.emit('peel', 5, `Drop it: n = ${S(m)}.`, digitViz(n0, peeled), [['n', m]]);
    }
    t.emit('return', 7, `Return the largest digit, ${S(best)}.`, digitViz(n0, peeled), [['answer', best]]);
    return best;
  },
  oracle: ({ n }) => {
    for (let d = 9; d > 0; d--) if (S(n).includes(S(d))) return d;
    return 0;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a whole number n (0 or more), return its largest digit.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'The largest digit, from 0 to 9.',
    intuition: 'Walk the digits with % 10 and / 10 and keep the biggest one seen so far.',
    bruteForce: 'Sort the list of digits and take the first.',
    optimal: 'Running maximum of n % 10 while dividing n by 10.',
    edgeCases: ['n = 0 → 0 (the loop never runs, and best starts at 0).', 'Repeated largest digits (9091) → 9 once.'],
    mistakes: ['Starting best at the first digit but forgetting n = 0.', 'Returning the last digit instead of the largest.'],
    hints: ['How do you visit every digit?', 'What do you keep from one digit to the next?'],
    interview: 'A running max over digits is the same pattern as over an array; say so.',
  },
  examples: [
    { name: 'Typical', raw: { n: '4528' }, why: 'The largest digit is in the middle.' },
    { name: 'Zero', raw: { n: '0' }, why: 'No loop passes: answer 0.' },
    { name: 'Repeated nines', raw: { n: '909' }, why: 'Ties and zeros between them.' },
  ],
  generate: genSmall,
};

// ───────────────────────────── Armstrong number ─────────────────────────────

const ARMSTRONG = [0, 1, 5, 9, 153, 370, 371, 407, 1634, 8208, 9474, 54748, 92727, 93084, 548834, 1741725, 4210818, 9800817, 9926315, 24678050, 24678051, 88593477, 146511208, 472335975, 534494836, 912985153];

const armBrute: Approach<In, boolean> = {
  key: 'brute',
  name: 'Work on the text of the number',
  idea: 'Write the number as text: its length is the digit count, and each character is a digit. Add up each digit raised to that count and compare with n. Simple, but it copies the number into text.',
  listing: `function solve({ n }) {
  const text = String(n);
  let sum = 0;
  for (const ch of text) {
    sum += Number(ch) ** text.length;
  }
  return sum === n;
}`,
  syntaxLines: [6, 8],
  notes: [
    fnNote('decides whether n is an Armstrong number'),
    N(2, 'Writes the number as text.', 'The text\'s length is the digit count, and its characters are the digits.', 'String(n) gives the decimal digits as text.', 'Counting and peeling digits with arithmetic avoids the copy.', 'Quick digit work when memory is not a concern.'),
    N(3, 'Starts the sum of powers at 0.', 'No digit has been added yet.', 'A let that grows in the loop.', 'reduce over the characters works too.', 'Accumulating a total.'),
    N(4, 'Visits each digit character.', 'Every digit contributes to the sum.', 'for…of over the string.', 'An index loop works the same.', 'Scanning every character.'),
    N(5, 'Adds this digit raised to the number of digits.', 'An Armstrong number equals the sum of its digits, each raised to the digit count.', 'Number(ch) is the digit, ** is the power, text.length the count.', 'Math.pow gives the same.', 'Digit-power sums.'),
    N(7, 'Answers whether that sum equals n.', 'That equality is the definition.', 'Number comparison.', 'Nothing else needed.', 'Checking a definition.'),
  ],
  complexity: { time: 'O(d)', space: 'O(d)', reason: 'One power per digit (d ≤ 10 here) and a text copy of the number.' },
  run({ n }, t) {
    const text = S(n);
    const ds = digitsOf(n);
    t.emit('text', 2, `As text: "${text}", ${S(text.length)} digits.`, listViz(ds), [['text', text]]);
    let sum = 0;
    t.emit('init', 3, 'sum = 0: nothing added yet.', listViz(ds), [['sum', 0]]);
    ds.forEach((d, i) => {
      t.emit('visit', 4, `Digit ${S(d)} at position ${S(i)}.`, listViz(ds, [i]), [['ch', S(d)]]);
      sum += d ** text.length;
      t.emit('add', 5, `Add ${S(d)}^${S(text.length)} = ${S(d ** text.length)}: sum = ${S(sum)}.`, listViz(ds, [i]), [['sum', sum]]);
    });
    const ok = sum === n;
    t.emit('return', 7, ok ? `${S(sum)} equals n: Armstrong.` : `${S(sum)} is not ${S(n)}: not Armstrong.`, listViz(ds), [['answer', ok]]);
    return ok;
  },
};

export const armstrongNumber: AlgorithmDef<In, boolean> = {
  id: 'armstrong-number',
  title: 'Is the number an Armstrong number?',
  source: credit(937, 'Check if the Number is Armstrong', 50, 'check-if-the-number-if-armstrong'),
  family: 'math',
  catalogueIds: ['t0937'],
  ...oneNumber(0, 1_000_000_000, 'A whole number from 0 to 1,000,000,000.'),
  optimalName: 'Count digits, then sum powers, with arithmetic',
  approaches: [armBrute],
  listing: `function solve({ n }) {
  let d = 0;
  for (let m = n; m > 0; m = Math.floor(m / 10)) {
    d++;
  }
  let sum = 0;
  for (let m = n; m > 0; m = Math.floor(m / 10)) {
    sum += (m % 10) ** d;
  }
  return sum === n;
}`,
  syntaxLines: [5, 9, 11],
  notes: [
    fnNote('decides whether n is an Armstrong number'),
    N(2, 'Starts the digit count at 0.', 'The power each digit is raised to is the number of digits, so that comes first.', 'A let counted up by the first loop.', 'Math.floor(Math.log10(n)) + 1 gives it in one step (but needs n = 0 handled).', 'Counting digits.'),
    N(3, 'Walks a copy m of n, dropping one digit per pass.', 'Each pass is one digit; n itself is kept for the final comparison.', 'm starts at n, the loop runs while m > 0, and each step divides m by 10.', 'A while loop on a copy is the same thing.', 'Digit loops that must not change the input.'),
    N(4, 'Counts one digit.', 'One pass of the loop is one digit.', 'd++ adds one to the digit count.', 'Nothing simpler.', 'Counting loop passes.'),
    N(6, 'Starts the sum of powers at 0.', 'No digit added yet.', 'A let that grows in the second loop.', 'One loop could not do it: d must be known before any power.', 'Accumulating a total.'),
    N(7, 'Walks the digits again from the right.', 'Now that d is known, each digit can be raised to it.', 'Same loop shape as before, on a fresh copy.', 'Storing digits in a list during the first pass would save a pass but cost memory.', 'A second pass once a global value is known.'),
    N(8, 'Adds the last digit of m raised to the power d.', 'The definition sums every digit to the power of the digit count.', 'm % 10 is the digit; ** d is the power.', 'Math.pow gives the same.', 'Digit-power sums.'),
    N(10, 'Answers whether the sum equals n.', 'That equality is the definition of an Armstrong number.', 'Number comparison; for n = 0 both are 0.', 'Nothing else needed.', 'Checking a definition.'),
  ],
  complexity: { time: 'O(d)', space: 'O(1)', reason: 'Two passes over the d digits (d ≤ 10) and a few numbers kept.' },
  run({ n }, t) {
    let d = 0;
    t.emit('init-d', 2, 'd = 0: first count how many digits n has.', digitViz(n, 0), [['n', n], ['d', 0]]);
    let m = n;
    for (;;) {
      t.emit('count?', 3, m > 0 ? `m = ${S(m)} still has digits.` : `m is 0: n has ${S(d)} digits.`, digitViz(n, d), [['m', m], ['d', d]]);
      if (m <= 0) break;
      d++;
      t.emit('count', 4, `Digit count d = ${S(d)}.`, digitViz(n, d), [['d', d]]);
      m = Math.floor(m / 10);
    }
    let sum = 0;
    t.emit('init', 6, `sum = 0; each digit will be raised to the power ${S(d)}.`, digitViz(n, 0), [['sum', 0], ['d', d]]);
    m = n;
    let peeled = 0;
    for (;;) {
      t.emit('loop', 7, m > 0 ? `m = ${S(m)}: take its last digit.` : 'm is 0: every digit has been added.', digitViz(n, peeled), [['m', m], ['sum', sum]]);
      if (m <= 0) break;
      const dg = m % 10;
      sum += dg ** d;
      peeled++;
      t.emit('add', 8, `Add ${S(dg)}^${S(d)} = ${S(dg ** d)}: sum = ${S(sum)}.`, digitViz(n, peeled), [['sum', sum]]);
      m = Math.floor(m / 10);
    }
    const ok = sum === n;
    t.emit('return', 10, ok ? `${S(sum)} equals n: Armstrong.` : `${S(sum)} is not ${S(n)}: not Armstrong.`, digitViz(n, peeled), [['answer', ok]]);
    return ok;
  },
  oracle: ({ n }) => ARMSTRONG.includes(n) || (n > 0 && n < 10),
  format: (o) => S(o),
  teaching: {
    statement: 'A number is an Armstrong number when the sum of its digits, each raised to the power of how many digits it has, equals the number itself. Given a whole number n (0 or more), decide whether it is one. For example 153 = 1³ + 5³ + 3³.',
    inputFormat: 'One whole number n, typed in the box.',
    outputFormat: 'true if n is an Armstrong number, otherwise false.',
    intuition: 'The power depends on the digit count, so count the digits first, then sum the powers in a second pass.',
    bruteForce: 'Use String(n): its length is the count, its characters the digits.',
    optimal: 'Two arithmetic passes: one counts digits, one sums digit^count.',
    edgeCases: ['Every single digit 0–9 is an Armstrong number (d¹ = d).', 'Large n (up to 10⁹, ten digits) still needs only ten powers.'],
    mistakes: ['Always cubing the digits (that only fits three-digit numbers).', 'Changing n while counting and then comparing the sum with 0.'],
    hints: ['What power is each digit raised to?', 'Can you know that power before you have seen all the digits?'],
    interview: 'Say why two passes are needed (the exponent depends on all digits); mention that the list of Armstrong numbers is finite.',
  },
  examples: [
    { name: 'Armstrong', raw: { n: '153' }, why: '1 + 125 + 27 = 153.' },
    { name: 'Not Armstrong', raw: { n: '12' }, why: '1 + 4 = 5, not 12.' },
    { name: 'Zero', raw: { n: '0' }, why: 'No digits are summed: 0 = 0.' },
    { name: 'Four digits', raw: { n: '9474' }, why: 'Each digit raised to the 4th power.' },
  ],
  generate(rand) {
    if (rand() < 0.4) return { n: S(ARMSTRONG[randInt(rand, 0, ARMSTRONG.length - 1)] ?? 0) };
    return { n: S(randInt(rand, 0, rand() < 0.5 ? 9999 : 1_000_000_000)) };
  },
};
