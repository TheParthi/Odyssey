import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.student_id, min(e.course_id) as course_id, e.grade
from enrollments e
where e.grade = (select max(x.grade) from enrollments x where x.student_id = e.student_id)
group by e.student_id, e.grade
order by e.student_id;`;

export const topGradeLowestCourse: SqlProblemDef = {
  id: 'top-grade-lowest-course',
  title: 'Each student’s best grade, lowest course id on ties',
  catalogueIds: ['lc1112'],
  interpreted: false,
  area: 14,
  concepts: ['top row per group with a correlated MAX', 'breaking ties with MIN after filtering', 'ROW_NUMBER and DISTINCT ON as alternatives', 'why RANK keeps ties'],
  tables: [
    {
      name: 'enrollments',
      meaning: 'Final grades at an evening college: one row per student per course they completed.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number.' },
        { name: 'course_id', type: 'integer', primaryKey: true, meaning: 'Course number.' },
        { name: 'grade', type: 'integer', meaning: 'Final grade out of 100.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Student 1’s best is 91 in course 5, though course 2 has the smallest id. Student 2’s best is 73 in course 1, and student 3 has a single course, which is their best by default.',
      rows: {
        enrollments: [
          [1, 3, 78],
          [1, 5, 91],
          [1, 2, 84],
          [2, 4, 66],
          [2, 1, 73],
          [3, 6, 88],
        ],
      },
    },
    {
      id: 'tied-best',
      name: 'Tied best grades',
      why: 'Student 7 scored 95 in courses 9 and 4, so course 4 is reported. Student 8 scored 60 in both courses, so course 2 wins. Student 10 has the low course id on a weak grade, which must not be picked.',
      rows: {
        enrollments: [
          [7, 9, 95],
          [7, 4, 95],
          [7, 6, 70],
          [8, 3, 60],
          [8, 2, 60],
          [10, 1, 50],
          [10, 8, 99],
        ],
      },
    },
    {
      id: 'no-enrollments',
      name: 'No grades yet',
      why: 'At the start of term nobody has a final grade, so there is no student to report and the answer is empty.',
      rows: { enrollments: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['student_id', 'course_id', 'grade'],
      rows: [[1, 5, 91], [2, 1, 73], [3, 6, 88]],
    },
    'tied-best': {
      columns: ['student_id', 'course_id', 'grade'],
      rows: [[7, 4, 95], [8, 2, 60], [10, 8, 99]],
    },
    'no-enrollments': {
      columns: ['student_id', 'course_id', 'grade'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the student, the smallest course id among their best-graded courses, and that best grade.',
      why: 'After the WHERE only best-grade rows remain, so MIN picks the lowest course id among the ties.',
      how: 'Student 1 has one best row (course 5, 91), so min(course_id) is 5; a tied student would get the smaller id.',
      alternatives: 'DISTINCT ON (student_id) … order by student_id, grade desc, course_id picks the same row in PostgreSQL.',
      tradeoff: 'MIN after filtering is portable SQL; DISTINCT ON is shorter but PostgreSQL-only.',
      when: 'Picking one row per group with a fixed tie-break rule.',
    },
    {
      line: 2,
      what: 'Reads every completed course grade, calling the table e.',
      why: 'All the facts the answer needs live in this one table.',
      how: 'Six grade rows for three students in the sample.',
      alternatives: 'A students table could be joined to show names, but the question does not ask for them.',
      tradeoff: 'One table keeps the query focused on the per-group selection.',
      when: 'Per-group “best row” questions on a single table.',
    },
    {
      line: 3,
      what: 'Keeps only rows whose grade equals the student’s highest grade.',
      why: 'Only a student’s best course can be in the answer, and ties must all survive until the tie-break.',
      how: 'For student 1 the maximum is 91, so the rows with 78 and 84 are dropped; course 5 remains.',
      alternatives: 'row_number() over (partition by student_id order by grade desc, course_id) = 1 does filter and tie-break together.',
      tradeoff: 'The correlated MAX is drawable step by step; the window version is a single pass on big tables.',
      when: 'Comparing each row with an aggregate over its own group.',
    },
    {
      line: 4,
      what: 'Makes one group per student and best grade.',
      why: 'Tied best rows of one student share the same grade, so they fall into one group and MIN can choose among them.',
      how: 'Student 1 forms the group (1, 91) with just course 5 inside it.',
      alternatives: 'Grouping by student_id alone would need max(e.grade) in SELECT, which gives the same value here.',
      tradeoff: 'Including grade in GROUP BY lets SELECT show it without another aggregate.',
      when: 'Collapsing tied rows after a filter has left only the winners.',
    },
    {
      line: 5,
      what: 'Lists students in ascending order of their number.',
      why: 'The question asks for the result ordered by student_id.',
      how: 'Students 1, 2 and 3 in that order.',
      alternatives: 'Ordering by grade desc would show the strongest students first but is not what was asked.',
      tradeoff: 'There is one row per student, so student_id fully determines the order.',
      when: 'Per-student reports sorted by key.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER with the tie-break in ORDER BY',
      sql: `select r.student_id, r.course_id, r.grade
from (
  select e.student_id, e.course_id, e.grade,
         row_number() over (partition by e.student_id order by e.grade desc, e.course_id) as rn
  from enrollments e
) r
where r.rn = 1
order by r.student_id;`,
      verdict: 'equivalent',
      explanation: 'Numbers each student’s rows from best grade down, smallest course id first among ties, and keeps row 1.',
      readability: 'The tie-break rule is visible in a single ORDER BY.',
      performance: 'One sort per student; usually the fastest on large tables.',
      prefer: 'This on big data, or when you later need the second-best row too.',
    },
    {
      name: 'DISTINCT ON',
      sql: `select distinct on (e.student_id) e.student_id, e.course_id, e.grade
from enrollments e
order by e.student_id, e.grade desc, e.course_id;`,
      verdict: 'equivalent',
      explanation: 'PostgreSQL keeps the first row of each student in the given order: best grade, then smallest course id.',
      readability: 'Very short once you know the feature.',
      performance: 'One sort of the whole table.',
      prefer: 'Quick PostgreSQL-only queries; it does not exist in MySQL.',
    },
    {
      name: 'RANK keeps every tied course',
      sql: `select r.student_id, r.course_id, r.grade
from (
  select e.student_id, e.course_id, e.grade,
         rank() over (partition by e.student_id order by e.grade desc) as rk
  from enrollments e
) r
where r.rk = 1
order by r.student_id, r.course_id;`,
      verdict: 'differs',
      differsOn: ['tied-best'],
      explanation: 'RANK gives every tied best course rank 1, so a student with a tie appears more than once.',
      readability: 'Looks right until there is a tie.',
      performance: 'The same as ROW_NUMBER.',
      prefer: 'Only when every tied course should be shown; this question wants one row per student.',
    },
  ],
  debugging: [
    {
      name: 'MIN and MAX side by side',
      sql: `select e.student_id, min(e.course_id) as course_id, max(e.grade) as grade
from enrollments e
group by e.student_id
order by e.student_id;`,
      errorPattern: null,
      differsOn: ['sample', 'tied-best'],
      what: 'No error, but the course and the grade can come from different rows.',
      where: 'min(course_id) and max(grade) are computed independently over all of the student’s rows.',
      why: 'Aggregates do not stay on the same row: student 1 gets course 2 (smallest id) with grade 91 (from course 5).',
      diagnose: 'Look up the reported course and grade in the table; the pair does not exist.',
      fix: 'Filter to the best-grade rows first, then take MIN of course_id.',
      prevent: 'When an answer column must come from “the row with the max”, an aggregate on that column is not enough.',
    },
    {
      name: 'Bare column with GROUP BY, MySQL style',
      sql: `select student_id, course_id, max(grade) as grade
from enrollments
group by student_id
order by student_id;`,
      errorPattern: 'column "enrollments\\.course_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'course_id is selected but is neither grouped nor aggregated.',
      why: 'Older MySQL modes pick an arbitrary course for each group; PostgreSQL refuses because the value is undefined.',
      diagnose: 'The error names course_id and the GROUP BY clause.',
      fix: 'Decide which course you want, filter to it, and aggregate or group accordingly.',
      prevent: 'Every SELECT column must be grouped, aggregated or functionally dependent on the group key.',
    },
  ],
  experiments: [
    {
      name: 'Student 3 ties their best grade in course 2',
      hypothesis: 'A second 88 in course 2 creates a tie, and the smaller id 2 replaces course 6.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into enrollments (student_id, course_id, grade) values (3, 2, 88)'],
      changesResult: true,
      why: 'Both rows of student 3 now pass the WHERE, and MIN picks course 2.',
      conclusion: 'The tie-break only matters once two rows share the best grade.',
    },
    {
      name: 'Student 2 ties their best grade in a higher course',
      hypothesis: 'Regrading course 4 to 73 makes a tie, but course 1 is still the smaller id, so nothing changes.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update enrollments set grade = 73 where student_id = 2 and course_id = 4'],
      changesResult: false,
      why: 'Courses 1 and 4 both pass the WHERE, and min(course_id) is still 1.',
      conclusion: 'A tie only changes the answer when the new tied course has a smaller id.',
    },
  ],
  teaching: {
    scenario: 'An evening college prints a certificate of merit naming each student’s strongest course. When two courses share the top grade, the one with the smaller course number is printed.',
    statement: 'For each student, return student_id, the course_id of their highest grade, and that grade. If several courses share the highest grade, return the one with the smallest course_id. Order by student_id.',
    objective: 'Select the best row of each group and break ties with a fixed rule, without letting columns from different rows mix.',
    assumptions: ['Each student has at most one grade per course.', 'Grades are never NULL.'],
    intuition: 'First throw away every row that is not the student’s best grade. What is left are the winners, possibly tied; among those, the smallest course id is the answer.',
    construction: ['Compute each student’s maximum grade with a correlated subquery.', 'Keep rows whose grade equals it.', 'Group the survivors by student and grade.', 'Take the smallest course_id.', 'Order by student_id.'],
    processing: 'FROM enrollments → WHERE grade = (student’s MAX) → GROUP BY student_id, grade → SELECT MIN(course_id) → ORDER BY student_id.',
    complexity: 'With an index on student_id the MAX lookups are cheap: roughly O(n log n) for n grade rows.',
    mistakes: ['Taking min(course_id) and max(grade) side by side, mixing rows.', 'Using RANK, which keeps every tied course.', 'Selecting a bare course_id with GROUP BY as MySQL allows.'],
    hints: ['Does max(grade) tell you which course it came from?', 'After keeping only the best rows, what is left to choose between?'],
    edgeCases: ['Ties on the best grade: smallest course id.', 'A student with a single course.', 'The smallest course id belongs to a weak grade.', 'No grades: empty.'],
    postgresNotes: ['PostgreSQL rejects a SELECT column that is neither grouped nor aggregated; MySQL without ONLY_FULL_GROUP_BY silently picks one.', 'DISTINCT ON is a PostgreSQL feature with no MySQL equivalent.'],
    practice: 'Change the tie-break to the largest course_id, then to the course taken most recently if a course date column were added.',
  },
};
