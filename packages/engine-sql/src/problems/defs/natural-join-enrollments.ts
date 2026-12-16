import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select name, course
from students
natural join enrollments
order by name, course;`;

export const naturalJoinEnrollments: SqlProblemDef = {
  id: 'natural-join-enrollments',
  title: 'Students and their courses, with NATURAL JOIN',
  catalogueIds: [],
  interpreted: false,
  extra: {
    kind: 'source-version',
    row: 'lc1280',
    note: 'The owner’s checklist pairs row lc1280 (LeetCode 1280) with TakeUForward’s row 58, “Students Enrolled in Courses”, but TakeUForward’s page poses a different task: list each enrollment with a NATURAL JOIN. The row keeps the LeetCode workspace; this is TakeUForward’s version, with Odyssey’s own statement and data.',
    link: { label: 'TakeUForward 58: “Students Enrolled in Courses”', url: 'https://takeuforward.org/practice/sql/students-enrolled-in-courses' },
  },
  area: 11,
  concepts: ['NATURAL JOIN matches every same-named column', 'one merged join column in the result', 'an unmatched row disappears from an inner join', 'why a second shared name is dangerous'],
  tables: [
    {
      name: 'students',
      meaning: 'One row per student of an evening craft school.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'The student.' },
        { name: 'name', type: 'text', meaning: 'The student’s name. Two students may share a name.' },
      ],
    },
    {
      name: 'enrollments',
      meaning: 'One row per course a student signed up for, copied from paper sign-up sheets. It is not linked to students by a foreign key, so a sheet can name a student number the school does not know.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'The student number written on the sheet.' },
        { name: 'course', type: 'text', primaryKey: true, meaning: 'The course signed up for.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Asha takes two courses and Bruno one, so Asha appears twice; Chen has signed up for nothing and does not appear at all.',
      rows: {
        students: [
          [1, 'Asha'],
          [2, 'Bruno'],
          [3, 'Chen'],
        ],
        enrollments: [
          [1, 'Pottery'],
          [1, 'Welding'],
          [2, 'Pottery'],
        ],
      },
    },
    {
      id: 'stray-sheet',
      name: 'A sheet for an unknown student, and two students with one name',
      why: 'Student number 12 is on a sheet but not in students, so that sign-up is dropped; the two different Danas are matched by number, not by name, so each keeps their own course.',
      rows: {
        students: [
          [10, 'Dana'],
          [11, 'Dana'],
        ],
        enrollments: [
          [10, 'Choir'],
          [11, 'Rowing'],
          [12, 'Choir'],
        ],
      },
    },
    {
      id: 'no-sign-ups',
      name: 'Nobody has signed up yet',
      why: 'The term has students but no sign-up sheets have been copied in, so no enrollment exists to list: an empty result.',
      rows: {
        students: [
          [20, 'Eko'],
          [21, 'Farah'],
        ],
        enrollments: [],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  traceRefused: 'NATURAL, USING and LATERAL joins are not drawn by this trace.',
  expected: {
    sample: {
      columns: ['name', 'course'],
      rows: [
        ['Asha', 'Pottery'],
        ['Asha', 'Welding'],
        ['Bruno', 'Pottery'],
      ],
    },
    'stray-sheet': {
      columns: ['name', 'course'],
      rows: [
        ['Dana', 'Choir'],
        ['Dana', 'Rowing'],
      ],
    },
    'no-sign-ups': { columns: ['name', 'course'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the student’s name and the course of each enrollment.',
      why: 'The school wants a readable list of who is taking what, not student numbers.',
      how: 'name comes only from students and course only from enrollments, so neither needs a table prefix.',
      alternatives: 'Add student_id to tell the two Danas apart; after a NATURAL JOIN it is one merged column and also needs no prefix.',
      tradeoff: 'Names read well, but two students with one name look identical without the id.',
      when: 'Any list meant for a person rather than for another query.',
    },
    {
      line: 2,
      what: 'Starts from the school’s list of students.',
      why: 'Every enrollment row needs the name that only students holds.',
      how: 'All students are read; the join on the next line decides which ones survive.',
      alternatives: 'Start from enrollments instead: an inner join gives the same rows whichever table is written first.',
      tradeoff: 'For an inner join the order only affects how the query reads, not its answer.',
      when: 'Choosing the table a join is written from.',
    },
    {
      line: 3,
      what: 'Pairs each student with their enrollments, matching on every column the two tables share by name.',
      why: 'The task asks for the NATURAL JOIN form, and student_id is the only shared column.',
      how: 'PostgreSQL looks up the column names of both tables, finds student_id in each, and joins on students.student_id = enrollments.student_id. The result keeps one student_id column, and rows with no partner (Chen, sheet 12) are dropped.',
      alternatives: 'join enrollments using (student_id) names the column outright; join enrollments e on e.student_id = s.student_id spells out the whole condition.',
      tradeoff: 'NATURAL JOIN is the shortest, but the join condition is decided by column names, so adding a column with a shared name later changes the query’s meaning silently.',
      when: 'Quick exploration of tables whose shared columns you control; prefer USING or ON in code that will live on.',
    },
    {
      line: 4,
      what: 'Sorts by name, then course, and ends the statement.',
      why: 'Any order is accepted; a sorted list is easier to read and check.',
      how: 'Applied to the joined rows. Asha’s two courses come out alphabetically.',
      alternatives: 'Sort by course first to see each course’s students together.',
      tradeoff: 'Sorting costs a little on large results and is free to skip when order does not matter.',
      when: 'Presenting a list to a person.',
    },
  ],
  alternatives: [
    {
      name: 'JOIN … USING (student_id)',
      sql: `select name, course
from students
join enrollments using (student_id)
order by name, course;`,
      verdict: 'equivalent',
      explanation: 'USING names the shared column explicitly, which is exactly the condition NATURAL JOIN works out for itself here, so every case returns the same rows.',
      readability: 'One word longer and says which column joins the tables.',
      performance: 'Identical: PostgreSQL turns both into the same plan.',
      prefer: 'USING in lasting code; the task itself asks for NATURAL JOIN.',
    },
    {
      name: 'NATURAL RIGHT JOIN',
      sql: `select name, course
from students
natural right join enrollments
order by name, course;`,
      verdict: 'differs',
      differsOn: ['stray-sheet'],
      explanation: 'A right join keeps every enrollment, matched or not, so the sheet for unknown student 12 comes back with a NULL name. In the sample every sheet names a known student and in the third case there are no sheets, so there the two agree.',
      readability: 'Looks almost the same, with one extra word.',
      performance: 'The same cost.',
      prefer: 'The reference: the list should show enrollments of real students only.',
    },
  ],
  debugging: [
    {
      name: 'An ON clause after NATURAL JOIN',
      sql: `select name, course
from students s
natural join enrollments e on e.student_id = s.student_id;`,
      errorPattern: 'syntax error at or near "on"',
      what: 'PostgreSQL refuses the statement.',
      where: 'Line 3: the ON clause after natural join.',
      why: 'NATURAL already says what to join on, so a NATURAL JOIN takes no ON or USING clause; the parser does not expect one there.',
      diagnose: 'A syntax error pointing at ON right after a NATURAL JOIN.',
      fix: 'Drop the ON clause, or drop NATURAL and keep the ON clause.',
      prevent: 'Choose one way of stating the condition: NATURAL, USING or ON, never two.',
    },
    {
      name: 'NATURAL LEFT JOIN',
      sql: `select name, course
from students
natural left join enrollments
order by name, course;`,
      errorPattern: null,
      differsOn: ['sample', 'no-sign-ups'],
      what: 'No error; students with no enrollment appear with a NULL course.',
      where: 'Line 3: left join instead of an inner join.',
      why: 'A left join keeps every student even when no enrollment matches. Chen appears in the sample, and both students appear in the last case, which should be empty.',
      diagnose: 'A NULL in course, which an enrollment never has, means a student was padded rather than matched.',
      fix: 'Use natural join, which keeps only matched pairs.',
      prevent: 'Ask whether the list is of enrollments (inner join) or of students (left join).',
    },
  ],
  experiments: [
    {
      name: 'A second column called name',
      hypothesis: 'Adding a name column to enrollments makes NATURAL JOIN match on it too, even though the query text has not changed.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['alter table enrollments add column name text'],
      why: 'NATURAL JOIN now joins on student_id AND name. The new column is NULL on every sheet, and NULL equals nothing, so no pair matches and the result is empty.',
      conclusion: 'NATURAL JOIN decides its condition from column names when it runs; a later schema change can silently change the answer, which USING or ON would not.',
      changesResult: true,
    },
    {
      name: 'No shared column at all',
      hypothesis: 'When the two inputs share no column name, NATURAL JOIN pairs every row with every row.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select name, course
from students
natural join (select course from enrollments) e
order by name, course;`,
      why: 'The derived table has only course, so there is nothing to match on and NATURAL JOIN becomes a cross join: 3 students times 3 sign-ups gives 9 rows, Chen included.',
      conclusion: 'Check which names the two inputs share before trusting a NATURAL JOIN.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An evening craft school keeps its student list in one table and the courses copied from paper sign-up sheets in another. The office wants a list of every sign-up with the student’s name.',
    statement: 'Return name and course for each enrollment whose student_id is in students, joining students to enrollments with a NATURAL JOIN. Any order is accepted.',
    objective: 'Write a NATURAL JOIN, know exactly which columns it matches on, and see why a second shared column name changes its meaning without warning.',
    assumptions: ['No column is NULL.', 'student_id is the only column name the two tables share.', 'A student may take several courses, and the same course appears once per student at most.'],
    intuition: 'Line the sign-up sheets up against the student list by the column both have, student_id, and read off the name and course of every pair that lines up.',
    construction: ['Select name and course.', 'From students natural join enrollments.', 'Check which columns the two tables share: only student_id.', 'Sort for reading.'],
    processing: 'Logically: FROM students NATURAL JOIN enrollments (PostgreSQL finds the shared column student_id and keeps matched pairs, merging student_id into one column) → SELECT name, course → ORDER BY.',
    complexity: 'An inner join of s students and e enrollments on an integer key: about O(s + e) with a hash join, plus sorting the result.',
    mistakes: ['Adding an ON clause after NATURAL JOIN.', 'Using a left join and listing students with no course.', 'Forgetting that any other column with the same name in both tables joins too.'],
    hints: ['Which column names appear in both tables?', 'Does a student with no sign-up belong in a list of sign-ups?', 'What would happen if enrollments also had a column called name?'],
    edgeCases: ['A student with no enrollment does not appear.', 'A sheet naming an unknown student does not appear.', 'Two students with the same name are still matched by number.', 'No enrollments: an empty result.'],
    postgresNotes: [
      'The source names the tables Students and Enrollments; unquoted identifiers fold to lower case in PostgreSQL, so Odyssey uses students and enrollments.',
      'In PostgreSQL, SELECT * over a NATURAL JOIN shows the merged student_id once, first, followed by the other columns of each table; MySQL behaves the same way.',
      'If two inputs of a NATURAL JOIN share no column name, PostgreSQL silently performs a cross join rather than raising an error.',
    ],
    practice: 'Count how many courses each student takes, including students with none, using a NATURAL LEFT JOIN and count(course).',
  },
};
