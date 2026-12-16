import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select d.dept_name, count(s.student_id) as student_number
from department d
left join student s on s.dept_id = d.dept_id
group by d.dept_id, d.dept_name
order by student_number desc, d.dept_name;`;

export const departmentStudentCounts: SqlProblemDef = {
  id: 'department-student-counts',
  title: 'Students per department, empty departments included',
  catalogueIds: ['lc580'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN keeps departments with no students', 'COUNT(column) counts 0 for the NULL row', 'GROUP BY key and name', 'two-key ORDER BY with a tie-break'],
  tables: [
    {
      name: 'department',
      meaning: 'Departments of a polytechnic college.',
      columns: [
        { name: 'dept_id', type: 'integer', primaryKey: true, meaning: 'Department number.' },
        { name: 'dept_name', type: 'text', meaning: 'Department name, as printed on the prospectus.' },
      ],
    },
    {
      name: 'student',
      meaning: 'Students enrolled at the college, each in exactly one department.',
      columns: [
        { name: 'student_id', type: 'integer', primaryKey: true, meaning: 'Enrolment number.' },
        { name: 'student_name', type: 'text', meaning: 'Student’s first name.' },
        { name: 'gender', type: 'text', meaning: "'F' or 'M', as recorded at admission." },
        { name: 'dept_id', type: 'integer', references: 'department.dept_id', meaning: 'The department the student is enrolled in.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Mechanical has three students, Civil two, Textiles none. Textiles must still be listed, with 0, at the bottom.',
      rows: {
        department: [
          [10, 'Mechanical'],
          [20, 'Civil'],
          [30, 'Textiles'],
        ],
        student: [
          [501, 'Ishaan', 'M', 10],
          [502, 'Meera', 'F', 20],
          [503, 'Farhan', 'M', 10],
          [504, 'Lavanya', 'F', 10],
          [505, 'Rohit', 'M', 20],
        ],
      },
    },
    {
      id: 'ties-and-zeros',
      name: 'Tied counts and two empty departments',
      why: 'Physics and Botany both have two students and Zoology and Accounts both have none, so the name tie-break decides the order within each tie.',
      rows: {
        department: [
          [1, 'Physics'],
          [2, 'Zoology'],
          [3, 'Botany'],
          [4, 'Accounts'],
        ],
        student: [
          [11, 'Kavin', 'M', 1],
          [12, 'Divya', 'F', 3],
          [13, 'Sneha', 'F', 1],
          [14, 'Arun', 'M', 3],
        ],
      },
    },
    {
      id: 'no-departments',
      name: 'No departments yet',
      why: 'A new college with no departments and no students: there is nothing to list, so the answer is empty.',
      rows: { department: [], student: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['dept_name', 'student_number'],
      rows: [['Mechanical', 3], ['Civil', 2], ['Textiles', 0]],
    },
    'ties-and-zeros': {
      columns: ['dept_name', 'student_number'],
      rows: [['Botany', 2], ['Physics', 2], ['Accounts', 0], ['Zoology', 0]],
    },
    'no-departments': {
      columns: ['dept_name', 'student_number'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each department’s name and how many students it has.',
      why: 'The report is one row per department with its head count, called student_number.',
      how: 'Mechanical counts student ids 501, 503 and 504 for 3; Textiles has only a NULL id, so it counts 0.',
      alternatives: 'count(*) would count the NULL row a LEFT JOIN makes and show 1 for an empty department.',
      tradeoff: 'Counting a column from the right-hand table is what turns “no match” into 0.',
      when: 'Counting children per parent when some parents have none.',
    },
    {
      line: 2,
      what: 'Starts from the department table, calling it d.',
      why: 'Every department must appear, so the table that lists them all drives the query.',
      how: 'Mechanical, Civil and Textiles all enter, whether or not anyone studies there.',
      alternatives: 'Starting from student and RIGHT JOINing department gives the same rows.',
      tradeoff: 'LEFT JOIN from the complete table reads most naturally left to right.',
      when: 'Reports that must show every member of a list, even the empty ones.',
    },
    {
      line: 3,
      what: 'Attaches each department’s students, keeping departments with none.',
      why: 'An inner join would drop Textiles, which has no matching student rows.',
      how: 'Mechanical gets three rows; Textiles gets one row whose student columns are all NULL.',
      alternatives: 'A correlated subquery (select count(*) from student …) in the SELECT list avoids the join.',
      tradeoff: 'The join plus GROUP BY is one pass; the subquery runs once per department.',
      when: 'Whenever the parent table must survive a missing child.',
    },
    {
      line: 4,
      what: 'Makes one group per department, by number and name.',
      why: 'The count is per department; dept_name is grouped because it is selected and sorted on.',
      how: 'The three Mechanical rows form one group with key (10, Mechanical).',
      alternatives: 'group by d.dept_id alone is valid PostgreSQL because dept_id is the key, but the trace cannot draw it.',
      tradeoff: 'Including dept_id keeps two departments with the same name apart.',
      when: 'Grouping after a join where the output shows a descriptive column.',
    },
    {
      line: 5,
      what: 'Sorts by head count, largest first, then by name A to Z.',
      why: 'The question fixes this order, and the name breaks ties in the count.',
      how: 'Mechanical 3, Civil 2, Textiles 0; in the tie case Botany comes before Physics at 2.',
      alternatives: 'order by 2 desc, 1 uses positions, which breaks silently if columns move.',
      tradeoff: 'Naming the alias and the column is clearer than positions.',
      when: 'Ranked lists that must be fully deterministic.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated count per department',
      sql: `select d.dept_name,
       (select count(*) from student s where s.dept_id = d.dept_id) as student_number
from department d
order by student_number desc, d.dept_name;`,
      verdict: 'equivalent',
      explanation: 'For each department a subquery counts its students; COUNT over no rows is 0, so empty departments are handled without a join.',
      readability: 'Reads like the question: for each department, count its students.',
      performance: 'One small lookup per department; fine with an index on student.dept_id.',
      prefer: 'Either; the join form is the one the curriculum practises here.',
    },
    {
      name: 'Inner join',
      sql: `select d.dept_name, count(s.student_id) as student_number
from department d
join student s on s.dept_id = d.dept_id
group by d.dept_id, d.dept_name
order by student_number desc, d.dept_name;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-zeros'],
      explanation: 'Departments without students have no joined rows and disappear instead of showing 0.',
      readability: 'Looks almost the same, which is why the bug is easy to miss.',
      performance: 'Marginally cheaper.',
      prefer: 'The reference: empty departments are part of the answer.',
    },
  ],
  debugging: [
    {
      name: 'COUNT(*) after a LEFT JOIN',
      sql: `select d.dept_name, count(*) as student_number
from department d
left join student s on s.dept_id = d.dept_id
group by d.dept_id, d.dept_name
order by student_number desc, d.dept_name;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-zeros'],
      what: 'No error; every empty department shows 1 instead of 0.',
      where: 'count(*) in the SELECT list.',
      why: 'The LEFT JOIN gives an empty department one row of NULLs, and count(*) counts rows, NULL or not.',
      diagnose: 'A department you know is empty shows a count of 1.',
      fix: 'Count a column from the student side: count(s.student_id).',
      prevent: 'After a LEFT JOIN, always count a right-hand column.',
    },
    {
      name: 'Selecting the name without grouping it',
      sql: `select d.dept_name, count(s.student_id) as student_number
from department d
left join student s on s.dept_id = d.dept_id
group by s.dept_id
order by student_number desc, d.dept_name;`,
      errorPattern: 'column "d\\.dept_name" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: 'group by s.dept_id while selecting d.dept_name.',
      why: 'Grouping by the student side’s column does not determine the department name, and it would also lump all empty departments into one NULL group.',
      diagnose: 'An error saying d.dept_name must appear in the GROUP BY clause.',
      fix: 'Group by the department side: d.dept_id, d.dept_name.',
      prevent: 'Group by the columns of the table that defines the rows of the answer.',
    },
  ],
  experiments: [
    {
      name: 'Textiles admits its first student',
      hypothesis: 'One student moves Textiles from 0 to 1; it stays last because 1 is still the smallest count.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into student (student_id, student_name, gender, dept_id) values (506, 'Nandini', 'F', 30)"],
      why: 'The NULL row from the LEFT JOIN is replaced by a real student row.',
      conclusion: 'The order holds, but the count changes, showing the count was 0 and not missing.',
      changesResult: true,
    },
    {
      name: 'Drop the tie-break',
      hypothesis: 'In the sample no two departments have the same count, so ordering by count alone gives the same answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select d.dept_name, count(s.student_id) as student_number
from department d
left join student s on s.dept_id = d.dept_id
group by d.dept_id, d.dept_name
order by student_number desc;`,
      why: 'With counts 3, 2 and 0 the first key already decides everything.',
      conclusion: 'A tie-break only matters when ties exist; it must still be written, because data like the tie case will have them.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A polytechnic college prints a yearly prospectus listing every department with its current number of students, including new departments that have none yet.',
    statement: 'Return dept_name and student_number for every department, where student_number is how many students are enrolled in it (0 if none). Sort by student_number descending, then dept_name ascending.',
    objective: 'Keep empty groups with a LEFT JOIN, count a right-hand column so they show 0, and order with a deterministic tie-break.',
    assumptions: ['Every student belongs to a department that exists.', 'Names are compared in ordinary alphabetical order.'],
    intuition: 'Start from the list of departments, hang each department’s students under it, and count them; a department with no students counts zero.',
    construction: ['Read department.', 'LEFT JOIN student on dept_id.', 'Group per department.', 'Count student ids.', 'Order by count descending, then name.'],
    processing: 'FROM department → LEFT JOIN student → GROUP BY dept_id, dept_name → COUNT(s.student_id) → SELECT → ORDER BY student_number DESC, dept_name.',
    complexity: 'One join and one grouping pass, about O(d + s), plus sorting d result rows.',
    mistakes: ['Using an inner join and losing empty departments.', 'count(*) after a LEFT JOIN, which counts 1 for empty departments.', 'Forgetting the name tie-break.'],
    hints: ['Which table lists every department, even empty ones?', 'What does count(*) count for a row whose student columns are NULL?'],
    edgeCases: ['Departments with zero students.', 'Departments tied on count.', 'No departments at all: empty result.'],
    postgresNotes: ['PostgreSQL insists that every selected non-aggregated column is grouped (or determined by a grouped key); MySQL without ONLY_FULL_GROUP_BY lets it slide.'],
    practice: 'Also show how many of each department’s students are F, still including departments with none.',
  },
};
