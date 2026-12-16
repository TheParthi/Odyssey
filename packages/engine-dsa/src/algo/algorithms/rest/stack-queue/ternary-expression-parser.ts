import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly expression: string;
}

const MAX_LEN = 19;
const ATOMS = 'TF0123456789';

const header = solveNote(
  'evaluates a nested ternary expression and returns the single character it reduces to',
  'expression, a string of digits, T, F, ? and :',
  'The whole job is reducing text, so solve takes the string and returns a one-character string.',
  'Evaluating nested conditionals, a small cousin of expression parsing.',
);

/** Index just after the expression that starts at i, or -1 if none starts there. */
function endOf(s: string, i: number): number {
  const c = s[i];
  if (c === undefined) return -1;
  if ((c === 'T' || c === 'F') && s[i + 1] === '?') {
    const j = endOf(s, i + 2);
    if (j < 0 || s[j] !== ':') return -1;
    return endOf(s, j + 1);
  }
  return ATOMS.includes(c) ? i + 1 : -1;
}

function parseExpr(raw: string | undefined): Parsed<In> {
  const s = (raw ?? '').replace(/\s+/g, '');
  if (s.length === 0) return err('expression', 'Enter a ternary expression such as T?4:F?1:2.');
  if (s.length > MAX_LEN) return err('expression', `${S(s.length)} characters is over the limit of ${S(MAX_LEN)}.`);
  if (!/^[0-9TF?:]+$/.test(s)) return err('expression', 'Only digits 0–9, T, F, ? and : are allowed.');
  if (endOf(s, 0) !== s.length) return err('expression', 'This is not a valid ternary expression: every ? needs a T or F just before it and a ":" with a value after each branch.');
  return { ok: true, input: { expression: s } };
}

/** Plain recursive evaluation: value of the expression starting at i, and where it ends. */
function evalAt(s: string, i: number): [string, number] {
  const c = s[i] ?? '';
  if (s[i + 1] !== '?') return [c, i + 1];
  const [yes, j] = evalAt(s, i + 2);
  const [no, k] = evalAt(s, j + 1);
  return [c === 'T' ? yes : no, k];
}

function tokensViz(chars: string, at: number | null, stack: ReadonlyArray<string>, answer: string | null): Viz {
  const output = [...chars].map(() => '');
  if (answer !== null && output.length > 0) output[0] = answer;
  return { kind: 'stack', tokens: [...chars], at: at !== null && at >= 0 && at < chars.length ? at : null, stack: [...stack], output };
}

export const ternaryExpressionParser = problem<In, string>({
  id: 'ternary-expression-parser',
  title: 'Ternary Expression Parser',
  source: restCredit(276, 'Ternary Expression Parser', [
    tufPage('ternary-expression-parser', 'Ternary Expression Parser'),
    doocs(439, 'Ternary Expression Parser'),
    leetcode('ternary-expression-parser', 439, 'Ternary Expression Parser'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0276'],
  fields: [{ name: 'expression', label: 'Expression', hint: `A valid ternary expression of 1 to ${S(MAX_LEN)} characters: one-digit numbers, T, F, ? and :. Example shape: T?4:F?1:2.` }],
  limits: `1–${S(MAX_LEN)} characters; every number is one digit; conditions are T or F; the expression is valid. (The original allows 5 to 10⁴ characters.)`,
  parse: (raw) => parseExpr(raw['expression']),
  oracle: ({ expression }) => evalAt(expression, 0)[0],
  format: (o) => o,
  pic(v, input, line) {
    const stack = Array.isArray(v['stack']) ? (v['stack'] as unknown[]).map((x) => S(x)) : [];
    const i = v['i'];
    return tokensViz(input.expression, typeof i === 'number' ? i : null, stack, line === 15 && stack.length > 0 ? (stack[0] ?? null) : null);
  },
  brute: {
    name: 'Collapse the innermost ternary, again and again',
    idea: 'The last "?" in the string always belongs to the innermost ternary, whose two branches are single characters. Replace those five characters "c?a:b" with a or b, and repeat until one character is left. Each pass rebuilds the string, so the whole thing is quadratic.',
    watch: ['s', 'q', 'pick'],
    pic(v, input, line) {
      const s = typeof v['s'] === 'string' ? v['s'] : input.expression;
      const q = v['q'];
      return tokensViz(s, typeof q === 'number' ? q - 1 : null, [], line === 8 ? s : null);
    },
    listing: `function solve({ expression }) {
  let s = expression;
  while (s.length > 1) {
    const q = s.lastIndexOf('?');
    const pick = s[q - 1] === 'T' ? s[q + 1] : s[q + 3];
    s = s.slice(0, q - 1) + pick + s.slice(q + 4);
  }
  return s;
}`,
    notes: [
      header,
      N(2, 'Copies the expression into s, the text still to be reduced.', 'Each round replaces one small ternary with its result, so the text must change.', 'Strings are immutable; s is reassigned to a new, shorter string each round.', 'Working on an array of characters would avoid some copying but reads worse.', 'Rewriting an expression step by step until it is a value.'),
      N(3, 'Repeats while more than one character is left.', 'A valid expression shrinks by four characters per round and ends as one value.', 'The loop stops when s is a single digit, T or F.', 'Counting the ? marks first and looping that many times works equally well.', 'Reducing until a fixed point.'),
      N(4, 'Finds q, the position of the last "?" in s.', 'Nothing after the last ? can be another ternary, so both its branches are single characters.', 'lastIndexOf scans from the right end.', 'The first ? does not work: its branches may themselves be ternaries.', 'Picking the innermost operation to evaluate first.'),
      N(5, 'Chooses pick: the true branch s[q + 1] if the condition s[q - 1] is T, else the false branch s[q + 3].', 'That is what a ternary means: the condition selects one branch.', 'The pattern around q is always condition ? yes : no, one character each.', 'Checking for F instead is the same; conditions are only ever T or F.', 'Evaluating one ternary whose branches are already values.'),
      N(6, 'Replaces the five characters "c?a:b" in s with pick.', 'The small ternary is now a plain value inside the bigger expression.', 'Keeps the text before the condition and after the false branch, with pick between them.', 'Splicing an array in place would save building new strings each round.', 'Rewriting an expression after evaluating a part of it.'),
      N(8, 'Returns the one character left.', 'All ternaries have been collapsed.', 's is a digit, T or F.', 'Returning s[0] is the same here, since s has length 1.', 'The end of a reduce-until-done loop.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'There are about n/4 rounds, and each round searches and rebuilds a string of up to n characters.' },
  },
  optimal: {
    name: 'Scan right to left with a stack',
    idea: 'Read the expression from the right. Push every character, except when the stack top is "?": then the character just read is a condition, and the stack holds "?", the true value, ":" and the false value on top of each other. Pop those four, keep the chosen value, push it back. One pass, each character pushed and popped at most once.',
    watch: ['i', 'c', 'stack', 'yes', 'no'],
    listing: `function solve({ expression }) {
  const stack = [];
  for (let i = expression.length - 1; i >= 0; i--) {
    const c = expression[i];
    if (stack.length > 0 && stack[stack.length - 1] === '?') {
      stack.pop();
      const yes = stack.pop();
      stack.pop();
      const no = stack.pop();
      stack.push(c === 'T' ? yes : no);
    } else {
      stack.push(c);
    }
  }
  return stack[0];
}`,
    notes: [
      header,
      N(2, 'Starts an empty stack of characters and already-evaluated values.', 'Reading from the right, branches are complete before their condition arrives; the stack holds them until then.', 'A plain array; push and pop work on its end, the top.', 'Recursion from the left works too, but needs the matching ":" for every "?".', 'Evaluating right-associative expressions.'),
      N(3, 'Walks the expression from the last character down to the first, as i.', 'Ternaries group to the right, so the innermost ones finish first when read backwards.', 'i starts at length - 1 and goes down to 0.', 'Scanning left to right would meet conditions before their branches are known.', 'Right-to-left scans for right-associative operators.'),
      N(4, 'Reads the character c at position i.', 'Every character is either pushed or used as a condition.', 'Plain indexing into the string.', 'Splitting the string into an array first only costs memory.', 'Character-by-character parsing.'),
      N(5, 'Checks whether the stack top is "?".', 'If so, c sits just before a "?", which makes it a condition, and both branches below are already single values.', 'Looks at the last element without removing it; the length check guards an empty stack.', 'Checking that c is T or F is not enough: T can also be a branch value.', 'Deciding between "operand" and "operator" during a stack parse.'),
      N(6, 'Pops the "?" off the top.', 'It has done its job of marking c as a condition.', 'pop removes the top of the stack.', 'Leaving it would confuse the next check.', 'Consuming an operator token.'),
      N(7, 'Pops yes, the value of the true branch.', 'Below "?" lies the value chosen when the condition is T.', 'pop returns the character on top.', 'Peeking instead of popping would leave it in the way of the false branch.', 'Collecting operands from a stack.'),
      N(8, 'Pops the ":" between the two branches.', 'It separates yes from no and is no longer needed.', 'pop removes it; its value is not kept.', 'Not pushing ":" at all would also work but makes the shape harder to see.', 'Discarding a separator token.'),
      N(9, 'Pops no, the value of the false branch.', 'It is the value chosen when the condition is F.', 'pop returns the next character down.', 'Reading it by index would break once the stack holds other pending values.', 'Collecting the second operand.'),
      N(10, 'Pushes the chosen branch: yes if c is T, otherwise no.', 'The whole ternary c ? yes : no is now one value that an outer ternary can use as a branch.', 'A JavaScript conditional picks between the two popped values.', 'Pushing the condition too would leave junk in the stack.', 'Replacing a sub-expression by its value on the stack.'),
      N(12, 'Pushes c unchanged.', 'c is a value, a ":" or a "?", and will be used once its condition arrives.', 'push puts it on top of the stack.', 'Skipping ":" here would also work if line 8 were dropped to match.', 'Shifting a token onto the parse stack.'),
      N(15, 'Returns the one value left on the stack.', 'Every ternary has been replaced by its result.', 'A valid expression leaves exactly one character.', 'stack.pop() would return the same character.', 'The end of a stack-based evaluation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each character is pushed once and popped at most once; the stack can hold up to n characters for a deeply nested false branch.' },
  },
  teaching: {
    statement: 'You are given a valid ternary expression built from one-digit numbers, the letters T and F, and the symbols ? and :. Each "c ? a : b" means a when c is T and b when c is F. Ternaries nest and group from the right, so T?1:F?2:3 means T?1:(F?2:3). Return the value the whole expression reduces to, which is one digit, T or F.',
    inputFormat: 'expression: the ternary expression as one string with no spaces.',
    outputFormat: 'The single character the expression evaluates to: a digit, T or F.',
    intuition: 'Ternaries group to the right, so the innermost one is always the last "?" in the text. Reading from the right, a condition arrives only after both of its branches have been fully worked out, which is exactly what a stack gives.',
    bruteForce: 'Repeatedly find the last "?", replace its five characters c?a:b by the chosen value, and rebuild the string: O(n²).',
    optimal: 'Scan right to left with a stack; when the top is "?", the current character is a condition: pop ?, yes, :, no and push the chosen one: O(n) time and space.',
    edgeCases: ['A single value with no ternary at all returns itself (allowed here; the original starts at 5 characters).', 'The answer can be the letter T or F, not only a digit.', 'Nesting inside the true branch (T?T?…) as well as inside the false branch (F?…:T?…).', 'A condition F that skips a whole nested true branch.'],
    mistakes: ['Scanning left to right and evaluating the first ? before its branches are known.', 'Treating every T or F as a condition, although they can also be branch values.', 'Splitting at the first ":" instead of the one that matches the first "?".'],
    hints: ['Which "?" can be evaluated first without knowing anything else?', 'If you read from the right, what do you already have on hand when you meet a condition?'],
    interview: 'Point out that ternaries are right-associative, then give either the stack scan from the right or a recursive descent from the left that finds the matching ":" by counting. Both are O(n). Mention that multi-digit numbers would need tokenising first.',
  },
  examples: [
    { name: 'False skips a nested branch', raw: { expression: 'F?T?1:2:T?8:9' }, why: 'The outer F ignores the whole nested true branch; the answer comes from the false branch, 8.' },
    { name: 'Answer is a letter', raw: { expression: 'T?F:7' }, why: 'The chosen branch is F, so the result is a letter, not a number.' },
    { name: 'Nested true branches', raw: { expression: 'T?T?F?1:2:3:4' }, why: 'Three ternaries open one inside the other on the true side; the innermost F picks 2.' },
    { name: 'Chain of false branches', raw: { expression: 'F?5:F?3:T?9:0' }, why: 'Each F hands over to the next ternary on the right until T picks 9.' },
    { name: 'Just a value', raw: { expression: '6' }, why: 'No ternary at all: both methods return the character unchanged.' },
  ],
  generate(rand) {
    const build = (depth: number): string => {
      const atom = ATOMS[randInt(rand, 0, ATOMS.length - 1)] ?? '0';
      if (depth === 0 || rand() < 0.3) return atom;
      return `${rand() < 0.5 ? 'T' : 'F'}?${build(depth - 1)}:${build(depth - 1)}`;
    };
    for (let tries = 0; tries < 20; tries++) {
      const s = build(randInt(rand, 0, 4));
      if (s.length <= MAX_LEN) return { expression: s };
    }
    return { expression: 'F?3:T?1:2' };
  },
});
