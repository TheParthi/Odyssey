import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct o.customer_id
from orders o
where not exists (
  select 1
  from orders y
  where y.customer_id = o.customer_id
    and extract(year from y.order_date) < (select max(extract(year from m.order_date)) from orders m where m.customer_id = o.customer_id)
    and (select coalesce(sum(n.price), 0) from orders n where n.customer_id = o.customer_id and extract(year from n.order_date) = extract(year from y.order_date) + 1)
        <= (select sum(t.price) from orders t where t.customer_id = o.customer_id and extract(year from t.order_date) = extract(year from y.order_date))
)
order by o.customer_id;`;

export const strictlyRisingYearlyPurchases: SqlProblemDef = {
  id: 'strictly-rising-yearly-purchases',
  title: 'Customers whose yearly spending rises every year',
  catalogueIds: ['lc2474'],
  interpreted: false,
  area: 12,
  concepts: [
    'yearly totals with EXTRACT(YEAR …)',
    'a missing year counts as 0',
    'NOT EXISTS looks for a year that breaks the rule',
    'correlated subqueries compare a year with the next one',
    'DISTINCT removes repeats',
  ],
  tables: [
    {
      name: 'orders',
      meaning: 'Orders placed with a coffee-bean subscription shop; one row per order.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number, unique for every order.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer who placed the order.' },
        { name: 'order_date', type: 'date', meaning: 'The calendar day the order was placed.' },
        { name: 'price', type: 'integer', meaning: 'What the order cost, in whole currency units; never negative.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customer 11 spends 120, 300 and 410 in three straight years; customer 12 skips 2022, so that year totals 0 and breaks the rise; customer 13 spends less in 2023 than in 2022.',
      rows: {
        orders: [
          [1, 11, '2021-02-14', 50],
          [2, 11, '2021-09-03', 70],
          [3, 11, '2022-05-20', 300],
          [4, 11, '2023-01-11', 160],
          [5, 11, '2023-08-30', 250],
          [6, 12, '2021-04-04', 200],
          [7, 12, '2023-06-18', 500],
          [8, 13, '2022-03-09', 400],
          [9, 13, '2023-03-09', 250],
        ],
      },
    },
    {
      id: 'ties-gaps-single-year',
      name: 'Ties, gaps, a single year and New Year boundaries',
      why: 'Customer 21 ordered in one year only, so nothing can fall; 22 spends 150 two years running (a tie is not a rise); 23 orders on 31 December and 1 January and rises 80, 90, 200; 24 skips 2023; 25 spends 300 then 100 across one New Year.',
      rows: {
        orders: [
          [101, 21, '2024-03-01', 40],
          [102, 21, '2024-10-12', 35],
          [103, 22, '2022-01-20', 100],
          [104, 22, '2022-07-07', 50],
          [105, 22, '2023-05-05', 150],
          [106, 23, '2022-12-31', 80],
          [107, 23, '2023-01-01', 90],
          [108, 23, '2024-12-31', 200],
          [109, 24, '2021-06-01', 10],
          [110, 24, '2022-06-01', 20],
          [111, 24, '2024-06-01', 30],
          [112, 25, '2023-12-31', 300],
          [113, 25, '2024-01-01', 100],
        ],
      },
    },
    {
      id: 'nobody-rises',
      name: 'Nobody keeps rising',
      why: 'Customer 31 drops from 500 to 100 and customer 32 leaves 2021 empty between two orders, so no customer qualifies and the answer is empty.',
      rows: {
        orders: [
          [201, 31, '2022-02-02', 500],
          [202, 31, '2023-02-02', 100],
          [203, 32, '2020-11-11', 40],
          [204, 32, '2022-11-11', 90],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id'],
      rows: [[11]],
    },
    'ties-gaps-single-year': {
      columns: ['customer_id'],
      rows: [[21], [23]],
    },
    'nobody-rises': {
      columns: ['customer_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying customer’s number, once.',
      why: 'The outer query walks over orders, so a customer with five orders would otherwise appear five times.',
      how: 'Customer 11 has five sample orders that all pass the test; DISTINCT reduces them to a single 11.',
      alternatives: 'Grouping by o.customer_id instead of DISTINCT gives the same single row per customer.',
      tradeoff: 'DISTINCT reads naturally for “which customers”; GROUP BY suits adding a count later.',
      when: 'Whenever the outer table has several rows per entity but the answer lists each entity once.',
    },
    {
      line: 2,
      what: 'Reads every order, calling the table o.',
      why: 'The customers to check are exactly those who have placed at least one order.',
      how: 'The sample’s nine orders belong to customers 11, 12 and 13.',
      alternatives: 'A customers table, if there were one, could supply the list instead of the orders.',
      tradeoff: 'Using orders directly avoids an extra table but needs DISTINCT to undo the repeats.',
      when: 'When the only table that knows the customers is the activity table itself.',
    },
    {
      line: 3,
      what: 'Keeps a customer only if no year breaks the strictly rising rule.',
      why: 'Proving “every year rises” is easiest as “there is no year whose next year fails to rise”.',
      how: 'For customer 13 a breaking year exists (2022 → 2023 falls from 400 to 250), so NOT EXISTS is false and 13 is dropped.',
      alternatives: 'A window form compares each year with LAG of the previous one, then checks all comparisons.',
      tradeoff: 'NOT EXISTS reads as the rule itself; the window form needs years with no orders generated first.',
      when: 'Any “for all” condition, which SQL writes as the absence of a counterexample.',
    },
    {
      line: 4,
      what: 'Starts the search for a counterexample; the selected value itself is ignored.',
      why: 'EXISTS only cares whether a row is found, so the constant 1 is enough to return.',
      how: 'If any order year of customer 12 fails the test, one row with the value 1 comes back.',
      alternatives: 'select * or select y.order_id behave identically inside EXISTS.',
      tradeoff: 'Writing 1 makes it plain that no column from the subquery is used.',
      when: 'Every EXISTS or NOT EXISTS subquery.',
    },
    {
      line: 5,
      what: 'Looks at the same customer’s orders again, calling them y, one per candidate year.',
      why: 'Each year in which the customer ordered is a candidate starting point of a pair (year, year + 1).',
      how: 'Customer 12’s orders give candidate years 2021 and 2023.',
      alternatives: 'A generated series of years, for example generate_series, would list every year including empty ones.',
      tradeoff: 'Order years are enough: a gap always follows some year that has orders, so that year catches it.',
      when: 'When the set of years to test can be read from the data itself.',
    },
    {
      line: 6,
      what: 'Ties the candidate order to the customer being judged.',
      why: 'The search for a breaking year must stay inside one customer’s own history.',
      how: 'While judging o.customer_id = 11, only customer 11’s five orders are candidates.',
      alternatives: 'Without this line, another customer’s bad year would disqualify everyone.',
      tradeoff: 'The correlation reruns the subquery per outer row, which is fine at this size.',
      when: 'Every correlated subquery that reasons about one entity at a time.',
    },
    {
      line: 7,
      what: 'Only tests years before the customer’s last order year.',
      why: 'The range of years runs from the first order to the last, so the final year has no next year to compare.',
      how: 'Customer 11’s last year is 2023, so candidate years 2021 and 2022 are tested and 2023 is skipped.',
      alternatives: 'Comparing with the last year computed once per customer in a grouped subquery in FROM.',
      tradeoff: 'Without this bound the last year would be compared with an empty next year (0) and always fail.',
      when: 'Pairwise comparisons over a bounded range of periods.',
    },
    {
      line: 8,
      what: 'Computes the total for the year after the candidate year, 0 if the customer ordered nothing then.',
      why: 'A year with no orders still counts and has a total of 0, which is what breaks a gap.',
      how: 'For customer 12 in 2021 the next year 2022 has no orders, so SUM is NULL and COALESCE gives 0.',
      alternatives: 'A LEFT JOIN to a generated list of years would produce the 0 rows explicitly.',
      tradeoff: 'COALESCE inside a scalar subquery is short; the generated list makes the empty years visible.',
      when: 'Any comparison where an absent period must count as zero instead of being skipped.',
    },
    {
      line: 9,
      what: 'Flags the year if the next year’s total is not strictly larger than this year’s.',
      why: 'Strictly increasing means each year must beat the previous one; an equal total is a failure.',
      how: 'Customer 12: 0 for 2022 is <= 200 for 2021, so 2021 is a breaking year; customer 11: 300 > 120 and 410 > 300, so none is found.',
      alternatives: 'Writing next > this inside NOT (…) says the same thing the other way round.',
      tradeoff: 'Using <= with NOT EXISTS keeps the rule “no year fails” in one direction.',
      when: 'Checking monotonic growth, where ties must count against the customer.',
    },
    {
      line: 11,
      what: 'Lists the customers by number and ends the statement.',
      why: 'Any order is accepted; sorting by id makes the result easy to check.',
      how: 'The sample answer is just customer 11.',
      alternatives: 'Ordering by the latest yearly total would show the biggest growers first.',
      tradeoff: 'Key order is neutral and needs no extra computation.',
      when: 'Lists of ids where the question leaves the order open.',
    },
  ],
  alternatives: [
    {
      name: 'Year minus rank stays constant (window)',
      sql: `select customer_id
from (
  select customer_id,
         extract(year from order_date) - rank() over (partition by customer_id order by sum(price)) as rk
  from orders
  group by customer_id, extract(year from order_date)
) t
group by customer_id
having count(distinct rk) = 1
order by customer_id;`,
      verdict: 'equivalent',
      explanation: 'Ranking the yearly totals from smallest to largest gives ranks 1, 2, 3… in year order exactly when they strictly rise with no gap; then year minus rank is the same for every year. A tie repeats a rank and a gap skips a year, and both make the difference change.',
      readability: 'Clever and short, but the reason it works has to be explained.',
      performance: 'One grouping pass and one window sort per customer; cheaper than correlated subqueries on large tables.',
      prefer: 'This on big data; the reference when the rule should be readable line by line.',
    },
    {
      name: 'Compare only years that have orders',
      sql: `select distinct o.customer_id
from orders o
where not exists (
  select 1
  from orders y
  where y.customer_id = o.customer_id
    and (select sum(n.price) from orders n where n.customer_id = o.customer_id and extract(year from n.order_date) = (select min(extract(year from z.order_date)) from orders z where z.customer_id = o.customer_id and extract(year from z.order_date) > extract(year from y.order_date)))
        <= (select sum(t.price) from orders t where t.customer_id = o.customer_id and extract(year from t.order_date) = extract(year from y.order_date))
)
order by o.customer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-gaps-single-year', 'nobody-rises'],
      explanation: 'Comparing each order year with the next year that has orders jumps over empty years, so customers 12, 24 and 32 wrongly pass although a year in their range totals 0.',
      readability: 'Looks like the same rule, but it forgets that an empty year is part of the range.',
      performance: 'Even more nested subqueries than the reference.',
      prefer: 'The reference: years without orders must count as 0.',
    },
  ],
  debugging: [
    {
      name: 'Letting a tie pass',
      sql: `select distinct o.customer_id
from orders o
where not exists (
  select 1
  from orders y
  where y.customer_id = o.customer_id
    and extract(year from y.order_date) < (select max(extract(year from m.order_date)) from orders m where m.customer_id = o.customer_id)
    and (select coalesce(sum(n.price), 0) from orders n where n.customer_id = o.customer_id and extract(year from n.order_date) = extract(year from y.order_date) + 1)
        < (select sum(t.price) from orders t where t.customer_id = o.customer_id and extract(year from t.order_date) = extract(year from y.order_date))
)
order by o.customer_id;`,
      errorPattern: null,
      differsOn: ['ties-gaps-single-year'],
      what: 'No error, but a customer who spends the same amount two years running is accepted.',
      where: 'The comparison operator: `<` instead of `<=` when looking for a breaking year.',
      why: 'Strictly increasing forbids equal totals; flagging only a fall lets customer 22’s 150 then 150 through.',
      diagnose: 'Find a customer with equal totals in consecutive years and see whether they are returned.',
      fix: 'Flag a year when the next total is less than or equal to it (`<=`).',
      prevent: 'Translate “strictly” as > when testing success and as <= when hunting for failure.',
    },
    {
      name: 'MySQL YEAR()',
      sql: `select distinct o.customer_id
from orders o
where not exists (
  select 1 from orders y
  where y.customer_id = o.customer_id
    and year(y.order_date) < (select max(year(m.order_date)) from orders m where m.customer_id = o.customer_id)
);`,
      errorPattern: 'function year\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`year(y.order_date)`.',
      why: 'YEAR() is a MySQL function; PostgreSQL reads the year with EXTRACT(YEAR FROM …) or date_part.',
      diagnose: 'The error names function year(date) and says it does not exist.',
      fix: 'Write `extract(year from y.order_date)`.',
      prevent: 'Translate MySQL date functions (YEAR, MONTH, DATEDIFF) before running on PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'Customer 12 fills the empty year',
      hypothesis: 'An order of 300 in 2022 turns customer 12’s totals into 200, 300, 500, so 12 joins the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, customer_id, order_date, price) values (10, 12, '2022-08-08', 300)"],
      changesResult: true,
      why: 'The gap year no longer totals 0, and every year now beats the one before.',
      conclusion: 'Empty years matter: the same orders with a gap fail, and without a gap they pass.',
    },
    {
      name: 'Forget the last-year bound',
      hypothesis: 'Without the “before the last year” line, every customer’s final year is compared with an empty following year and fails.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select distinct o.customer_id
from orders o
where not exists (
  select 1
  from orders y
  where y.customer_id = o.customer_id
    and (select coalesce(sum(n.price), 0) from orders n where n.customer_id = o.customer_id and extract(year from n.order_date) = extract(year from y.order_date) + 1)
        <= (select sum(t.price) from orders t where t.customer_id = o.customer_id and extract(year from t.order_date) = extract(year from y.order_date))
)
order by o.customer_id;`,
      changesResult: true,
      why: 'Customer 11’s 2023 total of 410 is compared with 0 for 2024, which is a “fall”, so 11 disappears and the answer is empty.',
      conclusion: 'A range has two ends; the comparison must stop at the last year the customer was active.',
    },
  ],
  teaching: {
    scenario: 'A coffee-bean subscription shop wants to thank customers whose spending has grown every single year since they first ordered, from their first year to their latest one.',
    statement: 'For each customer, the yearly total is the sum of their order prices in that calendar year, and 0 for a year with no orders, for every year from the year of their first order to the year of their last. Return the customer_id of every customer whose yearly totals strictly increase. Any order is accepted.',
    objective: 'Express a “for every year” rule as NOT EXISTS over a counterexample, with empty years counted as 0.',
    assumptions: [
      'Prices are never negative.',
      'A customer who ordered in only one year has no pair of years to compare and is returned (the rule has nothing to break).',
      'Years are calendar years: 31 December and 1 January fall in different years.',
    ],
    intuition: 'A customer fails as soon as some year is followed by a year that is not bigger; an empty year totals 0, so any gap in the range is automatically a failure. Look for such a year, and keep the customers for whom none exists.',
    construction: [
      'List the customers from orders, once each.',
      'For each order year before the customer’s last year, compute this year’s total and next year’s total (0 if empty).',
      'Flag the year if next year’s total is less than or equal to this year’s.',
      'Keep customers with no flagged year.',
    ],
    processing: 'FROM orders o → WHERE NOT EXISTS (for each candidate year y: compare total(y + 1) with total(y), bounded by the last year) → SELECT DISTINCT customer_id → ORDER BY.',
    complexity: 'Each order runs correlated subqueries over the same customer’s orders: about O(n · k²) where k is orders per customer; the window alternative is O(n log n).',
    mistakes: [
      'Comparing only years that have orders, which lets a gap year slip through.',
      'Treating an equal total as a rise.',
      'Comparing the last year with an empty next year.',
    ],
    hints: [
      'What total does a year with no orders have?',
      'How would you prove “every year rises” by looking for one year that does not?',
      'Which year has no next year to compare with?',
    ],
    edgeCases: [
      'A customer with a single year of orders.',
      'Equal totals in consecutive years.',
      'A year with no orders inside the range.',
      'Orders on 31 December and 1 January.',
    ],
    postgresNotes: [
      'MySQL’s YEAR(d) becomes EXTRACT(YEAR FROM d) in PostgreSQL, which returns a numeric value.',
      'PostgreSQL can list every year in a range with generate_series, which MySQL lacks; it is another way to produce the zero years.',
    ],
    practice: 'Return each qualifying customer together with the number of years in their range and their latest yearly total.',
  },
};
