import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly x: number;
  readonly y: number;
}

const LIMIT = 1_000_000_000;

const header = solveNote(
  'builds a point from the two coordinates and returns its x and y fields',
  'x and y, the two coordinates',
  'A function that takes the coordinates and hands back a finished point is the usual "factory" shape.',
  'Any time two values that belong together are passed around as one: points, sizes, ranges.',
);

function cellText(x: unknown): string {
  if (typeof x === 'number') return S(x);
  if (Array.isArray(x)) return `[${x.map((y) => S(y)).join(', ')}]`;
  if (x !== null && typeof x === 'object') return Object.entries(x as Record<string, unknown>).map(([k, y]) => `${k}: ${S(y)}`).join(', ');
  return '';
}

/** The named variables as labelled rows. */
function boxes(v: Vars, names: ReadonlyArray<string>): Viz {
  const cells = names.map((n) => [cellText(v[n])]);
  return gridViz(cells, {
    rowLabels: [...names],
    colLabels: ['holds'],
    tones: cells.map((r) => [r[0] === '' ? ('muted' as const) : ('on' as const)]),
    depsLabel: 'each row is one variable or field; an empty row has no value yet',
  });
}

export const createAPoint = problem<In, number[]>({
  id: 'create-a-point',
  title: 'Create A Point',
  source: restCredit(1444, 'Create A Point', [tufPage('create-a-point', 'Create A Point')]),
  family: 'math',
  catalogueIds: ['t1444'],
  fields: [
    { name: 'x', label: 'x', hint: 'A whole number from -1,000,000,000 to 1,000,000,000.' },
    { name: 'y', label: 'y', hint: 'A whole number from -1,000,000,000 to 1,000,000,000.' },
  ],
  limits: 'x and y are whole numbers from -10^9 to 10^9, the same range as the original (a C++ exercise on a Point struct with int fields x and y).',
  parse(raw): Parsed<In> {
    const a = intValue(raw['x'], 'x', -LIMIT, LIMIT);
    if (!a.ok) return a;
    const b = intValue(raw['y'], 'y', -LIMIT, LIMIT);
    if (!b.ok) return b;
    return { ok: true, input: { x: a.input, y: b.input } };
  },
  oracle({ x, y }) {
    const fields: Record<string, number> = JSON.parse(JSON.stringify({ x, y })) as Record<string, number>;
    return [fields['x'] ?? 0, fields['y'] ?? 0];
  },
  format: (o) => `[${o.map((n) => S(n)).join(', ')}]`,
  pic(v) {
    return boxes(v, ['px', 'py', 'this.x', 'this.y', 'p']);
  },
  brute: {
    name: 'Two numbered slots instead of named fields',
    idea: 'Keep the point as a two-cell array and remember that slot 0 means x and slot 1 means y. It produces the right numbers, but nothing in the code says which slot is which, so swapping them is an easy and silent mistake. The cost is the same O(1) as the struct; what is worse is clarity.',
    watch: ['pair'],
    pic(v) {
      return boxes(v, ['pair']);
    },
    listing: `function solve({ x, y }) {
  const pair = [0, 0];
  pair[0] = x;
  pair[1] = y;
  return pair;
}`,
    notes: [
      header,
      N(2, 'Makes a two-cell array to stand in for the point.', 'Both coordinates need a home before they can be stored.', 'The cells start at 0 and are filled on the next two lines.', 'An array works, but its slots have numbers, not names like x and y.', 'Grouping a fixed number of values without defining a type.'),
      N(3, 'Stores x in slot 0.', 'By convention slot 0 holds the x coordinate.', 'A plain index write; the sign of x is kept as it is.', 'Only the programmer remembers that 0 means x; the code does not say so.', 'Filling a positional record.'),
      N(4, 'Stores y in slot 1.', 'By convention slot 1 holds the y coordinate.', 'A plain index write; negative values are stored unchanged.', 'Writing pair[0] here by mistake would overwrite x and still run.', 'Filling a positional record.'),
      N(5, 'Returns the pair as the point.', 'The caller gets both coordinates together, x first.', 'The array itself is the answer.', 'A named-field struct says what each value means; this does not.', 'Handing back a small group of values.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two writes into a two-cell array, whatever the coordinate values are.' },
  },
  optimal: {
    name: 'A Point type with named fields x and y',
    idea: 'Define a Point type whose constructor takes the two coordinates and stores them in fields called x and y. Creating the point is then one line, and every later use reads p.x and p.y by name, so the order can never be confused. In C++ this is struct Point { int x; int y; } built as Point{x, y}.',
    watch: ['px', 'py', 'this.x', 'this.y', 'p'],
    listing: `function solve({ x, y }) {
  class Point {
    constructor(px, py) {
      this.x = px;
      this.y = py;
    }
  }
  const p = new Point(x, y);
  return [p.x, p.y];
}`,
    notes: [
      header,
      N(2, 'Declares the Point type.', 'A named type says what the two numbers mean together.', 'A class with only a constructor plays the role of a C++ struct here.', 'A plain object literal { x, y } would also work without declaring a type.', 'Defining a small record type for related values.'),
      N(3, 'Enters the constructor with the two coordinates px and py.', 'Every new Point is filled in one place, so none is left half-built.', 'new Point(x, y) passes the caller\'s x and y as px and py.', 'In C++ aggregate initialisation Point{x, y} does the same job.', 'Making sure each object starts complete.'),
      N(4, 'Stores px in the x field of the new point.', 'The x coordinate must end up in the field named x.', 'this is the point being built; the value keeps its sign.', 'Naming the field avoids the slot-number guessing of the array version.', 'Setting a field from a constructor argument.'),
      N(5, 'Stores py in the y field of the new point.', 'The y coordinate must end up in the field named y.', 'Another field write on the same new object.', 'Swapping px and py here is the one mistake the task warns against.', 'Setting a field from a constructor argument.'),
      N(8, 'Creates the point p from x and y.', 'This is the whole task: one point holding the two coordinates.', 'new runs the constructor and gives back the filled object.', 'A factory function createPoint(x, y) returning the object is the same idea.', 'Building an object in one expression.'),
      N(9, 'Returns the two fields, x first.', 'The output shows the point as its x and y values in order.', 'Reading p.x and p.y by name cannot mix them up.', 'Returning p itself would also do; the array just makes the shape plain.', 'Reporting an object\'s fields.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One object with two fields is created and read, independent of the coordinate values.' },
  },
  teaching: {
    statement: 'Two whole numbers x and y are the coordinates of a point on a grid. Make a Point value with two named fields, x and y, put each coordinate into the field of the same name, and return it. Do not swap them and do not change their signs.',
    inputFormat: 'x: a whole number from -10^9 to 10^9. y: a whole number from -10^9 to 10^9.',
    outputFormat: 'The point as [x, y]: the value of its x field, then its y field.',
    intuition: 'Two numbers that always travel together deserve a type of their own. Giving the fields names means the code says which number is which, instead of relying on memory.',
    bruteForce: 'Use an array of two slots and remember that slot 0 is x and slot 1 is y. Same cost, but the meaning lives only in the programmer\'s head.',
    optimal: 'Declare Point with fields x and y (a struct in C++, a class here) and build it with both values at once: O(1) time and space.',
    edgeCases: ['Negative coordinates are stored as they are, sign included.', 'x equal to y: the point still has two separate fields.', 'The extreme values -10^9 and 10^9 fit in a 32-bit int.', 'The origin (0, 0) is a valid point.'],
    mistakes: ['Putting y into the x field (or the reverse), which still compiles and runs.', 'Declaring the struct but returning before both fields are set, leaving garbage in one of them.', 'Using a type too small for 10^9, such as a 16-bit short.'],
    hints: ['What do the two numbers have in common that a type could express?', 'How do you make sure a new point always has both fields set?'],
    interview: 'Compare struct and class in C++ (the only difference is default access), and mention that aggregate initialisation Point{x, y} or a constructor prevents half-initialised objects. std::pair would also hold two ints but loses the names x and y.',
  },
  examples: [
    { name: 'Positive coordinates', raw: { x: '6', y: '2' }, why: 'The basic case: 6 goes into the x field and 2 into the y field.' },
    { name: 'Negative values', raw: { x: '-8', y: '-15' }, why: 'The edge case from the limits: negative coordinates are stored with their signs.' },
    { name: 'Range ends', raw: { x: '1000000000', y: '-1000000000' }, why: 'The largest and smallest allowed values, which still fit a 32-bit int.' },
  ],
  generate(rand) {
    const pick = (): number => (rand() < 0.5 ? randInt(rand, -20, 20) : randInt(rand, -LIMIT, LIMIT));
    return { x: S(pick()), y: S(pick()) };
  },
});
