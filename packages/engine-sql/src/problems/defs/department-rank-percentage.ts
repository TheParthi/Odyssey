import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.student_id,
       s.department_id,
       coalesce(round(
         (select count(*) from students h
           where h.department_id = s.department_id and h.mark > s.mark) * 100.0
         / nullif((select count(*) from students d
                   where d.department_id = s.department_id) - 1, 0),
         2), 0.00) as percentage
from students s
order by s.student_id;`;

export const departmentRankPercentage: SqlProblemDef = {
  id: 'department-rank-percentage',
  title: 'A student’s rank in their department as a percentage',
  catalogueIds: ['lc2346'],
  interpreted: false,
  area: 14,
  concepts: ['rank with ties as 1 + the number of higher marks', 'correlated subqueries in place of RANK() and COUNT() OVER', 'NULLIF to avoid dividing by zero', 'numeric division and ROUND to two decimals'],
  tables: [
    {
      name: 'students',
      meaning: 'Final-exam results at a technical college, one row per student.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'The student’s college number.' },
        { name: 'department_id', type: 'integer', meaning: 'The department the student is enrolled in.' },
        { name: 'mark', type: 'integer', meaning: 'The student’s final-exam mark out of 100.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Three departments',
      why: 'Department 10 has a tie for second place, so ranks run 1, 2, 2, 4; department 20 has no ties; department 30 has a single student, whose formula would divide by zero.',
      rows: {
        students: [
          [101, 10, 88],
          [102, 10, 74],
          [103, 10, 74],
          [104, 10, 51],
          [201, 20, 95],
          [202, 20, 80],
          [203, 20, 62],
          [301, 30, 77],
        ],
      },
    },
    {
      id: 'ties-and-thirds',
      name: 'Repeating decimals and an all-tied department',
      why: 'A seven-student department divides by 6, giving 16.67, 66.67 and 83.33 after rounding, with a tie at rank 2; in department 6 every mark is equal, so everyone shares rank 1 and scores 0.',
      rows: {
        students: [
          [501, 5, 90],
          [502, 5, 85],
          [503, 5, 85],
          [504, 5, 70],
          [505, 5, 66],
          [506, 5, 60],
          [507, 5, 41],
          [601, 6, 72],
          [602, 6, 72],
          [603, 6, 72],
        ],
      },
    },
    {
      id: 'no-students',
      name: 'No results yet',
      why: 'Before any exam is marked the table is empty, so there is nobody to rank and the answer is empty.',
      rows: { students: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['student_id', 'department_id', 'percentage'],
      rows: [[101, 10, '0.00'], [102, 10, '33.33'], [103, 10, '33.33'], [104, 10, '100.00'], [201, 20, '0.00'], [202, 20, '50.00'], [203, 20, '100.00'], [301, 30, '0.00']],
    },
    'ties-and-thirds': {
      columns: ['student_id', 'department_id', 'percentage'],
      rows: [[501, 5, '0.00'], [502, 5, '16.67'], [503, 5, '16.67'], [504, 5, '50.00'], [505, 5, '66.67'], [506, 5, '83.33'], [507, 5, '100.00'], [601, 6, '0.00'], [602, 6, '0.00'], [603, 6, '0.00']],
    },
    'no-students': {
      columns: ['student_id', 'department_id', 'percentage'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the student’s number as the first column of the answer.',
      why: 'The answer has exactly one row per student, identified by their college number.',
      how: 'Student 101, the top mark in department 10, is the first row of the sample answer.',
      alternatives: 'Selecting * would bring the mark along too, which the question does not ask for.',
      tradeoff: 'Listing the exact columns keeps the answer’s shape equal to the question’s.',
      when: 'Every per-row report that must match a fixed output shape.',
    },
    {
      line: 2,
      what: 'Returns the department the student belongs to as the second column.',
      why: 'The percentage only means something together with the department it was measured in.',
      how: 'Students 101 to 104 all show department 10, so their percentages compare within that group.',
      alternatives: 'A department name would need a join to a departments table, which this schema does not have.',
      tradeoff: 'The number is enough here and costs nothing extra to return.',
      when: 'Whenever a figure is relative to a group, return the group with it.',
    },
    {
      line: 3,
      what: 'Opens the percentage expression: round it, then turn a missing value into 0.00.',
      why: 'The question asks for two decimals, and a lone student’s division produces NULL that must become 0.',
      how: 'For student 301, alone in department 30, round gives NULL and coalesce replaces it with 0.00, keeping the two decimals.',
      alternatives: 'A CASE testing the department size first would avoid the NULL instead of repairing it.',
      tradeoff: 'NULLIF plus COALESCE is compact; CASE spells the lone-student rule out more explicitly.',
      when: 'Any ratio whose denominator can legitimately be zero.',
    },
    {
      line: 4,
      what: 'Starts a subquery counting other students in the same department, aliased h.',
      why: 'Rank with shared ties equals one plus the number of students with a strictly higher mark.',
      how: 'For student 102 (74 in department 10) only student 101 with 88 is higher, so the count is 1.',
      alternatives: 'rank() over (partition by department_id order by mark desc) - 1 gives the same number directly.',
      tradeoff: 'The correlated count is drawable step by step; the window function is shorter and scans once.',
      when: 'Computing a rank without window functions, or explaining what RANK means.',
    },
    {
      line: 5,
      what: 'Restricts the count to the same department and higher marks, then scales it by 100.0.',
      why: 'rank − 1 is exactly the number of strictly higher marks, and 100.0 makes the division numeric.',
      how: 'Students 102 and 103 both have 74, so both count one higher mark: 1 × 100.0 = 100.0.',
      alternatives: 'Using >= would count the student’s own row and ties, giving the wrong rank for ties.',
      tradeoff: 'Strict > is what makes equal marks share a rank, as the question requires.',
      when: 'Tie-sharing ranks (RANK semantics) with a correlated count.',
    },
    {
      line: 6,
      what: 'Divides by the department size minus one, made NULL when that would be zero.',
      why: 'The formula divides by the number of students in the department minus one.',
      how: 'Department 10 has 4 students, so the divisor is 3 and student 102 gets 100.0 / 3 = 33.33.',
      alternatives: 'count(*) over (partition by department_id) - 1 would compute the size as a window instead.',
      tradeoff: 'NULLIF trades a hard “division by zero” error for a NULL that COALESCE can handle.',
      when: 'Dividing by a count that may be zero for some groups.',
    },
    {
      line: 7,
      what: 'Counts the students of the current student’s department for the divisor.',
      why: 'Each department has its own size, so the count must be tied to the outer row’s department.',
      how: 'Department 20 has 3 students, so its divisor is 2: 0, 50.00 and 100.00 for its three students.',
      alternatives: 'A join to a grouped count per department would need a derived table in FROM.',
      tradeoff: 'The correlated count repeats per student, which is fine for a class-sized table.',
      when: 'Group sizes next to individual rows without a window function.',
    },
    {
      line: 8,
      what: 'Rounds to two decimals, defaults to 0 and names the column percentage.',
      why: 'The question fixes the precision at two decimals and the output column name.',
      how: 'In the second case 100.0 / 6 = 16.666… becomes 16.67 and 500.0 / 6 becomes 83.33.',
      alternatives: 'to_char would format the number as text, but text would not compare as a number.',
      tradeoff: 'round on numeric keeps a real number with an exact two-decimal value.',
      when: 'Any percentage reported to a fixed precision.',
    },
    {
      line: 9,
      what: 'Reads every student once as the outer row, aliased s.',
      why: 'Every student gets a percentage, so every row of students drives one answer row.',
      how: 'The sample has eight students, so the answer has eight rows.',
      alternatives: 'No filter is needed; even a lone student appears, with 0.00.',
      tradeoff: 'The outer alias lets the subqueries refer to the current student’s department and mark.',
      when: 'The outer table of any correlated subquery.',
    },
    {
      line: 10,
      what: 'Sorts the answer by student number and ends the statement.',
      why: 'Any order is accepted; student order makes the answer easy to check against the input.',
      how: 'Students 101 to 104 come first, then 201 to 203, then 301.',
      alternatives: 'order by department_id, percentage would read like a ranking sheet per department.',
      tradeoff: 'The sort is a small cost on top of the subqueries.',
      when: 'Presenting a per-student list.',
    },
  ],
  alternatives: [
    {
      name: 'RANK and COUNT as window functions',
      sql: `select student_id,
       department_id,
       coalesce(round((rank() over (partition by department_id order by mark desc) - 1) * 100.0
             / nullif(count(*) over (partition by department_id) - 1, 0), 2), 0.00) as percentage
from students
order by student_id;`,
      verdict: 'equivalent',
      explanation: 'RANK gives tied marks the same rank and skips the next ones, exactly like 1 + the number of higher marks; COUNT OVER is the department size.',
      readability: 'Shorter and names the idea directly.',
      performance: 'One sort per department instead of two subqueries per student.',
      prefer: 'This in practice; the reference when the steps must be drawn.',
    },
    {
      name: 'DENSE_RANK instead of RANK',
      sql: `select student_id,
       department_id,
       coalesce(round((dense_rank() over (partition by department_id order by mark desc) - 1) * 100.0
             / nullif(count(*) over (partition by department_id) - 1, 0), 2), 0.00) as percentage
from students;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-thirds'],
      explanation: 'DENSE_RANK does not skip a rank after a tie, so student 104 ranks 3rd instead of 4th and gets 66.67 instead of 100.00.',
      readability: 'Looks the same.',
      performance: 'The same.',
      prefer: 'The reference: the rank after a tie must skip.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select s.student_id, s.department_id,
       coalesce((select count(*) from students h where h.department_id = s.department_id and h.mark > s.mark) * 100
         / nullif((select count(*) from students d where d.department_id = s.department_id) - 1, 0), 0) as percentage
from students s;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-thirds'],
      what: 'No error, but 33.33 comes out as 33 and 16.67 as 16.',
      where: '`* 100` keeps both sides of the division as integers.',
      why: 'PostgreSQL drops the fraction when it divides an integer by an integer.',
      diagnose: 'Percentages are all whole numbers even where the divisor is 3 or 6.',
      fix: 'Multiply by 100.0, or cast one side to numeric.',
      prevent: 'Before every division, check whether both sides are integers.',
    },
    {
      name: 'No guard for a lone student',
      sql: `select s.student_id, s.department_id,
       round((select count(*) from students h where h.department_id = s.department_id and h.mark > s.mark) * 100.0
         / ((select count(*) from students d where d.department_id = s.department_id) - 1), 2) as percentage
from students s;`,
      errorPattern: 'division by zero',
      what: 'PostgreSQL stops with an error on the sample.',
      where: 'The divisor for department 30, which has one student, is 1 − 1 = 0.',
      why: 'PostgreSQL raises an error on division by zero; MySQL quietly returns NULL.',
      diagnose: 'A “division by zero” error that only some datasets trigger.',
      fix: 'Wrap the divisor in nullif(…, 0) and the result in coalesce(…, 0).',
      prevent: 'Ask what happens to a group of one whenever you divide by a group size minus one.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select s.student_id, s.department_id,
       ifnull(round((select count(*) from students h where h.department_id = s.department_id and h.mark > s.mark) * 100.0
         / nullif((select count(*) from students d where d.department_id = s.department_id) - 1, 0), 2), 0) as percentage
from students s;`,
      errorPattern: 'function ifnull\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The IFNULL call.',
      why: 'IFNULL is a MySQL function; PostgreSQL’s standard spelling is COALESCE.',
      diagnose: 'A “function ifnull(…) does not exist” error.',
      fix: 'Replace ifnull with coalesce.',
      prevent: 'Use COALESCE everywhere; it works in both databases.',
    },
  ],
  experiments: [
    {
      name: 'The lone student gets a classmate',
      hypothesis: 'Adding a lower mark to department 30 gives it a divisor of 1, so student 301 stays at 0 and the newcomer gets 100.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into students (student_id, department_id, mark) values (302, 30, 59)'],
      why: 'Department 30 now has two students: the higher ranks 1 (0.00) and the lower ranks 2 ((2 − 1) × 100 / 1 = 100.00).',
      conclusion: 'The zero-divisor rule only matters for a department of exactly one student.',
      changesResult: true,
    },
    {
      name: 'Count ties as higher',
      hypothesis: 'Changing h.mark > s.mark to h.mark >= s.mark counts the student and their ties, so every rank shifts.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s.student_id,
       s.department_id,
       coalesce(round(
         (select count(*) from students h
           where h.department_id = s.department_id and h.mark >= s.mark) * 100.0
         / nullif((select count(*) from students d
                   where d.department_id = s.department_id) - 1, 0),
         2), 0.00) as percentage
from students s
order by s.student_id;`,
      why: 'With >= each student counts themself, and students 102 and 103 also count each other.',
      conclusion: 'Strict > is what turns a correlated count into RANK semantics.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A technical college publishes how each student placed within their own department, as a percentage from the top (0) to the bottom (100).',
    statement: 'For every student return student_id, department_id and percentage = (rank − 1) × 100 / (number of students in the department − 1), rounded to two decimals. Rank is by mark, highest first, and equal marks share a rank. A student alone in their department gets 0.00. Any order is accepted.',
    objective: 'Compute a tie-sharing rank and a group size with correlated subqueries, then divide safely in numeric.',
    assumptions: ['A department with a single student gets 0.00, because its divisor is zero.', 'Equal marks share a rank and the next rank is skipped (RANK, not DENSE_RANK).', 'Rounding is to two decimals, half away from zero as PostgreSQL rounds numeric.'],
    intuition: 'Your rank minus one is just how many classmates in your department beat you; divide that by how many classmates you have.',
    construction: ['For each student count departmental marks strictly higher than theirs.', 'Count the department’s students and subtract one.', 'Multiply by 100.0 and divide, with NULLIF guarding zero.', 'Round to two decimals and turn NULL into 0.00.'],
    processing: 'FROM students s → for each row run the two correlated counts → compute and ROUND the ratio → COALESCE → SELECT → ORDER BY.',
    complexity: 'Two correlated counts per student: O(n²) as written, O(n log n) with the window form.',
    mistakes: ['Integer division turning 33.33 into 33.', 'Dividing by zero for a one-student department.', 'DENSE_RANK, which does not skip after ties.'],
    hints: ['What is a student’s rank if three classmates scored higher?', 'What is the divisor in a department of one?', 'What type do you get from 1 * 100 / 3?'],
    edgeCases: ['One student in a department: 0.', 'Everyone tied: all 0.', 'Divisors like 3 and 6 that make repeating decimals.', 'No students: empty.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (100 / 3 = 33); MySQL returns a decimal. Multiply by 100.0 first.', 'PostgreSQL ROUND(x, 2) needs a numeric argument; 100.0 is numeric, so the result can be rounded.', 'PostgreSQL raises an error on division by zero where MySQL returns NULL; NULLIF reproduces the MySQL behaviour.', 'MySQL IFNULL becomes COALESCE in PostgreSQL.'],
    practice: 'Also return the student’s plain rank within the department, computed with the same correlated count.',
  },
};
