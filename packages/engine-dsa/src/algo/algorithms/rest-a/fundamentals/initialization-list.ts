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
  'creates one Student whose age field is initialised to a, and returns it',
  'a, the value the age field must start with',
  'A plain function wraps the class so the playground can call it; the class is the point of the exercise.',
  'Classes whose fields must be set exactly once at creation: constants, references, members with no default.',
);

const ageOf = (x: unknown): number | null => (x !== null && typeof x === 'object' && typeof (x as { age?: unknown }).age === 'number' ? (x as { age: number }).age : null);

export const initializationList = problem<In, Student>({
  id: 'initialization-list',
  title: 'Initialization List',
  source: restCredit(1256, 'Initialization List', [tufPage('object-lifecycle-cpp-3', 'Initialization List')]),
  family: 'math',
  catalogueIds: ['t1256'],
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
    if (v['value'] !== undefined) rows.push(['constructor value', S(v['value'])] as const);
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
    name: 'Default the field, then assign it in the constructor body',
    idea: 'This is what C++ does when the constructor body assigns age = a: the field is first given its default value (shown here as 0) and only then overwritten. The answer is right, but the field is written twice, and fields that can only be set once (const members, references) cannot be handled this way at all.',
    watch: ['value', 'this.age', 's'],
    listing: `function solve({ a }) {
  class Student {
    constructor(value) {
      this.age = 0;
      this.age = value;
    }
  }
  const s = new Student(a);
  return s;
}`,
    notes: [
      header,
      N(2, 'Declares the class Student, the blueprint for the object.', 'The task asks for a class with exactly this name and a public age field.', 'class Student { … } defines a type whose objects are made with new.', 'A plain object literal would skip the class the exercise is about.', 'Any time objects share one shape and one set-up.'),
      N(3, 'Starts a constructor that receives the starting value.', 'The age to store arrives as an argument when the object is created.', 'In C++ this is Student(int value) { … } with the assignment inside the braces.', 'Writing : age(value) before the braces would set the field directly.', 'Constructors that need outside data.'),
      N(4, 'Gives age its default value first (0 here).', 'In C++ every member is initialised before the constructor body starts; a body assignment comes too late to be that first value.', 'Shown as an explicit write so the hidden first step is visible.', 'An initialiser list skips this step by giving the real value at that moment.', 'Seeing the cost of assigning in the body.'),
      N(5, 'Overwrites age with the real value.', 'Only now does the field hold what the task asks for.', 'A second plain assignment to the same field.', 'For a const field or a reference, C++ refuses this second write.', 'Body assignment, the habit an initialiser list replaces.'),
      N(8, 'Creates the Student, passing a to the constructor.', 'The constructor runs with value = a.', 'new allocates the object, then runs the constructor with it as this.', 'Creating first and assigning from outside would add yet another step.', 'Creating an object from given data.'),
      N(9, 'Returns the object, whose age is now a.', 'The checker reads s.age and expects exactly a.', 's is the object the constructor finished.', 'Returning a alone would not be an object.', 'Handing back a created object.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One object with one field; the field is written twice, a fixed amount of work whatever a is.' },
  },
  optimal: {
    name: 'Initialise the field once, with an initialiser list',
    idea: 'In C++, Student(int value) : age(value) {} gives age its value as the field is created, before the body runs, so there is exactly one write and no default first. JavaScript has no initialiser list; the nearest match is making the real value the field\'s first and only write, which is what this listing shows.',
    watch: ['value', 'this.age', 's'],
    listing: `function solve({ a }) {
  class Student {
    constructor(value) {
      this.age = value;
    }
  }
  const s = new Student(a);
  return s;
}`,
    notes: [
      header,
      N(2, 'Declares the class Student, the blueprint for the object.', 'The task asks for a class with exactly this name and a public age field.', 'class Student { … } defines a type whose objects are made with new.', 'A plain object literal would skip the class the exercise is about.', 'Any time objects share one shape and one set-up.'),
      N(3, 'Starts the constructor; in C++ this line would carry the list: Student(int value) : age(value).', 'The list after the colon initialises members before the constructor body runs.', 'Each entry is field(value); several are separated by commas.', 'Assigning in the body instead writes each field twice.', 'Every C++ constructor that sets fields, and always for const or reference members.'),
      N(4, 'Sets age to value as its first and only write.', 'This is the effect of age(value) in the initialiser list: the field starts with the real value.', 'One assignment; no default value comes before it.', 'A default write first, then this, is the body-assignment version.', 'Initialising a field exactly once.'),
      N(7, 'Creates the Student, passing a to the constructor.', 'The constructor runs with value = a and age is set in one step.', 'new allocates the object, then runs the constructor with it as this.', 'Creating first and assigning from outside would add steps.', 'Creating an object from given data.'),
      N(8, 'Returns the object, whose age is a.', 'The checker reads s.age and expects exactly a.', 's is the object the constructor initialised.', 'Returning a alone would not be an object.', 'Handing back a created object.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One object with one field, written exactly once, whatever the value of a.' },
  },
  teaching: {
    statement: 'Write a class Student with a public whole-number field age. Its constructor takes one number and must set age using an initialisation list (in C++, the part after a colon before the constructor body), not an assignment inside the body. Given a, create a Student with it and return the object.',
    inputFormat: 'a: a whole number from 1 to 100.',
    outputFormat: 'The object created, shown as Student(age=a).',
    intuition: 'In C++, every field is created before the constructor body runs. An initialiser list gives the field its value at that moment; an assignment in the body arrives too late and overwrites a value that was already there.',
    bruteForce: 'Assign age = value inside the constructor body: the field gets a default first, then is overwritten. Same result for an int, two writes, and impossible for const or reference members.',
    optimal: 'Student(int value) : age(value) {}: the field is initialised once with the real value. O(1).',
    edgeCases: ['a = 1 and a = 100, the limits, must be stored exactly.', 'A const or reference member can only be set in the initialiser list; a body assignment does not compile.', 'Members are initialised in the order they are declared in the class, not the order written in the list.'],
    mistakes: ['Putting the assignment in the body and calling it an initialiser list.', 'Listing members in a different order from their declaration and depending on that order (one uses another that is not set yet).', 'Writing age = value inside the list instead of age(value) or age{value}.'],
    hints: ['When exactly does a member get its first value: before or after the constructor body starts?', 'Where can you write something that runs before the body?'],
    interview: 'Explain that the initialiser list initialises while the body assigns, that const members, references and members without a default constructor need the list, and that initialisation order follows declaration order.',
  },
  examples: [
    { name: 'A middle value', raw: { a: '37' }, why: 'The field starts at 37 with one write in the list version and two in the body version.' },
    { name: 'Smallest age', raw: { a: '1' }, why: 'The lower limit is stored exactly.' },
    { name: 'Largest age', raw: { a: '100' }, why: 'The upper limit is stored exactly.' },
  ],
  generate(rand) {
    return { a: S(rand() < 0.2 ? (rand() < 0.5 ? 1 : 100) : randInt(rand, 1, 100)) };
  },
});
