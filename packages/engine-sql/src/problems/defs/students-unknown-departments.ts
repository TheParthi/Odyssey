import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.id, s.name
from students s
left join departments d on d.id = s.department_id
where d.id is null;`;

export const studentsUnknownDepartments: SqlProblemDef = {
  id: 'students-unknown-departments',
  title: 'Students enrolled in departments that do not exist',
  catalogueIds: ['lc1350'],
  interpreted: false,
  area: 11,
  concepts: ['anti-join with LEFT JOIN … IS NULL', 'NOT EXISTS as the same question', 'joining on the right column when two tables share the name id'],
  tables: [
    {
      name: 'departments',
      meaning: 'The departments a polytechnic college currently runs. Closed departments have been deleted from this table.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Department number.' },
        { name: 'name', type: 'text', meaning: 'Department name, for example Civil Engineering.' },
      ],
    },
    {
      name: 'students',
      meaning: 'Every student on the college roll, with the department they were enrolled into. Old rows can still point at a department that was closed.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Student number.' },
        { name: 'name', type: 'text', meaning: 'Student’s first name.' },
        { name: 'department_id', type: 'integer', meaning: 'Department number the student was enrolled into; it may no longer exist in departments.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Departments 10, 20 and 30 exist. Tanvi points at 40 and Rohan at 55, which were closed, so only those two are listed; Meena and Arjun in valid departments are not.',
      rows: {
        departments: [
          [10, 'Civil Engineering'],
          [20, 'Electronics'],
          [30, 'Textile Technology'],
        ],
        students: [
          [101, 'Meena', 10],
          [102, 'Tanvi', 40],
          [103, 'Arjun', 30],
          [104, 'Rohan', 55],
          [105, 'Kavya', 20],
        ],
      },
    },
    {
      id: 'shared-ids',
      name: 'Student ids that look like department ids',
      why: 'Student ids 1 and 2 equal department ids, which traps a join on s.id. Student 3 points at missing department 9 and must be listed; department 2 has no students at all and must not matter.',
      rows: {
        departments: [
          [1, 'Mechanical'],
          [2, 'Chemical'],
          [5, 'Computer Science'],
        ],
        students: [
          [1, 'Imran', 9],
          [2, 'Lakshmi', 5],
          [3, 'Nisha', 9],
          [4, 'Gopal', 1],
        ],
      },
    },
    {
      id: 'all-valid',
      name: 'Every department exists',
      why: 'All students point at real departments, so the anti-join finds nothing and the answer is empty.',
      rows: {
        departments: [
          [7, 'Architecture'],
          [8, 'Fashion Design'],
        ],
        students: [
          [201, 'Farah', 7],
          [202, 'Selvam', 8],
          [203, 'Divya', 7],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'name'],
      rows: [[102, 'Tanvi'], [104, 'Rohan']],
    },
    'shared-ids': {
      columns: ['id', 'name'],
      rows: [[1, 'Imran'], [3, 'Nisha']],
    },
    'all-valid': {
      columns: ['id', 'name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id and name of each student who will be listed.',
      why: 'The question asks for exactly these two student columns and nothing from departments.',
      how: 'In the sample the rows that survive are 102 Tanvi and 104 Rohan, taken straight from students.',
      alternatives: 'Selecting d.name as well would only ever show NULL, because a listed student has no department row.',
      tradeoff: 'Qualifying with s. avoids the ambiguity of two tables that both have id and name columns.',
      when: 'Any report that lists rows from one table based on what is missing in another table.',
    },
    {
      line: 2,
      what: 'Reads every student on the roll and calls the table s.',
      why: 'The answer is a subset of students, so students must be the table that drives the query.',
      how: 'Five students in the sample, each checked against the department list in the next line.',
      alternatives: 'Starting from departments would only show departments, never the students who point nowhere.',
      tradeoff: 'Start from the table whose rows you want returned; the other table is only a lookup.',
      when: 'Every anti-join: the outer table is the one whose unmatched rows you want.',
    },
    {
      line: 3,
      what: 'Looks up each student’s department, keeping students whose department is missing.',
      why: 'A LEFT JOIN keeps an unmatched student with NULLs in every departments column, which is the signal we test.',
      how: 'Meena finds department 10; Tanvi looks for 40, finds nothing, and keeps a row where d.id is NULL.',
      alternatives: 'NOT EXISTS (select 1 from departments d where d.id = s.department_id) asks the same thing directly.',
      tradeoff: 'The LEFT JOIN form is drawable step by step; NOT EXISTS reads closer to the English question.',
      when: 'Finding orphans: rows whose foreign key points at a row that no longer exists.',
    },
    {
      line: 4,
      what: 'Keeps only the students whose department lookup found nothing.',
      why: 'd.id can only be NULL here when the join found no department, because departments.id is a non-null key.',
      how: 'Tanvi (40) and Rohan (55) have d.id NULL and stay; Meena, Arjun and Kavya have real ids and go.',
      alternatives: 'Testing d.name is null works only while name can never be NULL; the key column is the safe choice.',
      tradeoff: 'Test a column that is NULL only when the match failed, which a primary key guarantees.',
      when: 'The final filter of every LEFT JOIN anti-join pattern.',
    },
  ],
  alternatives: [
    {
      name: 'NOT EXISTS',
      sql: `select s.id, s.name
from students s
where not exists (select 1 from departments d where d.id = s.department_id);`,
      verdict: 'equivalent',
      explanation: 'For each student, the subquery looks for a department with that number; the student is kept when there is none.',
      readability: 'Reads almost exactly like the question: students for whom no department exists.',
      performance: 'PostgreSQL plans this as an anti-join too, so the cost is the same.',
      prefer: 'NOT EXISTS when you write it by hand; the LEFT JOIN when you want to see the NULL rows in a trace.',
    },
    {
      name: 'NOT IN a list of department ids',
      sql: `select s.id, s.name
from students s
where s.department_id not in (select d.id from departments d);`,
      verdict: 'equivalent',
      explanation: 'Keeps students whose department number is not in the list of existing ids. Safe here because departments.id can never be NULL.',
      readability: 'Short and familiar, but it hides the NULL trap: one NULL in the list would make it return nothing.',
      performance: 'Usually planned as a hashed subplan; fine for small lists.',
      prefer: 'Only when the list column is guaranteed NOT NULL; otherwise use NOT EXISTS.',
    },
  ],
  debugging: [
    {
      name: 'Joining on the student’s own id',
      sql: `select s.id, s.name
from students s
left join departments d on d.id = s.id
where d.id is null;`,
      errorPattern: null,
      differsOn: ['sample', 'shared-ids', 'all-valid'],
      what: 'No error, but the wrong students come back: those whose student number happens not to be a department number.',
      where: 'The ON clause compares d.id with s.id instead of s.department_id.',
      why: 'Both tables have a column called id, and the student id has nothing to do with departments.',
      diagnose: 'In shared-ids, Imran (id 1) is missing even though his department 9 does not exist.',
      fix: 'Join on d.id = s.department_id.',
      prevent: 'Read every ON clause as a sentence: “the department whose id is the student’s department_id”.',
    },
    {
      name: 'Unqualified id after a join',
      sql: `select id, name
from students s
left join departments d on d.id = s.department_id
where d.id is null;`,
      errorPattern: 'column reference "id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'The SELECT list names id and name without a table alias.',
      why: 'Both students and departments have columns called id and name, so PostgreSQL cannot tell which one you mean.',
      diagnose: 'The error message names the ambiguous column.',
      fix: 'Write s.id and s.name.',
      prevent: 'After any join, qualify every column with its table alias.',
    },
  ],
  experiments: [
    {
      name: 'Department 40 is reopened',
      hypothesis: 'Adding department 40 back gives Tanvi a valid department, so she leaves the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into departments (id, name) values (40, 'Mining Engineering')"],
      changesResult: true,
      why: 'Tanvi’s lookup now finds a row, so d.id is no longer NULL and the WHERE drops her.',
      conclusion: 'The answer depends only on which department ids exist, not on their names.',
    },
    {
      name: 'A new department with no students',
      hypothesis: 'Opening a department nobody is enrolled in should change nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into departments (id, name) values (60, 'Printing Technology')"],
      changesResult: false,
      why: 'No student points at 60, so no join result changes; the reference never lists departments.',
      conclusion: 'Unmatched rows on the lookup side are invisible to a LEFT JOIN from students.',
    },
  ],
  teaching: {
    scenario: 'A polytechnic college closed some departments and deleted them, but the student roll was never cleaned up. The registrar wants to find the students still filed under a department that no longer exists.',
    statement: 'Return the id and name of every student whose department_id does not match any id in departments. Any order is accepted.',
    objective: 'Find rows with no partner in another table using a LEFT JOIN and an IS NULL test (an anti-join).',
    assumptions: ['departments.id is a non-null primary key.', 'Every student has a department_id, even if it points at a deleted department.'],
    intuition: 'Look up each student’s department. When the lookup comes back empty, the LEFT JOIN fills the department columns with NULL, and those NULLs are exactly the students we want.',
    construction: ['Start from students.', 'LEFT JOIN departments on the department number.', 'Keep rows where the department’s id is NULL.', 'Return the student’s id and name.'],
    processing: 'FROM students → LEFT JOIN departments (unmatched students get NULLs) → WHERE d.id IS NULL → SELECT s.id, s.name.',
    complexity: 'One hash anti-join: about O(s + d) for s students and d departments.',
    mistakes: ['Joining on s.id instead of s.department_id because both tables have an id.', 'Using an inner join, which removes exactly the rows you are looking for.', 'Using NOT IN against a column that could hold NULL.'],
    hints: ['What does a LEFT JOIN put in the department columns when there is no match?', 'Which column of departments can only be NULL when the match failed?'],
    edgeCases: ['Departments with no students do not appear.', 'Student ids that equal department ids must not confuse the join.', 'Every department exists: empty answer.'],
    postgresNotes: ['PostgreSQL refuses an unqualified column that exists in two joined tables; MySQL does too, but people often meet it first here because both tables use id and name.', 'NOT IN returns no rows if the subquery yields a NULL, in both databases; NOT EXISTS has no such trap.'],
    practice: 'Also return the department_id each listed student points at, so the registrar can see which closed departments are still referenced.',
  },
};
