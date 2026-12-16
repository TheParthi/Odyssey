import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly num: number;
}

const header = solveNote(
  'returns the English words for a whole number from 0 to 9999',
  'num',
  'A plain function fits: one number goes in, one phrase comes out.',
  'Writing amounts in words, as on a cheque or a spoken announcement.',
);

const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** The four digit places, lit once the listing has taken that place apart. */
function picture(v: Vars, input: In): Viz {
  const text = String(input.num).padStart(4, '0');
  const hot: number[] = [];
  if (typeof v['thousands'] === 'number') hot.push(0);
  if (typeof v['hundreds'] === 'number') hot.push(1);
  if (typeof v['tensDigit'] === 'number' || typeof v['lastTwo'] === 'number') hot.push(2, 3);
  const words = Array.isArray(v['words']) ? v['words'].filter((w): w is string => typeof w === 'string').join(' ') : '';
  return textViz(
    [
      { label: 'num', text, hot },
      { label: 'words', text: words === '' ? '-' : words },
    ],
    'thousands, hundreds, tens, ones (lit once taken apart); the words built so far',
  );
}

export const convertDigitsNumbersToWords = problem<In, string>({
  id: 'convert-digits-numbers-to-words',
  title: 'Convert Digits/Numbers to Words',
  source: restCredit(926, 'Convert Digits/Numbers to Words', [tufPage('convert-digits-numbers-to-words', 'Convert Digits/Numbers to Words')]),
  family: 'string',
  catalogueIds: ['t0926'],
  fields: [{ name: 'num', label: 'Number', hint: 'One whole number from 0 to 9999.' }],
  limits: 'num is a whole number from 0 to 9999 (the same range as the original).',
  parse(raw): Parsed<In> {
    const n = intValue(raw['num'], 'num', 0, 9999);
    if (!n.ok) return n;
    return { ok: true, input: { num: n.input } };
  },
  oracle({ num }) {
    const say = (n: number): string => {
      if (n < 20) return SMALL[n] ?? '';
      if (n < 100) return [TENS[Math.floor(n / 10)] ?? '', n % 10 === 0 ? '' : say(n % 10)].filter((w) => w !== '').join(' ');
      if (n < 1000) return [say(Math.floor(n / 100)), 'hundred', n % 100 === 0 ? '' : say(n % 100)].filter((w) => w !== '').join(' ');
      return [say(Math.floor(n / 1000)), 'thousand', n % 1000 === 0 ? '' : say(n % 1000)].filter((w) => w !== '').join(' ');
    };
    return say(num);
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Peel off places by repeated subtraction',
    idea: 'Find how many thousands, hundreds and tens the number holds by subtracting 1000, then 100, then 10 for as long as it fits and counting the subtractions; whatever is left is the ones digit. Then say each place in turn. Simple, but it spins up to 9 times per place instead of dividing once.',
    watch: ['ones', 'tens', 'rest', 'thousands', 'hundreds', 'tensDigit', 'words'],
    listing: `function solve({ num }) {
  const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  if (num === 0) {
    return 'zero';
  }
  let rest = num;
  let thousands = 0;
  while (rest >= 1000) {
    rest -= 1000;
    thousands++;
  }
  let hundreds = 0;
  while (rest >= 100) {
    rest -= 100;
    hundreds++;
  }
  let tensDigit = 0;
  while (rest >= 10) {
    rest -= 10;
    tensDigit++;
  }
  const words = [];
  if (thousands > 0) {
    words.push(ones[thousands], 'thousand');
  }
  if (hundreds > 0) {
    words.push(ones[hundreds], 'hundred');
  }
  if (tensDigit === 1) {
    words.push(ones[10 + rest]);
  } else if (tensDigit > 1) {
    words.push(tens[tensDigit]);
  }
  if (tensDigit !== 1 && rest > 0) {
    words.push(ones[rest]);
  }
  return words.join(' ');
}`,
    notes: [
      header,
      N(2, 'Lists the words for 0 to 19, ones.', 'Numbers below twenty have their own irregular names (eleven, twelve, the teens).', 'Index n holds the word for n, so ones[7] is "seven" and ones[13] is "thirteen".', 'Building teen words from "-teen" fails on eleven, twelve, thirteen and fifteen.', 'Lookup tables for irregular names.'),
      N(3, 'Lists the words for the tens, tens.', 'Twenty to ninety each have one name, used before the ones word.', 'Index d holds the word for d tens; slots 0 and 1 stay empty because 0–19 come from ones.', 'Spelling "twen-", "thir-" by rule breaks on forty and fifty.', 'Lookup tables indexed by a digit.'),
      N(4, 'Checks for zero.', 'Zero is the only number whose name is not built from places: every place below would say nothing.', 'A single comparison with 0.', 'Letting the code run would return an empty string, which is wrong.', 'Handling the one special value first.'),
      N(5, 'Returns the word "zero" at once.', 'There are no places to say, so the answer is the single word.', 'The literal word, ending the function.', 'ones[0] gives the same word.', 'An early return for a special case.'),
      N(7, 'Copies num into rest, the part not yet taken apart.', 'Each place is subtracted out of rest in turn.', 'A plain copy; num itself stays as given.', 'Changing num directly works too but loses the original value.', 'A working copy that shrinks as it is consumed.'),
      N(8, 'Starts the thousands count at 0.', 'It counts how many times 1000 fits into num.', 'It grows once per subtraction below.', 'Math.floor(num / 1000) finds it in one step; the optimal version does that.', 'Counting by repeated subtraction.'),
      N(9, 'Repeats while at least 1000 is left.', 'Each pass takes away one thousand.', 'The loop runs at most 9 times because num is at most 9999.', 'Division would avoid the loop entirely.', 'Division done the slow way, as children first learn it.'),
      N(10, 'Takes 1000 away from rest.', 'That thousand is now counted and no longer belongs to the lower places.', 'rest shrinks by 1000.', 'rest % 1000 removes all thousands at once.', 'Repeated subtraction.'),
      N(11, 'Counts one more thousand.', 'The number of subtractions is the thousands digit.', 'thousands grows by one.', 'Nothing simpler counts the passes.', 'Counting loop passes.'),
      N(13, 'Starts the hundreds count at 0.', 'It counts how many hundreds are left after the thousands.', 'It grows once per subtraction below.', 'Math.floor(rest / 100) gives it at once.', 'Counting by repeated subtraction.'),
      N(14, 'Repeats while at least 100 is left.', 'Each pass takes away one hundred.', 'rest is below 1000 now, so at most 9 passes.', 'Division would avoid the loop.', 'Peeling the next place off a number.'),
      N(15, 'Takes 100 away from rest.', 'That hundred is counted and leaves the lower places.', 'rest shrinks by 100.', 'rest % 100 removes all hundreds at once.', 'Repeated subtraction.'),
      N(16, 'Counts one more hundred.', 'The number of subtractions is the hundreds digit.', 'hundreds grows by one.', 'Nothing simpler counts the passes.', 'Counting loop passes.'),
      N(18, 'Starts the tens count at 0.', 'It counts how many tens are left after the hundreds.', 'It grows once per subtraction below.', 'Math.floor(rest / 10) gives it at once.', 'Counting by repeated subtraction.'),
      N(19, 'Repeats while at least 10 is left.', 'Each pass takes away one ten; what remains is the ones digit.', 'rest is below 100 now, so at most 9 passes.', 'Division would avoid the loop.', 'Peeling the last place but one.'),
      N(20, 'Takes 10 away from rest.', 'That ten is counted; rest ends as the ones digit.', 'rest shrinks by 10.', 'rest % 10 gives the ones digit directly.', 'Repeated subtraction.'),
      N(21, 'Counts one more ten.', 'The number of subtractions is the tens digit.', 'tensDigit grows by one.', 'Nothing simpler counts the passes.', 'Counting loop passes.'),
      N(23, 'Starts the list of words, words.', 'Words are collected in order and joined with single spaces at the end.', 'An empty array; push adds to its end.', 'Gluing strings with + needs care to avoid double or trailing spaces.', 'Collecting parts, then joining once.'),
      N(24, 'Checks whether there is a thousands place to say.', 'A zero thousands digit is silent: 512 has no "zero thousand".', 'Compares the count with 0.', 'Always saying the place would produce "zero thousand".', 'Skipping empty places.'),
      N(25, 'Adds the thousands digit\'s word and "thousand".', 'That is how the place is spoken, for example "four thousand".', 'push takes two words at once, in order.', 'Two separate pushes do the same.', 'Naming a digit followed by its place.'),
      N(27, 'Checks whether there is a hundreds place to say.', 'A zero hundreds digit is silent: 4017 has no "zero hundred".', 'Compares the count with 0.', 'Always saying it would produce "zero hundred".', 'Skipping empty places.'),
      N(28, 'Adds the hundreds digit\'s word and "hundred".', 'That is how the place is spoken, for example "seven hundred".', 'push takes two words at once, in order.', 'No "and" is added, as the problem asks.', 'Naming a digit followed by its place.'),
      N(30, 'Checks for a teen: tens digit exactly 1.', 'Ten to nineteen are single irregular words, not "ten" plus a digit.', 'Compares tensDigit with 1.', 'Testing the last two digits below 20 is the same idea.', 'Spotting the irregular range of a number system.'),
      N(31, 'Adds the teen word for the last two digits.', 'The last two digits are 10 + rest, which ones names directly.', 'ones[10 + rest], for example ones[17] for seventeen.', 'A separate teens table indexed by rest would work too.', 'Looking up an irregular name.'),
      N(32, 'Handles a tens digit of 2 or more.', 'Twenty to ninety have their own word, said before the ones digit.', 'This branch runs only when the teen test failed.', 'A tensDigit of 0 says nothing, so it needs no branch.', 'Choosing between regular and irregular names.'),
      N(33, 'Adds the tens word, such as "fifty".', 'It is the spoken name of the tens place.', 'tens[tensDigit] from the table.', 'Spelling it by rule fails on forty and fifty.', 'Looking up a place name.'),
      N(35, 'Checks whether a ones word is still needed.', 'Teens already named the ones digit, and a zero ones digit is silent.', 'Both conditions must hold.', 'Testing rest > 0 alone would say "seventeen seven".', 'Avoiding double-counting a digit.'),
      N(36, 'Adds the ones digit\'s word.', 'It is the last part of the phrase, as in "fifty two".', 'ones[rest], where rest is now 1 to 9.', 'No hyphen is added; the problem wants single spaces.', 'Naming the final digit.'),
      N(38, 'Returns the words joined by single spaces.', 'The problem wants one lowercase phrase with single spaces.', 'join(\' \') puts one space between consecutive words and none at the ends.', 'Building with += would need trimming.', 'Joining collected parts once at the end.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Each subtraction loop runs at most 9 times and at most 8 words are produced, whatever the number.' },
  },
  optimal: {
    name: 'Split the places with division, then look up each word',
    idea: 'Read the thousands digit as num / 1000, the hundreds digit as (num / 100) % 10, and the last two digits as num % 100, each in one step. Say thousands and hundreds with their place word, then the last two digits as a teen, a tens word with an optional ones word, or a single small word.',
    watch: ['small', 'tens', 'words', 'thousands', 'hundreds', 'lastTwo'],
    listing: `function solve({ num }) {
  const small = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  if (num === 0) {
    return 'zero';
  }
  const words = [];
  const thousands = Math.floor(num / 1000);
  const hundreds = Math.floor(num / 100) % 10;
  const lastTwo = num % 100;
  if (thousands > 0) {
    words.push(small[thousands], 'thousand');
  }
  if (hundreds > 0) {
    words.push(small[hundreds], 'hundred');
  }
  if (lastTwo >= 20) {
    words.push(tens[Math.floor(lastTwo / 10)]);
    if (lastTwo % 10 > 0) {
      words.push(small[lastTwo % 10]);
    }
  } else if (lastTwo > 0) {
    words.push(small[lastTwo]);
  }
  return words.join(' ');
}`,
    notes: [
      header,
      N(2, 'Lists the words for 0 to 19, small.', 'Every number below twenty has its own name, including the irregular teens.', 'Index n holds the word for n, so small[12] is "twelve".', 'Deriving teens from "-teen" breaks on eleven, twelve, thirteen and fifteen.', 'Lookup tables for irregular names.'),
      N(3, 'Lists the words for twenty to ninety, tens.', 'Each tens digit from 2 to 9 has one name.', 'Index d holds the word for d tens; slots 0 and 1 stay empty because small covers 0–19.', 'A Map from digit to word works the same.', 'Lookup tables indexed by a digit.'),
      N(4, 'Checks for zero.', 'Zero is the only number whose places are all silent, so the place rules would say nothing.', 'A single comparison with 0.', 'Without it the function would return an empty string.', 'Handling the one special value first.'),
      N(5, 'Returns the word "zero" at once.', 'The whole answer is that single word.', 'The literal word ends the function.', 'small[0] is the same word.', 'An early return for a special case.'),
      N(7, 'Starts the list of words, words.', 'Words are collected in order and joined with single spaces once at the end.', 'An empty array; push appends.', 'Building a string with + risks double or trailing spaces.', 'Collecting parts, then joining once.'),
      N(8, 'Reads the thousands digit.', 'It decides whether "… thousand" is said and which digit word goes first.', 'Whole-number division by 1000; num is at most 9999, so it is 0 to 9.', 'Repeated subtraction finds it in up to 9 steps; this takes one.', 'Extracting a digit by division.'),
      N(9, 'Reads the hundreds digit.', 'It decides whether "… hundred" is said.', 'Divide by 100 to drop the last two digits, then % 10 keeps only the hundreds digit.', 'String(num).padStart(4, "0")[1] reads it as text instead.', 'Extracting a middle digit: divide, then take the remainder.'),
      N(10, 'Reads the last two digits as one number, lastTwo.', 'English names 0–99 as a unit: a teen word, or a tens word plus a ones word.', 'num % 100 keeps the remainder after whole hundreds.', 'Reading tens and ones separately needs an extra teen check.', 'Taking the low digits with a remainder.'),
      N(11, 'Checks whether there is a thousands place to say.', 'A zero thousands digit is silent.', 'Compares the digit with 0.', 'Always saying it would give "zero thousand".', 'Skipping empty places.'),
      N(12, 'Adds the thousands digit\'s word and "thousand".', 'That is how the place is spoken, for example "six thousand".', 'push adds both words in order.', 'Two separate pushes do the same.', 'Naming a digit followed by its place.'),
      N(14, 'Checks whether there is a hundreds place to say.', 'A zero hundreds digit is silent, as in 4017.', 'Compares the digit with 0.', 'Always saying it would give "zero hundred".', 'Skipping empty places.'),
      N(15, 'Adds the hundreds digit\'s word and "hundred".', 'That is how the place is spoken, for example "three hundred".', 'push adds both words in order; no "and" follows.', 'British style would add "and" here; the problem forbids it.', 'Naming a digit followed by its place.'),
      N(17, 'Checks whether the last two digits are 20 or more.', 'From twenty up, the name is a tens word, maybe followed by a ones word.', 'One comparison picks the naming rule.', 'Checking the tens digit for 2 or more is the same test.', 'Choosing between regular and irregular names.'),
      N(18, 'Adds the tens word, such as "eighty".', 'It is the first word of a number from 20 to 99.', 'tens[Math.floor(lastTwo / 10)] reads the tens digit and looks up its name.', 'A switch on the digit would be longer.', 'Looking up a place name by digit.'),
      N(19, 'Checks whether the ones digit is non-zero.', 'Eighty is said alone; eighty four needs "four" after it.', 'lastTwo % 10 is the ones digit.', 'Always adding it would give "eighty zero".', 'Skipping a silent digit.'),
      N(20, 'Adds the ones word, such as "four".', 'It completes a number like eighty four.', 'small[lastTwo % 10] names the ones digit.', 'No hyphen is used; the problem asks for single spaces.', 'Naming the final digit.'),
      N(22, 'Handles last two digits from 1 to 19.', 'Each of these has one word of its own, teens included.', 'This branch runs only when lastTwo is below 20; zero is silent and skipped.', 'A separate teens branch would split this into two lookups for no gain.', 'Covering the irregular range with one table.'),
      N(23, 'Adds the single word for lastTwo, such as "seventeen".', 'Numbers below twenty are named by one word.', 'small[lastTwo] from the table.', 'Building "seven" + "teen" fails on several teens.', 'Looking up an irregular name.'),
      N(25, 'Returns the words joined by single spaces.', 'The answer must be one lowercase phrase with single spaces.', 'join(\' \') puts one space between words and none at the ends.', 'Concatenating with += would need trimming afterwards.', 'Joining collected parts once at the end.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three divisions and at most a handful of table lookups and pushes, whatever the number; the tables have a fixed size.' },
  },
  teaching: {
    statement: 'Given a whole number from 0 to 9999, write it out in English words, all lowercase with a single space between words. Do not put "and" anywhere: 105 is "one hundred five".',
    inputFormat: 'num: one whole number from 0 to 9999.',
    outputFormat: 'One lowercase phrase with single spaces, for example "three thousand forty two".',
    intuition: 'A number up to 9999 is at most four places. Thousands and hundreds are said as "digit + place word" when they are not zero. The last two digits are said as one unit: below twenty they have their own word, from twenty up a tens word plus an optional ones word.',
    bruteForce: 'Count each place by subtracting 1000, 100 and 10 as many times as they fit, then name the places. Still constant time, but with up to 27 loop passes.',
    optimal: 'Split the places with division and remainder, then look the words up in two small tables: O(1) time and memory.',
    edgeCases: ['0 → "zero", the only number whose places are all silent.', 'Zeros in the middle are silent: 4017 → "four thousand seventeen", 2050 → "two thousand fifty".', 'Teens are single words: 310 → "three hundred ten", 13 → "thirteen".', '9999, the largest input → "nine thousand nine hundred ninety nine".'],
    mistakes: ['Saying "zero hundred" or "eighty zero" for zero digits.', 'Treating 10–19 as "ten" plus a ones word, giving "ten seven" for 17.', 'Leaving double or trailing spaces by gluing strings instead of joining a list.', 'Adding "and" after "hundred", which the problem forbids.'],
    hints: ['Which numbers below 100 have a name that is not built from a tens word and a ones word?', 'How do you read the hundreds digit of 4,736 with one division and one remainder?'],
    interview: 'Ask about "and", hyphens and capitals first. Then show the place split and the two tables; mention that extending to millions and billions repeats the same 0–999 routine with a scale word.',
  },
  examples: [
    { name: 'Teen after thousands', raw: { num: '4017' }, why: 'The hundreds digit is zero and silent, and 17 is a single teen word.' },
    { name: 'Zero', raw: { num: '0' }, why: 'The special case: every place is zero, so the answer is the word "zero".' },
    { name: 'The largest input', raw: { num: '9999' }, why: 'Every place is said, ending with a tens word and a ones word.' },
    { name: 'Round tens', raw: { num: '2050' }, why: 'The ones digit is zero, so "fifty" is said alone.' },
    { name: 'No tens digit', raw: { num: '706' }, why: 'The tens digit is zero, so the ones word comes straight after "hundred".' },
  ],
  generate(rand) {
    const r = rand();
    const num = r < 0.1 ? 0 : r < 0.3 ? randInt(rand, 1, 99) : r < 0.5 ? randInt(rand, 100, 999) : r < 0.6 ? randInt(rand, 1, 9) * 1000 + randInt(rand, 0, 19) : randInt(rand, 1000, 9999);
    return { num: S(num) };
  },
});
