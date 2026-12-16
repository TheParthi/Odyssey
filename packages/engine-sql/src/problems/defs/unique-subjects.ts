import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select teacher_id, count(distinct subject_id) as subjects
from timetable
group by teacher_id
order by teacher_id;`;

export const uniqueSubjects: SqlProblemDef = {
  id: 'unique-subjects',
  title: 'Unique subjects per teacher',
  catalogueIds: ['lc2356'],
  interpreted: true,
  area: 9,
  concepts: ['COUNT(DISTINCT …)', 'COUNT(*) vs COUNT(DISTINCT)', 'duplicate rows', 'GROUP BY'],
  tables: [
    {
      name: 'timetable',
      meaning: 'One row per class a teacher runs: the same subject can be taught to several sections.',
      columns: [
        { name: 'teacher_id', type: 'integer', meaning: 'Who teaches the class.' },
        { name: 'subject_id', type: 'integer', meaning: 'Which subject it is.' },
        { name: 'section', type: 'text', meaning: 'Which section of students it is taught to.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Teacher 1 teaches subject 2 to two sections: three classes but only two subjects. Counting rows gives the wrong answer.',
      rows: {
        timetable: [
          [1, 2, 'A'],
          [1, 2, 'B'],
          [1, 3, 'A'],
          [2, 1, 'A'],
          [2, 2, 'A'],
          [2, 3, 'B'],
          [2, 4, 'C'],
        ],
      },
    },
    {
      id: 'one-subject',
      name: 'One subject, many sections',
      why: 'Teacher 5 teaches the same subject to four sections. COUNT(DISTINCT) says 1; COUNT(*) says 4.',
      rows: {
        timetable: [
          [5, 9, 'A'],
          [5, 9, 'B'],
          [5, 9, 'C'],
          [5, 9, 'D'],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No classes scheduled',
      why: 'An empty timetable has no teachers to group, so the answer is empty — not a teacher with zero subjects.',
      rows: { timetable: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['teacher_id', 'subjects'], rows: [[1, 2], [2, 4]] },
    'one-subject': { columns: ['teacher_id', 'subjects'], rows: [[5, 1]] },
    empty: { columns: ['teacher_id', 'subjects'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each teacher and how many DIFFERENT subjects they teach.',
      why: 'A teacher with the same subject in two sections still teaches one subject; the question is about variety, not workload.',
      how: '`count(distinct subject_id)` collects the subject ids in the group, removes repeats, then counts what is left. For teacher 1: {2, 2, 3} becomes {2, 3}, which counts as 2.',
      alternatives: '`count(*)` counts classes (rows) instead: 3 for teacher 1. Grouping by teacher and subject first and then counting groups gives the same answer as DISTINCT.',
      tradeoff: 'DISTINCT inside COUNT is one clear expression; the two-step form is longer but shows the de-duplication as its own stage.',
      when: 'Counting unique values: distinct customers per product, distinct days with activity.',
    },
    {
      line: 2,
      what: 'Reads every class on the timetable.',
      why: 'Each row records one teacher–subject pairing, which is the evidence to count.',
      how: 'All rows go to GROUP BY; repeated teacher–subject pairs are kept here and de-duplicated only inside the count.',
      alternatives: '`from (select distinct teacher_id, subject_id from timetable) t` removes the repeats before grouping.',
      tradeoff: 'De-duplicating first makes a plain `count(*)` correct, at the cost of a subquery, which is outside the first-release curriculum.',
      when: 'Counting from a table that records repeated pairings.',
    },
    {
      line: 3,
      what: 'Makes one group per teacher.',
      why: 'The question asks for one count for each teacher.',
      how: 'All of a teacher’s classes land in one group; the sample has two groups, of 3 and 4 rows.',
      alternatives: 'Grouping by teacher and subject would make one group per pairing — the first step of the two-step form.',
      tradeoff: 'Grouping only by teacher keeps the result at one row per teacher, which is the shape the question wants.',
      when: 'Per-entity summaries: one row for each customer, product or teacher.',
    },
    {
      line: 4,
      what: 'Sorts by teacher id, for readability only, and ends the statement.',
      why: 'A stable order makes the result easy to read. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied to the grouped rows after SELECT.',
      alternatives: '`order by subjects desc` lists the most varied teacher first.',
      tradeoff: 'Ordering by id is neutral; ordering by the count turns the list into a ranking.',
      when: 'Any report a person scans for one particular entity.',
    },
  ],
  alternatives: [
    {
      name: 'Count rows instead of distinct subjects',
      sql: `select teacher_id, count(*) as subjects
from timetable
group by teacher_id
order by teacher_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-subject'],
      explanation: 'Counts classes, not subjects: 3 for teacher 1 and 4 for teacher 5. Agrees only on the empty timetable.',
      readability: 'The column name says subjects; the number says classes.',
      performance: 'Slightly cheaper — no de-duplication — but answers a different question.',
      prefer: 'The reference. Use COUNT(*) when the question is “how many classes”.',
    },
    {
      name: 'GROUP BY both, then count the pairs per teacher',
      sql: `select teacher_id, count(*) as subjects
from (select teacher_id, subject_id from timetable group by teacher_id, subject_id) as pairs
group by teacher_id
order by teacher_id;`,
      verdict: 'equivalent',
      explanation: 'The inner query makes one row per distinct teacher–subject pair; counting those rows per teacher counts distinct subjects.',
      readability: 'Shows the de-duplication as its own step, which some find clearer.',
      performance: 'Two grouping steps instead of one; PostgreSQL may plan them similarly. Compare the plans rather than guessing.',
      prefer: 'The reference for brevity. Subqueries are outside the first-release curriculum and appear here for comparison.',
    },
  ],
  debugging: [
    {
      name: 'DISTINCT in the wrong place',
      sql: `select distinct teacher_id, count(subject_id) as subjects
from timetable
group by teacher_id
order by teacher_id;`,
      errorPattern: null,
      differsOn: ['sample', 'one-subject'],
      what: 'No error, but the counts are still the number of classes.',
      where: '`select distinct` at the front.',
      why: 'SELECT DISTINCT removes duplicate OUTPUT rows after counting; it does not change what COUNT counts.',
      diagnose: 'Check a teacher by hand: does the number match the subjects or the classes?',
      fix: 'Put DISTINCT inside the count: `count(distinct subject_id)`.',
      prevent: 'Ask whether the duplicates you mean are in the input to an aggregate or in the output rows.',
    },
    {
      name: 'Grouping column left out',
      sql: `select teacher_id, count(distinct subject_id)
from timetable;`,
      errorPattern: 'column "timetable.teacher_id" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses to return teacher_id.',
      where: 'The SELECT list.',
      why: 'Without GROUP BY the whole table is one group, which holds several teacher ids — one output row cannot hold them all.',
      diagnose: 'The message names the column; ask how many values it has in the group.',
      fix: 'Add `group by teacher_id`.',
      prevent: 'Every non-aggregated column in SELECT must be in GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'COUNT(*) beside COUNT(DISTINCT)',
      hypothesis: 'Counting rows and counting distinct subjects disagree whenever a subject repeats.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select teacher_id, count(*) as classes, count(distinct subject_id) as subjects
from timetable
group by teacher_id
order by teacher_id;`,
      why: 'Teacher 1 has 3 classes but 2 subjects; teacher 2 has 4 of each.',
      conclusion: 'The two counts answer different questions. Put both side by side to see which one you need.',
      changesResult: true,
    },
    {
      name: 'Add a repeated class',
      hypothesis: 'Adding another section of a subject teacher 2 already teaches does not change their count.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into timetable (teacher_id, subject_id, section) values (2, 4, \'D\')'],
      why: 'Subject 4 is already in teacher 2’s set; DISTINCT ignores the repeat.',
      conclusion: 'COUNT(DISTINCT) is immune to duplicate rows of the same value — which is exactly what it is for.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A school wants to know how many different subjects each teacher covers, to plan training.',
    statement: 'For each teacher on the timetable, return how many different subjects they teach. The rows may come in any order.',
    objective: 'Use COUNT(DISTINCT …) and tell it apart from COUNT(*) when the input has repeated values.',
    assumptions: ['teacher_id and subject_id are never NULL.', 'A subject taught to several sections counts once.'],
    intuition: 'A teacher’s rows can repeat a subject. Count the subjects as a set, not the rows as a list.',
    construction: ['Group the timetable by teacher.', 'Try `count(*)` and check teacher 1 by hand — 3 is too many.', 'Change it to `count(distinct subject_id)`.', 'Optionally sort by teacher id for readability; any order is accepted.'],
    processing: 'Logically: FROM timetable → GROUP BY teacher_id → SELECT computes count(distinct subject_id) in each group → ORDER BY teacher_id (for display only).',
    complexity: 'DISTINCT inside an aggregate needs each group’s values sorted or hashed: roughly O(n log n) overall.',
    mistakes: ['Using COUNT(*), which counts classes.', 'Putting DISTINCT on the SELECT instead of inside COUNT.', 'Forgetting GROUP BY.'],
    hints: ['Look at teacher 1’s rows: how many classes, how many subjects?', 'Which part of the query sees the repeated subject?', 'Can DISTINCT go inside an aggregate?'],
    edgeCases: ['A subject repeated across sections counts once.', 'One subject in many sections: 1.', 'Empty timetable: no rows.'],
    practice: 'For each subject, count how many different teachers teach it, and list only subjects taught by more than one.',
  },
};
