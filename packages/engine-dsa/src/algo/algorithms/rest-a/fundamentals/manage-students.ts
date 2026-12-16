import { err } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly roll: number[];
  readonly names: string[];
}

interface Student {
  readonly roll: number;
  readonly name: string;
}

const header = solveNote(
  'builds an array of n Student records, pairing roll[i] with names[i] for every i, and returns it',
  'roll and names, two lists of the same length n',
  'JavaScript objects with named properties play the part of C++ structs; the array holds them in order.',
  'Turning parallel lists into one list of records, as when loading a table of students.',
);

function cell(x: unknown): string {
  return typeof x === 'number' || typeof x === 'string' ? S(x) : '';
}

/** One row per student: the record built so far, the current index highlighted. */
function picture(v: Vars, input: In): Viz {
  const list = Array.isArray(v['students']) ? (v['students'] as unknown[]) : [];
  const rows: string[][] = input.roll.map((r, k) => {
    const rec = list[k];
    const o = rec !== null && typeof rec === 'object' ? (rec as Record<string, unknown>) : {};
    return [S(r), input.names[k] ?? '', cell(o['roll']), cell(o['name'])];
  });
  const i = v['i'];
  const cur = typeof i === 'number' && i < rows.length ? i : null;
  return gridViz(rows, {
    rowLabels: rows.map((_, k) => `[${S(k)}]`),
    colLabels: ['roll[i]', 'names[i]', 'students[i].roll', 'students[i].name'],
    tones: rows.map((r, k) => r.map((x, c) => (c >= 2 && x === '' ? ('muted' as const) : k === cur ? ('on' as const) : ('plain' as const)))),
    current: cur === null ? null : [cur, 2],
    depsLabel: 'input lists on the left, the records being built on the right',
  });
}

function nameList(raw: string | undefined): Parsed<string[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return err('names', 'Enter at least one name, separated by spaces or commas.');
  if (parts.length > 8) return err('names', `${S(parts.length)} names is over the limit of 8.`);
  for (const p of parts) {
    if (!/^[A-Za-z]+$/.test(p)) return err('names', `"${p}" is not made of English letters only.`);
    if (p.length > 12) return err('names', `"${p}" is longer than 12 letters.`);
  }
  return { ok: true, input: parts };
}

function randName(rand: () => number): string {
  const len = rand() < 0.2 ? 1 : randInt(rand, 1, 8);
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let s = '';
  for (let k = 0; k < len; k++) s += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
  return s;
}

export const manageStudents = problem<In, Student[]>({
  id: 'manage-students',
  title: 'Manage Students',
  source: restCredit(1252, 'Manage Students', [tufPage('custom-data-type-cpp-3', 'Manage Students')]),
  family: 'array',
  catalogueIds: ['t1252'],
  fields: [
    { name: 'roll', label: 'Roll numbers', hint: '1 to 8 whole numbers from 1 to 100, separated by spaces or commas.' },
    { name: 'names', label: 'Names', hint: 'As many names as roll numbers, each 1 to 12 English letters, separated by spaces or commas.' },
  ],
  limits: '1–8 students (the original gives no smaller cap than its arrays), roll numbers from 1 to 100 as in the original, names of 1–12 English letters (the original allows up to 100).',
  parse(raw): Parsed<In> {
    const r = intList(raw['roll'], 'roll', { min: 1, max: 8, lo: 1, hi: 100 });
    if (!r.ok) return r;
    const n = nameList(raw['names']);
    if (!n.ok) return n;
    if (n.input.length !== r.input.length) return err('names', `There are ${S(r.input.length)} roll numbers but ${S(n.input.length)} names; give one name per roll number.`);
    return { ok: true, input: { roll: r.input, names: n.input } };
  },
  oracle({ roll, names }) {
    return names.map((nm, k): Student => ({ name: nm, roll: roll[k] ?? 0 }));
  },
  format: (o) => o.map((s) => `${S(s.roll)} ${s.name}`).join('\n'),
  pic: picture,
  brute: {
    name: 'Make n blank records, then fill one field per pass',
    idea: 'First create n blank Student records, then walk the array once to copy every roll number in, and once more to copy every name in. The result is right, but the array is touched three times and holds half-filled records between the passes.',
    watch: ['n', 'students', 'i'],
    listing: `function solve({ roll, names }) {
  const n = roll.length;
  const students = [];
  for (let i = 0; i < n; i++) {
    students.push({ roll: 0, name: '' });
  }
  for (let i = 0; i < n; i++) {
    students[i].roll = roll[i];
  }
  for (let i = 0; i < n; i++) {
    students[i].name = names[i];
  }
  return students;
}`,
    notes: [
      header,
      N(2, 'Sets n to the number of students.', 'Every loop below runs once per student.', 'roll.length equals names.length, since the lists are paired.', 'In C++ n arrives as its own argument beside the two arrays.', 'Sizing work from the length of parallel lists.'),
      N(3, 'Starts an empty array for the records.', 'The records are appended to it in student order.', 'An empty array grows as blank records are pushed.', 'In C++ this is new Student[n], allocated before the loops.', 'Allocating storage for a list of structs.'),
      N(4, 'Loops i over the n students to create their blank records.', 'Each student needs a record before any field can be set.', 'i runs from 0 to n - 1.', 'Creating all records first is what makes this approach take three passes.', 'Pre-allocating records before filling them.'),
      N(5, 'Appends a blank record with roll 0 and an empty name.', 'Later passes write the real values into these blanks.', 'The object literal sets both fields to placeholder values.', 'Blank values would be visible if a later pass were skipped by mistake.', 'Default-initialising struct fields.'),
      N(7, 'Loops i over the students a second time, for roll numbers.', 'This pass fills only the roll field of every record.', 'The same index i pairs records with roll[i].', 'A separate pass per field is simple but repeats the walk.', 'Column-by-column filling of a table.'),
      N(8, 'Copies roll[i] into the roll field of record i.', 'Record i belongs to the student at position i in both lists.', 'students[i].roll is written with the matching roll number.', 'Using the same index keeps each roll with its own name.', 'Pairing parallel arrays by position.'),
      N(10, 'Loops i over the students a third time, for names.', 'This pass fills the name field that is still empty.', 'i again runs from 0 to n - 1.', 'Merging this pass with the previous one is the optimal approach.', 'A second column-by-column pass.'),
      N(11, 'Copies names[i] into the name field of record i.', 'The record now holds both the roll number and the name.', 'students[i].name is written with the matching name.', 'Index i, not a fresh counter, keeps the pairing right.', 'Completing a record from parallel lists.'),
      N(13, 'Returns the array of filled records.', 'The caller lists each record as roll number then name.', 'students holds n complete records in input order.', 'In C++ the function returns the Student pointer to the array.', 'Handing back a built array of structs.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Three passes of n steps each is still linear; the array holds n records.' },
  },
  optimal: {
    name: 'One pass: build each record whole and append it',
    idea: 'Walk the two lists together once. At index i build a complete record with roll[i] and names[i] in one statement and append it. Each record is created with its real values, never as a blank, and the lists are read once.',
    watch: ['n', 'students', 'i', 'student'],
    listing: `function solve({ roll, names }) {
  const n = roll.length;
  const students = [];
  for (let i = 0; i < n; i++) {
    const student = { roll: roll[i], name: names[i] };
    students.push(student);
  }
  return students;
}`,
    notes: [
      header,
      N(2, 'Sets n to the number of students.', 'The single loop below runs once per student.', 'roll.length is the shared length of the two lists.', 'In C++ n is passed beside the two arrays.', 'Sizing a loop over parallel lists.'),
      N(3, 'Starts an empty array for the records.', 'Each finished record is appended in input order.', 'An empty array grows by one record per pass.', 'In C++ the array would be new Student[n], filled by index.', 'Allocating the result list of structs.'),
      N(4, 'Loops i over the positions 0 to n - 1.', 'Position i in both lists describes the same student.', 'One index walks both lists together.', 'A single pass is enough because each record needs only position i.', 'Zipping two parallel lists.'),
      N(5, 'Builds a full record from roll[i] and names[i].', 'The record is complete the moment it exists.', 'The object literal sets roll and name together.', 'Setting both fields at once avoids blank placeholder values.', 'Aggregate-initialising a struct from paired values.'),
      N(6, 'Appends the record to the students array.', 'The array keeps the records in the same order as the input.', 'push adds the record at the end, at index i.', 'Appending in loop order keeps record i at position i.', 'Collecting built records into a list.'),
      N(8, 'Returns the array of records.', 'The caller lists each record as roll number then name.', 'students holds one complete record per student.', 'In C++ the function returns a pointer to the first Student.', 'Handing back a built array of structs.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass reads each pair once and appends one record; the result holds n records.' },
  },
  teaching: {
    statement: 'Two lists of the same length n are given: roll, the roll numbers, and names, the matching names, so roll[i] and names[i] describe the same student. Build an array of n Student records, where record i has roll field roll[i] and name field names[i], and return it. The type and fields must be named Student, roll and name.',
    inputFormat: 'roll: 1 to 8 whole numbers from 1 to 100. names: the same number of names, each 1 to 12 English letters.',
    outputFormat: 'One line per record, in order: its roll field, a space, then its name field.',
    intuition: 'The two lists are two columns of one table. Position i across both columns is one row, one student. Reading the columns together, row by row, gives each record in a single step.',
    bruteForce: 'Create n blank records, then fill every roll field in one pass and every name field in another. Three passes, with half-filled records in between.',
    optimal: 'One pass over i: build the record {roll: roll[i], name: names[i]} and append it. O(n) time, O(n) space for the result.',
    edgeCases: ['n = 1: a single record.', 'Repeated roll numbers or names are kept as separate records.', 'One-letter names, the shortest allowed.'],
    mistakes: ['Pairing roll[i] with names[i + 1], shifting every name by one.', 'Sorting one list but not the other, which breaks the pairing.', 'Returning a pointer to a local array in C++, which no longer exists after the return.'],
    hints: ['Which positions of the two lists belong to the same student?', 'How many passes over the lists do you really need?', 'Can you set both fields at the moment the record is created?'],
    interview: 'Discuss parallel arrays versus an array of structs: the struct keeps related values together and cannot drift out of step. Mention returning a std::vector<Student> instead of a raw pointer so the caller cannot leak or misuse the memory.',
  },
  examples: [
    { name: 'Three students', raw: { roll: '12 7 30', names: 'Asha Bilal Chen' }, why: 'Roll numbers out of order show that records follow input order, not roll order.' },
    { name: 'One student', raw: { roll: '100', names: 'X' }, why: 'n = 1 with the largest roll number and a one-letter name, the smallest case.' },
    { name: 'Repeats', raw: { roll: '5 5 1 9', names: 'Lea lea Ines Lea' }, why: 'A repeated roll number and repeated names stay as separate records, with case kept.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 1, 8);
    const r: number[] = [];
    const nm: string[] = [];
    for (let k = 0; k < n; k++) {
      r.push(randInt(rand, 1, 100));
      nm.push(randName(rand));
    }
    return { roll: r.join(' '), names: nm.join(' ') };
  },
});
