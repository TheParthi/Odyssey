import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const header = solveNote(
  'returns a and b packed together as one pair, a in the first slot and b in the second',
  'a and b, the two whole numbers to pack',
  'A plain function: two values go in and one pair comes out, so nothing needs a class.',
  'Returning two values from one function: a point (x, y), a range (lo, hi), a key with its value.',
);

function slotText(x: unknown): string {
  return typeof x === 'number' ? S(x) : '';
}

/** The two inputs, then the pair's two slots as they fill in. */
function picture(v: Vars, input: In): Viz {
  const p = v['pair'];
  let first: unknown;
  let second: unknown;
  if (Array.isArray(p)) {
    first = p[0];
    second = p[1];
  } else if (p !== null && typeof p === 'object') {
    first = (p as Record<string, unknown>)['first'];
    second = (p as Record<string, unknown>)['second'];
  }
  const rows = [[S(input.a)], [S(input.b)], [slotText(first)], [slotText(second)]];
  return gridViz(rows, {
    rowLabels: ['a', 'b', 'pair.first', 'pair.second'],
    colLabels: ['value'],
    tones: rows.map((r, k) => [k < 2 ? ('plain' as const) : r[0] === '' ? ('muted' as const) : ('on' as const)]),
    depsLabel: 'a and b are the inputs; the last two rows are the pair being built',
  });
}

export const pairValues = problem<In, number[]>({
  id: 'pair-values',
  title: 'Pair Values',
  source: restCredit(1258, 'Pair Values', [tufPage('stl-data-structure-cpp-1', 'Pair Values')]),
  family: 'array',
  catalogueIds: ['t1258'],
  fields: [
    { name: 'a', label: 'a (first value)', hint: 'A whole number from -100 to 100.' },
    { name: 'b', label: 'b (second value)', hint: 'A whole number from -100 to 100.' },
  ],
  limits: 'a and b are whole numbers from -100 to 100, as in the original. The pair is shown as "first second" on one line.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', -100, 100);
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    const out: number[] = [];
    out.unshift(b);
    out.unshift(a);
    return out;
  },
  format: (o) => `${S(o[0])} ${S(o[1])}`,
  pic: picture,
  brute: {
    name: 'Fill a record field by field, then hand it back',
    idea: 'Build the pair the long way, like a hand-written struct: start with an empty record, store a in a field named first, store b in a field named second, and finally hand both fields back in order. Every slot is written by its own statement, so nothing is hidden.',
    watch: ['pair'],
    listing: `function solve({ a, b }) {
  const pair = {};
  pair.first = a;
  pair.second = b;
  return [pair.first, pair.second];
}`,
    notes: [
      header,
      N(2, 'Creates an empty record that will hold the two values.', 'A pair is a small record with exactly two named slots, and it starts empty here.', 'An object literal with no fields; the fields are added on the next lines.', 'Filling the slots one by one shows that a pair is nothing more than two stored values.', 'Hand-rolled structs in languages without a ready-made pair type.'),
      N(3, 'Stores a in the slot named first.', 'The problem fixes the order: a must come out in the first position.', 'An assignment to the field first; the record now has one slot filled.', 'Naming the slot first, as std::pair does, keeps the order impossible to mix up.', 'Writing a field of a record or struct.'),
      N(4, 'Stores b in the slot named second.', 'b belongs in the second position of the pair.', 'An assignment to the field second; the record is now complete.', 'Swapping these two lines would not matter, but swapping the names would.', 'Finishing a record before returning it.'),
      N(5, 'Returns the two slots in order, first then second.', 'The caller expects the pair as two values with a before b.', 'Reads pair.first and pair.second and puts them in a two-item array.', 'Returning the record itself would also work; the array matches the printed order.', 'Turning a named record into a positional tuple.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two field writes and one two-item array, whatever the values of a and b are.' },
  },
  optimal: {
    name: 'Build the pair in one step',
    idea: 'A pair is just two values in a fixed order, so create it in one statement with a in slot 0 and b in slot 1, the way make_pair or brace initialisation does in C++. Same constant cost as the record version, with less to read and nothing to forget.',
    watch: ['pair'],
    listing: `function solve({ a, b }) {
  const pair = [a, b];
  return pair;
}`,
    notes: [
      header,
      N(2, 'Creates the pair with a first and b second in one statement.', 'Both values are known already, so the pair can be built whole instead of slot by slot.', 'An array literal: position 0 holds a and position 1 holds b.', 'In C++ this is return {a, b}; or make_pair(a, b), with no empty pair first.', 'Any time a function must hand back two values at once.'),
      N(3, 'Returns the finished pair.', 'The caller reads pair[0] as a and pair[1] as b.', 'The same two-item array built on the line above is handed back unchanged.', 'Returning a copy is unnecessary because nobody else holds this array.', 'Returning a small tuple from a helper.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One two-item array is created and returned, whatever the values of a and b are.' },
  },
  teaching: {
    statement: 'You are given two whole numbers a and b. Pack them into one pair so that the first value of the pair is a and the second value is b, and return that pair. No arithmetic is done: the task is only about storing two values together in the right order.',
    inputFormat: 'a and b: two whole numbers, each from -100 to 100.',
    outputFormat: 'The pair on one line: its first value, a space, then its second value.',
    intuition: 'A pair is the smallest possible record: two slots with a fixed order. The only thing that can go wrong is the order, so the solution just has to put a in the first slot and b in the second.',
    bruteForce: 'Start from an empty record, assign a to a field called first and b to a field called second, then return both fields in order. Correct, but it spells out what a single constructor call already does.',
    optimal: 'Create the pair directly from the two values in one statement (an array [a, b] here, make_pair(a, b) or {a, b} in C++). Constant time and space.',
    edgeCases: ['Negative values such as a = -7, b = -100 are stored exactly as given.', 'Equal values such as a = b = 4 still make a pair of two separate slots.', 'Zero in either slot is a real value, not an empty one.'],
    mistakes: ['Swapping the order and returning (b, a).', 'Printing the pair with extra brackets or commas when the checker expects only the two numbers.', 'Assuming the values are positive and using 0 or -1 as a placeholder for "not set".'],
    hints: ['Which slot of the pair must hold a?', 'Does the language already have a type that holds exactly two values?', 'Can the pair be built in one statement instead of three?'],
    interview: 'Mention std::pair (and std::tuple for more values), how first and second are accessed, and that pairs compare lexicographically, which is why sorting a vector of pairs sorts by first and then by second.',
  },
  examples: [
    { name: 'Two positive values', raw: { a: '5', b: '12' }, why: 'The basic case: 5 goes in the first slot and 12 in the second.' },
    { name: 'Negative values', raw: { a: '-30', b: '-100' }, why: 'The edge case from the limits: negative numbers, including the lowest allowed value, are stored as they are.' },
    { name: 'Mixed with zero', raw: { a: '0', b: '77' }, why: 'Zero is a real value in the first slot, and the order still decides where each value goes.' },
  ],
  generate(rand) {
    const pick = (): number => (rand() < 0.15 ? (rand() < 0.5 ? -100 : 100) : randInt(rand, -100, 100));
    return { a: S(pick()), b: S(pick()) };
  },
});
