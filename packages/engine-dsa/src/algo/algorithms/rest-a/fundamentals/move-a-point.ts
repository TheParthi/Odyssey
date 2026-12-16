import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly px: number;
  readonly py: number;
  readonly changeX: number;
  readonly changeY: number;
}

const LIMIT = 1_000_000_000;

const header = solveNote(
  'shifts the point (px, py) by changeX and changeY and returns where it ends up',
  'px and py, the starting point, and changeX and changeY, the shift',
  'The point is modelled as an object, because objects are passed by reference in JavaScript, like Point& in C++.',
  'Moving things on a grid or screen: game sprites, cursors, robots, map markers.',
);

function cellText(x: unknown): string {
  if (typeof x === 'number') return S(x);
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
    depsLabel: 'each row is one variable; p and q name the same point inside the helper',
  });
}

function field(raw: Readonly<Record<string, string>>, name: string): Parsed<number> {
  return intValue(raw[name], name, -LIMIT, LIMIT);
}

export const moveAPoint = problem<In, number[]>({
  id: 'move-a-point',
  title: 'Move a Point',
  source: restCredit(1447, 'Move a Point', [tufPage('move-a-point', 'Move a Point')]),
  family: 'math',
  catalogueIds: ['t1447'],
  fields: [
    { name: 'px', label: 'p.x (start x)', hint: 'A whole number from -1,000,000,000 to 1,000,000,000.' },
    { name: 'py', label: 'p.y (start y)', hint: 'A whole number from -1,000,000,000 to 1,000,000,000.' },
    { name: 'changeX', label: 'changeX', hint: 'How far to move along x: -1,000,000,000 to 1,000,000,000.' },
    { name: 'changeY', label: 'changeY', hint: 'How far to move along y: -1,000,000,000 to 1,000,000,000.' },
  ],
  limits: 'p.x, p.y, changeX and changeY are whole numbers from -10^9 to 10^9, as in the original (a C++ exercise where movePoint takes Point& and returns nothing). Results can reach ±2·10^9.',
  parse(raw): Parsed<In> {
    const a = field(raw, 'px');
    if (!a.ok) return a;
    const b = field(raw, 'py');
    if (!b.ok) return b;
    const c = field(raw, 'changeX');
    if (!c.ok) return c;
    const d = field(raw, 'changeY');
    if (!d.ok) return d;
    return { ok: true, input: { px: a.input, py: b.input, changeX: c.input, changeY: d.input } };
  },
  oracle({ px, py, changeX, changeY }) {
    return [px + changeX, py + changeY];
  },
  format: (o) => `[${o.map((n) => S(n)).join(', ')}]`,
  pic(v) {
    return boxes(v, ['p', 'q', 'dx', 'dy']);
  },
  brute: {
    name: 'Return a moved copy and write it back',
    idea: 'Without a reference, a helper only sees a copy of the point. It can build and return a new, moved point, and the caller then copies its fields back into p. The result is right, but the caller does half the job and an extra point is made on every move.',
    watch: ['p', 'q', 'dx', 'dy', 'result'],
    pic(v) {
      return boxes(v, ['p', 'q', 'dx', 'dy', 'result']);
    },
    listing: `function solve({ px, py, changeX, changeY }) {
  const p = { x: px, y: py };
  function moved(q, dx, dy) {
    return { x: q.x + dx, y: q.y + dy };
  }
  const result = moved(p, changeX, changeY);
  p.x = result.x;
  p.y = result.y;
  return [p.x, p.y];
}`,
    notes: [
      header,
      N(2, 'Builds the starting point p from px and py.', 'The driver hands the function a point, not two loose numbers.', 'An object literal with fields x and y.', 'A two-cell array would work but loses the field names.', 'Setting up the object a function will work on.'),
      N(3, 'Enters moved with the point q and the shift dx, dy.', 'This helper is written as if q were only a copy it must not change.', 'q, dx and dy receive p, changeX and changeY.', 'A by-value helper reports its answer by returning it.', 'Pure functions that compute a new value instead of editing one.'),
      N(4, 'Returns a new point shifted by dx and dy.', 'Each coordinate moves by its own amount; signs handle left and down.', 'A fresh object literal holding q.x + dx and q.y + dy.', 'Editing q here would make the helper the optimal version.', 'Producing a changed copy rather than changing the original.'),
      N(6, 'Calls moved and keeps the new point in result.', 'The moved coordinates exist only in what the helper returned.', 'p, changeX and changeY go in; a new object comes out.', 'Ignoring the return value would leave p where it was: the classic bug.', 'Collecting the result of a by-value helper.'),
      N(7, 'Copies the new x back into p.', 'The task is to update p itself, so the caller has to write it.', 'p.x now holds result.x.', 'Replacing p with result would not update the caller\'s point in C++.', 'Writing a computed value back into the original object.'),
      N(8, 'Copies the new y back into p.', 'p must hold both moved coordinates, not just x.', 'p.y now holds result.y.', 'Forgetting this line leaves a half-moved point.', 'Finishing a write-back of a returned copy.'),
      N(9, 'Returns the point\'s coordinates after the move.', 'The output shows where p ended up, x first.', 'Reads the two fields of p into an array.', 'In C++ the function is void and the driver prints p itself.', 'Checking the state of an object after a change.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two additions, one extra point object and two field copies, whatever the values are.' },
  },
  optimal: {
    name: 'Change the caller\'s point in place through a reference',
    idea: 'Pass the point itself, not a copy: movePoint(Point& p, int changeX, int changeY) adds changeX to p.x and changeY to p.y. Because the parameter is the caller\'s point, nothing has to be returned or copied back.',
    watch: ['p', 'q', 'dx', 'dy'],
    listing: `function solve({ px, py, changeX, changeY }) {
  const p = { x: px, y: py };
  function movePoint(q, dx, dy) {
    q.x += dx;
    q.y += dy;
  }
  movePoint(p, changeX, changeY);
  return [p.x, p.y];
}`,
    notes: [
      header,
      N(2, 'Builds the starting point p from px and py.', 'This object is what the driver passes by reference.', 'An object literal with fields x and y.', 'Objects are shared, not copied, when passed to a function in JavaScript.', 'Setting up the object a function will change.'),
      N(3, 'Enters movePoint with q, which is the very same object as p.', 'Like Point& in C++, q is another name for the caller\'s point.', 'q, dx and dy receive p, changeX and changeY.', 'Returning nothing is the asked shape: the effect is on the argument.', 'Helpers whose job is to update their argument.'),
      N(4, 'Adds dx to the point\'s x field.', 'Moving along x means adding the shift, which may be negative.', 'The += writes into the shared object, so p.x changes too.', 'Assigning q = a new object would not change the caller at all.', 'Updating a field through a reference.'),
      N(5, 'Adds dy to the point\'s y field.', 'The y coordinate moves by its own, independent amount.', 'Another += on the shared object; p.y changes too.', 'Using dx here by mistake would move the point diagonally wrong.', 'Updating a field through a reference.'),
      N(7, 'Calls movePoint with p and the two shifts.', 'After this call p has moved; nothing is returned or copied.', 'p is passed as a reference, so the helper edits it directly.', 'Compared with the brute force there is no result object to copy back.', 'Calling a function for its effect on an argument.'),
      N(8, 'Returns the point\'s coordinates after the move.', 'The output shows where p ended up, x first.', 'Reads the two fields of the updated p.', 'In C++ the driver reads p after the void call returns.', 'Checking a side effect from the caller\'s side.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two additions on the existing point, no new objects, independent of the values.' },
  },
  teaching: {
    statement: 'A point p has whole-number coordinates x and y. Write movePoint, which receives the point by reference together with two whole numbers changeX and changeY, adds changeX to the point\'s x and changeY to its y, and returns nothing: the caller\'s own point must have moved when the call ends.',
    inputFormat: 'px and py: the starting coordinates, each from -10^9 to 10^9. changeX and changeY: the shift along each axis, each from -10^9 to 10^9.',
    outputFormat: 'The point after the move, as [x, y].',
    intuition: 'Moving a point is two additions. The real lesson is where they happen: on a reference to the caller\'s point, so the change is visible after the function returns without handing anything back.',
    bruteForce: 'A by-value helper returns a new moved point and the caller copies its fields back. Correct, but it makes an extra point and splits the work between two places.',
    optimal: 'movePoint(Point& p, int changeX, int changeY) { p.x += changeX; p.y += changeY; } changes the caller\'s point in O(1) time and space.',
    edgeCases: ['Negative shifts move the point left or down.', 'A shift of 0 on both axes leaves the point where it was.', 'Coordinates and shifts can all be negative at once.', 'Sums reach ±2·10^9, which still fits a signed 32-bit int (limit about 2.147·10^9).'],
    mistakes: ['Taking Point by value in C++ (no &): the function moves its own copy and the caller sees nothing.', 'Adding changeX to y or changeY to x.', 'Returning a new point while the signature returns void, so the result is thrown away.'],
    hints: ['If the parameter is a copy, can changing it move the caller\'s point?', 'Which symbol in a C++ parameter list makes it another name for the caller\'s variable?'],
    interview: 'Explain pass by value versus by reference for structs, and why a reference also avoids copying large objects; mention const Point& for read-only access. Note that ±10^9 plus ±10^9 stays inside int range here, but one more addition could overflow, so long long is the safe habit.',
  },
  examples: [
    { name: 'Mixed shift', raw: { px: '2', py: '9', changeX: '3', changeY: '-4' }, why: 'One positive and one negative shift: the point goes from (2, 9) to (5, 5).' },
    { name: 'All negative', raw: { px: '-6', py: '-1', changeX: '-7', changeY: '-2' }, why: 'The edge case where every value is negative: the point ends at (-13, -3).' },
    { name: 'No movement', raw: { px: '4', py: '-4', changeX: '0', changeY: '0' }, why: 'A zero shift on both axes leaves the point unchanged.' },
    { name: 'Largest values', raw: { px: '1000000000', py: '-1000000000', changeX: '1000000000', changeY: '-1000000000' }, why: 'The extremes add up to 2,000,000,000 and -2,000,000,000, still inside a 32-bit int.' },
  ],
  generate(rand) {
    const pick = (): number => (rand() < 0.15 ? 0 : rand() < 0.6 ? randInt(rand, -20, 20) : randInt(rand, -LIMIT, LIMIT));
    return { px: S(pick()), py: S(pick()), changeX: S(pick()), changeY: S(pick()) };
  },
});
