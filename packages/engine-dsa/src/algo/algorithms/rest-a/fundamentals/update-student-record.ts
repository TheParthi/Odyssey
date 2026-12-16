import { word } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly rollNumber: number;
  readonly name: string;
}

interface Student {
  readonly roll: number;
  readonly name: string;
}

const header = solveNote(
  'builds a Student record whose roll field holds rollNumber and whose name field holds name, and returns it',
  'rollNumber and name, the two values the record must hold',
  'A JavaScript object with named properties plays the part of a C++ struct.',
  'Grouping values that belong together, such as a student\'s roll number and name.',
);

function field(rec: unknown, key: 'roll' | 'name'): string {
  if (rec === null || typeof rec !== 'object') return '';
  const x = (rec as Record<string, unknown>)[key];
  return typeof x === 'number' || typeof x === 'string' ? S(x) : '';
}

/** The record's two fields, filled or still empty. */
function picture(v: Vars): Viz {
  const rec = v['student'] ?? v['record'];
  const rows: string[][] = [
    [field(rec, 'roll'), 'int'],
    [field(rec, 'name'), 'string'],
  ];
  return gridViz(rows, {
    rowLabels: ['student.roll', 'student.name'],
    colLabels: ['value', 'type'],
    tones: rows.map((r) => [r[0] === '' ? ('muted' as const) : ('on' as const), 'plain' as const]),
    depsLabel: 'the two fields of one Student record',
  });
}

export const updateStudentRecord = problem<In, Student>({
  id: 'update-student-record',
  title: 'Update Student Record',
  source: restCredit(1250, 'Update Student Record', [tufPage('custom-data-type-cpp-1', 'Update Student Record')]),
  family: 'math',
  catalogueIds: ['t1250'],
  fields: [
    { name: 'rollNumber', label: 'Roll number', hint: 'A whole number from 1 to 100.' },
    { name: 'name', label: 'Name', hint: '1 to 20 English letters, upper or lower case.' },
  ],
  limits: 'rollNumber from 1 to 100 as in the original; name of 1–20 English letters (the original allows up to 100).',
  parse(raw): Parsed<In> {
    const r = intValue(raw['rollNumber'], 'rollNumber', 1, 100);
    if (!r.ok) return r;
    const n = word(raw['name'], 'name', { min: 1, max: 20, alphabet: /^[A-Za-z]+$/, describe: 'English letters A–Z and a–z' });
    if (!n.ok) return n;
    return { ok: true, input: { rollNumber: r.input, name: n.input } };
  },
  oracle({ rollNumber, name }) {
    return Object.fromEntries([['roll', rollNumber], ['name', name]]) as unknown as Student;
  },
  format: (o) => `roll = ${S(o.roll)}\nname = ${o.name}`,
  pic: picture,
  brute: {
    name: 'Start with an empty record and add the fields one at a time',
    idea: 'Create an empty object, then assign student.roll and student.name in separate statements. It gives the right record, but until both lines run the record is half-built, and a misspelt field name would silently create a wrong field.',
    watch: ['rollNumber', 'name', 'student'],
    listing: `function solve({ rollNumber, name }) {
  const student = {};
  student.roll = rollNumber;
  student.name = name;
  return student;
}`,
    notes: [
      header,
      N(2, 'Creates an empty record called student.', 'The fields are added to it one by one on the next lines.', 'An empty object literal has no fields yet.', 'In C++ this is declaring Student s; with its fields not yet set.', 'Declaring a struct variable before filling it in.'),
      N(3, 'Sets the roll field to rollNumber.', 'The record must carry the student\'s roll number.', 'Dot notation writes the value under the exact name roll.', 'The field must be called roll exactly, or the checker will not find it.', 'Assigning one member of a struct, s.roll = rollNumber.'),
      N(4, 'Sets the name field to name.', 'The record must also carry the student\'s name.', 'Dot notation stores the text under the field name.', 'Only now is the record complete; before this line it was half-built.', 'Assigning a second member of a struct.'),
      N(5, 'Returns the filled record.', 'The caller reads both fields from the returned record.', 'The object now holds roll and name with the given values.', 'C++ returns the struct by value, copying both fields out.', 'Handing a finished record back to its caller.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two field assignments on one record; the name is stored, not copied character by character here.' },
  },
  optimal: {
    name: 'A createStudent function that builds the whole record at once',
    idea: 'Write createStudent(r, n) that makes the record with both fields in one statement and returns it. The record is never half-built, the field names are written in one place, and any caller can make a Student the same way.',
    watch: ['rollNumber', 'name', 'r', 'n', 'record', 'student'],
    listing: `function solve({ rollNumber, name }) {
  function createStudent(r, n) {
    const record = { roll: r, name: n };
    return record;
  }
  const student = createStudent(rollNumber, name);
  return student;
}`,
    notes: [
      header,
      N(2, 'Enters createStudent with r, the roll number, and n, the name.', 'Building records in one function keeps the field names in one place.', 'r and n receive copies of rollNumber and name from the caller.', 'This mirrors Student createStudent(int rollNumber, string name) in C++.', 'Factory functions that build a record from its parts.'),
      N(3, 'Creates record with roll set to r and name set to n in one step.', 'Filling both fields together means the record is never half-built.', 'The object literal names each field and gives its value.', 'In C++ this is Student s{r, n}; or setting both members right away.', 'Aggregate initialisation of a small struct.'),
      N(4, 'Returns the finished record to the caller.', 'The caller needs the new record, not the function\'s local copy.', 'The object leaves the function with both fields set.', 'Returning by value is cheap for a two-field struct.', 'Ending a factory function.'),
      N(6, 'Calls createStudent with the given roll number and name.', 'This is the single place where the record is made.', 'The returned record is stored in student.', 'Calling a function rather than assigning fields inline lets every caller reuse it.', 'Building a record through a helper.'),
      N(7, 'Returns the record that createStudent built.', 'The checker reads student.roll and student.name from it.', 'student holds the record with both fields filled.', 'Nothing is changed after creation, so it can be returned as is.', 'Passing a built record on to the caller.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One record with two fields is built and returned, whatever the values are.' },
  },
  teaching: {
    statement: 'Define a record type Student with two fields: roll, a whole number, and name, a piece of text. Given a roll number and a name, create a Student whose roll field holds the roll number and whose name field holds the name, and return it. The type and field names must be exactly Student, roll and name.',
    inputFormat: 'rollNumber: a whole number from 1 to 100. name: 1 to 20 English letters, upper or lower case.',
    outputFormat: 'The returned record, shown as two lines: "roll = " followed by its roll field, then "name = " followed by its name field.',
    intuition: 'A struct is a box with labelled compartments. Making one means choosing the labels once (roll and name) and putting the right value in each compartment.',
    bruteForce: 'Create an empty record and assign each field in its own statement. It works but leaves a half-built record between the lines, and a typo in a field name creates a new field instead of an error.',
    optimal: 'A createStudent function that builds the record with both fields in one expression and returns it. Constant time and space.',
    edgeCases: ['A one-letter name such as "Q", the shortest allowed.', 'Roll numbers at the ends of the range, 1 and 100.', 'Names with mixed case keep their exact letters.'],
    mistakes: ['Naming a field rollNumber or Name instead of roll and name, so the checker cannot read it.', 'Swapping the two values, putting the name in roll.', 'Returning before setting every field, leaving one at its default.'],
    hints: ['What two pieces of information belong to one student?', 'Which names must the fields have exactly?', 'Can you set both fields in a single statement?'],
    interview: 'Explain the difference between a struct (public fields, plain data) and a class (usually private data with methods) in C++, and why aggregate initialisation such as Student{roll, name} avoids half-built objects. Mention constructors as the way to enforce that every field is set.',
  },
  examples: [
    { name: 'Typical student', raw: { rollNumber: '41', name: 'Meera' }, why: 'A mid-range roll number and a capitalised name show both fields set.' },
    { name: 'One-letter name', raw: { rollNumber: '1', name: 'Q' }, why: 'The shortest name and the smallest roll number, the edge cases of both fields.' },
    { name: 'Mixed case', raw: { rollNumber: '100', name: 'vanDerBerg' }, why: 'The largest roll number and a name whose mixed case must be kept exactly.' },
  ],
  generate(rand) {
    const len = rand() < 0.2 ? 1 : randInt(rand, 1, 12);
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let nm = '';
    for (let k = 0; k < len; k++) nm += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    return { rollNumber: S(randInt(rand, 1, 100)), name: nm };
  },
});
