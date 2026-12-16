import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly length: number;
  readonly width: number;
}

const header = solveNote(
  'returns the area of a length by width rectangle, asked for through a variable that only promises a Shape',
  'length and width',
  'Two small classes, a base and a child that overrides one method, show runtime polymorphism directly.',
  'Any design where code holds a general type (Shape) but must run the specific behaviour (Rectangle).',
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
  N(2, 'Declares the base class Shape, the general type every shape shares.', 'Callers should be able to ask any shape for its area without knowing which shape it is.', 'class Shape creates a constructor function whose prototype holds the shared methods.', 'In C++ this is class Shape with a public virtual int area() that returns 0.', 'Whenever several kinds of object answer the same question differently.'),
  N(3, 'Enters the base version of area, used by a Shape that has no override.', 'The base must give some answer, and a shape with no size has area 0.', 'Methods written in a class body go on the prototype and are found by lookup.', 'Marking it virtual in C++ is what lets a child replace it at run time.', 'A default behaviour that children are expected to replace.'),
  N(4, 'Returns 0, the base class\'s area for a shape it knows nothing about.', 'The task asks the base area to give 0 so an un-overridden call is visible.', 'A plain return of the constant 0, with no fields read.', 'Throwing here instead would make the base unusable on its own.', 'Safe defaults in a base class.'),
  N(7, 'Declares Rectangle as a child of Shape, so a Rectangle is a Shape.', 'A Rectangle must be usable wherever a Shape is expected.', 'extends links Rectangle.prototype to Shape.prototype for method lookup.', 'In C++ this is class Rectangle : public Shape, which allows Shape* to point at it.', 'Modelling an is-a relationship between two types.'),
  N(8, 'Enters the constructor with the rectangle\'s two side lengths.', 'Each rectangle remembers its own size so area can use it later.', 'new Rectangle(length, width) runs this with the two numbers.', 'Passing the sizes to area every time would defeat the point of an object.', 'Initialising an object\'s state when it is created.'),
  N(9, 'Runs the Shape part of the object first, as a child class must.', 'A derived constructor has to build its base part before touching this.', 'super() calls Shape\'s (empty, default) constructor.', 'Leaving it out throws a ReferenceError the moment this is used.', 'Every constructor of a class that uses extends.'),
  N(10, 'Stores the length on the new object.', 'area will read it later, after the constructor has finished.', 'this.length = length creates a field on this particular rectangle.', 'A C++ class would declare int length as a member and set it here.', 'Saving constructor arguments as object state.'),
  N(11, 'Stores the width on the new object.', 'The second side is needed for the area just like the first.', 'this.width = width creates the second field on the same object.', 'Order of the two assignments does not matter; both must happen.', 'Saving constructor arguments as object state.'),
];

const callNotes = (first: number): ReturnType<typeof N>[] => [
  N(first, 'Makes a plain Shape, with no override, to see the base behaviour.', 'It shows what a call would return if the child had not overridden area.', 'new Shape() builds an object whose prototype is Shape.prototype.', 'The real program only needs the rectangle; this line is there to compare.', 'Checking a default before relying on an override.'),
  N(first + 1, 'Asks the plain Shape for its area, which gives the base answer 0.', 'This is the value the rectangle would report if overriding had failed.', 'Lookup finds area on Shape.prototype, the base version.', 'Comparing with this 0 makes the override visible in the trace.', 'Seeing which version of a method actually ran.'),
  N(first + 2, 'Creates the rectangle but keeps it in a variable meant for any Shape.', 'This is the C++ Shape* base = new Rectangle(l, w) of the task.', 'The object is a Rectangle; the code that uses it only relies on Shape\'s methods.', 'JavaScript variables carry no type, so the name shape stands in for the Shape pointer.', 'Programming against a base type while holding a child object.'),
  N(first + 3, 'Calls area through the general shape variable.', 'Runtime polymorphism means the Rectangle version runs, not the base one.', 'Lookup starts at the object\'s own prototype, Rectangle.prototype, and finds the override.', 'C++ needs virtual on the base method for this; without it Shape::area would run.', 'Calling a virtual method through a base pointer or reference.'),
  N(first + 4, 'Returns the area the override produced.', 'The task\'s answer is that area, read through the base-class handle.', 'result already holds the rectangle\'s area.', 'Returning fallback instead would print 0 and expose a missing override.', 'Handing the computed value back to the caller.'),
];

export const safeOverride = problem<In, number>({
  id: 'safe-override',
  title: 'Safe Override',
  source: restCredit(1263, 'Safe Override', [tufPage('runtime-polymorphism-cpp-2', 'Safe Override')]),
  family: 'math',
  catalogueIds: ['t1263'],
  fields: [
    { name: 'length', label: 'Length', hint: 'A whole number from 1 to 100.' },
    { name: 'width', label: 'Width', hint: 'A whole number from 1 to 100.' },
  ],
  limits: 'length and width are whole numbers from 1 to 100, as in the original.',
  parse(raw): Parsed<In> {
    const length = intValue(raw['length'], 'length', 1, 100);
    if (!length.ok) return length;
    const width = intValue(raw['width'], 'width', 1, 100);
    if (!width.ok) return width;
    return { ok: true, input: { length: length.input, width: width.input } };
  },
  oracle({ length, width }) {
    const sum = length + width;
    const diff = length - width;
    return (sum * sum - diff * diff) / 4;
  },
  format: (o) => S(o),
  pic(v, input) {
    return table(v, input, ['fallback', 'result']);
  },
  brute: {
    name: 'Override that adds the length once per unit of width',
    idea: 'Keep the same two classes and the same call through the base variable, but let the overriding area build length times width by repeated addition: one strip of length for each unit of width. It is correct and shows the override running, but it takes width additions instead of one multiplication.',
    watch: ['plain', 'fallback', 'shape', 'result', 'this.length', 'this.width', 'total', 'k'],
    pic(v, input) {
      return table(v, input, ['fallback', 'total', 'k', 'result']);
    },
    listing: `function solve({ length, width }) {
  class Shape {
    area() {
      return 0;
    }
  }
  class Rectangle extends Shape {
    constructor(length, width) {
      super();
      this.length = length;
      this.width = width;
    }
    area() {
      let total = 0;
      for (let k = 0; k < this.width; k++) {
        total += this.length;
      }
      return total;
    }
  }
  const plain = new Shape();
  const fallback = plain.area();
  const shape = new Rectangle(length, width);
  const result = shape.area();
  return result;
}`,
    notes: [
      header,
      ...classNotes,
      N(13, 'Enters Rectangle\'s own area, which replaces the base version.', 'A rectangle\'s area depends on its sides, so the base 0 is wrong for it.', 'A method with the same name in the child hides the parent\'s on lookup.', 'In C++ writing override here makes the compiler check the base really has a virtual area().', 'Overriding a virtual method in a derived class.'),
      N(14, 'Starts the running area at zero.', 'The area is built strip by strip, so it needs a counter that starts empty.', 'total is local to this call of area.', 'Starting at this.length and looping one time fewer would read worse.', 'Setting up an accumulator before a loop.'),
      N(15, 'Repeats once for each unit of the width.', 'length times width is width copies of length added together.', 'k runs from 0 to width - 1; width is at least 1, so the loop always runs.', 'The optimal version multiplies instead and needs no loop.', 'Multiplication seen as repeated addition, the slow but obvious way.'),
      N(16, 'Adds one strip of length unit squares to the area.', 'Each unit of width contributes a full row of length squares.', 'total grows by this.length on every pass.', 'Adding 1 per square would take length times width passes instead.', 'Accumulating a sum one strip at a time.'),
      N(18, 'Returns the rectangle\'s area built by the loop.', 'After width strips, total is exactly length times width.', 'The value goes back to whoever called area through the shape variable.', 'Printing here would mix computing with output.', 'Ending an overriding method with its result.'),
      ...callNotes(21),
    ],
    complexity: { time: 'O(width)', space: 'O(1)', reason: 'The override adds length once for each unit of width, and keeps a single running total.' },
  },
  optimal: {
    name: 'Override that returns length times width',
    idea: 'Shape\'s area returns 0. Rectangle extends Shape and overrides area to return length times width in one multiplication. The rectangle is created but held in a variable that only promises a Shape, and calling area on it still runs the Rectangle version: that is runtime polymorphism.',
    watch: ['plain', 'fallback', 'shape', 'result', 'this.length', 'this.width'],
    listing: `function solve({ length, width }) {
  class Shape {
    area() {
      return 0;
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
  const plain = new Shape();
  const fallback = plain.area();
  const shape = new Rectangle(length, width);
  const result = shape.area();
  return result;
}`,
    notes: [
      header,
      ...classNotes,
      N(13, 'Enters Rectangle\'s own area, which replaces the base version.', 'A rectangle\'s area depends on its sides, so the base 0 is wrong for it.', 'A method with the same name in the child hides the parent\'s on lookup.', 'In C++ writing override here makes the compiler check the base really has a virtual area().', 'Overriding a virtual method in a derived class.'),
      N(14, 'Returns length times width, the rectangle\'s area.', 'A rectangle of whole sides holds exactly length times width unit squares.', 'Both sides were stored by the constructor, so the method reads them from this.', 'One multiplication replaces the brute force\'s loop of additions.', 'Computing a value from an object\'s own fields.'),
      ...callNotes(17),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Creating the objects and one multiplication take the same time whatever the sides are.' },
  },
  teaching: {
    statement: 'Write a base class Shape whose area method returns 0, and a class Rectangle that extends Shape, stores a length and a width, and overrides area to return length times width. Create a Rectangle from the given length and width, keep it in a variable of the base type Shape, and report the area obtained by calling area through that variable.',
    inputFormat: 'length: a whole number from 1 to 100. width: a whole number from 1 to 100.',
    outputFormat: 'One whole number: the rectangle\'s area as returned by area called through the Shape variable.',
    intuition: 'Code that holds a Shape should not need to know it is really a Rectangle. If the child overrides area and the base method is virtual (in JavaScript every method is), the call picks the child\'s version from the object itself, at run time.',
    bruteForce: 'Keep the classes, but let the override add length once for each unit of width. The answer is right and the override still runs, but it takes width steps.',
    optimal: 'The override returns this.length * this.width. Calling area on the base-typed variable runs it, giving the area in constant time.',
    edgeCases: ['length = 1 and width = 1, the smallest case: the area is 1.', 'A plain Shape, not a Rectangle, reports 0: that is the base version.', 'The largest sides, 100 and 100, give 10000.'],
    mistakes: ['Forgetting virtual on the base method in C++: the call through Shape* then runs Shape::area and returns 0.', 'Misspelling the overriding method (Area, or a different parameter list): it becomes a new method and the base one still runs. The C++ override keyword turns that mistake into a compile error, which is why the task asks for it.', 'In a JavaScript child constructor, using this before calling super(), which throws.'],
    hints: ['Which version of area should run when the object is a Rectangle but the variable says Shape?', 'What does the override keyword check for you in C++?', 'Where does the rectangle keep its two sides between the constructor and the area call?'],
    interview: 'Say the words: runtime polymorphism through a virtual function, resolved by the object\'s dynamic type. Mention that override makes the compiler confirm a base virtual is being replaced, and that a base class used this way should also have a virtual destructor.',
  },
  examples: [
    { name: 'A 3 by 7 rectangle', raw: { length: '3', width: '7' }, why: 'The base Shape reports 0; the override, reached through the Shape variable, reports 21.' },
    { name: 'Smallest rectangle', raw: { length: '1', width: '1' }, why: 'The edge case from the limits: both sides 1, area 1, and the brute force\'s loop runs once.' },
    { name: 'Long and thin', raw: { length: '12', width: '2' }, why: 'Only two strips of 12, so the brute force adds twice: 24.' },
    { name: 'Largest sides', raw: { length: '100', width: '100' }, why: 'The top of both ranges: 10000.' },
  ],
  generate(rand) {
    const pick = (): number => (rand() < 0.8 ? randInt(rand, 1, 12) : randInt(rand, 13, 100));
    return { length: S(pick()), width: S(pick()) };
  },
});
