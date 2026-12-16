import { err, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, textViz } from '../basics/kit.js';
import { credit } from '../maths/kit.js';

/**
 * Stack and queues: balanced brackets and the six conversions between infix, prefix and postfix
 * (Odyssey Sheet positions 287–293). Every optimal approach is one pass with a stack; every brute
 * approach is a slower, genuinely different method (deleting pairs, splitting at the operator
 * applied last, or rewriting the innermost operator again and again).
 */

const S = String;
const q = (s: string) => JSON.stringify(s);
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

const fn = (args: string, does: string): LineNote =>
  N(1, `Declares solve, which ${does}.`, `The playground and the tests call solve with ${args}.`, 'The input object is destructured so the string can be used by name.', 'A plain function keeps the idea visible; a class would add nothing here.', 'Any small computation over one string.');

export interface Expr {
  readonly s: string;
}

function stackViz(tokens: string, at: number | null, stack: ReadonlyArray<string>, output: ReadonlyArray<string>): Viz {
  return { kind: 'stack', tokens: [...tokens], at, stack: [...stack], output: [...output] };
}

/** The text with spaces removed, checked for length and alphabet. */
function cleanText(raw: string | undefined, field: string, max: number, alphabet: RegExp, describe: string): Parsed<string> {
  const s = (raw ?? '').replace(/\s+/g, '');
  if (s.length === 0) return err(field, 'Enter an expression (spaces are ignored).');
  if (s.length > max) return err(field, `${S(s.length)} characters is over the limit of ${S(max)}.`);
  for (const [k, ch] of [...s].entries()) {
    if (!alphabet.test(ch)) return err(field, `Character ${S(k)} (${q(ch)}) is not allowed: only ${describe}.`);
  }
  return { ok: true, input: s };
}

// ───────────────────────────── Expression trees (used only by the oracles and generators) ─────────────────────────────

const PREC: Readonly<Record<string, number>> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
const isOpChar = (ch: string | undefined): boolean => ch !== undefined && PREC[ch] !== undefined;
const isLetter = (ch: string | undefined): boolean => ch !== undefined && ch.length === 1 && ch >= 'a' && ch <= 'z';

type Tree = { readonly op: null; readonly v: string } | { readonly op: string; readonly l: Tree; readonly r: Tree };
const leaf = (v: string): Tree => ({ op: null, v });

/** Precedence climbing: a recursive-descent reader, unrelated to the stack and splitting listings. */
function readInfix(s: string): Tree {
  let i = 0;
  const primary = (): Tree => {
    if (s[i] === '(') {
      i++;
      const e = expr(1);
      i++;
      return e;
    }
    return leaf(s[i++] ?? '?');
  };
  const expr = (minP: number): Tree => {
    let lhs = primary();
    for (;;) {
      const op = s[i] ?? '';
      const p = PREC[op];
      if (p === undefined || p < minP) return lhs;
      i++;
      const rhs = expr(op === '^' ? p : p + 1);
      lhs = { op, l: lhs, r: rhs };
    }
  };
  return expr(1);
}

/** Reads prefix by recursion from the left: an operator is followed by its two operands. */
function readPrefix(s: string): Tree {
  let i = 0;
  const read = (): Tree => {
    const ch = s[i++] ?? '?';
    if (!isOpChar(ch)) return leaf(ch);
    const l = read();
    const r = read();
    return { op: ch, l, r };
  };
  return read();
}

/** Reads postfix by recursion from the right: an operator is preceded by its two operands. */
function readPostfix(s: string): Tree {
  let j = s.length - 1;
  const read = (): Tree => {
    const ch = s[j--] ?? '?';
    if (!isOpChar(ch)) return leaf(ch);
    const r = read();
    const l = read();
    return { op: ch, l, r };
  };
  return read();
}

const writeInfix = (t: Tree): string => (t.op === null ? t.v : `(${writeInfix(t.l)}${t.op}${writeInfix(t.r)})`);
const writePrefix = (t: Tree): string => (t.op === null ? t.v : `${t.op}${writePrefix(t.l)}${writePrefix(t.r)}`);
const writePostfix = (t: Tree): string => (t.op === null ? t.v : `${writePostfix(t.l)}${writePostfix(t.r)}${t.op}`);

/** Infix with only the brackets the tree needs (and sometimes a spare pair), for the generators. */
function writeInfixLean(t: Tree, rand: () => number, spare: number): string {
  if (t.op === null) return rand() < spare ? `(${t.v})` : t.v;
  const p = PREC[t.op] ?? 0;
  const side = (c: Tree, right: boolean): string => {
    const text = writeInfixLean(c, rand, spare);
    if (c.op === null) return text;
    const cp = PREC[c.op] ?? 0;
    const need = cp < p || (cp === p && (t.op === '^' ? !right : right));
    return need || rand() < spare ? `(${text})` : text;
  };
  return `${side(t.l, false)}${t.op}${side(t.r, true)}`;
}

/** A random expression tree with exactly `ops` operators drawn from `opChars`. */
function randTree(rand: () => number, ops: number, opChars: string): Tree {
  if (ops === 0) return leaf(String.fromCharCode(97 + randInt(rand, 0, rand() < 0.5 ? 4 : 25)));
  const left = randInt(rand, 0, ops - 1);
  const op = opChars[randInt(rand, 0, opChars.length - 1)] ?? '+';
  return { op, l: randTree(rand, left, opChars), r: randTree(rand, ops - 1 - left, opChars) };
}

// ───────────────────────────── 287 Balanced parentheses ─────────────────────────────

const OPENERS = '([{';
const CLOSER: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}' };

const balBrute: Approach<Expr, boolean> = {
  key: 'brute',
  name: 'Delete matching neighbours until none are left',
  idea: 'A balanced string always has an opening bracket directly followed by its own closing one. Delete such a pair and the rest is balanced exactly when the whole was, so keep deleting; the string was balanced when nothing remains. Each round rescans and rebuilds the string, so it costs O(n²).',
  listing: `function solve({ s }) {
  let rest = s;
  for (;;) {
    let k = 0;
    while (k + 1 < rest.length && !['()', '[]', '{}'].includes(rest[k] + rest[k + 1])) {
      k++;
    }
    if (k + 1 >= rest.length) {
      return rest.length === 0;
    }
    rest = rest.slice(0, k) + rest.slice(k + 2);
  }
}`,
  syntaxLines: [7, 10, 12, 13],
  notes: [
    fn('the bracket string', 'reports whether every bracket is closed by its own partner in the right order'),
    N(2, 'Copies the string into rest, the part that has not been deleted yet.', 'Pairs are cut out of rest round by round while s stays as it was.', 'A let, because each round replaces rest with a shorter string.', 'Working on an array of characters would allow splice, but strings read more simply here.', 'Rewriting a working copy until it stops changing.'),
    N(3, 'Starts a loop that only ends through a return.', 'The number of rounds is not known in advance: one pair goes per round.', 'for (;;) is a loop with no condition at all.', 'while (true) is the same thing; a counter of n / 2 rounds would also work.', 'Repeat-until-stable algorithms such as simplification passes.'),
    N(4, 'Starts the search for a matching pair at the first character.', 'Every round looks for the leftmost pair that can be deleted.', 'k is the index of the left half of the candidate pair.', 'Searching from the right would delete a different pair with the same final result.', 'Scanning a string for a two-character pattern.'),
    N(5, 'Moves on while there is a next character and the two at k do not form "()", "[]" or "{}".', 'Only an opener directly followed by its own closer may be deleted safely.', 'The two characters are joined and looked up in the list of the three good pairs.', 'rest.indexOf on each pair would find one too, but three separate searches are less clear.', 'Pattern search with a bound check first.'),
    N(6, 'Steps one character to the right.', 'The pair at k was not a deletable pair, so try the next position.', 'k++ moves the left half of the window by one.', 'Nothing simpler: the window must slide one step at a time.', 'Sliding a two-character window.'),
    N(8, 'Asks whether the search ran off the end without finding a pair.', 'If no deletable pair exists, nothing more can change.', 'k + 1 >= rest.length means there is no character after k.', 'A found flag would say the same thing in one more variable.', 'Detecting that a rewriting loop has reached a fixed point.'),
    N(9, 'Returns true only if everything was deleted.', 'A balanced string shrinks to nothing; anything left over can never be matched.', 'rest.length === 0 is the whole answer.', 'Returning rest itself would show the stuck part, but the problem wants a yes or no.', 'Deciding the result of a reduction from what is left.'),
    N(11, 'Cuts the pair at k out of rest.', 'Removing a matched pair keeps the rest balanced if and only if it was before.', 'Two slices around positions k and k + 1, joined back together.', 'replace("()", "") removes one kind of pair per call and needs three calls.', 'Deleting a small piece from the middle of a string.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n / 2 rounds, and each round scans and rebuilds a string of up to n characters.' },
  run({ s }, t) {
    let rest = s;
    const pic = (k: number | null) =>
      textViz([
        { label: 's', text: s },
        { label: 'rest', text: rest, hot: k === null || k + 1 >= rest.length ? [] : [k, k + 1] },
      ]);
    t.emit('copy', 2, `rest starts as the whole string ${q(s)}.`, pic(null), [['rest', rest]]);
    for (;;) {
      t.emit('round', 3, `A new round: look for a deletable pair in ${q(rest)}.`, pic(null), [['rest', rest]]);
      let k = 0;
      t.emit('k', 4, 'Start the search at index 0.', pic(0), [['k', k]]);
      for (;;) {
        const inRange = k + 1 < rest.length;
        const pair = inRange ? (rest[k] ?? '') + (rest[k + 1] ?? '') : '';
        const good = inRange && ['()', '[]', '{}'].includes(pair);
        t.emit(
          'check',
          5,
          !inRange ? `There is no character after index ${S(k)}: the search is over.` : good ? `${q(pair)} at ${S(k)} is a matching pair: stop here.` : `${q(pair)} at ${S(k)} is not a matching pair.`,
          pic(k),
          [['k', k]],
        );
        if (!inRange || good) break;
        k++;
        t.emit('k++', 6, `Slide to index ${S(k)}.`, pic(k), [['k', k]]);
      }
      const stuck = k + 1 >= rest.length;
      t.emit('found?', 8, stuck ? 'No matching pair is left anywhere.' : `A pair was found at index ${S(k)}.`, pic(stuck ? null : k), [['k', k]]);
      if (stuck) {
        const ok = rest.length === 0;
        t.emit('return', 9, ok ? 'Everything was deleted: the string is balanced.' : `${q(rest)} is left over and can never be matched: not balanced.`, pic(null), [['answer', ok]]);
        return ok;
      }
      rest = rest.slice(0, k) + rest.slice(k + 2);
      t.emit('delete', 11, `Delete the pair: rest is now ${q(rest)}.`, pic(null), [['rest', rest]]);
    }
  },
};

export const balancedParentheses: AlgorithmDef<Expr, boolean> = {
  id: 'balanced-parentheses',
  title: 'Balanced parentheses',
  source: credit(164, 'Balanced Paranthesis', 287, 'balanced-paranthesis'),
  family: 'stack-queue',
  catalogueIds: ['t0164'],
  fields: [{ name: 's', label: 'Brackets', hint: 'Only ( ) [ ] { }, up to 16 characters, e.g. {[()]}().' }],
  limits: '1–16 characters, each one of ( ) [ ] { }. (The original allows up to 10⁴; sixteen keeps every push and pop visible.)',
  parse(raw) {
    const r = cleanText(raw['s'], 's', 16, /^[()[\]{}]$/, 'the brackets ( ) [ ] { }');
    return r.ok ? { ok: true, input: { s: r.input } } : r;
  },
  optimalName: 'One pass with a stack of open brackets',
  approaches: [balBrute],
  listing: `function solve({ s }) {
  const match = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (stack.pop() !== match[ch]) {
      return false;
    }
  }
  return stack.length === 0;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    fn('the bracket string', 'reports whether every bracket is closed by its own partner in the right order'),
    N(2, 'Builds a table from each closing bracket to the opening bracket it needs.', 'A closer is only correct if the most recent open bracket is its own kind.', 'An object literal used as a lookup: match[")"] is "(".', 'Three if statements would do the same lookup with more code.', 'Pairing tokens in parsers, editors and linters.'),
    N(3, 'Starts an empty stack of brackets that are still open.', 'The most recently opened bracket must be the first one closed, which is exactly last-in, first-out.', 'An array used only through push and pop.', 'A counter works for one kind of bracket but cannot tell ( from [ apart.', 'Checking nesting of tags, scopes and brackets.'),
    N(4, 'Walks the brackets from left to right.', 'Each bracket either opens a new level or must close the newest one.', 'for...of hands over one character at a time.', 'An index loop works too; the index is not needed.', 'Single-pass scans of a token stream.'),
    N(5, 'Asks whether the character is an opening bracket.', 'Openers are simply remembered until their closer arrives.', 'Three comparisons joined with ||.', '"([{".includes(ch) is shorter but hides the three cases.', 'Branching on token type in a scanner.'),
    N(6, 'Pushes the opening bracket onto the stack.', 'It stays open until a matching closer takes it off.', 'push adds it at the top.', 'Pushing the expected closer instead also works and saves the lookup later.', 'Opening a nested scope.'),
    N(7, 'Pops the newest open bracket and checks it is the partner of this closer.', 'A closer must match the most recent unclosed opener; an empty stack pops undefined, which never matches.', 'pop removes and returns the top; it is compared with match[ch].', 'Peeking first and popping after is longer but avoids relying on undefined.', 'Closing a scope and checking it was the right one.'),
    N(8, 'Returns false straight away.', 'One wrong or unmatched closer is enough to make the whole string unbalanced.', 'An early return ends the scan.', 'Setting a flag and finishing the loop would only waste time.', 'Failing fast in validators.'),
    N(11, 'Returns true only if no bracket is still open.', 'Openers left on the stack were never closed.', 'stack.length === 0 is the whole answer.', 'Returning the stack would show what is missing, but the problem wants a yes or no.', 'Checking that every opened scope was closed.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n brackets is pushed or popped once; the stack can hold up to n openers.' },
  run({ s }, t) {
    const stack: string[] = [];
    const out: string[] = [...s].map(() => '');
    const match: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
    t.emit('table', 2, 'Each closer is paired with the opener it needs.', stackViz(s, null, stack, out), [['match', '{ ")": "(", "]": "[", "}": "{" }']]);
    t.emit('stack', 3, 'The stack starts empty: nothing is open yet.', stackViz(s, null, stack, out), [['stack', []]]);
    for (const [i, ch] of [...s].entries()) {
      t.emit('char', 4, `Character ${S(i)} is ${q(ch)}.`, stackViz(s, i, stack, out), [['ch', ch]]);
      const opener = OPENERS.includes(ch);
      t.emit('open?', 5, opener ? `${q(ch)} is an opening bracket.` : `${q(ch)} is a closing bracket.`, stackViz(s, i, stack, out), [['ch', ch]]);
      if (opener) {
        stack.push(ch);
        out[i] = 'in';
        t.emit('push', 6, `Push ${q(ch)}: ${S(stack.length)} bracket(s) open.`, stackViz(s, i, stack, out), [['stack', [...stack]]]);
        continue;
      }
      const top = stack.pop();
      const ok = top === match[ch];
      out[i] = ok ? 'ok' : 'x';
      t.emit(
        'pop',
        7,
        top === undefined ? `Nothing is open, so ${q(ch)} closes nothing.` : ok ? `Pop ${q(top)}: it is the partner of ${q(ch)}.` : `Pop ${q(top)}: it is not the partner of ${q(ch)}.`,
        stackViz(s, i, stack, out),
        [['stack', [...stack]]],
      );
      if (!ok) {
        t.emit('return', 8, 'A closer without its own opener: the string is not balanced.', stackViz(s, i, stack, out), [['answer', false]]);
        return false;
      }
    }
    const ok = stack.length === 0;
    t.emit('return', 11, ok ? 'Every bracket was closed: balanced.' : `${S(stack.length)} bracket(s) were never closed: not balanced.`, stackViz(s, null, stack, out), [['answer', ok]]);
    return ok;
  },
  oracle: ({ s }) => {
    // Recursive descent: a balanced string is a sequence of groups "open, balanced inside, own close".
    let i = 0;
    const seq = (): boolean => {
      while (i < s.length && OPENERS.includes(s[i] ?? '')) {
        const want = CLOSER[s[i] ?? ''];
        i++;
        if (!seq()) return false;
        if (s[i] !== want) return false;
        i++;
      }
      return true;
    };
    return seq() && i === s.length;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A string is made only of the brackets ( ) [ ] { }. Decide whether it is balanced: every opening bracket is closed later by a bracket of the same kind, and brackets close in the reverse order to the one they were opened in.',
    inputFormat: 'One string of 1 to 16 characters, each one of ( ) [ ] { }.',
    outputFormat: 'true if the string is balanced, otherwise false.',
    intuition: 'When a closer arrives, the only opener it may close is the most recent one still open. "Most recent first" is a stack.',
    bruteForce: 'Repeatedly delete any opener that is directly followed by its own closer; the string was balanced exactly when nothing is left. O(n²) time.',
    optimal: 'Push openers; for each closer pop the top and check it is the right kind. Balanced when no mismatch happens and the stack ends empty. O(n) time, O(n) space.',
    edgeCases: ['A closer when nothing is open, such as "]" alone: pop finds nothing, so the answer is false.', 'Openers left over at the end, such as "(([]": every closer matched but the stack is not empty, so false.', 'Crossed pairs such as "{(})": the counts are right but the order is wrong, so false.'],
    mistakes: ['Only counting openers and closers of each kind, which wrongly accepts crossed pairs like "{(})".', 'Forgetting the final empty-stack check, which wrongly accepts strings with unclosed openers.', 'Popping from an empty stack without handling it in a language where that throws.'],
    hints: ['When you meet a closer, which opener is it allowed to close?', 'Which data structure gives you the most recently added item first?'],
    interview: 'State the stack invariant (the stack holds the openers not yet closed, newest on top), handle the empty-stack pop and the leftover check, and mention that a single counter is enough only when there is one kind of bracket.',
  },
  examples: [
    { name: 'Nested and side by side', raw: { s: '[{()}]()' }, why: 'Balanced: groups inside groups and two groups next to each other.' },
    { name: 'Crossed pair', raw: { s: '{(})' }, why: 'The counts match but "}" arrives while "(" is the newest opener.' },
    { name: 'Left open', raw: { s: '(([]' }, why: 'Every closer matches, but two openers are never closed.' },
    { name: 'Closer first', raw: { s: ']' }, why: 'The smallest input: a closer with nothing open.' },
  ],
  generate: (rand) => {
    const kinds = ['()', '[]', '{}'];
    const build = (pairs: number): string => {
      if (pairs === 0) return '';
      const inner = randInt(rand, 0, pairs - 1);
      const k = kinds[randInt(rand, 0, 2)] ?? '()';
      return `${k[0] ?? '('}${build(inner)}${k[1] ?? ')'}${build(pairs - 1 - inner)}`;
    };
    const r = rand();
    if (r < 0.45) return { s: build(randInt(rand, 1, 8)) };
    if (r < 0.75) {
      const b = [...build(randInt(rand, 1, 8))];
      const at = randInt(rand, 0, b.length - 1);
      b[at] = '()[]{}'[randInt(rand, 0, 5)] ?? '(';
      return { s: b.join('') };
    }
    const len = randInt(rand, 1, 16);
    return { s: Array.from({ length: len }, () => '()[]{}'[randInt(rand, 0, 5)] ?? ')').join('') };
  },
};

// ───────────────────────────── Infix input: checking, generating, and the splitting brute force ─────────────────────────────

const MAX_LEN = 15;

/** A well-formed infix expression: single letters, the given operators, balanced round brackets. */
function infixText(raw: string | undefined, field: string, ops: string): Parsed<string> {
  const alphabet = new RegExp(`^[a-z()${ops.replace(/[-^]/g, '\\$&')}]$`);
  const base = cleanText(raw, field, MAX_LEN, alphabet, `single letters a–z, the operators ${ops.split('').join(' ')} and round brackets`);
  if (!base.ok) return base;
  const s = base.input;
  let want = true;
  let depth = 0;
  for (const [k, ch] of [...s].entries()) {
    if (isLetter(ch) || ch === '(') {
      if (!want) return err(field, `${q(ch)} at index ${S(k)} follows an operand directly: put an operator between them (each operand is one letter).`);
      if (ch === '(') depth++;
      else want = false;
    } else if (ch === ')') {
      if (want) return err(field, `The ")" at index ${S(k)} has no complete expression just before it.`);
      depth--;
      if (depth < 0) return err(field, `The ")" at index ${S(k)} closes a bracket that was never opened.`);
    } else {
      if (want) return err(field, `The operator ${q(ch)} at index ${S(k)} has no left operand.`);
      want = true;
    }
  }
  if (want) return err(field, 'The expression ends while an operand is still needed.');
  if (depth > 0) return err(field, `${S(depth)} "(" ${depth === 1 ? 'is' : 'are'} never closed.`);
  return { ok: true, input: s };
}

function genInfix(rand: () => number, ops: string): Record<string, string> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const tree = randTree(rand, randInt(rand, 0, rand() < 0.3 ? 2 : 6), ops);
    const s = writeInfixLean(tree, rand, rand() < 0.3 ? 0.12 : 0);
    if (s.length <= MAX_LEN) return { s };
  }
  return { s: 'a' };
}

type Target = 'postfix' | 'prefix';

/**
 * The brute force for both infix conversions: find the operator applied last (lowest precedence
 * outside every bracket; the rightmost of equals, except "^", which groups to the right), split
 * there and convert both halves recursively. Each level rescans its piece, so O(n²).
 */
function splitBrute(target: Target, pow: boolean): Approach<Expr, string> {
  const precLine = pow ? `const prec = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };` : `const prec = { '+': 1, '-': 1, '*': 2, '/': 2 };`;
  const cutTest = pow ? `(cut < 0 || prec[ch] < prec[e[cut]] || (prec[ch] === prec[e[cut]] && ch !== '^'))` : `(cut < 0 || prec[ch] <= prec[e[cut]])`;
  const joinLine = target === 'postfix' ? 'convert(e.slice(0, cut)) + convert(e.slice(cut + 1)) + e[cut]' : 'e[cut] + convert(e.slice(0, cut)) + convert(e.slice(cut + 1))';
  const where = target === 'postfix' ? 'after both halves' : 'before both halves';
  return {
    key: 'brute',
    name: 'Split at the operator applied last, recursively',
    idea: `The operator that is applied last sits outside every bracket and has the lowest precedence. Split there, convert the two sides the same way, and write the operator ${where}. Correct, but every level rescans its whole piece, so it costs O(n²).`,
    listing: `function solve({ s }) {
  ${precLine}
  const convert = (e) => {
    let depth = 0, cut = -1;
    for (let k = 0; k < e.length; k++) {
      const ch = e[k];
      depth += ch === '(' ? 1 : ch === ')' ? -1 : 0;
      if (depth === 0 && prec[ch] && ${cutTest}) {
        cut = k;
      }
    }
    if (cut >= 0) {
      return ${joinLine};
    }
    if (e[0] === '(') {
      return convert(e.slice(1, -1));
    }
    return e;
  };
  return convert(s);
}`,
    syntaxLines: [10, 11, 14, 17, 19, 21],
    notes: [
      fn('the infix expression', `returns the same expression in ${target} form`),
      N(2, 'Gives each operator its precedence: a higher number binds tighter.', 'The operator applied last is the one with the lowest precedence, so the split needs these numbers.', 'An object literal used as a lookup; brackets and letters are missing, so they read as undefined.', 'A chain of if statements per operator would be longer and easy to get wrong.', 'Expression parsers, calculators and formula engines.'),
      N(3, 'Defines convert, which turns one piece of the expression into the target form.', 'Each half of a split is itself an expression, so the same function handles it.', 'An arrow function that calls itself on smaller pieces.', 'An explicit stack of pieces could replace the recursion, at the cost of clarity.', 'Divide-and-conquer over nested structures.'),
      N(4, 'Starts the bracket depth at 0 and marks that no split point has been found.', 'Only operators at depth 0 (outside every bracket) can be applied last.', 'cut = -1 means "none yet"; it will hold an index into e.', 'Keeping the operator character instead of its index would lose where to split.', 'Scanning with a running depth counter.'),
      N(5, 'Visits every character of the piece.', 'Any operator outside brackets might be the one applied last.', 'k runs from 0 to the end of e.', 'Scanning from the right would let it stop early for left-grouping operators, but needs care with "^".', 'Full scans in a recursive parser.'),
      N(6, 'Reads the character at k.', 'The next two lines need it, so it gets a short name.', 'e[k] is a one-character string.', 'Writing e[k] everywhere works but reads worse.', 'Naming the current token in a scanner.'),
      N(7, 'Updates the bracket depth: one deeper after "(", one shallower after ")".', 'An operator only counts as a split point when depth is back to 0.', 'A nested conditional adds 1, -1 or 0.', 'Two if statements would do the same in four lines.', 'Tracking nesting while scanning text.'),
      N(8, 'Asks whether this is an operator outside brackets that should replace the current split point.', pow ? 'A lower precedence always wins; among equals the rightmost wins, except "^", which groups right to left so its leftmost copy is applied last.' : 'A lower or equal precedence wins, so among equals the rightmost is kept: these operators group left to right, so that one is applied last.', 'prec[ch] is undefined for letters and brackets, so they never qualify.', 'Collecting every candidate first and choosing afterwards takes a second pass.', 'Finding the root of an expression tree.'),
      N(9, 'Records k as the split point so far.', 'This operator is applied after every other operator seen so far at depth 0.', 'A plain assignment of the index.', 'Keeping the character instead would lose the position needed for slicing.', 'Keeping the best candidate during a scan.'),
      N(12, 'Asks whether a split point was found.', 'Without one, the piece is a single letter or one bracketed expression.', 'cut >= 0 means an operator was recorded.', 'Testing cut !== -1 is the same thing.', 'Choosing between the recursive case and the base cases.'),
      N(13, `Converts the left and right sides and writes the operator ${where}.`, `In ${target} form an operator comes ${target === 'postfix' ? 'after' : 'before'} its two operands.`, 'Two recursive calls on the slices before and after cut, joined with the operator.', 'Building a tree object first and printing it afterwards is the same idea in two steps.', 'Recursive printing of expression trees.'),
      N(15, 'Asks whether the whole piece is wrapped in one pair of brackets.', 'With no operator outside brackets, a piece that starts with "(" must be "(" + expression + ")".', 'Compares the first character with "(".', 'Checking the last character too would be redundant for well-formed input.', 'Removing redundant grouping.'),
      N(16, 'Drops the outer brackets and converts what is inside.', `Brackets only group; ${target} form never needs them.`, 'slice(1, -1) removes the first and last character.', 'Counting and removing several layers at once is possible but no faster.', 'Unwrapping grouped sub-expressions.'),
      N(18, 'Returns the piece unchanged: it is a single letter.', 'A lone operand looks the same in every notation.', 'The base case that ends the recursion.', 'Nothing simpler: there is nothing left to split.', 'Base cases of recursive converters.'),
      N(20, 'Converts the whole expression and returns the result.', 'The whole input is the first piece to split.', 'One call to convert on s.', 'Nothing simpler: the helper does all the work.', 'Starting a recursive algorithm from its entry point.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Every recursion level rescans its piece, and a lopsided expression has up to n levels; each level also builds new slices of the string.' },
    run({ s }, t) {
      let last = '';
      const pic = (off: number, len: number, k: number | null, cut: number) =>
        textViz([
          { label: 's', text: s, hot: k === null ? [] : [off + k], done: cut < 0 ? [] : [off + cut], off: [...range(0, off), ...range(off + len, s.length)] },
          { label: 'last result', text: last },
        ]);
      const better = (e: string, k: number, cut: number): boolean => {
        const ch = e[k] ?? '';
        const p = PREC[ch];
        if (p === undefined) return false;
        if (cut < 0) return true;
        const pc = PREC[e[cut] ?? ''] ?? 0;
        return pow ? p < pc || (p === pc && ch !== '^') : p <= pc;
      };
      t.emit('prec', 2, pow ? 'Precedence: + − are 1, * / are 2, ^ is 3.' : 'Precedence: + − are 1, * / are 2.', pic(0, s.length, null, -1), [['prec', pow ? '+ - 1, * / 2, ^ 3' : '+ - 1, * / 2']]);
      const convert = (off: number, e: string): string => {
        t.emit('call', 3, `convert(${q(e)}): find the operator applied last in this piece.`, pic(off, e.length, null, -1), [['e', e]]);
        let depth = 0;
        let cut = -1;
        t.emit('init', 4, 'depth = 0 and no split point yet (cut = -1).', pic(off, e.length, null, cut), [['depth', depth], ['cut', cut]]);
        for (let k = 0; k < e.length; k++) {
          t.emit('k', 5, `Look at index ${S(k)} of the piece.`, pic(off, e.length, k, cut), [['k', k]]);
          const ch = e[k] ?? '';
          t.emit('ch', 6, `The character there is ${q(ch)}.`, pic(off, e.length, k, cut), [['ch', ch]]);
          depth += ch === '(' ? 1 : ch === ')' ? -1 : 0;
          t.emit('depth', 7, `Bracket depth is now ${S(depth)}.`, pic(off, e.length, k, cut), [['depth', depth]]);
          const take = depth === 0 && better(e, k, cut);
          t.emit(
            'cut?',
            8,
            take
              ? `${q(ch)} is outside brackets and is applied later than anything seen so far.`
              : PREC[ch] === undefined
                ? `${q(ch)} is not an operator.`
                : depth !== 0
                  ? `${q(ch)} is inside brackets, so it is applied earlier.`
                  : `${q(ch)} is applied before the operator already chosen.`,
            pic(off, e.length, k, cut),
            [['ch', ch], ['depth', depth]],
          );
          if (take) {
            cut = k;
            t.emit('cut', 9, `The split point is now ${q(ch)} at index ${S(k)} of the piece.`, pic(off, e.length, k, cut), [['cut', cut]]);
          }
        }
        t.emit('split?', 12, cut >= 0 ? `Split at ${q(e[cut] ?? '')}.` : 'No operator lies outside brackets.', pic(off, e.length, null, cut), [['cut', cut]]);
        if (cut >= 0) {
          const op = e[cut] ?? '';
          t.emit('split', 13, `Convert ${q(e.slice(0, cut))} and ${q(e.slice(cut + 1))}, then put ${q(op)} ${where}.`, pic(off, e.length, null, cut), [['left', e.slice(0, cut)], ['right', e.slice(cut + 1)]]);
          const l = convert(off, e.slice(0, cut));
          const r = convert(off + cut + 1, e.slice(cut + 1));
          const res = target === 'postfix' ? l + r + op : op + l + r;
          last = res;
          t.emit('join', 13, `${q(e)} becomes ${q(res)}.`, pic(off, e.length, null, cut), [['result', res]]);
          return res;
        }
        const wrapped = e[0] === '(';
        t.emit('wrapped?', 15, wrapped ? `${q(e)} is one bracketed expression.` : `${q(e)} is a single letter.`, pic(off, e.length, null, -1), [['e', e]]);
        if (wrapped) {
          t.emit('strip', 16, `Drop the outer brackets and convert ${q(e.slice(1, -1))}.`, pic(off, e.length, null, -1), [['inner', e.slice(1, -1)]]);
          const res = convert(off + 1, e.slice(1, -1));
          last = res;
          t.emit('unwrap', 16, `${q(e)} becomes ${q(res)}: brackets are not needed in ${target} form.`, pic(off, e.length, null, -1), [['result', res]]);
          return res;
        }
        last = e;
        t.emit('leaf', 18, `The letter ${q(e)} stays as it is.`, pic(off, e.length, null, -1), [['result', e]]);
        return e;
      };
      t.emit('start', 20, `Convert the whole expression ${q(s)}.`, pic(0, s.length, null, -1), [['s', s]]);
      const ans = convert(0, s);
      t.emit('return', 20, `The ${target} form is ${q(ans)}.`, pic(0, s.length, null, -1), [['answer', ans]]);
      return ans;
    },
  };
}

const infixNotes = {
  stack: (line: number, holds: string): LineNote =>
    N(line, `Starts an empty stack for ${holds}.`, 'An operator cannot be written until it is known that nothing waiting after it binds tighter.', 'An array used only through push, pop and a look at the top.', 'Rescanning the expression for each operator works but costs O(n²).', 'The shunting-yard algorithm behind calculators and compilers.'),
  out: (line: number): LineNote => N(line, 'Starts the output text empty.', 'Letters and operators are appended to it in their final order.', 'A string that grows with +=.', 'Collecting into an array and joining at the end is the same and faster for long input.', 'Building a result piece by piece.'),
  letter: (line: number): LineNote => N(line, 'Asks whether the character is an operand (a letter).', 'Operands keep their relative order in every notation, so they go straight out.', 'A range comparison on the character.', 'A regular expression test is also fine but slower.', 'Classifying tokens in a scanner.'),
  emit: (line: number): LineNote => N(line, 'Appends the letter to the output immediately.', 'No operator can come between operands that already appear in this order.', 'out += ch adds one character at the end.', 'Pushing it on the stack would only delay it.', 'Passing operands through unchanged.'),
  popOne: (line: number, why: string): LineNote => N(line, 'Pops the top operator and appends it to the output.', why, 'pop removes the top and returns it; += appends it.', 'Peeking and then popping separately is longer.', 'Flushing pending work from a stack.'),
  drain: (line: number): LineNote => N(line, 'Keeps going while operators are still waiting on the stack.', 'At the end of the input nothing else can bind tighter, so every waiting operator can be written.', 'stack.length > 0 is the loop condition.', 'Joining the reversed stack in one expression does the same.', 'Finishing a stack-based pass.'),
  drainPop: (line: number): LineNote => N(line, 'Pops the top operator into the output.', 'The newest operator binds tightest among those left, so it goes first.', 'pop removes it and += appends it.', 'Joining the reversed stack in one go is equivalent.', 'Emptying a stack in order.'),
};

// ───────────────────────────── 288 Infix to postfix ─────────────────────────────

export const infixToPostfix: AlgorithmDef<Expr, string> = {
  id: 'infix-to-postfix',
  title: 'Infix to postfix conversion',
  source: credit(930, 'Infix to Postfix Conversion', 288, 'infix-to-postfix-conversion'),
  family: 'stack-queue',
  catalogueIds: ['t0930'],
  fields: [{ name: 's', label: 'Infix expression', hint: 'Letters a–z, + - * / ^ and ( ), up to 15 characters, e.g. p*(q-r)/s.' }],
  limits: '1–15 characters: single letters a–z, the operators + - * / ^ and round brackets, forming a valid expression. (The original allows up to 10⁴ characters, and digits as operands too.)',
  parse(raw) {
    const r = infixText(raw['s'], 's', '+-*/^');
    return r.ok ? { ok: true, input: { s: r.input } } : r;
  },
  optimalName: 'One pass with an operator stack',
  approaches: [splitBrute('postfix', true)],
  listing: `function solve({ s }) {
  const prec = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
  const popsFirst = (top, ch) => prec[top] > prec[ch] || (prec[top] === prec[ch] && ch !== '^');
  const stack = [];
  let out = '';
  for (const ch of s) {
    if (ch >= 'a' && ch <= 'z') {
      out += ch;
    } else if (ch === '(') {
      stack.push(ch);
    } else if (ch === ')') {
      while (stack[stack.length - 1] !== '(') {
        out += stack.pop();
      }
      stack.pop();
    } else {
      while (stack.length > 0 && popsFirst(stack[stack.length - 1], ch)) {
        out += stack.pop();
      }
      stack.push(ch);
    }
  }
  while (stack.length > 0) {
    out += stack.pop();
  }
  return out;
}`,
  syntaxLines: [14, 16, 19, 21, 22, 25, 27],
  notes: [
    fn('the infix expression', 'returns the same expression in postfix form'),
    N(2, 'Gives each operator its precedence: a higher number binds tighter.', 'Deciding whether a waiting operator must be written first depends on these numbers.', 'An object literal used as a lookup; "(" is missing, so it reads as undefined.', 'A switch statement per operator would be longer.', 'Expression parsers and calculators.'),
    N(3, 'Defines when the operator on top of the stack must be written before the new one.', 'A tighter top binds first; an equal top also goes first, except for "^", which groups right to left.', 'prec of "(" is undefined, and comparisons with undefined are false, so a bracket never pops.', 'Inlining the test in the while condition makes that line unreadable.', 'Encoding precedence and associativity rules.'),
    infixNotes.stack(4, 'operators and "(" that are waiting'),
    infixNotes.out(5),
    N(6, 'Reads the expression from left to right.', 'Postfix keeps the operands in the same left-to-right order as infix.', 'for...of hands over each character.', 'An index loop works too; the index is not needed.', 'Single-pass translation of a token stream.'),
    infixNotes.letter(7),
    infixNotes.emit(8),
    N(9, 'Asks whether the character opens a bracket.', 'A bracket starts a fresh group whose operators must not be mixed with those outside.', 'Compares the character with "(".', 'A switch on the character would be longer here.', 'Handling grouping in a parser.'),
    N(10, 'Pushes "(" as a fence on the stack.', 'Operators above the fence belong to the group; nothing below it is popped until the group closes.', 'push adds it on top of the stack.', 'Recursing into the group is the alternative and needs a parser.', 'Marking the start of a nested scope.'),
    N(11, 'Asks whether the character closes a bracket.', 'The group just ended, so all of its operators can now be written.', 'Compares the character with ")".', 'A switch on the character would be longer here.', 'Handling grouping in a parser.'),
    N(12, 'Repeats until the matching "(" is on top.', 'Every operator above the fence belongs to the group that just closed.', 'Looks at the top without removing it.', 'No empty-stack check is needed: the expression is valid, so the fence is there.', 'Unwinding a stack down to a marker.'),
    infixNotes.popOne(13, 'Operators in the closed group are complete: both their operands have been written.'),
    N(15, 'Pops the "(" itself and throws it away.', 'Brackets only group; postfix needs none of them.', 'A pop whose result is ignored.', 'Keeping it would put brackets into the output.', 'Removing a scope marker.'),
    N(17, 'Pops while the top operator must be written before the new one.', 'Those operators already have both operands written, and they bind at least as tightly as the new one.', 'popsFirst decides; the length check stops at the bottom of the stack.', 'Comparing against the whole stack each time is the O(n²) alternative.', 'Precedence-driven reduction in shunting-yard.'),
    infixNotes.popOne(18, 'That operator is applied before the new one, so it comes first in postfix.'),
    N(20, 'Pushes the new operator to wait for its right operand.', 'It can only be written after the operand that follows it.', 'push adds it on top of the stack.', 'Writing it now would put it before its right operand.', 'Deferring an action until its inputs are ready.'),
    infixNotes.drain(23),
    infixNotes.drainPop(24),
    N(26, 'Returns the postfix text.', 'Every letter and operator has now been written exactly once.', 'A plain return of out.', 'Nothing else to compute after the stack is empty.', 'Returning a translated expression.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every character is read once and every operator is pushed and popped at most once; the stack holds up to n symbols.' },
  run({ s }, t) {
    const pops = (top: string | undefined, ch: string): boolean => {
      const a = PREC[top ?? ''];
      const b = PREC[ch];
      return a !== undefined && b !== undefined && (a > b || (a === b && ch !== '^'));
    };
    const stack: string[] = [];
    let out = '';
    const pic = (i: number | null) => stackViz(s, i, stack, [...out]);
    t.emit('prec', 2, 'Precedence: + − are 1, * / are 2, ^ is 3.', pic(null), [['prec', '+ - 1, * / 2, ^ 3']]);
    t.emit('rule', 3, 'The top goes first when it binds tighter, or equally tight unless the new one is ^.', pic(null), []);
    t.emit('stack', 4, 'The stack starts empty.', pic(null), [['stack', []]]);
    t.emit('out', 5, 'The output starts empty.', pic(null), [['out', out]]);
    for (const [i, ch] of [...s].entries()) {
      t.emit('char', 6, `Character ${S(i)} is ${q(ch)}.`, pic(i), [['ch', ch]]);
      const letter = isLetter(ch);
      t.emit('letter?', 7, letter ? `${q(ch)} is an operand.` : `${q(ch)} is not an operand.`, pic(i), [['ch', ch]]);
      if (letter) {
        out += ch;
        t.emit('emit', 8, `Write ${q(ch)}: out is ${q(out)}.`, pic(i), [['out', out]]);
        continue;
      }
      t.emit('open?', 9, ch === '(' ? 'It opens a bracket.' : 'It does not open a bracket.', pic(i), [['ch', ch]]);
      if (ch === '(') {
        stack.push(ch);
        t.emit('push', 10, 'Push "(" as a fence.', pic(i), [['stack', [...stack]]]);
        continue;
      }
      t.emit('close?', 11, ch === ')' ? 'It closes a bracket.' : `${q(ch)} is an operator.`, pic(i), [['ch', ch]]);
      if (ch === ')') {
        for (;;) {
          const top = stack[stack.length - 1] ?? '';
          t.emit('fence?', 12, top === '(' ? 'The matching "(" is on top.' : `${q(top)} is above the fence.`, pic(i), [['top', top]]);
          if (top === '(') break;
          out += stack.pop() ?? '';
          t.emit('pop', 13, `Write ${q(top)}: out is ${q(out)}.`, pic(i), [['out', out]]);
        }
        stack.pop();
        t.emit('unfence', 15, 'Throw the "(" away: the group is finished.', pic(i), [['stack', [...stack]]]);
        continue;
      }
      for (;;) {
        const top = stack[stack.length - 1] ?? '';
        const go = stack.length > 0 && pops(top, ch);
        t.emit(
          'compare',
          17,
          stack.length === 0 ? 'The stack is empty: nothing waits.' : go ? `${q(top)} on top is applied before ${q(ch)}: write it first.` : `${q(top)} on top stays: it is not applied before ${q(ch)}.`,
          pic(i),
          [['top', top], ['ch', ch]],
        );
        if (!go) break;
        out += stack.pop() ?? '';
        t.emit('pop', 18, `Write ${q(top)}: out is ${q(out)}.`, pic(i), [['out', out]]);
      }
      stack.push(ch);
      t.emit('push', 20, `Push ${q(ch)} to wait for its right operand.`, pic(i), [['stack', [...stack]]]);
    }
    for (;;) {
      t.emit('left?', 23, stack.length > 0 ? `${S(stack.length)} operator(s) still wait.` : 'The stack is empty now.', pic(null), [['stack', [...stack]]]);
      if (stack.length === 0) break;
      const top = stack.pop() ?? '';
      out += top;
      t.emit('pop', 24, `Write ${q(top)}: out is ${q(out)}.`, pic(null), [['out', out]]);
    }
    t.emit('return', 26, `The postfix form is ${q(out)}.`, pic(null), [['answer', out]]);
    return out;
  },
  oracle: ({ s }) => writePostfix(readInfix(s)),
  format: (o) => o,
  teaching: {
    statement: 'Convert an infix expression (operators written between their operands, as in school maths) into postfix form, where each operator comes right after its two operands. Precedence is ^ first, then * and /, then + and -; ^ groups right to left and the others left to right; brackets override precedence.',
    inputFormat: 'One valid infix expression of 1 to 15 characters: single letters a–z, + - * / ^ and round brackets. Spaces are ignored.',
    outputFormat: 'The postfix expression as one string with no spaces and no brackets.',
    intuition: 'Letters keep their order, so they go straight out. An operator has to wait until it is known that nothing after it binds tighter; the waiting operators form a stack because the newest one is always settled first.',
    bruteForce: 'Find the operator applied last (lowest precedence outside every bracket), split there, convert both sides recursively and write the operator after them: O(n²).',
    optimal: 'Shunting-yard: send letters to the output, push "(", pop down to the "(" on ")", and before pushing an operator pop every operator that binds at least as tightly (strictly tighter when the new one is ^). Pop the rest at the end. O(n).',
    edgeCases: ['A single letter such as "k": the answer is the letter itself.', 'A chain of ^ such as "x^y^z": it means x^(y^z), so the answer ends "^^".', 'Redundant brackets such as "((m+n))*o": brackets vanish from postfix.', 'Equal precedence such as "u-v-w": it means (u-v)-w, so the answer is "uv-w-".'],
    mistakes: ['Treating ^ as left-grouping, which turns x^y^z into (x^y)^z.', 'Popping only strictly tighter operators for - and /, which turns u-v-w into u-(v-w).', 'Forgetting to pop the remaining operators after the loop.'],
    hints: ['Which characters can be written the moment you see them?', 'When a new operator arrives, which waiting operators are certainly applied before it?'],
    interview: 'Name the algorithm (shunting-yard), state the pop rule including associativity, and mention that the same stack evaluates the expression if you keep values instead of text.',
  },
  examples: [
    { name: 'Brackets and mixed precedence', raw: { s: 'p*(q-r)/s' }, why: 'A bracket forces "-" first, and "/" pops "*" of equal precedence.' },
    { name: 'Right-grouping powers', raw: { s: 'x^y^z-w' }, why: 'The two ^ must not pop each other; "-" then flushes both.' },
    { name: 'Single letter', raw: { s: 'k' }, why: 'The smallest input: no operator at all.' },
    { name: 'Spare brackets', raw: { s: '((m+n))*o' }, why: 'Redundant brackets are stripped and leave no trace.' },
  ],
  generate: (rand) => genInfix(rand, '+-*/^'),
};

// ───────────────────────────── 289 Infix to prefix ─────────────────────────────

export const infixToPrefix: AlgorithmDef<Expr, string> = {
  id: 'infix-to-prefix',
  title: 'Infix to prefix conversion',
  source: credit(963, 'Infix to Prefix Conversion', 289, 'infix-to-prefix-conversion'),
  family: 'stack-queue',
  catalogueIds: ['t0963'],
  fields: [{ name: 's', label: 'Infix expression', hint: 'Letters a–z, + - * / and ( ), up to 15 characters, e.g. g/(h+i)*j.' }],
  limits: '1–15 characters: single letters a–z, the operators + - * / and round brackets, forming a valid expression. (The original allows up to 1000 characters.)',
  parse(raw) {
    const r = infixText(raw['s'], 's', '+-*/');
    return r.ok ? { ok: true, input: { s: r.input } } : r;
  },
  optimalName: 'Right-to-left pass with an operator stack',
  approaches: [splitBrute('prefix', false)],
  listing: `function solve({ s }) {
  const prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
  const stack = [];
  let out = '';
  for (let i = s.length - 1; i >= 0; i--) {
    const ch = s[i];
    if (ch >= 'a' && ch <= 'z') {
      out += ch;
    } else if (ch === ')') {
      stack.push(ch);
    } else if (ch === '(') {
      while (stack[stack.length - 1] !== ')') {
        out += stack.pop();
      }
      stack.pop();
    } else {
      while (stack.length > 0 && prec[stack[stack.length - 1]] > prec[ch]) {
        out += stack.pop();
      }
      stack.push(ch);
    }
  }
  while (stack.length > 0) {
    out += stack.pop();
  }
  return out.split('').reverse().join('');
}`,
  syntaxLines: [14, 16, 19, 21, 22, 25, 27],
  notes: [
    fn('the infix expression', 'returns the same expression in prefix form'),
    N(2, 'Gives each operator its precedence: a higher number binds tighter.', 'Whether a waiting operator is written first depends on these numbers.', 'An object literal used as a lookup; ")" is missing, so it reads as undefined.', 'A switch statement per operator would be longer.', 'Expression parsers and calculators.'),
    infixNotes.stack(3, 'operators and ")" that are waiting'),
    N(4, 'Starts the output text empty; it is built backwards.', 'Reading from the right produces the prefix form in reverse, which is flipped at the end.', 'A string that grows with +=.', 'Prepending each piece instead would avoid the final reverse but copies the string every time.', 'Building a result in reverse and flipping it once.'),
    N(5, 'Reads the expression from right to left.', 'Read backwards, prefix is "operands first, then operator", the same shape postfix has forwards, so the familiar stack rules apply.', 'i starts at the last index and counts down to 0.', 'Reversing the string first (and swapping the brackets) is the textbook variant of the same idea.', 'Mirroring a known algorithm instead of inventing a new one.'),
    N(6, 'Reads the character at i.', 'The branches below all test it, so it gets a short name.', 's[i] is a one-character string.', 'Writing s[i] everywhere works but reads worse.', 'Naming the current token in a scanner.'),
    infixNotes.letter(7),
    infixNotes.emit(8),
    N(9, 'Asks whether the character is a closing bracket.', 'Going backwards, ")" is where a group starts.', 'Compares the character with ")".', 'A switch on the character would be longer here.', 'Handling grouping when scanning in reverse.'),
    N(10, 'Pushes ")" as a fence on the stack.', 'Operators above the fence belong to the group; nothing below it is popped until the group ends.', 'push adds it on top of the stack.', 'Recursing into the group is the alternative and needs a parser.', 'Marking the start of a nested scope.'),
    N(11, 'Asks whether the character is an opening bracket.', 'Going backwards, "(" is where the group ends, so its operators can be written.', 'Compares the character with "(".', 'A switch on the character would be longer here.', 'Handling grouping when scanning in reverse.'),
    N(12, 'Repeats until the matching ")" is on top.', 'Every operator above the fence belongs to the group that just ended.', 'Looks at the top without removing it.', 'No empty-stack check is needed: the expression is valid, so the fence is there.', 'Unwinding a stack down to a marker.'),
    infixNotes.popOne(13, 'Operators in the finished group have both operands written already (in reverse).'),
    N(15, 'Pops the ")" itself and throws it away.', 'Brackets only group; prefix needs none of them.', 'A pop whose result is ignored.', 'Keeping it would put brackets into the output.', 'Removing a scope marker.'),
    N(17, 'Pops while the top operator binds strictly tighter than the new one.', 'Equal operators must stay: going backwards, the one already waiting is to the right, and for left-grouping operators the right one is applied last, so it must end up first in prefix.', 'prec of ")" is undefined and the comparison is false, so the fence is never popped here.', 'Popping equals too would turn u-v-w into u-(v-w).', 'Precedence rules adjusted for a reversed scan.'),
    infixNotes.popOne(18, 'It binds tighter, so it belongs inside the operand of the new operator.'),
    N(20, 'Pushes the new operator to wait.', 'Its left operand (still to come, going backwards) must be written first.', 'push adds it on top of the stack.', 'Writing it now would place it wrongly once the text is reversed.', 'Deferring an action until its inputs are ready.'),
    infixNotes.drain(23),
    infixNotes.drainPop(24),
    N(26, 'Reverses the output and returns it.', 'The text was built from right to left, so flipping it gives the prefix form.', 'split into characters, reverse, and join back together.', 'Collecting into an array and reversing that is the same.', 'Finishing a reversed construction.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every character is read once and every operator is pushed and popped at most once; the final reverse is one more pass of n.' },
  run({ s }, t) {
    const stack: string[] = [];
    let out = '';
    const pic = (i: number | null) => stackViz(s, i, stack, [...out]);
    t.emit('prec', 2, 'Precedence: + − are 1, * / are 2.', pic(null), [['prec', '+ - 1, * / 2']]);
    t.emit('stack', 3, 'The stack starts empty.', pic(null), [['stack', []]]);
    t.emit('out', 4, 'The reversed output starts empty.', pic(null), [['out', out]]);
    for (let i = s.length - 1; i >= 0; i--) {
      t.emit('i', 5, `Index ${S(i)}, moving right to left.`, pic(i), [['i', i]]);
      const ch = s[i] ?? '';
      t.emit('char', 6, `The character is ${q(ch)}.`, pic(i), [['ch', ch]]);
      const letter = isLetter(ch);
      t.emit('letter?', 7, letter ? `${q(ch)} is an operand.` : `${q(ch)} is not an operand.`, pic(i), [['ch', ch]]);
      if (letter) {
        out += ch;
        t.emit('emit', 8, `Write ${q(ch)}: out is ${q(out)}.`, pic(i), [['out', out]]);
        continue;
      }
      t.emit('close?', 9, ch === ')' ? 'It is ")": a group starts here, going backwards.' : 'It is not a ")".', pic(i), [['ch', ch]]);
      if (ch === ')') {
        stack.push(ch);
        t.emit('push', 10, 'Push ")" as a fence.', pic(i), [['stack', [...stack]]]);
        continue;
      }
      t.emit('open?', 11, ch === '(' ? 'It is "(": the group ends here.' : `${q(ch)} is an operator.`, pic(i), [['ch', ch]]);
      if (ch === '(') {
        for (;;) {
          const top = stack[stack.length - 1] ?? '';
          t.emit('fence?', 12, top === ')' ? 'The matching ")" is on top.' : `${q(top)} is above the fence.`, pic(i), [['top', top]]);
          if (top === ')') break;
          out += stack.pop() ?? '';
          t.emit('pop', 13, `Write ${q(top)}: out is ${q(out)}.`, pic(i), [['out', out]]);
        }
        stack.pop();
        t.emit('unfence', 15, 'Throw the ")" away: the group is finished.', pic(i), [['stack', [...stack]]]);
        continue;
      }
      for (;;) {
        const top = stack[stack.length - 1] ?? '';
        const a = PREC[top];
        const go = stack.length > 0 && a !== undefined && a > (PREC[ch] ?? 0);
        t.emit(
          'compare',
          17,
          stack.length === 0 ? 'The stack is empty: nothing waits.' : go ? `${q(top)} on top binds tighter than ${q(ch)}: write it now.` : `${q(top)} on top stays: it does not bind tighter than ${q(ch)}.`,
          pic(i),
          [['top', top], ['ch', ch]],
        );
        if (!go) break;
        out += stack.pop() ?? '';
        t.emit('pop', 18, `Write ${q(top)}: out is ${q(out)}.`, pic(i), [['out', out]]);
      }
      stack.push(ch);
      t.emit('push', 20, `Push ${q(ch)} to wait for its left operand.`, pic(i), [['stack', [...stack]]]);
    }
    for (;;) {
      t.emit('left?', 23, stack.length > 0 ? `${S(stack.length)} operator(s) still wait.` : 'The stack is empty now.', pic(null), [['stack', [...stack]]]);
      if (stack.length === 0) break;
      const top = stack.pop() ?? '';
      out += top;
      t.emit('pop', 24, `Write ${q(top)}: out is ${q(out)}.`, pic(null), [['out', out]]);
    }
    const ans = [...out].reverse().join('');
    t.emit('return', 26, `Reverse ${q(out)}: the prefix form is ${q(ans)}.`, stackViz(s, null, stack, [...ans]), [['answer', ans]]);
    return ans;
  },
  oracle: ({ s }) => writePrefix(readInfix(s)),
  format: (o) => o,
  teaching: {
    statement: 'Convert an infix expression into prefix form, where each operator comes right before its two operands. * and / bind tighter than + and -; operators of equal precedence group left to right (u-v-w means (u-v)-w); brackets override precedence.',
    inputFormat: 'One valid infix expression of 1 to 15 characters: single letters a–z, + - * / and round brackets. Spaces are ignored.',
    outputFormat: 'The prefix expression as one string with no spaces and no brackets.',
    intuition: 'Read backwards, a prefix expression looks like a postfix one (operands, then operator). So scan the infix from the right with the usual operator stack, with the roles of the brackets swapped, and reverse what comes out.',
    bruteForce: 'Find the operator applied last (lowest precedence outside every bracket, rightmost among equals), split there, convert both sides recursively and write the operator before them: O(n²).',
    optimal: 'Scan right to left: letters go out, ")" is pushed, "(" pops down to its ")", and a new operator first pops only operators that bind strictly tighter. Pop the rest, then reverse. O(n).',
    edgeCases: ['A single letter such as "b": the answer is the letter itself.', 'Equal precedence such as "u-v-w": the answer is "--uvw", meaning (u-v)-w.', 'Brackets around the whole expression: they disappear from the answer.'],
    mistakes: ['Reusing the postfix rule "pop equals too" in the reversed scan, which makes u-v-w come out as u-(v-w).', 'Forgetting to swap the roles of "(" and ")" when scanning backwards.', 'Forgetting the final reverse.'],
    hints: ['Read a prefix expression backwards. What does it look like?', 'When scanning backwards, which of two equal operators should end up first?'],
    interview: 'Explain the mirror trick (reverse, convert, reverse back) and justify the strict comparison for equal precedence; an interviewer will often test exactly u-v-w.',
  },
  examples: [
    { name: 'Brackets and mixed precedence', raw: { s: 'g/(h+i)*j' }, why: 'The bracket keeps "+" inside the divisor, and "/" and "*" of equal precedence must not pop each other.' },
    { name: 'Equal operators', raw: { s: 'u-v-w' }, why: 'Shows the strict comparison: the answer means (u-v)-w.' },
    { name: 'Single letter', raw: { s: 'b' }, why: 'The smallest input: no operator at all.' },
    { name: 'Tighter operator popped', raw: { s: 'c+d*e-f' }, why: 'When "+" arrives, the waiting "*" binds tighter and is written first.' },
  ],
  generate: (rand) => genInfix(rand, '+-*/'),
};

// ───────────────────────────── Prefix and postfix input: checking, the stack pass and the rewriting brute force ─────────────────────────────

type Source = 'prefix' | 'postfix';
type Form = 'infix' | 'prefix' | 'postfix';

/** A well-formed prefix or postfix expression over single letters and the given operators. */
function polishText(raw: string | undefined, field: string, source: Source, ops: string): Parsed<string> {
  const alphabet = new RegExp(`^[a-z${ops.replace(/[-^]/g, '\\$&')}]$`);
  const base = cleanText(raw, field, MAX_LEN, alphabet, `single letters a–z and the operators ${ops.split('').join(' ')}`);
  if (!base.ok) return base;
  const s = base.input;
  if (source === 'prefix') {
    let need = 1;
    for (const [k, ch] of [...s].entries()) {
      if (need === 0) return err(field, `${q(ch)} at index ${S(k)} is extra: the expression was already complete before it.`);
      need += isLetter(ch) ? -1 : 1;
    }
    if (need > 0) return err(field, `The expression stops early: ${S(need)} more operand(s) are needed at the end.`);
  } else {
    let have = 0;
    for (const [k, ch] of [...s].entries()) {
      if (isLetter(ch)) have++;
      else if (have < 2) return err(field, `The operator ${q(ch)} at index ${S(k)} has ${S(have)} operand(s) before it; it needs two.`);
      else have--;
    }
    if (have > 1) return err(field, `${S(have)} operands are left over with no operator to join them.`);
  }
  return { ok: true, input: s };
}

function genPolish(rand: () => number, source: Source, ops: string): Record<string, string> {
  const tree = randTree(rand, randInt(rand, 0, rand() < 0.25 ? 2 : 7), ops);
  return { s: source === 'prefix' ? writePrefix(tree) : writePostfix(tree) };
}

/** How each form writes an operator with its two operands, in the listings and in the traces. */
const COMBINE: Readonly<Record<Form, (l: string, op: string, r: string) => string>> = {
  infix: (l, op, r) => `(${l}${op}${r})`,
  prefix: (l, op, r) => op + l + r,
  postfix: (l, op, r) => l + r + op,
};
const combineCode = (target: Form, l: string, op: string, r: string): string =>
  target === 'infix' ? `'(' + ${l} + ${op} + ${r} + ')'` : target === 'prefix' ? `${op} + ${l} + ${r}` : `${l} + ${r} + ${op}`;
const shapeOf = (target: Form): string =>
  target === 'infix' ? 'a bracketed "(left op right)", so the grouping survives without any precedence rules' : target === 'prefix' ? 'the operator followed by its two operands' : 'the two operands followed by the operator';

/** The optimal pass for both prefix and postfix input: one scan with a stack of finished pieces. */
function polishStack(source: Source, target: Form) {
  const pre = source === 'prefix';
  const loop = pre ? 'for (let i = s.length - 1; i >= 0; i--) {' : 'for (let i = 0; i < s.length; i++) {';
  const first = pre ? 'left' : 'right';
  const second = pre ? 'right' : 'left';
  const listing = `function solve({ s }) {
  const stack = [];
  ${loop}
    const ch = s[i];
    if (ch >= 'a' && ch <= 'z') {
      stack.push(ch);
    } else {
      const ${first} = stack.pop();
      const ${second} = stack.pop();
      stack.push(${combineCode(target, 'left', 'ch', 'right')});
    }
  }
  return stack.pop();
}`;
  const notes: LineNote[] = [
    fn(`the ${source} expression`, `returns the same expression in ${target} form`),
    N(2, `Starts an empty stack of finished ${target} pieces.`, 'Every operand, and every operator once joined with its operands, becomes one piece waiting to be used.', 'An array used only through push and pop.', 'Rescanning the text for the next operator to rewrite is the O(n²) alternative.', 'Evaluating and translating Polish notation.'),
    N(3, pre ? 'Reads the expression from right to left.' : 'Reads the expression from left to right.', pre ? 'In prefix, an operator\'s operands come after it, so reading backwards means both are ready when the operator is reached.' : 'In postfix, an operator\'s operands come before it, so both are ready when the operator is reached.', pre ? 'i starts at the last index and counts down to 0.' : 'i counts up from 0 to the last index.', pre ? 'Recursion from the left works too but uses the call stack instead.' : 'Recursion from the right works too but uses the call stack instead.', 'Choosing a scan direction so inputs are ready before they are needed.'),
    N(4, 'Reads the character at i.', 'The branch below tests it and the operator case uses it.', 's[i] is a one-character string.', 'Writing s[i] everywhere works but reads worse.', 'Naming the current token in a scanner.'),
    N(5, 'Asks whether the character is an operand (a letter).', 'An operand is already a finished piece in every form.', 'A range comparison on the character.', 'A regular expression test is also fine but slower.', 'Classifying tokens in a scanner.'),
    N(6, 'Pushes the letter as a finished piece.', 'It will be one operand of some operator met later.', 'push adds it on top of the stack.', 'Nothing simpler: a letter needs no work.', 'Shifting an operand onto a stack.'),
    N(8, `Pops the top piece: the ${first} operand.`, pre ? 'Reading backwards, the operand written just after the operator was pushed last, so it is on top.' : 'Reading forwards, the operand written just before the operator was pushed last: that is the right operand.', 'pop removes and returns the top piece.', pre ? 'Getting the order wrong silently swaps the operands, which matters for -, / and ^.' : 'Getting the order wrong silently swaps the operands, which matters for - and /.', 'Reducing two operands with an operator.'),
    N(9, `Pops the next piece: the ${second} operand.`, pre ? 'It was pushed before the left one, so it sits just below it.' : 'It was pushed before the right one, so it sits just below it.', 'A second pop on the same stack.', 'The input is valid, so the stack always holds two pieces here.', 'Reducing two operands with an operator.'),
    N(10, `Pushes the joined piece: ${shapeOf(target)}.`, 'The operator and its operands now form one finished operand for whatever comes next.', `String concatenation builds the ${target} text.`, 'Building tree nodes and printing them at the end is the same work in two passes.', 'Shift-reduce translation.'),
    N(13, 'Returns the one piece left on the stack.', 'A valid expression reduces to exactly one piece: the whole expression.', 'pop returns the last element.', 'stack[0] would read the same value.', 'Finishing a stack-based reduction.'),
  ];
  const run = ({ s }: Expr, t: Tracer): string => {
    const stack: string[] = [];
    const pic = (i: number | null, out: string) => stackViz(s, i, stack, [...out]);
    t.emit('stack', 2, 'The stack of finished pieces starts empty.', pic(null, ''), [['stack', []]]);
    const order = pre ? range(0, s.length).reverse() : range(0, s.length);
    for (const i of order) {
      t.emit('i', 3, `Index ${S(i)}, moving ${pre ? 'right to left' : 'left to right'}.`, pic(i, ''), [['i', i]]);
      const ch = s[i] ?? '';
      t.emit('char', 4, `The character is ${q(ch)}.`, pic(i, ''), [['ch', ch]]);
      const letter = isLetter(ch);
      t.emit('letter?', 5, letter ? `${q(ch)} is an operand.` : `${q(ch)} is an operator.`, pic(i, ''), [['ch', ch]]);
      if (letter) {
        stack.push(ch);
        t.emit('push', 6, `Push ${q(ch)} as a finished piece.`, pic(i, ''), [['stack', [...stack]]]);
        continue;
      }
      const a = stack.pop() ?? '';
      t.emit('pop', 8, `Pop ${q(a)}: the ${first} operand of ${q(ch)}.`, pic(i, ''), [[first, a]]);
      const b = stack.pop() ?? '';
      t.emit('pop', 9, `Pop ${q(b)}: the ${second} operand of ${q(ch)}.`, pic(i, ''), [[second, b]]);
      const joined = pre ? COMBINE[target](a, ch, b) : COMBINE[target](b, ch, a);
      stack.push(joined);
      t.emit('push', 10, `Join them into ${q(joined)} and push it.`, pic(i, ''), [['stack', [...stack]]]);
    }
    const ans = stack.pop() ?? '';
    t.emit('return', 13, `The ${target} form is ${q(ans)}.`, pic(null, ans), [['answer', ans]]);
    return ans;
  };
  return { listing, syntaxLines: [7, 11, 12, 14], notes, run, complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with one push or two pops per character, and the stack holds at most n pieces. (Joining strings copies text; with tree nodes instead of strings this stays strictly linear.)' } };
}

/** The brute force for both prefix and postfix input: rewrite the innermost operator, again and again. */
function polishBrute(source: Source, target: Form): Approach<Expr, string> {
  const pre = source === 'prefix';
  const L = pre ? 'parts[k + 1]' : 'parts[k - 2]';
  const R = pre ? 'parts[k + 2]' : 'parts[k - 1]';
  return {
    key: 'brute',
    name: 'Rewrite the innermost operator until one piece is left',
    idea: `${pre ? 'The last operator in a prefix expression' : 'The first operator in a postfix expression'} has two plain operands right ${pre ? 'after' : 'before'} it. Replace those three pieces with one ${target} piece and repeat until a single piece remains. Correct, but every round rescans the pieces and splices the array, so it costs O(n²).`,
    listing: `function solve({ s }) {
  const isOp = (t) => t.length === 1 && '+-*/^'.includes(t);
  const parts = s.split('');
  while (parts.length > 1) {
    let k = ${pre ? 'parts.length - 1' : '0'};
    while (!isOp(parts[k])) {
      k${pre ? '--' : '++'};
    }
    const joined = ${combineCode(target, L, 'parts[k]', R)};
    parts.splice(${pre ? 'k' : 'k - 2'}, 3, joined);
  }
  return parts[0];
}`,
    syntaxLines: [8, 11, 13],
    notes: [
      fn(`the ${source} expression`, `returns the same expression in ${target} form`),
      N(2, 'Defines isOp, which tells a lone operator apart from an operand piece.', 'After rewriting, pieces such as a joined sub-expression are longer than one character, so length matters.', 'A piece is an operator only if it is one character and one of + - * / ^.', 'Keeping a separate flag array beside the pieces works too but must be spliced in step.', 'Telling token kinds apart during rewriting.'),
      N(3, 'Splits the text into one piece per character.', 'At the start every letter and operator is its own piece.', "split('') gives an array of single characters.", 'Array.from(s) does the same.', 'Tokenising single-character tokens.'),
      N(4, 'Repeats while more than one piece is left.', 'Each round merges three pieces into one, so the loop ends with the whole expression as one piece.', 'parts.length > 1 is the loop condition.', 'Counting the operators first would give the number of rounds.', 'Rewrite-until-done loops.'),
      N(5, pre ? 'Starts the search at the last piece.' : 'Starts the search at the first piece.', pre ? 'The last operator in prefix order is followed only by operands, so it is ready to rewrite.' : 'The first operator in postfix order is preceded only by operands, so it is ready to rewrite.', pre ? 'k = parts.length - 1 points at the last piece.' : 'k = 0 points at the first piece.', 'Any operator whose two neighbours are operands would do; this choice needs no neighbour checks.', 'Finding the innermost operation.'),
      N(6, 'Keeps moving while the piece at k is not an operator.', 'Operands are skipped until the operator is found.', 'isOp decides for each piece.', 'indexOf cannot find "any operator" in one call.', 'Searching an array for the first match.'),
      N(7, pre ? 'Moves one piece to the left.' : 'Moves one piece to the right.', 'The piece at k was an operand, so look at the next one.', pre ? 'k-- steps backwards.' : 'k++ steps forwards.', 'Nothing simpler: the search moves one piece at a time.', 'Linear search over an array.'),
      N(9, `Builds the ${target} piece for this operator and its two operands.`, `Its operands are the two pieces ${pre ? 'after' : 'before'} it, and both are complete sub-expressions.`, `String concatenation in ${target} order.`, 'Building a tree node and printing it later is the same idea in two steps.', 'Rewriting a sub-expression in place.'),
      N(10, 'Replaces the three pieces with the joined one.', 'They are now a single operand for the operator that uses them.', `splice(${pre ? 'k' : 'k - 2'}, 3, joined) removes three pieces and inserts one.`, 'Building a new array each round works too but copies everything.', 'Replacing a run of array items.'),
      N(12, 'Returns the only piece left.', 'Every operator has been rewritten, so it is the whole expression.', 'parts[0] is the single remaining piece.', 'parts.pop() would return the same value.', 'Finishing a reduction.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n / 2 rounds; each scans the pieces and splices the array, which is O(n) per round.' },
    run({ s }, t) {
      const parts = s.split('');
      const isOp = (x: string | undefined) => x !== undefined && x.length === 1 && isOpChar(x);
      const pic = (hot: ReadonlyArray<number>) =>
        gridViz([parts], { rowLabels: ['pieces'], tones: [parts.map((_, j) => (hot.includes(j) ? ('on' as const) : ('plain' as const)))], depsLabel: 'pieces being rewritten' });
      t.emit('isOp', 2, 'isOp: a piece is an operator only if it is one operator character.', pic([]), []);
      t.emit('split', 3, `Start with ${S(parts.length)} one-character piece(s).`, pic([]), [['parts', [...parts]]]);
      for (;;) {
        t.emit('more?', 4, parts.length > 1 ? `${S(parts.length)} pieces: at least one operator is left.` : 'Only one piece is left: the whole expression.', pic([]), [['parts', [...parts]]]);
        if (parts.length <= 1) break;
        let k = pre ? parts.length - 1 : 0;
        t.emit('k', 5, `Start looking at piece ${S(k)}.`, pic([k]), [['k', k]]);
        for (;;) {
          const op = isOp(parts[k]);
          t.emit('isOp?', 6, op ? `${q(parts[k] ?? '')} is an operator: stop here.` : `${q(parts[k] ?? '')} is an operand, so keep looking.`, pic([k]), [['k', k]]);
          if (op) break;
          k += pre ? -1 : 1;
          t.emit('step', 7, `Move to piece ${S(k)}.`, pic([k]), [['k', k]]);
        }
        const at = pre ? k : k - 2;
        const op = parts[k] ?? '';
        const l = (pre ? parts[k + 1] : parts[k - 2]) ?? '';
        const r = (pre ? parts[k + 2] : parts[k - 1]) ?? '';
        const joined = COMBINE[target](l, op, r);
        t.emit('join', 9, `${q(op)} with ${q(l)} and ${q(r)} becomes ${q(joined)}.`, pic([at, at + 1, at + 2]), [['joined', joined]]);
        parts.splice(at, 3, joined);
        t.emit('splice', 10, `Replace the three pieces with ${q(joined)}.`, pic([at]), [['parts', [...parts]]]);
      }
      const ans = parts[0] ?? '';
      t.emit('return', 12, `The ${target} form is ${q(ans)}.`, pic([0]), [['answer', ans]]);
      return ans;
    },
  };
}

interface ConvSpec {
  readonly id: string;
  readonly title: string;
  readonly source: ReturnType<typeof credit>;
  readonly catalogueIds: ReadonlyArray<string>;
  readonly from: Source;
  readonly to: Form;
  readonly ops: string;
  readonly hint: string;
  readonly limits: string;
  readonly teaching: AlgorithmDef<Expr, string>['teaching'];
  readonly examples: AlgorithmDef<Expr, string>['examples'];
}

function conversion(spec: ConvSpec): AlgorithmDef<Expr, string> {
  const opt = polishStack(spec.from, spec.to);
  const read = spec.from === 'prefix' ? readPrefix : readPostfix;
  const write = spec.to === 'infix' ? writeInfix : spec.to === 'prefix' ? writePrefix : writePostfix;
  return {
    id: spec.id,
    title: spec.title,
    source: spec.source,
    family: 'stack-queue',
    catalogueIds: spec.catalogueIds,
    fields: [{ name: 's', label: `${spec.from === 'prefix' ? 'Prefix' : 'Postfix'} expression`, hint: spec.hint }],
    limits: spec.limits,
    parse(raw) {
      const r = polishText(raw['s'], 's', spec.from, spec.ops);
      return r.ok ? { ok: true, input: { s: r.input } } : r;
    },
    optimalName: 'One pass with a stack of finished pieces',
    approaches: [polishBrute(spec.from, spec.to)],
    listing: opt.listing,
    syntaxLines: opt.syntaxLines,
    notes: opt.notes,
    complexity: opt.complexity,
    run: opt.run,
    // Recursive descent into a tree, then printed: shares nothing with the stack or rewriting code.
    oracle: ({ s }) => write(read(s)),
    format: (o) => o,
    teaching: spec.teaching,
    examples: spec.examples,
    generate: (rand) => genPolish(rand, spec.from, spec.ops),
  };
}

// ───────────────────────────── 290 Prefix to infix ─────────────────────────────

export const prefixToInfix = conversion({
  id: 'prefix-to-infix',
  title: 'Prefix to infix conversion',
  source: credit(999, 'Prefix to Infix Conversion', 290, 'prefix-to-infix-conversion'),
  catalogueIds: ['t0999'],
  from: 'prefix',
  to: 'infix',
  ops: '+-*/^',
  hint: 'Letters a–z and + - * / ^, up to 15 characters, e.g. -*pq/rs.',
  limits: '1–15 characters: single letters a–z and the operators + - * / ^, forming a valid prefix expression. (The original allows up to 10⁴ characters, and digits as operands too.)',
  teaching: {
    statement: 'A prefix expression writes each operator before its two operands, so it needs no brackets. Rewrite it as an infix expression in which every operator, together with its two operands, is wrapped in one pair of round brackets (the outermost one too).',
    inputFormat: 'One valid prefix expression of 1 to 15 characters: single letters a–z and the operators + - * / ^.',
    outputFormat: 'The fully bracketed infix expression, such as "((p*q)-(r/s))"; a lone letter is returned without brackets.',
    intuition: 'Read from the right, every operator meets its two operands already finished. Keep the finished pieces on a stack; an operator pops two, wraps them in brackets with itself in the middle, and pushes the result.',
    bruteForce: 'Repeatedly take the last operator (its two neighbours to the right are plain operands), replace the three pieces with "(left op right)", and stop when one piece is left: O(n²).',
    optimal: 'Scan right to left with a stack: push letters; on an operator pop left then right and push "(" + left + op + right + ")". O(n) steps.',
    edgeCases: ['A single letter such as "z": the answer is "z", with no brackets.', 'Operators that care about order (- / ^): the first operand popped is the left one, so "-ab" gives "(a-b)", not "(b-a)".', 'A long chain such as "+a+b+cd": brackets nest to the right.'],
    mistakes: ['Popping the operands in the wrong order, which swaps them for - / ^.', 'Scanning from the left, where an operator arrives before its operands exist.', 'Leaving out the outer brackets that the output format asks for.'],
    hints: ['In prefix, where are an operator\'s operands relative to it?', 'Which direction of scanning makes both operands ready when you reach the operator?'],
    interview: 'Mention why brackets are needed (infix needs them to keep the grouping, prefix does not) and that full bracketing avoids precedence rules entirely; trimming unneeded brackets is a common follow-up.',
  },
  examples: [
    { name: 'Two groups', raw: { s: '-*pq/rs' }, why: 'Two finished groups are joined by "-": the stack holds both at once.' },
    { name: 'Power over a sum', raw: { s: '^m+no' }, why: 'Order matters for ^: m is the base and (n+o) the exponent.' },
    { name: 'Single letter', raw: { s: 'z' }, why: 'The smallest input: no operator, no brackets.' },
    { name: 'Group on the left', raw: { s: '*-ghk' }, why: 'The left operand is itself a group, so it is built first and popped as one piece.' },
  ],
});

// ───────────────────────────── 291 Prefix to postfix ─────────────────────────────

export const prefixToPostfix = conversion({
  id: 'prefix-to-postfix',
  title: 'Prefix to postfix conversion',
  source: credit(1003, 'Prefix to Postfix Conversion', 291, 'prefix-to-postfix-conversion'),
  catalogueIds: ['t1003'],
  from: 'prefix',
  to: 'postfix',
  ops: '+-*/^',
  hint: 'Letters a–z and + - * / ^, up to 15 characters, e.g. /-tu*vw.',
  limits: '1–15 characters: single letters a–z and the operators + - * / ^, forming a valid prefix expression. (The original allows up to 10⁴ characters, and digits as operands too.)',
  teaching: {
    statement: 'A prefix expression writes each operator before its two operands. Rewrite it in postfix form, where each operator comes after its two operands. Neither form uses brackets.',
    inputFormat: 'One valid prefix expression of 1 to 15 characters: single letters a–z and the operators + - * / ^.',
    outputFormat: 'The postfix expression as one string with no spaces.',
    intuition: 'Both forms describe the same tree; only the place of each operator changes. Read from the right, each operator finds its two operands finished on a stack, and the joined piece is "left right op".',
    bruteForce: 'Repeatedly take the last operator (its two neighbours to the right are plain operands), replace the three pieces with "left right op", and stop when one piece is left: O(n²).',
    optimal: 'Scan right to left with a stack: push letters; on an operator pop left then right and push left + right + op. O(n) steps.',
    edgeCases: ['A single letter such as "h": the answer is "h".', 'Order-sensitive operators: "-tu" must become "tu-", never "ut-".', 'Operands keep their left-to-right order; only the operators move.'],
    mistakes: ['Popping right before left, which swaps operands of - / ^.', 'Simply reversing the string, which also reverses the operands and is wrong.', 'Scanning from the left, where an operator arrives before its operands exist.'],
    hints: ['Do the letters change order between prefix and postfix?', 'Which scanning direction gives you both operands before the operator?'],
    interview: 'Point out that all three notations are traversals of one expression tree (pre-order, in-order, post-order), so every conversion is "rebuild the tree, print it another way", and the stack does that without building the tree.',
  },
  examples: [
    { name: 'Two groups', raw: { s: '/-tu*vw' }, why: 'Two finished groups are joined by "/"; the operator moves to the end.' },
    { name: 'Power on the right', raw: { s: '+e^fg' }, why: 'The right operand is a group, so it is finished before "+" uses it.' },
    { name: 'Single letter', raw: { s: 'h' }, why: 'The smallest input: no operator at all.' },
  ],
});

// ───────────────────────────── 292 Postfix to infix ─────────────────────────────

export const postfixToInfix = conversion({
  id: 'postfix-to-infix',
  title: 'Postfix to infix conversion',
  source: credit(987, 'Postfix to Infix Conversion', 292, 'postfix-to-infix-conversion'),
  catalogueIds: ['t0987'],
  from: 'postfix',
  to: 'infix',
  ops: '+-*/',
  hint: 'Letters a–z and + - * /, up to 15 characters, e.g. pqr-/.',
  limits: '1–15 characters: single letters a–z and the operators + - * /, forming a valid postfix expression. (The original allows up to 16000 characters.)',
  teaching: {
    statement: 'A postfix expression writes each operator after its two operands, so it needs no brackets. Rewrite it as an infix expression in which every operator, together with its two operands, is wrapped in one pair of round brackets (the outermost one too).',
    inputFormat: 'One valid postfix expression of 1 to 15 characters: single letters a–z and the operators + - * /.',
    outputFormat: 'The fully bracketed infix expression, such as "(p/(q-r))"; a lone letter is returned without brackets.',
    intuition: 'Read from the left, every operator meets its two operands already finished on a stack. The top of the stack is the right operand, the one below it the left; wrap them with the operator in brackets and push the result.',
    bruteForce: 'Repeatedly take the first operator (its two neighbours to the left are plain operands), replace the three pieces with "(left op right)", and stop when one piece is left: O(n²).',
    optimal: 'Scan left to right with a stack: push letters; on an operator pop right then left and push "(" + left + op + right + ")". O(n) steps.',
    edgeCases: ['A single letter such as "y": the answer is "y", with no brackets.', 'Order-sensitive operators: "ab-" is "(a-b)"; the first pop is the right operand.', 'Several operands waiting at once, such as "pqr-/": the stack holds three pieces before any operator.'],
    mistakes: ['Treating the first pop as the left operand, which swaps operands of - and /.', 'Leaving out the outer brackets that the output format asks for.', 'Trying to drop "unneeded" brackets without precedence rules, which changes the meaning.'],
    hints: ['When you reach an operator, where are its operands?', 'Which of the two popped pieces was written first?'],
    interview: 'State the pop order clearly (right first), explain why full bracketing is safe without precedence rules, and mention the follow-up of printing with only the necessary brackets.',
  },
  examples: [
    { name: 'Group on the right', raw: { s: 'pqr-/' }, why: 'Three letters wait on the stack; "-" groups the last two first.' },
    { name: 'Group on the left', raw: { s: 'mn*o+' }, why: 'The left operand of "+" is itself a group.' },
    { name: 'Single letter', raw: { s: 'y' }, why: 'The smallest input: no operator, no brackets.' },
  ],
});

// ───────────────────────────── 293 Postfix to prefix ─────────────────────────────

export const postfixToPrefix = conversion({
  id: 'postfix-to-prefix',
  title: 'Postfix to prefix conversion',
  source: credit(989, 'Postfix to Prefix Conversion', 293, 'postfix-to-prefix-conversion'),
  catalogueIds: ['t0989'],
  from: 'postfix',
  to: 'prefix',
  ops: '+-*/',
  hint: 'Letters a–z and + - * /, up to 15 characters, e.g. ij+kl-*.',
  limits: '1–15 characters: single letters a–z and the operators + - * /, forming a valid postfix expression. (The original allows up to 1000 characters.)',
  teaching: {
    statement: 'A postfix expression writes each operator after its two operands. Rewrite it in prefix form, where each operator comes before its two operands. Neither form uses brackets.',
    inputFormat: 'One valid postfix expression of 1 to 15 characters: single letters a–z and the operators + - * /.',
    outputFormat: 'The prefix expression as one string with no spaces.',
    intuition: 'Read from the left, each operator finds its two operands finished on a stack (right on top, left below). Join them as "op left right" and push the result.',
    bruteForce: 'Repeatedly take the first operator (its two neighbours to the left are plain operands), replace the three pieces with "op left right", and stop when one piece is left: O(n²).',
    optimal: 'Scan left to right with a stack: push letters; on an operator pop right then left and push op + left + right. O(n) steps.',
    edgeCases: ['A single letter such as "q": the answer is "q".', 'Order-sensitive operators: "xy-" must become "-xy", never "-yx".', 'Operands keep their left-to-right order; only the operators move.'],
    mistakes: ['Treating the first pop as the left operand, which swaps operands of - and /.', 'Simply reversing the string, which also reverses the operands and is wrong.', 'Forgetting that the joined piece is one operand for the next operator.'],
    hints: ['When you reach an operator in postfix, are its operands finished?', 'In the joined piece, where does the operator go?'],
    interview: 'Show that it is the same stack pass as postfix to infix with a different join, and connect the three notations to tree traversals.',
  },
  examples: [
    { name: 'Two groups', raw: { s: 'ij+kl-*' }, why: 'Two finished groups wait on the stack until "*" joins them.' },
    { name: 'Group on the right', raw: { s: 'xyz/-' }, why: 'Order matters for "-" and "/": x stays the left operand.' },
    { name: 'Single letter', raw: { s: 'q' }, why: 'The smallest input: no operator at all.' },
  ],
});
