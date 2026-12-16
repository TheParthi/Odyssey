import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly length: number;
  readonly width: number;
}

const header = solveNote(
  'returns the area of a length by width rectangle through an abstract Shape that has no area of its own',
  'length and width',
  'An abstract base with no area body and one concrete child is the smallest picture of a pure virtual function.',
  'Interfaces and abstract base classes: the base fixes what must exist, each child decides how it works.',
);

function cellText(x: unknown): string {
  if (typeof x === 'number' || typeof x === 'boolean') return S(x);
  if (x !== null && typeof x === 'object') return 'object';
  return '';
}

/** The inputs and the values the listing has produced so far, one row each. */
function table(v: Vars, input: In, names: ReadonlyArray<string>): Viz {
  const rows = [[S(input.length)], [S(input.width)], ...names.map((n) => [cellText(v[n])])];
  return gridViz(rows, {
    rowLabels: ['length', 'width', ...names],
    colLabels: ['value'],
    tones: rows.map((r, k) => [k < 2 ? ('plain' as const) : r[0] === '' ? ('muted' as const) : ('on' as const)]),
    depsLabel: 'the first two rows are the inputs; the rest fill in as the listing runs',
  });
}

const classNotes = [
  N(2, 'Declares the abstract base class Shape, which never defines area itself.', 'Every shape must have an area, but there is no sensible area for a shape in general.', 'The class body holds only report; area is left for the children to supply.', 'C++ writes virtual int area() = 0; JavaScript has no keyword, so the method is simply absent.', 'Abstract base classes and interfaces that fix a contract without a default.'),
  N(3, 'Enters report, base-class code that needs an area it does not know how to compute.', 'It shows why a pure virtual is useful: the base can rely on area before any child exists.', 'report is found on Shape.prototype, so every shape object has it.', 'Calling shape.area() directly would also work; report shows the base depending on the child.', 'The template-method pattern: a base method calling an abstract step.'),
  N(4, 'Asks this object for its area and hands the value back.', 'this is the actual object, a Rectangle, so its own area answers.', 'Method lookup starts at the object\'s class, not at Shape, which is runtime dispatch.', 'C++ makes the same call through the vtable because area is virtual.', 'Calling a pure virtual from inside the base class.'),
  N(7, 'Declares Rectangle as a concrete child of Shape.', 'Only a child that supplies area is complete enough to create objects from.', 'extends links Rectangle.prototype to Shape.prototype, so report is inherited.', 'In C++ a child that does not implement area() would stay abstract and could not be created.', 'Filling in the missing piece of an abstract base.'),
  N(8, 'Enters the constructor with the rectangle\'s two sides.', 'Each rectangle keeps its own size so area can read it later.', 'new Rectangle(length, width) runs this with the two numbers.', 'Passing the sides into area each time would defeat the point of the object.', 'Initialising an object\'s state when it is created.'),
  N(9, 'Builds the Shape part of the object first.', 'A child constructor must run its parent\'s constructor before it uses this.', 'super() runs Shape\'s default constructor, which does nothing visible.', 'Skipping it throws a ReferenceError as soon as this is touched.', 'Every constructor of a class that uses extends.'),
  N(10, 'Stores the length on the new rectangle.', 'area runs later, after the constructor, and needs the length then.', 'this.length = length creates a field on this object only.', 'A C++ class would declare int length as a data member and set it here.', 'Saving constructor arguments as object state.'),
  N(11, 'Stores the width on the new rectangle.', 'The second side is needed for the area just like the first.', 'this.width = width creates the second field on the same object.', 'Either assignment may come first; both must happen before area runs.', 'Saving constructor arguments as object state.'),
];

const callNotes = (first: number): ReturnType<typeof N>[] => [
  N(first, 'Checks that Shape on its own really has no area method.', 'That missing body is exactly what pure virtual means: declared in spirit, defined only by children.', 'typeof looks up area on Shape.prototype and finds nothing, so missing is true.', 'C++ would refuse to compile new Shape() instead; JavaScript can only show the gap.', 'Inspecting what a base class does and does not provide.'),
  N(first + 1, 'Creates a Rectangle but keeps it in a variable meant for any Shape.', 'This is the C++ Shape* base = new Rectangle(l, w) the task asks to return.', 'The object is a Rectangle; the code after this only relies on what Shape promises.', 'A JavaScript variable has no type, so the name shape plays the role of the base pointer.', 'Holding a concrete object through its abstract type.'),
  N(first + 2, 'Asks the shape for its area through the base-class method report.', 'The base code calls area without knowing the object is a Rectangle.', 'report runs this.area(), and lookup lands on Rectangle\'s area.', 'Calling shape.area() directly gives the same number with one call fewer.', 'Using an object only through its base-class interface.'),
  N(first + 3, 'Returns the area the rectangle reported.', 'That area, read through the abstract handle, is the task\'s answer.', 'result already holds length times width.', 'Returning missing instead would only describe the class, not answer the task.', 'Handing the computed value back to the caller.'),
];

const areaEntry = N(13, 'Enters Rectangle\'s area, the body the abstract Shape left out.', 'Without it, Rectangle would be abstract too and report would have nothing to call.', 'The method sits on Rectangle.prototype and is found before Shape.prototype.', 'In C++ this is int area() override, implementing the pure virtual.', 'Implementing an abstract method in a concrete class.');

export const pureVirtuality = problem<In, number>({
  id: 'pure-virtuality',
  title: 'Pure Virtuality',
  source: restCredit(1264, 'Pure Virtuality', [tufPage('runtime-polymorphism-cpp-3', 'Pure Virtuality')]),
  family: 'math',
  catalogueIds: ['t1264'],
  fields: [
    { name: 'length', label: 'Length', hint: 'A whole number from 1 to 20.' },
    { name: 'width', label: 'Width', hint: 'A whole number from 1 to 20.' },
  ],
  limits: 'length and width are whole numbers from 1 to 20. (The original states no limits; small sides keep the square-by-square count readable.)',
  parse(raw): Parsed<In> {
    const length = intValue(raw['length'], 'length', 1, 20);
    if (!length.ok) return length;
    const width = intValue(raw['width'], 'width', 1, 20);
    if (!width.ok) return width;
    return { ok: true, input: { length: length.input, width: width.input } };
  },
  oracle({ length, width }) {
    const sum = length + width;
    return (sum * sum - length * length - width * width) / 2;
  },
  format: (o) => S(o),
  pic(v, input) {
    return table(v, input, ['missing', 'result']);
  },
  brute: {
    name: 'Implement area by counting every unit square',
    idea: 'Keep the abstract Shape and the concrete Rectangle, but let Rectangle\'s area walk the rectangle row by row and column by column, counting one for every unit square it covers. The count is the area, but it takes length times width steps.',
    watch: ['missing', 'shape', 'result', 'this.length', 'this.width', 'squares', 'row', 'col'],
    pic(v, input) {
      return table(v, input, ['missing', 'row', 'col', 'squares', 'result']);
    },
    listing: `function solve({ length, width }) {
  class Shape {
    report() {
      return this.area();
    }
  }
  class Rectangle extends Shape {
    constructor(length, width) {
      super();
      this.length = length;
      this.width = width;
    }
    area() {
      let squares = 0;
      for (let row = 0; row < this.width; row++) {
        for (let col = 0; col < this.length; col++) {
          squares++;
        }
      }
      return squares;
    }
  }
  const missing = typeof Shape.prototype.area !== 'function';
  const shape = new Rectangle(length, width);
  const result = shape.report();
  return result;
}`,
    notes: [
      header,
      ...classNotes,
      areaEntry,
      N(14, 'Starts the count of unit squares at zero.', 'The area is the number of unit squares, counted one at a time here.', 'squares is local to this call of area.', 'Starting from 1 would make every answer one too big.', 'Setting up a counter before nested loops.'),
      N(15, 'Repeats once for each row of the rectangle, width rows in all.', 'Every row must be visited for every square to be counted.', 'row runs from 0 to width - 1; width is at least 1, so it always runs.', 'Looping over columns outside and rows inside counts the same squares.', 'Walking a grid row by row.'),
      N(16, 'Repeats once for each square along the current row.', 'A row holds length unit squares, and each one is counted.', 'col runs from 0 to length - 1 inside every row.', 'Adding this.length per row would skip this loop, as the next step up would.', 'The inner loop of a full grid walk.'),
      N(17, 'Counts one more unit square.', 'Each pass of the inner loop stands on exactly one square of the rectangle.', 'squares++ adds 1 to the count.', 'The total equals length times width, reached the slow way.', 'Counting the cells of a grid one by one.'),
      N(20, 'Returns the number of squares counted.', 'After both loops every square has been counted exactly once.', 'The value goes back to report, which passes it on.', 'Returning inside the loops would stop the count early.', 'Ending an implemented abstract method with its result.'),
      ...callNotes(23),
    ],
    complexity: { time: 'O(length * width)', space: 'O(1)', reason: 'Every unit square is visited once by the nested loops, with a single counter kept.' },
  },
  optimal: {
    name: 'Implement area as length times width',
    idea: 'Shape declares no area at all, so it cannot answer on its own; its report method calls this.area() anyway. Rectangle extends Shape and implements area as one multiplication. Holding the rectangle through the Shape variable and calling report runs the rectangle\'s area: runtime polymorphism through a pure virtual.',
    watch: ['missing', 'shape', 'result', 'this.length', 'this.width'],
    listing: `function solve({ length, width }) {
  class Shape {
    report() {
      return this.area();
    }
  }
  class Rectangle extends Shape {
    constructor(length, width) {
      super();
      this.length = length;
      this.width = width;
    }
    area() {
      return this.length * this.width;
    }
  }
  const missing = typeof Shape.prototype.area !== 'function';
  const shape = new Rectangle(length, width);
  const result = shape.report();
  return result;
}`,
    notes: [
      header,
      ...classNotes,
      areaEntry,
      N(14, 'Returns length times width, the rectangle\'s area.', 'A rectangle with whole sides holds exactly length times width unit squares.', 'The two sides were stored by the constructor and are read from this.', 'One multiplication replaces the brute force\'s square-by-square count.', 'Computing a value from an object\'s own fields.'),
      ...callNotes(17),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Creating the object and one multiplication cost the same whatever the sides are.' },
  },
  teaching: {
    statement: 'Make Shape an abstract class: it declares that every shape has an area, but gives no body for it (a pure virtual function). Write Rectangle, which extends Shape, stores a length and a width, and implements area as length times width. Create a Rectangle from the given sides, keep it through the Shape type, and report its area obtained through that Shape.',
    inputFormat: 'length: a whole number from 1 to 20. width: a whole number from 1 to 20.',
    outputFormat: 'One whole number: the rectangle\'s area.',
    intuition: 'A general shape has no meaningful area, so the base should not pretend to have one: it only states that an area must exist. A concrete child supplies the body, and any call through the base type reaches that body at run time.',
    bruteForce: 'Let Rectangle\'s area count every unit square with two nested loops. The count is right, but it takes length times width steps.',
    optimal: 'Rectangle\'s area returns this.length * this.width. The base method report calls this.area(), which dispatches to the rectangle, so the answer comes in constant time.',
    edgeCases: ['length = 1 and width = 1: the area is 1 and each loop of the brute force runs once.', 'One side 1 and the other large: a single row or a single column.', 'Shape alone has no area at all; in C++ new Shape() does not even compile.'],
    mistakes: ['Giving Shape an area body that returns 0 and calling it pure virtual: that is an ordinary virtual function, and Shape could then be created.', 'Forgetting to implement area in Rectangle: in C++ Rectangle stays abstract and new Rectangle fails to compile.', 'Leaving out a virtual destructor in the C++ base, so deleting through Shape* skips Rectangle\'s destructor.'],
    hints: ['What does = 0 after a virtual function declaration mean in C++?', 'Can you create an object of a class that has a pure virtual function?', 'When report calls this.area(), whose area runs?'],
    interview: 'Contrast virtual (has a default body, can be overridden) with pure virtual (no body, makes the class abstract, must be implemented by a concrete child). Mention that abstract classes act as interfaces and that a polymorphic base needs a virtual destructor.',
  },
  examples: [
    { name: 'A 4 by 6 rectangle', raw: { length: '4', width: '6' }, why: 'Shape alone has no area (missing is true); through it the rectangle reports 24.' },
    { name: 'Smallest rectangle', raw: { length: '1', width: '1' }, why: 'Both sides 1: one square, area 1.' },
    { name: 'A single row', raw: { length: '9', width: '1' }, why: 'Width 1 means one row of 9 squares: area 9.' },
    { name: 'Largest sides', raw: { length: '20', width: '20' }, why: 'The top of both ranges: 400 squares counted by the brute force.' },
  ],
  generate(rand) {
    const pick = (): number => (rand() < 0.85 ? randInt(rand, 1, 8) : randInt(rand, 9, 20));
    return { length: S(pick()), width: S(pick()) };
  },
});
