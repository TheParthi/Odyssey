import { err, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { hashViz, N, textViz } from '../basics/kit.js';
import { credit } from '../maths/kit.js';

/**
 * Strings, medium (Odyssey Sheet positions 161–164): two parentheses problems that need only a
 * running depth, and two conversions from text to a number (Roman numerals, and atoi).
 */

const S = String;
const q = (s: string) => JSON.stringify(s);
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

const fn = (args: string, does: string) =>
  N(1, `Declares solve, which ${does}.`, `The playground and the tests call solve with ${args}.`, 'The input object is destructured so the string can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Any small computation over a string.');

interface Str {
  readonly s: string;
}

/** Whether every ")" closes an earlier "(" and nothing is left open. */
function balanced(s: string): boolean {
  let d = 0;
  for (const ch of s) {
    if (ch === '(') d++;
    else if (ch === ')') d--;
    if (d < 0) return false;
  }
  return d === 0;
}

function parenText(raw: string | undefined, field: string, opts: { min: number; max: number; alphabet: RegExp; describe: string }): Parsed<string> {
  const s = (raw ?? '').replace(/\s+/g, '');
  if (s.length < opts.min) return err(field, s.length === 0 ? 'Enter a string of parentheses, such as (()()).' : `Enter at least ${S(opts.min)} characters.`);
  if (s.length > opts.max) return err(field, `${S(s.length)} characters is over the limit of ${S(opts.max)}.`);
  if (!opts.alphabet.test(s)) return err(field, `Only ${opts.describe} are accepted.`);
  if (!balanced(s)) return err(field, `${q(s)} is not balanced: every ")" must close an earlier "(", and every "(" must be closed.`);
  return { ok: true, input: s };
}

// ───────────────────────────── Remove outermost parentheses ─────────────────────────────

const outerBrute: Approach<Str, string> = {
  key: 'brute',
  name: 'Cut into pieces, then trim each piece',
  idea: 'First cut the string into its primitive pieces (each ends where the balance returns to 0) and store them; then drop the first and last character of every piece and join the rest. Two passes, and every piece is copied into a list first.',
  listing: `function solve({ s }) {
  const pieces = [];
  let start = 0, bal = 0;
  for (let i = 0; i < s.length; i++) {
    bal += s[i] === '(' ? 1 : -1;
    if (bal === 0) {
      pieces.push(s.slice(start, i + 1));
      start = i + 1;
    }
  }
  let out = '';
  for (const p of pieces) {
    out += p.slice(1, -1);
  }
  return out;
}`,
  syntaxLines: [9, 10, 14, 16],
  notes: [
    fn('the parentheses string', 'removes the outermost pair from every primitive piece'),
    N(2, 'Starts an empty list for the primitive pieces.', 'The first pass cuts the string into pieces before anything is trimmed.', 'An array literal that grows with push.', 'Trimming during the same pass needs no list at all (the optimal approach).', 'Splitting text into self-contained chunks.'),
    N(3, 'Sets start, where the current piece begins, and bal, the open count.', 'A piece ends exactly when every bracket opened inside it is closed again.', 'start = 0 and bal = 0 before the first character.', 'A stack of open brackets would do the same job with more memory.', 'Tracking nesting with a single counter.'),
    N(4, 'Walks the string one index at a time.', 'Each character changes the balance, and any one may end a piece.', 'i runs from 0 to the last index.', 'for...of over the characters would lose the index the slice needs.', 'Index-based scans that need slice positions.'),
    N(5, 'Adds 1 for "(" and subtracts 1 for ")".', 'bal is the number of brackets open after this character.', 'A conditional expression picks +1 or -1.', 'Two if statements do the same thing in more lines.', 'Counting nesting depth while scanning.'),
    N(6, 'Asks whether the balance has dropped back to 0.', 'Then the characters from start to i form one primitive piece.', 'A plain equality test after the update.', 'Checking for a ")" first is unnecessary: only a ")" can bring the count to 0.', 'Detecting the end of a balanced group.'),
    N(7, 'Copies the finished piece into the list.', 'The second pass trims each stored piece.', 's.slice(start, i + 1) includes the closing bracket at i.', 'Storing only the start and end indices would avoid the copies.', 'Collecting segments of a string.'),
    N(8, 'Moves start to the character after the piece.', 'The next piece begins right there.', 'start becomes i + 1.', 'Recomputing start from the stored pieces would be slower.', 'Starting the next segment after a split.'),
    N(11, 'Starts the answer as an empty string.', 'The trimmed pieces are joined onto it in order.', 'A string that grows by concatenation.', 'Collecting parts in an array and joining once is equivalent.', 'Building a result string piece by piece.'),
    N(12, 'Walks the stored pieces in order.', 'Each piece loses its own outermost pair.', 'for...of hands over each piece string.', 'An index loop over pieces.length is the same walk.', 'Processing a list of segments.'),
    N(13, 'Appends the piece without its first and last characters.', 'Those two are the outermost "(" and ")" of the piece.', 'slice(1, -1) keeps everything from index 1 up to the last character.', 'Using substring(1, p.length - 1) gives the same text.', 'Trimming delimiters from a token.'),
    N(15, 'Returns the joined result.', 'Every primitive piece has lost exactly its outermost pair.', 'A plain return of the built string.', 'Nothing else needs computing after the join.', 'Returning text built from parts.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character is read once in the first pass and copied at most twice; the pieces list and the answer together hold up to n characters.' },
  run({ s }, t) {
    const pieces: string[] = [];
    const pic = (hot: number[], from: number) => textViz([{ label: 's', text: s, hot, done: range(0, from) }, ...pieces.map((p, k) => ({ label: `piece ${S(k)}`, text: p }))]);
    t.emit('pieces', 2, 'pieces starts empty; the string will be cut into it.', pic([], 0), [['pieces', []]]);
    let start = 0;
    let bal = 0;
    t.emit('start', 3, 'start = 0 and bal = 0: no bracket is open yet.', pic([], 0), [['start', start], ['bal', bal]]);
    for (let i = 0; i < s.length; i++) {
      t.emit('index', 4, `i = ${S(i)}, the character ${q(s[i] ?? '')}.`, pic([i], start), [['i', i], ['bal', bal]]);
      bal += s[i] === '(' ? 1 : -1;
      t.emit('bal', 5, s[i] === '(' ? `An opening bracket: bal rises to ${S(bal)}.` : `A closing bracket: bal falls to ${S(bal)}.`, pic([i], start), [['i', i], ['bal', bal]]);
      t.emit('zero?', 6, bal === 0 ? 'bal is 0: a primitive piece ends here.' : `bal is ${S(bal)}, not 0: the piece goes on.`, pic([i], start), [['bal', bal]]);
      if (bal === 0) {
        pieces.push(s.slice(start, i + 1));
        t.emit('push', 7, `Store the piece ${q(pieces[pieces.length - 1] ?? '')}.`, pic([], i + 1), [['pieces', [...pieces]]]);
        start = i + 1;
        t.emit('next', 8, `The next piece starts at ${S(start)}.`, pic([], start), [['start', start]]);
      }
    }
    let out = '';
    const pic2 = (k: number | null) => textViz([...pieces.map((p, j) => ({ label: `piece ${S(j)}`, text: p, hot: j === k ? [0, p.length - 1] : [] })), { label: 'out', text: out }]);
    t.emit('out', 11, 'out starts empty; trimmed pieces join it in order.', pic2(null), [['out', out]]);
    pieces.forEach((p, k) => {
      t.emit('piece', 12, `Piece ${S(k)} is ${q(p)}.`, pic2(k), [['p', p]]);
      out += p.slice(1, -1);
      t.emit('trim', 13, `Drop its outer pair and append ${q(p.slice(1, -1))}: out = ${q(out)}.`, pic2(k), [['out', out]]);
    });
    t.emit('return', 15, `Return the answer ${q(out)}.`, pic2(null), [['answer', out]]);
    return out;
  },
};

export const removeOuterParens: AlgorithmDef<Str, string> = {
  id: 'remove-outer-parens',
  title: 'Remove the outermost parentheses',
  source: credit(420, 'Remove Outermost Parentheses', 161, 'remove-outermost-parentheses'),
  family: 'string',
  catalogueIds: ['t0420'],
  fields: [{ name: 's', label: 'Parentheses', hint: 'A balanced string of ( and ), up to 20 characters.' }],
  limits: '2–20 characters, only ( and ), balanced (the original allows up to 100 000).',
  parse(raw) {
    const r = parenText(raw['s'], 's', { min: 2, max: 20, alphabet: /^[()]+$/, describe: 'the characters ( and )' });
    return r.ok ? { ok: true, input: { s: r.input } } : r;
  },
  optimalName: 'One pass with a depth counter',
  approaches: [outerBrute],
  listing: `function solve({ s }) {
  let depth = 0;
  let out = '';
  for (const ch of s) {
    if (ch === '(') {
      if (depth > 0) out += ch;
      depth++;
    } else {
      depth--;
      if (depth > 0) out += ch;
    }
  }
  return out;
}`,
  syntaxLines: [8, 11, 12, 14],
  notes: [
    fn('the parentheses string', 'removes the outermost pair from every primitive piece'),
    N(2, 'Sets depth, the number of brackets open before the current character, to 0.', 'A bracket is outermost exactly when it opens from depth 0 or closes back to depth 0.', 'A single counter; no stack is needed because only one kind of bracket exists.', 'A stack of open brackets gives the same depth with more memory.', 'Tracking nesting level in parsers and formatters.'),
    N(3, 'Starts the answer as an empty string.', 'Every bracket that is not outermost is copied into it.', 'A string that grows by concatenation.', 'Collecting characters in an array and joining once is equivalent.', 'Building filtered text.'),
    N(4, 'Walks the characters from left to right.', 'Each bracket is either kept or dropped, decided on the spot.', 'for...of hands over each character in order.', 'An index loop works too; the index itself is not needed here.', 'Single-pass filters over a string.'),
    N(5, 'Asks whether the character is an opening bracket.', 'Opening and closing brackets change the depth at different moments.', 'Compares with "("; anything else here is ")".', 'A switch on the character is longer for two cases.', 'Branching on token type in a scanner.'),
    N(6, 'Keeps the "(" only if some bracket is already open.', 'At depth 0 this "(" starts a new primitive piece, so it is an outermost one.', 'The test is done before depth rises, so it sees the depth outside this bracket.', 'Testing after depth++ would need depth > 1 instead; either order works if consistent.', 'Deciding whether to emit a token based on context.'),
    N(7, 'Raises the depth by one.', 'This bracket is now open around whatever follows.', 'depth++ after the test above.', 'Nothing simpler exists for a counter that tracks nesting.', 'Entering a nested level.'),
    N(9, 'Lowers the depth by one for a ")".', 'This bracket closes the most recent open one.', 'depth-- before the test below.', 'Lowering it after the test would need depth > 1 instead.', 'Leaving a nested level.'),
    N(10, 'Keeps the ")" only if some bracket is still open after it.', 'If depth is now 0, this ")" closes a primitive piece and is outermost.', 'The test runs after the decrement, so it sees the depth outside this bracket.', 'A stack would tell the same thing by checking whether it became empty.', 'Deciding whether to emit a token based on context.'),
    N(13, 'Returns the kept characters.', 'Every outermost bracket has been skipped and every other one kept in order.', 'A plain return of the built string.', 'Nothing else needs computing after the pass.', 'Returning a filtered string.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass over n characters with constant work each; apart from the depth counter, only the answer string of up to n characters is stored.' },
  run({ s }, t) {
    let depth = 0;
    let out = '';
    const pic = (i: number | null, kept: number[], dropped: number[]) => textViz([{ label: 's', text: s, hot: i === null ? [] : [i], done: kept, off: dropped }, { label: 'out', text: out }]);
    const kept: number[] = [];
    const dropped: number[] = [];
    t.emit('depth', 2, 'depth = 0: nothing is open yet.', pic(null, kept, dropped), [['depth', depth]]);
    t.emit('out', 3, 'out starts empty; kept brackets join it.', pic(null, kept, dropped), [['out', out]]);
    [...s].forEach((ch, i) => {
      t.emit('char', 4, `Character ${S(i)} is ${q(ch)}, at depth ${S(depth)}.`, pic(i, kept, dropped), [['ch', ch], ['depth', depth]]);
      t.emit('open?', 5, ch === '(' ? 'It is an opening bracket.' : 'It is a closing bracket.', pic(i, kept, dropped), [['ch', ch]]);
      if (ch === '(') {
        const keep = depth > 0;
        if (keep) {
          out += ch;
          kept.push(i);
        } else dropped.push(i);
        t.emit('keep(', 6, keep ? `depth ${S(depth)} > 0: it is inside a piece, keep it. out = ${q(out)}.` : 'depth is 0: it opens a new piece, so it is outermost. Drop it.', pic(i, kept, dropped), [['depth', depth], ['out', out]]);
        depth++;
        t.emit('depth++', 7, `depth rises to ${S(depth)}.`, pic(i, kept, dropped), [['depth', depth]]);
      } else {
        depth--;
        t.emit('depth--', 9, `depth falls to ${S(depth)}.`, pic(i, kept, dropped), [['depth', depth]]);
        const keep = depth > 0;
        if (keep) {
          out += ch;
          kept.push(i);
        } else dropped.push(i);
        t.emit('keep)', 10, keep ? `depth ${S(depth)} > 0: still inside a piece, keep it. out = ${q(out)}.` : 'depth is back to 0: it closes the piece, so it is outermost. Drop it.', pic(i, kept, dropped), [['depth', depth], ['out', out]]);
      }
    });
    t.emit('return', 13, `Return the answer ${q(out)}.`, pic(null, kept, dropped), [['answer', out]]);
    return out;
  },
  oracle: ({ s }) => {
    // Depth before each character from a prefix count; a bracket is outermost when it opens from
    // depth 0 or closes back to depth 0.
    const before: number[] = [];
    let d = 0;
    for (const ch of s) {
      before.push(d);
      d += ch === '(' ? 1 : -1;
    }
    return [...s].filter((ch, i) => (ch === '(' ? before[i] !== 0 : (before[i] ?? 0) - 1 !== 0)).join('');
  },
  format: (o) => q(o),
  teaching: {
    statement: 'A balanced string of brackets is made of primitive pieces: balanced groups that cannot be split into two smaller balanced groups, written one after another. Remove the outermost "(" and ")" of every primitive piece and return what is left.',
    inputFormat: 'One balanced string of ( and ), 2 to 20 characters.',
    outputFormat: 'The remaining brackets, in quotes ("" when nothing is left).',
    intuition: 'A bracket is outermost exactly when it opens from depth 0 or closes back down to depth 0. So keep a depth counter and copy every bracket that happens at a depth above 0.',
    bruteForce: 'Cut the string into primitive pieces using a balance counter, store them, then trim the first and last character of each and join: O(n) time but an extra list of pieces.',
    optimal: 'One pass with a depth counter: keep "(" when the depth before it is above 0 and ")" when the depth after it is above 0: O(n) time, no list of pieces.',
    edgeCases: ['Pieces with nothing inside, such as "()()": every bracket is outermost and the answer is "".', 'A single piece: the answer is that piece without its two ends.', 'Deep nesting such as "((()))": only the two outer brackets go.'],
    mistakes: ['Checking the depth on the wrong side of the update, which keeps or drops the wrong bracket.', 'Removing only the first and last character of the whole string instead of each primitive piece.'],
    hints: ['What is the depth just before a piece starts and just after it ends?', 'Can you decide for each bracket, on the spot, whether it is outermost?'],
    interview: 'Explain the depth rule, then point out that the stack in the usual solution only ever needs its size, so a counter is enough; O(n) time, and O(1) space beyond the output.',
  },
  examples: [
    { name: 'Two kinds of piece', raw: { s: '((()))(()())' }, why: 'A deep piece and a wide piece: "(())" and "()()" remain.' },
    { name: 'Nothing left', raw: { s: '()()' }, why: 'Every bracket is outermost, so the answer is the empty string.' },
    { name: 'One piece', raw: { s: '(())()' }, why: 'The first piece keeps its inner pair; the second piece vanishes.' },
  ],
  generate: (rand) => {
    const pairs = randInt(rand, 1, 10);
    let s = '';
    let open = 0;
    let left = pairs;
    while (left > 0 || open > 0) {
      if (left > 0 && (open === 0 || rand() < 0.5)) {
        s += '(';
        open++;
        left--;
      } else {
        s += ')';
        open--;
      }
    }
    return { s };
  },
};

// ───────────────────────────── Maximum nesting depth ─────────────────────────────

function stackViz(tokens: string, at: number | null, stack: ReadonlyArray<string>, output: ReadonlyArray<string>): Viz {
  return { kind: 'stack', tokens: [...tokens], at, stack: [...stack], output: [...output] };
}

const depthBrute: Approach<Str, number> = {
  key: 'brute',
  name: 'Keep the open brackets on a stack',
  idea: 'Push every "(" on a stack and pop one for every ")"; the stack height is the current depth, and the tallest it ever gets is the answer. Correct, but the stack stores up to D brackets when only their number matters.',
  listing: `function solve({ s }) {
  const stack = [];
  let best = 0;
  for (const ch of s) {
    if (ch === '(') {
      stack.push(ch);
      best = Math.max(best, stack.length);
    } else if (ch === ')') {
      stack.pop();
    }
  }
  return best;
}`,
  syntaxLines: [10, 11, 13],
  notes: [
    fn('the expression string', 'returns how deeply its parentheses are nested at most'),
    N(2, 'Starts an empty stack for the brackets that are still open.', 'Its height at any moment is the current nesting depth.', 'An array used only through push and pop.', 'A plain counter gives the same height without storing anything (the optimal approach).', 'Matching brackets in parsers and editors.'),
    N(3, 'Sets best, the deepest nesting seen so far, to 0.', 'A string with no brackets has depth 0.', 'A let that can only grow.', 'Recording every height and taking the maximum at the end costs memory.', 'Keeping a running maximum.'),
    N(4, 'Walks the characters from left to right.', 'Only brackets change the depth; other characters are skipped.', 'for...of hands over each character in order.', 'An index loop works too; the index is not needed here.', 'Single-pass scans over an expression.'),
    N(5, 'Asks whether the character is an opening bracket.', 'An opening bracket is the only thing that makes the nesting deeper.', 'Compares with "(".', 'A switch on the character is longer for these few cases.', 'Branching on token type in a scanner.'),
    N(6, 'Pushes the bracket onto the stack.', 'It stays open until a matching ")" arrives.', 'push adds it at the top of the stack.', 'Pushing the index instead would let you report where the deepest point is.', 'Opening a nested scope.'),
    N(7, 'Updates best if the stack is now taller than ever before.', 'The depth just reached a new level, which may be the maximum.', 'Math.max of best and the stack height.', 'An if with an assignment does the same thing.', 'Recording a peak value during a scan.'),
    N(8, 'Otherwise asks whether the character is a closing bracket.', 'Digits and operators must leave the stack alone.', 'Compares with ")" only after "(" was ruled out.', 'Testing ")" first would work equally well.', 'Ignoring tokens that do not affect structure.'),
    N(9, 'Pops the most recent open bracket.', 'This ")" closes it, so the nesting is one level shallower.', 'pop removes the top of the stack; the string is valid, so it is never empty here.', 'A counter would simply subtract 1.', 'Closing a nested scope.'),
    N(12, 'Returns the deepest nesting seen.', 'best holds the tallest the stack ever was.', 'A plain return of the running maximum.', 'Nothing else needs computing after the scan.', 'Returning a peak measurement.'),
  ],
  complexity: { time: 'O(n)', space: 'O(D)', reason: 'Each of the n characters is handled once with constant work; the stack holds at most D brackets, where D is the answer.' },
  run({ s }, t) {
    const stack: string[] = [];
    const depths: string[] = [...s].map(() => '');
    let best = 0;
    t.emit('stack', 2, 'The stack starts empty: no bracket is open.', stackViz(s, null, stack, depths), [['stack', []]]);
    t.emit('best', 3, 'best = 0 until a bracket is opened.', stackViz(s, null, stack, depths), [['best', best]]);
    [...s].forEach((ch, i) => {
      t.emit('char', 4, `Character ${S(i)} is ${q(ch)}.`, stackViz(s, i, stack, depths), [['ch', ch]]);
      t.emit('open?', 5, ch === '(' ? 'It is an opening bracket.' : 'It is not an opening bracket.', stackViz(s, i, stack, depths), [['ch', ch]]);
      if (ch === '(') {
        stack.push(ch);
        depths[i] = S(stack.length);
        t.emit('push', 6, `Push it: the stack is ${S(stack.length)} high.`, stackViz(s, i, stack, depths), [['stack', [...stack]]]);
        best = Math.max(best, stack.length);
        t.emit('best', 7, `best = max(best, ${S(stack.length)}) = ${S(best)}.`, stackViz(s, i, stack, depths), [['best', best]]);
        return;
      }
      t.emit('close?', 8, ch === ')' ? 'It is a closing bracket.' : `${q(ch)} is not a bracket: nothing changes.`, stackViz(s, i, stack, depths), [['ch', ch]]);
      if (ch === ')') {
        stack.pop();
        depths[i] = S(stack.length);
        t.emit('pop', 9, `Pop one: the stack is ${S(stack.length)} high.`, stackViz(s, i, stack, depths), [['stack', [...stack]]]);
      }
    });
    t.emit('return', 12, `Return the answer ${S(best)}.`, stackViz(s, null, stack, depths), [['answer', best]]);
    return best;
  },
};

export const maxParenDepth: AlgorithmDef<Str, number> = {
  id: 'max-paren-depth',
  title: 'Maximum nesting depth of parentheses',
  source: credit(392, 'Maximum Nesting Depth of the Parentheses', 162, 'maximum-nesting-depth-of-the-parentheses'),
  family: 'string',
  catalogueIds: ['t0392'],
  fields: [{ name: 's', label: 'Expression', hint: 'Digits, + - * / and balanced ( ), up to 20 characters, no spaces.' }],
  limits: '1–20 characters: digits, + - * / and parentheses, with the parentheses balanced (the original allows up to 100).',
  parse(raw) {
    const r = parenText(raw['s'], 's', { min: 1, max: 20, alphabet: /^[0-9+\-*/()]+$/, describe: 'digits, + - * / and parentheses' });
    return r.ok ? { ok: true, input: { s: r.input } } : r;
  },
  optimalName: 'Count the depth, keep the maximum',
  approaches: [depthBrute],
  listing: `function solve({ s }) {
  let depth = 0, best = 0;
  for (const ch of s) {
    if (ch === '(') {
      depth++;
      best = Math.max(best, depth);
    } else if (ch === ')') {
      depth--;
    }
  }
  return best;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    fn('the expression string', 'returns how deeply its parentheses are nested at most'),
    N(2, 'Sets the current depth and the best depth seen so far to 0.', 'Before the first character nothing is open.', 'Two counters declared together.', 'A stack of brackets also gives the depth, but stores what a number can hold.', 'Tracking nesting level in parsers and formatters.'),
    N(3, 'Walks the characters from left to right.', 'Only brackets change the depth; other characters are skipped.', 'for...of hands over each character in order.', 'An index loop works too; the index is not needed here.', 'Single-pass scans over an expression.'),
    N(4, 'Asks whether the character is an opening bracket.', 'An opening bracket is the only thing that makes the nesting deeper.', 'Compares with "(".', 'A switch on the character is longer for these few cases.', 'Branching on token type in a scanner.'),
    N(5, 'Raises the depth by one.', 'Everything after this bracket, until it closes, is one level deeper.', 'depth++ on the counter.', 'Pushing onto a stack would also work, at a memory cost.', 'Entering a nested level.'),
    N(6, 'Updates best if the depth is now the highest so far.', 'The maximum can only be reached right after an opening bracket.', 'Math.max of best and depth.', 'Checking best on every character works but does needless comparisons.', 'Recording a peak value during a scan.'),
    N(7, 'Otherwise asks whether the character is a closing bracket.', 'Digits and operators must leave the depth alone.', 'Compares with ")" only after "(" was ruled out.', 'Testing ")" first would work equally well.', 'Ignoring tokens that do not affect structure.'),
    N(8, 'Lowers the depth by one.', 'This ")" closes the most recent open bracket.', 'depth-- on the counter; the string is valid, so it never goes below 0.', 'Popping a stack would do the same with more memory.', 'Leaving a nested level.'),
    N(11, 'Returns the deepest nesting seen.', 'best holds the highest depth reached anywhere in the string.', 'A plain return of the running maximum.', 'Nothing else needs computing after the scan.', 'Returning a peak measurement.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n characters is handled once with constant work, and only two counters are stored.' },
  run({ s }, t) {
    let depth = 0;
    let best = 0;
    const pic = (i: number | null) => textViz([{ label: 's', text: s, hot: i === null ? [] : [i], done: i === null ? range(0, s.length) : range(0, i) }]);
    t.emit('init', 2, 'depth = 0 and best = 0: nothing is open yet.', pic(null), [['depth', depth], ['best', best]]);
    [...s].forEach((ch, i) => {
      t.emit('char', 3, `Character ${S(i)} is ${q(ch)}, at depth ${S(depth)}.`, pic(i), [['ch', ch], ['depth', depth]]);
      t.emit('open?', 4, ch === '(' ? 'It is an opening bracket.' : 'It is not an opening bracket.', pic(i), [['ch', ch]]);
      if (ch === '(') {
        depth++;
        t.emit('depth++', 5, `depth rises to ${S(depth)}.`, pic(i), [['depth', depth]]);
        best = Math.max(best, depth);
        t.emit('best', 6, `best = max(best, ${S(depth)}) = ${S(best)}.`, pic(i), [['depth', depth], ['best', best]]);
        return;
      }
      t.emit('close?', 7, ch === ')' ? 'It is a closing bracket.' : `${q(ch)} is not a bracket: nothing changes.`, pic(i), [['ch', ch]]);
      if (ch === ')') {
        depth--;
        t.emit('depth--', 8, `depth falls to ${S(depth)}.`, pic(i), [['depth', depth]]);
      }
    });
    t.emit('return', 11, `Return the answer ${S(best)}.`, pic(null), [['answer', best]]);
    return best;
  },
  oracle: ({ s }) => {
    // For every prefix, opens minus closes is the depth after it; the answer is the largest.
    let best = 0;
    for (let i = 1; i <= s.length; i++) {
      const p = s.slice(0, i);
      const d = p.split('(').length - p.split(')').length;
      best = Math.max(best, d);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'An arithmetic expression uses digits, + - * / and parentheses, and its parentheses are balanced. Return its nesting depth: the largest number of parentheses that are open at the same moment while reading it from left to right.',
    inputFormat: 'One expression of 1 to 20 characters, no spaces: digits, + - * / and balanced ( ).',
    outputFormat: 'One number, the maximum nesting depth (0 when there are no parentheses).',
    intuition: 'Reading left to right, each "(" makes the current depth one deeper and each ")" one shallower. The answer is the highest the depth ever gets.',
    bruteForce: 'Push each "(" on a stack and pop on ")"; the tallest the stack gets is the answer: O(n) time, O(D) space.',
    optimal: 'Only the height of that stack matters, so keep a single counter and its maximum: O(n) time, O(1) space.',
    edgeCases: ['No parentheses at all, such as "8": the depth is 0.', 'Side-by-side groups such as "(1)+(2)": the depth is 1, not 2, because they are never open together.', 'One group inside another inside another: every level counts.'],
    mistakes: ['Counting all "(" characters instead of how many are open at once.', 'Updating the maximum before depth++ instead of after it, which reports one level too few.'],
    hints: ['What does the height of a bracket stack mean?', 'Do you need the brackets themselves, or only how many are open?'],
    interview: 'Start from the stack solution, notice the stack only ever needs its size, and replace it with a counter; mention that the input is guaranteed valid, otherwise you would also check the counter never goes negative.',
  },
  examples: [
    { name: 'Three levels', raw: { s: '((4+5)*(2-(7)))' }, why: 'The 7 sits inside three open brackets, the deepest point.' },
    { name: 'No brackets', raw: { s: '8' }, why: 'The smallest input: a single digit, so the depth is 0.' },
    { name: 'Side by side', raw: { s: '(9)/((6))' }, why: 'Groups next to each other do not add up: the answer is 2 from "((6))".' },
  ],
  generate: (rand) => {
    const len = randInt(rand, 1, 20);
    const other = '0123456789+-*/';
    let s = '';
    let open = 0;
    for (let i = 0; i < len; i++) {
      const rem = len - i;
      const r = rand();
      if (open === rem) {
        s += ')';
        open--;
      } else if (r < 0.35 && open + 1 <= rem - 1) {
        s += '(';
        open++;
      } else if (r < 0.6 && open > 0) {
        s += ')';
        open--;
      } else {
        s += other[randInt(rand, 0, other.length - 1)] ?? '1';
      }
    }
    return { s };
  },
};

// ───────────────────────────── Roman to integer ─────────────────────────────

const ROMAN: ReadonlyArray<readonly [string, number]> = [
  ['I', 1],
  ['V', 5],
  ['X', 10],
  ['L', 50],
  ['C', 100],
  ['D', 500],
  ['M', 1000],
];
const romanValue = (ch: string | undefined) => ROMAN.find(([k]) => k === ch)?.[1] ?? 0;
const ROMAN_OK = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

function toRoman(n: number): string {
  const parts: Array<readonly [number, string]> = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let out = '';
  let left = n;
  for (const [v, sym] of parts) {
    while (left >= v) {
      out += sym;
      left -= v;
    }
  }
  return out;
}

const romanBrute: Approach<Str, number> = {
  key: 'brute',
  name: 'Look up two-letter pairs first, then single letters',
  idea: 'Keep a second table of the six subtractive pairs (IV, IX, XL, XC, CD, CM). At each position try the two-letter pair first and jump two places if it matches, otherwise read one letter. It works, but needs the extra table and a slice at every step.',
  listing: `function solve({ s }) {
  const pairs = { IV: 4, IX: 9, XL: 40, XC: 90, CD: 400, CM: 900 };
  const single = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0, i = 0;
  while (i < s.length) {
    const two = s.slice(i, i + 2);
    if (two in pairs) {
      total += pairs[two];
      i += 2;
    } else {
      total += single[s[i]];
      i += 1;
    }
  }
  return total;
}`,
  syntaxLines: [10, 13, 14, 16],
  notes: [
    fn('the Roman numeral', 'returns the whole number a Roman numeral stands for'),
    N(2, 'Lists the six two-letter subtractive pairs and their values.', 'In these pairs a smaller letter before a larger one means "subtract", so they are read as one unit.', 'An object used as a lookup table from pair to value.', 'Comparing each letter with the next one avoids this table (the optimal approach).', 'Tokenisers that match the longest token first.'),
    N(3, 'Lists the seven single letters and their values.', 'Every other letter is read on its own and added.', 'An object used as a lookup table from letter to value.', 'A switch statement over the letters does the same, at more length.', 'Symbol tables in parsers and converters.'),
    N(4, 'Starts the running total at 0 and the position i at the first letter.', 'The total grows as letters and pairs are read from left to right.', 'Two variables declared together.', 'A for loop cannot step by one or two cleanly, so a while loop with i is used.', 'Scanners that consume a varying number of characters per step.'),
    N(5, 'Repeats while letters are left to read.', 'Each round consumes one pair or one letter.', 'The loop ends when i reaches the end of the string.', 'Recursion on the remaining text would also work but is heavier.', 'Consuming input token by token.'),
    N(6, 'Takes the two letters starting at i.', 'They may form one of the subtractive pairs.', 'slice(i, i + 2) returns one letter at the end of the string, which simply matches no pair.', 'Comparing s[i] and s[i + 1] separately avoids building the small string.', 'Looking ahead one character in a scanner.'),
    N(7, 'Asks whether those two letters are a subtractive pair.', 'A pair must be taken whole, or its first letter would be added instead of subtracted.', 'The in operator checks whether the object has that key.', 'Checking a list of six strings with includes is the same test.', 'Longest-match rules in tokenisers.'),
    N(8, 'Adds the value of the pair.', 'The pair stands for one number, such as 9 for IX.', 'pairs[two] reads it from the table.', 'Adding the larger letter and subtracting the smaller one twice is the same arithmetic.', 'Accumulating values of tokens.'),
    N(9, 'Moves past both letters of the pair.', 'Both have been used, so neither may be read again.', 'i grows by 2, past both letters.', 'Advancing one letter at a time would read the second letter twice.', 'Consuming a two-character token.'),
    N(11, 'Adds the value of the single letter at i.', 'It is not the start of a subtractive pair, so it simply adds.', 'single[s[i]] reads it from the table.', 'A switch over the letter gives the same number.', 'Accumulating values of tokens.'),
    N(12, 'Moves past that one letter.', 'Only one letter was used in this round.', 'i grows by 1, past the one letter.', 'Nothing simpler moves a scanner forward by one character.', 'Consuming a one-character token.'),
    N(15, 'Returns the total.', 'Every letter has been counted exactly once, as part of a pair or alone.', 'A plain return of the running total.', 'Nothing else needs computing after the scan.', 'Returning an accumulated value.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each round consumes one or two of the n letters with a constant-size table lookup; the two tables have a fixed size.' },
  run({ s }, t) {
    const vals = [...s].map(romanValue);
    const pairs: Array<readonly [string, string]> = [['IV', '4'], ['IX', '9'], ['XL', '40'], ['XC', '90'], ['CD', '400'], ['CM', '900']];
    const single: Array<readonly [string, string]> = ROMAN.map(([k, v]) => [k, S(v)] as const);
    t.emit('pairs', 2, 'The pair table: IV 4, IX 9, XL 40, XC 90, CD 400, CM 900.', hashViz(vals, pairs, null, null), [['pairs', '6 entries']]);
    t.emit('single', 3, 'The letter table: I 1, V 5, X 10, L 50, C 100, D 500, M 1000.', hashViz(vals, [...pairs, ...single], null, null), [['single', '7 entries']]);
    const table = [...pairs, ...single];
    let total = 0;
    let i = 0;
    t.emit('init', 4, 'total = 0, and reading starts at i = 0.', hashViz(vals, table, 0, null), [['total', total], ['i', i]]);
    for (;;) {
      t.emit('loop', 5, i < s.length ? `i = ${S(i)}: letters are left to read.` : `i = ${S(i)} is past the end: every letter is read.`, hashViz(vals, table, i < s.length ? i : null, null), [['i', i], ['total', total]]);
      if (i >= s.length) break;
      const two = s.slice(i, i + 2);
      t.emit('two', 6, `The next two letters are ${q(two)}.`, hashViz(vals, table, i, two), [['two', two]]);
      const isPair = pairs.some(([k]) => k === two);
      t.emit('pair?', 7, isPair ? `${q(two)} is a subtractive pair.` : `${q(two)} is not a subtractive pair.`, hashViz(vals, table, i, two, isPair), [['two', two]]);
      if (isPair) {
        const v = Number(pairs.find(([k]) => k === two)?.[1] ?? 0);
        total += v;
        t.emit('add pair', 8, `Add ${S(v)} for ${two}: total = ${S(total)}.`, hashViz(vals, table, i, two, true), [['total', total]]);
        i += 2;
        t.emit('skip2', 9, `Both letters are used: i moves to ${S(i)}.`, hashViz(vals, table, i < s.length ? i : null, null), [['i', i]]);
      } else {
        const ch = s[i] ?? '';
        const v = romanValue(ch);
        total += v;
        t.emit('add one', 11, `Add ${S(v)} for ${ch}: total = ${S(total)}.`, hashViz(vals, table, i, ch, true), [['total', total]]);
        i += 1;
        t.emit('skip1', 12, `One letter used: i moves to ${S(i)}.`, hashViz(vals, table, i < s.length ? i : null, null), [['i', i]]);
      }
    }
    t.emit('return', 15, `Return the answer ${S(total)}.`, hashViz(vals, table, null, null), [['answer', total]]);
    return total;
  },
};

export const romanToInteger: AlgorithmDef<Str, number> = {
  id: 'roman-to-integer',
  title: 'Roman numeral to integer',
  source: credit(87, 'Roman to Integer', 163, 'roman-to-integer'),
  family: 'string',
  catalogueIds: ['t0087'],
  fields: [{ name: 's', label: 'Roman numeral', hint: 'Capital letters I V X L C D M forming a valid numeral from 1 to 3999.' }],
  limits: 'A valid Roman numeral from 1 to 3999 (at most 15 letters, as in the original).',
  parse(raw) {
    const s = (raw['s'] ?? '').trim();
    if (s === '') return err('s', 'Enter a Roman numeral, such as XLII.');
    if (s.length > 15) return err('s', `${S(s.length)} letters is over the limit of 15.`);
    if (!/^[IVXLCDM]+$/.test(s)) return err('s', 'Only the capital letters I, V, X, L, C, D and M are accepted.');
    if (!ROMAN_OK.test(s)) return err('s', `${q(s)} is not a valid Roman numeral (for example IIII or VX are not allowed; 4 is IV and 5 is V).`);
    return { ok: true, input: { s } };
  },
  optimalName: 'Compare each letter with the next',
  approaches: [romanBrute],
  listing: `function solve({ s }) {
  const val = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = val[s[i]];
    const next = i + 1 < s.length ? val[s[i + 1]] : 0;
    if (cur < next) {
      total -= cur;
    } else {
      total += cur;
    }
  }
  return total;
}`,
  syntaxLines: [9, 11, 12, 14],
  notes: [
    fn('the Roman numeral', 'returns the whole number a Roman numeral stands for'),
    N(2, 'Lists the seven letters and their values.', 'Every letter has a fixed value; only its sign depends on the letter after it.', 'An object used as a lookup table from letter to value.', 'A switch statement over the letters does the same, at more length.', 'Symbol tables in parsers and converters.'),
    N(3, 'Starts the running total at 0.', 'Each letter adds or subtracts its value from it.', 'A let that changes once per letter.', 'Collecting signed values in a list and summing them later costs memory.', 'Accumulating a result during a scan.'),
    N(4, 'Walks the letters from left to right by index.', 'The index is needed to look at the following letter.', 'i runs from 0 to the last index.', 'for...of would not give easy access to the next letter.', 'Scans that look one step ahead.'),
    N(5, 'Reads the value of the current letter.', 'It is the amount to add or subtract.', 'val[s[i]] looks it up in the table.', 'Converting the whole string to values first takes an extra list.', 'Table lookups inside a loop.'),
    N(6, 'Reads the value of the next letter, or 0 after the last one.', 'A smaller letter before a larger one is subtracted, as in IV.', 'The conditional stops the lookup past the end of the string.', 'Walking right to left and remembering the last value avoids looking ahead.', 'One-character lookahead in scanners.'),
    N(7, 'Asks whether the current letter is smaller than the next one.', 'That is exactly the subtractive case: I before V or X, X before L or C, C before D or M.', 'One comparison of the two values.', 'Matching the six pair strings explicitly is the brute approach.', 'Context-dependent rules decided by a neighbour.'),
    N(8, 'Subtracts the current value.', 'The larger letter that follows will be added in full, so the pair nets the right amount.', 'total -= cur; for IV this gives -1 + 5 = 4.', 'Adding next - cur and skipping a letter works but complicates the loop.', 'Signed accumulation.'),
    N(10, 'Adds the current value.', 'A letter not followed by a larger one always counts positively.', 'total += cur adds the full value.', 'Nothing simpler adds a value to a running total.', 'Plain accumulation.'),
    N(13, 'Returns the total.', 'Every letter has been added or subtracted exactly once.', 'A plain return of the running total.', 'Nothing else needs computing after the scan.', 'Returning an accumulated value.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n letters with a fixed-size table lookup each; only the total and two values are stored.' },
  run({ s }, t) {
    const vals = [...s].map(romanValue);
    const table: Array<readonly [string, string]> = ROMAN.map(([k, v]) => [k, S(v)] as const);
    t.emit('table', 2, 'The letter table: I 1, V 5, X 10, L 50, C 100, D 500, M 1000.', hashViz(vals, table, null, null), [['val', '7 entries']]);
    let total = 0;
    t.emit('total', 3, 'total = 0 before any letter is read.', hashViz(vals, table, null, null), [['total', total]]);
    for (let i = 0; i < s.length; i++) {
      t.emit('index', 4, `i = ${S(i)}, the letter ${s[i] ?? ''}.`, hashViz(vals, table, i, null), [['i', i], ['total', total]]);
      const cur = romanValue(s[i]);
      t.emit('cur', 5, `cur = ${S(cur)}, the value of ${s[i] ?? ''}.`, hashViz(vals, table, i, s[i] ?? null, true), [['cur', cur]]);
      const next = i + 1 < s.length ? romanValue(s[i + 1]) : 0;
      t.emit('next', 6, i + 1 < s.length ? `next = ${S(next)}, the value of ${s[i + 1] ?? ''}.` : 'This is the last letter, so next = 0.', hashViz(vals, table, i, i + 1 < s.length ? (s[i + 1] ?? null) : null, i + 1 < s.length ? true : null), [['cur', cur], ['next', next]]);
      const sub = cur < next;
      t.emit('compare', 7, sub ? `${S(cur)} < ${S(next)}: a smaller letter before a larger one is subtracted.` : `${S(cur)} is not below ${S(next)}: it is added.`, hashViz(vals, table, i, null), [['cur', cur], ['next', next]]);
      if (sub) {
        total -= cur;
        t.emit('sub', 8, `Subtract ${S(cur)}: total = ${S(total)}.`, hashViz(vals, table, i, null), [['total', total]]);
      } else {
        total += cur;
        t.emit('add', 10, `Add ${S(cur)}: total = ${S(total)}.`, hashViz(vals, table, i, null), [['total', total]]);
      }
    }
    t.emit('return', 13, `Return the answer ${S(total)}.`, hashViz(vals, table, null, null), [['answer', total]]);
    return total;
  },
  oracle: ({ s }) => {
    // Rewrite every subtractive pair in additive form, then add up the letters.
    const additive = s.replace('CM', 'DCCCC').replace('CD', 'CCCC').replace('XC', 'LXXXX').replace('XL', 'XXXX').replace('IX', 'VIIII').replace('IV', 'IIII');
    return [...additive].reduce((sum, ch) => sum + romanValue(ch), 0);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Roman numerals use the letters I, V, X, L, C, D and M for 1, 5, 10, 50, 100, 500 and 1000. Letters are normally written from largest to smallest and added, but a smaller letter placed just before a larger one is subtracted (IV is 4, CM is 900). Given a valid numeral from 1 to 3999, return its value.',
    inputFormat: 'One valid Roman numeral in capital letters, 1 to 15 letters long.',
    outputFormat: 'One whole number, the value of the numeral.',
    intuition: 'Every letter counts its own value, with a sign: minus if the letter right after it is larger, plus otherwise. So one look at the next letter decides each one.',
    bruteForce: 'Keep a table of the six two-letter pairs; at each position read a whole pair if one starts there, otherwise one letter: O(n) time with a second table and a slice per step.',
    optimal: 'One pass: add the value of each letter, or subtract it when the next letter is larger: O(n) time, O(1) space.',
    edgeCases: ['A single letter such as "V": nothing follows it, so it is simply added.', 'Several subtractive pairs in one numeral, such as "CMXCIV" (994).', 'Repeated letters such as "MMM": equal neighbours always add.'],
    mistakes: ['Subtracting when the next letter is equal, not strictly larger (II would become 0).', 'Reading past the end of the string when looking at the next letter.'],
    hints: ['When exactly does a letter count as negative?', 'Which neighbour do you need to look at to decide the sign of a letter?'],
    interview: 'Describe the sign rule, give the one-pass O(n) solution, and mention that a right-to-left pass comparing with the previous value avoids the lookahead; for a follow-up, the reverse conversion is a greedy walk over the values from 1000 down to 1.',
  },
  examples: [
    { name: 'One subtraction', raw: { s: 'XLII' }, why: 'XL is 40 because X comes before the larger L; then II adds 2.' },
    { name: 'Single letter', raw: { s: 'V' }, why: 'The smallest case: one letter with nothing after it.' },
    { name: 'Two subtractions', raw: { s: 'MMCDXCIX' }, why: 'CD, XC and IX all subtract: 2000 + 400 + 90 + 9 = 2499.' },
  ],
  generate: (rand) => ({ s: toRoman(rand() < 0.2 ? randInt(rand, 1, 20) : randInt(rand, 1, 3999)) }),
};

// ───────────────────────────── String to integer (atoi) ─────────────────────────────

const INT_MAX = 2147483647;
const INT_MIN = -2147483648;
/** Spaces drawn as a middle dot so they show up in the picture. */
const shown = (s: string) => s.replace(/ /g, '·');

const atoiBrute: Approach<Str, number> = {
  key: 'brute',
  name: 'Cut out the number text, then convert it',
  idea: 'First trim the spaces, then copy the run of digits after an optional sign into a separate string, drop its leading zeros, and only then turn it into a number and clamp it. Two passes, and the digits are copied into a new string first.',
  listing: `function solve({ s }) {
  const t = s.trimStart();
  let k = 0;
  if (t[0] === '+' || t[0] === '-') k = 1;
  let digits = '';
  while (k < t.length && t[k] >= '0' && t[k] <= '9') {
    digits += t[k];
    k++;
  }
  digits = digits.replace(/^0+/, '');
  if (digits === '') return 0;
  const neg = t[0] === '-';
  if (digits.length > 10) return neg ? -2147483648 : 2147483647;
  const n = Number(digits) * (neg ? -1 : 1);
  return Math.min(2147483647, Math.max(-2147483648, n));
}`,
  syntaxLines: [9, 16],
  notes: [
    fn('the text', 'reads a 32-bit whole number from the start of a string'),
    N(2, 'Makes a copy of the text with the leading spaces removed.', 'Spaces before the number are ignored by the rules.', 'trimStart removes whitespace at the front only and returns a new string.', 'Skipping the spaces with an index avoids the copy (the optimal approach).', 'Cleaning user input before parsing it.'),
    N(3, 'Sets k, the reading position in the trimmed text, to 0.', 'The digits start at 0, or at 1 if a sign comes first.', 'A let that moves forward.', 'Slicing off the sign would make yet another copy.', 'Scanners that track a position.'),
    N(4, 'Skips one sign character if there is one.', 'A single + or - may come before the digits.', 'k becomes 1 when the first character is + or -.', 'A regular expression could match the sign and digits in one go, at the cost of clarity.', 'Optional prefixes in number parsing.'),
    N(5, 'Starts an empty string for the digits.', 'The digits are copied out first and converted afterwards.', 'A string that grows by concatenation.', 'Building the number directly, digit by digit, needs no copy (the optimal approach).', 'Extracting a token from text.'),
    N(6, 'Repeats while the character at k is a digit.', 'The number ends at the first character that is not a digit.', 'Compares characters with "0" and "9"; k < t.length keeps the read inside the text.', 'A regular expression like /^\\d+/ finds the same run.', 'Reading a run of characters of one kind.'),
    N(7, 'Appends the digit to the digit string.', 'The whole run of digits is needed before converting.', 'String concatenation with +=.', 'Pushing into an array and joining once is equivalent.', 'Collecting characters of a token.'),
    N(8, 'Moves to the next character.', 'The digit at k has been copied.', 'k++ steps one place right.', 'Nothing simpler advances a scanner by one character.', 'Advancing a scanner.'),
    N(10, 'Removes the leading zeros from the digit string.', 'After that, the length tells whether the number can still fit in 32 bits.', 'The pattern ^0+ matches the zeros at the front and replaces them with nothing.', 'Converting with Number first would lose this length check for very long inputs.', 'Normalising numeric text.'),
    N(11, 'Returns 0 when no digit (or only zeros) was found.', 'Text that does not start with a number reads as 0, and 000 is 0 too.', 'An early return for the empty digit string.', 'Letting Number("") give 0 works but hides the case.', 'Default results for empty input.'),
    N(12, 'Notes whether the number is negative.', 'The sign decides which limit applies and the final sign.', 'True when the first non-space character was "-".', 'Storing +1 or -1 instead is the same information.', 'Remembering a parsed sign.'),
    N(13, 'Clamps at once if there are more than 10 digits.', 'Any number with 11 or more significant digits is outside the 32-bit range.', 'The limit on the side of the sign is returned straight away.', 'Converting first works for short inputs but loses precision beyond 15 digits.', 'Overflow guards before conversion.'),
    N(14, 'Converts the digits to a number and applies the sign.', 'At most 10 digits fit exactly in a JavaScript number.', 'Number(digits) parses the text; multiplying by -1 makes it negative.', 'parseInt does the same conversion.', 'Turning validated text into a number.'),
    N(15, 'Clamps the result into the 32-bit range and returns it.', 'A 10-digit number may still be above 2147483647 or below -2147483648.', 'Math.max raises it to the minimum, Math.min lowers it to the maximum.', 'Two if statements do the same thing.', 'Saturating arithmetic at fixed limits.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The text is scanned a constant number of times; the trimmed copy and the digit string can each be as long as the input.' },
  run({ s }, t) {
    const tt = s.trimStart();
    const lead = s.length - tt.length;
    const pic = (hot: number[], done: number[], off: number[] = []) => textViz([{ label: 's', text: shown(s), hot: hot.map((x) => x + lead), done: done.map((x) => x + lead), off: [...range(0, lead), ...off.map((x) => x + lead)] }]);
    t.emit('trim', 2, lead > 0 ? `Drop ${S(lead)} leading space(s): t = ${q(tt)}.` : `There are no leading spaces: t = ${q(tt)}.`, pic([], []), [['t', tt]]);
    let k = 0;
    t.emit('k', 3, 'k = 0, the first character of t.', pic([0], []), [['k', k]]);
    const signed = tt[0] === '+' || tt[0] === '-';
    if (signed) k = 1;
    t.emit('sign', 4, signed ? `t starts with ${q(tt[0] ?? '')}: skip it, k = 1.` : 't has no sign in front, so k stays 0.', pic([k], signed ? [0] : []), [['k', k]]);
    let digits = '';
    t.emit('digits', 5, 'digits starts empty; the run of digits is copied into it.', pic([k], signed ? [0] : []), [['digits', digits]]);
    for (;;) {
      const c = tt[k];
      const isDigit = k < tt.length && c !== undefined && c >= '0' && c <= '9';
      t.emit('digit?', 6, k >= tt.length ? 'The end of the text: the digits are finished.' : isDigit ? `${q(c ?? '')} is a digit.` : `${q(c ?? '')} is not a digit: the number ends here.`, pic(k < tt.length ? [k] : [], range(0, k)), [['k', k], ['digits', digits]]);
      if (!isDigit) break;
      digits += c;
      t.emit('copy', 7, `Copy it: digits = ${q(digits)}.`, pic([k], range(0, k + 1)), [['digits', digits]]);
      k++;
      t.emit('k++', 8, `k moves to ${S(k)}.`, pic(k < tt.length ? [k] : [], range(0, k)), [['k', k]]);
    }
    const before = digits;
    digits = digits.replace(/^0+/, '');
    t.emit('zeros', 10, before === digits ? `No leading zeros to remove: digits = ${q(digits)}.` : `Remove leading zeros: ${q(before)} becomes ${q(digits)}.`, pic([], range(0, k), range(k, tt.length)), [['digits', digits]]);
    if (digits === '') {
      t.emit('none', 11, 'There is no digit to read (or only zeros), so return 0.', pic([], range(0, k), range(k, tt.length)), [['answer', 0]]);
      return 0;
    }
    t.emit('none', 11, `digits = ${q(digits)} is not empty, so carry on.`, pic([], range(0, k), range(k, tt.length)), [['digits', digits]]);
    const neg = tt[0] === '-';
    t.emit('neg', 12, neg ? 'The sign was "-": the number is negative.' : 'There was no "-": the number is positive.', pic([], range(0, k), range(k, tt.length)), [['neg', neg]]);
    if (digits.length > 10) {
      const out = neg ? INT_MIN : INT_MAX;
      t.emit('long', 13, `${S(digits.length)} digits is too many for 32 bits: return ${S(out)}.`, pic([], range(0, k), range(k, tt.length)), [['answer', out]]);
      return out;
    }
    t.emit('long', 13, `${S(digits.length)} digit(s) may fit in 32 bits, so convert them.`, pic([], range(0, k), range(k, tt.length)), [['digits', digits]]);
    const n = Number(digits) * (neg ? -1 : 1);
    t.emit('convert', 14, `The digits give n = ${S(n)}.`, pic([], range(0, k), range(k, tt.length)), [['n', n]]);
    const out = Math.min(INT_MAX, Math.max(INT_MIN, n));
    t.emit('return', 15, out === n ? `${S(n)} is inside the 32-bit range: return it.` : `${S(n)} is outside the 32-bit range: return ${S(out)}.`, pic([], range(0, k), range(k, tt.length)), [['answer', out]]);
    return out;
  },
};

export const stringToInteger: AlgorithmDef<Str, number> = {
  id: 'string-to-integer',
  title: 'String to integer (atoi)',
  source: credit(49, 'String to Integer (atoi)', 164, 'string-to-integer-atoi'),
  family: 'string',
  catalogueIds: ['t0049'],
  fields: [{ name: 's', label: 'Text', hint: 'Up to 20 characters: letters, digits, spaces, + - and the dot. Leading spaces count.' }],
  limits: '0–20 characters: English letters, digits, spaces, +, - and . (the original allows up to 200).',
  parse(raw) {
    const s = (raw['s'] ?? '').replace(/[\r\n]+/g, '');
    if (s.length > 20) return err('s', `${S(s.length)} characters is over the limit of 20.`);
    if (!/^[A-Za-z0-9 +\-.]*$/.test(s)) return err('s', 'Only English letters, digits, spaces, +, - and . are accepted.');
    return { ok: true, input: { s } };
  },
  optimalName: 'One pass, building and clamping as you go',
  approaches: [atoiBrute],
  listing: `function solve({ s }) {
  const MAX = 2147483647, MIN = -2147483648;
  let i = 0;
  while (i < s.length && s[i] === ' ') {
    i++;
  }
  let sign = 1;
  if (s[i] === '+' || s[i] === '-') {
    if (s[i] === '-') sign = -1;
    i++;
  }
  let n = 0;
  while (i < s.length && s[i] >= '0' && s[i] <= '9') {
    n = n * 10 + (s.charCodeAt(i) - 48);
    if (sign * n > MAX) return MAX;
    if (sign * n < MIN) return MIN;
    i++;
  }
  return sign * n;
}`,
  syntaxLines: [6, 11, 18, 20],
  notes: [
    fn('the text', 'reads a 32-bit whole number from the start of a string'),
    N(2, 'Names the largest and smallest 32-bit whole numbers.', 'A result outside this range must be clamped to the nearest limit.', 'MAX is 2^31 - 1 and MIN is -2^31.', 'Writing the numbers inline in each test is harder to read.', 'Saturating arithmetic at fixed limits.'),
    N(3, 'Sets the reading position i to the first character.', 'Every later step moves i forward; nothing is copied.', 'A let that only grows.', 'Trimming the string first makes a copy (the brute approach).', 'Scanners that track a position.'),
    N(4, 'Repeats while the character at i is a space.', 'Spaces before the number are ignored.', 'i < s.length keeps the read inside the text.', 'trimStart does the same but allocates a new string.', 'Skipping leading whitespace in parsers.'),
    N(5, 'Moves past one space.', 'It is not part of the number.', 'i++ steps one place right.', 'Nothing simpler advances a scanner by one character.', 'Advancing a scanner.'),
    N(7, 'Assumes the number is positive until a minus sign says otherwise.', 'With no sign, the number is positive.', 'sign is +1 or -1 and multiplies the result.', 'A boolean flag works too but needs a branch at the end.', 'Remembering a parsed sign.'),
    N(8, 'Asks whether the next character is a sign.', 'At most one sign may come straight before the digits.', 'Compares with "+" and "-"; past the end s[i] is undefined and the test is false.', 'A regular expression could match it, at the cost of clarity.', 'Optional prefixes in number parsing.'),
    N(9, 'Flips sign to -1 for a minus.', 'The final value must be negative.', 'A one-line if inside the sign branch.', 'A conditional expression assigning sign gives the same result.', 'Turning a sign character into a factor.'),
    N(10, 'Moves past the sign character.', 'The digits start right after it.', 'i++ steps one place right.', 'Nothing simpler advances a scanner by one character.', 'Advancing a scanner.'),
    N(12, 'Starts the magnitude n at 0.', 'Digits are folded into it one by one.', 'n stays non-negative; the sign is applied separately.', 'Building a signed value directly needs separate cases for each sign.', 'Parsing numbers digit by digit.'),
    N(13, 'Repeats while the character at i is a digit.', 'The number ends at the first character that is not a digit.', 'Compares with "0" and "9"; i < s.length keeps the read inside the text.', 'A regular expression finds the same run of digits but not the overflow point.', 'Reading a run of characters of one kind.'),
    N(14, 'Appends the digit to n.', 'Shifting the old value one decimal place left and adding the new digit builds the number.', 'charCodeAt(i) - 48 turns "0".."9" into 0..9; leading zeros simply keep n at 0.', 'Number(s[i]) works too, a little slower.', 'Converting text to a number without library calls.'),
    N(15, 'Returns MAX as soon as the value passes it.', 'Any further digit would only make it larger, so the answer is already fixed.', 'Checking after every digit keeps n tiny, so it can never lose precision.', 'Checking only at the end fails for long inputs whose value no longer fits exactly.', 'Overflow guards in parsers.'),
    N(16, 'Returns MIN as soon as the value passes it on the negative side.', 'The same early stop, for negative numbers.', 'sign * n is the real value read so far.', 'Comparing n with MAX + 1 for negatives is the same test.', 'Overflow guards in parsers.'),
    N(17, 'Moves to the next character.', 'The digit at i has been used.', 'i++ steps one place right.', 'Nothing simpler advances a scanner by one character.', 'Advancing a scanner.'),
    N(19, 'Returns the signed value.', 'It is inside the 32-bit range, or the loop would have returned a limit.', 'sign * n; text with no digits gives 0.', 'Nothing else needs computing after the loop.', 'Returning a parsed number.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each character is read at most once and the loop stops at the first non-digit or overflow; only a position, a sign and the value are stored.' },
  run({ s }, t) {
    const pic = (i: number | null, used: number[], off: number[] = []) => textViz([{ label: 's', text: shown(s), hot: i === null || i >= s.length ? [] : [i], done: used, off }]);
    const used: number[] = [];
    const skipped: number[] = [];
    t.emit('limits', 2, 'MAX = 2147483647 and MIN = -2147483648, the 32-bit limits.', pic(null, used), [['MAX', INT_MAX], ['MIN', INT_MIN]]);
    let i = 0;
    t.emit('i', 3, 'i = 0, the first character.', pic(0, used), [['i', i]]);
    for (;;) {
      const sp = i < s.length && s[i] === ' ';
      t.emit('space?', 4, i >= s.length ? 'The end of the text: no more spaces.' : sp ? `Character ${S(i)} is a space.` : `Character ${S(i)} is ${q(s[i] ?? '')}, not a space.`, pic(i, used, skipped), [['i', i]]);
      if (!sp) break;
      skipped.push(i);
      i++;
      t.emit('skip', 5, `Skip it: i moves to ${S(i)}.`, pic(i, used, skipped), [['i', i]]);
    }
    let sign = 1;
    t.emit('sign', 7, 'sign = 1 unless a minus sign comes next.', pic(i, used, skipped), [['sign', sign]]);
    const isSign = s[i] === '+' || s[i] === '-';
    t.emit('sign?', 8, isSign ? `${q(s[i] ?? '')} is a sign character.` : i >= s.length ? 'Nothing is left, so there is no sign.' : `${q(s[i] ?? '')} is not a sign character.`, pic(i, used, skipped), [['i', i]]);
    if (isSign) {
      if (s[i] === '-') sign = -1;
      t.emit('minus?', 9, sign === -1 ? 'It is "-": sign = -1.' : 'It is "+": sign stays 1.', pic(i, used, skipped), [['sign', sign]]);
      used.push(i);
      i++;
      t.emit('past sign', 10, `Move past the sign: i = ${S(i)}.`, pic(i, used, skipped), [['i', i]]);
    }
    let n = 0;
    t.emit('n', 12, 'n = 0 before any digit is read.', pic(i, used, skipped), [['n', n]]);
    for (;;) {
      const c = s[i];
      const isDigit = i < s.length && c !== undefined && c >= '0' && c <= '9';
      t.emit('digit?', 13, i >= s.length ? 'The end of the text: the number is complete.' : isDigit ? `${q(c ?? '')} is a digit.` : `${q(c ?? '')} is not a digit: the number ends here.`, pic(i, used, skipped), [['i', i], ['n', n]]);
      if (!isDigit) break;
      n = n * 10 + (s.charCodeAt(i) - 48);
      used.push(i);
      t.emit('fold', 14, `n = n × 10 + ${c ?? ''} = ${S(n)}.`, pic(i, used, skipped), [['n', n]]);
      const over = sign * n > INT_MAX;
      t.emit('max?', 15, over ? `${S(sign * n)} is above MAX: return 2147483647.` : `${S(sign * n)} is not above MAX.`, pic(i, used, skipped), [['n', n], ['sign', sign]]);
      if (over) return INT_MAX;
      const under = sign * n < INT_MIN;
      t.emit('min?', 16, under ? `${S(sign * n)} is below MIN: return -2147483648.` : `${S(sign * n)} is not below MIN.`, pic(i, used, skipped), [['n', n], ['sign', sign]]);
      if (under) return INT_MIN;
      i++;
      t.emit('next', 17, `Move on: i = ${S(i)}.`, pic(i, used, skipped), [['i', i]]);
    }
    const out = n === 0 ? 0 : sign * n;
    t.emit('return', 19, `Return sign × n = ${S(out)}.`, pic(null, used, skipped), [['answer', out]]);
    return out;
  },
  oracle: ({ s }) => {
    // Match the optional spaces, sign and digits with a pattern, then clamp with exact BigInt arithmetic.
    const m = /^ *([+-]?)(\d+)/.exec(s);
    if (m === null) return 0;
    const v = BigInt(`${m[1] === '-' ? '-' : ''}${m[2] ?? '0'}`);
    if (v > BigInt(INT_MAX)) return INT_MAX;
    if (v < BigInt(INT_MIN)) return INT_MIN;
    return Number(v);
  },
  format: (o) => S(o === 0 ? 0 : o),
  teaching: {
    statement: 'Read a whole number from the start of a piece of text, the way C\'s atoi does. Skip any spaces at the front; then allow one + or - sign; then read digits until the first character that is not a digit (or the end). Text with no digits there gives 0. If the number is above 2147483647 return 2147483647, and if it is below -2147483648 return -2147483648.',
    inputFormat: 'One line of up to 20 characters: English letters, digits, spaces, +, - and the dot. Spaces at the front are part of the input.',
    outputFormat: 'One whole number in the 32-bit range.',
    intuition: 'Walk the text once with a single position: past the spaces, past an optional sign, then through the digits, folding each into the value. Stop as soon as the value leaves the 32-bit range; it can only grow from there.',
    bruteForce: 'Trim, cut the digit run out into its own string, drop leading zeros, then convert and clamp: O(n) time but extra strings of up to n characters.',
    optimal: 'One pass with an index: skip spaces, read the sign, build the value digit by digit and clamp the moment it passes a limit: O(n) time, O(1) space.',
    edgeCases: ['Empty text or text starting with a letter, such as "abc": the answer is 0.', 'A sign with no digits after it, such as "+" or " - 5": the answer is 0, because the space after the sign stops the number.', 'Very long numbers such as "-91283472332": clamp to -2147483648.', 'Leading zeros such as "0007": the value is 7.'],
    mistakes: ['Accepting two signs ("+-12") or a sign after the spaces and digits: only one sign straight before the digits counts.', 'Checking overflow only at the end, after the value has already lost precision or overflowed a 32-bit variable.', 'Treating the dot as part of the number: "4.9" reads as 4.'],
    hints: ['Write the rules as stages: spaces, sign, digits. Which character ends each stage?', 'How do you add a digit to the right of a number you are building?', 'When can you be sure the final value is outside the range?'],
    interview: 'Go through the stages aloud, then show the overflow check before it can overflow; in a language with 32-bit ints, check n > (MAX - digit) / 10 before multiplying. O(n) time, O(1) space.',
  },
  examples: [
    { name: 'Spaces and a minus', raw: { s: '   -0042km' }, why: 'Leading spaces are skipped, the minus is read, leading zeros vanish and the letters stop the number: -42.' },
    { name: 'Text first', raw: { s: 'plan 9' }, why: 'The first character is a letter, so no number is read: 0.' },
    { name: 'Too large', raw: { s: '+98765432109' }, why: 'The value passes 2147483647 after the tenth digit, so the answer is clamped there.' },
    { name: 'Too small', raw: { s: '-3000000000' }, why: 'Below -2147483648, so the answer is clamped to -2147483648.' },
    { name: 'Long run of zeros', raw: { s: '0000000000005.5' }, why: 'Thirteen digits, but the leading zeros do not count toward the size; the dot stops the number at 5.' },
    { name: 'Empty', raw: { s: '' }, why: 'The text may be empty; with nothing to read the answer is 0.' },
  ],
  generate: (rand) => {
    const letters = 'abcxyzAB.';
    let s = ' '.repeat(randInt(rand, 0, 3));
    const r = rand();
    if (r < 0.1) s += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    else if (r < 0.15) s += '+-';
    else if (r < 0.45) s += '-';
    else if (r < 0.6) s += '+';
    if (rand() < 0.2) s += '0'.repeat(randInt(rand, 1, 4));
    const digits = randInt(rand, 0, 13);
    for (let k = 0; k < digits; k++) s += S(randInt(rand, 0, 9));
    const tail = '.0123456789 abcXYZ+-';
    while (s.length < 20 && rand() < 0.4) s += tail[randInt(rand, 0, tail.length - 1)] ?? 'a';
    return { s: s.slice(0, 20) };
  },
};

export const STRINGS_MEDIUM_1 = [removeOuterParens, maxParenDepth, romanToInteger, stringToInteger] as const;
