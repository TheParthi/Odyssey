import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select name, role, salary
from payroll
where salary not between 30000 and 60000
order by salary, name;`;

export const salariesOutsideRange: SqlProblemDef = {
  id: 'salaries-outside-range',
  title: 'Salaries outside the expected range',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf45',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 45 before that page was opened; the page turned out to pose a different task, so row 45 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 7,
  concepts: ['BETWEEN', 'NOT', 'inclusive ranges', 'NULL with NOT BETWEEN'],
  tables: [
    {
      name: 'payroll',
      meaning: 'One row per person on a start-up’s monthly payroll.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Employee number.' },
        { name: 'name', type: 'text', meaning: 'Their name.' },
        { name: 'role', type: 'text', meaning: 'Their job title.' },
        { name: 'salary', type: 'integer', nullable: true, meaning: 'Monthly salary in rupees; NULL while an offer is still being negotiated.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Salaries below, inside and above the 30,000–60,000 band, including both exact edges.',
      rows: {
        payroll: [
          [1, 'Ira', 'Intern', 18000],
          [2, 'Jai', 'Engineer', 30000],
          [3, 'Kavi', 'Engineer', 45000],
          [4, 'Lata', 'Designer', 60000],
          [5, 'Manu', 'Lead', 82000],
          [6, 'Noor', 'Analyst', 29999],
        ],
      },
    },
    {
      id: 'pending-offer',
      name: 'An offer still being negotiated',
      why: 'One salary is NULL. `NULL NOT BETWEEN …` is UNKNOWN, so that person is not reported — correct, because nobody knows yet whether the salary will be outside the band.',
      rows: {
        payroll: [
          [1, 'Ira', 'Intern', 18000],
          [2, 'Om', 'Engineer', null],
        ],
      },
    },
    {
      id: 'all-inside',
      name: 'Everyone inside the band',
      why: 'Every salary is within 30,000–60,000 inclusive, so the answer is empty.',
      rows: {
        payroll: [
          [1, 'Jai', 'Engineer', 30000],
          [2, 'Lata', 'Designer', 60000],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'role', 'salary'],
      rows: [
        ['Ira', 'Intern', 18000],
        ['Noor', 'Analyst', 29999],
        ['Manu', 'Lead', 82000],
      ],
    },
    'pending-offer': { columns: ['name', 'role', 'salary'], rows: [['Ira', 'Intern', 18000]] },
    'all-inside': { columns: ['name', 'role', 'salary'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the person, their role and the salary that put them outside the band.',
      why: 'HR needs to see who and by how much to decide what to do.',
      how: 'Three columns per surviving row, in the order listed.',
      alternatives: 'Add `salary - 60000 as above_by` to show the gap directly.',
      tradeoff: 'A computed gap is useful but only meaningful on one side of the band; keep the raw salary.',
      when: 'Exception reports: who falls outside a rule, and by how much.',
    },
    {
      line: 2,
      what: 'Reads every row of the payroll table.',
      why: 'Salary and role are both on each person’s row.',
      how: 'Every row, including ones with a NULL salary, goes on to WHERE.',
      alternatives: 'No other table is needed; nothing here would justify a join.',
      tradeoff: 'A single table: the simplest input a filter can have.',
      when: 'Whenever every fact a filter needs sits on one table’s rows.',
    },
    {
      line: 3,
      what: 'Keeps salaries below 30,000 or above 60,000.',
      why: 'The expected band is 30,000 to 60,000 inclusive; anything outside it is reported.',
      how: '`between a and b` means `>= a and <= b` — both edges included — so Jai (30,000) and Lata (60,000) are inside. NOT flips it. For a NULL salary both forms are UNKNOWN and the row is dropped.',
      alternatives: '`salary < 30000 or salary > 60000` says the same thing with explicit comparisons.',
      tradeoff: 'BETWEEN is compact but hides that both ends are inclusive, which surprises people; the explicit form shows every boundary.',
      when: 'Range checks on numbers and dates, where the edges are inclusive.',
    },
    {
      line: 4,
      what: 'Sorts by salary, then by name for equal salaries, and ends the statement.',
      why: 'Lowest first puts the most underpaid at the top; the name makes ties come back in a fixed order.',
      how: 'Sorts on the first key, and uses the second only to order rows that tie on the first.',
      alternatives: '`order by salary desc` to put the highest first.',
      tradeoff: 'A tie-breaker costs nothing and makes the output reproducible.',
      when: 'Any sorted report where two rows can share a value.',
    },
  ],
  alternatives: [
    {
      name: 'Explicit comparisons',
      sql: `select name, role, salary
from payroll
where salary < 30000 or salary > 60000
order by salary, name;`,
      verdict: 'equivalent',
      explanation: 'NOT BETWEEN 30000 AND 60000 is exactly `< 30000 or > 60000`; NULL makes both sides UNKNOWN in both forms.',
      readability: 'Shows the edges plainly.',
      performance: 'PostgreSQL rewrites BETWEEN into comparisons when planning, so the two are the same to it.',
      prefer: 'Either. Choose the explicit form when readers might misjudge whether the edges are included.',
    },
    {
      name: 'Exclusive edges by mistake',
      sql: `select name, role, salary
from payroll
where salary <= 30000 or salary >= 60000
order by salary, name;`,
      verdict: 'differs',
      differsOn: ['sample', 'all-inside'],
      explanation: 'Reports Jai and Lata, who sit exactly on the edges and are inside the band.',
      readability: 'Easy to write when you are unsure whether BETWEEN includes its ends.',
      performance: 'Same.',
      prefer: 'The reference: the band is inclusive.',
    },
  ],
  debugging: [
    {
      name: 'BETWEEN with the bounds reversed',
      sql: `select name, role, salary
from payroll
where salary not between 60000 and 30000
order by salary, name;`,
      errorPattern: null,
      differsOn: ['sample', 'all-inside'],
      what: 'No error, but every salary is reported.',
      where: 'The BETWEEN bounds.',
      why: '`between 60000 and 30000` means `>= 60000 and <= 30000`, which no number satisfies; NOT of that is TRUE for every non-NULL salary.',
      diagnose: 'Run the BETWEEN without NOT: if it returns nothing on data that obviously has values in range, check the order of the bounds.',
      fix: 'Put the lower bound first: `between 30000 and 60000`.',
      prevent: 'Always write BETWEEN low AND high. (PostgreSQL also offers BETWEEN SYMMETRIC, which accepts either order.)',
    },
    {
      name: 'Missing AND in BETWEEN',
      sql: `select name
from payroll
where salary between 30000, 60000;`,
      errorPattern: 'syntax error at or near ","',
      what: 'PostgreSQL rejects the statement before running it.',
      where: 'At the comma inside BETWEEN.',
      why: 'BETWEEN takes its two bounds joined by the word AND, not a comma.',
      diagnose: 'A syntax error points at the first token it could not make sense of; read the clause just before it.',
      fix: '`between 30000 and 60000`.',
      prevent: 'Remember BETWEEN’s fixed shape: x BETWEEN low AND high.',
    },
  ],
  experiments: [
    {
      name: 'Are the edges inside?',
      hypothesis: 'BETWEEN includes both of its bounds.',
      caseId: 'sample',
      before: `select name, salary
from payroll
where salary between 30000 and 60000
order by salary;`,
      after: `select name, salary
from payroll
where salary > 30000 and salary < 60000
order by salary;`,
      why: 'BETWEEN keeps Jai (30,000) and Lata (60,000); the strict version drops them.',
      conclusion: 'BETWEEN is inclusive at both ends.',
      changesResult: true,
    },
    {
      name: 'Settle the pending offer',
      hypothesis: 'Once Om’s salary is set to 95,000 he appears in the report.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into payroll (id, name, role, salary) values (7, \'Om\', \'Engineer\', null)', 'update payroll set salary = 95000 where id = 7'],
      why: 'A NULL salary is never reported; a known salary above 60,000 is.',
      conclusion: 'Rows with NULL stay out of range checks until the value is known.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A start-up’s HR team expects every monthly salary to fall between 30,000 and 60,000 and wants a list of the exceptions to review.',
    statement: 'Return the name, role and salary of everyone whose salary is outside the inclusive range 30,000–60,000, lowest salary first (ties by name). People whose salary is not yet known are not reported.',
    objective: 'Use BETWEEN and NOT, know that BETWEEN is inclusive, and know what NULL does to a range test.',
    assumptions: ['The band is inclusive at both ends.', 'A NULL salary is unknown, not zero.'],
    intuition: 'Describe the band once with BETWEEN, then ask for everything that is not in it.',
    construction: ['Write the band: `salary between 30000 and 60000`.', 'Negate it with NOT.', 'Check the exact edges on the sample.', 'Sort by salary, then name.'],
    processing: 'Logically: FROM reads payroll → WHERE keeps rows where NOT BETWEEN is TRUE (NULL rows are UNKNOWN and dropped) → SELECT → ORDER BY salary, name.',
    complexity: 'One pass and a sort; PostgreSQL turns BETWEEN into two comparisons, which an index on salary could serve.',
    mistakes: ['Thinking BETWEEN excludes its edges.', 'Writing the bounds high-to-low.', 'Expecting NULL salaries to be reported.'],
    hints: ['How would you describe the band itself?', 'Is 30,000 inside or outside?', 'What should happen to a salary nobody knows yet?'],
    edgeCases: ['Exactly 30,000 or 60,000: inside.', 'NULL salary: not reported.', 'Everyone inside: empty result.'],
    practice: 'Count how many people are below the band, inside it and above it, in one query.',
  },
};
