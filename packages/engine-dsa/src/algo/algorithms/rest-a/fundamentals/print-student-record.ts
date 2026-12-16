import { word } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly roll: number;
  readonly name: string;
}

const header = solveNote(
  'prints the name and then the roll number of a Student record that is reached through a pointer',
  'roll and name, the two fields of the record stored in memory',
  'JavaScript has no raw pointers, so memory is an array of records and a pointer is an index into it.',
  'Any function that receives a struct by pointer to avoid copying it.',
);

function cell(x: unknown): string {
  return typeof x === 'number' || typeof x === 'string' ? S(x) : '';
}

function fieldOf(rec: unknown, key: 'roll' | 'name'): string {
  if (rec === null || typeof rec !== 'object') return '';
  return cell((rec as Record<string, unknown>)[key]);
}

/** The record in memory, the pointer, and whatever has been read out so far. */
function picture(v: Vars): Viz {
  const mem = Array.isArray(v['memory']) ? (v['memory'] as unknown[]) : [];
  const rec = mem[0];
  const extra: [string, string][] = [];
  for (const k of ['p', 'ptr', 'first', 'second']) if (v[k] !== undefined) extra.push([k, cell(v[k])]);
  if (v['copy'] !== undefined) {
    extra.push(['copy.name', fieldOf(v['copy'], 'name')]);
    extra.push(['copy.roll', fieldOf(v['copy'], 'roll')]);
  }
  if (Array.isArray(v['lines'])) extra.push(['lines', (v['lines'] as unknown[]).map(cell).join(' | ')]);
  const rows: string[][] = [[fieldOf(rec, 'roll')], [fieldOf(rec, 'name')], ...extra.map(([, x]) => [x])];
  return gridViz(rows, {
    rowLabels: ['memory[0].roll', 'memory[0].name', ...extra.map(([k]) => k)],
    colLabels: ['holds'],
    tones: rows.map((r) => [r[0] === '' ? ('muted' as const) : ('on' as const)]),
    depsLabel: 'the record lives at address 0; a pointer holds that address',
  });
}

export const printStudentRecord = problem<In, string>({
  id: 'print-student-record',
  title: 'Print Student Record',
  source: restCredit(1251, 'Print Student Record', [tufPage('custom-data-type-cpp-2', 'Print Student Record')]),
  family: 'math',
  catalogueIds: ['t1251'],
  fields: [
    { name: 'roll', label: 'Roll number', hint: 'A whole number from 1 to 100.' },
    { name: 'name', label: 'Name', hint: '1 to 20 English letters, upper or lower case.' },
  ],
  limits: 'roll from 1 to 100 as in the original; name of 1–20 English letters (the original allows up to 100).',
  parse(raw): Parsed<In> {
    const r = intValue(raw['roll'], 'roll', 1, 100);
    if (!r.ok) return r;
    const n = word(raw['name'], 'name', { min: 1, max: 20, alphabet: /^[A-Za-z]+$/, describe: 'English letters A–Z and a–z' });
    if (!n.ok) return n;
    return { ok: true, input: { roll: r.input, name: n.input } };
  },
  oracle({ roll, name }) {
    return `${name}\n${S(roll)}`;
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Copy the whole record out of memory, then print the copy',
    idea: 'Follow the pointer once and copy both fields into a local record (what passing the struct by value does), then print the copy\'s name and roll on separate lines. Correct, but it copies the whole record, which for a long name means copying every character.',
    watch: ['memory', 'p', 'copy', 'lines'],
    listing: `function solve({ roll, name }) {
  const memory = [{ roll, name }];
  const p = 0;
  const copy = { roll: memory[p].roll, name: memory[p].name };
  const lines = [];
  lines.push(copy.name);
  lines.push(String(copy.roll));
  return lines.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Stores the Student record in memory at address 0.', 'A pointer only makes sense if the record lives somewhere it can point to.', 'An array holding one object stands in for memory with one struct.', 'Passing the values directly would skip the pointer the problem is about.', 'Modelling memory to show pointers to structs.'),
      N(3, 'Sets the pointer p to 0, the address of the record.', 'The function is handed this address, not the record itself.', 'The index of the record in memory plays the role of its address.', 'In C++ the caller passes &student, a Student pointer.', 'Passing a struct by its address.'),
      N(4, 'Copies both fields of the record at p into a local record copy.', 'The brute force works on its own copy, as pass-by-value would.', 'memory[p].roll and memory[p].name follow the pointer and read each field.', 'Copying is wasted work: the fields could be read where they are.', 'What happens when a struct is passed by value instead of by pointer.'),
      N(5, 'Starts an empty list of output lines.', 'The name and the roll number go on separate lines.', 'An empty array collects the lines in print order.', 'Collecting lines first keeps the newline handling in one place.', 'Building multi-line output.'),
      N(6, 'Adds the copied name as the first line.', 'The name must be printed before the roll number.', 'copy.name is the text field of the local record.', 'Printing roll first is the most common slip in this exercise.', 'Writing fields in a required order.'),
      N(7, 'Adds the copied roll number, as text, as the second line.', 'The roll number goes on the line after the name.', 'String turns the number into its decimal text.', 'Converting here keeps every line a piece of text.', 'Printing a numeric field.'),
      N(8, 'Returns the two lines joined by a newline.', 'The output is the name, a line break, then the roll number.', 'join with a newline puts the break between the lines only.', 'The C++ function prints with cout; returning lets the tests compare.', 'Producing line-by-line output.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Copying the record copies the name, L characters long, before the two fields are printed.' },
  },
  optimal: {
    name: 'Read each field straight through the pointer',
    idea: 'Write printStudent(ptr) that follows the pointer for each field it needs: ptr->name first, then ptr->roll, and prints them on separate lines. No copy of the record is made; the fields are read where they live.',
    watch: ['memory', 'p', 'ptr', 'first', 'second'],
    listing: `function solve({ roll, name }) {
  const memory = [{ roll, name }];
  const p = 0;
  function printStudent(ptr) {
    const first = memory[ptr].name;
    const second = memory[ptr].roll;
    return first + '\\n' + String(second);
  }
  return printStudent(p);
}`,
    notes: [
      header,
      N(2, 'Stores the Student record in memory at address 0.', 'The function must reach the record through its address.', 'An array with one object models memory holding one struct.', 'Keeping the record in memory makes the pointer meaningful.', 'Modelling a struct that lives in the caller\'s memory.'),
      N(3, 'Sets the pointer p to 0, the address of the record.', 'printStudent is handed this address rather than a copy.', 'The record\'s index in memory is its address in this model.', 'In C++ this is &student, of type Student*.', 'Passing a large struct cheaply by address.'),
      N(4, 'Enters printStudent with ptr, the address of the record.', 'Taking a pointer avoids copying the record into the function.', 'ptr is a copy of the address, but it leads to the same record.', 'The C++ signature is void printStudent(Student* student).', 'Read-only access to a struct through a pointer.'),
      N(5, 'Reads the name field through the pointer into first.', 'The name is printed first, so it is read first.', 'memory[ptr].name is ptr->name: follow the address, pick the field.', 'The arrow operator is shorthand for (*ptr).name.', 'Reading a member through a struct pointer.'),
      N(6, 'Reads the roll field through the pointer into second.', 'The roll number is printed on the line after the name.', 'memory[ptr].roll is ptr->roll, the integer field.', 'Reading the field directly avoids copying the whole record.', 'Reading a second member through the same pointer.'),
      N(7, 'Returns the name, a newline, then the roll number as text.', 'This is exactly what the function prints: two lines in that order.', 'String turns the number into text before joining.', 'The C++ version prints each with cout and endl; returning lets the tests compare.', 'Formatting a record as line-by-line output.'),
      N(9, 'Calls printStudent with the address of the record and returns its output.', 'The caller hands over the pointer, not the record.', 'p is passed; the function reads both fields through it.', 'Passing the record itself would copy it, as the brute force does.', 'Calling a function that takes a struct pointer.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two field reads through the pointer and no copy of the record, apart from writing the output itself.' },
  },
  teaching: {
    statement: 'A Student record has two fields: roll, a whole number, and name, a piece of text. A function receives a pointer to one such record. Print the student\'s name on the first line and the roll number on the second line.',
    inputFormat: 'roll: a whole number from 1 to 100. name: 1 to 20 English letters, upper or lower case. Together they form the record the pointer points to.',
    outputFormat: 'Two lines: the name, then the roll number.',
    intuition: 'A pointer to a struct is the record\'s address. Following it to a field (ptr->name) reads that field where it lives, so there is no need to copy the whole record first.',
    bruteForce: 'Copy the record out of memory into a local copy, as passing it by value would, then print the copy\'s name and roll number. Correct, but copying a long name costs time and memory.',
    optimal: 'Read ptr->name and ptr->roll directly through the pointer and print them on two lines. Constant work besides the output itself.',
    edgeCases: ['A one-letter name, the shortest allowed, still gets its own line.', 'Roll numbers 1 and 100, the ends of the range.', 'Mixed-case names are printed exactly as stored.'],
    mistakes: ['Printing the roll number before the name.', 'Writing ptr.name instead of ptr->name on a pointer, which does not compile in C++.', 'Putting both fields on one line instead of two.'],
    hints: ['Which field comes first in the output?', 'How do you reach a field when all you have is the record\'s address?', 'Is there any need to copy the record before printing it?'],
    interview: 'Explain the arrow operator: ptr->field is (*ptr).field. Mention why structs are passed by pointer or const reference (no copy), and that a const Student* (or const Student&) documents that the function only reads the record.',
  },
  examples: [
    { name: 'Typical record', raw: { roll: '58', name: 'Tanvi' }, why: 'An ordinary record: the name prints on the first line and the roll on the second.' },
    { name: 'One-letter name', raw: { roll: '1', name: 'Z' }, why: 'The shortest name and the smallest roll number, the edge cases of both fields.' },
    { name: 'Mixed case, top roll', raw: { roll: '100', name: 'oKonkwo' }, why: 'The largest roll number and a name whose odd capitals must be kept exactly.' },
  ],
  generate(rand) {
    const len = rand() < 0.2 ? 1 : randInt(rand, 1, 12);
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let nm = '';
    for (let k = 0; k < len; k++) nm += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    return { roll: S(randInt(rand, 1, 100)), name: nm };
  },
});
