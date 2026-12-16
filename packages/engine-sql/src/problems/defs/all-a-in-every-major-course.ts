import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.student_id
from students s
join courses c on c.major = s.major
left join enrollments e on e.student_id = s.student_id and e.course_id = c.course_id
group by s.student_id
having count(*) = sum(case when e.grade = 'A' then 1 else 0 end)
order by s.student_id;`;

export const allAInEveryMajorCourse: SqlProblemDef = {
  id: 'all-a-in-every-major-course',
  title: 'Students with an A in every course of their major',
  catalogueIds: ['lc3182'],
  interpreted: false,
  area: 14,
  concepts: ['join every student to every course of their major', 'LEFT JOIN exposes a course never taken as a NULL grade', 'HAVING compares two counts', 'courses outside the major are ignored'],
  tables: [
    {
      name: 'students',
      meaning: 'Students of a small college and the major each one studies.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Student number.' },
        { name: 'name', type: 'text', meaning: 'Student’s first name.' },
        { name: 'major', type: 'text', meaning: 'The subject the student majors in.' },
      ],
    },
    {
      name: 'courses',
      meaning: 'Courses on offer, each belonging to one major.',
      columns: [
        { name: 'course_id', type: 'integer', primaryKey: true, meaning: 'Course number.' },
        { name: 'name', type: 'text', meaning: 'Course title.' },
        { name: 'credits', type: 'integer', meaning: 'Credits the course is worth.' },
        { name: 'major', type: 'text', meaning: 'The major this course belongs to.' },
      ],
    },
    {
      name: 'enrollments',
      meaning: 'Each time a student took a course in a semester, with the letter grade earned.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, references: 'students.student_id', meaning: 'The student who took the course.' },
        { name: 'course_id', type: 'integer', primaryKey: true, references: 'courses.course_id', meaning: 'The course taken.' },
        { name: 'semester', type: 'text', primaryKey: true, meaning: "The semester it was taken, such as 'Fall 2024'." },
        { name: 'grade', type: 'text', meaning: "Letter grade earned: 'A', 'B', 'C' and so on." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Meera and Kabir have an A in every course of their major; Tarun skipped Thermodynamics, Ishita got a B in Ecology and Rohan’s major offers no courses.',
      rows: {
        students: [
          [11, 'Meera', 'Physics'],
          [12, 'Tarun', 'Physics'],
          [13, 'Ishita', 'Biology'],
          [14, 'Kabir', 'Biology'],
          [15, 'Rohan', 'History'],
        ],
        courses: [
          [201, 'Mechanics', 4, 'Physics'],
          [202, 'Optics', 3, 'Physics'],
          [203, 'Thermodynamics', 3, 'Physics'],
          [211, 'Genetics', 4, 'Biology'],
          [212, 'Ecology', 3, 'Biology'],
        ],
        enrollments: [
          [11, 201, 'Fall 2024', 'A'],
          [11, 202, 'Fall 2024', 'A'],
          [11, 203, 'Spring 2025', 'A'],
          [11, 211, 'Spring 2025', 'B'],
          [12, 201, 'Fall 2024', 'A'],
          [12, 202, 'Spring 2025', 'A'],
          [13, 211, 'Fall 2024', 'A'],
          [13, 212, 'Fall 2024', 'B'],
          [14, 211, 'Fall 2024', 'A'],
          [14, 212, 'Spring 2025', 'A'],
          [15, 201, 'Fall 2024', 'A'],
        ],
      },
    },
    {
      id: 'lone-course-and-outsiders',
      name: 'A one-course major and A grades from other majors',
      why: 'Music has a single course, so one A is enough for Asha while Dev took nothing; Nila has two A grades but one is outside Chemistry and she never took Spectroscopy.',
      rows: {
        students: [
          [21, 'Asha', 'Music'],
          [22, 'Dev', 'Music'],
          [23, 'Nila', 'Chemistry'],
        ],
        courses: [
          [301, 'Harmony', 3, 'Music'],
          [311, 'Organic Chemistry', 4, 'Chemistry'],
          [312, 'Spectroscopy', 3, 'Chemistry'],
        ],
        enrollments: [
          [21, 301, 'Fall 2024', 'A'],
          [23, 311, 'Fall 2024', 'A'],
          [23, 301, 'Spring 2025', 'A'],
        ],
      },
    },
    {
      id: 'nobody-perfect',
      name: 'Nobody is perfect',
      why: 'Zoya took only one of the two Art courses and Arjun took both but got a B, so no student qualifies and the answer is empty.',
      rows: {
        students: [
          [31, 'Zoya', 'Art'],
          [32, 'Arjun', 'Art'],
        ],
        courses: [
          [401, 'Drawing', 3, 'Art'],
          [402, 'Sculpture', 3, 'Art'],
        ],
        enrollments: [
          [31, 401, 'Fall 2024', 'A'],
          [32, 401, 'Fall 2024', 'A'],
          [32, 402, 'Spring 2025', 'B'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['student_id'],
      rows: [[11], [14]],
    },
    'lone-course-and-outsiders': {
      columns: ['student_id'],
      rows: [[21]],
    },
    'nobody-perfect': {
      columns: ['student_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each qualifying student.',
      why: 'The question asks only for the student numbers of the top scorers.',
      how: 'In the sample the groups that survive HAVING are students 11 and 14.',
      alternatives: 'Adding s.name to the output would need s.name in the GROUP BY as well.',
      tradeoff: 'Returning only the key keeps the grouping simple and matches the required output.',
      when: 'Reports that list the members of a population who pass a test.',
    },
    {
      line: 2,
      what: 'Reads the students, calling the table s.',
      why: 'Each student’s major decides which courses they must have taken.',
      how: 'The sample has five students in three majors: Physics, Biology and History.',
      alternatives: 'Starting from enrollments would lose the courses a student never took, which are exactly what must be caught.',
      tradeoff: 'Starting from students and courses builds the full checklist before looking at grades.',
      when: 'Any “did they do everything required” question.',
    },
    {
      line: 3,
      what: 'Pairs each student with every course of their own major.',
      why: 'This builds each student’s checklist: one row per course they are required to have.',
      how: 'Meera and Tarun each get three Physics rows, Ishita and Kabir two Biology rows, and Rohan gets none because no History course exists.',
      alternatives: 'A correlated count of courses per major in HAVING would replace this join with a subquery.',
      tradeoff: 'The join makes the checklist visible row by row; it drops students whose major has no courses.',
      when: 'Relational division problems: who has every item of a required set.',
    },
    {
      line: 4,
      what: 'Attaches the student’s enrollment in each checklist course, keeping courses they never took.',
      why: 'A course never taken must stay as a row with a NULL grade, so it can count against the student.',
      how: 'Tarun’s Thermodynamics row finds no enrollment and keeps a NULL grade; Meera’s Genetics B is not attached because Genetics is not a Physics course.',
      alternatives: 'An inner join here would silently drop the missing course and let Tarun pass.',
      tradeoff: 'The LEFT JOIN costs nothing extra and is what makes a missing course visible.',
      when: 'Whenever “not done” must be detected, not just “done badly”.',
    },
    {
      line: 5,
      what: 'Makes one group per student.',
      why: 'The test compares two counts per student, so their checklist rows must be gathered together.',
      how: 'Kabir’s two Biology rows, Genetics A and Ecology A, form one group.',
      alternatives: 'Grouping by s.student_id, s.name would allow the name in the output too.',
      tradeoff: 'Grouping by the key alone is enough here because only the key is selected.',
      when: 'Per-entity checks after a join.',
    },
    {
      line: 6,
      what: 'Keeps a student only when every checklist row carries an A.',
      why: 'Equal counts mean no row is a missing course (NULL) or a lower grade.',
      how: 'Kabir: 2 rows and 2 A grades, kept. Tarun: 3 rows but 2 A grades, dropped. Ishita: 2 rows and 1 A, dropped.',
      alternatives: "bool_and(e.grade = 'A') is false for a lower grade and NULL-skipping, so it needs coalesce(e.grade, '') to catch missing courses.",
      tradeoff: 'Counting 1s and 0s treats NULL as a failure automatically, which is exactly the rule wanted.',
      when: 'Any “all rows in the group satisfy a condition” test.',
    },
    {
      line: 7,
      what: 'Sorts the qualifying students by number and ends the statement.',
      why: 'The question asks for ascending student_id order.',
      how: 'The sample answer lists 11 before 14.',
      alternatives: 'ORDER BY 1 also works because student_id is the first output column.',
      tradeoff: 'Naming the column keeps the sort correct if columns are added later.',
      when: 'Whenever the output order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'Double NOT EXISTS',
      sql: `select s.student_id
from students s
where exists (select 1 from courses c where c.major = s.major)
  and not exists (
    select 1 from courses c
    where c.major = s.major
      and not exists (
        select 1 from enrollments e
        where e.student_id = s.student_id and e.course_id = c.course_id and e.grade = 'A'
      )
  )
order by s.student_id;`,
      verdict: 'equivalent',
      explanation: 'Keep a student whose major has courses and for whom there is no major course without an A enrollment.',
      readability: 'The classic relational-division shape; harder to read than counting.',
      performance: 'Can stop early per student; good with indexes on enrollments.',
      prefer: 'Counting for clarity; NOT EXISTS when students have many enrollments and indexes exist.',
    },
    {
      name: 'Inner join only checks grades of courses taken',
      sql: `select s.student_id
from students s
join courses c on c.major = s.major
join enrollments e on e.student_id = s.student_id and e.course_id = c.course_id
group by s.student_id
having count(*) = sum(case when e.grade = 'A' then 1 else 0 end)
order by s.student_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'lone-course-and-outsiders', 'nobody-perfect'],
      explanation: 'A course never taken disappears instead of counting against the student, so Tarun, Nila and Zoya wrongly pass.',
      readability: 'Looks almost identical to the reference.',
      performance: 'Slightly fewer rows to group.',
      prefer: 'The reference: the student must have taken every course.',
    },
  ],
  debugging: [
    {
      name: 'Summing a condition, MySQL style',
      sql: `select s.student_id
from students s
join courses c on c.major = s.major
left join enrollments e on e.student_id = s.student_id and e.course_id = c.course_id
group by s.student_id
having count(*) = sum(e.grade = 'A')
order by s.student_id;`,
      errorPattern: 'function sum\\(boolean\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`sum(e.grade = 'A')` in the HAVING line.",
      why: 'MySQL treats true and false as 1 and 0; PostgreSQL booleans are their own type and cannot be summed.',
      diagnose: 'The error names sum(boolean).',
      fix: "Use sum(case when e.grade = 'A' then 1 else 0 end) or count(*) filter (where e.grade = 'A').",
      prevent: 'Turn conditions into numbers with CASE before adding them up.',
    },
    {
      name: 'Counting all A grades, wherever they came from',
      sql: `select s.student_id
from students s
join enrollments e on e.student_id = s.student_id
where e.grade = 'A'
group by s.student_id, s.major
having count(*) = (select count(*) from courses c where c.major = s.major)
order by s.student_id;`,
      errorPattern: null,
      differsOn: ['lone-course-and-outsiders'],
      what: 'No error, but a student can make up a missing major course with an A from another major.',
      where: 'The WHERE and HAVING compare all A grades with the number of major courses.',
      why: 'Nila has two A grades, one from Harmony in Music, which matches the two Chemistry courses even though she never took Spectroscopy.',
      diagnose: 'List the courses behind each student’s A count and check which major they belong to.',
      fix: 'Join enrollments to the courses of the student’s own major, as the reference does.',
      prevent: 'Match on which courses, not just on how many.',
    },
  ],
  experiments: [
    {
      name: 'Tarun finishes Thermodynamics with an A',
      hypothesis: 'Filling Tarun’s missing course with an A adds him to the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into enrollments (student_id, course_id, semester, grade) values (12, 203, 'Fall 2025', 'A')"],
      changesResult: true,
      why: 'Tarun’s NULL row becomes an A, so his group has 3 rows and 3 A grades.',
      conclusion: 'The LEFT JOIN’s NULL rows are what kept him out; once the course exists, the counts match.',
    },
    {
      name: 'Meera gets a C outside her major',
      hypothesis: 'Lowering Meera’s Genetics grade does not change the answer, because Genetics is not a Physics course.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update enrollments set grade = 'C' where student_id = 11 and course_id = 211"],
      changesResult: false,
      why: 'The join with courses of her own major never brings the Genetics enrollment into her group.',
      conclusion: 'Only courses of the student’s major are checked; grades elsewhere do not matter.',
    },
  ],
  teaching: {
    scenario: 'A college awards a certificate of excellence to students who took every course their major offers and earned an A in each one.',
    statement: 'Return the student_id of every student who has taken every course belonging to their major and received an A in all of those courses, ordered by student_id ascending.',
    objective: 'Solve a relational division: build each student’s required checklist and verify every item.',
    assumptions: [
      'Courses outside the student’s major are ignored, whatever the grade.',
      'A student whose major offers no courses does not qualify.',
      'The data has no retaken courses, so each required course has at most one enrollment per student.',
    ],
    intuition: 'Write down, for each student, the list of courses their major requires; next to each, the grade they got or a blank. They qualify only if every line says A.',
    construction: ['Join students to courses on major to build the checklist.', 'LEFT JOIN enrollments on student and course.', 'Group by student.', 'Keep groups where the row count equals the count of A grades.', 'Order by student_id.'],
    processing: 'FROM students → JOIN courses → LEFT JOIN enrollments → GROUP BY student → HAVING counts equal → SELECT → ORDER BY.',
    complexity: 'The checklist has one row per student per course of their major: O(students × courses per major), then one grouping pass.',
    mistakes: ['An inner join to enrollments, which hides courses never taken.', 'Counting A grades from any course instead of the major’s courses.', 'Summing a boolean as in MySQL.'],
    hints: ['How can a course the student never took still produce a row?', 'What do the two counts in HAVING mean?', 'Which join drops students whose major has no courses?'],
    edgeCases: ['A major with a single course.', 'A student with no enrollments at all.', 'A grades from other majors do not help.', 'A major with no courses: the student is excluded.', 'Nobody qualifies: empty.'],
    postgresNotes: [
      "MySQL's SUM(grade = 'A') becomes SUM(CASE WHEN grade = 'A' THEN 1 ELSE 0 END) or COUNT(*) FILTER (WHERE grade = 'A').",
      'JOIN … USING (major) works in both, but naming the join columns explicitly is clearer when two tables share several column names such as name and major.',
    ],
    practice: 'Also return the total credits of the major’s courses for each qualifying student.',
  },
};
