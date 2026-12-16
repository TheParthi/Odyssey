import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.id, e.company, e.salary
from employee e
where (select count(*)
       from employee x
       where x.company = e.company
         and (x.salary < e.salary or (x.salary = e.salary and x.id < e.id))) + 1
      between (select count(*) from employee y where y.company = e.company) / 2.0
          and (select count(*) from employee y where y.company = e.company) / 2.0 + 1
order by e.company, e.salary, e.id;`;

export const companyMedianSalaries: SqlProblemDef = {
  id: 'company-median-salaries',
  title: 'Median salary rows per company',
  catalogueIds: ['lc569'],
  interpreted: false,
  area: 14,
  concepts: ['median as the middle position of a sorted group', 'position by counting rows that sort earlier', 'ties broken by id', 'ROW_NUMBER and COUNT windows', 'decimal division for the middle'],
  tables: [
    {
      name: 'employee',
      meaning: 'Staff of several small firms sharing a payroll service, with each person’s monthly salary.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Employee number, unique across all firms.' },
        { name: 'company', type: 'text', meaning: 'The firm the employee works for.' },
        { name: 'salary', type: 'integer', meaning: 'Monthly salary in euros.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Kestrel has five staff (one middle row, 4200), Tidewater four (two middle rows, 5000 and 6100) and Orbit one person who is their own median.',
      rows: {
        employee: [
          [1, 'Kestrel', 3100],
          [2, 'Kestrel', 4200],
          [3, 'Kestrel', 5600],
          [4, 'Kestrel', 2800],
          [5, 'Kestrel', 9900],
          [6, 'Tidewater', 6100],
          [7, 'Tidewater', 3500],
          [8, 'Tidewater', 7200],
          [9, 'Tidewater', 5000],
          [10, 'Orbit', 4400],
        ],
      },
    },
    {
      id: 'ties-and-duplicates',
      name: 'Equal salaries',
      why: 'Lumen has three people on 5000 and one on 7000, and Pyra has three people on the same 2000; only the id tie-break decides which equal rows sit in the middle.',
      rows: {
        employee: [
          [21, 'Lumen', 5000],
          [22, 'Lumen', 5000],
          [23, 'Lumen', 5000],
          [24, 'Lumen', 7000],
          [31, 'Pyra', 2000],
          [32, 'Pyra', 2000],
          [33, 'Pyra', 2000],
        ],
      },
    },
    {
      id: 'no-staff',
      name: 'No staff on the payroll',
      why: 'With no employees there is no company and no median to report, so the answer is empty.',
      rows: { employee: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'company', 'salary'],
      rows: [[2, 'Kestrel', 4200], [10, 'Orbit', 4400], [9, 'Tidewater', 5000], [6, 'Tidewater', 6100]],
    },
    'ties-and-duplicates': {
      columns: ['id', 'company', 'salary'],
      rows: [[22, 'Lumen', 5000], [23, 'Lumen', 5000], [32, 'Pyra', 2000]],
    },
    'no-staff': {
      columns: ['id', 'company', 'salary'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the whole employee row: id, company and salary.',
      why: 'The answer is the median rows themselves, not a computed median value.',
      how: 'For Kestrel the row returned is id 2, Kestrel, 4200.',
      alternatives: 'percentile_cont(0.5) would return a number per company, but not the rows.',
      tradeoff: 'Returning rows means an even group gives two rows, not an average.',
      when: 'When the question asks who sits in the middle, not what the middle value is.',
    },
    {
      line: 2,
      what: 'Reads every employee, calling the table e.',
      why: 'Each employee is tested on whether they sit in the middle of their firm.',
      how: 'All ten sample employees are tested one at a time.',
      alternatives: 'A derived table with window columns could be read instead.',
      tradeoff: 'Reading the base table keeps the query a single drawable SELECT.',
      when: 'Filtering rows by a property computed from their group.',
    },
    {
      line: 3,
      what: 'Starts counting how many colleagues sort before this employee.',
      why: 'That count plus one is the employee’s position in the sorted firm.',
      how: 'For id 2 (4200 at Kestrel) the colleagues 2800 and 3100 sort earlier: count 2.',
      alternatives: 'row_number() over (partition by company order by salary, id) gives the position directly.',
      tradeoff: 'Counting is one subquery per row, so O(n²) per firm, but needs no window.',
      when: 'Positions inside a group when windows are not available.',
    },
    {
      line: 4,
      what: 'Reads the employee table again as x, the colleagues.',
      why: 'The comparison is between an employee and the others in the same table.',
      how: 'x walks over all ten sample rows for each e.',
      alternatives: 'A self-join with GROUP BY e.id would produce the same counts.',
      tradeoff: 'A separate alias keeps e and x clearly apart.',
      when: 'Any row-versus-row comparison inside one table.',
    },
    {
      line: 5,
      what: 'Keeps colleagues from the same firm only.',
      why: 'A median is per company, so other firms must not shift positions.',
      how: 'For a Tidewater employee only the four Tidewater rows are counted.',
      alternatives: 'PARTITION BY company is the window spelling of this condition.',
      tradeoff: 'Forgetting it ranks staff across all firms, a silent bug.',
      when: 'Every per-group ranking needs this match.',
    },
    {
      line: 6,
      what: 'Counts colleagues earning less, or earning the same with a smaller id, then adds one.',
      why: 'Sorting by salary and then id gives every employee a distinct position, as the question requires.',
      how: 'At Pyra, ids 31, 32 and 33 all earn 2000 and get positions 1, 2 and 3 thanks to the id.',
      alternatives: 'Counting only x.salary < e.salary gives RANK, which repeats positions on ties.',
      tradeoff: 'The tie-break is what makes the middle row unique when salaries repeat.',
      when: 'Any ordering that must be total, not just by a value that can repeat.',
    },
    {
      line: 7,
      what: 'Keeps positions from half the firm’s headcount upwards.',
      why: 'The middle positions are those between n/2 and n/2 + 1, which is one or two positions.',
      how: 'Kestrel has 5 staff: 5 / 2.0 = 2.5, so position 3 qualifies.',
      alternatives: 'Testing pos in ((n + 1) / 2, n / 2 + 1) with integers also works.',
      tradeoff: '2.0 forces decimal division; plain 2 would truncate 2.5 to 2.',
      when: 'Middle positions for both odd and even group sizes at once.',
    },
    {
      line: 8,
      what: 'Ends the range at half the headcount plus one.',
      why: 'For an even group this lets both middle positions through, for an odd one only the centre.',
      how: 'Tidewater has 4 staff: the range is 2 to 3, so positions 2 and 3 (5000 and 6100) qualify.',
      alternatives: 'A CASE on n % 2 can choose one or two positions explicitly.',
      tradeoff: 'One BETWEEN covers both parities without a CASE.',
      when: 'Selecting median rows rather than a median value.',
    },
    {
      line: 9,
      what: 'Sorts by firm, salary and id, and ends the statement.',
      why: 'Any order is accepted; this order puts each firm’s middle rows together.',
      how: 'Kestrel’s row comes first, then Orbit, then Tidewater’s two rows.',
      alternatives: 'Ordering by id only would also be acceptable.',
      tradeoff: 'Sorting by the same keys as the median makes checking easy.',
      when: 'Presenting per-group results.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER and COUNT windows',
      sql: `select id, company, salary
from (
  select id, company, salary,
         row_number() over (partition by company order by salary, id) as pos,
         count(*) over (partition by company) as n
  from employee
) ranked
where pos between n / 2.0 and n / 2.0 + 1
order by company, salary, id;`,
      verdict: 'equivalent',
      explanation: 'The windows give each row its position and its firm’s headcount in one pass; the outer query keeps the middle positions.',
      readability: 'Clearer about intent: position and size are named columns.',
      performance: 'One sort per firm instead of a subquery per row.',
      prefer: 'This in real work; the counting form to see how a position is defined.',
    },
    {
      name: 'RANK without the id tie-break',
      sql: `select id, company, salary
from (
  select id, company, salary,
         rank() over (partition by company order by salary) as pos,
         count(*) over (partition by company) as n
  from employee
) ranked
where pos between n / 2.0 and n / 2.0 + 1
order by company, salary, id;`,
      verdict: 'differs',
      differsOn: ['ties-and-duplicates'],
      explanation: 'RANK gives equal salaries the same position and then skips, so when the middle falls inside a run of equal salaries no row has the middle position.',
      readability: 'Looks reasonable, which makes the gap easy to miss.',
      performance: 'The same as the ROW_NUMBER form.',
      prefer: 'The reference: the question breaks ties by id.',
    },
  ],
  debugging: [
    {
      name: 'Integer half',
      sql: `select e.id, e.company, e.salary
from employee e
where (select count(*)
       from employee x
       where x.company = e.company
         and (x.salary < e.salary or (x.salary = e.salary and x.id < e.id))) + 1
      between (select count(*) from employee y where y.company = e.company) / 2
          and (select count(*) from employee y where y.company = e.company) / 2 + 1;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-duplicates'],
      what: 'No error, but firms with an odd headcount above one return two rows instead of one.',
      where: 'Dividing the headcount by the integer 2.',
      why: 'In PostgreSQL 5 / 2 is 2, so the range 2..3 lets two positions through for an odd count.',
      diagnose: 'Kestrel returns 3100 and 4200 although it has five staff.',
      fix: 'Divide by 2.0 so 5 / 2.0 = 2.5.',
      prevent: 'Check the middle range by hand for one odd and one even group size.',
    },
    {
      name: 'A MEDIAN function',
      sql: `select company, median(salary) as salary
from employee
group by company;`,
      errorPattern: 'function median\\(integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`median(salary)`.',
      why: 'PostgreSQL has no MEDIAN aggregate (some other databases do); it offers percentile_cont and percentile_disc, and those still return a value rather than rows.',
      diagnose: 'A “function median(integer) does not exist” error.',
      fix: 'Compute each row’s position and keep the middle ones.',
      prevent: 'Check that an aggregate exists in PostgreSQL before relying on it.',
    },
  ],
  experiments: [
    {
      name: 'Orbit hires a second person',
      hypothesis: 'With two staff, both Orbit rows become middle rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into employee (id, company, salary) values (11, 'Orbit', 3900)"],
      changesResult: true,
      why: 'Orbit’s headcount goes from 1 to 2, so the range 1..2 now covers both positions.',
      conclusion: 'An even group always returns two rows, even when it has only two members.',
    },
    {
      name: 'Kestrel’s top salary doubles',
      hypothesis: 'Raising the highest salary does not move the median.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update employee set salary = 19800 where id = 5'],
      changesResult: false,
      why: 'Employee 5 was already last in Kestrel’s order, so no position changes.',
      conclusion: 'A median depends on order, not on how extreme the outer values are.',
    },
  ],
  teaching: {
    scenario: 'A payroll service compares pay across its client firms and wants, for each firm, the employee or employees sitting exactly in the middle of the pay scale.',
    statement: 'For each company, sort its employees by salary, breaking equal salaries by id, and return the id, company and salary of the middle row; when a company has an even number of employees return both middle rows. Any order is accepted.',
    objective: 'Give every row a position in its group and keep the middle position or positions.',
    assumptions: ['Ties on salary are broken by smaller id first.', 'Every company in the table has at least one employee, so the headcount is never 0.'],
    intuition: 'Line each firm’s staff up by salary (id breaks ties); the median rows are those at position n/2 to n/2 + 1.',
    construction: ['Count colleagues in the same firm that sort before each employee: that plus one is the position.', 'Count the firm’s headcount n.', 'Keep positions between n / 2.0 and n / 2.0 + 1.', 'Return the matching rows.'],
    processing: 'FROM employee e → WHERE (subquery: position) BETWEEN (subquery: n / 2.0) AND (n / 2.0 + 1) → SELECT → ORDER BY.',
    complexity: 'Each row runs counting subqueries over its firm: O(n²) per firm; the window form is O(n log n).',
    mistakes: ['Dividing by integer 2 and getting two rows for odd groups.', 'Using RANK so equal salaries share a position and the middle vanishes.', 'Returning an averaged value instead of rows.'],
    hints: ['What is the position of 4200 at Kestrel?', 'Which positions are the middle of 4 rows? Of 5?', 'How do you make three equal salaries get different positions?'],
    edgeCases: ['A firm with one employee returns that employee.', 'A firm with two employees returns both.', 'All salaries equal: ids decide.', 'No staff: empty.'],
    postgresNotes: ['PostgreSQL divides integers by truncating (5 / 2 = 2); write 2.0 to get 2.5.', 'There is no MEDIAN aggregate; PostgreSQL has percentile_cont and percentile_disc ... WITHIN GROUP (ORDER BY ...) for a median value.'],
    practice: 'Also return the median value itself per company with percentile_cont, and compare it with the rows found here.',
  },
};
