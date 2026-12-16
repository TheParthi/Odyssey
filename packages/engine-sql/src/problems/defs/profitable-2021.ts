import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select customer, sum(profit) as profit_2021
from invoices
where issued_on >= date '2021-01-01'
  and issued_on < date '2022-01-01'
group by customer
having sum(profit) > 0
order by profit_2021 desc, customer;`;

export const profitable2021: SqlProblemDef = {
  id: 'profitable-2021',
  title: 'Customers who were profitable in 2021',
  catalogueIds: [],
  extra: {
    kind: 'extra-practice',
    row: 'tuf47',
    note: "Odyssey extra practice, not a checklist row. Odyssey wrote it from the title of TakeUForward row 47 before that page was opened; the page turned out to pose a different task, so row 47 now opens a workspace that follows the page. This one is kept as further practice on the same topic; it is not TakeUForward's problem.",
  },
  interpreted: true,
  area: 10,
  concepts: ['a date range with >= and <', 'WHERE before GROUP BY', 'HAVING on a sum', 'year boundaries'],
  tables: [
    {
      name: 'invoices',
      meaning: 'One row per invoice a printing business raised, with the profit or loss on it.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Invoice number.' },
        { name: 'customer', type: 'text', meaning: 'Who was invoiced.' },
        { name: 'issued_on', type: 'date', meaning: 'The date on the invoice.' },
        { name: 'profit', type: 'integer', meaning: 'Profit in rupees; negative for a loss.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Invoices on 31 Dec 2020 and 1 Jan 2022 sit just outside the year; Chen’s 31 Dec 2021 invoice is just inside. Asha nets 300, Chen 50, Bala a loss and Dev exactly 0.',
      rows: {
        invoices: [
          [1, 'Asha', '2021-01-15', 500],
          [2, 'Asha', '2021-06-01', -200],
          [3, 'Bala', '2021-03-10', -100],
          [4, 'Bala', '2020-12-31', 900],
          [5, 'Chen', '2022-01-01', 400],
          [6, 'Chen', '2021-12-31', 50],
          [7, 'Dev', '2021-07-07', 0],
        ],
      },
    },
    {
      id: 'new-year',
      name: 'First and last day',
      why: 'An invoice on 1 Jan 2021 counts; one on 1 Jan 2022 does not. Only the 10 from 2021 is Eli’s 2021 profit.',
      rows: {
        invoices: [
          [1, 'Eli', '2022-01-01', 100],
          [2, 'Eli', '2021-01-01', 10],
        ],
      },
    },
    {
      id: 'all-losses',
      name: 'A bad year',
      why: 'Every customer made a loss or broke even in 2021, so HAVING removes every group and the answer is empty.',
      rows: {
        invoices: [
          [1, 'Asha', '2021-02-02', -50],
          [2, 'Bala', '2021-05-05', 0],
          [3, 'Bala', '2022-05-05', 999],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer', 'profit_2021'],
      rows: [
        ['Asha', 300],
        ['Chen', 50],
      ],
    },
    'new-year': { columns: ['customer', 'profit_2021'], rows: [['Eli', 10]] },
    'all-losses': { columns: ['customer', 'profit_2021'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying customer and their total profit for 2021.',
      why: 'The business wants to know who it made money from that year, and how much.',
      how: '`sum(profit)` adds the profits of the customer’s 2021 invoices; losses are negative and reduce it.',
      alternatives: 'Also return `count(*)` to show how many invoices the total covers.',
      tradeoff: 'An invoice count helps judge the total; the question asks only for the profit.',
      when: 'Per-customer totals over a period.',
    },
    {
      line: 2,
      what: 'Reads every invoice ever raised.',
      why: 'Dates, customers and profits are all on the invoice rows.',
      how: 'Seven rows in the sample go on to WHERE.',
      alternatives: 'No other table is needed; nothing here would justify a join.',
      tradeoff: 'A single table: every fact the question uses is on each invoice.',
      when: 'Period reports from a transaction table.',
    },
    {
      line: 3,
      what: 'Keeps invoices on or after 1 January 2021…',
      why: 'Only invoices dated in 2021 count towards the total.',
      how: '`date \'2021-01-01\'` is a date literal; comparing dates compares them as days, not as text. Bala’s 31 Dec 2020 invoice fails here.',
      alternatives: '`issued_on between \'2021-01-01\' and \'2021-12-31\'` gives the same rows for a date column.',
      tradeoff: 'The half-open form (>= start, < next start) also works unchanged for timestamps, where BETWEEN … 31 Dec would lose the last day’s times.',
      when: 'Any filter to a calendar period.',
    },
    {
      line: 4,
      what: '…and before 1 January 2022.',
      why: 'The upper edge of the year.',
      how: '`<` excludes 1 Jan 2022 itself, so Chen’s 400 is left out while his 31 Dec 2021 invoice stays.',
      alternatives: '`<= date \'2021-12-31\'` is the same for dates.',
      tradeoff: 'Using the next period’s first day avoids having to know how many days the last month has.',
      when: 'Closing a period range: a month, quarter or year.',
    },
    {
      line: 5,
      what: 'Makes one group per customer, from the 2021 invoices only.',
      why: 'The profit is per customer, and WHERE has already removed the other years.',
      how: 'Four groups: Asha (2 invoices), Bala (1), Chen (1) and Dev (1).',
      alternatives: 'Grouping first and filtering dates later is impossible — dates are gone once rows are grouped.',
      tradeoff: 'Filter rows in WHERE before grouping; it is cheaper and it is the only place a date test can go.',
      when: 'Period totals per customer, product or region.',
    },
    {
      line: 6,
      what: 'Keeps only customers whose 2021 total is above 0.',
      why: '“Profitable” means a positive profit; breaking even is not profitable.',
      how: 'HAVING runs per group: Asha 300 and Chen 50 pass; Bala −100 and Dev 0 fail.',
      alternatives: '`having sum(profit) >= 0` would also keep Dev.',
      tradeoff: 'The threshold is a business decision: state it exactly.',
      when: 'Filtering groups by a total.',
    },
    {
      line: 7,
      what: 'Most profitable first, ties by name, and ends the statement.',
      why: 'The business reads its best customers first.',
      how: '`profit_2021` is the output alias, allowed on its own in ORDER BY.',
      alternatives: '`order by customer` for an alphabetical list.',
      tradeoff: 'A ranking with a tie-breaker is fully determined.',
      when: 'Rankings where two totals can be equal.',
    },
  ],
  alternatives: [
    {
      name: 'BETWEEN on dates',
      sql: `select customer, sum(profit) as profit_2021
from invoices
where issued_on between date '2021-01-01' and date '2021-12-31'
group by customer
having sum(profit) > 0
order by profit_2021 desc, customer;`,
      verdict: 'equivalent',
      explanation: 'For a date column, “between 1 Jan and 31 Dec inclusive” is the same set of days as “>= 1 Jan and < next 1 Jan”.',
      readability: 'Reads naturally.',
      performance: 'Same.',
      prefer: 'Either for dates; the half-open form for timestamps.',
    },
    {
      name: 'Break-even counts as profitable',
      sql: `select customer, sum(profit) as profit_2021
from invoices
where issued_on >= date '2021-01-01'
  and issued_on < date '2022-01-01'
group by customer
having sum(profit) >= 0
order by profit_2021 desc, customer;`,
      verdict: 'differs',
      differsOn: ['sample', 'all-losses'],
      explanation: 'Also lists customers who exactly broke even (Dev; Bala in the bad year).',
      readability: 'One character different.',
      performance: 'Same.',
      prefer: 'The reference: profitable means more than zero.',
    },
  ],
  debugging: [
    {
      name: 'The year’s end included twice',
      sql: `select customer, sum(profit) as profit_2021
from invoices
where issued_on between date '2021-01-01' and date '2022-01-01'
group by customer
having sum(profit) > 0
order by profit_2021 desc, customer;`,
      errorPattern: null,
      differsOn: ['sample', 'new-year'],
      what: 'No error; invoices from 1 January 2022 are counted as 2021.',
      where: 'The upper bound of BETWEEN.',
      why: 'BETWEEN includes both ends, so the next year’s first day slips in: Chen becomes 450 and Eli 110.',
      diagnose: 'Test an invoice dated exactly on each boundary.',
      fix: 'End BETWEEN at 31 Dec, or use `< date \'2022-01-01\'`.',
      prevent: 'Use the half-open pattern: >= start and < next start.',
    },
    {
      name: 'Output alias in HAVING',
      sql: `select customer, sum(profit) as profit_2021
from invoices
group by customer
having profit_2021 > 0;`,
      errorPattern: 'column "profit_2021" does not exist',
      what: 'PostgreSQL says the column does not exist.',
      where: 'HAVING `profit_2021`.',
      why: 'HAVING is evaluated before SELECT names its outputs, so the alias does not exist yet. ORDER BY comes after SELECT, which is why it may use the alias.',
      diagnose: 'A “does not exist” error for a name you defined with AS: check which clause uses it.',
      fix: 'Repeat the expression: `having sum(profit) > 0`.',
      prevent: 'Aliases are usable in ORDER BY only, not in WHERE, GROUP BY or HAVING.',
    },
  ],
  experiments: [
    {
      name: 'Every customer’s 2021 total',
      hypothesis: 'Removing HAVING shows the groups it was removing.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select customer, sum(profit) as profit_2021
from invoices
where issued_on >= date '2021-01-01'
  and issued_on < date '2022-01-01'
group by customer
order by profit_2021 desc, customer;`,
      why: 'Bala (−100) and Dev (0) appear: HAVING was what kept them out.',
      conclusion: 'Look at the groups before HAVING to check its threshold.',
      changesResult: true,
    },
    {
      name: 'A late big job for Bala',
      hypothesis: 'A 300-rupee profit in November 2021 makes Bala profitable for the year.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into invoices (id, customer, issued_on, profit) values (8, \'Bala\', \'2021-11-11\', 300)'],
      why: 'Bala’s 2021 total becomes −100 + 300 = 200, above 0; he ranks second.',
      conclusion: 'HAVING judges the whole group, so one new row can move a customer across the line.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A printing business wants to list the customers it made a profit from in 2021, best first.',
    statement: 'Return each customer whose total profit across invoices dated in 2021 is above zero, with that total, highest first and ties by name.',
    objective: 'Filter rows to a date range, total them per group, and filter the groups with HAVING.',
    assumptions: ['issued_on is a date, not a timestamp.', 'Losses are negative profits.'],
    intuition: 'Throw away the invoices outside 2021, add up what is left per customer, and keep the positive totals.',
    construction: ['Filter to 2021 with >= 1 Jan 2021 and < 1 Jan 2022.', 'Group by customer and sum the profit.', 'Keep groups with HAVING sum > 0.', 'Order by the total, then name.'],
    processing: 'Logically: FROM invoices → WHERE keeps 2021 rows → GROUP BY customer → HAVING keeps positive totals → SELECT → ORDER BY.',
    complexity: 'One pass to filter, one grouping pass, a sort of the surviving customers.',
    mistakes: ['Ending BETWEEN on the next year’s first day.', 'Using the output alias in HAVING.', 'Counting break-even as profitable.'],
    hints: ['Is 1 Jan 2022 part of 2021?', 'Which clause can see a group’s total?', 'Is a profit of 0 profitable?'],
    edgeCases: ['Invoices on 1 Jan and 31 Dec: inside.', 'Total exactly 0: not listed.', 'Nobody profitable: empty.'],
    practice: 'For each customer, show 2021 and 2022 profit side by side using SUM of a CASE.',
  },
};
