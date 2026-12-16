import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly students: [number, number][];
}

const MAX_ROWS = 10;

const header = solveNote(
  'returns the largest number of different students recorded on any one bench, or 0 when there are no records',
  'students, a list of [studentID, benchID] records',
  'A plain function is enough; the work is grouping records and counting.',
  'Group-and-count-distinct questions, such as the most different visitors to one shop.',
);

function parseRows(raw: string | undefined): Parsed<[number, number][]> {
  const parts = (raw ?? '').split(',').map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > MAX_ROWS) return err('students', `${S(parts.length)} records is over the limit of ${S(MAX_ROWS)}.`);
  const out: [number, number][] = [];
  for (const p of parts) {
    const m = /^(\d+)\s*:\s*(\d+)$/.exec(p);
    if (m === null) return err('students', `"${p}" should be studentID:benchID, like 7:2.`);
    const sid = Number(m[1]);
    const bid = Number(m[2]);
    if (sid < 1 || sid > 100) return err('students', `Student ID ${S(sid)} in "${p}" is outside 1 to 100.`);
    if (bid < 1 || bid > 100) return err('students', `Bench ID ${S(bid)} in "${p}" is outside 1 to 100.`);
    out.push([sid, bid]);
  }
  return { ok: true, input: out };
}

export const maximumStudentsOnASingleBench = problem<In, number>({
  id: 'maximum-students-on-a-single-bench',
  title: 'Maximum Students on a Single Bench',
  source: restCredit(815, 'Maximum Students on a Single Bench', [
    page('TakeUForward practice page: "Maximum Students on a Single Bench"', 'https://takeuforward.org/practice/dsa/maximum-students-on-a-single-bench'),
    doocs(3450, 'Maximum Students on a Single Bench'),
    leetcode('maximum-students-on-a-single-bench', 3450, 'Maximum Students on a Single Bench'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0815'],
  fields: [{ name: 'students', label: 'Records', hint: 'studentID:benchID pairs separated by commas, e.g. 4:1, 9:1, 4:2. IDs 1–100; 0 to 10 records (leave empty for none).' }],
  limits: '0–10 records; student and bench IDs 1–100. (The original allows up to 100 records.)',
  parse(raw): Parsed<In> {
    const r = parseRows(raw['students']);
    if (!r.ok) return r;
    return { ok: true, input: { students: r.input } };
  },
  oracle({ students }) {
    const unique = new Set(students.map(([s, b]) => `${S(b)}|${S(s)}`));
    const perBench: Record<string, number> = {};
    for (const key of unique) {
      const bench = key.split('|')[0] ?? '';
      perBench[bench] = (perBench[bench] ?? 0) + 1;
    }
    return Object.values(perBench).reduce((m, c) => (c > m ? c : m), 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const ids = input.students.map(([s]) => s);
    const i = typeof v['i'] === 'number' && v['i'] < ids.length ? v['i'] : null;
    if (v['benches'] instanceof Map) {
      const benches = v['benches'] as Map<number, Set<number>>;
      const table = [...benches].map(([b, set]) => [`bench ${S(b)}`, [...set].join(', ')] as const);
      const hot = typeof v['bench'] === 'number' ? `bench ${S(v['bench'])}` : null;
      return hashViz(ids, table, i, hot, null);
    }
    const seen = Array.isArray(v['seen']) ? (v['seen'] as number[]) : [];
    const hot = typeof v['bench'] === 'number' ? `bench ${S(v['bench'])}` : null;
    const table = hot === null ? [] : [[hot, seen.join(', ')] as const];
    const j = typeof v['j'] === 'number' && v['j'] < ids.length ? v['j'] : i;
    return hashViz(ids, table, j, hot, null);
  },
  brute: {
    name: 'Recount each record\'s bench from scratch',
    idea: 'For every record, take its bench and walk all records again, collecting the different students on that bench in a small list. The longest such list is the answer. The same bench is recounted once per record on it.',
    watch: ['best', 'i', 'bench', 'seen', 'j'],
    listing: `function solve({ students }) {
  let best = 0;
  for (let i = 0; i < students.length; i++) {
    const bench = students[i][1];
    const seen = [];
    for (let j = 0; j < students.length; j++) {
      if (students[j][1] === bench && !seen.includes(students[j][0])) {
        seen.push(students[j][0]);
      }
    }
    best = Math.max(best, seen.length);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0.', 'With no records, no bench has any student, so the answer is 0.', 'Any bench that appears has at least one student, so it replaces 0.', 'Starting at -1 would give the wrong answer for an empty list.', 'A running maximum with a safe starting value.'),
      N(3, 'Picks record i, whose bench will be counted.', 'Every bench that has a record is reached this way.', 'i walks every index of the records.', 'Listing the distinct benches first would avoid recounting a bench.', 'The outer loop of a recount-everything search.'),
      N(4, 'Reads the bench ID of record i.', 'This is the bench whose students are counted now.', 'The second number of the pair, students[i][1].', 'Destructuring const [, bench] = students[i] reads the same value.', 'Choosing the group to count.'),
      N(5, 'Starts an empty list, seen, of students on this bench.', 'The same student may be recorded on a bench more than once and must count once.', 'A plain array, checked with includes.', 'A Set makes the repeat check constant time.', 'Collecting distinct items without a hash set.'),
      N(6, 'Walks all records again with j.', 'Records for this bench can be anywhere in the list.', 'j runs from 0 to the last index.', 'Starting at i would miss records that came earlier.', 'A full rescan per candidate.'),
      N(7, 'Checks that record j is on this bench and its student is not counted yet.', 'Only new students on this bench add to the count.', 'Both tests must pass; includes scans the seen list.', 'Counting every matching record would count repeated records twice.', 'Filtering while removing duplicates.'),
      N(8, 'Adds the student to the seen list.', 'This student is new for this bench.', 'push appends the student ID.', 'Incrementing a counter would lose the information needed to skip repeats.', 'Recording a distinct item.'),
      N(11, 'Keeps the larger of best and this bench\'s count.', 'The answer is the largest bench count.', 'Math.max compares the two numbers.', 'An if (seen.length > best) does the same.', 'Updating a running maximum.'),
      N(13, 'Returns the largest number of different students on one bench.', 'Every bench with a record has been counted.', 'best is 0 when there were no records.', 'Returning the bench ID would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Each of the n records rescans all n records, and each includes check can scan up to n seen students. The seen list holds up to n IDs.' },
  },
  optimal: {
    name: 'Map each bench to a set of students',
    idea: 'One pass builds a map from bench ID to the set of student IDs recorded there; the set ignores repeated records by itself. The answer is the size of the largest set, or 0 if the map is empty.',
    watch: ['benches', 'i', 'student', 'bench', 'best', 'group'],
    listing: `function solve({ students }) {
  const benches = new Map();
  for (let i = 0; i < students.length; i++) {
    const [student, bench] = students[i];
    if (!benches.has(bench)) {
      benches.set(bench, new Set());
    }
    benches.get(bench).add(student);
  }
  let best = 0;
  for (const group of benches.values()) {
    best = Math.max(best, group.size);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map, benches, from bench ID to students.', 'Grouping records by bench in one pass avoids rescanning.', 'new Map() starts empty; bench IDs become keys.', 'An array of 101 sets indexed by bench ID works too, since IDs are small.', 'Grouping records by a key.'),
      N(3, 'Walks the records with i.', 'Every record must be placed in its bench\'s group.', 'i runs from 0 to the last index.', 'for…of with destructuring works too; the index helps the picture.', 'One pass that builds groups.'),
      N(4, 'Splits record i into student and bench.', 'Both parts are needed: the bench picks the group, the student goes in it.', 'Array destructuring names the two numbers.', 'Writing students[i][0] and students[i][1] each time reads worse.', 'Naming the parts of a record.'),
      N(5, 'Checks whether this bench has no group yet.', 'The first record for a bench must create its set.', 'Map.has is an average constant-time lookup.', 'benches.get(bench) ?? new Set() with a set call also works.', 'Creating a group on first sight.'),
      N(6, 'Creates an empty set of students for this bench.', 'A set keeps each student once, however many records repeat them.', 'Map.set stores the new empty set under the bench ID.', 'An array would need an includes check before every push.', 'Initialising a group.'),
      N(8, 'Adds the student to this bench\'s set.', 'Repeated records of the same student on the bench change nothing.', 'Set.add ignores a value that is already present.', 'Counting records instead would count repeats twice.', 'Distinct counting with a set.'),
      N(10, 'Starts best at 0.', 'With no records there are no groups, and the answer is 0.', 'Any real group has at least one student.', 'Math.max(...sizes) on an empty list gives -Infinity, which is wrong here.', 'A running maximum with a safe starting value.'),
      N(11, 'Takes each bench\'s group of students in turn.', 'The answer is the biggest group.', 'Map.values() yields the sets; bench IDs are not needed now.', 'Tracking the maximum during the first pass would also work.', 'Scanning the groups once built.'),
      N(12, 'Keeps the larger of best and this group\'s size.', 'The size of the set is the number of different students on that bench.', 'Set.size is the count of distinct members.', 'An if (group.size > best) does the same.', 'Updating a running maximum.'),
      N(14, 'Returns the largest number of different students on one bench.', 'Every bench\'s group has been compared.', 'best is still 0 when there were no records.', 'Returning the whole map would leave the counting to the caller.', 'The end of a group-and-count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass places each of the n records with constant-time map and set operations; the groups hold at most n student IDs in total.' },
  },
  teaching: {
    statement: 'A school logs which bench each student sat on as a list of [studentID, benchID] records. The same student may appear on several benches, and the same record may be logged more than once. Return the largest number of different students recorded on any single bench. If there are no records at all, return 0.',
    inputFormat: 'students: a list of records, each a pair of whole numbers [studentID, benchID]. The list may be empty.',
    outputFormat: 'One whole number: the most different students on a single bench, or 0 when the list is empty.',
    intuition: 'Group the records by bench, and inside each group keep each student only once. A hash map from bench to a hash set of students does both; the answer is the biggest set.',
    bruteForce: 'For every record, rescan all records to collect the different students on its bench in a list: O(n³) time in the worst case, O(n) memory.',
    optimal: 'One pass into a map of bench → set of students, then take the largest set size: O(n) time and O(n) memory.',
    edgeCases: ['No records at all → 0.', 'The same student logged twice on one bench counts once.', 'A student on two different benches counts once on each.', 'A single record → 1.'],
    mistakes: ['Counting records per bench instead of different students.', 'Returning -Infinity or crashing on an empty list by taking the max of nothing.', 'Keying the map by student instead of by bench.'],
    hints: ['Which records belong together when you count?', 'What structure stores each student only once without extra checks?'],
    interview: 'Ask whether repeated records are possible and what to return for no records. Then give the map-of-sets solution; because IDs are at most 100, an array of sets or a 100 × 100 boolean table also works.',
  },
  examples: [
    { name: 'Repeated record on the busiest bench', raw: { students: '11:3, 25:3, 11:3, 40:7, 52:3, 40:3, 25:7' }, why: 'Bench 3 has records for 11, 25, 11 again, 52 and 40: four different students. Bench 7 has two.' },
    { name: 'No records', raw: { students: '' }, why: 'The empty input: no bench has anyone, so the answer is 0.' },
    { name: 'One student everywhere', raw: { students: '8:1, 8:2, 8:3, 8:1' }, why: 'Each bench has the same single student, so the answer is 1, not the record count.' },
    { name: 'Two benches tie', raw: { students: '3:9, 6:9, 4:2, 1:2' }, why: 'Both benches have two different students; the answer is the count, 2.' },
  ],
  generate(rand) {
    const n = rand() < 0.1 ? 0 : randInt(rand, 1, MAX_ROWS);
    const sHi = rand() < 0.5 ? 4 : 100;
    const bHi = rand() < 0.5 ? 3 : 100;
    const rows = Array.from({ length: n }, () => `${S(randInt(rand, 1, sHi))}:${S(randInt(rand, 1, bHi))}`);
    return { students: rows.join(', ') };
  },
});
