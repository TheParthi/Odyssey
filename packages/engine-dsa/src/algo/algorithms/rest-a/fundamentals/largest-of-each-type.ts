import type { Parsed, SourceCredit, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly tokens: Array<number | string>;
}

const TITLE = 'Largest of Each Type (Odyssey original)';
const MAX_TOKENS = 12;
const BIG = 1000;
const WORDS = ['fig', 'pear', 'kiwi', 'plum', 'apple', 'mango', 'lime', 'banana', 'date', 'cherry'];

const source: SourceCredit = {
  credit: '"Largest of Each Type" — an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Generics)" row (t1062), which has no public statement. Not TakeUForward\'s problem; Odyssey\'s statement, data and code are its own.',
  links: [{ label: 'TakeUForward row: "Practice (Generics)" (topic only; no statement on the page)', url: 'https://takeuforward.org/practice/dsa/practice-generics', relation: 'related' }],
  opened: false,
};

const header = solveNote(
  'returns the largest number and the longest word among the tokens, using "none" when a type is missing',
  'tokens, a list in which each entry is either a whole number or a lower-case word',
  'The same "keep the best so far" walk is needed for two types with two different meanings of "bigger"; that is where generics help.',
  'Library code such as max, sort or a priority queue that must work for any element type.',
);

/** The tokens in a row with their types below, and the current best in the caption. */
function picture(v: Vars, input: In): Viz {
  const cells = [input.tokens.map(S), input.tokens.map((t) => (typeof t === 'number' ? 'number' : 'word'))];
  const best = v['best'];
  const x = v['x'];
  const tones = cells.map((row) => row.map((_, j) => (input.tokens[j] === x ? ('on' as const) : input.tokens[j] === best ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, {
    rowLabels: ['token', 'type'],
    colLabels: input.tokens.map((_, j) => S(j)),
    tones,
    depsLabel: `best so far: ${best === undefined || best === null ? 'none' : S(best)}`,
  });
}

export const largestOfEachType = problem<In, string>({
  id: 'largest-of-each-type',
  title: TITLE,
  source,
  family: 'array',
  catalogueIds: ['t1062'],
  fields: [{ name: 'tokens', label: 'Tokens', hint: `1 to ${S(MAX_TOKENS)} entries separated by commas: whole numbers from -${S(BIG)} to ${S(BIG)} or lower-case words of 1 to 8 letters.` }],
  limits: `1–${S(MAX_TOKENS)} tokens; each a whole number from -${S(BIG)} to ${S(BIG)} or a word of 1–8 lower-case letters a–z. These are Odyssey's own limits (the TakeUForward row has no statement).`,
  parse(raw): Parsed<In> {
    const parts = (raw['tokens'] ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length === 0) return err('tokens', 'Enter at least one token: a whole number or a lower-case word.');
    if (parts.length > MAX_TOKENS) return err('tokens', `${S(parts.length)} tokens is over the limit of ${S(MAX_TOKENS)}.`);
    const tokens: Array<number | string> = [];
    for (const p of parts) {
      if (/^-?\d+$/.test(p)) {
        const n = Number(p);
        if (Math.abs(n) > BIG) return err('tokens', `${p} is outside -${S(BIG)} to ${S(BIG)}.`);
        tokens.push(n === 0 ? 0 : n);
      } else if (/^[a-z]{1,8}$/.test(p)) tokens.push(p);
      else return err('tokens', `"${p}" is neither a whole number nor a word of 1 to 8 lower-case letters.`);
    }
    return { ok: true, input: { tokens } };
  },
  oracle({ tokens }) {
    const nums = tokens.filter((t): t is number => typeof t === 'number');
    const words = tokens.filter((t): t is string => typeof t === 'string');
    const n = nums.length === 0 ? 'none' : S(Math.max(...nums));
    let w = 'none';
    let len = 0;
    for (const word of words) {
      if (word.length > len) {
        w = word;
        len = word.length;
      }
    }
    return `largest number: ${n}; longest word: ${w}`;
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Copy the search once per type',
    idea: 'Write largestNumber(list) for numbers and longestWord(list) for words. The two functions are the same loop line for line; only the comparison differs. It works, but the duplicated code has to be fixed twice for every bug, and a third type (dates, prices) would mean a third copy.',
    watch: ['x', 'best'],
    listing: `function solve({ tokens }) {
  function largestNumber(list) {
    let best = null;
    for (const x of list) {
      if (best === null || x > best) {
        best = x;
      }
    }
    return best;
  }
  function longestWord(list) {
    let best = null;
    for (const x of list) {
      if (best === null || x.length > best.length) {
        best = x;
      }
    }
    return best;
  }
  const numbers = tokens.filter((t) => typeof t === 'number');
  const words = tokens.filter((t) => typeof t === 'string');
  const n = largestNumber(numbers);
  const w = longestWord(words);
  return 'largest number: ' + (n === null ? 'none' : n) + '; longest word: ' + (w === null ? 'none' : w);
}`,
    notes: [
      header,
      N(2, 'Enters largestNumber(list), written only for numbers.', 'It walks the list keeping the biggest number seen so far.', 'In a typed language its signature would be largestNumber(list: number[]): number | null.', 'A generic version would accept any element type with a comparison.', 'A type-specific helper.'),
      N(3, 'Starts with no best number.', 'Before the first element there is nothing to compare against.', 'null means "nothing found yet", so an empty list returns null.', 'Starting at -Infinity works for numbers but has no word equivalent.', 'An empty starting value for a maximum.'),
      N(4, 'Visits each number x in the list.', 'Every element could be the largest.', 'for...of gives the values in order.', 'An index loop works the same.', 'A linear scan over a list.'),
      N(5, 'Checks whether x beats the best so far, or is the first element.', 'For numbers, "bigger" means a larger value.', 'x > best compares the values numerically.', 'Using >= would keep the last of equal values; with numbers the result is the same value anyway.', 'Comparing against a running maximum.'),
      N(6, 'Makes x the new best.', 'It is the largest number seen so far.', 'best now holds x.', 'Storing the index instead would also let you report the position.', 'Updating a running maximum.'),
      N(9, 'Returns the largest number, or null when the list was empty.', 'The caller turns null into "none".', 'best is the maximum of the list.', 'Throwing on an empty list is the other common design.', 'Returning the result of a scan.'),
      N(11, 'Enters longestWord(list): the same loop again, rewritten for words.', 'Words need a different meaning of "bigger": length.', 'Apart from the comparison, every line repeats largestNumber.', 'This duplication is exactly what a generic function removes.', 'Copy-paste reuse (the problem generics solve).'),
      N(12, 'Starts with no best word.', 'Before the first element there is nothing to compare against.', 'null again stands for "nothing found yet".', 'An empty string would also work here, but not for every type.', 'An empty starting value, duplicated.'),
      N(13, 'Visits each word x in the list.', 'Every word could be the longest.', 'for...of gives the words in order.', 'The same loop header as in largestNumber.', 'A linear scan, duplicated.'),
      N(14, 'Checks whether x is strictly longer than the best so far, or is the first word.', 'For words, "bigger" means more letters; on a tie the earlier word stays.', 'x.length > best.length: strict, so equal lengths do not replace.', 'This single line is the only real difference from largestNumber.', 'A custom ordering for one type.'),
      N(15, 'Makes x the new best word.', 'It is the longest word seen so far.', 'best now holds x.', 'Same update as in the number version.', 'Updating a running best, duplicated.'),
      N(18, 'Returns the longest word, or null when there were no words.', 'The caller turns null into "none".', 'best is the first word of maximum length.', 'Same exit as the number version.', 'Returning the result of a scan, duplicated.'),
      N(20, 'Collects the numbers from the tokens.', 'Each type is searched separately.', 'typeof t === "number" keeps the numeric tokens in order.', 'A single loop that pushes into two lists does the same.', 'Partitioning a mixed list by type.'),
      N(21, 'Collects the words from the tokens.', 'Words get their own search.', 'typeof t === "string" keeps the word tokens in order.', 'Every token is exactly one of the two types, so nothing is lost.', 'Partitioning a mixed list by type.'),
      N(22, 'Finds the largest number with the number-only function.', 'That function only knows how to compare numbers.', 'n is a number or null.', 'Passing words here would compare them alphabetically, not by length: a silent bug.', 'Calling a type-specific helper.'),
      N(23, 'Finds the longest word with the word-only function.', 'That function only knows how to compare words.', 'w is a word or null.', 'A third type would need a third copied function.', 'Calling a type-specific helper.'),
      N(24, 'Returns both answers in one line, using "none" for a missing type.', 'The output names each result by its type.', 'null is replaced by the text none.', 'n ?? "none" would do the same in newer JavaScript.', 'Formatting results that may be absent.'),
    ],
    complexity: { time: 'O(t)', space: 'O(t)', reason: 't tokens: one pass to split them by type and one scan per type; the two split lists together hold t entries.' },
  },
  optimal: {
    name: 'One generic largest(list, isBigger) for every type',
    idea: 'Write the scan once and pass in the one thing that varies: a function isBigger(a, b) that says whether a beats b. In TypeScript the signature is largest<T>(list: T[], isBigger: (a: T, b: T) => boolean): T | null; Java writes <T> the same way. Call it with a numeric comparison for numbers and a length comparison for words. One copy of the logic, any number of types.',
    watch: ['x', 'best'],
    listing: `function solve({ tokens }) {
  function largest(list, isBigger) {
    let best = null;
    for (const x of list) {
      if (best === null || isBigger(x, best)) {
        best = x;
      }
    }
    return best;
  }
  const numbers = tokens.filter((t) => typeof t === 'number');
  const words = tokens.filter((t) => typeof t === 'string');
  const n = largest(numbers, (a, b) => a > b);
  const w = largest(words, (a, b) => a.length > b.length);
  return 'largest number: ' + (n === null ? 'none' : n) + '; longest word: ' + (w === null ? 'none' : w);
}`,
    notes: [
      header,
      N(2, 'Enters largest(list, isBigger), the one scan used for every type.', 'The loop is the same for any type; only the meaning of "bigger" changes, so that is passed in.', 'In TypeScript: function largest<T>(list: T[], isBigger: (a: T, b: T) => boolean): T | null. T is fixed per call.', 'Java would use <T> with a Comparator<T>; C++ a template.', 'A generic function with a comparison parameter.'),
      N(3, 'Starts with no best element.', 'Before the first element there is nothing to compare against.', 'null means "nothing found yet" for any T, so an empty list returns null.', 'Starting at -Infinity would only work for numbers.', 'A type-neutral empty value.'),
      N(4, 'Visits each element x of the list.', 'Every element could be the best.', 'for...of gives the elements in order, whatever their type.', 'An index loop works the same.', 'A linear scan over a list.'),
      N(5, 'Checks whether x beats the best so far, using the comparison passed in, or is the first element.', 'largest does not know what the elements are; isBigger does.', 'isBigger(x, best) is the number comparison for one call and the length comparison for the other.', 'Hard-coding x > best would compare words alphabetically, which is not what "longest" means.', 'Delegating the ordering to a parameter.'),
      N(6, 'Makes x the new best.', 'It beats everything seen so far under this comparison.', 'best now holds x.', 'Storing the index would also report the position.', 'Updating a running best.'),
      N(9, 'Returns the best element, or null for an empty list.', 'The caller decides how to show a missing answer.', 'The result has the same type T as the list elements.', 'Throwing on an empty list is the other common design.', 'Returning a value of the generic type.'),
      N(11, 'Collects the numbers from the tokens.', 'Each type is searched separately.', 'typeof t === "number" keeps the numeric tokens in order.', 'A single loop pushing into two lists does the same.', 'Partitioning a mixed list by type.'),
      N(12, 'Collects the words from the tokens.', 'Words get their own search.', 'typeof t === "string" keeps the word tokens in order.', 'Every token is exactly one of the two types.', 'Partitioning a mixed list by type.'),
      N(13, 'Finds the largest number: largest with T = number and a numeric comparison.', 'For numbers, bigger means a larger value.', 'The arrow function (a, b) => a > b is passed as isBigger.', 'Passing a ready-made comparator such as a named function reads the same.', 'Instantiating a generic for one type.'),
      N(14, 'Finds the longest word: the same largest with T = string and a length comparison.', 'For words, bigger means more letters; strict > keeps the earlier word on a tie.', 'No second copy of the loop: only a different isBigger.', 'Comparing a.localeCompare(b) > 0 instead would find the alphabetically last word.', 'Reusing one generic for another type.'),
      N(15, 'Returns both answers in one line, using "none" for a missing type.', 'The output names each result by its type.', 'null is replaced by the text none.', 'n ?? "none" would do the same in newer JavaScript.', 'Formatting results that may be absent.'),
    ],
    complexity: { time: 'O(t)', space: 'O(t)', reason: 't tokens: one pass to split them by type and one generic scan per type; the split lists together hold t entries.' },
  },
  teaching: {
    statement: 'This is an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Generics)" row, which has no public statement; it is not TakeUForward\'s problem. You get a list of tokens; each is either a whole number or a lower-case word. Report the largest number and the longest word (on a tie in length, the word that appears first). Use "none" when there are no tokens of a type. Write the "find the best element" logic once and reuse it for both types, the way a generic function would.',
    inputFormat: 'tokens: 1 to 12 entries separated by commas; each a whole number from -1000 to 1000 or a word of 1 to 8 letters a–z.',
    outputFormat: 'One line: "largest number: N; longest word: W", with none for a missing type.',
    intuition: 'Finding a maximum is the same walk whatever the elements are: keep the best so far and replace it when something beats it. Only "beats" depends on the type, so make it a parameter.',
    bruteForce: 'Two copies of the same scan, one comparing numbers and one comparing word lengths: correct, but duplicated code that grows with every new type.',
    optimal: 'One largest(list, isBigger) used with (a, b) => a > b for numbers and (a, b) => a.length > b.length for words. O(t) time, one copy of the logic.',
    edgeCases: ['No words at all: "longest word: none".', 'No numbers at all: "largest number: none".', 'All numbers negative: the largest is the one closest to zero, so null (not 0) must be the starting value.', 'Two words of the same length: the earlier one is kept because the comparison is strict.'],
    mistakes: ['Starting best at 0, which is wrong when every number is negative.', 'Comparing words with > directly, which finds the alphabetically last word instead of the longest.', 'Using >= for words, which keeps the last of equally long words instead of the first.', 'Copying the scan for each type instead of passing the comparison.'],
    hints: ['Which lines of the two searches are different, and which are the same?', 'What could you pass into one function so it knows how to compare elements of any type?', 'What should "best so far" be before you have seen anything?'],
    interview: 'Explain generics as code written once over a type parameter T, with the type-specific part (the comparison) passed in or required by a bound such as T extends Comparable<T>. Mention type erasure in Java versus templates in C++, and that JavaScript gets the same reuse at run time without type checking.',
  },
  examples: [
    { name: 'Both types', raw: { tokens: '7, pear, -3, banana, 42, fig, cherry' }, why: '42 is the largest number; banana and cherry both have 6 letters, and banana comes first.' },
    { name: 'Only negative numbers', raw: { tokens: '-5, -2, -9' }, why: 'The largest is -2, and with no words the second answer is none.' },
    { name: 'Only words', raw: { tokens: 'kiwi, plum, lime' }, why: 'Every word has 4 letters, so the first, kiwi, is kept; there is no number.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.75 ? 6 : MAX_TOKENS);
    const wordShare = rand();
    const tokens = Array.from({ length: n }, (): string => {
      if (rand() < wordShare) return WORDS[randInt(rand, 0, WORDS.length - 1)] ?? 'fig';
      const hi = rand() < 0.2 ? BIG : 50;
      return S(randInt(rand, -hi, hi));
    });
    return { tokens: tokens.join(', ') };
  },
});
