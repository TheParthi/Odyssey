import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, err, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX = 14;
const POOL = 'abcDE12 !?.';

const header = solveNote(
  'returns a new string with the characters of s in reverse order',
  's, the text to reverse (it may be empty)',
  'A plain function: the input stays unchanged and a new string is returned.',
  'Reversing text, digits of a number written as text, or a path read from its end.',
);

export const reverseAString = problem<In, string>({
  id: 'reverse-a-string',
  title: 'Reverse a String',
  source: restCredit(1246, 'Reverse a String', [
    tufPage('reverse-a-string', 'Reverse a String'),
    page('GeeksforGeeks Practice: Reverse a String', 'https://www.geeksforgeeks.org/problems/reverse-a-string/1'),
  ]),
  family: 'recursion',
  catalogueIds: ['t1246', 't1455'],
  fields: [{ name: 's', label: 'Text s', hint: `0 to ${String(MAX)} printable characters; spaces are kept.` }],
  limits: `0–${String(MAX)} printable ASCII characters (codes 32–126), spaces included. (The original allows up to 100,000; ${String(MAX)} keeps every step readable.)`,
  parse(raw): Parsed<In> {
    const s = raw['s'] ?? '';
    if (s.length > MAX) return err('s', `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
    if (!/^[\x20-\x7E]*$/.test(s)) return err('s', 'Only printable ASCII characters (letters, digits, symbols and spaces) are accepted.');
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    return [...s].reverse().join('');
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    if (Array.isArray(v['chars'])) {
      const chars = (v['chars'] as unknown[]).map(String);
      const l = typeof v['left'] === 'number' ? v['left'] : -1;
      const r = typeof v['right'] === 'number' ? v['right'] : -1;
      const done = chars.flatMap((_, k): number[] => (l >= 0 && (k < l || k > r) ? [k] : []));
      return textViz([
        { label: 's', text: input.s },
        { label: 'chars', text: chars.join(''), hot: [l, r].filter((k) => k >= 0 && k < chars.length && l < r), done },
      ]);
    }
    const t = typeof v['t'] === 'string' ? v['t'] : '';
    const rest = typeof v['rest'] === 'string' ? v['rest'] : '';
    return textViz([
      { label: 's', text: input.s },
      { label: 't (this call)', text: t, hot: t.length > 0 ? [0] : [] },
      { label: 'rest reversed', text: rest },
    ]);
  },
  brute: {
    name: 'Recursion: reverse the rest, then put the first character last',
    idea: 'The reverse of a text is the reverse of everything after its first character, followed by that first character. A text of length 0 or 1 is its own reverse. Each call copies a slice, so the total work is quadratic and the call depth equals the length.',
    watch: ['t', 'rest'],
    listing: `function solve({ s }) {
  function rev(t) {
    if (t.length <= 1) {
      return t;
    }
    const rest = rev(t.slice(1));
    return rest + t[0];
  }
  return rev(s);
}`,
    notes: [
      header,
      N(2, 'Enters rev with t, the part of the text this call must reverse.', 'Each call handles a shorter text until it is trivial.', 't is a suffix of s: s itself, then s without its first character, and so on.', 'Passing an index instead of a slice would avoid copies; the slice keeps it readable.', 'Defining a problem in terms of a smaller copy of itself.'),
      N(3, 'Checks whether t has at most one character.', 'An empty text or a single character reads the same backwards.', 'Compares the length of t with 1.', 'Testing only length === 0 also works but makes one extra call.', 'The base case that stops the recursion.'),
      N(4, 'Returns t unchanged, since it is its own reverse.', 'Nothing is left to reorder in a text this short.', 'The value goes back to the caller waiting on line 6.', 'Returning an empty string here would lose the last character.', 'Ending the descent of a recursion.'),
      N(6, 'Reverses everything after the first character with a recursive call.', 'Trusting the smaller call is what makes recursion work.', 't.slice(1) drops the first character; rev of it comes back reversed in rest.', 'This copy of length n - 1 at each level is what makes the method O(n²).', 'Solving the smaller subproblem first.'),
      N(7, 'Returns the reversed rest with the first character placed at the end.', 'The first character of t must be the last of its reverse.', 'Concatenates rest and t[0] into a new string.', 'Putting t[0] in front would rebuild t instead of reversing it.', 'Combining a subproblem\'s answer with the current item.'),
      N(9, 'Starts the recursion on the whole text and returns its result.', 'solve only has to hand the full string to rev.', 'rev(s) returns the reversed text, which is passed straight back.', 'With up to 100,000 characters this depth would overflow the call stack.', 'A wrapper that launches a recursive helper.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n^2)', reason: 'Each of the n calls copies a slice and builds a new string of up to n characters, and n calls are on the stack at once.' },
  },
  optimal: {
    name: 'Two pointers swapping from both ends',
    idea: 'Copy the characters into an array. A left index starts at the first character and a right index at the last; swap the two characters and move both inward until they meet. Each character moves at most once, so the work is linear.',
    watch: ['chars', 'left', 'right', 'temp'],
    listing: `function solve({ s }) {
  const chars = s.split('');
  let left = 0;
  let right = chars.length - 1;
  while (left < right) {
    const temp = chars[left];
    chars[left] = chars[right];
    chars[right] = temp;
    left++;
    right--;
  }
  return chars.join('');
}`,
    notes: [
      header,
      N(2, 'Copies the characters of s into the array chars.', 'Strings cannot be changed in place in JavaScript, and s must stay unchanged anyway.', "split('') makes one array cell per character.", 'In C++ a copy of the std::string can be swapped in place directly.', 'Making a mutable copy before rearranging.'),
      N(3, 'Sets left to 0, the first character.', 'The first character must trade places with the last one.', 'left will move rightwards one step per swap.', 'Starting both indices in the middle would need an odd or even case split.', 'Setting up the classic two-pointer walk.'),
      N(4, 'Sets right to the index of the last character.', 'The last character pairs with the first one.', 'chars.length - 1 is the last index; for an empty text it is -1.', 'Using chars.length would point one past the end.', 'The second end of a two-pointer walk.'),
      N(5, 'Keeps going while left is still before right.', 'When they meet or cross, every pair has been swapped once.', 'left < right is false at once for an empty or one-character text.', 'Using <= would swap the middle character with itself, harmless but wasted.', 'Stopping two pointers that move towards each other.'),
      N(6, 'Saves the character at left in temp.', 'chars[left] is overwritten next and its value is still needed.', 'temp holds one character for the swap.', 'A destructuring swap [a, b] = [b, a] hides the same three steps.', 'The first move of a three-step swap.'),
      N(7, 'Copies the character at right into position left.', 'The character from the end belongs at the front.', 'Assigns chars[right] into chars[left].', 'Doing this before saving temp would lose the left character.', 'Moving a value across in a swap.'),
      N(8, 'Writes the saved character into position right.', 'The character from the front belongs at the end.', 'temp still holds the old chars[left].', 'Writing chars[left] here would copy the new value back by mistake.', 'Finishing a swap.'),
      N(9, 'Moves left one step to the right.', 'The front pair is done; the next pair is one step inward.', 'left++ adds 1 to the front index.', 'Forgetting this would swap the same pair forever.', 'Advancing the front pointer.'),
      N(10, 'Moves right one step to the left.', 'The back pair is done too, so the back pointer moves inward.', 'right-- subtracts 1 from the back index.', 'Moving only one pointer would skip or repeat characters.', 'Advancing the back pointer.'),
      N(12, 'Joins the swapped characters into the reversed string.', 'The function must return a string, not an array.', "join('') puts the characters together with nothing between them.", 'join() with no argument would add commas.', 'Turning a character array back into text.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'About n / 2 swaps, each O(1); the array copy of n characters is needed because s must stay unchanged.' },
  },
  teaching: {
    statement: 'Given a string s, return a new string with the same characters in the opposite order. Every character is kept exactly: spaces, digits, symbols and the case of letters. s may be empty, and the original string must not be changed.',
    inputFormat: 's: 0 or more printable ASCII characters (spaces allowed).',
    outputFormat: 'The reversed string, shown in quotes so that spaces and an empty answer are visible.',
    intuition: 'The character at index i of the answer is the character at index n - 1 - i of s. Swapping pairs from both ends towards the middle puts every character in that place with half as many swaps as characters.',
    bruteForce: 'Recursion: reverse(t) = reverse(t without its first character) + first character, with texts of length 0 or 1 returned as they are. Correct, but every level copies a slice, so it is O(n²), and the depth n would overflow the stack for long inputs.',
    optimal: 'Copy s into an array, swap chars[left] and chars[right] while left < right, moving both inward, then join. O(n) time.',
    edgeCases: ['An empty string: the answer is empty too.', 'A one-character string is its own reverse.', 'Spaces are characters and move like any other.', 'At the original limit of 100,000 characters, quadratic work and deep recursion are too slow.'],
    mistakes: ['Changing the input string when the task asks for a new one.', 'Looping left <= right with an off-by-one right index that starts at n.', 'Trimming or dropping spaces before reversing.'],
    hints: ['Which character of s ends up first in the answer?', 'If you swap the first and last characters, what problem is left?', 'When do the two ends meet?'],
    interview: 'Give the two-pointer version and its O(n) cost. Mention that C++ std::reverse does the same, that recursion is elegant but uses O(n) stack, and that reversing by code units breaks characters made of several units, such as emoji, in Unicode text.',
  },
  examples: [
    { name: 'A word', raw: { s: 'stack' }, why: 'Five characters: two swaps, and the middle one stays put.' },
    { name: 'Empty text', raw: { s: '' }, why: 'The edge case of length 0: the loop never runs and the recursion stops at once.' },
    { name: 'Spaces and symbols', raw: { s: 'Hi 5!' }, why: 'Case, a digit, a space and a symbol all move exactly as they are.' },
    { name: 'Even length', raw: { s: 'ab12' }, why: 'An even length: the pointers cross without a middle character.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 0, 1) : randInt(rand, 0, MAX);
    let s = '';
    for (let k = 0; k < n; k++) s += POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a';
    return { s };
  },
});
