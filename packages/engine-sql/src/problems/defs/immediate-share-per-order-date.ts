import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select order_date,
       round(100.0 * sum(case when customer_pref_delivery_date = order_date then 1 else 0 end) / count(*), 2) as immediate_percentage
from delivery
group by order_date
order by order_date;`;

export const immediateSharePerOrderDate: SqlProblemDef = {
  id: 'immediate-share-per-order-date',
  title: 'Share of same-day deliveries for each order date',
  catalogueIds: ['lc2686'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY a date', 'CASE turns a condition into 1 or 0', 'a percentage from two counts', 'decimal division and ROUND'],
  tables: [
    {
      name: 'delivery',
      meaning: 'Orders placed with a bakery that delivers, with the delivery date each customer asked for.',
      columns: [
        { name: 'delivery_id', type: 'integer', primaryKey: true, meaning: 'Order number, unique for every order.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer who placed the order.' },
        { name: 'order_date', type: 'date', meaning: 'The day the order was placed.' },
        { name: 'customer_pref_delivery_date', type: 'date', meaning: 'The day the customer wanted it delivered; the same as order_date means an immediate order.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three order dates: on 2024-02-10 one of three orders is immediate (33.33), on 2024-02-11 both are (100.00) and on 2024-02-12 none of the two is (0.00).',
      rows: {
        delivery: [
          [1, 41, '2024-02-10', '2024-02-10'],
          [2, 42, '2024-02-10', '2024-02-13'],
          [3, 43, '2024-02-10', '2024-02-11'],
          [4, 41, '2024-02-11', '2024-02-11'],
          [5, 44, '2024-02-11', '2024-02-11'],
          [6, 45, '2024-02-12', '2024-02-14'],
          [7, 42, '2024-02-12', '2024-02-15'],
        ],
      },
    },
    {
      id: 'rounding-traps',
      name: 'Fractions that need decimal division',
      why: 'Two of three immediate gives 66.67 and one of six gives 16.67; integer division would turn both into whole numbers, and a date with a single order shows 100.00.',
      rows: {
        delivery: [
          [20, 51, '2024-06-29', '2024-06-29'],
          [21, 52, '2024-06-29', '2024-06-29'],
          [22, 53, '2024-06-29', '2024-07-01'],
          [23, 51, '2024-06-30', '2024-06-30'],
          [24, 54, '2024-06-30', '2024-07-02'],
          [25, 55, '2024-06-30', '2024-07-03'],
          [26, 56, '2024-06-30', '2024-07-01'],
          [27, 57, '2024-06-30', '2024-07-05'],
          [28, 58, '2024-06-30', '2024-07-04'],
          [29, 59, '2024-07-01', '2024-07-01'],
        ],
      },
    },
    {
      id: 'no-orders',
      name: 'No orders yet',
      why: 'The bakery has not taken any order, so there is no order date to report and the answer is empty.',
      rows: { delivery: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['order_date', 'immediate_percentage'],
      rows: [['2024-02-10', '33.33'], ['2024-02-11', '100.00'], ['2024-02-12', '0.00']],
    },
    'rounding-traps': {
      columns: ['order_date', 'immediate_percentage'],
      rows: [['2024-06-29', '66.67'], ['2024-06-30', '16.67'], ['2024-07-01', '100.00']],
    },
    'no-orders': {
      columns: ['order_date', 'immediate_percentage'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the order date that each output row describes.',
      why: 'The question asks for one percentage per day on which orders were placed.',
      how: 'The sample has orders on 2024-02-10, 2024-02-11 and 2024-02-12, so three rows come out.',
      alternatives: 'Selecting customer_pref_delivery_date would group by the wrong day entirely.',
      tradeoff: 'The grouping column must be the same one the question names as the reporting day.',
      when: 'Daily reports where each row is one calendar day of activity.',
    },
    {
      line: 2,
      what: 'Computes the percentage of that day’s orders that were immediate, rounded to two decimals.',
      why: 'Immediate orders divided by all orders of the day, times 100, is the share the question wants.',
      how: 'On 2024-02-10 only order 1 has matching dates, so 100.0 × 1 / 3 = 33.333… which rounds to 33.33.',
      alternatives: 'round(avg(case when … then 100.0 else 0 end), 2) averages 100s and 0s to the same value.',
      tradeoff: 'Writing 100.0 first makes the whole division decimal, so nothing is truncated.',
      when: 'Any share of rows meeting a condition inside each group.',
    },
    {
      line: 3,
      what: 'Reads every order in the delivery table.',
      why: 'Both immediate and scheduled orders count in the denominator, so none may be filtered out.',
      how: 'The sample reads all seven orders placed across the three days.',
      alternatives: 'A WHERE that keeps only immediate orders would lose the denominator and the 0% days.',
      tradeoff: 'Filtering inside the CASE keeps every row while still counting only the matches.',
      when: 'Ratios where the numerator is a subset of the denominator.',
    },
    {
      line: 4,
      what: 'Makes one group of orders for each order date.',
      why: 'The percentage is reported per order date, so the counts must be per date.',
      how: 'Orders 4 and 5 form the 2024-02-11 group, and both are immediate, giving 100.00.',
      alternatives: 'Grouping by customer_id too would split each day into per-customer shares.',
      tradeoff: 'Group by exactly the day; adding columns would change what one row means.',
      when: 'Daily, weekly or monthly breakdowns of a measure.',
    },
    {
      line: 5,
      what: 'Lists the days from earliest to latest and ends the statement.',
      why: 'The question asks for the rows in order of order date.',
      how: 'The sample prints 2024-02-10, then 2024-02-11, then 2024-02-12.',
      alternatives: 'order by 1 sorts by the first output column and gives the same order.',
      tradeoff: 'Dates are unique per group, so this single key already makes the order complete.',
      when: 'Time series that should read from oldest to newest.',
    },
  ],
  alternatives: [
    {
      name: 'Average of 100s and 0s',
      sql: `select order_date,
       round(avg(case when customer_pref_delivery_date = order_date then 100.0 else 0 end), 2) as immediate_percentage
from delivery
group by order_date
order by order_date;`,
      verdict: 'equivalent',
      explanation: 'Each order scores 100 if immediate and 0 otherwise; the average of those scores is the percentage directly.',
      readability: 'One aggregate instead of a sum and a count, once the 100/0 trick is understood.',
      performance: 'The same single pass over the rows of each group.',
      prefer: 'Either; the sum-over-count form spells out the numerator and denominator.',
    },
    {
      name: 'Filtering to immediate orders first',
      sql: `select order_date,
       round(100.0 * count(*) / count(*), 2) as immediate_percentage
from delivery
where customer_pref_delivery_date = order_date
group by order_date
order by order_date;`,
      verdict: 'differs',
      differsOn: ['sample', 'rounding-traps'],
      explanation: 'Once the WHERE removes scheduled orders, every remaining day looks like 100.00 and days with no immediate order vanish.',
      readability: 'Looks tidy, which hides that the denominator has been filtered away.',
      performance: 'Reads fewer rows after the filter, but answers a different question.',
      prefer: 'The reference: the denominator must include every order of the day.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select order_date,
       round(100 * sum(case when customer_pref_delivery_date = order_date then 1 else 0 end) / count(*), 2) as immediate_percentage
from delivery
group by order_date
order by order_date;`,
      errorPattern: null,
      differsOn: ['sample', 'rounding-traps'],
      what: 'No error, but 33.33 comes out as 33.00 and 66.67 as 66.00.',
      where: 'The division of the integer 100 × sum by the integer count(*).',
      why: 'sum of integers is bigint and count(*) is bigint; PostgreSQL divides two integers by dropping the fraction.',
      diagnose: 'Every percentage ends in .00 even where the fraction is clearly not whole.',
      fix: 'Write 100.0 or cast one side to numeric before dividing.',
      prevent: 'When dividing counts, always make one side numeric first.',
    },
    {
      name: 'Averaging a comparison, MySQL style',
      sql: `select order_date,
       round(avg(customer_pref_delivery_date = order_date) * 100, 2) as immediate_percentage
from delivery
group by order_date
order by order_date;`,
      errorPattern: 'function avg\\(boolean\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'avg(customer_pref_delivery_date = order_date) averages a true/false value.',
      why: 'MySQL treats a comparison as 1 or 0; PostgreSQL keeps it as a boolean, which cannot be averaged.',
      diagnose: 'The error says avg is not defined for boolean.',
      fix: 'Turn the comparison into a number with CASE WHEN … THEN 1 ELSE 0 END.',
      prevent: 'Convert conditions to numbers before any arithmetic aggregate.',
    },
    {
      name: 'Rounding a double precision value',
      sql: `select order_date,
       round(100 * avg(case when customer_pref_delivery_date = order_date then 1 else 0 end)::float, 2) as immediate_percentage
from delivery
group by order_date
order by order_date;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'round(… ::float, 2) passes a double precision value with a number of decimals.',
      why: 'PostgreSQL only has round(numeric, integer); there is no two-argument round for double precision.',
      diagnose: 'The error names round with a double precision argument.',
      fix: 'Keep the value numeric, or cast it with ::numeric before rounding.',
      prevent: 'Use numeric for percentages and money, and round only numeric values.',
    },
  ],
  experiments: [
    {
      name: 'One more scheduled order on the first day',
      hypothesis: 'Adding a non-immediate order on 2024-02-10 lowers that day from 33.33 to 25.00 and leaves other days alone.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into delivery (delivery_id, customer_id, order_date, customer_pref_delivery_date) values (8, 46, '2024-02-10', '2024-02-12')"],
      changesResult: true,
      why: 'The denominator for 2024-02-10 grows from 3 to 4 while the numerator stays 1.',
      conclusion: 'Each day’s share depends only on that day’s orders, because the counts are made per group.',
    },
    {
      name: 'Show the counts behind each percentage',
      hypothesis: 'Listing the immediate count and the total count per day explains every percentage.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select order_date,
       sum(case when customer_pref_delivery_date = order_date then 1 else 0 end) as immediate_orders,
       count(*) as all_orders
from delivery
group by order_date
order by order_date;`,
      changesResult: true,
      why: 'The output now shows 1 of 3, 2 of 2 and 0 of 2 instead of the rounded percentages.',
      conclusion: 'The percentage is just these two numbers divided and scaled by 100.',
    },
  ],
  teaching: {
    scenario: 'A bakery that delivers wants to know, for each day, how many of its orders asked for delivery on that very same day.',
    statement: 'For every order_date in delivery, return immediate_percentage: the percentage of that day’s orders whose preferred delivery date equals the order date, rounded to two decimals. Sort by order_date ascending.',
    objective: 'Compute a per-group percentage with CASE, SUM and COUNT, using decimal division and ROUND on a numeric value.',
    assumptions: ['An order is immediate when customer_pref_delivery_date equals order_date.', 'Each day’s percentage uses only orders placed on that day.'],
    intuition: 'Gather each day’s orders, give every immediate order a 1 and every scheduled order a 0, then divide the 1s by the number of orders and scale by 100.',
    construction: ['Read delivery.', 'Group by order_date.', 'Count immediate orders with SUM(CASE …).', 'Divide by COUNT(*) with 100.0 so the division is decimal.', 'Round to two decimals and sort by order_date.'],
    processing: 'FROM delivery → GROUP BY order_date → SUM(CASE …) and COUNT(*) per group → 100.0 × sum / count → ROUND → ORDER BY order_date.',
    complexity: 'One grouping pass over n orders plus sorting the d days: about O(n + d log d).',
    mistakes: ['Integer division that truncates 33.33 to 33.', 'Filtering to immediate orders in WHERE, which destroys the denominator.', 'Rounding a double precision value, which PostgreSQL rejects.'],
    hints: ['What is the denominator of the share: all orders of the day, or only the immediate ones?', 'What does 100 * 1 / 3 give when every part is an integer?'],
    edgeCases: ['A day where every order is immediate: 100.00.', 'A day with no immediate order: 0.00, still listed.', 'Repeating fractions such as 1/3 and 2/3.', 'No orders: empty.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) needs a numeric argument: cast double precision (or an average of floats) to numeric first.', 'PostgreSQL integer / integer truncates (5 / 2 = 2); MySQL returns a decimal. Multiply by 100.0 or cast before dividing.', 'MySQL can average a comparison directly; PostgreSQL needs CASE because a comparison is a boolean.'],
    practice: 'Add a column with the number of orders each day so the reader can see how many orders the percentage is based on.',
  },
};
