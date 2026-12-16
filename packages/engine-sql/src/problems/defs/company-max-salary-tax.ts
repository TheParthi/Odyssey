import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.company_id, s.employee_id, s.employee_name,
       round(s.salary * case when max(m.salary) < 1000 then 1
                             when max(m.salary) <= 10000 then 0.76
                             else 0.51 end) as salary
from salaries s
join salaries m on m.company_id = s.company_id
group by s.company_id, s.employee_id, s.employee_name, s.salary
order by s.company_id, s.employee_id;`;

export const companyMaxSalaryTax: SqlProblemDef = {
  id: 'company-max-salary-tax',
  title: 'Salaries after a tax set by each company’s top salary',
  catalogueIds: ['lc1468'],
  interpreted: false,
  area: 10,
  concepts: [
    'a group-level value (the company maximum) applied to every row of the group',
    'self-join plus GROUP BY in place of a window function',
    'CASE with inclusive band edges',
    'ROUND on numeric rounds halves away from zero',
  ],
  tables: [
    {
      name: 'salaries',
      meaning: 'Monthly salaries paid by small firms that use one shared payroll service.',
      columns: [
        { name: 'company_id', type: 'integer', primaryKey: true, meaning: 'The firm that pays the salary.' },
        { name: 'employee_id', type: 'integer', primaryKey: true, meaning: 'The employee’s number inside that firm.' },
        { name: 'employee_name', type: 'text', meaning: 'The employee’s name as printed on the payslip.' },
        { name: 'salary', type: 'integer', meaning: 'The monthly salary before tax, in whole currency units.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Firm 1 tops out at 850 (no tax), firm 2 at 7200 (24%) and firm 3 at 15400 (49%). Everyone in firm 3 pays 49% even though two of them earn under 10000, and 3150 × 0.51 = 1606.5 rounds up to 1607.',
      rows: {
        salaries: [
          [1, 1, 'Ilona Varga', 850],
          [1, 2, 'Tobias Renn', 620],
          [1, 3, 'Mira Celik', 410],
          [2, 1, 'Arjun Pillai', 7200],
          [2, 2, 'Sofia Lund', 4350],
          [2, 3, 'Kwame Asante', 2875],
          [3, 1, 'Hana Ozaki', 15400],
          [3, 2, 'Diego Ferraz', 9800],
          [3, 3, 'Lena Brandt', 3150],
        ],
      },
    },
    {
      id: 'band-edges',
      name: 'Maximums exactly on the band edges',
      why: 'A top salary of 999 is untaxed, exactly 1000 and exactly 10000 are both in the 24% band, 10001 is in the 49% band, and a one-person firm earning 20000 is taxed by its own salary. 150 × 0.51 = 76.5 must round to 77.',
      rows: {
        salaries: [
          [10, 1, 'Pavel Novak', 999],
          [10, 2, 'Ruth Abara', 500],
          [11, 1, 'Selin Aydin', 1000],
          [11, 2, 'Omar Haddad', 640],
          [12, 1, 'Freya Holm', 10000],
          [12, 2, 'Nikhil Rao', 150],
          [13, 1, 'Teo Marin', 10001],
          [13, 2, 'Zara Quinn', 150],
          [14, 1, 'Bruno Sauer', 20000],
        ],
      },
    },
    {
      id: 'no-payroll',
      name: 'Empty payroll',
      why: 'With no salary rows there is nobody to pay, so the answer has no rows at all.',
      rows: { salaries: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['company_id', 'employee_id', 'employee_name', 'salary'],
      rows: [[1, 1, 'Ilona Varga', '850'], [1, 2, 'Tobias Renn', '620'], [1, 3, 'Mira Celik', '410'], [2, 1, 'Arjun Pillai', '5472'], [2, 2, 'Sofia Lund', '3306'], [2, 3, 'Kwame Asante', '2185'], [3, 1, 'Hana Ozaki', '7854'], [3, 2, 'Diego Ferraz', '4998'], [3, 3, 'Lena Brandt', '1607']],
    },
    'band-edges': {
      columns: ['company_id', 'employee_id', 'employee_name', 'salary'],
      rows: [[10, 1, 'Pavel Novak', '999'], [10, 2, 'Ruth Abara', '500'], [11, 1, 'Selin Aydin', '760'], [11, 2, 'Omar Haddad', '486'], [12, 1, 'Freya Holm', '7600'], [12, 2, 'Nikhil Rao', '114'], [13, 1, 'Teo Marin', '5101'], [13, 2, 'Zara Quinn', '77'], [14, 1, 'Bruno Sauer', '10200']],
    },
    'no-payroll': {
      columns: ['company_id', 'employee_id', 'employee_name', 'salary'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the firm, the employee number and the employee name from the left copy of the table.',
      why: 'The answer has one row per employee, identified by firm and employee number.',
      how: 'For Hana Ozaki this is company 3, employee 1, while the right copy supplies the firm’s salaries.',
      alternatives: 'With a window function these columns would come straight from salaries without a join.',
      tradeoff: 'Taking them from the s copy keeps the employee identity separate from the comparison rows.',
      when: 'Whenever a per-row report needs a value computed over the row’s whole group.',
    },
    {
      line: 2,
      what: 'Starts the tax: multiplies the salary by what is left after tax, beginning with the untaxed band.',
      why: 'A firm whose highest salary is under 1000 pays no tax, so its employees keep the whole salary.',
      how: 'Firm 1’s maximum is 850, so Ilona keeps 850 × 1 = 850 and Tobias keeps 620.',
      alternatives: 'The multiplier could be written as 1 - 0.00, 1 - 0.24 and 1 - 0.49 to show the tax rates.',
      tradeoff: 'Multiplying by the share kept is shorter, but hides the tax rate the question talks about.',
      when: 'Band-based pricing, tax or commission rules that depend on a group total.',
    },
    {
      line: 3,
      what: 'The middle band: a top salary from 1000 to 10000, both ends included, keeps 76%.',
      why: 'The 24% band is inclusive at both edges, so 10000 must use <= and not <.',
      how: 'Firm 2’s maximum is 7200, so Sofia keeps 4350 × 0.76 = 3306.',
      alternatives: 'between 1000 and 10000 would say the same thing, because BETWEEN includes both ends.',
      tradeoff: 'CASE tries its branches in order, so the earlier < 1000 test already excludes the low band.',
      when: 'Any rule with a closed middle range between two open outer ranges.',
    },
    {
      line: 4,
      what: 'Everything above 10000 keeps 51%, and ROUND gives the nearest whole number.',
      why: 'The highest band taxes 49%, and the question asks for whole-number salaries after tax.',
      how: 'Firm 3’s maximum is 15400, so Lena keeps 3150 × 0.51 = 1606.5, which rounds to 1607.',
      alternatives: 'floor or trunc would cut 1606.5 to 1606, which is not rounding to the nearest integer.',
      tradeoff: 'Because 0.51 is numeric, round works exactly and rounds halves away from zero.',
      when: 'Money results that must be shown as whole units.',
    },
    {
      line: 5,
      what: 'Reads each employee row once as s, the row that will appear in the answer.',
      why: 'Each employee needs to be compared with every salary in the same firm.',
      how: 'The sample’s nine employees are the nine s rows.',
      alternatives: 'A derived table of firm maximums joined back to salaries is the usual MySQL shape.',
      tradeoff: 'A self-join keeps the statement a single SELECT that the trace can draw.',
      when: 'When a group statistic must be attached to every member of the group.',
    },
    {
      line: 6,
      what: 'Pairs each employee with every salary in the same firm, the employee included.',
      why: 'Those paired rows are what max(m.salary) looks at to find the firm’s top salary.',
      how: 'Firm 3 has three employees, so this produces 3 × 3 = 9 pairs, and max(m.salary) is 15400 for each.',
      alternatives: 'max(salary) over (partition by company_id) finds the same maximum without any join.',
      tradeoff: 'The join grows with the square of a firm’s size; the window does not.',
      when: 'Small groups, or when window functions are not available.',
    },
    {
      line: 7,
      what: 'Collapses each employee’s pairs back into one row per employee.',
      why: 'Every selected column outside max() must be grouped, and this puts each employee back on one row.',
      how: 'Diego’s three pairs (with 15400, 9800 and 3150) become one group whose max(m.salary) is 15400.',
      alternatives: 'Grouping by s.company_id and s.employee_id alone is valid PostgreSQL, since they are the key.',
      tradeoff: 'Listing every column is longer but is what the trace can draw.',
      when: 'After a self-join that exists only to compute a group statistic.',
    },
    {
      line: 8,
      what: 'Lists employees by firm and then by employee number.',
      why: 'Any order is accepted; a fixed order makes the result easy to check.',
      how: 'Firm 1’s three employees come first, then firm 2’s, then firm 3’s.',
      alternatives: 'Ordering by the taxed salary would show the lowest take-home pay first.',
      tradeoff: 'Key order is neutral and stable from one run to the next.',
      when: 'Presenting a payroll list where no ranking is asked for.',
    },
  ],
  alternatives: [
    {
      name: 'Window maximum per firm',
      sql: `select company_id, employee_id, employee_name,
       round(salary * case when max(salary) over (partition by company_id) < 1000 then 1
                           when max(salary) over (partition by company_id) <= 10000 then 0.76
                           else 0.51 end) as salary
from salaries
order by company_id, employee_id;`,
      verdict: 'equivalent',
      explanation: 'The window function attaches the firm’s maximum to each row directly, so no join or grouping is needed.',
      readability: 'Reads closest to the rule: look at the firm’s maximum, pick a band.',
      performance: 'One sort per firm instead of a join that grows with the square of firm size.',
      prefer: 'This in real work; the self-join while learning, because the trace can draw it.',
    },
    {
      name: 'Derived table of firm maximums',
      sql: `select s.company_id, s.employee_id, s.employee_name,
       round(s.salary * case when t.top < 1000 then 1
                             when t.top <= 10000 then 0.76
                             else 0.51 end) as salary
from salaries s
join (select company_id, max(salary) as top from salaries group by company_id) t
  on t.company_id = s.company_id
order by s.company_id, s.employee_id;`,
      verdict: 'equivalent',
      explanation: 'Computes one maximum per firm first, then joins that single number to each employee.',
      readability: 'Names the maximum (top), which makes the CASE easy to read.',
      performance: 'Linear: one grouping pass and one join on the firm.',
      prefer: 'A good choice when window functions are not allowed and firms are large.',
    },
    {
      name: 'Cut the fraction instead of rounding',
      sql: `select s.company_id, s.employee_id, s.employee_name,
       floor(s.salary * case when max(m.salary) < 1000 then 1
                             when max(m.salary) <= 10000 then 0.76
                             else 0.51 end) as salary
from salaries s
join salaries m on m.company_id = s.company_id
group by s.company_id, s.employee_id, s.employee_name, s.salary
order by s.company_id, s.employee_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'band-edges'],
      explanation: 'floor always rounds down, so 1606.5 becomes 1606 and 76.5 becomes 76 instead of rounding to the nearest integer.',
      readability: 'Looks just as clean, which is why the difference is easy to miss.',
      performance: 'The same.',
      prefer: 'The reference: the question asks for the nearest integer.',
    },
  ],
  debugging: [
    {
      name: 'Band chosen by the employee’s own salary',
      sql: `select company_id, employee_id, employee_name,
       round(salary * case when salary < 1000 then 1
                           when salary <= 10000 then 0.76
                           else 0.51 end) as salary
from salaries
order by company_id, employee_id;`,
      errorPattern: null,
      differsOn: ['sample', 'band-edges'],
      what: 'No error, but low earners in high-paying firms are taxed too little.',
      where: 'The CASE tests salary instead of the firm’s maximum salary.',
      why: 'The rule sets one rate per firm from its top salary; Diego (9800) in firm 3 must pay 49%, not 24%.',
      diagnose: 'Employees of the same firm end up with different tax rates.',
      fix: 'Compare the firm’s max(salary), from a self-join, a derived table or a window.',
      prevent: 'Before writing a CASE, ask whose value the rule depends on: the row’s or the group’s.',
    },
    {
      name: 'Exclusive upper edge',
      sql: `select s.company_id, s.employee_id, s.employee_name,
       round(s.salary * case when max(m.salary) < 1000 then 1
                             when max(m.salary) < 10000 then 0.76
                             else 0.51 end) as salary
from salaries s
join salaries m on m.company_id = s.company_id
group by s.company_id, s.employee_id, s.employee_name, s.salary
order by s.company_id, s.employee_id;`,
      errorPattern: null,
      differsOn: ['band-edges'],
      what: 'No error, but a firm whose top salary is exactly 10000 is taxed 49% instead of 24%.',
      where: '`max(m.salary) < 10000` in the second branch.',
      why: 'The middle band includes 10000, so the test must be <=.',
      diagnose: 'Test a firm whose maximum sits exactly on the edge: firm 12 shows 5100 instead of 7600.',
      fix: 'Use <= 10000 (or BETWEEN 1000 AND 10000).',
      prevent: 'For every band, write down whether each edge is in or out before coding it.',
    },
    {
      name: 'Rounding a float to a number of places',
      sql: `select company_id, employee_id, employee_name,
       round((salary * 0.76)::float, 0) as salary
from salaries;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round((…)::float, 0)`.',
      why: 'PostgreSQL only has round(value, places) for numeric; double precision has the one-argument round only. MySQL accepts both.',
      diagnose: 'A “function round(double precision, integer) does not exist” error.',
      fix: 'Keep the arithmetic numeric (salary * 0.76 already is), or cast with ::numeric before rounding.',
      prevent: 'Use numeric for money, and cast to numeric before round(x, n).',
    },
  ],
  experiments: [
    {
      name: 'Firm 1’s top earner gets a raise to 1000',
      hypothesis: 'Raising one salary to 1000 moves the whole of firm 1 into the 24% band.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update salaries set salary = 1000 where company_id = 1 and employee_id = 1'],
      changesResult: true,
      why: 'The firm’s maximum is now 1000, which is inside the inclusive middle band, so Tobias drops from 620 to 471 too.',
      conclusion: 'One person’s salary sets the rate for everyone in the firm, which is exactly what the group maximum expresses.',
    },
    {
      name: 'Correlated subquery instead of the self-join',
      hypothesis: 'Looking up the firm’s maximum in a subquery per row gives the same answer as the self-join.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select s.company_id, s.employee_id, s.employee_name,
       round(s.salary * (select case when max(m.salary) < 1000 then 1
                                     when max(m.salary) <= 10000 then 0.76
                                     else 0.51 end
                         from salaries m
                         where m.company_id = s.company_id)) as salary
from salaries s
order by s.company_id, s.employee_id;`,
      changesResult: false,
      why: 'Both forms compute the same maximum for the same firm; only where the computation lives changes.',
      conclusion: 'A self-join with GROUP BY and a correlated subquery are two ways to bring a group value to each row.',
    },
  ],
  teaching: {
    scenario: 'A payroll service runs salaries for several small firms. The local tax rule picks one rate for a whole firm, based on the highest salary that firm pays.',
    statement: 'For each employee return company_id, employee_id, employee_name and salary after tax, rounded to the nearest integer. A firm whose highest salary is under 1000 pays 0% tax, from 1000 to 10000 inclusive pays 24%, and above 10000 pays 49%. Any order is accepted.',
    objective: 'Attach a group statistic (the firm’s maximum) to every row and use it in a banded CASE, then round the numeric result.',
    assumptions: [
      'The rate depends only on the firm’s highest salary, never on the employee’s own salary.',
      '1000 and 10000 both belong to the 24% band.',
      'Rounding is to the nearest integer with halves rounded up (away from zero), as PostgreSQL’s numeric round does.',
    ],
    intuition: 'First find each firm’s top salary, then everyone in that firm keeps the same share of their pay: 100%, 76% or 51%.',
    construction: [
      'Join salaries to itself on company_id so each employee sees every salary in the firm.',
      'Group back to one row per employee and take max(m.salary).',
      'Choose the share kept with CASE on that maximum, with inclusive edges.',
      'Multiply, round to an integer and name the column salary.',
    ],
    processing: 'FROM salaries s → JOIN salaries m on the firm → GROUP BY the employee → max(m.salary) per group → CASE → ROUND → SELECT → ORDER BY.',
    complexity: 'The self-join makes k² pairs for a firm of k employees; a window function or a derived table makes it linear.',
    mistakes: [
      'Choosing the band from the employee’s own salary.',
      'Writing < 10000 and taxing a firm whose maximum is exactly 10000 at 49%.',
      'Multiplying by the tax rate instead of by the share kept.',
      'Using floor, which cuts 1606.5 to 1606 instead of rounding.',
    ],
    hints: [
      'Whose salary decides the tax rate?',
      'How can each row see the maximum of its own firm?',
      'Is 10000 in the 24% band or the 49% band?',
    ],
    edgeCases: [
      'A firm whose maximum is exactly 1000 or exactly 10000.',
      'A firm with one employee.',
      'Results ending in .5.',
      'No salaries at all: empty answer.',
    ],
    postgresNotes: [
      'PostgreSQL ROUND(x, n) needs a numeric argument: cast double precision (or an average of floats) to numeric first.',
      'salary * 0.76 is already numeric in PostgreSQL, because a decimal literal is numeric, so round works without a cast.',
      'MySQL’s usual solution joins a derived table of maximums; PostgreSQL accepts that too, and also a window max() over (partition by company_id).',
    ],
    practice: 'Also return the tax rate each employee was charged, as a percentage (0, 24 or 49).',
  },
};
