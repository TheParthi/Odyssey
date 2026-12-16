import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
}

interface Student {
  readonly age: number;
}

const header = solveNote(
  'creates one Student whose age is the given number a, and returns it',
  'a, the age the new object must have',
  'A plain function wraps the class so the playground can call it; the class is the point of the exercise.',
  'Objects that cannot be meaningful without some starting data: a point needs x and y, an account needs an owner.',
);

const ageOf = (x: unknown): number | null => (x !== null && typeof x === 'object' && typeof (x as { age?: unknown }).age === 'number' ? (x as { age: number }).age : null);

export const parameterizedConstructor = problem<In, Student>({
  id: 'parameterized-constructor',
  title: 'Parameterized Constructor',
  source: restCredit(1255, 'Parameterized Constructor', [tufPage('object-lifecycle-cpp-2', 'Parameterized Constructor')]),
  family: 'math',
  catalogueIds: ['t1255'],
  fields: [{ name: 'a', label: 'Age a', hint: 'A whole number from 1 to 100.' }],
  limits: 'a is a whole number from 1 to 100, as in the original.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 1, 100);
    if (!a.ok) return a;
    return { ok: true, input: { a: a.input } };
  },
  oracle({ a }) {
    const made: Student = { age: a };
    return made;
  },
  format: (o) => `Student(age=${S(o.age)})`,
  pic(v, input) {
    const rows: Array<readonly [string, string]> = [['input a', S(input.a)] as const];
    let hot: string | null = null;
    if (v['this.age'] !== undefined) {
      rows.push(['this (being built)', `age = ${S(v['this.age'])}`] as const);
      hot = 'this (being built)';
    }
    const s = ageOf(v['s']);
    if (s !== null) {
      rows.push(['s', `age = ${S(s)}`] as const);
      hot = 's';
    }
    return hashViz([input.a], rows, null, hot);
  },
  brute: {
    name: 'Default-construct, then overwrite age from outside',
    idea: 'Give the class only a no-argument constructor that sets age to 0, create the object, then assign a to its age afterwards. The answer is right, but for a moment the object holds a wrong age, and every caller must remember the second step.',
    watch: ['this.age', 's'],
    listing: `function solve({ a }) {
  class Student {
    constructor() {
      this.age = 0;
    }
  }
  const s = new Student();
  s.age = a;
  return s;
}`,
    notes: [
      header,
      N(2, 'Declares the class Student, the blueprint for the object.', 'The task asks for a class with exactly this name and a public age field.', 'class Student { … } defines a type whose objects are made with new.', 'A plain object literal would skip the class the exercise is about.', 'Any time objects share one shape and one set-up.'),
      N(3, 'Starts a constructor that takes no arguments.', 'This version only knows how to make a Student with a placeholder age.', 'It runs automatically when new Student() is evaluated.', 'A constructor with a parameter could take the real age straight away.', 'Default set-up before real values are known.'),
      N(4, 'Sets this.age to the placeholder 0.', 'The object must hold some age the moment it exists.', 'this is the object being built; the assignment creates the field.', 'Leaving it out in C++ would leave an unpredictable value.', 'Giving a field a safe starting value.'),
      N(7, 'Creates the Student, which runs the no-argument constructor.', 'The object now exists, but with age 0, not a.', 'new allocates the object and calls the constructor with it as this.', 'new Student(a) would need a constructor that accepts a.', 'Creating an object before its data is known.'),
      N(8, 'Overwrites s.age with the real value a from outside the class.', 'Only now does the object hold the age the task asks for.', 'A plain property assignment after construction.', 'Passing a to the constructor sets it once, with no wrong moment in between.', 'Two-step set-up that a parameterized constructor replaces.'),
      N(9, 'Returns the object, whose age is now a.', 'The checker reads s.age and expects exactly a.', 's is the object built and then corrected.', 'Returning a alone would not be an object.', 'Handing back a created object.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One object with one field is created and one field is written twice, whatever the value of a.' },
  },
  optimal: {
    name: 'A constructor that takes the age',
    idea: 'Give the constructor a parameter and store it in this.age. new Student(a) then builds an object that has the right age from its first moment, with the set-up in one place inside the class.',
    watch: ['age', 'this.age', 's'],
    listing: `function solve({ a }) {
  class Student {
    constructor(age) {
      this.age = age;
    }
  }
  const s = new Student(a);
  return s;
}`,
    notes: [
      header,
      N(2, 'Declares the class Student, the blueprint for the object.', 'The task asks for a class with exactly this name and a public age field.', 'class Student { … } defines a type whose objects are made with new.', 'A plain object literal would skip the class the exercise is about.', 'Any time objects share one shape and one set-up.'),
      N(3, 'Starts a constructor that takes one parameter, age.', 'The value the object needs is handed over at the moment of creation.', 'In C++ it is Student(int age) { … }; here it is constructor(age).', 'A no-argument constructor would need a second step to set the real age.', 'Objects that need data to be meaningful from the start.'),
      N(4, 'Copies the parameter into the field: this.age = age.', 'The object must remember the value after the constructor ends.', 'this.age is the field on the object; age on the right is the parameter.', 'In C++, naming both age needs this->age = age, or an initialiser list : age(age).', 'Storing constructor arguments in fields.'),
      N(7, 'Creates the Student with new, passing a to the constructor.', 'The object is born with the right age; there is no wrong moment.', 'new allocates the object, then runs the constructor with age = a.', 'Calling new Student() would not match a one-parameter constructor in C++.', 'Creating objects from given data in one step.'),
      N(8, 'Returns the object, whose age is a.', 'The checker reads s.age and expects exactly a.', 's is the object the constructor set up.', 'Returning a alone would not be an object.', 'Handing back a created object.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One constructor call writes one field once, whatever the value of a.' },
  },
  teaching: {
    statement: 'Write a class Student with a public whole-number field age, and a constructor that takes one number and stores it in age. Given a, create a Student with that constructor and return it.',
    inputFormat: 'a: a whole number from 1 to 100.',
    outputFormat: 'The object created, shown as Student(age=a).',
    intuition: 'Some objects make no sense without data. Letting the constructor take that data as a parameter means the object is complete the moment it exists, instead of being created half-ready and patched afterwards.',
    bruteForce: 'Create the object with a no-argument constructor (age 0), then set age = a from outside. Correct, but two steps, and the object briefly holds the wrong age.',
    optimal: 'Give the constructor a parameter and write this.age = age inside it; create with new Student(a). O(1).',
    edgeCases: ['a = 1 and a = 100, the smallest and largest allowed values, must be stored exactly.', 'A parameter with the same name as the field hides the field unless this (this-> in C++) is used.', 'Once a parameterized constructor is declared, C++ no longer generates the no-argument one, so Student s; stops compiling.'],
    mistakes: ['Writing age = age; inside the constructor, which assigns the parameter to itself and leaves the field unset.', 'Giving the constructor a return type, turning it into an ordinary method.', 'Expecting Student s; to still compile after adding only a parameterized constructor.'],
    hints: ['Can a constructor take arguments like any other function?', 'If the parameter and the field share a name, how do you say "the field"?'],
    interview: 'Show the shadowing pitfall (age = age), the fix with this-> or an initialiser list, and mention that declaring any constructor removes the compiler-generated default one.',
  },
  examples: [
    { name: 'A middle value', raw: { a: '42' }, why: 'The object is created with age 42 straight away.' },
    { name: 'Smallest age', raw: { a: '1' }, why: 'The lower limit is stored exactly.' },
    { name: 'Largest age', raw: { a: '100' }, why: 'The upper limit is stored exactly.' },
  ],
  generate(rand) {
    return { a: S(rand() < 0.2 ? (rand() < 0.5 ? 1 : 100) : randInt(rand, 1, 100)) };
  },
});
