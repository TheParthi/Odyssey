import { err, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed } from '../../types.js';
import { N, textViz } from '../basics/kit.js';
import { credit } from '../maths/kit.js';

/**
 * Strings, advanced algorithms (Odyssey Sheet positions 484–486 and 488–489): reversing the order
 * of words, the fewest bracket flips to balance a string, count and say, and two pattern searches
 * (Rabin-Karp rolling hash and the Z function).
 */

const S = String;
const q = (s: string) => JSON.stringify(s);
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);
/** Spaces drawn as a visible dot so the learner can count them. */
const dots = (s: string) => s.replace(/ /g, '·');
const listText = (xs: ReadonlyArray<number>) => `[${xs.join(', ')}]`;

const fn = (args: string, does: string) =>
  N(1, `Declares solve, which ${does}.`, `The playground and the tests call solve with ${args}.`, 'The input object is destructured so each field can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Any small computation over a string.');

/** A string field checked against an alphabet and a length range (no trimming). */
function textField(raw: string | undefined, field: string, opts: { min: number; max: number; alphabet: RegExp; describe: string }): Parsed<string> {
  const s = raw ?? '';
  if (s.length < opts.min) return err(field, s.length === 0 ? 'Enter some text.' : `Enter at least ${S(opts.min)} characters.`);
  if (s.length > opts.max) return err(field, `${S(s.length)} characters is over the limit of ${S(opts.max)}.`);
  if (!opts.alphabet.test(s)) return err(field, `Only ${opts.describe} are accepted.`);
  return { ok: true, input: s };
}

function randFrom(rand: () => number, len: number, letters: string): string {
  let s = '';
  for (let k = 0; k < len; k++) s += letters[Math.floor(rand() * letters.length)] ?? letters[0] ?? 'a';
  return s;
}

// ───────────────────────────── Reverse every word in a string (484) ─────────────────────────────

interface Sentence {
  readonly s: string;
}

const WORDS_LABEL = 's (· is a space)';

const wordsBrute: Approach<Sentence, string> = {
  key: 'brute',
  name: 'Collect the words in a list, then join them backwards',
  idea: 'Scan left to right, building each word letter by letter and storing it in a list when a space (or the end) closes it; then walk the list from the back and join the words with single spaces. Simple, but it keeps a copy of every word in an extra list.',
  listing: `function solve({ s }) {
  const words = [];
  let cur = '';
  for (const ch of s + ' ') {
    if (ch !== ' ') {
      cur += ch;
    } else if (cur !== '') {
      words.push(cur);
      cur = '';
    }
  }
  let out = '';
  for (let k = words.length - 1; k >= 0; k--) {
    out += (out === '' ? '' : ' ') + words[k];
  }
  return out;
}`,
  syntaxLines: [10, 11, 15, 17],
  notes: [
    fn('the sentence s', 'returns the words of s in reverse order, one space apart'),
    N(2, 'Starts an empty list that will hold every word, left to right.', 'The words must all be known before they can be written out backwards.', 'An array literal that grows with push as each word is finished.', 'Reading from the right end needs no list at all (the optimal approach).', 'Splitting text into tokens before reordering them.'),
    N(3, 'Starts cur, the word being built, as empty text.', 'Letters arrive one at a time and must be glued together until a space ends the word.', 'cur grows by concatenation and is reset after each word is stored.', 'Remembering the start index and slicing later saves the copying.', 'Accumulating a token while scanning characters.'),
    N(4, 'Walks every character, with one extra space added at the end.', 'The extra space closes the last word, so no special case is needed after the loop.', 'for...of over s + " " hands over each character in order.', 'Checking cur once more after the loop would do the same job in more lines.', 'Sentinel characters that flush the last token.'),
    N(5, 'Asks whether the character is part of a word (not a space).', 'Letters and digits extend the current word; spaces may end it.', 'A plain inequality test against the space character.', 'A regular expression test is heavier for one character.', 'Telling word characters from separators.'),
    N(6, 'Appends the character to the word being built.', 'The word is not finished until a space arrives.', 'cur += ch adds it to the right end.', 'Pushing characters into an array and joining later is equivalent.', 'Building a token one character at a time.'),
    N(7, 'On a space, asks whether a word was being built.', 'Several spaces in a row, or spaces at the start, must not create empty words.', 'cur !== "" is true only when at least one character was collected.', 'Filtering empty strings out of a split() result is the library way.', 'Ignoring repeated separators.'),
    N(8, 'Stores the finished word at the end of the list.', 'The list keeps the words in their original left-to-right order.', 'words.push(cur) copies the text into the list.', 'Storing start and end indices instead would avoid the copy.', 'Collecting tokens as they finish.'),
    N(9, 'Clears cur so the next word starts fresh.', 'Without this, the next word would be glued onto the previous one.', 'cur becomes the empty string again.', 'Creating a new variable per word is not possible in this loop shape.', 'Resetting an accumulator after each token.'),
    N(12, 'Starts the answer as an empty string.', 'Words are appended to it from the last one to the first.', 'A string that grows by concatenation.', 'words.reverse().join(" ") gives the same text in one call.', 'Building a result string piece by piece.'),
    N(13, 'Walks the list from its last word back to its first.', 'The last word of s must come first in the answer.', 'k starts at words.length - 1 and counts down to 0.', 'Reversing the list first and walking forwards also works, with an extra pass.', 'Visiting a list in reverse order.'),
    N(14, 'Adds the word, with one space before it unless it is the first.', 'The answer must have exactly one space between words and none at either end.', 'The conditional adds "" for the first word and " " for every later one.', 'Collecting into an array and joining with " " avoids the condition.', 'Joining tokens with a single separator.'),
    N(16, 'Returns the words in reverse order.', 'Every word was stored once and written back once, last to first.', 'A plain return of the built string.', 'Nothing else needs computing after the join.', 'Returning text built from parts.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character is read once and copied into a word and then into the answer; the list of words holds up to n characters besides the answer.' },
  run({ s }, t) {
    const words: string[] = [];
    let cur = '';
    let out = '';
    const ext = s + ' ';
    const pic = (p: number | null) =>
      textViz([{ label: WORDS_LABEL, text: dots(ext), hot: p === null ? [] : [p], done: p === null ? [] : range(0, p) }, { label: 'cur', text: cur }, ...words.map((w, k) => ({ label: `word ${S(k)}`, text: w }))]);
    t.emit('words', 2, 'words starts as an empty list; finished words will be stored in it.', pic(null), [['words', []]]);
    t.emit('cur', 3, 'cur starts empty: no word is being built yet.', pic(null), [['cur', cur]]);
    for (let p = 0; p < ext.length; p++) {
      const ch = ext[p] ?? ' ';
      t.emit('char', 4, p === s.length ? 'The extra space added after s: it closes any word still being built.' : `Character ${S(p)} is ${ch === ' ' ? 'a space' : q(ch)}.`, pic(p), [['ch', ch]]);
      t.emit('word?', 5, ch !== ' ' ? `${q(ch)} is not a space, so it belongs to a word.` : 'It is a space, so it may end a word.', pic(p), [['ch', ch]]);
      if (ch !== ' ') {
        cur += ch;
        t.emit('grow', 6, `Append it: cur = ${q(cur)}.`, pic(p), [['cur', cur]]);
      } else {
        t.emit('end?', 7, cur !== '' ? `cur = ${q(cur)} is not empty, so a word has just ended.` : 'cur is empty: this space follows another space or the start, so nothing ends here.', pic(p), [['cur', cur]]);
        if (cur !== '') {
          words.push(cur);
          t.emit('push', 8, `Store ${q(cur)} as word ${S(words.length - 1)}.`, pic(p), [['words', [...words]]]);
          cur = '';
          t.emit('reset', 9, 'Clear cur so the next word starts fresh.', pic(p), [['cur', cur]]);
        }
      }
    }
    const pic2 = (k: number | null) => textViz([...words.map((w, j) => ({ label: `word ${S(j)}`, text: w, hot: j === k ? range(0, w.length) : [] })), { label: 'out', text: dots(out) }]);
    t.emit('out', 12, `All ${S(words.length)} word(s) are stored; out starts empty.`, pic2(null), [['out', out]]);
    for (let k = words.length - 1; k >= 0; k--) {
      t.emit('k', 13, `k = ${S(k)}: take word ${S(k)}, ${q(words[k] ?? '')}.`, pic2(k), [['k', k]]);
      out += (out === '' ? '' : ' ') + (words[k] ?? '');
      t.emit('append', 14, `Append it${out.includes(' ') ? ' after one space' : ' (first word, no space)'}: out = ${q(out)}.`, pic2(k), [['out', out]]);
    }
    t.emit('return', 16, `Return the answer ${q(out)}.`, pic2(null), [['answer', out]]);
    return out;
  },
};

export const reverseWordsInString: AlgorithmDef<Sentence, string> = {
  id: 'reverse-words-in-string',
  title: 'Reverse every word in a string',
  source: credit(189, 'Reverse every word in a string', 484, 'reverse-every-word-in-a-string'),
  family: 'string',
  catalogueIds: ['t0189'],
  fields: [{ name: 's', label: 'Sentence', hint: 'Words of letters and digits with spaces, up to 30 characters; extra spaces are allowed.' }],
  limits: '1–30 characters of letters, digits and spaces, with at least one word (the original allows up to 10 000).',
  parse(raw) {
    const r = textField(raw['s'], 's', { min: 1, max: 30, alphabet: /^[A-Za-z0-9 ]+$/, describe: 'letters, digits and spaces' });
    if (!r.ok) return r;
    if (r.input.trim() === '') return err('s', 'Enter at least one word; only spaces were given.');
    return { ok: true, input: { s: r.input } };
  },
  optimalName: 'Read the words from the right end',
  approaches: [wordsBrute],
  listing: `function solve({ s }) {
  let out = '';
  let i = s.length - 1;
  while (i >= 0) {
    while (i >= 0 && s[i] === ' ') i--;
    if (i < 0) break;
    const end = i;
    while (i >= 0 && s[i] !== ' ') i--;
    const word = s.slice(i + 1, end + 1);
    out += (out === '' ? '' : ' ') + word;
  }
  return out;
}`,
  syntaxLines: [11, 13],
  notes: [
    fn('the sentence s', 'returns the words of s in reverse order, one space apart'),
    N(2, 'Starts the answer as an empty string.', 'Words are appended to it in the order they are met from the right.', 'A string that grows by concatenation.', 'An array of words joined at the end needs extra memory for the list.', 'Building a result string piece by piece.'),
    N(3, 'Puts the pointer i on the last character of s.', 'The last word of s is the first word of the answer, so reading starts at the right.', 'i = s.length - 1 is the last valid index.', 'Reversing the whole string and then each word is the in-place alternative.', 'Scanning text from right to left.'),
    N(4, 'Keeps going while the pointer is still inside the string.', 'Each pass finds one more word, moving further left.', 'The loop stops once i has moved past index 0.', 'A for loop is awkward here because i moves by different amounts.', 'Consuming a string in variable-sized chunks.'),
    N(5, 'Moves i left past any spaces.', 'Spaces between words (or at the end) are not part of any word and are dropped.', 'The inner loop stops on a non-space character or when i falls below 0.', 'Trimming the string first would handle only the two ends, not the gaps.', 'Skipping separators of any length.'),
    N(6, 'Stops if only spaces were left.', 'Leading spaces at the start of s are skipped and leave nothing to read.', 'break leaves the outer loop at once.', 'Checking out of the loop condition instead would need the skip repeated.', 'Ending a scan when only filler remains.'),
    N(7, 'Remembers end, the index of the word\'s last character.', 'The word runs from somewhere on the left up to this index.', 'end = i, captured before i moves on.', 'Collecting characters into a buffer would avoid the index but copy twice.', 'Marking one end of a token before finding the other.'),
    N(8, 'Moves i left across the word until a space or the start.', 'When it stops, i + 1 is the first character of the word.', 'The inner loop stops on a space or when i falls below 0.', 'lastIndexOf(" ", end) finds the same spot with a library call.', 'Finding where a token begins.'),
    N(9, 'Copies the word out of s.', 'It sits between i + 1 and end, both inclusive.', 'slice(i + 1, end + 1): the end argument of slice is not included, hence the + 1.', 'Building the word letter by letter would be slower to read.', 'Cutting a token out by its two ends.'),
    N(10, 'Adds the word, with one space before it unless it is the first.', 'The answer must have exactly one space between words and none at either end.', 'The conditional adds "" for the first word and " " for every later one.', 'Joining an array with " " avoids the condition but needs the array.', 'Joining tokens with a single separator.'),
    N(12, 'Returns the words in reverse order.', 'Every word was met once, right to left, and added in that order.', 'A plain return of the built string.', 'Nothing else needs computing after the scan.', 'Returning text built from parts.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'The pointer only moves left, so each of the n characters is passed once; apart from the answer itself, only two indices are kept.' },
  run({ s }, t) {
    let out = '';
    let i = s.length - 1;
    const pic = (hot: number[]) => textViz([{ label: WORDS_LABEL, text: dots(s), hot, done: range(Math.max(0, i + 1), s.length) }, { label: 'out', text: dots(out) }]);
    t.emit('out', 2, 'out starts empty; words join it from the right end of s.', pic([]), [['out', out]]);
    t.emit('i', 3, `i = ${S(i)}, the last character of s.`, pic([i]), [['i', i]]);
    let broke = false;
    while (i >= 0) {
      t.emit('loop', 4, `i = ${S(i)} is still inside s, so there may be another word to the left.`, pic([i]), [['i', i]]);
      const from = i;
      while (i >= 0 && s[i] === ' ') i--;
      t.emit('skip', 5, from === i ? `s[${S(i)}] is not a space, so nothing is skipped.` : `Skipped ${S(from - i)} space(s); i = ${S(i)}.`, pic(i >= 0 ? [i] : []), [['i', i]]);
      t.emit('done?', 6, i < 0 ? 'i fell below 0: only spaces were left, so stop.' : `i = ${S(i)} is a word character, so a word ends here.`, pic(i >= 0 ? [i] : []), [['i', i]]);
      if (i < 0) {
        broke = true;
        break;
      }
      const end = i;
      t.emit('end', 7, `end = ${S(end)}: the last character of this word.`, pic([end]), [['end', end]]);
      while (i >= 0 && s[i] !== ' ') i--;
      t.emit('walk', 8, i < 0 ? 'Walked left to the start of s; i = -1.' : `Walked left over the word and stopped on the space at ${S(i)}.`, pic(range(i + 1, end + 1)), [['i', i], ['end', end]]);
      const word = s.slice(i + 1, end + 1);
      t.emit('word', 9, `The word from ${S(i + 1)} to ${S(end)} is ${q(word)}.`, pic(range(i + 1, end + 1)), [['word', word]]);
      out += (out === '' ? '' : ' ') + word;
      t.emit('append', 10, `Append it${out === word ? ' (first word, no space)' : ' after one space'}: out = ${q(out)}.`, pic([]), [['out', out]]);
    }
    if (!broke) t.emit('exit', 4, `i = ${S(i)} is below 0, so every word has been read.`, pic([]), [['i', i]]);
    t.emit('return', 12, `Return the answer ${q(out)}.`, pic([]), [['answer', out]]);
    return out;
  },
  oracle: ({ s }) => s.split(' ').filter((w) => w !== '').reverse().join(' '),
  format: (o) => q(o),
  teaching: {
    statement: 'A sentence s holds words made of letters and digits, separated by one or more spaces, possibly with spaces at the start or the end. Return the words in reverse order, joined by exactly one space, with no space at either end.',
    inputFormat: 'One line of letters, digits and spaces, 1 to 30 characters, with at least one word.',
    outputFormat: 'The words in reverse order, one space apart, in quotes.',
    intuition: 'The last word of s is the first word of the answer. So read s from the right: skip spaces, find where the next word starts, copy it out, and repeat. Extra spaces simply get skipped.',
    bruteForce: 'Scan left to right, store every word in a list, then join the list from its back to its front: O(n) time, but O(n) extra memory for the list of words.',
    optimal: 'Walk one pointer from the right end: skip spaces, mark the word end, walk to its start, append the slice. O(n) time and only two indices besides the answer.',
    edgeCases: ['A single word with no spaces: the answer is that word unchanged.', 'Spaces at the start or end, or several spaces between words: none of them appear in the answer.', 'A sentence of single-character words, such as "x 1 y": only the order changes.'],
    mistakes: ['Splitting on a single space and keeping the empty strings that repeated spaces produce.', 'Reversing the letters inside each word instead of the order of the words.'],
    hints: ['Which word of s comes first in the answer, and where is it?', 'How can you skip any number of spaces without creating empty words?'],
    interview: 'State that only the word order changes and spaces are normalised; read from the right with one pointer for O(n) time. In languages with mutable strings, mention the in-place trick: reverse the whole string, then reverse each word.',
  },
  examples: [
    { name: 'Extra spaces everywhere', raw: { s: '  sky 42  blue  ' }, why: 'Spaces at both ends and doubled between words all vanish: "blue 42 sky".' },
    { name: 'One word', raw: { s: 'Odyssey' }, why: 'A single word reads the same backwards as a sentence.' },
    { name: 'Plain sentence', raw: { s: 'go far 7 ways' }, why: 'Single spaces only: the order flips to "ways 7 far go".' },
  ],
  generate: (rand) => {
    const n = randInt(rand, 1, 5);
    const gap = (lo: number) => ' '.repeat(randInt(rand, lo, rand() < 0.3 ? 2 : lo));
    let s = rand() < 0.3 ? gap(1) : '';
    for (let k = 0; k < n; k++) {
      if (k > 0) s += gap(1);
      s += randFrom(rand, randInt(rand, 1, 4), 'abcXYZ019');
    }
    if (rand() < 0.3) s += gap(1);
    return { s: s.slice(0, 30).trim() === '' ? 'a' : s.slice(0, 30) };
  },
};

// ───────────────────────────── Minimum bracket reversals (485) ─────────────────────────────

interface Brackets {
  readonly s: string;
}

const revBrute: Approach<Brackets, number> = {
  key: 'brute',
  name: 'Cancel matched pairs on a stack, then count what is left',
  idea: 'Push every bracket on a stack, popping instead whenever a ")" meets a "(" on top. What survives looks like ")))((": c closing brackets then o opening ones, and fixing them costs ceil(c/2) + ceil(o/2) flips. Correct, but the stack stores up to n brackets.',
  listing: `function solve({ s }) {
  if (s.length % 2 === 1) return -1;
  const stack = [];
  for (const ch of s) {
    if (ch === ')' && stack.length > 0 && stack[stack.length - 1] === '(') {
      stack.pop();
    } else {
      stack.push(ch);
    }
  }
  let open = 0, close = 0;
  for (const ch of stack) {
    if (ch === '(') open++;
    else close++;
  }
  return Math.ceil(open / 2) + Math.ceil(close / 2);
}`,
  syntaxLines: [7, 9, 10, 15, 17],
  notes: [
    fn('the bracket string s', 'returns the fewest bracket flips that balance s, or -1'),
    N(2, 'Gives up at once when the length is odd.', 'A balanced string pairs every bracket, so it always has an even length; flips never change the length.', 's.length % 2 === 1 is true exactly for odd lengths.', 'Running the whole scan first and checking at the end also works, but wastes the scan.', 'Ruling out impossible inputs before any real work.'),
    N(3, 'Starts an empty stack of brackets still waiting for a partner.', 'Matched pairs cancel out and never need flipping, so only the leftovers matter.', 'An array used with push and pop at its end.', 'Two counters give the same leftovers without storing them (the optimal approach).', 'Matching brackets in order of nesting.'),
    N(4, 'Walks the brackets from left to right.', 'Each one either closes a waiting "(" or joins the leftovers.', 'for...of hands over each character in order.', 'An index loop works too; the index itself is not needed.', 'Single-pass bracket matching.'),
    N(5, 'Asks whether this ")" can close a "(" waiting on top of the stack.', 'Only an opening bracket to its left can be its partner, and the nearest one is on top.', 'Checks the character, that the stack is not empty, and the top element.', 'Comparing with a counter of open brackets is enough, since the top is "(" whenever one is open.', 'Pairing a closer with the latest opener.'),
    N(6, 'Removes the matched "(" from the stack.', 'This pair is already balanced and needs no flip.', 'stack.pop() drops the top element.', 'Marking both brackets as used in a second array would work but costs more.', 'Cancelling a matched pair.'),
    N(8, 'Pushes the bracket as unmatched for now.', 'A "(" may still be closed later; a ")" with nothing open never will be.', 'stack.push(ch) adds it on top.', 'Separate stacks for each kind would hold the same counts.', 'Keeping items that are still waiting for a match.'),
    N(11, 'Starts counters for the leftover "(" and ")" brackets.', 'The leftovers always look like some ")" followed by some "("; only their numbers matter.', 'Two counters set to 0 in one declaration.', 'Filtering the stack twice would count the same things.', 'Summarising a list by counting kinds.'),
    N(12, 'Walks the leftover brackets on the stack.', 'Each one is counted as an opening or a closing bracket.', 'for...of over the stack array.', 'stack.filter(...).length for each kind gives the same numbers.', 'Counting items of two kinds.'),
    N(13, 'Counts a leftover "(".', 'Leftover opening brackets sit at the right end with nothing after them to close them.', 'open++ when the character is "(".', 'A ternary expression adding to one counter or the other is equivalent.', 'Tallying one kind of item.'),
    N(14, 'Counts a leftover ")".', 'Leftover closing brackets sit at the left end with nothing before them to open them.', 'Anything that is not "(" here is ")", so close++.', 'Testing ch === ")" explicitly is the same here.', 'Tallying the other kind of item.'),
    N(16, 'Returns ceil(open/2) + ceil(close/2).', 'Two equal neighbours fix with one flip ("((" to "()"); a final ")(" pair needs two.', 'Math.ceil rounds the halves up; open and close are both even or both odd.', 'Writing (open + 1) >> 1 does the same rounding with bits.', 'Turning leftover counts into a cost.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over the n brackets with constant work each, then a pass over the leftovers; the stack can hold all n brackets.' },
  run({ s }, t) {
    const stack: string[] = [];
    const matched: number[] = [];
    const idx: number[] = [];
    const pic = (i: number | null) => textViz([{ label: 's', text: s, hot: i === null ? [] : [i], off: matched }, { label: 'stack', text: stack.join('') }]);
    const odd = s.length % 2 === 1;
    t.emit('odd?', 2, odd ? `Length ${S(s.length)} is odd: no flips can balance it, return -1.` : `Length ${S(s.length)} is even, so balancing may be possible.`, pic(null), [['length', s.length]]);
    if (odd) return -1;
    t.emit('stack', 3, 'The stack starts empty: no bracket is waiting yet.', pic(null), [['stack', '']]);
    [...s].forEach((ch, i) => {
      t.emit('char', 4, `Bracket ${S(i)} is ${q(ch)}.`, pic(i), [['ch', ch]]);
      const can = ch === ')' && stack.length > 0 && stack[stack.length - 1] === '(';
      t.emit('match?', 5, can ? 'A ")" with a "(" on top of the stack: they form a pair.' : ch === '(' ? 'A "(" waits for a partner later.' : 'A ")" with no "(" waiting on top: it cannot be matched.', pic(i), [['top', stack[stack.length - 1] ?? 'none']]);
      if (can) {
        stack.pop();
        const j = idx.pop() ?? 0;
        matched.push(j, i);
        t.emit('pop', 6, `Pop the "(" from index ${S(j)}: this pair needs no flip.`, pic(i), [['stack', stack.join('')]]);
      } else {
        stack.push(ch);
        idx.push(i);
        t.emit('push', 8, `Push ${q(ch)}: stack = ${q(stack.join(''))}.`, pic(i), [['stack', stack.join('')]]);
      }
    });
    let open = 0;
    let close = 0;
    t.emit('counts', 11, `Leftovers on the stack: ${q(stack.join(''))}. Count them, starting at 0.`, pic(null), [['open', open], ['close', close]]);
    for (const ch of stack) {
      t.emit('left', 12, `A leftover ${q(ch)}.`, pic(null), [['ch', ch]]);
      if (ch === '(') {
        open++;
        t.emit('open++', 13, `It is "(": open = ${S(open)}.`, pic(null), [['open', open]]);
      } else {
        close++;
        t.emit('close++', 14, `It is ")": close = ${S(close)}.`, pic(null), [['close', close]]);
      }
    }
    const ans = Math.ceil(open / 2) + Math.ceil(close / 2);
    t.emit('return', 16, `ceil(${S(open)}/2) + ceil(${S(close)}/2) = ${S(ans)} flip(s).`, pic(null), [['answer', ans]]);
    return ans;
  },
};

export const minBracketReversals: AlgorithmDef<Brackets, number> = {
  id: 'min-bracket-reversals',
  title: 'Minimum bracket reversals to balance a string',
  source: credit(117, 'Minimum number of bracket reversals to make an expression balanced', 485, 'minimum-number-of-bracket-reversals-to-make-an-expression-balanced'),
  family: 'string',
  catalogueIds: ['t0117'],
  fields: [{ name: 's', label: 'Brackets', hint: 'A string of ( and ), up to 12 characters; it need not be balanced.' }],
  limits: '1–12 characters, only ( and ) (the original allows up to 10 000).',
  parse(raw) {
    const r = textField((raw['s'] ?? '').replace(/\s+/g, ''), 's', { min: 1, max: 12, alphabet: /^[()]+$/, describe: 'the characters ( and )' });
    return r.ok ? { ok: true, input: { s: r.input } } : r;
  },
  optimalName: 'Greedy scan with two counters',
  approaches: [revBrute],
  listing: `function solve({ s }) {
  if (s.length % 2 === 1) return -1;
  let open = 0, flips = 0;
  for (const ch of s) {
    if (ch === '(') {
      open++;
    } else if (open > 0) {
      open--;
    } else {
      flips++;
      open = 1;
    }
  }
  return flips + open / 2;
}`,
  syntaxLines: [9, 12, 13, 15],
  notes: [
    fn('the bracket string s', 'returns the fewest bracket flips that balance s, or -1'),
    N(2, 'Gives up at once when the length is odd.', 'A balanced string pairs every bracket, so its length is even; flips never change the length.', 's.length % 2 === 1 is true exactly for odd lengths.', 'Finishing the scan and checking whether open is even at the end also detects it.', 'Ruling out impossible inputs before any real work.'),
    N(3, 'Starts open, the "(" still waiting, and flips, the flips made so far, at 0.', 'These two numbers are all the stack in the brute force really carried.', 'Two counters declared together.', 'A stack of brackets holds the same information with more memory.', 'Replacing a stack of identical items by a count.'),
    N(4, 'Walks the brackets from left to right.', 'Each bracket is handled on the spot, without looking ahead.', 'for...of hands over each character in order.', 'An index loop works too; the index itself is not needed.', 'Single-pass greedy scans.'),
    N(5, 'Asks whether the bracket opens.', 'An opening bracket always waits for a later partner.', 'Compares with "("; anything else here is ")".', 'A switch on the character is longer for two cases.', 'Branching on token type in a scanner.'),
    N(6, 'Adds one to the waiting count.', 'One more "(" now needs a ")" later in the string.', 'open++ raises the waiting count by one.', 'Pushing onto a stack would record the same thing.', 'Entering a nesting level.'),
    N(7, 'For a ")", asks whether some "(" is waiting.', 'If one is, this ")" closes it and no flip is needed.', 'open > 0 is enough: any waiting "(" can be the partner.', 'Checking the top of a stack gives the same answer.', 'Matching a closer greedily.'),
    N(8, 'Closes one waiting "(".', 'This pair is balanced now.', 'open-- removes one from the count.', 'Popping a stack does the same with more memory.', 'Leaving a nesting level.'),
    N(10, 'Flips this ")" into "(" and counts the flip.', 'Nothing before it can close it, so it must become an opening bracket.', 'flips++ records the reversal.', 'Recording the index of each flip is only needed to print the fixed string.', 'Repairing a bad token greedily.'),
    N(11, 'Records the flipped bracket as one waiting "(".', 'open was 0, and the flipped bracket is now an opener.', 'open = 1 rather than open++, since open was 0 here.', 'Writing open++ would be the same value and the same meaning.', 'Updating state after a repair.'),
    N(14, 'Returns the flips made plus half the brackets still open.', 'The k waiting "(" (k is even) are fixed by flipping every second one, k/2 flips.', 'open is even here because the length is even, so open / 2 is a whole number.', 'Counting leftovers on a stack first gives the same total.', 'Adding the cost of the leftovers at the end.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n brackets with constant work each, and only two counters are kept, no matter how long s is.' },
  run({ s }, t) {
    let open = 0;
    let flips = 0;
    const flipped: number[] = [];
    const pic = (i: number | null) => textViz([{ label: 's', text: s, hot: i === null ? [] : [i], done: flipped }, { label: 'fixed', text: [...s].map((c, j) => (flipped.includes(j) ? '(' : c)).join('') }]);
    const odd = s.length % 2 === 1;
    t.emit('odd?', 2, odd ? `Length ${S(s.length)} is odd: no flips can balance it, return -1.` : `Length ${S(s.length)} is even, so balancing may be possible.`, pic(null), [['length', s.length]]);
    if (odd) return -1;
    t.emit('init', 3, 'open = 0 and flips = 0 before the first bracket.', pic(null), [['open', open], ['flips', flips]]);
    [...s].forEach((ch, i) => {
      t.emit('char', 4, `Bracket ${S(i)} is ${q(ch)}.`, pic(i), [['ch', ch], ['open', open]]);
      t.emit('open?', 5, ch === '(' ? 'It is an opening bracket.' : 'It is a closing bracket.', pic(i), [['ch', ch]]);
      if (ch === '(') {
        open++;
        t.emit('open++', 6, `One more "(" waits: open = ${S(open)}.`, pic(i), [['open', open]]);
        return;
      }
      t.emit('waiting?', 7, open > 0 ? `open = ${S(open)} > 0: a "(" is waiting to be closed.` : 'open = 0: no "(" is waiting, so this ")" cannot be matched.', pic(i), [['open', open]]);
      if (open > 0) {
        open--;
        t.emit('open--', 8, `It closes one: open = ${S(open)}.`, pic(i), [['open', open]]);
      } else {
        flips++;
        flipped.push(i);
        t.emit('flip', 10, `Flip it to "(": flips = ${S(flips)}.`, pic(i), [['flips', flips]]);
        open = 1;
        t.emit('open=1', 11, 'The flipped bracket now waits as a "(": open = 1.', pic(i), [['open', open]]);
      }
    });
    const ans = flips + open / 2;
    t.emit('return', 14, `${S(flips)} flip(s) + ${S(open)}/2 for the waiting "(" = ${S(ans)}.`, pic(null), [['answer', ans]]);
    return ans;
  },
  oracle: ({ s }) => {
    // Exhaustive: try every set of positions to flip and keep the smallest that balances s.
    const n = s.length;
    let best = -1;
    for (let mask = 0; mask < 1 << n; mask++) {
      let d = 0;
      let ok = true;
      let cnt = 0;
      for (let k = 0; k < n && ok; k++) {
        const flip = ((mask >> k) & 1) === 1;
        if (flip) cnt++;
        d += (s[k] === '(') !== flip ? 1 : -1;
        if (d < 0) ok = false;
      }
      if (ok && d === 0 && (best === -1 || cnt < best)) best = cnt;
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A string s contains only "(" and ")". In one reversal you turn a single bracket around: "(" becomes ")" or ")" becomes "(". Return the fewest reversals that make s balanced, or -1 if no number of reversals can.',
    inputFormat: 'One string of ( and ), 1 to 12 characters.',
    outputFormat: 'One whole number: the fewest reversals, or -1.',
    intuition: 'Pairs that already match never need touching. After cancelling them, what remains is some ")" followed by some "(". Two equal neighbours are fixed with one flip, so the cost is about half of each group, rounded up.',
    bruteForce: 'Cancel matched pairs with a stack, count the leftover ")" (c) and "(" (o), and return ceil(c/2) + ceil(o/2). O(n) time, O(n) space for the stack.',
    optimal: 'Greedy with two counters: a ")" with nothing open is flipped at once and becomes an open bracket; at the end, half the still-open brackets are flipped. O(n) time, O(1) space.',
    edgeCases: ['An odd length such as "(()": the answer is -1, since balanced strings have even length.', 'An already balanced string such as "(())": no flips, the answer is 0.', 'The pattern ")(": both brackets must flip, so the answer is 2.'],
    mistakes: ['Answering (c + o) / 2: a leftover ")(" needs two flips, not one.', 'Forgetting the odd-length check and returning a number for an impossible input.'],
    hints: ['Which brackets can you ignore because they already pair up?', 'What do the leftovers look like, and how many flips fix "))))" or "(((("?'],
    interview: 'Start with the odd-length check, then explain cancelling matched pairs and the ceil(c/2) + ceil(o/2) formula. Then drop the stack: only counts matter, so two counters give O(n) time and O(1) space.',
  },
  examples: [
    { name: 'Leftovers on both sides', raw: { s: '))(()(' }, why: 'One pair cancels and "))((" is left: one flip per side, 2 in total.' },
    { name: 'Odd length', raw: { s: '(()' }, why: 'Three brackets can never pair up, so the answer is -1.' },
    { name: 'Too many openers', raw: { s: '(((())' }, why: 'Two "(" remain unmatched; flipping the last of them fixes it with 1 reversal.' },
    { name: 'Already balanced', raw: { s: '()(())' }, why: 'Every bracket already has a partner: 0 reversals.' },
  ],
  generate: (rand) => {
    const n = rand() < 0.15 ? randInt(rand, 1, 11) | 1 : 2 * randInt(rand, 1, 6);
    return { s: randFrom(rand, Math.min(12, n), '()') };
  },
};

// ───────────────────────────── Count and say (486) ─────────────────────────────

interface Nth {
  readonly n: number;
}

const sayBrute: Approach<Nth, string> = {
  key: 'brute',
  name: 'Group the digits into a list, then read the list aloud',
  idea: 'For each new term, first cut the previous term into groups of equal digits, stored as [digit, count] pairs; then turn every pair into "count digit" and join them. Two passes per term and a list of pairs in memory.',
  listing: `function solve({ n }) {
  let term = '1';
  for (let k = 2; k <= n; k++) {
    const groups = [];
    for (const ch of term) {
      const last = groups[groups.length - 1];
      if (last && last[0] === ch) {
        last[1]++;
      } else {
        groups.push([ch, 1]);
      }
    }
    term = groups.map(([d, c]) => c + d).join('');
  }
  return term;
}`,
  syntaxLines: [9, 11, 12, 14, 16],
  notes: [
    N(1, 'Declares solve, which returns term n of the count-and-say sequence.', 'The playground and the tests call solve with the term number n.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Sequences where each term is built from the previous one.'),
    N(2, 'Sets the first term, "1".', 'Every later term is produced by describing the one before it.', 'term holds text, not a number, because terms grow long quickly.', 'Starting from n = 0 with an empty term would need a special rule.', 'Seeding an iterated sequence.'),
    N(3, 'Builds terms 2, 3, ... up to n, one per pass.', 'Term k can only be made from term k - 1.', 'k runs from 2 to n; for n = 1 the loop does nothing.', 'Recursion on n - 1 gives the same order with a call stack.', 'Iterating a rule a fixed number of times.'),
    N(4, 'Starts an empty list of [digit, count] groups.', 'The term is first cut into runs of equal digits.', 'An array of two-element arrays.', 'Counting on the fly needs no list at all (the optimal approach).', 'Run-length grouping.'),
    N(5, 'Walks the digits of the current term.', 'Each digit either extends the last group or starts a new one.', 'for...of hands over each character in order.', 'An index loop works the same way.', 'Grouping consecutive equal items.'),
    N(6, 'Looks at the last group made so far.', 'Only the last group can be extended: groups are runs of neighbours.', 'groups[groups.length - 1] is undefined while the list is empty.', 'groups.at(-1) reads the same element more briefly.', 'Peeking at the end of a list.'),
    N(7, 'Asks whether that group exists and holds the same digit.', 'Then this digit simply continues the current run.', 'The && stops early when there is no group yet.', 'Tracking the previous digit in a variable avoids the lookup.', 'Detecting the continuation of a run.'),
    N(8, 'Adds one to the group\'s count.', 'The run of this digit is one longer.', 'last[1]++ changes the pair inside the list directly.', 'Replacing the pair with a new one costs an allocation.', 'Counting the length of a run.'),
    N(10, 'Starts a new group for this digit with count 1.', 'The digit differs from the one before, so a new run begins.', 'groups.push([ch, 1]).', 'Storing the start index instead of a count also works.', 'Opening a new run.'),
    N(13, 'Reads the groups aloud: each becomes its count followed by its digit.', 'That spoken description is exactly the next term.', 'c + d turns the number c and the digit d into text like "21"; join("") glues the pieces.', 'A loop with += builds the same text.', 'Serialising run-length groups.'),
    N(15, 'Returns term n of the sequence.','After n - 1 descriptions, term holds the n-th term.', 'A plain return of the text.', 'Nothing else needs computing after the loop.', 'Returning the result of an iteration.'),
  ],
  complexity: { time: 'O(n · L)', space: 'O(L)', reason: 'Each of the n - 1 steps reads the previous term once and writes the next; L is the length of the longest term, and the groups list holds up to L pairs.' },
  run({ n }, t) {
    let term = '1';
    t.emit('term', 2, 'Term 1 is "1".', textViz([{ label: 'term 1', text: term }]), [['term', term]]);
    for (let k = 2; k <= n; k++) {
      t.emit('k', 3, `Build term ${S(k)} by describing term ${S(k - 1)}, ${q(term)}.`, textViz([{ label: `term ${S(k - 1)}`, text: term }]), [['k', k]]);
      const groups: Array<[string, number]> = [];
      const pic = (j: number | null) => textViz([{ label: `term ${S(k - 1)}`, text: term, hot: j === null ? [] : [j], done: j === null ? [] : range(0, j) }, ...groups.map(([d, c], g) => ({ label: `group ${S(g)}`, text: `${S(c)}×${d}` }))]);
      t.emit('groups', 4, 'groups starts empty; runs of equal digits will be stored in it.', pic(null), [['groups', []]]);
      [...term].forEach((ch, j) => {
        t.emit('digit', 5, `Digit ${S(j)} is ${ch}.`, pic(j), [['ch', ch]]);
        const last = groups[groups.length - 1];
        t.emit('last', 6, last ? `The last group is ${S(last[1])} × ${last[0]}.` : 'There is no group yet.', pic(j), [['last', last ? `${last[0]}:${S(last[1])}` : 'none']]);
        const same = last !== undefined && last[0] === ch;
        t.emit('same?', 7, same ? `It is also a ${ch}, so the run continues.` : `It differs from the last group's digit (or there is none).`, pic(j), [['same', same]]);
        if (same && last) {
          last[1]++;
          t.emit('count++', 8, `That group grows to ${S(last[1])} × ${ch}.`, pic(j), [['groups', groups.map(([d, c]) => `${d}:${S(c)}`)]]);
        } else {
          groups.push([ch, 1]);
          t.emit('new', 10, `Start a new group 1 × ${ch}.`, pic(j), [['groups', groups.map(([d, c]) => `${d}:${S(c)}`)]]);
        }
      });
      term = groups.map(([d, c]) => S(c) + d).join('');
      t.emit('read', 13, `Read the groups aloud: term ${S(k)} = ${q(term)}.`, textViz([{ label: `term ${S(k)}`, text: term, done: range(0, term.length) }]), [['term', term]]);
    }
    t.emit('return', 15, `Return term ${S(n)}, ${q(term)}.`, textViz([{ label: `term ${S(n)}`, text: term }]), [['answer', term]]);
    return term;
  },
};

export const countAndSay: AlgorithmDef<Nth, string> = {
  id: 'count-and-say',
  title: 'Count and say',
  source: credit(218, 'Count and say', 486, 'count-and-say'),
  family: 'string',
  catalogueIds: ['t0218'],
  fields: [{ name: 'n', label: 'Term number n', hint: 'A whole number from 1 to 8.' }],
  limits: 'n from 1 to 8, so every term fits on screen (the original allows n up to 30).',
  parse(raw) {
    const v = (raw['n'] ?? '').trim();
    if (!/^\d+$/.test(v)) return err('n', 'Enter a whole number such as 5.');
    const n = Number(v);
    if (n < 1 || n > 8) return err('n', 'n must be from 1 to 8.');
    return { ok: true, input: { n } };
  },
  optimalName: 'Count each run on the fly',
  approaches: [sayBrute],
  listing: `function solve({ n }) {
  let term = '1';
  for (let k = 2; k <= n; k++) {
    let next = '';
    let count = 1;
    for (let i = 1; i <= term.length; i++) {
      if (term[i] === term[i - 1]) {
        count++;
      } else {
        next += count + term[i - 1];
        count = 1;
      }
    }
    term = next;
  }
  return term;
}`,
  syntaxLines: [9, 12, 13, 15, 17],
  notes: [
    N(1, 'Declares solve, which returns term n of the count-and-say sequence.', 'The playground and the tests call solve with the term number n.', 'The input object is destructured so n can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Sequences where each term is built from the previous one.'),
    N(2, 'Sets the first term, "1".', 'Every later term is produced by describing the one before it.', 'term holds text, not a number, because terms grow long quickly.', 'Starting from n = 0 with an empty term would need a special rule.', 'Seeding an iterated sequence.'),
    N(3, 'Builds terms 2, 3, ... up to n, one per pass.', 'Term k can only be made from term k - 1.', 'k runs from 2 to n; for n = 1 the loop does nothing.', 'Recursion on n - 1 gives the same order with a call stack.', 'Iterating a rule a fixed number of times.'),
    N(4, 'Starts the next term as empty text.', 'Each finished run adds its "count digit" to it.', 'A string that grows by concatenation.', 'Collecting pieces in an array and joining once is equivalent.', 'Building output while scanning.'),
    N(5, 'Sets count to 1 for the run that starts at index 0.', 'The first digit always begins a run of length at least one.', 'count = 1 before comparing index 1 with index 0.', 'Starting at 0 and counting index 0 inside the loop shifts every index by one.', 'Run-length encoding with a running counter.'),
    N(6, 'Compares each digit with the one before, going one step past the end.', 'Stepping to term.length lets the last run be written by the same code.', 'At i = term.length, term[i] is undefined, which never equals a digit.', 'Writing the last run after the loop needs a repeated line.', 'Flushing the final run with a sentinel step.'),
    N(7, 'Asks whether digit i continues the run of digit i - 1.', 'Equal neighbours belong to the same run.', 'A strict equality between two characters.', 'Keeping the previous digit in its own variable is the same test.', 'Detecting run boundaries.'),
    N(8, 'Adds one to the run length.', 'The run of this digit is one longer.', 'count++ raises the running count by one.', 'Recomputing the run length from its start index also works.', 'Counting a run without storing it.'),
    N(10, 'Writes the finished run as its count followed by its digit.', 'That is exactly how the run is "said" in the next term.', 'count + term[i - 1] turns the number and the digit into text such as "31".', 'Using a template string gives the same text.', 'Emitting a run-length pair.'),
    N(11, 'Resets count to 1 for the run that starts at i.', 'Digit i is the first digit of a new run.', 'count = 1 because digit i itself is already one of the run.', 'Resetting to 0 would need an extra count++ afterwards.', 'Starting the next run.'),
    N(14, 'Replaces term with the term just built.', 'The next pass describes this new term.', 'term = next swaps in the freshly built text.', 'Keeping every term in an array is only needed to print the whole sequence.', 'Advancing an iterated sequence.'),
    N(16, 'Returns term n of the sequence.','After n - 1 descriptions, term holds the n-th term.', 'A plain return of the text.', 'Nothing else needs computing after the loop.', 'Returning the result of an iteration.'),
  ],
  complexity: { time: 'O(n · L)', space: 'O(L)', reason: 'Each of the n - 1 steps reads the previous term once with constant work per digit; only the current and next terms, at most L characters each, are stored.' },
  run({ n }, t) {
    let term = '1';
    t.emit('term', 2, 'Term 1 is "1".', textViz([{ label: 'term 1', text: term }]), [['term', term]]);
    for (let k = 2; k <= n; k++) {
      let next = '';
      let count = 1;
      const pic = (i: number) => textViz([{ label: `term ${S(k - 1)}`, text: term, hot: i < term.length ? [i - 1, i] : [i - 1], done: range(0, Math.max(0, i - count)) }, { label: `term ${S(k)}`, text: next }]);
      t.emit('k', 3, `Build term ${S(k)} by describing term ${S(k - 1)}, ${q(term)}.`, textViz([{ label: `term ${S(k - 1)}`, text: term }]), [['k', k]]);
      t.emit('next', 4, `Term ${S(k)} starts as empty text.`, pic(1), [['next', next]]);
      t.emit('count', 5, `The first run starts with ${term[0] ?? ''}: count = 1.`, pic(1), [['count', count]]);
      for (let i = 1; i <= term.length; i++) {
        const prev = term[i - 1] ?? '';
        t.emit('i', 6, i === term.length ? `i = ${S(i)} is one past the end: it closes the last run.` : `i = ${S(i)}: compare ${term[i] ?? ''} with the digit before it, ${prev}.`, pic(i), [['i', i], ['count', count]]);
        const same = term[i] === prev;
        t.emit('same?', 7, same ? `Both are ${prev}: the run continues.` : `The run of ${prev} has ended.`, pic(i), [['same', same]]);
        if (same) {
          count++;
          t.emit('count++', 8, `count = ${S(count)} for the digit ${prev}.`, pic(i), [['count', count]]);
        } else {
          next += S(count) + prev;
          t.emit('say', 10, `Say "${S(count)} × ${prev}": next = ${q(next)}.`, pic(i), [['next', next]]);
          count = 1;
          t.emit('reset', 11, i === term.length ? 'count resets to 1; the term is complete.' : `A new run starts with ${term[i] ?? ''}: count = 1.`, pic(i), [['count', count]]);
        }
      }
      term = next;
      t.emit('advance', 14, `Term ${S(k)} is ${q(term)}.`, textViz([{ label: `term ${S(k)}`, text: term, done: range(0, term.length) }]), [['term', term]]);
    }
    t.emit('return', 16, `Return term ${S(n)}, ${q(term)}.`, textViz([{ label: `term ${S(n)}`, text: term }]), [['answer', term]]);
    return term;
  },
  oracle: ({ n }) => {
    let term = '1';
    for (let k = 1; k < n; k++) term = term.replace(/(\d)\1*/g, (run) => `${S(run.length)}${run[0] ?? ''}`);
    return term;
  },
  format: (o) => q(o),
  teaching: {
    statement: 'The count-and-say sequence starts with "1". Each next term describes the previous one aloud: split it into runs of the same digit and, for each run in order, write how many digits it has and then the digit. Given n, return the n-th term.',
    inputFormat: 'One whole number n, from 1 to 8.',
    outputFormat: 'The n-th term as text, in quotes.',
    intuition: 'Making the next term is run-length encoding: walk the digits, count how long each run of equal digits is, and write "count digit" when the run ends. Do that n - 1 times starting from "1".',
    bruteForce: 'For each term, store its runs as [digit, count] pairs in a list, then turn the list into text: O(n · L) time, with an extra list of pairs per term.',
    optimal: 'Count each run with one counter and write it the moment the run ends, using one step past the end to flush the last run: O(n · L) time, only two strings kept.',
    edgeCases: ['n = 1: the answer is just "1", and no description step runs.', 'n = 2: one run of a single 1 is said as "11".', 'A term ending in a long run, such as "...111": the final run must still be written.'],
    mistakes: ['Forgetting to write the last run after the scan ends.', 'Writing the digit before its count, which builds a different sequence.'],
    hints: ['How would you read "1121" aloud, group by group?', 'When exactly do you know a run has finished?'],
    interview: 'Explain that each step is run-length encoding of the previous term, write it with a single counter, and mention that terms grow by roughly a third each step, so the cost is dominated by the last term\'s length.',
  },
  examples: [
    { name: 'Term 6', raw: { n: '6' }, why: 'Describing "111221" step by step gives "312211" as term 6.' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'No description is needed: term 1 is "1".' },
    { name: 'Term 4', raw: { n: '4' }, why: '"21" is said as one 2 and one 1, so term 4 is "1211".' },
  ],
  generate: (rand) => ({ n: S(randInt(rand, 1, 8)) }),
};

// ───────────────────────────── Rabin-Karp (488) ─────────────────────────────

interface PatTxt {
  readonly pat: string;
  readonly txt: string;
}

function patTxtParse(raw: Readonly<Record<string, string>>, maxPat: number, maxTxt: number): Parsed<{ pat: string; txt: string }> {
  const p = textField((raw['pat'] ?? '').trim(), 'pat', { min: 1, max: maxPat, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
  if (!p.ok) return p;
  const x = textField((raw['txt'] ?? '').trim(), 'txt', { min: 1, max: maxTxt, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
  if (!x.ok) return x;
  return { ok: true, input: { pat: p.input, txt: x.input } };
}

/** Every 0-based start where pat occurs in txt, overlaps included. */
function occurrences(txt: string, pat: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < txt.length; i++) if (txt.startsWith(pat, i)) out.push(i);
  return out;
}

function randPatTxt(rand: () => number, maxPat: number, maxTxt: number): { pat: string; txt: string } {
  const letters = rand() < 0.6 ? 'ab' : 'abc';
  const pat = randFrom(rand, randInt(rand, 1, maxPat), letters);
  let txt = randFrom(rand, randInt(rand, 1, maxTxt), letters);
  if (rand() < 0.5 && txt.length >= pat.length) {
    const at = randInt(rand, 0, txt.length - pat.length);
    txt = txt.slice(0, at) + pat + txt.slice(at + pat.length);
  }
  return { pat, txt };
}

const rkBrute: Approach<PatTxt, number[]> = {
  key: 'brute',
  name: 'Compare the pattern at every start',
  idea: 'Line the pattern up under every possible start in the text and compare letter by letter until a mismatch or the end of the pattern. Up to m comparisons for each of the n - m + 1 starts.',
  listing: `function solve({ pat, txt }) {
  const m = pat.length, n = txt.length;
  const res = [];
  for (let i = 0; i + m <= n; i++) {
    let j = 0;
    while (j < m && txt[i + j] === pat[j]) j++;
    if (j === m) res.push(i);
  }
  return res;
}`,
  syntaxLines: [8, 10],
  notes: [
    fn('the pattern pat and the text txt', 'returns every 0-based start where pat occurs in txt'),
    N(2, 'Stores m, the pattern length, and n, the text length.', 'Both bound the loops: a match needs m letters starting inside the text.', 'Two constants read once from the strings.', 'Reading pat.length in every loop test works but reads worse.', 'Naming sizes used in several places.'),
    N(3, 'Starts an empty list of match positions.', 'Every start where the pattern fits is added in increasing order.', 'An array that grows with push.', 'Counting matches would lose their positions.', 'Collecting results of a scan.'),
    N(4, 'Tries every start i where the pattern still fits.', 'A start later than n - m would run past the end of the text.', 'i + m <= n keeps the whole window inside txt; if m > n the loop never runs.', 'Skipping ahead after a match would miss overlapping matches.', 'Sliding a fixed-size window over a sequence.'),
    N(5, 'Starts j, the number of letters matched at this start, at 0.', 'The comparison begins with the first letter of the pattern.', 'j = 0 for every new start.', 'Comparing slices with === hides the same letter-by-letter work.', 'Resetting a counter for each candidate.'),
    N(6, 'Moves j forward while the letters keep matching.', 'The first mismatch proves this start is not a match.', 'Stops when j reaches m or txt[i + j] differs from pat[j].', 'Always comparing all m letters gives the same answer more slowly.', 'Comparing two sequences with an early exit.'),
    N(7, 'Records i if all m letters matched.', 'j === m means the loop stopped because the pattern ran out, not on a mismatch.', 'res.push(i) stores the 0-based start.', 'Testing txt.slice(i, i + m) === pat is the same check.', 'Recording a successful candidate.'),
    N(9, 'Returns the list of starts.', 'Every possible start was tried once, in increasing order.', 'A plain return of the array (empty when nothing matched).', 'Nothing else needs computing after the scan.', 'Returning all results of a search.'),
  ],
  complexity: { time: 'O(n · m)', space: 'O(1) extra', reason: 'There are n - m + 1 starts and each may compare up to m letters; besides the answer list only two indices are kept.' },
  run({ pat, txt }, t) {
    const m = pat.length;
    const n = txt.length;
    const res: number[] = [];
    const pic = (i: number | null, j: number) => textViz([{ label: 'txt', text: txt, hot: i === null ? [] : range(i, i + Math.max(j, 1)), done: res }, { label: 'pat', text: i === null ? pat : ' '.repeat(i) + pat, hot: i === null ? [] : range(i, i + Math.max(j, 1)) }]);
    t.emit('sizes', 2, `m = ${S(m)} letters in the pattern, n = ${S(n)} in the text.`, pic(null, 0), [['m', m], ['n', n]]);
    t.emit('res', 3, 'res starts empty; match starts will be added to it.', pic(null, 0), [['res', []]]);
    for (let i = 0; i + m <= n; i++) {
      t.emit('start', 4, `Try the start i = ${S(i)}.`, pic(i, 0), [['i', i]]);
      let j = 0;
      t.emit('j', 5, 'j = 0: no letter matched yet at this start.', pic(i, 0), [['j', j]]);
      while (j < m && txt[i + j] === pat[j]) j++;
      t.emit('compare', 6, j === m ? `All ${S(m)} letters match.` : `${S(j)} letter(s) match, then txt[${S(i + j)}] = ${txt[i + j] ?? ''} differs from pat[${S(j)}] = ${pat[j] ?? ''}.`, pic(i, j + (j < m ? 1 : 0)), [['j', j]]);
      if (j === m) res.push(i);
      t.emit('match?', 7, j === m ? `Record the start ${S(i)}: res = ${listText(res)}.` : `j = ${S(j)} is less than ${S(m)}, so ${S(i)} is not a match.`, pic(i, j), [['res', [...res]]]);
    }
    t.emit('return', 9, m > n ? `The pattern is longer than the text, so no start fits: return ${listText(res)}.` : `Every start has been tried: return ${listText(res)}.`, pic(null, 0), [['answer', [...res]]]);
    return res;
  },
};

export const rabinKarp: AlgorithmDef<PatTxt, number[]> = {
  id: 'rabin-karp',
  title: 'Rabin-Karp pattern search',
  source: credit(141, 'Rabin Karp Algorithm', 488, 'rabin-karp-algorithm'),
  family: 'string',
  catalogueIds: ['t0141'],
  fields: [
    { name: 'pat', label: 'Pattern', hint: 'Lowercase letters, 1 to 6 of them.' },
    { name: 'txt', label: 'Text', hint: 'Lowercase letters, 1 to 14 of them.' },
  ],
  limits: 'Pattern 1–6 and text 1–14 lowercase letters (the original allows up to 50 000 each). Hashing uses base 26 and the small modulus 101 so the numbers stay readable.',
  parse(raw) {
    return patTxtParse(raw, 6, 14);
  },
  optimalName: 'Rolling hash with a check on every hash match',
  approaches: [rkBrute],
  listing: `function solve({ pat, txt }) {
  const B = 26, M = 101;
  const m = pat.length, n = txt.length;
  const res = [];
  if (m > n) return res;
  const val = (c) => c.charCodeAt(0) - 96;
  let high = 1;
  for (let k = 1; k < m; k++) high = (high * B) % M;
  let hp = 0, hw = 0;
  for (let k = 0; k < m; k++) {
    hp = (hp * B + val(pat[k])) % M;
    hw = (hw * B + val(txt[k])) % M;
  }
  for (let i = 0; i + m <= n; i++) {
    if (hw === hp) {
      if (txt.slice(i, i + m) === pat) res.push(i);
    }
    if (i + m < n) {
      hw = (hw - val(txt[i]) * high % M + M) % M;
      hw = (hw * B + val(txt[i + m])) % M;
    }
  }
  return res;
}`,
  syntaxLines: [13, 17, 21, 22, 24],
  notes: [
    fn('the pattern pat and the text txt', 'returns every 0-based start where pat occurs in txt'),
    N(2, 'Fixes the base B = 26 and the modulus M = 101.', 'A window is read as a number in base 26; taking it mod 101 keeps the numbers small.', 'Real code uses a large prime modulus to make false hash matches rare.', 'A modulus this small is chosen only so every hash is easy to follow.', 'Choosing parameters for a polynomial hash.'),
    N(3, 'Stores m, the pattern length, and n, the text length.', 'Every window of the text has exactly m letters.', 'Two constants read once from the strings.', 'Reading pat.length in every loop test works but reads worse.', 'Naming sizes used in several places.'),
    N(4, 'Starts an empty list of match positions.', 'Confirmed starts are added in increasing order.', 'An array that grows with push.', 'Counting matches would lose their positions.', 'Collecting results of a scan.'),
    N(5, 'Returns the empty list when the pattern is longer than the text.', 'No window of m letters fits, and the first window below would read past the end.', 'An early return before any hashing.', 'Letting the loops run would read undefined letters.', 'Guarding against impossible sizes.'),
    N(6, 'Defines val, the number of a letter: a is 1, b is 2, ..., z is 26.', 'Hashes are built from numbers, not characters.', 'charCodeAt(0) - 96 maps "a" (code 97) to 1.', 'Mapping "a" to 0 would give "a" and "aa" the same hash.', 'Turning symbols into digits for hashing.'),
    N(7, 'Starts high, the weight of a window\'s first letter, at 1.', 'To drop the leftmost letter, its value times B^(m-1) must be subtracted.', 'high will become B^(m-1) mod M.', 'Calling a power function each time would repeat the work.', 'Precomputing a constant for a sliding update.'),
    N(8, 'Multiplies high by B, m - 1 times, staying below M.', 'The leftmost letter of a window sits m - 1 places from the right.', 'Each step keeps the value mod M so it never grows large.', 'Fast exponentiation is quicker for huge m but unnecessary here.', 'Computing a modular power.'),
    N(9, 'Starts hp, the pattern\'s hash, and hw, the first window\'s hash, at 0.', 'Both are built the same way so equal strings give equal hashes.', 'Two accumulators declared together.', 'Hashing with a separate helper function would read the same.', 'Preparing two hashes for comparison.'),
    N(10, 'Walks the first m letters of the pattern and of the text together.', 'The first window covers txt[0..m-1], the same size as the pattern.', 'k runs from 0 to m - 1.', 'Two separate loops would do the same work.', 'Building hashes letter by letter.'),
    N(11, 'Adds the next pattern letter: hp = (hp · B + val) mod M.', 'Shifting left by one base-26 place makes room for the new letter.', 'This is Horner\'s rule, read mod M.', 'Summing val(letter) · B^power needs the powers separately.', 'Polynomial rolling hashes.'),
    N(12, 'Adds the next text letter to the first window\'s hash.', 'hw must be built exactly as hp is, for the comparison to mean anything.', 'The same Horner step on txt[k].', 'Hashing the slice txt.slice(0, m) does the same work.', 'Hashing the first window.'),
    N(14, 'Visits every window start i where the pattern still fits.', 'hw always holds the hash of txt[i..i+m-1] when this line runs.', 'i + m <= n keeps the window inside the text.', 'Recomputing each window hash from scratch costs m steps instead of one.', 'Sliding a fixed-size window over a sequence.'),
    N(15, 'Compares the window\'s hash with the pattern\'s hash.', 'Different hashes prove the strings differ, so most windows are ruled out in one step.', 'A plain number comparison.', 'Comparing letters at every start is the brute force.', 'Using a cheap filter before an exact check.'),
    N(16, 'On equal hashes, checks the letters and records i if they really match.', 'Two different strings can share a hash mod 101 (a false match), so the hash alone is not proof.', 'slice and === compare the m letters exactly.', 'Skipping this check would report false matches.', 'Verifying a hash hit.'),
    N(18, 'Asks whether another window follows this one.', 'The last window has no next letter to roll in.', 'i + m < n means txt[i + m] exists.', 'Rolling unconditionally would read past the end of the text.', 'Stopping a sliding update at the end.'),
    N(19, 'Removes the leftmost letter\'s share, val · high, from hw.', 'That letter leaves the window as it slides right.', 'Adding M before the final mod keeps the value from going negative.', 'Recomputing the hash of the next window from scratch costs m steps.', 'Rolling-hash removal.'),
    N(20, 'Shifts hw one place and adds the new rightmost letter.', 'Now hw is the hash of the window starting at i + 1.', 'The same Horner step used to build the first window.', 'Both updates can be written as one longer expression.', 'Rolling-hash insertion.'),
    N(23, 'Returns the confirmed starts.', 'Every window was filtered by hash and checked letter by letter on a hash match.', 'A plain return of the array (empty when nothing matched).', 'Nothing else needs computing after the scan.', 'Returning all results of a search.'),
  ],
  complexity: { time: 'O(n + m) expected', space: 'O(1) extra', reason: 'Each window\'s hash is updated in constant time and letters are compared only on a hash match; with a large modulus false matches are rare, though many of them push it toward O(n · m).' },
  run({ pat, txt }, t) {
    const B = 26;
    const M = 101;
    const m = pat.length;
    const n = txt.length;
    const res: number[] = [];
    const val = (c: string) => c.charCodeAt(0) - 96;
    const pic = (lo: number | null, len: number) => textViz([{ label: 'txt', text: txt, hot: lo === null ? [] : range(lo, Math.min(n, lo + len)), done: res }, { label: 'pat', text: pat }]);
    t.emit('params', 2, 'Base B = 26 and modulus M = 101: every hash is a number from 0 to 100.', pic(null, 0), [['B', B], ['M', M]]);
    t.emit('sizes', 3, `m = ${S(m)} letters in the pattern, n = ${S(n)} in the text.`, pic(null, 0), [['m', m], ['n', n]]);
    t.emit('res', 4, 'res starts empty; confirmed starts will be added to it.', pic(null, 0), [['res', []]]);
    t.emit('fits?', 5, m > n ? `The pattern (${S(m)}) is longer than the text (${S(n)}): return [].` : 'The pattern fits inside the text, so hashing can start.', pic(null, 0), [['m', m], ['n', n]]);
    if (m > n) return res;
    t.emit('val', 6, 'val maps each letter to a number: a = 1, b = 2, up to z = 26.', pic(null, 0), [['val(a)', 1]]);
    let high = 1;
    t.emit('high', 7, 'high = 1 to begin; it will become 26^(m-1) mod 101.', pic(null, 0), [['high', high]]);
    for (let k = 1; k < m; k++) {
      high = (high * B) % M;
      t.emit('high*', 8, `Multiply by 26 and keep it mod 101: high = ${S(high)}.`, pic(null, 0), [['high', high]]);
    }
    let hp = 0;
    let hw = 0;
    t.emit('h0', 9, 'hp = 0 and hw = 0 before any letter is added.', pic(null, 0), [['hp', hp], ['hw', hw]]);
    for (let k = 0; k < m; k++) {
      const pc = pat[k] ?? 'a';
      const tc = txt[k] ?? 'a';
      t.emit('k', 10, `k = ${S(k)}: add pattern letter ${pc} and text letter ${tc}.`, pic(0, k + 1), [['k', k]]);
      hp = (hp * B + val(pc)) % M;
      t.emit('hp', 11, `hp = (previous · 26 + ${S(val(pc))}) mod 101 = ${S(hp)}.`, pic(0, k + 1), [['hp', hp]]);
      hw = (hw * B + val(tc)) % M;
      t.emit('hw', 12, `hw = (previous · 26 + ${S(val(tc))}) mod 101 = ${S(hw)}.`, pic(0, k + 1), [['hw', hw]]);
    }
    for (let i = 0; i + m <= n; i++) {
      const win = txt.slice(i, i + m);
      t.emit('window', 14, `Window ${S(i)} is ${q(win)} with hash hw = ${S(hw)}.`, pic(i, m), [['i', i], ['hw', hw], ['hp', hp]]);
      t.emit('hash=?', 15, hw === hp ? `hw = hp = ${S(hp)}: a possible match, check the letters.` : `hw = ${S(hw)} differs from hp = ${S(hp)}: not a match, no letters compared.`, pic(i, m), [['hw', hw], ['hp', hp]]);
      if (hw === hp) {
        const real = win === pat;
        if (real) res.push(i);
        t.emit('verify', 16, real ? `The letters match too: record ${S(i)}, res = ${listText(res)}.` : `${q(win)} is not ${q(pat)}: a false hash match, skip it.`, pic(i, m), [['res', [...res]]]);
      }
      const more = i + m < n;
      t.emit('more?', 18, more ? `txt[${S(i + m)}] exists, so slide the window one step right.` : 'This was the last window: nothing to roll in.', pic(i, m), [['i', i]]);
      if (more) {
        const out = txt[i] ?? 'a';
        const inn = txt[i + m] ?? 'a';
        hw = (hw - ((val(out) * high) % M) + M) % M;
        t.emit('drop', 19, `Remove ${out}: hw = (hw - ${S(val(out))} · ${S(high)} mod 101 + 101) mod 101 = ${S(hw)}.`, pic(i + 1, m - 1), [['hw', hw]]);
        hw = (hw * B + val(inn)) % M;
        t.emit('add', 20, `Add ${inn}: hw = (hw · 26 + ${S(val(inn))}) mod 101 = ${S(hw)}.`, pic(i + 1, m), [['hw', hw]]);
      }
    }
    t.emit('return', 23, `Every window was checked: return ${listText(res)}.`, pic(null, 0), [['answer', [...res]]]);
    return res;
  },
  oracle: ({ pat, txt }) => occurrences(txt, pat),
  format: (o) => listText(o),
  teaching: {
    statement: 'Given a pattern pat and a text txt of lowercase letters, return every 0-based index where pat starts inside txt, in increasing order. Occurrences may overlap. Return an empty list when there are none.',
    inputFormat: 'Two lines: the pattern (1 to 6 letters) and the text (1 to 14 letters), both lowercase.',
    outputFormat: 'The start indices in square brackets, such as [1, 4], or [] for none.',
    intuition: 'Turn every m-letter window into a number (a hash). If two windows differ in hash, they cannot be equal, so most windows are dismissed with one comparison. Sliding the window by one letter updates the hash in constant time: remove the old first letter, shift, add the new last letter.',
    bruteForce: 'Line the pattern up at every start and compare letter by letter until a mismatch: O(n · m) in the worst case, as with "aaaa…" texts.',
    optimal: 'Rabin-Karp: hash the pattern and the first window in base 26 mod 101, roll the window hash in O(1) per step, and compare letters only when the hashes match: O(n + m) expected time.',
    edgeCases: ['The pattern is longer than the text: no window fits, so the answer is [].', 'Overlapping matches, such as "aba" in "ababa": both 0 and 2 count.', 'A false hash match: two different windows share a hash mod 101, and only the letter check rejects it.'],
    mistakes: ['Trusting equal hashes without comparing the letters, which reports false matches.', 'Letting the hash go negative when removing the old letter; add M before taking the remainder.'],
    hints: ['How can you compare two strings of length m in one step most of the time?', 'If you know the hash of "bcd", how do you get the hash of "cde" without starting over?'],
    interview: 'Explain the polynomial hash, the O(1) roll (subtract, multiply, add, all mod M), and why a hash match must be verified. Mention choosing a large prime modulus (or two moduli) in practice; expected O(n + m), worst case O(n · m).',
  },
  examples: [
    { name: 'False hash matches', raw: { pat: 'bed', txt: 'fbdbedbag' }, why: '"fbd" and "bag" share the hash 72 with "bed" mod 101, but only index 3 really matches: [3].' },
    { name: 'Overlapping matches', raw: { pat: 'aba', txt: 'cababa' }, why: 'The pattern appears at 1 and again at 3, overlapping: [1, 3].' },
    { name: 'Pattern too long', raw: { pat: 'abcd', txt: 'ab' }, why: 'No window of 4 letters fits in a 2-letter text, so the answer is [].' },
  ],
  generate: (rand) => randPatTxt(rand, 6, 14),
};

// ───────────────────────────── Z function (489) ─────────────────────────────

interface TextPat {
  readonly text: string;
  readonly pattern: string;
}

/** The joined string, the z row so far (· for not yet computed), and an optional Z-box. */
function zViz(s: string, z: ReadonlyArray<number>, upto: number, hot: ReadonlyArray<number>, box: readonly [number, number] | null, found: ReadonlyArray<number>) {
  const zt = z.map((v, k) => (k === 0 || k > upto ? '·' : S(v))).join('');
  return textViz([
    { label: 's = pattern $ text', text: s, hot: [...hot], done: box ? range(box[0], box[1]) : [] },
    { label: 'z', text: zt, done: [...found] },
  ]);
}

const zBrute: Approach<TextPat, number[]> = {
  key: 'brute',
  name: 'Compute every Z value by direct comparison',
  idea: 'Join pattern + "$" + text, and for each position i count how many letters from i agree with the start of the joined string. Where that count equals the pattern length, the pattern starts there. Each count starts from 0 again, so the work can reach O(n · m).',
  listing: `function solve({ text, pattern }) {
  const s = pattern + '$' + text;
  const m = pattern.length;
  const z = new Array(s.length).fill(0);
  const res = [];
  for (let i = 1; i < s.length; i++) {
    while (i + z[i] < s.length && s[z[i]] === s[i + z[i]]) z[i]++;
    if (z[i] === m) res.push(i - m - 1);
  }
  return res;
}`,
  syntaxLines: [9, 11],
  notes: [
    fn('the text and the pattern', 'returns every 0-based start where the pattern occurs in the text'),
    N(2, 'Joins the pattern, a "$" separator and the text into one string s.', 'A match of the pattern in the text shows up as a long agreement with the start of s.', 'The "$" never appears in the input, so no agreement can run across it.', 'Computing Z values of the text against the pattern directly needs two strings in every step.', 'The standard trick for pattern search with prefix-matching arrays.'),
    N(3, 'Stores m, the pattern length.', 'A Z value of exactly m marks a full copy of the pattern.', 'One constant read from the pattern.', 'Reading pattern.length each time works but reads worse.', 'Naming a size used in a test.'),
    N(4, 'Creates the Z array, all zeros.', 'z[i] will be the length of the longest stretch from i that equals the start of s.', 'new Array(len).fill(0); z[0] is left at 0 by convention.', 'Storing only the matches would hide how the values are found.', 'Prefix-matching arrays in string algorithms.'),
    N(5, 'Starts an empty list of match positions.', 'Starts in the text are added in increasing order.', 'An array that grows with push.', 'Counting matches would lose their positions.', 'Collecting results of a scan.'),
    N(6, 'Visits every position i after the first.', 'Each position gets its own Z value.', 'i runs from 1 to the last index of s.', 'Starting only inside the text part also works for the search itself.', 'Filling an array position by position.'),
    N(7, 'Extends z[i] while the letters keep agreeing with the start of s.', 'z[i] counts how far s from i copies s from 0.', 'Compares s[z[i]] with s[i + z[i]] and stops at a mismatch or the end.', 'Reusing earlier Z values to skip comparisons is the optimal approach.', 'Measuring the longest common prefix of two positions.'),
    N(8, 'Records a match when z[i] equals the pattern length.', 'Then the m letters from i are exactly the pattern; i - m - 1 converts to a text index.', 'The pattern and "$" take m + 1 places before the text begins.', 'Comparing z[i] >= m is the same, since "$" caps Z values at m.', 'Turning Z values into match positions.'),
    N(10, 'Returns the match starts.', 'Every position of the text part was checked once.', 'A plain return of the array (empty when nothing matched).', 'Nothing else needs computing after the scan.', 'Returning all results of a search.'),
  ],
  complexity: { time: 'O((n + m) · m)', space: 'O(n + m)', reason: 'Each of the n + m + 1 positions may compare up to m letters before the "$" stops it; the joined string and the Z array take O(n + m) space.' },
  run({ text, pattern }, t) {
    const s = pattern + '$' + text;
    const m = pattern.length;
    const z: number[] = new Array<number>(s.length).fill(0);
    const res: number[] = [];
    const found: number[] = [];
    t.emit('join', 2, `s = ${q(s)}: the pattern, a "$", then the text.`, zViz(s, z, 0, [], null, found), [['s', s]]);
    t.emit('m', 3, `m = ${S(m)}: a Z value of ${S(m)} marks a full match.`, zViz(s, z, 0, range(0, m), null, found), [['m', m]]);
    t.emit('z', 4, 'The Z array starts as all zeros.', zViz(s, z, 0, [], null, found), [['z', [...z]]]);
    t.emit('res', 5, 'res starts empty; match starts will be added to it.', zViz(s, z, 0, [], null, found), [['res', []]]);
    for (let i = 1; i < s.length; i++) {
      t.emit('i', 6, `Position i = ${S(i)}, the letter ${s[i] ?? ''}.`, zViz(s, z, i - 1, [i], null, found), [['i', i]]);
      let zi = 0;
      while (i + zi < s.length && s[zi] === s[i + zi]) zi++;
      z[i] = zi;
      t.emit('extend', 7, zi === 0 ? `s[${S(i)}] = ${s[i] ?? ''} differs from s[0] = ${s[0] ?? ''}: z[${S(i)}] = 0.` : `${S(zi)} letter(s) from ${S(i)} copy the start of s: z[${S(i)}] = ${S(zi)}.`, zViz(s, z, i, range(i, i + Math.max(zi, 1)), null, found), [['z[i]', zi]]);
      const hit = zi === m;
      if (hit) {
        res.push(i - m - 1);
        found.push(i);
      }
      t.emit('match?', 8, hit ? `z[${S(i)}] = m, so the pattern starts at text index ${S(i)} - ${S(m)} - 1 = ${S(i - m - 1)}.` : `z[${S(i)}] = ${S(zi)} is not ${S(m)}: no match here.`, zViz(s, z, i, [i], null, found), [['res', [...res]]]);
    }
    t.emit('return', 10, `Every position was checked: return ${listText(res)}.`, zViz(s, z, s.length, [], null, found), [['answer', [...res]]]);
    return res;
  },
};

export const zFunction: AlgorithmDef<TextPat, number[]> = {
  id: 'z-function',
  title: 'Z function pattern search',
  source: credit(156, 'Z function', 489, 'z-function'),
  family: 'string',
  catalogueIds: ['t0156'],
  fields: [
    { name: 'text', label: 'Text', hint: 'Lowercase letters, 1 to 12 of them.' },
    { name: 'pattern', label: 'Pattern', hint: 'Lowercase letters, 1 to 5 of them.' },
  ],
  limits: 'Text 1–12 and pattern 1–5 lowercase letters (the original allows up to 50 000 each).',
  parse(raw) {
    const r = patTxtParse({ pat: raw['pattern'] ?? '', txt: raw['text'] ?? '' }, 5, 12);
    if (!r.ok) return { ok: false, errors: r.errors.map((e) => ({ ...e, field: e.field === 'pat' ? 'pattern' : 'text' })) };
    return { ok: true, input: { text: r.input.txt, pattern: r.input.pat } };
  },
  optimalName: 'Z array with a reused Z-box',
  approaches: [zBrute],
  listing: `function solve({ text, pattern }) {
  const s = pattern + '$' + text;
  const m = pattern.length;
  const z = new Array(s.length).fill(0);
  const res = [];
  let l = 0, r = 0;
  for (let i = 1; i < s.length; i++) {
    if (i < r) z[i] = Math.min(r - i, z[i - l]);
    while (i + z[i] < s.length && s[z[i]] === s[i + z[i]]) z[i]++;
    if (i + z[i] > r) {
      l = i;
      r = i + z[i];
    }
    if (z[i] === m) res.push(i - m - 1);
  }
  return res;
}`,
  syntaxLines: [13, 15, 17],
  notes: [
    fn('the text and the pattern', 'returns every 0-based start where the pattern occurs in the text'),
    N(2, 'Joins the pattern, a "$" separator and the text into one string s.', 'A match of the pattern in the text shows up as a long agreement with the start of s.', 'The "$" never appears in the input, so no agreement can run across it.', 'Computing Z values of the text against the pattern directly needs two strings in every step.', 'The standard trick for pattern search with prefix-matching arrays.'),
    N(3, 'Stores m, the pattern length.', 'A Z value of exactly m marks a full copy of the pattern.', 'One constant read from the pattern.', 'Reading pattern.length each time works but reads worse.', 'Naming a size used in a test.'),
    N(4, 'Creates the Z array, all zeros.', 'z[i] will be the length of the longest stretch from i that equals the start of s.', 'new Array(len).fill(0); z[0] is left at 0 by convention.', 'Storing only the matches would hide how the values are found.', 'Prefix-matching arrays in string algorithms.'),
    N(5, 'Starts an empty list of match positions.', 'Starts in the text are added in increasing order.', 'An array that grows with push.', 'Counting matches would lose their positions.', 'Collecting results of a scan.'),
    N(6, 'Starts the Z-box [l, r) as empty.', 'The Z-box is the stretch s[l..r-1] that copies the start of s and reaches furthest right so far.', 'l = r = 0 means no letters are known to match yet.', 'Without the box every Z value starts from 0 (the brute force).', 'Reusing earlier comparisons in linear-time string algorithms.'),
    N(7, 'Visits every position i after the first.', 'Each position gets its own Z value, from left to right.', 'i runs from 1 to the last index of s.', 'Order matters: the box only describes positions already done.', 'Filling an array position by position.'),
    N(8, 'Inside the Z-box, starts z[i] from what is already known.', 's[i..r-1] copies s[i-l..r-l-1], so z[i] is at least the smaller of r - i and z[i - l].', 'Math.min keeps the start value from claiming letters beyond r that were never checked.', 'Starting from 0 is always correct but repeats comparisons.', 'Copying a value from the mirrored position.'),
    N(9, 'Extends z[i] while the letters keep agreeing with the start of s.', 'Only letters beyond what the box already proved are compared.', 'Compares s[z[i]] with s[i + z[i]] and stops at a mismatch or the end.', 'A slice comparison would hide how many letters matched.', 'Measuring the longest common prefix of two positions.'),
    N(10, 'Asks whether this match reaches further right than the current box.', 'The box should always be the one that ends furthest right, to help the most future positions.', 'i + z[i] is one past the last matched letter.', 'Keeping the longest box instead of the furthest one would help fewer positions.', 'Maintaining a frontier while scanning.'),
    N(11, 'Moves the box\'s left end to i.', 'The new box starts at this position.', 'l = i records where the copied stretch begins.', 'Nothing else marks where the copied stretch began.', 'Updating a window\'s left edge.'),
    N(12, 'Moves the box\'s right end to i + z[i].', 'Everything before r is now known to copy the start of s.', 'r is exclusive: s[r] itself has not been matched.', 'An inclusive end would need -1 adjustments everywhere.', 'Updating a window\'s right edge.'),
    N(14, 'Records a match when z[i] equals the pattern length.', 'Then the m letters from i are exactly the pattern; i - m - 1 converts to a text index.', 'The pattern and "$" take m + 1 places before the text begins.', 'Comparing z[i] >= m is the same, since "$" caps Z values at m.', 'Turning Z values into match positions.'),
    N(16, 'Returns the match starts.', 'Every position of the text part was checked once.', 'A plain return of the array (empty when nothing matched).', 'Nothing else needs computing after the scan.', 'Returning all results of a search.'),
  ],
  complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Every successful comparison moves r right, and r never moves left, so all comparisons together are O(n + m); the joined string and Z array take O(n + m) space.' },
  run({ text, pattern }, t) {
    const s = pattern + '$' + text;
    const m = pattern.length;
    const z: number[] = new Array<number>(s.length).fill(0);
    const res: number[] = [];
    const found: number[] = [];
    let l = 0;
    let r = 0;
    const box = (): readonly [number, number] | null => (r > l ? [l, r] : null);
    t.emit('join', 2, `s = ${q(s)}: the pattern, a "$", then the text.`, zViz(s, z, 0, [], null, found), [['s', s]]);
    t.emit('m', 3, `m = ${S(m)}: a Z value of ${S(m)} marks a full match.`, zViz(s, z, 0, range(0, m), null, found), [['m', m]]);
    t.emit('z', 4, 'The Z array starts as all zeros.', zViz(s, z, 0, [], null, found), [['z', [...z]]]);
    t.emit('res', 5, 'res starts empty; match starts will be added to it.', zViz(s, z, 0, [], null, found), [['res', []]]);
    t.emit('box', 6, 'l = r = 0: no Z-box yet.', zViz(s, z, 0, [], null, found), [['l', l], ['r', r]]);
    for (let i = 1; i < s.length; i++) {
      t.emit('i', 7, `Position i = ${S(i)}, the letter ${s[i] ?? ''}.`, zViz(s, z, i - 1, [i], box(), found), [['i', i], ['l', l], ['r', r]]);
      let zi = 0;
      if (i < r) zi = Math.min(r - i, z[i - l] ?? 0);
      z[i] = zi;
      t.emit('reuse', 8, i < r ? `i is inside the box [${S(l)}, ${S(r)}): start from min(${S(r - i)}, z[${S(i - l)}] = ${S(z[i - l] ?? 0)}) = ${S(zi)}.` : `i = ${S(i)} is not inside the box, so z[${S(i)}] starts at 0.`, zViz(s, z, i, range(i, i + zi), box(), found), [['z[i]', zi]]);
      const start = zi;
      while (i + zi < s.length && s[zi] === s[i + zi]) zi++;
      z[i] = zi;
      t.emit('extend', 9, zi === start ? `The next letter s[${S(i + zi)}] does not continue the match (or s ended): z[${S(i)}] stays ${S(zi)}.` : `${S(zi - start)} more letter(s) match: z[${S(i)}] = ${S(zi)}.`, zViz(s, z, i, range(i + start, i + Math.max(zi, start + 1)), box(), found), [['z[i]', zi]]);
      const further = i + zi > r;
      t.emit('further?', 10, further ? `i + z[i] = ${S(i + zi)} passes r = ${S(r)}: this becomes the new box.` : `i + z[i] = ${S(i + zi)} does not pass r = ${S(r)}: keep the box.`, zViz(s, z, i, [i], box(), found), [['r', r]]);
      if (further) {
        l = i;
        t.emit('l', 11, `l = ${S(l)}: the new box starts at this position.`, zViz(s, z, i, [i], box(), found), [['l', l]]);
        r = i + zi;
        t.emit('r', 12, `r = ${S(r)}: letters ${S(l)} to ${S(r - 1)} copy the start of s.`, zViz(s, z, i, [i], box(), found), [['r', r]]);
      }
      const hit = zi === m;
      if (hit) {
        res.push(i - m - 1);
        found.push(i);
      }
      t.emit('match?', 14, hit ? `z[${S(i)}] = m, so the pattern starts at text index ${S(i)} - ${S(m)} - 1 = ${S(i - m - 1)}.` : `z[${S(i)}] = ${S(zi)} is not ${S(m)}: no match here.`, zViz(s, z, i, [i], box(), found), [['res', [...res]]]);
    }
    t.emit('return', 16, `Every position was checked: return ${listText(res)}.`, zViz(s, z, s.length, [], null, found), [['answer', [...res]]]);
    return res;
  },
  oracle: ({ text, pattern }) => occurrences(text, pattern),
  format: (o) => listText(o),
  teaching: {
    statement: 'Given a text and a pattern of lowercase letters, return every 0-based index where the pattern starts in the text, in increasing order (overlaps count), using the Z function. Return an empty list when there are none.',
    inputFormat: 'Two lines: the text (1 to 12 letters) and the pattern (1 to 5 letters), both lowercase.',
    outputFormat: 'The start indices in square brackets, such as [0, 3], or [] for none.',
    intuition: 'For a string s, z[i] is how many letters starting at i copy the start of s. Put the pattern first, then a separator, then the text: wherever z[i] equals the pattern length, the pattern begins in the text. The Z-box lets each Z value start from an earlier one instead of from zero.',
    bruteForce: 'Compute each z[i] by comparing letters from scratch: O((n + m) · m) time, since the separator stops every comparison after at most m letters.',
    optimal: 'Keep the Z-box [l, r) that reaches furthest right; inside it, z[i] starts at min(r - i, z[i - l]) and only new letters are compared, so the right edge only moves forward: O(n + m) time.',
    edgeCases: ['The pattern is longer than the text: no Z value in the text part can reach m, so the answer is [].', 'Overlapping matches, such as "aa" in "aaa": both 0 and 1 count.', 'A one-letter pattern: every position holding that letter is a match.'],
    mistakes: ['Forgetting the separator, so a Z value runs from the pattern into the text and reports false matches.', 'Starting z[i] at z[i - l] without capping it at r - i, claiming letters that were never checked.'],
    hints: ['What does z[i] = m mean if the pattern sits at the front of the string?', 'If s[l..r-1] copies the start of s, what do you already know about position i inside that stretch?'],
    interview: 'Define the Z array, show the pattern$text trick, then explain the Z-box and why r only moves right, giving O(n + m). Compare it with KMP: both are linear; Z values are often easier to reason about.',
  },
  examples: [
    { name: 'Two matches and a reused box', raw: { text: 'cabcabd', pattern: 'cab' }, why: 'The pattern starts at 0 and 3; inside each box the Z values start from earlier ones: [0, 3].' },
    { name: 'Overlapping run', raw: { text: 'baaab', pattern: 'aa' }, why: 'The long Z-box over "aaa" lets later positions reuse values: matches at [1, 2].' },
    { name: 'No match', raw: { text: 'xyz', pattern: 'zyx' }, why: 'No Z value in the text part reaches 3, so the answer is [].' },
  ],
  generate: (rand) => {
    const g = randPatTxt(rand, 5, 12);
    return { text: g.txt, pattern: g.pat };
  },
};
