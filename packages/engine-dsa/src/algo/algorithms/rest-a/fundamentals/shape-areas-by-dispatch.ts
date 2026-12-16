import type { Parsed, SourceCredit, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';

type Kind = 'circle' | 'rectangle' | 'square';

interface ShapeIn {
  readonly kind: Kind;
  readonly dims: number[];
}

interface In {
  readonly shapes: ShapeIn[];
}

const TITLE = 'Shape Areas by Dispatch (Odyssey original)';
const MAX_SHAPES = 8;
const MAX_DIM = 10_000;
const ARITY: Readonly<Record<Kind, number>> = { circle: 1, rectangle: 2, square: 1 };

const source: SourceCredit = {
  credit: '"Shape Areas by Dispatch" — an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Run Time Polymorphism)" row (t1068), which has no public statement. Not TakeUForward\'s problem; Odyssey\'s statement, data and code are its own.',
  links: [{ label: 'TakeUForward row: "Practice (Run Time Polymorphism)" (topic only; no statement on the page)', url: 'https://takeuforward.org/practice/dsa/practice-run-time-polymorphism', relation: 'related' }],
  opened: false,
};

/** The area of one shape (the oracle's own formulas, in the same multiplication order as the listings). */
function areaOf({ kind, dims }: ShapeIn): number {
  const a = dims[0] ?? 0;
  if (kind === 'circle') return Math.PI * a * a;
  if (kind === 'rectangle') return a * (dims[1] ?? 0);
  return a * a;
}

const header = solveNote(
  'returns one line per shape with its area to two decimal places, followed by the total area',
  'shapes, each a kind (circle, rectangle or square) and its measurements',
  'Classes are the point here: the loop asks every shape for its area without knowing which kind it is.',
  'Drawing programs, game engines, plug-ins: one loop calling draw() or area() on many kinds of objects.',
);

/** One row per shape: kind, measurements and the area line once it has been written. */
function picture(v: Vars, input: In): Viz {
  const done = Array.isArray(v['lines']) ? (v['lines'] as unknown[]).map(S) : [];
  const rows = input.shapes.map((s, j) => [s.kind, s.dims.map(S).join(' × '), j < done.length && j < input.shapes.length ? (done[j] ?? '').split(' ')[1] ?? '' : '']);
  const k = Math.min(done.length, input.shapes.length);
  return gridViz(rows, {
    rowLabels: input.shapes.map((_, j) => `shape ${S(j)}`),
    colLabels: ['kind', 'measurements', 'area'],
    tones: rows.map((r, j) => [j === k ? 'on' : 'plain', 'plain', r[2] === '' ? 'muted' : 'done']),
    current: k < rows.length ? [k, 0] : null,
    depsLabel: `total so far: ${typeof v['total'] === 'number' ? v['total'].toFixed(2) : '0.00'}`,
  });
}

export const shapeAreasByDispatch = problem<In, string>({
  id: 'shape-areas-by-dispatch',
  title: TITLE,
  source,
  family: 'math',
  catalogueIds: ['t1068'],
  fields: [{ name: 'shapes', label: 'Shapes', hint: `1 to ${S(MAX_SHAPES)} lines: "circle r", "rectangle l w" or "square s", each measurement 1 to ${S(MAX_DIM)}.`, multiline: true }],
  limits: `1–${S(MAX_SHAPES)} shapes; every radius, length and width from 1 to 10,000. The measurement limit 1 ≤ radius, length, width ≤ 10^4 is the one listed on the TakeUForward row's page; the shape count and kinds are Odyssey's own choice.`,
  parse(raw): Parsed<In> {
    const lines = (raw['shapes'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('shapes', 'Enter at least one shape, such as "circle 2".');
    if (lines.length > MAX_SHAPES) return err('shapes', `${S(lines.length)} shapes is over the limit of ${S(MAX_SHAPES)}.`);
    const shapes: ShapeIn[] = [];
    for (const [j, line] of lines.entries()) {
      const parts = line.split(/[\s,]+/);
      const kind = (parts[0] ?? '').toLowerCase();
      if (kind !== 'circle' && kind !== 'rectangle' && kind !== 'square') return err('shapes', `Line ${S(j + 1)} ("${line}") should start with circle, rectangle or square.`);
      const nums = parts.slice(1);
      if (nums.length !== ARITY[kind]) return err('shapes', `Line ${S(j + 1)}: a ${kind} needs ${ARITY[kind] === 1 ? 'one measurement' : 'two measurements (length and width)'}.`);
      if (!nums.every((p) => /^\d+$/.test(p) && Number(p) >= 1 && Number(p) <= MAX_DIM)) return err('shapes', `Line ${S(j + 1)}: every measurement must be a whole number from 1 to ${S(MAX_DIM)}.`);
      shapes.push({ kind, dims: nums.map(Number) });
    }
    return { ok: true, input: { shapes } };
  },
  oracle({ shapes }) {
    let total = 0;
    const out: string[] = [];
    for (const s of shapes) {
      const a = areaOf(s);
      total += a;
      out.push(`${s.kind} ${a.toFixed(2)}`);
    }
    out.push(`total ${total.toFixed(2)}`);
    return out.join('\n');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'A type tag and an if / else-if chain',
    idea: 'Treat every shape as plain data with a kind tag, and decide which formula to use with an if / else-if chain on the tag. It gives the right areas, but the knowledge of every shape sits in this one loop: a new shape means editing it, and code elsewhere that needs areas must repeat the same chain.',
    watch: ['kind', 'area', 'total'],
    listing: `function solve({ shapes }) {
  const lines = [];
  let total = 0;
  for (const { kind, dims } of shapes) {
    let area = 0;
    if (kind === 'circle') {
      area = Math.PI * dims[0] * dims[0];
    } else if (kind === 'rectangle') {
      area = dims[0] * dims[1];
    } else {
      area = dims[0] * dims[0];
    }
    lines.push(kind + ' ' + area.toFixed(2));
    total += area;
  }
  lines.push('total ' + total.toFixed(2));
  return lines.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Starts the list of output lines.', 'Each shape adds one line, then the total adds the last one.', 'An empty array of text lines.', 'Printing straight away is what a console program would do.', 'Collecting output to check it.'),
      N(3, 'Starts the total area at 0.', 'The areas of all shapes are added here.', 'A running sum of unrounded areas.', 'Adding the rounded values would drift by up to a cent per shape.', 'A running total.'),
      N(4, 'Visits the shapes in order.', 'Each shape gets its own line, in input order.', 'Destructuring gives the kind tag and the measurements.', 'An index loop works the same.', 'Processing a list of records.'),
      N(5, 'Starts this shape\'s area at 0.', 'The branch below fills it in.', 'area is declared fresh for every shape.', 'Assigning in every branch without a start value also works.', 'A per-iteration result variable.'),
      N(6, 'Checks whether the shape is a circle.', 'Each kind needs its own formula, so the loop must test the tag.', 'Compares the tag with "circle".', 'A switch on the tag is the same design in different syntax.', 'Manual dispatch on a type tag.'),
      N(7, 'Circle: π times the radius squared.', 'That is the area of a circle.', 'Math.PI * r * r, multiplied left to right.', 'Math.PI * r ** 2 gives the same value to many decimals but may differ in the last bit.', 'One branch of a hand-written dispatch.'),
      N(8, 'Checks whether the shape is a rectangle.', 'The next kind in the chain gets its turn.', 'Reached only when the shape was not a circle.', 'Each new kind adds another link to this chain.', 'Growing an if / else-if chain.'),
      N(9, 'Rectangle: length times width.', 'That is the area of a rectangle.', 'dims[0] * dims[1].', 'The formula lives far from any notion of "rectangle".', 'One branch of a hand-written dispatch.'),
      N(11, 'Square: side times side.', 'The only kind left is the square.', 'dims[0] * dims[0].', 'A mistyped tag would silently land here and be treated as a square.', 'The default branch of a dispatch.'),
      N(13, 'Writes the shape\'s line: its kind and its area to two decimals.', 'Each shape is reported in input order.', 'toFixed(2) rounds to two decimal places as text.', 'Math.round(area * 100) / 100 would drop trailing zeros such as 6.00.', 'Formatting a number for output.'),
      N(14, 'Adds the unrounded area to the total.', 'The total is the sum of the real areas.', 'total grows by area.', 'Summing the printed values would add rounding errors.', 'Accumulating a result.'),
      N(16, 'Writes the total line, rounded to two decimals.', 'The report ends with the combined area.', 'Rounded once, at the end.', 'Rounding each area before adding is a common source of small mismatches.', 'Formatting a summary.'),
      N(17, 'Returns the report, one line per row.', 'Each shape line, then the total.', 'join with a line break.', 'Returning the array would hide the line order in the checker.', 'Turning collected output into text.'),
    ],
    complexity: { time: 'O(k)', space: 'O(k)', reason: 'k shapes, each tested against at most three tags and computed once; the report holds k + 1 lines.' },
  },
  optimal: {
    name: 'One area() method per class, chosen at run time',
    idea: 'Give every kind of shape its own class with an area() method, all sharing a base class Shape whose describe() calls this.area(). The loop builds the right object once and then just calls describe() and area(): which area() runs is decided at run time by the object\'s real class. A Square reuses Rectangle\'s area() by inheritance. Adding a shape means adding a class; the loop never changes.',
    watch: ['kind', 'lines', 'total'],
    listing: `function solve({ shapes }) {
  class Shape {
    constructor(label) {
      this.label = label;
    }
    describe() {
      return this.label + ' ' + this.area().toFixed(2);
    }
  }
  class Circle extends Shape {
    constructor(r) {
      super('circle');
      this.r = r;
    }
    area() {
      return Math.PI * this.r * this.r;
    }
  }
  class Rectangle extends Shape {
    constructor(l, w, label = 'rectangle') {
      super(label);
      this.l = l;
      this.w = w;
    }
    area() {
      return this.l * this.w;
    }
  }
  class Square extends Rectangle {
    constructor(s) {
      super(s, s, 'square');
    }
  }
  const makers = { circle: (d) => new Circle(d[0]), rectangle: (d) => new Rectangle(d[0], d[1]), square: (d) => new Square(d[0]) };
  const lines = [];
  let total = 0;
  for (const { kind, dims } of shapes) {
    const shape = makers[kind](dims);
    lines.push(shape.describe());
    total += shape.area();
  }
  lines.push('total ' + total.toFixed(2));
  return lines.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Declares the base class Shape.', 'It holds what every shape shares: a label and a describe() that works for any shape.', 'Shape has no area() of its own; each subclass must supply one.', 'In C++ area() would be a pure virtual function, virtual double area() const = 0.', 'An abstract base class.'),
      N(3, 'Enters Shape\'s constructor, which every subclass calls through super.', 'The label is common to all shapes, so it is set in one place.', 'Runs once for each shape object built.', 'Each subclass setting its own label would repeat this line.', 'Shared initialisation in a base class.'),
      N(4, 'Stores the shape\'s label.', 'describe() needs it to start the output line.', 'this.label is a field of the object.', 'Reading the class name at run time works but is fragile.', 'Initialising a field.'),
      N(6, 'Enters describe(), shared by every shape.', 'Writing the line is the same for all shapes; only the area differs.', 'Defined once in Shape and inherited by every subclass.', 'Repeating it in each class would duplicate the formatting.', 'A template method in a base class.'),
      N(7, 'Returns the label and the area to two decimals.', 'this.area() runs the area() of the object\'s real class: decided at run time.', 'For a Circle it finds Circle\'s area(); for a Square it finds Rectangle\'s.', 'This one call is runtime polymorphism in action.', 'Calling an overridden method from a base class.'),
      N(10, 'Declares Circle, a kind of Shape.', 'A circle is measured by its radius.', 'extends Shape inherits describe().', 'In C++: class Circle : public Shape.', 'Deriving a concrete class.'),
      N(11, 'Enters Circle\'s constructor with the radius.', 'A new Circle needs its label and its radius.', 'Called by new Circle(r).', 'Validating r > 0 here would protect every caller.', 'A derived-class constructor.'),
      N(12, 'Calls Shape\'s constructor with the label circle.', 'The base part of the object must be set up first.', 'super(...) must run before this is used in a derived constructor.', 'Leaving it out is an error in JavaScript.', 'Chaining to the base constructor.'),
      N(13, 'Stores the radius.', 'Circle\'s area() reads it.', 'this.r is a field of the circle.', 'Storing the diameter would change the formula.', 'Initialising a field.'),
      N(15, 'Enters Circle\'s area().', 'This is the version chosen whenever the object is a Circle.', 'Found on Circle\'s prototype at run time.', 'In C++ marked override so the compiler checks the signature.', 'Implementing a polymorphic method.'),
      N(16, 'Returns π times the radius squared.', 'That is the area of a circle.', 'Math.PI * r * r, multiplied left to right.', 'Math.PI * r ** 2 may differ in the last bit.', 'A method body for one class.'),
      N(19, 'Declares Rectangle, another kind of Shape.', 'A rectangle is measured by length and width.', 'extends Shape inherits describe().', 'In C++: class Rectangle : public Shape.', 'Deriving a concrete class.'),
      N(20, 'Enters Rectangle\'s constructor with length, width and a label.', 'The label defaults to rectangle but lets a subclass such as Square pass its own.', 'label = \'rectangle\' is a default parameter.', 'An overloaded constructor would do this in Java or C++.', 'A constructor with a default argument.'),
      N(21, 'Calls Shape\'s constructor with the label.', 'The base part must be set up first.', 'super(label) runs Shape\'s constructor.', 'Leaving it out is an error in JavaScript.', 'Chaining to the base constructor.'),
      N(22, 'Stores the length.', 'Rectangle\'s area() reads it.', 'this.l is a field.', 'Naming it length reads better but is longer.', 'Initialising a field.'),
      N(23, 'Stores the width.', 'Rectangle\'s area() reads it.', 'this.w is a field.', 'Swapping length and width does not change the area.', 'Initialising a field.'),
      N(25, 'Enters Rectangle\'s area().', 'This version runs for rectangles and, through inheritance, for squares.', 'Found on Rectangle\'s prototype at run time.', 'A Square class could override it, but there is no need.', 'Implementing a polymorphic method.'),
      N(26, 'Returns length times width.', 'That is the area of a rectangle.', 'this.l * this.w.', 'For a square both are the side.', 'A method body for one class.'),
      N(29, 'Declares Square as a special Rectangle.', 'A square is a rectangle with equal sides, so it can reuse Rectangle\'s area().', 'extends Rectangle inherits area() and, through it, describe().', 'Square-as-Rectangle breaks down if rectangles can be resized independently (the Liskov substitution trap).', 'Reusing behaviour by inheritance.'),
      N(30, 'Enters Square\'s constructor with the side.', 'A square needs only one measurement.', 'Called by new Square(s).', 'A factory function returning new Rectangle(s, s) would lose the square label.', 'A derived-class constructor.'),
      N(31, 'Calls Rectangle\'s constructor with the side twice and the label square.', 'Length and width are both the side.', 'super(s, s, \'square\') runs Rectangle\'s constructor.', 'Storing the side in its own field would need its own area().', 'Chaining to a parent constructor.'),
      N(34, 'Builds a table from kind to a function that makes that kind of object.', 'Choosing the class happens once, here, when the object is built.', 'Each entry calls new with the right class and measurements.', 'A switch in a factory function does the same.', 'A factory table.'),
      N(35, 'Starts the list of output lines.', 'Each shape adds one line, then the total adds the last one.', 'An empty array of text lines.', 'Printing straight away is what a console program would do.', 'Collecting output to check it.'),
      N(36, 'Starts the total area at 0.', 'The areas of all shapes are added here.', 'A running sum of unrounded areas.', 'Adding rounded values would drift.', 'A running total.'),
      N(37, 'Visits the shapes in order.', 'Each shape gets its own line, in input order.', 'Destructuring gives the kind and the measurements.', 'An index loop works the same.', 'Processing a list of records.'),
      N(38, 'Builds the right kind of object for this shape.', 'From here on the loop treats every shape the same way.', 'makers[kind](dims) calls the factory for that kind.', 'The brute force tested the kind again for every formula; here it is tested once.', 'Creating an object through a factory.'),
      N(39, 'Asks the shape to describe itself and writes the line.', 'describe() calls this.area(), which runs the right version for this object.', 'The loop does not know which class it is talking to.', 'The brute force needed an if / else-if chain here.', 'Calling methods through a common base.'),
      N(40, 'Adds the shape\'s unrounded area to the total.', 'The total is the sum of the real areas.', 'shape.area() is dispatched at run time just like inside describe().', 'Storing the area from describe() would avoid computing it twice.', 'Accumulating a result.'),
      N(42, 'Writes the total line, rounded to two decimals.', 'The report ends with the combined area.', 'Rounded once, at the end.', 'Rounding each area before adding is a common source of mismatches.', 'Formatting a summary.'),
      N(43, 'Returns the report, one line per row.', 'Each shape line, then the total.', 'join with a line break.', 'Returning the array would hide the line order in the checker.', 'Turning collected output into text.'),
    ],
    complexity: { time: 'O(k)', space: 'O(k)', reason: 'k shapes, each built once and asked for its area through one dispatched call; the report holds k + 1 lines.' },
  },
  teaching: {
    statement: 'This is an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Run Time Polymorphism)" row, which has no public statement; it is not TakeUForward\'s problem. You get a list of shapes: circles (radius), rectangles (length and width) and squares (side). Model each kind as a class with its own area() method behind a common base class, and for each shape in order print its kind and its area rounded to two decimals, choosing the area formula through the object rather than through a check on its kind. End with "total" and the sum of the unrounded areas, rounded to two decimals.',
    inputFormat: 'shapes: 1 to 8 lines, each "circle r", "rectangle l w" or "square s", every measurement a whole number from 1 to 10,000.',
    outputFormat: 'One line per shape, "kind area", then "total sum"; every number with exactly two decimals.',
    intuition: 'The loop only needs to ask "what is your area?". Each object answers with its own class\'s method, picked at run time, so the loop never has to know whether it holds a circle, a rectangle or a square.',
    bruteForce: 'A kind tag and an if / else-if chain choosing the formula: correct, but every new shape means editing the chain.',
    optimal: 'A base class Shape with describe(), subclasses Circle and Rectangle with area(), and Square extending Rectangle; the loop calls shape.describe() and shape.area(). O(k) time, and new shapes are new classes.',
    edgeCases: ['A square is handled by Rectangle\'s area() through inheritance.', 'The largest circle, radius 10,000, has area 314159265.36.', 'Areas are summed before rounding, so the total can differ from the sum of the printed values.', 'Whole-number areas still print two decimals, such as 6.00.'],
    mistakes: ['Testing the kind inside the loop again after building the object, which defeats the polymorphism.', 'Rounding each area before adding, so the total is off by a cent.', 'Forgetting super(...) in a derived constructor.', 'Using Math.round(x * 100) / 100, which prints 6 instead of 6.00.'],
    hints: ['What single question does the loop need to ask every shape?', 'Where should the formula for a circle live?', 'Can a square reuse something a rectangle already has?'],
    interview: 'Explain dynamic dispatch through virtual methods (vtables in C++), abstract base classes and pure virtual functions, override, the open/closed benefit, and the classic caveat that Square inheriting from Rectangle can violate the Liskov substitution principle when sizes are mutable.',
  },
  examples: [
    { name: 'One of each', raw: { shapes: 'circle 1\nrectangle 2 3\nsquare 4' }, why: 'π ≈ 3.14, 6.00 and 16.00, each chosen by the object\'s own area(); total 25.14.' },
    { name: 'The largest circle', raw: { shapes: 'circle 10000' }, why: 'The upper limit: π · 10⁸ ≈ 314159265.36.' },
    { name: 'Rounding happens once', raw: { shapes: 'circle 3\ncircle 3\nsquare 1' }, why: '28.27 twice plus 1.00 prints as 57.55, not 57.54: the total is the rounded sum of the real areas.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.75 ? 4 : MAX_SHAPES);
    const kinds: ReadonlyArray<Kind> = ['circle', 'rectangle', 'square'];
    const lines = Array.from({ length: n }, (): string => {
      const kind = kinds[randInt(rand, 0, kinds.length - 1)] ?? 'circle';
      const dim = (): string => S(rand() < 0.1 ? MAX_DIM : randInt(rand, 1, rand() < 0.8 ? 30 : MAX_DIM));
      return kind === 'rectangle' ? `${kind} ${dim()} ${dim()}` : `${kind} ${dim()}`;
    });
    return { shapes: lines.join('\n') };
  },
});
