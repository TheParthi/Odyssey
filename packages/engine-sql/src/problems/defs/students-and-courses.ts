import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.student_id, s.name, c.course_name, count(a.student_id) as attended
from students s
cross join courses c
left join attendance a on a.student_id = s.student_id and a.course_name = c.course_name
group by s.student_id, s.name, c.course_name
order by s.student_id, c.course_name;`;

export const studentsAndCourses: SqlProblemDef = {
  id: 'students-and-courses',
  title: 'Attendance for every student and course',
  catalogueIds: ['lc1280'],
  interpreted: true,
  area: 12,
  concepts: ['CROSS JOIN', 'LEFT JOIN on two columns', 'three tables in one query', 'COUNT(column) gives 0 for no match'],
  tables: [
    {
      name: 'students',
      meaning: 'One row per student at a tuition centre.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
      ],
    },
    {
      name: 'courses',
      meaning: 'One row per course the centre runs.',
      columns: [{ name: 'course_name', type: 'text', primaryKey: true, meaning: 'The course’s name.' }],
    },
    {
      name: 'attendance',
      meaning: 'One row per class a student attended. The same student and course appear once per class.',
      columns: [
        { name: 'student_id', type: 'integer', references: 'students.student_id', meaning: 'Who attended.' },
        { name: 'course_name', type: 'text', references: 'courses.course_name', meaning: 'Which course’s class.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Asha attended Maths twice and Chemistry once, Bilal attended Maths once, Chitra attended nothing — her rows must still appear, with 0.',
      rows: {
        students: [
          [1, 'Asha'],
          [2, 'Bilal'],
          [3, 'Chitra'],
        ],
        courses: [['Chemistry'], ['Maths']],
        attendance: [
          [1, 'Maths'],
          [1, 'Maths'],
          [1, 'Chemistry'],
          [2, 'Maths'],
        ],
      },
    },
    {
      id: 'no-attendance',
      name: 'Nobody has attended yet',
      why: 'The first week: one student, one course and no attendance. The pair must be reported with 0, not left out.',
      rows: {
        students: [[1, 'Asha']],
        courses: [['Maths']],
        attendance: [],
      },
    },
    {
      id: 'no-courses',
      name: 'No courses yet',
      why: 'With no courses there are no student–course pairs at all, so the answer is empty even though there are students.',
      rows: {
        students: [
          [1, 'Asha'],
          [2, 'Bilal'],
        ],
        courses: [],
        attendance: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['student_id', 'name', 'course_name', 'attended'],
      rows: [
        [1, 'Asha', 'Chemistry', 1],
        [1, 'Asha', 'Maths', 2],
        [2, 'Bilal', 'Chemistry', 0],
        [2, 'Bilal', 'Maths', 1],
        [3, 'Chitra', 'Chemistry', 0],
        [3, 'Chitra', 'Maths', 0],
      ],
    },
    'no-attendance': { columns: ['student_id', 'name', 'course_name', 'attended'], rows: [[1, 'Asha', 'Maths', 0]] },
    'no-courses': { columns: ['student_id', 'name', 'course_name', 'attended'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns every student–course pair and how many classes of it the student attended.',
      why: 'The centre wants a full grid: every student against every course, including the zeros.',
      how: '`count(a.student_id)` counts only the rows where an attendance row matched. A pair with no attendance has a single row with NULL there, so it counts 0.',
      alternatives: '`count(*)` would count that single padded row and report 1 for a pair nobody attended.',
      tradeoff: 'COUNT of a column from the optional side is the standard way to get 0 for “none” after a LEFT JOIN.',
      when: 'Counting matches after a LEFT JOIN, where “no match” must read as 0.',
    },
    {
      line: 2,
      what: 'Reads every student, calling the table `s`.',
      why: 'Every student must appear in the grid, attended or not.',
      how: 'Three students in the sample.',
      alternatives: 'Starting from attendance would only ever find students who attended something.',
      tradeoff: 'The grid is built from the two lists (students, courses); attendance is only looked up.',
      when: 'Reports that must list every member, active or not.',
    },
    {
      line: 3,
      what: 'Pairs every student with every course.',
      why: 'The grid needs one row for each student–course combination, whether or not it happened.',
      how: 'CROSS JOIN has no condition: 3 students × 2 courses = 6 rows. With no courses it gives 0 rows, which is why the no-courses case is empty.',
      alternatives: '`from students s, courses c` is the older comma spelling of the same thing (the trace refuses commas, so the explicit keyword is used here).',
      tradeoff: 'A cross join grows as the product of the two sizes: fine for students × courses, dangerous for two large tables.',
      when: 'Building every combination: calendars, grids, “who has not done what yet”.',
    },
    {
      line: 4,
      what: 'Attaches the attendance rows for each pair, matching on both student and course.',
      why: 'An attendance row belongs to one specific pair, so both columns must agree.',
      how: 'Asha–Maths matches two rows and becomes two rows; Chitra–Chemistry matches none and stays as one row with attendance NULL — that is the LEFT JOIN.',
      alternatives: 'Matching only on student_id would attach Asha’s Chemistry class to her Maths row too — double counting.',
      tradeoff: 'Leaving a key column out of ON multiplies rows silently; every column that identifies the pair belongs in the condition.',
      when: 'Joins on a composite key — two or more columns that identify a row together.',
    },
    {
      line: 5,
      what: 'Collapses the joined rows back to one row per student–course pair.',
      why: 'After the LEFT JOIN, a pair attended twice is two rows; the answer needs one row with the count.',
      how: 'The 7 joined rows become 6 groups. `s.name` is listed too; PostgreSQL would accept leaving it out, because student_id is students’ primary key and decides the name.',
      alternatives: 'Group by `s.student_id, c.course_name` only — allowed because of that primary key.',
      tradeoff: 'Listing `s.name` is portable to databases that do not recognise the primary-key rule; leaving it out is shorter.',
      when: 'Re-collapsing rows that a join multiplied.',
    },
    {
      line: 6,
      what: 'Orders by student, then course, and ends the statement.',
      why: 'A grid reads naturally one student at a time.',
      how: 'Sorts on student_id, and within a student on course_name.',
      alternatives: '`order by c.course_name, s.student_id` reads course by course instead.',
      tradeoff: 'Either is correct; choose the order a reader will scan in.',
      when: 'Any two-dimensional report printed as rows.',
    },
  ],
  alternatives: [
    {
      name: 'SUM of a CASE instead of COUNT',
      sql: `select s.student_id, s.name, c.course_name,
       sum(case when a.student_id is null then 0 else 1 end) as attended
from students s
cross join courses c
left join attendance a on a.student_id = s.student_id and a.course_name = c.course_name
group by s.student_id, s.name, c.course_name
order by s.student_id, c.course_name;`,
      verdict: 'equivalent',
      explanation: 'Adds 1 for each matched row and 0 for the padded row, which is exactly what COUNT(a.student_id) does.',
      readability: 'Longer, but states the rule openly.',
      performance: 'Same.',
      prefer: 'The reference; the CASE form is handy when the rule is more than “matched or not”.',
    },
    {
      name: 'COUNT(*)',
      sql: `select s.student_id, s.name, c.course_name, count(*) as attended
from students s
cross join courses c
left join attendance a on a.student_id = s.student_id and a.course_name = c.course_name
group by s.student_id, s.name, c.course_name
order by s.student_id, c.course_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-attendance'],
      explanation: 'Counts the padded row of an unattended pair as 1, so every 0 becomes 1.',
      readability: 'Looks harmless.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'INNER JOIN to attendance',
      sql: `select s.student_id, s.name, c.course_name, count(a.student_id) as attended
from students s
cross join courses c
join attendance a on a.student_id = s.student_id and a.course_name = c.course_name
group by s.student_id, s.name, c.course_name
order by s.student_id, c.course_name;`,
      errorPattern: null,
      differsOn: ['sample', 'no-attendance'],
      what: 'No error; the pairs with 0 are missing.',
      where: '`join attendance` without LEFT.',
      why: 'An inner join drops every pair with no attendance row, so a count of 0 can never be produced.',
      diagnose: 'Count the expected rows: students × courses. Fewer rows means pairs were dropped.',
      fix: 'Use `left join attendance`.',
      prevent: 'If the answer must include “none”, the table that may have no match is joined with LEFT JOIN.',
    },
    {
      name: 'Grouping by course only',
      sql: `select s.student_id, c.course_name, count(a.student_id) as attended
from students s
cross join courses c
left join attendance a on a.student_id = s.student_id and a.course_name = c.course_name
group by c.course_name;`,
      errorPattern: 'column "s.student_id" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses to return student_id.',
      where: 'The SELECT list — `s.student_id`.',
      why: 'One group per course holds several students; a single output row cannot show them all.',
      diagnose: 'The message names the column: ask which groups contain more than one value of it.',
      fix: 'Group by the student as well as the course.',
      prevent: 'Group by everything that defines one row of the answer.',
    },
  ],
  experiments: [
    {
      name: 'COUNT(*) beside COUNT(column)',
      hypothesis: 'The two counts agree everywhere except the pairs nobody attended.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s.student_id, c.course_name, count(*) as all_rows, count(a.student_id) as attended
from students s
cross join courses c
left join attendance a on a.student_id = s.student_id and a.course_name = c.course_name
group by s.student_id, c.course_name
order by s.student_id, c.course_name;`,
      why: 'Bilal–Chemistry and both of Chitra’s pairs show all_rows 1 and attended 0.',
      conclusion: 'COUNT(*) counts rows, including the row the LEFT JOIN made up; COUNT(column) counts real matches.',
      changesResult: true,
    },
    {
      name: 'Add a course',
      hypothesis: 'Adding a course adds one row per student to the grid, all with 0.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into courses (course_name) values (\'Physics\')'],
      why: 'The CROSS JOIN now produces 3 × 3 = 9 pairs; nobody has attended Physics.',
      conclusion: 'The grid’s size comes from the two lists, not from attendance.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A tuition centre wants a register showing, for every student and every course, how many classes the student has attended — zeros included.',
    statement: 'Return every combination of student and course with the number of classes of that course the student attended, ordered by student id and course name.',
    objective: 'Build every combination with CROSS JOIN, attach optional matches with a two-column LEFT JOIN, and count them so that “none” is 0.',
    assumptions: ['A student and a course can appear together in attendance many times.', 'Names are unique per student id.'],
    intuition: 'First make the empty register (every student × every course), then fill each cell by counting the attendance rows that belong to it.',
    construction: ['CROSS JOIN students and courses; check the row count.', 'LEFT JOIN attendance on both columns.', 'Group back to one row per pair.', 'Count a column from attendance, not `*`.', 'Sort.'],
    processing: 'Logically: FROM students → CROSS JOIN courses (every pair) → LEFT JOIN attendance (matched rows, or one padded row) → GROUP BY the pair → SELECT counts → ORDER BY.',
    complexity: 'The grid has students × courses rows before the join; the join then adds one row per attendance record. Fine at this size; the product grows fast on big tables.',
    mistakes: ['Using COUNT(*), which turns 0 into 1.', 'Using an inner join to attendance.', 'Matching attendance on only one of the two columns.'],
    hints: ['How many rows should the answer have?', 'Which join makes every combination?', 'What does COUNT(column) do with NULL?'],
    edgeCases: ['A pair attended several times: counted each time.', 'Nobody attended: 0, not missing.', 'No courses: empty.'],
    practice: 'List each course with the number of different students who have attended it at least once, including courses nobody attended.',
  },
};
