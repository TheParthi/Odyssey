import type { Parsed, Viz } from '../../../types.js';
import { randInt } from '../../../inputs.js';
import { textViz } from '../../basics/kit.js';
import { N, err, problem, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly expr: string;
}

const header = solveNote(
  'returns expr rewritten with every bracket removed and each letter carrying the sign it really has',
  'expr',
  'A plain function is enough; the text and a little state are all that is needed.',
  'Simplifying formulas before comparing them, or flattening nested signed sums in a calculator.',
);

const MAX = 30;

/** Why the text is not a valid bracketed sum of letters, or null when it is. */
function shapeError(s: string): string | null {
  let pos = 0;
  function term(): string | null {
    const c = s[pos];
    if (c === undefined) return 'The expression ends where a letter or "(" was expected.';
    if (/^[a-z]$/.test(c)) {
      pos++;
      return null;
    }
    if (c === '(') {
      pos++;
      const inner = sum();
      if (inner !== null) return inner;
      if (s[pos] !== ')') return `Position ${String(pos + 1)}: a ")" was expected here.`;
      pos++;
      return null;
    }
    return `Position ${String(pos + 1)}: "${c}" cannot start a term; a letter or "(" was expected.`;
  }
  function sum(): string | null {
    const first = term();
    if (first !== null) return first;
    while (s[pos] === '+' || s[pos] === '-') {
      pos++;
      const next = term();
      if (next !== null) return next;
    }
    return null;
  }
  const e = sum();
  if (e !== null) return e;
  if (pos < s.length) return `Position ${String(pos + 1)}: "${s[pos] ?? ''}" is not expected here (brackets must balance).`;
  return null;
}

/** For every letter's index, the sign it carries once brackets are gone (independent of the listings). */
function letterSigns(s: string): Map<number, string> {
  const out = new Map<number, string>();
  let pos = 0;
  function term(neg: boolean): void {
    if (s[pos] === '(') {
      pos++;
      seq(neg);
      pos++;
    } else {
      out.set(pos, neg ? '-' : '+');
      pos++;
    }
  }
  function seq(neg: boolean): void {
    term(neg);
    while (s[pos] === '+' || s[pos] === '-') {
      const minus = s[pos] === '-';
      pos++;
      term(neg !== minus);
    }
  }
  seq(false);
  return out;
}

function randExpr(rand: () => number, depth: number): string {
  const parts = randInt(rand, 1, 3);
  let s = '';
  for (let k = 0; k < parts; k++) {
    if (k > 0) s += rand() < 0.5 ? '+' : '-';
    s += depth > 0 && rand() < 0.4 ? `(${randExpr(rand, depth - 1)})` : 'abcdexyz'[randInt(rand, 0, 7)] ?? 'a';
  }
  return s;
}

export const removeBracketsFromAnAlgebraicExpression = problem<In, string>({
  id: 'remove-brackets-from-an-algebraic-expression',
  title: 'Remove Brackets from an Algebraic Expression',
  source: restCredit(1012, 'Remove Brackets from an Algebraic Expression', [tufPage('remove-brackets-from-an-algebraic-expression', 'Remove Brackets from an Algebraic Expression')]),
  family: 'stack-queue',
  catalogueIds: ['t1012'],
  fields: [{ name: 'expr', label: 'Expression', hint: `Lowercase letters joined by + and -, with balanced brackets, no spaces. 1 to ${String(MAX)} characters, e.g. p-(q+r).` }],
  limits: `1–${String(MAX)} characters: lowercase letters, +, -, ( and ). (The original allows up to 100,000; ${String(MAX)} keeps every step readable.)`,
  parse(raw): Parsed<In> {
    const s = (raw['expr'] ?? '').trim();
    if (s.length === 0) return err('expr', 'Enter an expression such as a-(b+c).');
    if (s.length > MAX) return err('expr', `${String(s.length)} characters is over the limit of ${String(MAX)}.`);
    if (!/^[a-z+\-()]+$/.test(s)) return err('expr', 'Only lowercase letters, +, -, ( and ) are allowed, with no spaces.');
    const why = shapeError(s);
    if (why !== null) return err('expr', why);
    return { ok: true, input: { expr: s } };
  },
  oracle({ expr }) {
    const signs = letterSigns(expr);
    const parts = [...signs].sort((a, b) => a[0] - b[0]).map(([at, sign]) => `${sign}${expr[at] ?? ''}`);
    const joined = parts.join('');
    return joined.startsWith('+') ? joined.slice(1) : joined;
  },
  format: (o) => JSON.stringify(o),
  pic(v, input): Viz {
    const signs = letterSigns(input.expr);
    const at = typeof v['i'] === 'number' ? v['i'] : null;
    const finished = at === null && typeof v['out'] === 'string' && v['out'].length > 0;
    const stack = Array.isArray(v['signs']) ? (v['signs'] as number[]).map((x) => (x === 1 ? '+' : '-')) : [];
    const output = [...input.expr].map((ch, k) => {
      const sign = signs.get(k);
      if (sign === undefined) return '';
      return finished || (at !== null && k < at) ? `${sign}${ch}` : '';
    });
    return { kind: 'stack', tokens: [...input.expr], at, stack, output };
  },
  brute: {
    name: 'Peel the innermost bracket, again and again',
    idea: 'The first ")" in the text and the last "(" before it always enclose an innermost bracket with no other bracket inside. Remove that pair; if a minus stands right before it, flip every sign inside first. Repeat until no bracket is left. Each removal rebuilds the whole text, so deep nesting costs about n² work.',
    watch: ['s', 'close', 'open', 'inner'],
    pic(v, input) {
      const s = typeof v['s'] === 'string' ? v['s'] : input.expr;
      const hot = [v['open'], v['close']].filter((x): x is number => typeof x === 'number' && x >= 0);
      return textViz(
        [
          { label: 'expr', text: input.expr },
          { label: 's', text: s, hot },
        ],
        'the original and the text being peeled',
      );
    },
    listing: `function solve({ expr }) {
  let s = expr;
  let close = s.indexOf(')');
  while (close !== -1) {
    const open = s.lastIndexOf('(', close);
    let inner = s.slice(open + 1, close);
    if (open > 0 && s[open - 1] === '-') {
      inner = inner.replace(/[+-]/g, (op) => (op === '+' ? '-' : '+'));
    }
    s = s.slice(0, open) + inner + s.slice(close + 1);
    close = s.indexOf(')');
  }
  return s;
}`,
    notes: [
      header,
      N(2, 'Copies the expression into s, the text that gets peeled.', 'Each pass replaces s with a version that has one bracket pair fewer.', 'Strings are immutable, so this only names the same text for now.', 'An array of characters could be edited in place but would still shift.', 'A working copy for a repeat-until-clean loop.'),
      N(3, 'Finds close, the position of the first ")" in s.', 'The first closing bracket always belongs to an innermost pair.', 'indexOf returns -1 when no ")" is left.', 'Searching for "(" first would not tell which pair is innermost.', 'Locating the next innermost group in nested text.'),
      N(4, 'Repeats while a closing bracket is still present.', 'Every bracket pair must go; -1 means the text is already flat.', 'close is refreshed at the bottom of each pass.', 'A recursive "peel one, recurse" version costs the same and uses a stack.', 'Loop until a search fails.'),
      N(5, 'Finds open, the last "(" before close.', 'No other bracket can sit between it and close, so the two match.', 'lastIndexOf searches backwards starting at close.', 'Counting depth from the left would also match them, with more code.', 'Matching an innermost pair of brackets.'),
      N(6, 'Cuts out inner, the text strictly between the two brackets.', 'This group holds only letters and signs, since it is innermost.', 'slice from open + 1 up to, not including, close.', 'Editing s directly would mix the flip with the rest of the text.', 'Isolating the part a rewrite applies to.'),
      N(7, 'Checks whether a minus sign stands right before the "(".', 'A minus in front of a bracket negates everything inside it.', 'open > 0 guards the start of the text; then the character before open is read.', 'A plus, another "(" or nothing in front leaves the inside unchanged.', 'Deciding whether a distributed minus applies.'),
      N(8, 'Flips every + to - and every - to + inside the group.', 'Subtracting a whole group is the same as subtracting each term with its sign reversed.', 'replace with a global pattern calls the arrow for each sign and swaps it.', 'Flipping character by character in a loop does the same in more lines.', 'Distributing a minus over a bracket.'),
      N(10, 'Rebuilds s with the group in place of the bracket pair.', 'The brackets are no longer needed once the signs inside are right.', 'The text before open, the group, and the text after close are glued.', 'This copies the whole text per pair: that is the quadratic cost.', 'Removing a pair of delimiters from immutable text.'),
      N(11, 'Finds the first ")" of the shorter text.', 'The loop condition needs to know whether a bracket remains.', 'indexOf from the start again.', 'Remembering the last position would save a little rescanning.', 'Refreshing the loop condition after an edit.'),
      N(13, 'Returns the flattened expression.', 'No bracket remains, and every sign has been corrected on the way out.', 's is the original text when there were no brackets at all.', 'Removing brackets without flipping would change the value.', 'The end of a repeated-rewrite loop.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n/2 bracket pairs, and each removal rescans and copies text of length up to n; one copy is held at a time.' },
  },
  optimal: {
    name: 'One pass with a stack of bracket signs',
    idea: 'Walk the text once. A stack remembers, for each open bracket, whether everything inside it is negated. A letter is written with the sign it was given times the sign on top of the stack. "(" pushes the combined sign, ")" pops it.',
    watch: ['i', 'ch', 'sign', 'signs', 'eff', 'out'],
    listing: `function solve({ expr }) {
  const signs = [1];
  let sign = 1;
  let out = '';
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '+') {
      sign = 1;
    } else if (ch === '-') {
      sign = -1;
    } else if (ch === '(') {
      signs.push(signs[signs.length - 1] * sign);
      sign = 1;
    } else if (ch === ')') {
      signs.pop();
    } else {
      const eff = signs[signs.length - 1] * sign;
      if (out.length > 0) {
        out += eff === 1 ? '+' : '-';
      }
      out += ch;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts signs, the stack of bracket signs, holding 1 for the whole expression.', 'The top of the stack says whether the current bracket level is negated.', 'The outermost level is never negated, so it starts as +1.', 'Counting minus signs per level in an array of booleans works the same way.', 'Any one-pass parse of nested signs.'),
      N(3, 'Starts sign, the sign written just before the next term, at +1.', 'The first term has no operator in front, so it counts as plus.', 'It is replaced every time a + or - is read.', 'Storing the operator character would need converting later.', 'Remembering the most recent operator.'),
      N(4, 'Starts out, the flat expression being built, as empty text.', 'Letters are appended one at a time with their final signs.', 'An empty string literal.', 'Collecting pieces in an array and joining once is equally good.', 'Building the answer while scanning.'),
      N(5, 'Visits each character position i once, left to right.', 'Every sign and bracket affects only what comes after it.', 'i runs from 0 to expr.length - 1.', 'for...of over the string reads the same characters without an index.', 'A single scan with a stack.'),
      N(6, 'Reads the current character, ch.', 'All the branches below decide what to do from this one character.', 'Indexing a string returns a one-character string.', 'charAt(i) does the same.', 'Dispatching on the next token.'),
      N(7, 'Checks whether ch is a plus sign.', 'A plus keeps the next term\'s sign as it is.', 'A strict comparison with "+".', 'A lookup table from character to action would replace the if chain.', 'Reading an operator token.'),
      N(8, 'Sets sign to +1 for the next term.', 'The term after a plus is added.', 'A plain assignment.', 'Multiplying would be wrong: the operator replaces the last one.', 'Recording the most recent operator.'),
      N(9, 'Handles a minus sign.', 'A minus makes the next term, or the next whole bracket, subtracted.', 'Taken only when ch is "-".', 'Merging + and - into one branch needs a conditional inside it.', 'Reading an operator token.'),
      N(10, 'Sets sign to -1 for the next term.', 'The term or bracket after a minus is negated.', 'A plain assignment.', 'Flipping the existing sign would be wrong after a plus.', 'Recording the most recent operator.'),
      N(11, 'Handles an opening bracket.', 'Everything inside inherits the sign written before the bracket.', 'Taken only when ch is "(".', 'Recursing into the bracket is the other natural way to do this.', 'Entering a nested group.'),
      N(12, 'Pushes the bracket\'s combined sign onto signs.', 'Inside, a term is negated exactly when the outer level times this bracket\'s sign is negative.', 'The current top times sign: two minuses make a plus.', 'Pushing only sign would forget the levels outside.', 'Carrying context into a nested level.'),
      N(13, 'Resets sign to +1 for the first term inside the bracket.', 'The first term in a bracket has no operator of its own.', 'A plain assignment.', 'Leaving the old sign would apply the bracket\'s minus twice.', 'Starting a fresh level.'),
      N(14, 'Handles a closing bracket.', 'The bracket\'s sign stops applying after it.', 'Taken only when ch is ")".', 'In a valid expression every ")" has its "(" already on the stack.', 'Leaving a nested group.'),
      N(15, 'Pops the bracket\'s sign off signs.', 'The level outside becomes the current one again.', 'pop removes the top element.', 'Keeping a depth counter instead would lose each level\'s sign.', 'Restoring context after a nested level.'),
      N(17, 'Works out eff, the letter\'s real sign.', 'A letter is negated when its own sign and its bracket level disagree.', 'The top of signs times sign gives +1 or -1.', 'Tracking a boolean "negated" with XOR is equivalent.', 'Combining a local sign with the inherited one.'),
      N(18, 'Checks whether out already holds a letter.', 'The first letter is written without a sign, like the input.', 'out.length > 0 is false only before the first letter.', 'Always writing the sign and stripping a leading + at the end also works.', 'Formatting a joined list without a leading separator.'),
      N(19, 'Writes the letter\'s sign, + or -.', 'Every later letter needs its operator in the flat expression.', 'The conditional operator picks the character from eff.', 'Writing eff as a number would not match the format.', 'Emitting a separator before an item.'),
      N(21, 'Appends the letter itself.', 'Letters keep their order; only brackets disappear.', 'String concatenation with +=.', 'Pushing to an array and joining once avoids repeated concatenation.', 'Copying a token to the output.'),
      N(24, 'Returns the flat expression.', 'Every character has been read, so out is complete.', 'out holds letters and signs, no brackets.', 'Combining equal letters (a-a) is a different task and is not asked.', 'The end of a one-pass parse.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character is handled once with constant work; the stack can hold one entry per open bracket and the output is up to n characters.' },
  },
  teaching: {
    statement: 'You are given a valid expression made of lowercase letters, binary + and - signs, and balanced round brackets. Write the same expression with no brackets at all, so that it still means the same sum. A minus in front of a bracket flips every sign inside it. Do not combine or reorder letters, and add no spaces.',
    inputFormat: 'expr: one string of lowercase letters, +, -, ( and ), with balanced brackets; every sign sits between two terms.',
    outputFormat: 'The bracket-free expression, shown in quotes; letters in their original order, the first one without a sign.',
    intuition: 'A letter\'s final sign is the product of the signs on the way to it: its own operator and the operator in front of every bracket around it. A stack holds that product for each open bracket, so the answer can be written in one pass.',
    bruteForce: 'Repeatedly take the innermost bracket (first ")" and the last "(" before it), flip the signs inside if a minus precedes it, and cut the brackets out: O(n²) because each cut rebuilds the text.',
    optimal: 'Scan once with a stack of bracket signs: "(" pushes top × current sign, ")" pops, a letter is written with top × current sign. O(n) time, O(n) space.',
    edgeCases: ['A single letter, like "a", comes back unchanged.', 'Brackets around everything, like "((a))", simply disappear.', 'Two minuses in a row of nesting cancel: in m-(n-(o)) the letter o ends up with a plus.', 'Repeated letters such as a-(a) stay as they are; no simplifying is asked.'],
    mistakes: ['Flipping only the first sign inside a bracket instead of all of them.', 'Pushing only the current sign onto the stack and forgetting the levels outside.', 'Writing a + in front of the first letter.'],
    hints: ['What decides whether a letter ends up negative: how many minus signs are "above" it?', 'When you meet "(", what single number would you like to remember until the matching ")"?'],
    interview: 'Confirm that only + and - appear and that the input is valid. Explain why the innermost-first rewrite is O(n²), then present the sign stack; mention recursion on "(" as the equivalent alternative.',
  },
  examples: [
    { name: 'Nested minus signs', raw: { expr: 'a-(b-(c+d))' }, why: 'The minus before the outer bracket flips b, and the two minuses above c and d cancel twice: the answer is "a-b+c+d".' },
    { name: 'Plus before brackets', raw: { expr: 'a+((b-c)+d)' }, why: 'Brackets after a plus or another bracket change nothing: "a+b-c+d".' },
    { name: 'Brackets around one letter', raw: { expr: '(((a)))' }, why: 'Only brackets to remove; the stack grows and shrinks around a single letter.' },
    { name: 'No brackets at all', raw: { expr: 'x' }, why: 'The smallest input: the brute force never enters its loop.' },
    { name: 'Repeated letter', raw: { expr: 'p-(p+q)' }, why: 'Letters are not combined: the answer is "p-p-q".' },
  ],
  generate(rand) {
    for (let tries = 0; tries < 30; tries++) {
      const s = randExpr(rand, rand() < 0.3 ? 1 : 3);
      if (s.length <= MAX) return { expr: s };
    }
    return { expr: 'a-(b+c)' };
  },
});
