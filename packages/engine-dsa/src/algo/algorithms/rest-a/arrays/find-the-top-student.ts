import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface Student {
  readonly name: string;
  readonly marks: number;
}

interface In {
  readonly students: ReadonlyArray<Student>;
}

const header = solveNote(
  'returns the record of the student with the highest marks, taking the earliest one when several tie',
  'students, a list of {name, marks} records in their given order',
  'A plain function over a list of records; the answer is one of the records themselves.',
  'Picking the best entry of a list by one field, such as a topper, a best seller or a fastest lap.',
);

const MARK = /^\d{1,3}(\.\d{1,6})?$/;
const NAME = /^[A-Za-z]{1,12}$/;

/** One row per student; the row being read is lit and the current best is marked done. */
function table(students: ReadonlyArray<Student>, cur: unknown, best: number): Viz {
  const rows = students.map((s) => [s.name, S(s.marks)]);
  const c = typeof cur === 'number' && cur < students.length ? cur : -1;
  return gridViz(rows, {
    rowLabels: students.map((_, k) => `[${S(k)}]`),
    colLabels: ['name', 'marks'],
    tones: rows.map((_, k) => (k === best ? ['done' as const, 'done' as const] : k === c ? ['on' as const, 'on' as const] : ['plain' as const, 'plain' as const])),
    current: c >= 0 ? [c, 1] : null,
    depsLabel: 'marks decide; the earlier row wins a tie',
  });
}

function bestIndex(students: ReadonlyArray<Student>, best: unknown): number {
  if (best === null || typeof best !== 'object') return -1;
  return students.findIndex((s) => s.name === (best as Student).name && s.marks === (best as Student).marks);
}

export const findTheTopStudent = problem<In, Student>({
  id: 'find-the-top-student',
  title: 'Find the Top Student',
  source: restCredit(1449, 'Find the Top Student', [tufPage('find-the-top-student', 'Find the Top Student')]),
  family: 'array',
  catalogueIds: ['t1449'],
  fields: [
    { name: 'names', label: 'Names', hint: '1 to 8 names, each 1 to 12 English letters, separated by spaces or commas.' },
    { name: 'marks', label: 'Marks', hint: 'One mark per name, from 0 to 100, with at most six decimal places (for example 72.5).' },
  ],
  limits: '1 to 8 students here (the original allows 1 to 10^4); names of 1–12 English letters (the original allows 50); marks from 0 to 100 with at most six decimal places.',
  parse(raw): Parsed<In> {
    const nt = (raw['names'] ?? '').trim();
    if (nt === '') return err('names', 'Enter at least one name.');
    const names = nt.split(/[\s,]+/).filter((p) => p.length > 0);
    for (const n of names) if (!NAME.test(n)) return err('names', `"${n}" is not a name of 1 to 12 English letters.`);
    if (names.length > 8) return err('names', `${S(names.length)} names is over the limit of 8.`);
    const mt = (raw['marks'] ?? '').trim();
    if (mt === '') return err('marks', 'Enter one mark per name.');
    const parts = mt.split(/[\s,]+/).filter((p) => p.length > 0);
    for (const p of parts) if (!MARK.test(p) || Number(p) > 100) return err('marks', `"${p}" is not a mark from 0 to 100 with at most six decimal places.`);
    if (parts.length !== names.length) return err('marks', `Give exactly one mark per name: ${S(names.length)} expected, ${S(parts.length)} given.`);
    return { ok: true, input: { students: names.map((name, k) => ({ name, marks: Number(parts[k] ?? '0') })) } };
  },
  oracle({ students }) {
    const ranked = [...students].sort((a, b) => b.marks - a.marks);
    const top = ranked[0] ?? { name: '', marks: 0 };
    return { name: top.name, marks: top.marks };
  },
  format: (o) => `name = ${o.name}, marks = ${S(o.marks)}`,
  pic(v: Vars, input) {
    return table(input.students, v['i'], bestIndex(input.students, v['best']));
  },
  brute: {
    name: 'Two passes: find the top mark, then its first owner',
    idea: 'First walk the whole list only to learn the highest mark. Then walk it again from the front and return the first student whose marks equal that highest mark. The second pass from the front settles ties in favour of the earlier student, at the cost of reading the list twice.',
    watch: ['highest', 'i', 'j'],
    pic(v: Vars, input) {
      const h = v['highest'];
      const j = v['j'];
      const hit = typeof j === 'number' && input.students[j]?.marks === h ? j : -1;
      return table(input.students, typeof j === 'number' ? j : v['i'], hit);
    },
    listing: `function solve({ students }) {
  let highest = -1;
  for (let i = 0; i < students.length; i++) {
    highest = Math.max(highest, students[i].marks);
  }
  for (let j = 0; j < students.length; j++) {
    if (students[j].marks === highest) {
      return students[j];
    }
  }
}`,
    notes: [
      header,
      N(2, 'Starts the highest mark below any real mark.', 'Marks are at least 0, so -1 is beaten by the first student.', 'A let variable that the first loop raises step by step.', 'Starting from students[0].marks also works because n is at least 1.', 'Initialising a running maximum with a value nothing can be below.'),
      N(3, 'First pass: visits every student once.', 'The top mark is only known after every mark has been seen.', 'i runs from 0 to n - 1.', 'Math.max(...marks) does the same in one call, hiding the loop.', 'Finding a maximum by scanning.'),
      N(4, 'Raises highest if this student scored more.', 'After the pass, highest is the largest mark in the class.', 'Math.max keeps the larger of the old best and this student\'s marks.', 'An if with > would do the same and could also remember the position.', 'Updating a running maximum.'),
      N(6, 'Second pass: walks the list again from the front.', 'The earliest student with the top mark must win a tie, so the search starts at position 0.', 'j runs from 0 upwards and the loop stops at the first match.', 'Walking from the back would hand ties to the last student, which is wrong.', 'Locating the first element equal to a known value.'),
      N(7, 'Checks whether student j has the top mark.', 'Any student with exactly the top mark is a candidate; the first one wins.', 'Exact equality is safe because highest was copied from one of these marks.', 'Comparing with a tolerance is needed only when values are computed, not copied.', 'Matching against a value found earlier.'),
      N(8, 'Returns the first student holding the top mark.', 'The whole record, name and marks, is the answer.', 'Returning ends both the loop and the function.', 'Returning only the name would lose the marks the task asks for.', 'Early exit once the first match is found.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes over n students, 2n reads in the worst case, and only the running maximum and loop counters are stored.' },
  },
  optimal: {
    name: 'One pass with a strict comparison',
    idea: 'Keep the best student seen so far, starting with the first one. Walk the rest of the list and replace the best only when a student scores strictly more. Because an equal score never replaces it, the earliest of several tied students stays as the answer.',
    watch: ['best', 'i'],
    listing: `function solve({ students }) {
  let best = students[0];
  for (let i = 1; i < students.length; i++) {
    if (students[i].marks > best.marks) {
      best = students[i];
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Takes the first student as the best so far.', 'There is always at least one student, and the first one wins until someone beats it.', 'best holds a reference to the record at position 0.', 'Starting with null would need an extra null check on every step.', 'Seeding a running best with the first element.'),
      N(3, 'Visits the students after the first one.', 'Each later student may beat the current best.', 'i starts at 1 because position 0 is already the best.', 'Starting at 0 also works; it just compares the first student with itself.', 'One left-to-right scan for a maximum.'),
      N(4, 'Checks whether student i scored strictly more than the best.', 'Strictly more keeps the earlier student on a tie, as the task requires.', 'A > comparison of two numbers with decimals.', 'Using >= would hand a tie to the later student, which is wrong.', 'Choosing the tie-break by the comparison operator.'),
      N(5, 'Makes student i the new best.', 'A higher mark means this student now leads the class.', 'best now refers to student i\'s record; nothing is copied.', 'Storing the index instead and reading the record at the end is equivalent.', 'Updating a running best together with its record.'),
      N(8, 'Returns the best student\'s record.', 'After the loop it is the earliest student with the highest marks.', 'The record holds both the name and the marks.', 'Returning a copy is only needed if the caller will change it.', 'Returning the winner of a scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the students with one comparison each; only the best reference and the loop counter are kept.' },
  },
  teaching: {
    statement: 'A class list gives each student a name made of letters and a mark between 0 and 100 that may have decimals. Return the full record, name and mark, of the student with the highest mark. If several students share the highest mark, return the one who comes earliest in the list. The list always has at least one student.',
    inputFormat: 'names: the student names in list order. marks: one mark per name, in the same order.',
    outputFormat: 'The chosen student, shown as "name = …, marks = …".',
    intuition: 'This is finding a maximum, except that the answer is the whole record and ties have a rule. Scanning from the front and replacing only on a strictly higher mark makes the earliest student win any tie automatically.',
    bruteForce: 'Find the highest mark in one pass, then scan again from the front for the first student with that mark. Correct and O(n), but it reads the list twice.',
    optimal: 'One pass keeping the best record so far, replacing it only on a strictly greater mark. O(n) time and O(1) memory.',
    edgeCases: ['Only one student (n = 1): that student is the answer.', 'Two or more students tie for the top mark: the earliest wins.', 'Every student has 0 marks: the first student is returned.', 'The top student is the last one in the list.'],
    mistakes: ['Using >= in the comparison, which hands a tie to the later student.', 'Returning only the name or only the mark instead of the whole record.', 'Starting the best mark at 0 and the best record at nothing, then returning nothing when every mark is 0.', 'Sorting with an unstable sort, which may lose the original order of tied students.'],
    hints: ['How do you find the largest number in a list in one pass?', 'Which comparison operator keeps the earlier of two equal marks?'],
    interview: 'Say the tie rule out loud before coding and point to the strict > that enforces it. A follow-up may ask for all top students, or the top k, which calls for collecting ties or a heap of size k.',
  },
  examples: [
    { name: 'Clear winner in the middle', raw: { names: 'Meera Arjun Kavya', marks: '71.5 88 64.25' }, why: 'Arjun has the single highest mark, 88; the earlier Meera is replaced when Arjun is reached.' },
    { name: 'Tie at the top', raw: { names: 'Ravi Sana Tom', marks: '90 90 85' }, why: 'Ravi and Sana both have 90; Ravi comes first, so Ravi is returned.' },
    { name: 'Single student', raw: { names: 'Zoya', marks: '55.5' }, why: 'With n = 1 the only student is the answer and the loop never runs.' },
    { name: 'Best is last', raw: { names: 'Ada Ben Cy Dev', marks: '0 12.000001 12 99.9' }, why: 'Marks rise towards the end, so the best changes twice and Dev wins; 12.000001 beats 12.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 2, 8);
    const letters = 'abcdefghijklmnopqrstuvwxyz';
    const names: string[] = [];
    for (let k = 0; k < n; k++) {
      const len = randInt(rand, 1, 6);
      let w = '';
      for (let c = 0; c < len; c++) w += letters[randInt(rand, 0, 25)] ?? 'a';
      names.push(w.charAt(0).toUpperCase() + w.slice(1));
    }
    const pool = rand() < 0.4;
    const marks = names.map((): string => (pool ? S([60, 75, 90][randInt(rand, 0, 2)] ?? 60) : rand() < 0.5 ? S(randInt(rand, 0, 100)) : `${S(randInt(rand, 0, 99))}.${S(randInt(rand, 1, 99))}`));
    return { names: names.join(' '), marks: marks.join(' ') };
  },
});
