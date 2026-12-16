import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly count: number;
}

interface Student {
  readonly age: number;
}

const header = solveNote(
  'creates count Student objects and returns them, each starting with age 0',
  'count, how many objects to create (1 in the original task)',
  'A plain function wraps the class so the playground can call it; the class is the point of the exercise.',
  'Any type whose fresh objects need a sensible starting value: counters, settings, game pieces.',
);

const ages = (v: unknown): number[] => (Array.isArray(v) ? v.map((x): number => (x !== null && typeof x === 'object' && typeof (x as { age?: unknown }).age === 'number' ? (x as { age: number }).age : -1)) : []);

export const defaultConstructor = problem<In, ReadonlyArray<Student>>({
  id: 'default-constructor',
  title: 'Default Constructor',
  source: restCredit(1254, 'Default Constructor', [tufPage('object-lifecycle-cpp-1', 'Default Constructor')]),
  family: 'math',
  catalogueIds: ['t1254'],
  fields: [{ name: 'count', label: 'Objects to create', hint: 'Leave empty for the original task, which creates one Student. Or type 1 to 5 to watch the constructor run several times.' }],
  limits: 'Empty (the original: one object, no input) or a whole number from 1 to 5. (The original takes no input; the optional count only lets the constructor be watched more than once.)',
  parse(raw): Parsed<In> {
    if ((raw['count'] ?? '').trim() === '') return { ok: true, input: { count: 1 } };
    const c = intValue(raw['count'], 'count', 1, 5);
    if (!c.ok) return c;
    return { ok: true, input: { count: c.input } };
  },
  oracle({ count }) {
    const out: Student[] = [];
    while (out.length < count) out.push({ age: 0 });
    return out;
  },
  format: (o) => o.map((s) => `Student(age=${S(s.age)})`).join('\n'),
  pic(v) {
    const made = ages(v['made']);
    const rows: Array<readonly [string, string]> = made.map((a, k) => [`Student #${S(k)}`, `age = ${S(a)}`] as const);
    if (v['this.age'] !== undefined) rows.push(['this (being built)', `age = ${S(v['this.age'])}`] as const);
    const hot = v['this.age'] !== undefined ? 'this (being built)' : made.length > 0 ? `Student #${S(made.length - 1)}` : null;
    return hashViz(made, rows, null, hot);
  },
  brute: {
    name: 'Make a bare object, then set age by hand',
    idea: 'Create an empty object and assign age = 0 to it straight after. The result looks right, but every place that creates a Student must remember the assignment; forget it once and that object has no age at all (in C++, a garbage value).',
    watch: ['made', 'k', 's'],
    listing: `function solve({ count }) {
  const made = [];
  for (let k = 0; k < count; k++) {
    const s = {};
    s.age = 0;
    made.push(s);
  }
  return made;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list, made, for the objects created.', 'The function returns every object it builds, so they need somewhere to go.', 'An empty array literal.', 'Returning only the last object would hide that each one starts the same way.', 'Collecting results built in a loop.'),
      N(3, 'Repeats once for each object to create, counting with k.', 'The original makes one object; more passes show each one is set up identically.', 'k runs from 0 up to count - 1.', 'A while loop with a counter does the same.', 'Doing the same set-up several times.'),
      N(4, 'Creates a bare object, s, with no fields at all.', 'This is what an object looks like before anyone sets it up.', 'An empty object literal; s.age is undefined right now.', 'A class with a constructor would set age at this moment instead.', 'Showing the state an object has without a constructor.'),
      N(5, 'Sets s.age to 0 by hand, from outside the object.', 'The task wants every new Student to start at age 0.', 'A plain property assignment on the new object.', 'Putting this in a constructor means nobody can forget it.', 'Ad-hoc initialisation that a constructor would replace.'),
      N(6, 'Adds the finished object to the list.', 'It is now ready to hand back to the caller.', 'push appends s to the end of made.', 'Building the list with map works too but hides the steps.', 'Collecting results built in a loop.'),
      N(8, 'Returns the objects, each with age 0.', 'The caller checks that age is exactly 0 on every object.', 'made is the list of objects built above.', 'Returning count alone would not show any object.', 'Handing back created objects.'),
    ],
    complexity: { time: 'O(count)', space: 'O(count)', reason: 'Each object costs a fixed amount of work and memory; one object in the original task, so O(1) there.' },
  },
  optimal: {
    name: 'A class with a default constructor',
    idea: 'Declare a Student class whose constructor takes no arguments and sets this.age = 0. Writing new Student() then always gives a properly started object; the set-up lives in one place, inside the class, and cannot be forgotten.',
    watch: ['made', 'k', 's', 'this.age'],
    listing: `function solve({ count }) {
  class Student {
    constructor() {
      this.age = 0;
    }
  }
  const made = [];
  for (let k = 0; k < count; k++) {
    const s = new Student();
    made.push(s);
  }
  return made;
}`,
    notes: [
      header,
      N(2, 'Declares the class Student, the blueprint for every student object.', 'The task asks for a class with exactly this name and a public age field.', 'class Student { … } defines a type whose objects are made with new.', 'A factory function returning { age: 0 } works in JavaScript, but the exercise is about constructors.', 'Any time many objects share the same shape and set-up.'),
      N(3, 'Starts the default constructor: it runs on every new Student() and takes no arguments.', 'A constructor with no parameters is what the language calls when an object is made with no values.', 'In C++ it is written Student() { … } with no return type; in JavaScript it is named constructor.', 'Leaving it out in C++ leaves age holding whatever was in memory before.', 'Giving every new object a safe starting state.'),
      N(4, 'Sets this.age to 0 on the object being built.', 'The task fixes the starting age at 0.', 'this is the new object; the assignment creates its age field.', 'In C++ the member initialiser list Student() : age(0) {} does the same in one step.', 'Initialising fields inside a constructor.'),
      N(7, 'Starts an empty list, made, for the objects created.', 'The function returns every object it builds, so they need somewhere to go.', 'An empty array literal.', 'Returning only the last object would hide that each one starts the same way.', 'Collecting results built in a loop.'),
      N(8, 'Repeats once for each object to create, counting with k.', 'The original makes one object; more passes show the constructor running each time.', 'k runs from 0 up to count - 1.', 'A while loop with a counter does the same.', 'Doing the same set-up several times.'),
      N(9, 'Creates a Student with new, which runs the default constructor.', 'new allocates a fresh object and hands it to the constructor as this.', 'No arguments are passed, so the no-argument constructor is the one that runs.', 'In C++, Student s; (no parentheses) also calls it; Student s(); declares a function by mistake.', 'Creating objects whose set-up is guaranteed.'),
      N(10, 'Adds the new object to the list.', 'It is ready to hand back; its age is already 0.', 'push appends s to the end of made.', 'Building the list with map works too but hides the steps.', 'Collecting results built in a loop.'),
      N(12, 'Returns the objects, each with age 0.', 'The caller checks that age is exactly 0 on every object.', 'made holds the objects built by the constructor.', 'Returning the class itself would give the blueprint, not an object.', 'Handing back created objects.'),
    ],
    complexity: { time: 'O(count)', space: 'O(count)', reason: 'Each object is built by one constructor call of fixed cost; one object in the original task, so O(1) there.' },
  },
  teaching: {
    statement: 'Write a class Student with a public whole-number field age, and give it a constructor that takes no arguments and sets age to 0. Then create one Student with that constructor and return it. (Here you may ask for several objects to watch the constructor run each time.)',
    inputFormat: 'None in the original. Optionally count, how many Student objects to create (1 to 5).',
    outputFormat: 'One line per object created, Student(age=0).',
    intuition: 'A constructor is the code that runs automatically the moment an object is created. If every new Student must start at age 0, putting that assignment in the constructor means it happens every time, without the caller having to remember.',
    bruteForce: 'Create a bare object and assign age = 0 by hand afterwards. It works, but the set-up is outside the class and is easy to forget.',
    optimal: 'Give the class a default constructor (no parameters) that sets age = 0, and create objects with new Student(). O(1) per object.',
    edgeCases: ['No input at all: the original creates exactly one object.', 'Without the constructor, a C++ int field in a local object holds an unpredictable value, not 0.', 'Several objects: each gets its own age field, all starting at 0.'],
    mistakes: ['Giving the constructor a return type (void Student()), which makes it an ordinary method that never runs on creation.', 'Misspelling the class or field name; the checker looks for Student and age exactly.', 'Writing Student s(); in C++, which declares a function instead of creating an object.', 'Forgetting public:, so age cannot be read from outside the class.'],
    hints: ['What runs automatically when an object is created?', 'What does a constructor with no parameters do differently from one with parameters?'],
    interview: 'Say what a default constructor is (one callable with no arguments), that the compiler only generates one if you declare no constructor yourself, and that generated ones leave plain int fields uninitialised; prefer an initialiser list or a default member value.',
  },
  examples: [
    { name: 'The original task', raw: { count: '' }, why: 'No input: one Student is created and its age is 0.' },
    { name: 'Three objects', raw: { count: '3' }, why: 'The constructor runs once per object, and each one starts at age 0.' },
    { name: 'The most objects', raw: { count: '5' }, why: 'The largest count allowed here; every object is set up the same way.' },
  ],
  generate(rand) {
    if (rand() < 0.3) return { count: '' };
    return { count: S(randInt(rand, 1, 5)) };
  },
});
