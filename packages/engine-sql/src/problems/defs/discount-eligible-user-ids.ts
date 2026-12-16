import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct p.user_id
from purchases p
cross join discount_window w
where p.time_stamp between w.start_date and w.end_date
  and p.amount >= w.min_amount
order by p.user_id;`;

export const discountEligibleUserIds: SqlProblemDef = {
  id: 'discount-eligible-user-ids',
  title: 'Which shoppers earned the discount',
  catalogueIds: ['lc2230'],
  interpreted: false,
  area: 13,
  concepts: ['a parameter row kept in a table', 'SELECT DISTINCT', 'BETWEEN on timestamps against dates', 'ORDER BY with DISTINCT'],
  tables: [
    {
      name: 'purchases',
      meaning: 'Every order paid in a grocery delivery app, with the moment of payment and its value. A customer cannot pay twice in the same second.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The customer who paid.' },
        { name: 'time_stamp', type: 'timestamp', primaryKey: true, meaning: 'The exact moment the payment went through.' },
        { name: 'amount', type: 'integer', meaning: 'The order value in whole rupees.' },
      ],
    },
    {
      name: 'discount_window',
      meaning: 'One row holding the offer’s start date, end date and minimum order.',
      columns: [
        { name: 'start_date', type: 'date', primaryKey: true, meaning: 'First day of the offer; it starts at 00:00:00 of this day.' },
        { name: 'end_date', type: 'date', meaning: 'Last date of the offer, read as the instant 00:00:00 of this day, which is still inside.' },
        { name: 'min_amount', type: 'integer', meaning: 'Smallest order value, in rupees, that earns the discount.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample: 10 to 20 August, at least 800',
      why: 'Customer 56 qualifies twice but is listed once, customer 18 spent exactly 800, customer 40 spent too little, customer 33 ordered after the window and customer 61 before it. The answer is 18 and 56.',
      rows: {
        purchases: [
          [56, '2025-08-11 09:40:00', 1250],
          [18, '2025-08-19 20:15:00', 800],
          [40, '2025-08-14 13:05:00', 640],
          [56, '2025-08-17 18:30:00', 990],
          [33, '2025-08-20 07:50:00', 3100],
          [61, '2025-08-09 23:59:59', 1500],
          [40, '2025-08-02 11:00:00', 2000],
        ],
        discount_window: [['2025-08-10', '2025-08-20', 800]],
      },
    },
    {
      id: 'month-edge-instants',
      name: 'Purchases on the edges of a month-end window',
      why: 'The window runs from 28 Feb 2024 00:00 to 1 Mar 2024 00:00 across a leap day. Customers 3 and 9 bought at the exact edges and count, 5 bought on the leap day, while 7 at 00:00:01 on 1 March is too late.',
      rows: {
        purchases: [
          [9, '2024-03-01 00:00:00', 700],
          [3, '2024-02-28 00:00:00', 450],
          [7, '2024-03-01 00:00:01', 2600],
          [5, '2024-02-29 15:20:00', 451],
          [2, '2024-02-27 23:59:59', 900],
          [5, '2024-02-29 16:00:00', 120],
        ],
        discount_window: [['2024-02-28', '2024-03-01', 450]],
      },
    },
    {
      id: 'nobody-qualifies',
      name: 'Nobody qualifies',
      why: 'Every large order is outside the window and every order inside it is below the minimum, so the correct list is empty.',
      rows: {
        purchases: [
          [70, '2025-11-01 10:00:00', 5000],
          [71, '2025-11-06 12:30:00', 999],
          [70, '2025-11-08 19:10:00', 250],
          [72, '2025-11-12 08:00:00', 4200],
        ],
        discount_window: [['2025-11-05', '2025-11-10', 1000]],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id'],
      rows: [[18], [56]],
    },
    'month-edge-instants': {
      columns: ['user_id'],
      rows: [[3], [5], [9]],
    },
    'nobody-qualifies': {
      columns: ['user_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying customer’s id, once, however many qualifying orders they have.',
      why: 'The answer is a list of eligible people, and a person with two big orders must not appear twice.',
      how: 'In the sample the rows left are customers 56, 18 and 56; DISTINCT keeps 56 and 18.',
      alternatives: 'group by p.user_id with no aggregate removes the duplicates the same way.',
      tradeoff: 'DISTINCT says “unique rows” directly; GROUP BY is better when a count or a sum will be added later.',
      when: 'Whenever a join or a filter can leave several rows per person and only the person is wanted.',
    },
    {
      line: 2,
      what: 'Reads every paid order, calling the table p for short.',
      why: 'The orders are the only evidence that can make a customer eligible.',
      how: 'The sample has seven orders by five customers, from 2 August to 20 August.',
      alternatives: 'The full table name works too, but the alias keeps the filter lines short.',
      tradeoff: 'A short alias is compact; a longer one helps when many tables are joined.',
      when: 'Start from the table whose rows are tested against the rule.',
    },
    {
      line: 3,
      what: 'Attaches the single parameter row to every order so each row sees the dates and the minimum.',
      why: 'The source passes startDate, endDate and minAmount to a procedure; Odyssey keeps them in a one-row table.',
      how: 'The sample row (2025-08-10, 2025-08-20, 800) is glued to each of the seven orders.',
      alternatives: 'A PostgreSQL function with $1, $2, $3, or scalar subqueries reading discount_window in WHERE.',
      tradeoff: 'A parameter table is easy to change in the lab and can be drawn; a function is reusable code.',
      when: 'Whenever a query needs values that change from run to run.',
    },
    {
      line: 4,
      what: 'Keeps orders from 00:00:00 of the start date up to and including 00:00:00 of the end date.',
      why: 'The rule treats both dates as the start of their day and the interval as inclusive at both ends.',
      how: 'Customer 33’s order at 07:50 on 20 August is after 2025-08-20 00:00:00, so it drops out; 61’s at 23:59:59 on 9 August is too early.',
      alternatives: 'p.time_stamp >= w.start_date and p.time_stamp <= w.end_date spells out the two inclusive ends.',
      tradeoff: 'BETWEEN is short; two comparisons make the inclusive ends impossible to miss.',
      when: 'Time ranges where the question defines exactly which instants are inside.',
    },
    {
      line: 5,
      what: 'Keeps only orders worth at least the minimum amount.',
      why: '“At least” includes the minimum itself, so an order of exactly min_amount qualifies.',
      how: 'Customer 18’s 800 passes because 800 >= 800, while customer 40’s 640 inside the window fails.',
      alternatives: 'p.amount > w.min_amount would wrongly drop customer 18.',
      tradeoff: 'Write the comparison that matches the wording of the rule, not the one that looks neater.',
      when: 'Any threshold phrased as “at least” or “no less than”.',
    },
    {
      line: 6,
      what: 'Sorts the eligible customers by id and ends the statement.',
      why: 'The question asks for the ids in ascending order, so the order is part of the answer.',
      how: 'The sample’s two customers come out as 18 then 56.',
      alternatives: 'With DISTINCT, ORDER BY may only use columns that are selected; ordering by time_stamp would be refused.',
      tradeoff: 'Ordering by the selected key is deterministic because every id appears once.',
      when: 'Whenever the requested order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'GROUP BY instead of DISTINCT',
      sql: `select p.user_id
from purchases p
cross join discount_window w
where p.time_stamp between w.start_date and w.end_date
  and p.amount >= w.min_amount
group by p.user_id
order by p.user_id;`,
      verdict: 'equivalent',
      explanation: 'One group per customer gives one row per customer, exactly like DISTINCT.',
      readability: 'Slightly longer, but ready for a count or total to be added.',
      performance: 'PostgreSQL plans both as the same de-duplication step.',
      prefer: 'GROUP BY when you expect to add aggregates; DISTINCT for a plain list.',
    },
    {
      name: 'Forgetting DISTINCT',
      sql: `select p.user_id
from purchases p
cross join discount_window w
where p.time_stamp between w.start_date and w.end_date
  and p.amount >= w.min_amount
order by p.user_id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Customer 56 has two qualifying orders and appears twice.',
      readability: 'Shorter, but answers “which orders” instead of “which customers”.',
      performance: 'Skips the de-duplication, which is the whole problem.',
      prefer: 'The reference: each eligible customer once.',
    },
  ],
  debugging: [
    {
      name: 'Comparing calendar days',
      sql: `select distinct p.user_id
from purchases p
cross join discount_window w
where p.time_stamp::date between w.start_date and w.end_date
  and p.amount >= w.min_amount
order by p.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edge-instants'],
      what: 'No error; customers who bought later on the end date are wrongly included.',
      where: '`p.time_stamp::date` throws away the time of day.',
      why: 'After the cast, 07:50 on 20 August becomes 20 August, which equals end_date, so customer 33 sneaks in.',
      diagnose: 'Check the purchases made on the end date after midnight; they should be excluded.',
      fix: 'Compare the timestamp itself with the dates, which PostgreSQL reads as midnight.',
      prevent: 'Read carefully what instant a date boundary stands for before casting.',
    },
    {
      name: 'Ordering by a column not in the DISTINCT list',
      sql: `select distinct p.user_id
from purchases p
cross join discount_window w
where p.time_stamp between w.start_date and w.end_date
  and p.amount >= w.min_amount
order by p.time_stamp;`,
      errorPattern: 'for SELECT DISTINCT, ORDER BY expressions must appear in select list',
      what: 'PostgreSQL refuses the statement.',
      where: '`order by p.time_stamp` after `select distinct p.user_id`.',
      why: 'After DISTINCT one row may stand for several orders with different times, so there is no single time to sort by.',
      diagnose: 'The error names the rule: ORDER BY expressions must appear in the select list.',
      fix: 'Order by p.user_id as the question asks.',
      prevent: 'With DISTINCT, sort only by columns you select.',
    },
  ],
  experiments: [
    {
      name: 'Lower the minimum to 600',
      hypothesis: 'Customer 40’s 640 order inside the window now qualifies, so the list grows to 18, 40, 56.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update discount_window set min_amount = 600 where start_date = '2025-08-10'"],
      why: 'Only the parameter row changed; the same query now lets 640 through.',
      conclusion: 'Keeping the parameters in a table lets one query serve every campaign.',
      changesResult: true,
    },
    {
      name: 'Add another qualifying order for customer 18',
      hypothesis: 'Customer 18 is already listed, so a second qualifying order changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into purchases (user_id, time_stamp, amount) values (18, '2025-08-12 10:00:00', 1700)"],
      why: 'DISTINCT collapses customer 18’s two qualifying rows into one.',
      conclusion: 'Eligibility is a yes/no fact per customer; extra qualifying orders do not add rows.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A grocery delivery app gives a voucher to every customer who placed a large enough order during a promotion. Support needs the list of customer ids to send the vouchers to.',
    statement: 'Given the offer’s start date, end date and minimum amount (held in the one-row table discount_window), return the user_id of every customer with at least one order in the inclusive interval [start_date, end_date] worth at least min_amount, ordered by user_id. Both dates mean 00:00:00 of that day.',
    objective: 'Filter against parameters kept in a table, de-duplicate people with DISTINCT and sort them.',
    assumptions: [
      'discount_window holds exactly one row.',
      'Both dates mean 00:00:00 of that day, so an order later on the end date is outside the window.',
      'Both ends are inclusive, and an amount equal to the minimum qualifies.',
    ],
    intuition: 'Drop every order outside the window or below the minimum; the customers who still have an order left are the answer, each listed once.',
    construction: ['Start from purchases.', 'Cross join the one-row parameter table.', 'Keep rows inside the window with amount >= min_amount.', 'Select distinct user_id and sort.'],
    processing: 'FROM purchases → CROSS JOIN discount_window → WHERE (window and minimum) → SELECT user_id → DISTINCT → ORDER BY user_id.',
    complexity: 'One pass over the orders plus a sort to remove duplicates: about O(n log n) for n orders.',
    mistakes: ['Forgetting DISTINCT, so a customer with two big orders appears twice.', 'Casting the timestamp to a date, which keeps the whole end day.', 'Using > instead of >= for “at least”.'],
    hints: ['Which instant does the end date stand for?', 'Can one customer have two qualifying orders?', 'What may ORDER BY use after SELECT DISTINCT?'],
    edgeCases: ['An order at exactly 00:00:00 of either date: inside.', 'An order later on the end date: outside.', 'A window that spans a leap day or month end.', 'Nobody qualifies: an empty list.'],
    postgresNotes: [
      'The source asks for a MySQL procedure taking startDate, endDate and minAmount. PostgreSQL would use a function written in LANGUAGE sql or plpgsql with $1, $2, $3; Odyssey keeps the parameters in the table discount_window instead.',
      'MySQL’s DATE(), DATEDIFF and DATE_SUB are not needed here: PostgreSQL compares a timestamp with a date directly by reading the date as midnight.',
      'PostgreSQL insists that ORDER BY after SELECT DISTINCT uses only selected expressions; MySQL is more lenient.',
    ],
    practice: 'Return each eligible customer with the number of qualifying orders they made, still ordered by user_id.',
  },
};
