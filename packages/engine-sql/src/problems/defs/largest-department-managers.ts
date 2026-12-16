import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.emp_name as manager_name, m.dep_id
from employees m
join employees d on d.dep_id = m.dep_id
where m.position = 'Manager'
group by m.emp_id, m.emp_name, m.dep_id
having count(*) = (select count(*) from employees
                   group by dep_id
                   order by count(*) desc
                   limit 1)
order by m.dep_id;`;

export const largestDepartmentManagers: SqlProblemDef = {
  id: 'largest-department-managers',
  title: 'Managers of the largest departments',
  catalogueIds: ['lc2988'],
  interpreted: false,
  area: 14,
  concepts: ['self-join to count a manager’s department', 'HAVING against the largest group size', 'ties kept at the top', 'RANK or MAX over a CTE as the alternative'],
  tables: [
    {
      name: 'employees',
      meaning: 'Staff of a regional hospital, each in one department with one job title.',
      columns: [
        { name: 'emp_id', type: 'integer', primaryKey: true, meaning: 'Staff number.' },
        { name: 'emp_name', type: 'text', meaning: 'Full name of the staff member.' },
        { name: 'dep_id', type: 'integer', meaning: 'Department the staff member works in.' },
        { name: 'position', type: 'text', meaning: "Job title; the head of a department has the title 'Manager'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Department 101 has five staff, more than 102 (three) and 103 (two), so only its manager, Rhea Kapoor, is reported.',
      rows: {
        employees: [
          [1, 'Rhea Kapoor', 101, 'Manager'],
          [2, 'Jonas Berg', 101, 'Nurse'],
          [3, 'Amara Okafor', 101, 'Nurse'],
          [4, 'Diego Ruiz', 101, 'Porter'],
          [5, 'Hana Novak', 101, 'Clerk'],
          [6, 'Tomas Lind', 102, 'Manager'],
          [7, 'Priya Nair', 102, 'Radiographer'],
          [8, 'Ola Svensson', 102, 'Radiographer'],
          [9, 'Aiko Sato', 103, 'Manager'],
          [10, 'Ben Carter', 103, 'Pharmacist'],
        ],
      },
    },
    {
      id: 'tie-for-largest',
      name: 'Two departments tie for the most staff',
      why: 'Departments 7 and 8 both have three staff, so both managers must be listed; a LIMIT 1 on the outer query would silently drop one.',
      rows: {
        employees: [
          [21, 'Lucia Romano', 7, 'Manager'],
          [22, 'Femi Adeyemi', 7, 'Nurse'],
          [23, 'Sara Holm', 7, 'Nurse'],
          [24, 'Marek Zielinski', 8, 'Manager'],
          [25, 'Nina Petrova', 8, 'Therapist'],
          [26, 'Omar Haddad', 8, 'Therapist'],
          [27, 'Yuki Mori', 9, 'Manager'],
          [28, 'Elena Costa', 9, 'Clerk'],
        ],
      },
    },
    {
      id: 'single-department',
      name: 'Only one department',
      why: 'With a single department it is automatically the largest, so a group of one department is still compared and its manager returned.',
      rows: {
        employees: [
          [31, 'Grace Mwangi', 5, 'Manager'],
          [32, 'Leo Fontaine', 5, 'Technician'],
        ],
      },
    },
    {
      id: 'no-staff',
      name: 'No staff recorded',
      why: 'With no employees there are no departments and no managers, so the correct answer is empty rather than an error.',
      rows: { employees: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['manager_name', 'dep_id'],
      rows: [['Rhea Kapoor', 101]],
    },
    'tie-for-largest': {
      columns: ['manager_name', 'dep_id'],
      rows: [['Lucia Romano', 7], ['Marek Zielinski', 8]],
    },
    'single-department': {
      columns: ['manager_name', 'dep_id'],
      rows: [['Grace Mwangi', 5]],
    },
    'no-staff': {
      columns: ['manager_name', 'dep_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the manager’s name as manager_name, followed by the department number.',
      why: 'The question asks who runs each largest department, shown with that department’s id.',
      how: 'In the sample the only surviving group is Rhea Kapoor’s, so the row is (Rhea Kapoor, 101).',
      alternatives: 'Reading the name from a CTE of department sizes joined to the manager row gives the same pair.',
      tradeoff: 'Taking both columns from the manager copy m keeps them in the GROUP BY and avoids any ambiguity.',
      when: 'Reports that name the person responsible for a group.',
    },
    {
      line: 2,
      what: 'Reads the staff table as m, the copy that will hold each department’s manager.',
      why: 'Every output row is a manager, so one copy of the table plays the manager role.',
      how: 'All ten sample staff are read as m, but only three of them will pass the position filter.',
      alternatives: 'Starting from a grouped list of departments would make the department the driving row instead of the manager.',
      tradeoff: 'Starting from the manager row keeps the query a single SELECT with a plain self-join.',
      when: 'Self-joins where one copy is the subject and the other copy supplies context.',
    },
    {
      line: 3,
      what: 'Pairs each person in m with every member of the same department, as d.',
      why: 'Counting the pairs for a manager counts the staff of that manager’s department, the manager included.',
      how: 'Rhea Kapoor (dep 101) is paired with the five people in 101, so her group will have five rows.',
      alternatives: 'A correlated subquery (select count(*) from employees d where d.dep_id = m.dep_id) gives the same size per manager.',
      tradeoff: 'The join multiplies rows (5 × 5 for dep 101 before filtering) but keeps the size as an ordinary aggregate.',
      when: 'Attaching a group-level count to one representative row of the group.',
    },
    {
      line: 4,
      what: 'Keeps only pairs whose m side is a department manager.',
      why: 'Only managers are reported, and each department has one, so this leaves one group per department.',
      how: "Rhea Kapoor, Tomas Lind and Aiko Sato have position 'Manager'; the nurses, porters and clerks are dropped as m.",
      alternatives: "A case-insensitive test such as lower(m.position) = 'manager' would also accept a title typed in another case.",
      tradeoff: 'An exact match is faithful to the stored title; it would miss a misspelled title, which the data does not contain.',
      when: 'Choosing which rows play a role, such as head, owner or primary contact.',
    },
    {
      line: 5,
      what: 'Makes one group per manager, listing every selected column of m.',
      why: 'COUNT(*) per group then equals the number of staff in that manager’s department.',
      how: 'Group (1, Rhea Kapoor, 101) has 5 rows, (6, Tomas Lind, 102) has 3 and (9, Aiko Sato, 103) has 2.',
      alternatives: 'PostgreSQL also accepts group by m.emp_id alone, because emp_id is the key and determines name and department.',
      tradeoff: 'Listing every column is longer, but it is portable and it is the form the trace can draw.',
      when: 'Grouping per entity while still selecting its descriptive columns.',
    },
    {
      line: 6,
      what: 'Keeps a manager only when their department size equals the largest department size.',
      why: 'Equality with the maximum keeps every tied department, which the question requires.',
      how: 'The largest size in the sample is 5, so only Rhea Kapoor’s group of 5 passes.',
      alternatives: 'having count(*) >= all (select count(*) from employees group by dep_id) states the same test without LIMIT.',
      tradeoff: 'Comparing with one number is easy to read; the number itself must be computed with a small subquery.',
      when: 'Selecting the top group or groups by size while keeping ties.',
    },
    {
      line: 7,
      what: 'Inside the subquery, counts the staff of every department.',
      why: 'The benchmark is the size of the biggest department, so all department sizes are needed first.',
      how: 'In the sample the subquery produces the sizes 5, 3 and 2.',
      alternatives: 'In a CTE the same grouping could be reused both for the benchmark and for the join.',
      tradeoff: 'Recounting the table in a subquery is simple and cheap on a staff table of this size.',
      when: 'Benchmarks that are an extreme of a grouped count.',
    },
    {
      line: 8,
      what: 'Sorts those department sizes from the largest down.',
      why: 'Putting the largest size first lets LIMIT pick it out without a nested aggregate.',
      how: 'The sizes become 5, 3, 2 in that order.',
      alternatives: 'max(count(*)) is not allowed, because aggregate calls cannot be nested; a derived table with max(cnt) works.',
      tradeoff: 'ORDER BY with LIMIT is a common idiom for the top value but reads less directly than MAX.',
      when: 'Getting the top value of an aggregate without a derived table.',
    },
    {
      line: 9,
      what: 'Keeps only the first, largest department size, which becomes the scalar result.',
      why: 'A scalar subquery must return one value, and only the top size is the benchmark.',
      how: 'The subquery returns 5 for the sample and 3 for the tie case, where two departments share that size.',
      alternatives: 'Using LIMIT 1 on the outer query instead would lose a tied department’s manager.',
      tradeoff: 'LIMIT on the benchmark is safe because tied sizes are equal numbers; LIMIT on the answer is not.',
      when: 'Turning a sorted list of numbers into its single top value.',
    },
    {
      line: 10,
      what: 'Sorts the reported managers by department number and ends the statement.',
      why: 'The question asks for the result ordered by dep_id ascending.',
      how: 'In the tie case department 7 (Lucia Romano) comes before department 8 (Marek Zielinski).',
      alternatives: 'Ordering by manager_name would also be deterministic but is not the requested order.',
      tradeoff: 'dep_id is unique among the output rows because each department has one manager.',
      when: 'Presenting tied winners in a stable order.',
    },
  ],
  alternatives: [
    {
      name: 'Department sizes in a CTE compared with their maximum',
      sql: `with sizes as (
  select dep_id, count(*) as cnt
  from employees
  group by dep_id
)
select e.emp_name as manager_name, s.dep_id
from sizes s
join employees e on e.dep_id = s.dep_id and e.position = 'Manager'
where s.cnt = (select max(cnt) from sizes)
order by s.dep_id;`,
      verdict: 'equivalent',
      explanation: 'Counts each department once, takes the largest count with MAX, and joins the managers of the departments that reach it.',
      readability: 'Very clear once CTEs are familiar: one step for sizes, one step for the answer.',
      performance: 'No self-join; one grouping pass and a small join.',
      prefer: 'This in everyday work; the reference where the query must stay a single drawable SELECT.',
    },
    {
      name: 'Outer LIMIT 1',
      sql: `select m.emp_name as manager_name, m.dep_id
from employees m
join employees d on d.dep_id = m.dep_id
where m.position = 'Manager'
group by m.emp_id, m.emp_name, m.dep_id
order by count(*) desc, m.dep_id
limit 1;`,
      verdict: 'differs',
      differsOn: ['tie-for-largest'],
      explanation: 'Sorting managers by department size and keeping one row drops every other department tied for the top.',
      readability: 'Short and tempting, which is why ties get lost.',
      performance: 'Slightly cheaper: no benchmark subquery.',
      prefer: 'The reference: the question keeps all tied departments.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the manager filter',
      sql: `select m.emp_name as manager_name, m.dep_id
from employees m
join employees d on d.dep_id = m.dep_id
group by m.emp_id, m.emp_name, m.dep_id
having count(*) = (select count(*) from employees
                   group by dep_id
                   order by count(*) desc
                   limit 1)
order by m.dep_id;`,
      errorPattern: null,
      differsOn: ['sample', 'tie-for-largest', 'single-department'],
      what: 'No error, but every member of the largest department is reported as its manager.',
      where: "The missing where m.position = 'Manager'.",
      why: 'Without the filter every person in the department forms a group of the same size and passes HAVING.',
      diagnose: 'Several rows share the same dep_id, and nurses and porters appear under manager_name.',
      fix: "Add where m.position = 'Manager' before grouping.",
      prevent: 'When an output column is named after a role, check that the query actually selects that role.',
    },
    {
      name: 'Nesting MAX around COUNT',
      sql: `select m.emp_name as manager_name, m.dep_id
from employees m
join employees d on d.dep_id = m.dep_id
where m.position = 'Manager'
group by m.emp_id, m.emp_name, m.dep_id
having count(*) = max(count(*))
order by m.dep_id;`,
      errorPattern: 'aggregate function calls cannot be nested',
      what: 'PostgreSQL refuses the statement.',
      where: 'max(count(*)) in the HAVING clause.',
      why: 'Each aggregate works on the rows of one group; a maximum over all groups needs its own query level.',
      diagnose: 'The error says aggregate function calls cannot be nested.',
      fix: 'Compute the department sizes in a subquery (or CTE) and take their maximum there.',
      prevent: 'An aggregate of aggregates always needs a second level: a subquery, a CTE or a window function.',
    },
  ],
  experiments: [
    {
      name: 'Department 102 hires two more radiographers',
      hypothesis: 'Two hires bring department 102 to five staff, tying with 101, so Tomas Lind joins Rhea Kapoor in the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into employees (emp_id, emp_name, dep_id, position) values (11, 'Ines Duarte', 102, 'Radiographer')",
        "insert into employees (emp_id, emp_name, dep_id, position) values (12, 'Karl Weber', 102, 'Radiographer')",
      ],
      changesResult: true,
      why: 'The largest size stays 5, but now two departments reach it, and the equality test keeps both.',
      conclusion: 'Comparing with the maximum keeps ties automatically; nothing in the query had to change.',
    },
    {
      name: 'At least the largest size',
      hypothesis: 'Changing = to >= in HAVING returns the same managers, because no department can be larger than the largest.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select m.emp_name as manager_name, m.dep_id
from employees m
join employees d on d.dep_id = m.dep_id
where m.position = 'Manager'
group by m.emp_id, m.emp_name, m.dep_id
having count(*) >= (select count(*) from employees
                    group by dep_id
                    order by count(*) desc
                    limit 1)
order by m.dep_id;`,
      changesResult: false,
      why: 'The benchmark is the maximum size, so “greater than” it never happens and >= behaves like =.',
      conclusion: 'When the benchmark is the maximum, = and >= agree; the choice only matters for other thresholds.',
    },
  ],
  teaching: {
    scenario: 'A hospital board wants to thank the managers who run its biggest departments. If several departments are equally the biggest, all of their managers should be thanked.',
    statement: "Find the department or departments with the most employees and return each one's manager (the employee whose position is 'Manager') as manager_name, together with dep_id, ordered by dep_id ascending. Keep every department tied for the most employees.",
    objective: 'Count group sizes, compare each with the largest size so ties survive, and pick out one role per group.',
    assumptions: ["Each department has exactly one employee whose position is 'Manager'.", 'Department size counts every employee in it, the manager included.', "The title is stored exactly as 'Manager'."],
    intuition: 'Work out how big every department is, find the biggest size, and then name the manager of each department that is that big.',
    construction: ['Read the managers as m.', 'Self-join to every staff member of the same department and count the pairs.', 'Compute the largest department size in a subquery.', 'Keep managers whose count equals it and order by dep_id.'],
    processing: "FROM employees m JOIN employees d → WHERE m.position = 'Manager' → GROUP BY the manager → HAVING count(*) = (largest size from the subquery) → SELECT → ORDER BY dep_id.",
    complexity: 'The self-join produces the sum of squared department sizes before filtering; a CTE version counts in one O(n) pass.',
    mistakes: ['Using LIMIT 1 on the answer and losing tied departments.', 'Nesting max(count(*)), which PostgreSQL rejects.', 'Forgetting to keep only the managers.'],
    hints: ['How many staff are in each department?', 'What is the largest of those numbers?', 'How do you keep two departments that both reach it?'],
    edgeCases: ['Two departments tied for the most staff.', 'A single department, which is automatically the largest.', 'No staff at all, giving an empty answer.'],
    postgresNotes: ['MySQL lets you write GROUP BY 1 or ORDER BY 2 by position, and PostgreSQL accepts that too, but naming the columns is clearer.', 'Neither database allows max(count(*)); both need a subquery, a CTE or a window function for the largest group.'],
    practice: 'Return the managers of the smallest departments instead, keeping ties, and check the tie case still works.',
  },
};
