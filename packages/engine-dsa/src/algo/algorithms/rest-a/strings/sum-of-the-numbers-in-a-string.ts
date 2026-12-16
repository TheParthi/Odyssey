import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, gfg, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX = 24;
const MAX_RUN = 6;

const header = solveNote(
  'adds up every maximal run of digits in s, each run read as one whole number',
  's, a mix of lowercase letters and digits',
  'A plain function: one pass over the text and a running total, nothing that needs a class.',
  'Pulling the numbers out of mixed text: totals from a log line, quantities from a code.',
);

function parseMixed(raw: string | undefined, field: string): Parsed<string> {
  const s = (raw ?? '').trim();
  if (s.length === 0) return err(field, 'Enter at least one character (letters a–z and digits 0–9).');
  if (s.length > MAX) return err(field, `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
  if (!/^[a-z0-9]+$/.test(s)) return err(field, 'Only lowercase letters a–z and digits 0–9 are accepted.');
  const long = (s.match(/\d+/g) ?? []).find((r) => r.length > MAX_RUN);
  if (long !== undefined) return err(field, `The digit run "${long}" is longer than ${String(MAX_RUN)} digits.`);
  return { ok: true, input: s };
}

export const sumOfTheNumbersInAString = problem<In, number>({
  id: 'sum-of-the-numbers-in-a-string',
  title: 'Sum of the Numbers in a String',
  source: restCredit(1033, 'Sum of the Numbers in a String', [
    tufPage('sum-of-the-numbers-in-a-string', 'Sum of the Numbers in a String'),
    gfg('sum-of-numbers-in-string-1587115621', 'Sum of numbers in string', 'related'),
  ]),
  family: 'string',
  catalogueIds: ['t1033'],
  fields: [{ name: 's', label: 'Text s', hint: `1 to ${String(MAX)} lowercase letters and digits, such as ab12c3.` }],
  limits: `1–${String(MAX)} characters, lowercase letters and digits only; each run of digits at most ${String(MAX_RUN)} long. (The original allows up to 100,000 characters; the short limit keeps every step readable and every number small.)`,
  parse(raw): Parsed<In> {
    const s = parseMixed(raw['s'], 's');
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    let total = 0;
    for (const run of s.split(/[a-z]+/)) if (run !== '') total += parseInt(run, 10);
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const done = i === null ? [] : Array.from({ length: Math.min(i, input.s.length) }, (_, k) => k);
    const rows = [{ label: 's', text: input.s, hot: i === null || i >= input.s.length ? [] : [i], done }];
    if (typeof v['cur'] === 'string') rows.push({ label: 'cur', text: v['cur'], hot: [], done: [] });
    if (Array.isArray(v['parts'])) rows.push({ label: 'runs', text: (v['parts'] as string[]).join('+'), hot: [], done: [] });
    if (typeof v['num'] === 'number') rows.push({ label: 'num', text: S(v['num']), hot: [], done: [] });
    if (typeof v['total'] === 'number') rows.push({ label: 'total', text: S(v['total']), hot: [], done: [] });
    return textViz(rows);
  },
  brute: {
    name: 'Cut out each run of digits, then add them',
    idea: 'Walk the text collecting digits into a piece of text; a letter closes the current piece and stores it in a list. Afterwards turn every stored piece into a number and add them up. Correct, but it keeps all the pieces in memory.',
    watch: ['i', 'cur', 'parts', 'k', 'total'],
    listing: `function solve({ s }) {
  const parts = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] >= '0' && s[i] <= '9') {
      cur += s[i];
    } else if (cur !== '') {
      parts.push(cur);
      cur = '';
    }
  }
  if (cur !== '') {
    parts.push(cur);
  }
  let total = 0;
  for (let k = 0; k < parts.length; k++) {
    total += Number(parts[k]);
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates an empty list for the runs of digits.', 'Each finished run is stored here and added up at the end.', 'An array of digit texts such as "12" and "3".', 'Adding each run as soon as it ends avoids the list; that is the optimal version.', 'Splitting text into tokens before using them.'),
      N(3, 'Starts with an empty current run.', 'Digits are collected here until a letter ends the run.', 'A text that grows one digit at a time.', 'Remembering only the start index of the run and slicing later also works.', 'Building a token character by character.'),
      N(4, 'Visits every character of s in order.', 'Every digit belongs to some run, and every letter may end one.', 'i runs from 0 to s.length - 1.', 'A regular expression could find the runs, but hides the scan being taught.', 'A left-to-right tokenising scan.'),
      N(5, 'Checks whether this character is a digit.', 'Digits extend the current run; letters do not.', 'Compares the character with "0" and "9"; single characters compare by code.', 'A test such as /\\d/.test(s[i]) does the same with more machinery.', 'Classifying characters while scanning.'),
      N(6, 'Adds the digit to the end of the current run.', 'Consecutive digits form one number, so they stay together.', 'Text concatenation, so "1" then "2" gives "12".', 'Building the number arithmetically avoids text; the optimal version does that.', 'Growing a token while its characters keep coming.'),
      N(7, 'On a letter, checks whether a run has just ended.', 'A letter right after digits closes that run; a letter after a letter closes nothing.', 'The branch runs only when the character is not a digit and cur holds something.', 'Pushing even empty runs would need them filtered out later.', 'Detecting the end of a token.'),
      N(8, 'Stores the finished run in the list.', 'The run is complete, so it can be kept for adding later.', 'parts.push appends the text.', 'Converting it to a number right here would save the list.', 'Collecting tokens.'),
      N(9, 'Empties the current run.', 'The next digit, if any, starts a new number.', 'cur goes back to the empty text.', 'Forgetting this line would glue separate numbers together.', 'Resetting a token buffer.'),
      N(12, 'Checks whether the text ended in the middle of a run.', 'If the last character is a digit, no letter came to close the final run.', 'Tests whether cur still holds digits.', 'Appending a sentinel letter to s would also flush it, at the cost of a copy.', 'The flush after any tokenising loop.'),
      N(13, 'Stores the final run.', 'Without this the last number would be lost.', 'parts.push appends it.', 'Nothing simpler keeps the last run.', 'Flushing the last token.'),
      N(15, 'Starts the total at 0.', 'The runs are added to it one by one.', 'A running sum that stays 0 if no run was found.', 'parts.reduce could add them in one expression.', 'Summing a list of values collected earlier.'),
      N(16, 'Visits every stored run.', 'Each run contributes its value to the total.', 'k runs over the list\'s indices.', 'A for...of loop reads the same.', 'A second pass over collected tokens.'),
      N(17, 'Converts the run to a number and adds it.', 'Runs are text; the sum needs their numeric value.', 'Number("007") is 7, so leading zeros do no harm.', 'parseInt(parts[k], 10) gives the same value.', 'Turning tokens into values.'),
      N(19, 'Returns the total of all runs.', 'Every run was stored and added exactly once.', 'total is 0 when the text has no digits.', 'Returning the list would answer a different question.', 'The end of a tokenise-then-sum process.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character is visited once and each run added once, but the runs are all stored, up to about n characters of text.' },
  },
  optimal: {
    name: 'One pass with a number being built',
    idea: 'Build the current number arithmetically: a digit d turns num into num × 10 + d. A letter means the number is finished, so add it to the total and reset num to 0. Add whatever is left at the end. Nothing is stored but two numbers.',
    watch: ['i', 'c', 'num', 'total'],
    listing: `function solve({ s }) {
  let total = 0;
  let num = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 48 && c <= 57) {
      num = num * 10 + (c - 48);
    } else {
      total += num;
      num = 0;
    }
  }
  return total + num;
}`,
    notes: [
      header,
      N(2, 'Starts the total at 0.', 'Finished numbers are added to it as soon as they end.', 'A running sum, grown each time a letter closes a number.', 'Collecting the numbers first would need a list; this needs none.', 'A running total during a scan.'),
      N(3, 'Starts the number being built at 0.', 'Before any digit, the current number is empty, which adds 0.', 'num grows one digit at a time.', 'Using text and converting later needs more memory.', 'Building a number from its digits.'),
      N(4, 'Visits every character of s once.', 'Each digit extends a number and each letter may end one.', 'i runs from 0 to s.length - 1.', 'Splitting on letters would make a list of pieces first.', 'A single-pass parser.'),
      N(5, 'Reads the character\'s code.', 'Digits 0–9 have the codes 48–57, so a code tells both "is it a digit" and "which digit".', 'charCodeAt returns a whole number for the character at i.', 'Comparing characters directly also works, but the digit value then needs a second step.', 'Byte-level parsing of text.'),
      N(6, 'Checks whether the character is a digit.', 'Only digits extend the current number.', 'Codes 48 to 57 are "0" to "9".', 'A letter test would need both ends of a–z instead.', 'Classifying characters during a parse.'),
      N(7, 'Appends this digit to the number.', 'Multiplying by 10 shifts the digits read so far one place left.', 'c - 48 is the digit\'s value; leading zeros keep num at 0.', 'Text concatenation then Number() does the same with a copy.', 'Reading a whole number digit by digit.'),
      N(9, 'Adds the finished number to the total.', 'A letter ends whatever number came before it.', 'If no digits came before, num is 0 and nothing changes.', 'Checking num > 0 first would skip a harmless addition.', 'Closing a token in a streaming parser.'),
      N(10, 'Resets the number for the next run.', 'The next digit starts a fresh number.', 'num becomes 0, the value of "no digits yet".', 'Forgetting it would glue numbers across letters.', 'Resetting an accumulator after a token.'),
      N(13, 'Returns the total plus any number still being built.', 'If the text ends with digits, that last number has not been added yet.', 'num is 0 when the text ends with a letter.', 'A sentinel letter at the end would avoid the + num.', 'The final flush of a streaming parser.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n characters is looked at once; only the total, the current number and the index are kept.' },
  },
  teaching: {
    statement: 'A text is made of lowercase letters and digits. Every maximal block of consecutive digits is one whole number. Return the sum of all those numbers, or 0 if there are no digits.',
    inputFormat: 's: lowercase letters a–z and digits 0–9, with no spaces.',
    outputFormat: 'One whole number: the sum.',
    intuition: 'Letters act as separators. Read digits into a number until a letter arrives, then bank that number and start again. The only trap is the last number, which no letter closes.',
    bruteForce: 'Cut the text into digit runs, store them, then convert and add: O(n) time but O(n) extra memory.',
    optimal: 'Build each number arithmetically while scanning and add it the moment a letter ends it: O(n) time, O(1) memory.',
    edgeCases: ['A single character: one digit gives its value, one letter gives 0.', 'No digits at all: the sum is 0.', 'Text ending in digits: the last number must still be added.', 'Leading zeros such as 007 count as 7.', 'Very long inputs (100,000 characters) need the single pass, and long digit runs can overflow a 32-bit int in the original.'],
    mistakes: ['Adding single digits (1 + 2) instead of the number 12.', 'Forgetting the number at the very end of the text.', 'Not resetting the current number after a letter, gluing two numbers together.'],
    hints: ['When does a number end?', 'How do you turn the digits 1, 2, 3 read one after another into 123 without text?'],
    interview: 'Ask how long a digit run can be: in the original a run can overflow a 32-bit int, so mention using a 64-bit type or big numbers. Then give the one-pass accumulate-and-flush parse.',
  },
  examples: [
    { name: 'Several numbers between letters', raw: { s: 'ab12cd3e45' }, why: '12 + 3 + 45 = 60; runs of two digits must stay whole.' },
    { name: 'Ends in digits', raw: { s: 'x7yy310' }, why: 'The last number, 310, is closed by the end of the text, not a letter: 7 + 310 = 317.' },
    { name: 'One character', raw: { s: '9' }, why: 'The smallest case: a single digit is a number on its own.' },
    { name: 'No digits', raw: { s: 'qwerty' }, why: 'Nothing to add, so the answer is 0.' },
    { name: 'Leading zeros', raw: { s: 'a007b20c' }, why: '007 is 7, so the sum is 7 + 20 = 27.' },
  ],
  generate(rand) {
    const letters = 'abcxyz';
    let s = '';
    const target = rand() < 0.2 ? 1 : randInt(rand, 1, MAX);
    while (s.length < target) {
      if (rand() < 0.5) {
        const len = Math.min(randInt(rand, 1, MAX_RUN), target - s.length);
        for (let k = 0; k < len; k++) s += S(randInt(rand, 0, 9));
        if (s.length < target) s += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
      } else {
        s += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
      }
    }
    return { s };
  },
});
