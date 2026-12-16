import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select sp.salesperson_id,
       sp.name,
       coalesce(sum(s.price), 0) as total
from salesperson sp
left join customer c on c.salesperson_id = sp.salesperson_id
left join sales s on s.customer_id = c.customer_id
group by sp.salesperson_id, sp.name
order by sp.salesperson_id;`;

export const salespersonInfluenceTotals: SqlProblemDef = {
  id: 'salesperson-influence-totals',
  title: 'Sales brought in by each salesperson’s customers',
  catalogueIds: ['lc2372'],
  interpreted: false,
  area: 11,
  concepts: ['a chain of two LEFT JOINs', 'SUM over a group with no matches is NULL', 'COALESCE turns NULL into 0', 'GROUP BY every selected column'],
  tables: [
    {
      name: 'salesperson',
      meaning: 'The account managers of an office-furniture supplier.',
      columns: [
        { name: 'salesperson_id', type: 'integer', primaryKey: true, meaning: 'The account manager’s staff number.' },
        { name: 'name', type: 'text', meaning: 'The account manager’s full name.' },
      ],
    },
    {
      name: 'customer',
      meaning: 'Business customers, each looked after by exactly one account manager.',
      columns: [
        { name: 'customer_id', type: 'integer', primaryKey: true, meaning: 'The customer’s account number.' },
        { name: 'salesperson_id', type: 'integer', references: 'salesperson.salesperson_id', meaning: 'The account manager responsible for this customer.' },
      ],
    },
    {
      name: 'sales',
      meaning: 'Orders the customers placed, with the amount they paid.',
      columns: [
        { name: 'sale_id', type: 'integer', primaryKey: true, meaning: 'The order number.' },
        { name: 'customer_id', type: 'integer', references: 'customer.customer_id', meaning: 'The customer who placed the order.' },
        { name: 'price', type: 'integer', meaning: 'The amount paid for the order, in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Four account managers',
      why: 'Meera’s two customers paid 2450 in all and Tomás’s one customer 3250; Kwame has no customers and Lin’s customer has bought nothing, so both must still appear with 0.',
      rows: {
        salesperson: [
          [1, 'Meera Iyer'],
          [2, 'Tomás Ruiz'],
          [3, 'Kwame Asante'],
          [4, 'Lin Zhou'],
        ],
        customer: [
          [11, 1],
          [12, 1],
          [13, 2],
          [14, 4],
        ],
        sales: [
          [501, 11, 1200],
          [502, 11, 800],
          [503, 12, 450],
          [504, 13, 3000],
          [505, 13, 250],
        ],
      },
    },
    {
      id: 'nothing-sold',
      name: 'A quiet quarter',
      why: 'Nobody has bought anything yet: one manager has two idle customers and the other has none. Every row must still appear with a total of 0, not NULL and not missing.',
      rows: {
        salesperson: [
          [21, 'Ana Costa'],
          [22, 'Rahul Menon'],
        ],
        customer: [
          [31, 21],
          [32, 21],
        ],
        sales: [],
      },
    },
    {
      id: 'no-staff',
      name: 'No account managers',
      why: 'With no salespeople there is nobody to report on, so the answer is empty even before customers exist.',
      rows: { salesperson: [], customer: [], sales: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['salesperson_id', 'name', 'total'],
      rows: [[1, 'Meera Iyer', 2450], [2, 'Tomás Ruiz', 3250], [3, 'Kwame Asante', 0], [4, 'Lin Zhou', 0]],
    },
    'nothing-sold': {
      columns: ['salesperson_id', 'name', 'total'],
      rows: [[21, 'Ana Costa', 0], [22, 'Rahul Menon', 0]],
    },
    'no-staff': {
      columns: ['salesperson_id', 'name', 'total'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the account manager’s staff number from the salesperson table.',
      why: 'The answer has one row per salesperson, including those with no customers.',
      how: 'Kwame (3) has no customers, yet his number still comes from salesperson and is returned.',
      alternatives: 'c.salesperson_id would be NULL for Kwame, because his LEFT JOIN row has no customer.',
      tradeoff: 'Always take the key from the table that defines who is in the answer.',
      when: 'Per-person reports built on LEFT JOINs.',
    },
    {
      line: 2,
      what: 'Returns the account manager’s name next to the number.',
      why: 'The question’s output includes the salesperson’s name, so the report can be read by people.',
      how: 'Meera Iyer, Tomás Ruiz, Kwame Asante and Lin Zhou, one per row.',
      alternatives: 'Joining a name in afterwards would be needed only if it lived in another table.',
      tradeoff: 'Selecting it means it must be grouped as well, which is harmless here.',
      when: 'Adding a descriptive column to an aggregated report.',
    },
    {
      line: 3,
      what: 'Adds up every sale of the manager’s customers, with 0 when there were none.',
      why: 'SUM over only NULLs is NULL, but the question asks for 0 when nothing was sold.',
      how: 'Meera: 1200 + 800 + 450 = 2450. Kwame’s single row has s.price NULL, so SUM is NULL and becomes 0.',
      alternatives: 'sum(coalesce(s.price, 0)) gives the same result by replacing each NULL before adding.',
      tradeoff: 'Wrapping the SUM handles the empty group once, after aggregation.',
      when: 'Any total that must read 0 for groups with no matching rows.',
    },
    {
      line: 4,
      what: 'Reads every salesperson, aliased sp, as the base of the report.',
      why: 'Every salesperson must appear, so the query starts from the complete list of them.',
      how: 'Four managers in the sample, two of whom have no sales at all.',
      alternatives: 'Starting from sales would lose Kwame and Lin, who have no sales rows.',
      tradeoff: 'Starting from the population table makes the LEFT JOINs keep everyone.',
      when: 'Reports that must list every member of a group, active or not.',
    },
    {
      line: 5,
      what: 'Attaches each manager’s customers, keeping managers who have none.',
      why: 'An inner join would drop Kwame, whose total must still be reported as 0.',
      how: 'Meera gets customers 11 and 12; Kwame gets one row with c.customer_id NULL.',
      alternatives: 'A correlated subquery per manager can sum the sales without any join in FROM.',
      tradeoff: 'The LEFT JOIN chain reads as a straight path from manager to customer to sale.',
      when: 'Walking a one-to-many-to-many chain while keeping the top level complete.',
    },
    {
      line: 6,
      what: 'Attaches each customer’s orders, keeping customers who have none.',
      why: 'Lin’s customer 14 has no orders, and an inner join here would remove Lin as well.',
      how: 'Customer 11 gets orders 501 and 502; customer 14 gets one row with s.price NULL.',
      alternatives: 'Writing this second join as an inner join silently turns the first LEFT JOIN into an inner one.',
      tradeoff: 'Every join after a LEFT JOIN must be LEFT too, or the kept rows are lost again.',
      when: 'Second and later joins in a chain that must not drop anyone.',
    },
    {
      line: 7,
      what: 'Makes one group per salesperson, listing both selected columns.',
      why: 'The total is per salesperson, and the name is selected, so both are grouped.',
      how: 'Meera’s three sale rows form one group; Kwame’s single NULL row forms another.',
      alternatives: 'group by sp.salesperson_id alone is valid PostgreSQL because it is the primary key.',
      tradeoff: 'Listing the name too is portable and lets the logical trace draw the grouping.',
      when: 'Grouping by a key while also showing descriptive columns.',
    },
    {
      line: 8,
      what: 'Sorts the report by staff number and ends the statement.',
      why: 'Any order is accepted; staff order makes it easy to check against the table.',
      how: 'Managers 1, 2, 3 and 4 in turn.',
      alternatives: 'order by total desc would put the most influential salesperson first.',
      tradeoff: 'Key order is neutral; a ranking order is more useful for a sales meeting.',
      when: 'Presenting a per-person summary.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated subquery per salesperson',
      sql: `select sp.salesperson_id,
       sp.name,
       coalesce((select sum(s.price)
                 from customer c
                 join sales s on s.customer_id = c.customer_id
                 where c.salesperson_id = sp.salesperson_id), 0) as total
from salesperson sp;`,
      verdict: 'equivalent',
      explanation: 'For each salesperson, sums the sales of their customers directly; no matches gives NULL, which COALESCE turns into 0.',
      readability: 'Keeps each salesperson as one row from the start, so no GROUP BY is needed.',
      performance: 'One subquery per salesperson; fine for a sales team, slower than one grouped pass at scale.',
      prefer: 'Either; the join form is the usual pattern for reports.',
    },
    {
      name: 'Inner joins',
      sql: `select sp.salesperson_id, sp.name, sum(s.price) as total
from salesperson sp
join customer c on c.salesperson_id = sp.salesperson_id
join sales s on s.customer_id = c.customer_id
group by sp.salesperson_id, sp.name;`,
      verdict: 'differs',
      differsOn: ['sample', 'nothing-sold'],
      explanation: 'Salespeople with no customers, or whose customers bought nothing, have no joined rows and disappear instead of showing 0.',
      readability: 'Shorter, which is the trap.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every salesperson must be listed.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting COALESCE',
      sql: `select sp.salesperson_id, sp.name, sum(s.price) as total
from salesperson sp
left join customer c on c.salesperson_id = sp.salesperson_id
left join sales s on s.customer_id = c.customer_id
group by sp.salesperson_id, sp.name;`,
      errorPattern: null,
      differsOn: ['sample', 'nothing-sold'],
      what: 'No error, but Kwame and Lin show an empty (NULL) total instead of 0.',
      where: 'The bare sum(s.price).',
      why: 'SUM ignores NULLs, and a group with only NULLs has nothing to add, so the result is NULL.',
      diagnose: 'Look for blank totals on salespeople you know sold nothing.',
      fix: 'Wrap it: coalesce(sum(s.price), 0).',
      prevent: 'After every LEFT JOIN, ask what each aggregate returns for an unmatched row.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select sp.salesperson_id, sp.name, ifnull(sum(s.price), 0) as total
from salesperson sp
left join customer c on c.salesperson_id = sp.salesperson_id
left join sales s on s.customer_id = c.customer_id
group by sp.salesperson_id, sp.name;`,
      errorPattern: 'function ifnull\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The IFNULL call around the sum.',
      why: 'IFNULL exists only in MySQL; PostgreSQL uses the standard COALESCE.',
      diagnose: 'A “function ifnull(bigint, integer) does not exist” error.',
      fix: 'Replace ifnull with coalesce.',
      prevent: 'Write COALESCE in every database; it is standard SQL.',
    },
  ],
  experiments: [
    {
      name: 'Lin’s customer places an order',
      hypothesis: 'A 900 order from customer 14 moves Lin’s total from 0 to 900 and leaves the others unchanged.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into sales (sale_id, customer_id, price) values (506, 14, 900)'],
      why: 'The NULL row from the second LEFT JOIN is replaced by a real order row, so SUM has something to add.',
      conclusion: 'COALESCE only acts when a group has nothing to sum.',
      changesResult: true,
    },
    {
      name: 'Replace NULLs before adding instead of after',
      hypothesis: 'sum(coalesce(s.price, 0)) returns exactly the same totals as coalesce(sum(s.price), 0).',
      caseId: 'sample',
      before: REFERENCE,
      after: `select sp.salesperson_id,
       sp.name,
       sum(coalesce(s.price, 0)) as total
from salesperson sp
left join customer c on c.salesperson_id = sp.salesperson_id
left join sales s on s.customer_id = c.customer_id
group by sp.salesperson_id, sp.name
order by sp.salesperson_id;`,
      why: 'Every group has at least one joined row, so turning each NULL price into 0 and adding gives 0 for the empty groups too.',
      conclusion: 'Both placements of COALESCE work here because the LEFT JOIN always leaves at least one row per salesperson.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An office-furniture supplier pays bonuses by how much each account manager’s customers spent, and wants every manager on the sheet, even those with nothing to show.',
    statement: 'For every salesperson return salesperson_id, name and total: the sum of the prices of all sales made by customers assigned to that salesperson. A salesperson with no customers, or whose customers bought nothing, has a total of 0. Any order is accepted.',
    objective: 'Chain two LEFT JOINs so nobody is lost, then sum and replace the empty total with 0.',
    assumptions: ['Each customer has exactly one salesperson.', 'A salesperson whose customers made no sales also has a total of 0.', 'Prices are whole numbers.'],
    intuition: 'Walk from each salesperson to their customers and on to their orders without dropping anyone, then add up whatever orders you reached.',
    construction: ['Start from salesperson.', 'LEFT JOIN customer on the salesperson.', 'LEFT JOIN sales on the customer.', 'Group per salesperson, sum the prices and turn NULL into 0.'],
    processing: 'FROM salesperson → LEFT JOIN customer → LEFT JOIN sales → GROUP BY salesperson → COALESCE(SUM) → SELECT → ORDER BY.',
    complexity: 'Two joins and one grouping pass: roughly O(p + c + s) with hashing.',
    mistakes: ['Inner joins that drop idle salespeople.', 'A bare SUM that returns NULL instead of 0.', 'An inner second join that undoes the first LEFT JOIN.'],
    hints: ['Which salespeople have no rows in sales at all?', 'What does SUM return when every value it sees is NULL?'],
    edgeCases: ['A salesperson with no customers.', 'A customer with no sales.', 'No salespeople: empty.'],
    postgresNotes: ['MySQL IFNULL / IF become COALESCE / CASE in PostgreSQL.', 'PostgreSQL lets you group by the primary key alone and still select the name; listing the name is portable to stricter databases.'],
    practice: 'Also return how many sales each salesperson’s customers made, with 0 for those who made none.',
  },
};
