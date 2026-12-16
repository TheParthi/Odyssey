import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the text that the encoded string k[...] stands for, expanding every repeat',
  's',
  'A plain function is enough; the encoded text is the whole input.',
  'Expanding compressed text, templates with repeat counts, or run-length style encodings.',
);

const MAX = 30;
const OUT = 80;

type Dec = { readonly ok: true; readonly v: string; readonly p: number } | { readonly ok: false; readonly e: string };

/** Independent check: recursive descent. Reads a sequence of letters and k[...] groups until "]" or the end. */
function readSeq(s: string, p: number): Dec {
  let out = '';
  let q = p;
  while (q < s.length && s[q] !== ']') {
    const c = s[q] ?? '';
    if (/[a-z]/.test(c)) {
      out += c;
      q++;
      continue;
    }
    if (c === '[') return { ok: false, e: `The "[" at position ${S(q)} has no number before it.` };
    const num = /^\d+/.exec(s.slice(q));
    if (num === null) return { ok: false, e: `Unexpected character "${c}" at position ${S(q)}.` };
    const k = Number(num[0]);
    if (num[0].startsWith('0') || k < 1 || k > 300) return { ok: false, e: `The count ${num[0]} at position ${S(q)} must be from 1 to 300 with no leading zero.` };
    q += num[0].length;
    if (s[q] !== '[') return { ok: false, e: `The count ${num[0]} must be followed by "[" (position ${S(q)}).` };
    if (s[q + 1] === ']') return { ok: false, e: `The brackets at position ${S(q)} are empty; put at least one letter inside.` };
    const inner = readSeq(s, q + 1);
    if (!inner.ok) return inner;
    if (s[inner.p] !== ']') return { ok: false, e: `The "[" at position ${S(q)} is never closed.` };
    if (out.length + inner.v.length * k > OUT) return { ok: false, e: `The decoded text would be longer than ${S(OUT)} characters.` };
    out += inner.v.repeat(k);
    q = inner.p + 1;
  }
  return { ok: true, v: out, p: q };
}

function decode(s: string): Dec {
  const r = readSeq(s, 0);
  if (!r.ok) return r;
  if (r.p !== s.length) return { ok: false, e: `The "]" at position ${S(r.p)} has no matching "[".` };
  if (r.v.length > OUT) return { ok: false, e: `The decoded text would be longer than ${S(OUT)} characters.` };
  return r;
}

function randEnc(rand: () => number, depth: number): string {
  let out = '';
  const parts = randInt(rand, 1, 3);
  for (let k = 0; k < parts; k++) {
    if (depth > 0 && rand() < 0.5) out += `${S(rand() < 0.15 ? randInt(rand, 10, 12) : randInt(rand, 1, 4))}[${randEnc(rand, depth - 1)}]`;
    else out += 'abcxyz'.slice(randInt(rand, 0, 5)).slice(0, randInt(rand, 1, 2));
  }
  return out;
}

export const decodeString = problem<In, string>({
  id: 'decode-string',
  title: 'Decode String',
  source: xCredit('x014', 'Decode String', [
    page('TakeUForward article: "Decode String"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/decode-string'),
    doocs(394, 'Decode String'),
    leetcode('decode-string', 394, 'Decode String'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['x014'],
  fields: [{ name: 's', label: 'Encoded text', hint: `Lowercase letters, counts from 1 to 300, and brackets, like x2[ab]; 1 to ${S(MAX)} characters; the decoded text may be at most ${S(OUT)} characters.` }],
  limits: `1–${S(MAX)} characters of lowercase letters, digits and brackets forming a valid encoding; every count from 1 to 300 and followed by a non-empty [ ]; the decoded text at most ${S(OUT)} characters so it fits on screen. (The original allows the same 30 characters, with no cap on the decoded length.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s.length === 0) return err('s', 'Enter the encoded text, for example x2[ab].');
    if (s.length > MAX) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX)}.`);
    if (!/^[a-z0-9[\]]+$/.test(s)) return err('s', 'Only lowercase letters, digits and square brackets are allowed (no spaces).');
    const r = decode(s);
    if (!r.ok) return err('s', r.e);
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    const r = decode(s);
    return r.ok ? r.v : '';
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const counts = Array.isArray(v['counts']) ? (v['counts'] as number[]).map(S).join(' ') : '';
    const parts = Array.isArray(v['parts']) ? (v['parts'] as string[]).map((x) => (x === '' ? '_' : x)).join('|') : '';
    return textViz([
      { label: 's', text: input.s, hot: i === null ? [] : [i], done: i === null ? [] : Array.from({ length: i }, (_, k) => k) },
      { label: 'cur', text: typeof v['cur'] === 'string' ? v['cur'] : '' },
      { label: 'counts', text: counts },
      { label: 'parts', text: parts },
    ]);
  },
  brute: {
    name: 'Expand the innermost group again and again',
    idea: 'The first "]" in the text closes a group with no brackets inside it. Expand that group (its count times its letters), splice the result back into the text, and repeat until no bracket is left. Every expansion copies the whole text.',
    watch: ['e', 'close', 'open', 'd', 'k', 'inner'],
    pic(v, input) {
      const e = typeof v['e'] === 'string' ? v['e'] : input.s;
      const open = typeof v['open'] === 'number' ? v['open'] : null;
      const close = typeof v['close'] === 'number' ? v['close'] : null;
      const d = typeof v['d'] === 'number' ? v['d'] : open;
      const hot = close === null ? [] : open === null || d === null || d > close ? [close] : Array.from({ length: close - d + 1 }, (_, x) => d + x);
      return textViz([
        { label: 'text now', text: e, hot },
        { label: 'inner', text: typeof v['inner'] === 'string' ? v['inner'] : '' },
      ]);
    },
    listing: `function solve({ s }) {
  let e = s;
  let close = -1;
  let open = -1;
  let d = -1;
  let k = 0;
  let inner = '';
  while (e.includes(']')) {
    close = e.indexOf(']');
    open = e.lastIndexOf('[', close);
    d = open;
    while (d > 0 && e[d - 1] >= '0' && e[d - 1] <= '9') {
      d--;
    }
    k = Number(e.slice(d, open));
    inner = e.slice(open + 1, close);
    e = e.slice(0, d) + inner.repeat(k) + e.slice(close + 1);
  }
  return e;
}`,
    notes: [
      header,
      N(2, 'Copies the encoded text into e, the text being rewritten.', 'Each round expands one group, so the text changes every round.', 'Strings never change in place; e is reassigned with each new version.', 'Working on an array of characters avoids some copies but is harder to read.', 'Evaluation by repeated rewriting.'),
      N(3, 'Declares close, the position of the first "]".', 'Declaring it once keeps it visible in every step of the trace.', 'Starts at -1, meaning no bracket found yet.', 'Declaring it inside the loop would work just as well.', 'Keeping scan positions in one place.'),
      N(4, 'Declares open, the "[" that matches close.', 'The group\'s letters lie between open and close.', 'Starts at -1, meaning no bracket found yet.', 'Declaring it inside the loop would work just as well.', 'Keeping scan positions in one place.'),
      N(5, 'Declares d, where the group\'s count starts.', 'The digits sit right before "[", and there may be several of them.', 'Starts at -1 and is set each round.', 'Allowing only one-digit counts would remove this scan but break counts like 12.', 'Keeping scan positions in one place.'),
      N(6, 'Declares k, the repeat count of the group.', 'The group\'s letters are written k times.', 'Starts at 0 and is read from the text each round.', 'Reading the count inline inside repeat would hide it from the trace.', 'Naming a parsed number before using it.'),
      N(7, 'Declares inner, the letters inside the group.', 'These are the letters that get repeated.', 'Starts empty and is cut from the text each round.', 'Inlining the slice into the rewrite line would make it hard to follow.', 'Naming a piece of text before using it.'),
      N(8, 'Repeats while some group is still unexpanded.', 'Every group ends with "]", and the fully decoded text has none.', 'includes looks for any "]" in e.', 'Counting the groups first and looping that many times works too.', 'Reducing until no rule applies.'),
      N(9, 'Finds the first "]", close.', 'The first closing bracket ends a group that contains no other group.', 'indexOf scans from the left.', 'The last "[" works too, scanning the other way.', 'Finding an innermost bracket pair.'),
      N(10, 'Finds the "[" that opens this group, open.', 'It is the last "[" before close; no bracket lies between them.', 'lastIndexOf searches backwards from close.', 'Counting bracket depth is only needed for an outer group.', 'Matching an innermost bracket pair.'),
      N(11, 'Starts the count\'s start position d at the "[".', 'The count is the run of digits just left of open.', 'd moves left from open while it sees digits.', 'A regular expression on the text before open would find the digits too.', 'Scanning backwards over a token.'),
      N(12, 'Moves left while the character before d is a digit.', 'Counts can have up to three digits, like 12 or 300.', 'Compares the character with "0" and "9" as text.', 'Number.isInteger(Number(...)) is longer and slower for one character.', 'Reading a multi-digit number backwards.'),
      N(13, 'Steps d one place to the left.', 'The character there was a digit, so it belongs to the count.', 'd shrinks by one, toward the start of the count.', 'Collecting the digits into a string would need reversing.', 'Advancing a scan index.'),
      N(15, 'Reads the repeat count, k.', 'The digits from d up to open form the count.', 'slice cuts them out and Number converts them.', 'parseInt would also work on the same slice.', 'Turning digits into a number.'),
      N(16, 'Cuts out the letters inside the group, inner.', 'They are what gets repeated.', 'slice from just after "[" up to the "]".', 'Building the letters one by one would need a loop.', 'Extracting a bracketed piece of text.'),
      N(17, 'Replaces the whole group by its expansion.', 'The count, the brackets and the letters become the letters repeated k times.', 'Glues the text before d, inner repeated k times, and the text after close.', 'A string builder would avoid copying, but each round still rewrites the text.', 'Rewriting text in place of a pattern.'),
      N(19, 'Returns the fully decoded text.', 'No "]" is left, so every group has been expanded.', 'e now holds only letters.', 'Returning the number of rounds would answer a different question.', 'Reading the result after a reduction.'),
    ],
    complexity: { time: 'O(g · L)', space: 'O(L)', reason: 'Each of the g groups is expanded in a round that copies the whole text, which is at most L characters long (L = decoded length); the text itself takes O(L).' },
  },
  optimal: {
    name: 'One pass with a stack of counts and a stack of texts',
    idea: 'Read the text once. Digits build the current count. "[" saves the count and the text built so far on two stacks and starts fresh. "]" pops them: the saved text plus the current text repeated by the saved count becomes the current text. Letters are simply appended.',
    watch: ['i', 'c', 'k', 'cur', 'counts', 'parts'],
    listing: `function solve({ s }) {
  const counts = [];
  const parts = [];
  let cur = '';
  let k = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c >= '0' && c <= '9') {
      k = k * 10 + Number(c);
    } else if (c === '[') {
      counts.push(k);
      parts.push(cur);
      cur = '';
      k = 0;
    } else if (c === ']') {
      cur = parts.pop() + cur.repeat(counts.pop());
    } else {
      cur += c;
    }
  }
  return cur;
}`,
    notes: [
      header,
      N(2, 'Creates the stack of saved repeat counts.', 'Each open group needs its count again when it closes.', 'A plain array used only with push and pop.', 'One stack of [count, text] pairs works just as well.', 'Parsing nested structures with explicit stacks.'),
      N(3, 'Creates the stack of saved texts.', 'The text built before a group resumes after the group closes.', 'A plain array used only with push and pop.', 'Recursion keeps this on the call stack instead.', 'Parsing nested structures with explicit stacks.'),
      N(4, 'Starts the current text, cur, empty.', 'cur collects the decoded letters of the innermost open group.', 'An empty string that grows as letters arrive.', 'An array of characters joined at the end avoids repeated copies.', 'Building output incrementally.'),
      N(5, 'Starts the current count, k, at 0.', 'Digits arrive one at a time and must be combined.', 'A plain number built digit by digit.', 'Collecting digit characters and converting at "[" also works.', 'Parsing a multi-digit number on the fly.'),
      N(6, 'Walks through the encoded text left to right, i.', 'Every character is handled exactly once.', 'i runs over every index.', 'for (const c of s) reads the same characters without the index.', 'A single left-to-right pass.'),
      N(7, 'Reads the character at position i, c.', 'The character decides which of the four actions happens.', 'String lookup by index.', 'Using s[i] everywhere would make each test longer.', 'Reading the next input symbol.'),
      N(8, 'Checks whether c is a digit.', 'Digits belong to the count of the next group.', 'Compares the character with "0" and "9" as text.', 'A regular expression test is clearer to some but slower.', 'Classifying a character.'),
      N(9, 'Adds the digit to the count, k.', 'A count like 12 arrives as "1" then "2".', 'Shifts the old count one decimal place left and adds the new digit.', 'Restarting k at each digit would read 12 as 2.', 'Building a number from its digits.'),
      N(10, 'Takes this branch when a group opens.', 'A "[" starts a new, deeper group.', 'Compares c with "[".', 'Calling a recursive function here is the other classic approach.', 'Entering a nested level.'),
      N(11, 'Saves the group\'s count on the counts stack.', 'It is needed when the matching "]" arrives.', 'push puts k on top of the stack.', 'Storing it with the text as a pair needs one stack instead of two.', 'Saving state before going deeper.'),
      N(12, 'Saves the text built so far on the parts stack.', 'The group\'s expansion will be appended to it later.', 'push puts cur on top of the stack.', 'Recursion would keep it in a local variable instead.', 'Saving state before going deeper.'),
      N(13, 'Starts a fresh current text for the group.', 'Only the group\'s own letters should be repeated.', 'cur is set back to the empty string.', 'Remembering a start position in one shared buffer also works.', 'Entering a nested level with clean state.'),
      N(14, 'Resets the count to 0.', 'The next count belongs to some later group.', 'k is set back to 0.', 'Forgetting this would glue two counts together, like 2 and 3 into 23.', 'Clearing a number after it is used.'),
      N(15, 'Takes this branch when a group closes.', 'A "]" ends the innermost open group.', 'Compares c with "]".', 'Returning from a recursive call is the other classic approach.', 'Leaving a nested level.'),
      N(16, 'Joins the saved text with this group repeated.', 'The group\'s letters appear count times after the text that came before the group.', 'Pops the saved text and the saved count, and repeats cur that many times.', 'Popping into named variables first would add two lines.', 'Combining a finished inner level with its outer level.'),
      N(18, 'Appends the letter to the current text.', 'Plain letters are copied as they are.', 'cur grows by one character.', 'Collecting letters in an array would avoid string copying.', 'Building output incrementally.'),
      N(21, 'Returns the decoded text.', 'Every group has closed, so cur holds the whole expansion.', 'cur is the outermost level\'s text.', 'Checking that both stacks are empty would catch invalid input.', 'Reading the result of a stack-based parse.'),
    ],
    complexity: { time: 'O(n + L)', space: 'O(n + L)', reason: 'Each of the n input characters is handled once and every output character is written a bounded number of times per level; the stacks hold at most one entry per open group, and the texts hold up to L characters.' },
  },
  teaching: {
    statement: 'A text is encoded with a repeat rule: k[...] means "the part inside the brackets, written k times", and groups can be nested. Letters outside any group are kept as they are. The encoding is always valid, and every count is a whole number from 1 to 300. Return the decoded text.',
    inputFormat: 's: lowercase letters, digits and square brackets forming a valid encoding.',
    outputFormat: 'The decoded text: lowercase letters only.',
    intuition: 'A group can only be expanded once its inside is known, and its inside may contain more groups. So remember the outer state when a group opens and restore it when the group closes: that is a stack.',
    bruteForce: 'Repeatedly find the first "]", expand its group and rewrite the whole text. Each expansion copies the text, so it costs about (number of groups) × (decoded length).',
    optimal: 'One pass with a stack of counts and a stack of texts: "[" pushes, "]" pops and repeats, letters append. O(n + L) time where L is the decoded length.',
    edgeCases: ['A single letter (length 1) decodes to itself.', 'Counts with several digits, such as 12[q].', 'Letters both before and after a group, such as x2[y]z.', 'Groups nested two or more levels deep.'],
    mistakes: ['Reading only one digit of the count, so 12 becomes 2.', 'Forgetting to reset the count after "[", which glues counts together.', 'Repeating the whole text built so far instead of only the group\'s own part.'],
    hints: ['When a "]" arrives, what two things do you need to remember from when its "[" arrived?', 'Nested groups close in the reverse order they opened. Which structure gives things back in reverse order?'],
    interview: 'Ask whether the input is always valid and whether digits appear outside counts. A stack solution or a recursive one are both fine; be ready to explain the cost in terms of the decoded length, not just the input length.',
  },
  examples: [
    { name: 'Nested groups with letters around them', raw: { s: 'x2[y3[z]]w' }, why: 'The inner 3[z] is expanded inside each copy of the outer group: xyzzzyzzzw.' },
    { name: 'A two-digit count', raw: { s: '12[q]' }, why: 'Both digits must be read: twelve q characters.' },
    { name: 'Single letter', raw: { s: 'a' }, why: 'The smallest input: no groups, the text is its own decoding.' },
    { name: 'Two groups side by side', raw: { s: 'ab2[c]3[de]' }, why: 'Each group closes before the next opens: abccdedede.' },
  ],
  generate(rand) {
    for (let tries = 0; tries < 20; tries++) {
      const s = randEnc(rand, rand() < 0.3 ? 0 : 2);
      if (s.length <= MAX && decode(s).ok) return { s };
    }
    return { s: 'a' };
  },
});
