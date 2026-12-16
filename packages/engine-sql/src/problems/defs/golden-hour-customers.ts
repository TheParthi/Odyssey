import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select customer_id,
       count(*) as total_orders,
       round(100.0 * sum(case when order_timestamp::time between '11:00' and '14:00'
                                or order_timestamp::time between '18:00' and '21:00' then 1 else 0 end) / count(*)) as peak_hour_percentage,
       round(avg(order_rating), 2) as average_rating
from restaurant_orders
group by customer_id
having count(*) >= 3
   and 100 * sum(case when order_timestamp::time between '11:00' and '14:00'
                        or order_timestamp::time between '18:00' and '21:00' then 1 else 0 end) >= 60 * count(*)
   and 2 * count(order_rating) >= count(*)
   and avg(order_rating) >= 4.0
order by average_rating desc, customer_id desc;`;

export const goldenHourCustomers: SqlProblemDef = {
  id: 'golden-hour-customers',
  title: 'Loyal lunch-and-dinner customers',
  catalogueIds: ['lc3705'],
  interpreted: false,
  area: 10,
  concepts: ['several HAVING conditions on one group', 'CASE inside SUM to count matching rows', 'time-of-day ranges with ::time and BETWEEN', 'COUNT(column) skips NULL ratings', 'integer versus decimal division'],
  tables: [
    {
      name: 'restaurant_orders',
      meaning: 'Every order placed with a neighbourhood biryani kitchen, with the rating the customer left afterwards, if any.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number, unique per order.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer who placed the order.' },
        { name: 'order_timestamp', type: 'timestamp', meaning: 'Date and time the order was placed.' },
        { name: 'order_amount', type: 'numeric(8,2)', meaning: 'Bill total in rupees.' },
        { name: 'payment_method', type: 'text', meaning: "How the bill was paid: 'card', 'cash' or 'upi'." },
        { name: 'order_rating', type: 'integer', nullable: true, meaning: 'Stars from 1 to 5 the customer gave the order, or NULL if they never rated it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customers 101, 102 and 107 pass all four rules; 103 rates too low, 104 orders mostly off-peak, 105 has only two orders and 106 rated just one of four orders.',
      rows: {
        restaurant_orders: [
          [1, 101, '2025-03-01 12:10:00', 420.0, 'upi', 5],
          [2, 101, '2025-03-03 19:45:00', 380.5, 'card', 4],
          [3, 101, '2025-03-06 13:20:00', 510.0, 'upi', 5],
          [4, 101, '2025-03-09 16:30:00', 260.0, 'cash', null],
          [5, 101, '2025-03-12 20:05:00', 445.0, 'upi', 4],
          [6, 102, '2025-03-02 11:40:00', 300.0, 'card', 5],
          [7, 102, '2025-03-05 18:15:00', 615.0, 'card', 5],
          [8, 102, '2025-03-08 22:10:00', 199.0, 'upi', null],
          [9, 102, '2025-03-11 12:55:00', 350.0, 'upi', null],
          [10, 103, '2025-03-01 12:00:00', 275.0, 'cash', 3],
          [11, 103, '2025-03-04 19:00:00', 330.0, 'cash', 4],
          [12, 103, '2025-03-07 13:30:00', 290.0, 'upi', 4],
          [13, 104, '2025-03-02 09:15:00', 150.0, 'upi', 5],
          [14, 104, '2025-03-04 16:00:00', 180.0, 'upi', 5],
          [15, 104, '2025-03-06 23:10:00', 220.0, 'card', 5],
          [16, 104, '2025-03-08 12:30:00', 240.0, 'card', 5],
          [17, 104, '2025-03-10 20:20:00', 260.0, 'card', 5],
          [18, 105, '2025-03-03 12:45:00', 410.0, 'upi', 5],
          [19, 105, '2025-03-09 19:30:00', 395.0, 'upi', 5],
          [20, 106, '2025-03-01 13:05:00', 330.0, 'card', 5],
          [21, 106, '2025-03-05 18:40:00', 345.0, 'card', null],
          [22, 106, '2025-03-08 12:15:00', 300.0, 'cash', null],
          [23, 106, '2025-03-12 20:50:00', 370.0, 'cash', null],
          [24, 107, '2025-03-02 11:25:00', 280.0, 'upi', 4],
          [25, 107, '2025-03-04 15:10:00', 230.0, 'upi', 5],
          [26, 107, '2025-03-07 18:35:00', 410.0, 'card', 4],
          [27, 107, '2025-03-10 08:50:00', 120.0, 'cash', 4],
          [28, 107, '2025-03-13 13:45:00', 365.0, 'upi', 5],
        ],
      },
    },
    {
      id: 'exact-boundaries',
      name: 'Exactly 60%, exactly half rated, exactly 4.0',
      why: 'Customer 201 is peak on exactly 3 of 5 orders (one at 11:00:00 sharp) with an average of exactly 4.00; 202 rated exactly half its orders; 205 also averages 4.00, so the three tie and customer id breaks the tie downward. Customer 203 just misses with orders at 10:59:59, 14:20 and 21:30.',
      rows: {
        restaurant_orders: [
          [31, 201, '2025-04-01 11:00:00', 300.0, 'upi', 4],
          [32, 201, '2025-04-02 18:00:00', 320.0, 'upi', 4],
          [33, 201, '2025-04-03 12:30:00', 310.0, 'card', 4],
          [34, 201, '2025-04-04 16:45:00', 150.0, 'cash', 4],
          [35, 201, '2025-04-05 22:15:00', 180.0, 'cash', 4],
          [36, 202, '2025-04-01 13:10:00', 400.0, 'card', 4],
          [37, 202, '2025-04-03 19:20:00', 420.0, 'card', null],
          [38, 202, '2025-04-06 12:40:00', 390.0, 'upi', 4],
          [39, 202, '2025-04-08 20:30:00', 410.0, 'upi', null],
          [40, 203, '2025-04-02 10:59:59', 250.0, 'upi', 5],
          [41, 203, '2025-04-04 21:30:00', 260.0, 'upi', 5],
          [42, 203, '2025-04-06 14:20:00', 270.0, 'card', 5],
          [43, 203, '2025-04-08 12:00:00', 280.0, 'card', 5],
          [44, 203, '2025-04-10 19:00:00', 290.0, 'cash', 5],
          [45, 204, '2025-04-01 12:20:00', 330.0, 'upi', 3],
          [46, 204, '2025-04-03 19:50:00', 340.0, 'upi', 4],
          [47, 204, '2025-04-05 17:00:00', 350.0, 'upi', 4],
          [48, 205, '2025-04-02 11:30:00', 360.0, 'card', 4],
          [49, 205, '2025-04-04 18:30:00', 370.0, 'card', 3],
          [50, 205, '2025-04-07 13:00:00', 380.0, 'card', 5],
        ],
      },
    },
    {
      id: 'no-golden-customers',
      name: 'Nobody qualifies',
      why: 'One customer has only two orders, another rates everything 3 stars and a third never rates anything, so no customer passes every rule and the answer is empty.',
      rows: {
        restaurant_orders: [
          [61, 301, '2025-05-01 12:00:00', 300.0, 'upi', 5],
          [62, 301, '2025-05-02 19:00:00', 310.0, 'upi', 5],
          [63, 302, '2025-05-01 12:30:00', 280.0, 'card', 3],
          [64, 302, '2025-05-03 18:45:00', 290.0, 'card', 3],
          [65, 302, '2025-05-05 13:15:00', 300.0, 'card', 3],
          [66, 303, '2025-05-02 12:10:00', 200.0, 'cash', null],
          [67, 303, '2025-05-04 19:10:00', 210.0, 'cash', null],
          [68, 303, '2025-05-06 20:10:00', 220.0, 'cash', null],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'total_orders', 'peak_hour_percentage', 'average_rating'],
      rows: [[102, 4, '75', '5.00'], [101, 5, '80', '4.50'], [107, 5, '60', '4.40']],
    },
    'exact-boundaries': {
      columns: ['customer_id', 'total_orders', 'peak_hour_percentage', 'average_rating'],
      rows: [[205, 3, '100', '4.00'], [202, 4, '100', '4.00'], [201, 5, '60', '4.00']],
    },
    'no-golden-customers': {
      columns: ['customer_id', 'total_orders', 'peak_hour_percentage', 'average_rating'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the customer number for each qualifying customer.',
      why: 'The answer has exactly one row per golden-hour customer, identified by customer_id.',
      how: 'In the sample the groups are customers 101 to 107; only three of them survive HAVING.',
      alternatives: 'Joining a customers table for names would add a column the question did not ask for.',
      tradeoff: 'Selecting only the grouped column keeps the GROUP BY valid and the output small.',
      when: 'Any per-customer report built from one table of events.',
    },
    {
      line: 2,
      what: 'Counts every order the customer placed, rated or not.',
      why: 'total_orders is the size of the group and also the base for the 60% and half-rated rules.',
      how: 'Customer 101 has orders 1 to 5, so count(*) is 5 even though order 4 has a NULL rating.',
      alternatives: 'count(order_id) gives the same value because order_id is never NULL.',
      tradeoff: 'count(*) states the intent (rows) and never depends on a column being filled.',
      when: 'Whenever you need how many rows fell into each group.',
    },
    {
      line: 3,
      what: 'Starts the peak-hour share: 1 for an order in the lunch window, summed and scaled to a percentage.',
      why: 'The output needs the percentage of orders placed in peak hours, rounded to a whole number.',
      how: 'Casting to time drops the date, so 2025-03-01 12:10:00 becomes 12:10, which is between 11:00 and 14:00.',
      alternatives: 'count(*) filter (where …) counts the matching rows without a CASE expression.',
      tradeoff: 'SUM(CASE …) works in every database; FILTER is shorter but PostgreSQL-specific among the big two.',
      when: 'Counting how many rows of a group meet a condition next to the total.',
    },
    {
      line: 4,
      what: 'Adds the dinner window and divides the peak count by all orders.',
      why: 'An order counts as peak in either window, and 100.0 makes the division decimal, not integer.',
      how: 'Customer 101 has 4 peak orders of 5: 100.0 * 4 / 5 = 80, so peak_hour_percentage is 80.',
      alternatives: 'extract(hour from order_timestamp) in (11, 12, 13, 18, 19, 20) is close but treats 14:00 and 21:00 differently.',
      tradeoff: 'Comparing ::time values keeps the minutes, so boundary times are handled exactly.',
      when: 'Any time-of-day bucket that ignores the calendar date.',
    },
    {
      line: 5,
      what: 'Averages the stars of rated orders and rounds to two decimals.',
      why: 'average_rating is the mean of the ratings the customer actually gave; unrated orders must not count as 0.',
      how: 'AVG skips NULL, so customer 101 averages 5, 4, 5 and 4 to 4.50, ignoring order 4.',
      alternatives: 'sum(order_rating)::numeric / count(order_rating) spells out the same mean.',
      tradeoff: 'AVG is shorter and already returns numeric for integer input in PostgreSQL.',
      when: 'Averages over a column where missing values mean “no answer”.',
    },
    {
      line: 6,
      what: 'Reads the one table of restaurant orders.',
      why: 'Every rule is about a customer’s own orders, so no other table is needed.',
      how: 'The sample has 28 orders from seven customers.',
      alternatives: 'A customers table could be joined to show names, which this question does not ask for.',
      tradeoff: 'A single-table scan is the cheapest possible plan here.',
      when: 'Reports built entirely from one event log.',
    },
    {
      line: 7,
      what: 'Makes one group per customer.',
      why: 'All four rules and all output columns are per customer.',
      how: 'The five rows of customer 101 form one group, the four rows of 102 another, and so on.',
      alternatives: 'Grouping by customer_id and payment_method would split a customer into several groups, which is wrong.',
      tradeoff: 'Group by exactly the level the question reports on.',
      when: 'Before any per-customer aggregate or HAVING filter.',
    },
    {
      line: 8,
      what: 'Keeps only customers with at least three orders.',
      why: 'A golden-hour customer needs a real history; two orders are not enough.',
      how: 'Customer 105 has 2 orders, so the group is discarded here.',
      alternatives: 'A WHERE clause cannot do this because WHERE runs before groups exist.',
      tradeoff: 'HAVING filters whole groups after aggregation, which is what is needed here.',
      when: 'Minimum-activity rules on grouped data.',
    },
    {
      line: 9,
      what: 'Starts the 60% peak rule by counting lunch-window orders again.',
      why: 'HAVING cannot refer to the SELECT alias in PostgreSQL, so the expression is repeated.',
      how: 'Customer 104 has only orders 16 and 17 in a peak window, 2 of 5.',
      alternatives: 'Comparing the rounded percentage instead could let 59.6% round up to 60 and pass.',
      tradeoff: 'Repeating the CASE is verbose but compares the exact, unrounded share.',
      when: 'Whenever a HAVING rule uses the same expression as an output column.',
    },
    {
      line: 10,
      what: 'Adds the dinner window and requires 100 × peak ≥ 60 × total.',
      why: 'Multiplying both sides avoids division entirely, so integer truncation cannot creep in.',
      how: 'Customer 104: 100 × 2 = 200 is less than 60 × 5 = 300, so it fails; customer 107: 300 ≥ 300 passes.',
      alternatives: 'sum(…)::numeric / count(*) >= 0.6 is equivalent but needs the cast.',
      tradeoff: 'Cross-multiplying is exact and cast-free, at the cost of reading slightly less like the rule.',
      when: 'Ratio thresholds where you want to avoid integer division.',
    },
    {
      line: 11,
      what: 'Requires at least half of the customer’s orders to carry a rating.',
      why: 'COUNT of a column skips NULL, so it counts only rated orders; doubling it compares to half the total.',
      how: 'Customer 106 rated 1 of 4 orders: 2 × 1 = 2 is less than 4, so it fails. Customer 102 rated 2 of 4 and passes.',
      alternatives: 'count(order_rating)::numeric / count(*) >= 0.5 says the same with a division.',
      tradeoff: 'Doubling keeps everything in integers and makes “exactly half” pass cleanly.',
      when: 'Coverage rules such as “answered at least half the questions”.',
    },
    {
      line: 12,
      what: 'Requires an average rating of at least 4.0.',
      why: 'The last rule: the ratings the customer did give must be good on average.',
      how: 'Customer 103 averages (3 + 4 + 4) / 3 = 3.67 and is dropped; 107 averages 4.40 and stays.',
      alternatives: 'round(avg(order_rating), 2) >= 4 would also let 3.996 through after rounding.',
      tradeoff: 'Comparing the raw average is the strict reading of “at least 4.0”.',
      when: 'Quality thresholds on aggregated scores.',
    },
    {
      line: 13,
      what: 'Lists the best-rated customers first, breaking ties by the larger customer id.',
      why: 'The question asks for average rating descending, then customer id descending.',
      how: 'Sample order: 102 (5.00), 101 (4.50), 107 (4.40). In the boundary case 205, 202, 201 all tie at 4.00.',
      alternatives: 'Ordering by the unrounded avg(order_rating) gives the same order when no two averages round together.',
      tradeoff: 'Ordering by the output alias sorts by what the reader sees.',
      when: 'Ranked reports with an explicit tie-breaker.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER instead of SUM(CASE …)',
      sql: `select customer_id,
       count(*) as total_orders,
       round(100.0 * count(*) filter (where order_timestamp::time between '11:00' and '14:00'
                                         or order_timestamp::time between '18:00' and '21:00') / count(*)) as peak_hour_percentage,
       round(avg(order_rating), 2) as average_rating
from restaurant_orders
group by customer_id
having count(*) >= 3
   and count(*) filter (where order_timestamp::time between '11:00' and '14:00'
                           or order_timestamp::time between '18:00' and '21:00') >= 0.6 * count(*)
   and count(order_rating) >= 0.5 * count(*)
   and avg(order_rating) >= 4.0
order by average_rating desc, customer_id desc;`,
      verdict: 'equivalent',
      explanation: 'count(*) filter (where …) counts the peak orders directly; 0.6 * count(*) is numeric, so the comparison is exact.',
      readability: 'Reads closer to English: “count the orders where the time is in a peak window”.',
      performance: 'The same single grouping pass.',
      prefer: 'This in PostgreSQL-only code; SUM(CASE …) when the query must also run on MySQL.',
    },
    {
      name: 'Whole hours instead of exact times',
      sql: `select customer_id,
       count(*) as total_orders,
       round(100.0 * sum(case when extract(hour from order_timestamp) between 11 and 14
                                or extract(hour from order_timestamp) between 18 and 21 then 1 else 0 end) / count(*)) as peak_hour_percentage,
       round(avg(order_rating), 2) as average_rating
from restaurant_orders
group by customer_id
having count(*) >= 3
   and 100 * sum(case when extract(hour from order_timestamp) between 11 and 14
                        or extract(hour from order_timestamp) between 18 and 21 then 1 else 0 end) >= 60 * count(*)
   and 2 * count(order_rating) >= count(*)
   and avg(order_rating) >= 4.0
order by average_rating desc, customer_id desc;`,
      verdict: 'differs',
      differsOn: ['exact-boundaries'],
      explanation: 'The hour of 14:20 is 14, so this version counts it as lunch. Customer 203 then reaches 3 of 5 peak orders and wrongly qualifies.',
      readability: 'Looks simpler, which is why it is tempting.',
      performance: 'Identical.',
      prefer: 'The reference: the windows end at 14:00 and 21:00, not at the end of those hours.',
    },
  ],
  debugging: [
    {
      name: 'Integer division of the peak share',
      sql: `select customer_id,
       count(*) as total_orders,
       round(100.0 * sum(case when order_timestamp::time between '11:00' and '14:00'
                                or order_timestamp::time between '18:00' and '21:00' then 1 else 0 end) / count(*)) as peak_hour_percentage,
       round(avg(order_rating), 2) as average_rating
from restaurant_orders
group by customer_id
having count(*) >= 3
   and sum(case when order_timestamp::time between '11:00' and '14:00'
                  or order_timestamp::time between '18:00' and '21:00' then 1 else 0 end) / count(*) >= 0.6
   and 2 * count(order_rating) >= count(*)
   and avg(order_rating) >= 4.0
order by average_rating desc, customer_id desc;`,
      errorPattern: null,
      differsOn: ['sample', 'exact-boundaries'],
      what: 'No error, but every customer below 100% peak disappears.',
      where: 'The HAVING line `sum(…) / count(*) >= 0.6`.',
      why: 'Both sides of the division are integers, so 4 / 5 is 0 in PostgreSQL and only 5 / 5 = 1 passes.',
      diagnose: 'Only customers whose every order is in a peak window remain.',
      fix: 'Multiply by 100 (or 1.0) before dividing, or cross-multiply as the reference does.',
      prevent: 'Never divide two counts without making one of them numeric first.',
    },
    {
      name: 'MySQL HOUR() function',
      sql: `select customer_id, count(*) as total_orders
from restaurant_orders
group by customer_id
having sum(case when hour(order_timestamp) between 11 and 13 then 1 else 0 end) >= 1;`,
      errorPattern: 'function hour\\(timestamp without time zone\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`hour(order_timestamp)`.',
      why: 'HOUR() is a MySQL function; PostgreSQL has no function of that name.',
      diagnose: 'The error names the missing function and the argument type it was given.',
      fix: 'Use extract(hour from order_timestamp), or better compare order_timestamp::time to time literals.',
      prevent: 'Translate MySQL date helpers (HOUR, TIME, DATE_FORMAT) to EXTRACT, ::time and to_char.',
    },
  ],
  experiments: [
    {
      name: 'Customer 107 orders an afternoon snack',
      hypothesis: 'One more off-peak order drops customer 107 from 60% to 50% peak, below the threshold.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into restaurant_orders (order_id, customer_id, order_timestamp, order_amount, payment_method, order_rating) values (29, 107, '2025-03-15 16:00:00', 90.00, 'upi', 5)"],
      why: 'Customer 107 now has 3 peak orders of 6, which is 50%, so the 60% rule fails even though the rating rises.',
      conclusion: 'The rules are checked together: improving one measure can still lose the customer on another.',
      changesResult: true,
    },
    {
      name: 'Compare the rounded average instead of the raw one',
      hypothesis: 'Using round(avg(order_rating), 2) >= 4.0 in HAVING changes nothing on the sample.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select customer_id,
       count(*) as total_orders,
       round(100.0 * sum(case when order_timestamp::time between '11:00' and '14:00'
                                or order_timestamp::time between '18:00' and '21:00' then 1 else 0 end) / count(*)) as peak_hour_percentage,
       round(avg(order_rating), 2) as average_rating
from restaurant_orders
group by customer_id
having count(*) >= 3
   and 100 * sum(case when order_timestamp::time between '11:00' and '14:00'
                        or order_timestamp::time between '18:00' and '21:00' then 1 else 0 end) >= 60 * count(*)
   and 2 * count(order_rating) >= count(*)
   and round(avg(order_rating), 2) >= 4.0
order by average_rating desc, customer_id desc;`,
      why: 'No sample average sits just below 4.0 (the closest failing one is 3.67), so rounding never pushes anyone over.',
      conclusion: 'The two forms only differ on averages like 3.996; the raw comparison is the strict reading.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A biryani kitchen wants to reward regulars who order at lunch and dinner time and who leave good ratings, so it can offer them a priority slot during the rush.',
    statement: 'Return customer_id, total_orders, peak_hour_percentage (share of orders placed between 11:00 and 14:00 or between 18:00 and 21:00, as a whole-number percentage) and average_rating (rounded to 2 decimals) for every customer with at least 3 orders, at least 60% of them in peak hours, at least half of them rated, and an average rating of at least 4.0. Order by average_rating descending, then customer_id descending.',
    objective: 'Combine several group-level rules in one HAVING clause, using CASE inside SUM and COUNT of a nullable column.',
    assumptions: ['A peak window includes both of its end times (BETWEEN is inclusive).', 'Unrated orders have order_rating NULL and are left out of the average.', 'In this data every qualifying percentage is a whole number, so rounding it to 0 or 2 decimals gives the same value.'],
    intuition: 'Group the orders by customer, then measure four things per group — how many orders, how many in peak hours, how many rated, and the average stars — and keep the groups where all four pass.',
    construction: ['Group restaurant_orders by customer_id.', 'Count peak orders with SUM(CASE WHEN time in a window THEN 1 ELSE 0 END).', 'Count rated orders with COUNT(order_rating).', 'Put all four rules in HAVING without integer division.', 'Select the totals, the rounded percentage and the rounded average, and order by rating then id, both descending.'],
    processing: 'FROM restaurant_orders → GROUP BY customer_id → HAVING (four rules) → SELECT totals, percentage, average → ORDER BY average_rating DESC, customer_id DESC.',
    complexity: 'One scan and one hash grouping over the orders: about O(n) for n orders, plus sorting the few qualifying customers.',
    mistakes: ['Dividing two integer counts, which truncates 4/5 to 0.', 'Treating unrated orders as 0 stars, which drags the average down.', 'Using the hour alone, which counts 14:20 as lunch.', 'Putting the rules in WHERE, which runs before groups exist.'],
    hints: ['What does COUNT(order_rating) count when some ratings are NULL?', 'How do you count only the orders in a time window inside a group?', 'What is 3 / 5 in PostgreSQL integer arithmetic?'],
    edgeCases: ['Exactly 60% peak passes.', 'Exactly half the orders rated passes.', 'An average of exactly 4.00 passes.', 'An order at 10:59:59 or 21:30 is off-peak.', 'Customers with fewer than 3 orders never qualify.', 'Nobody qualifies: empty result.'],
    postgresNotes: ['MySQL’s HOUR() and TIME() do not exist in PostgreSQL; use extract(hour from …) or a ::time cast.', 'PostgreSQL integer / integer truncates (4 / 5 = 0); MySQL returns 0.8. Multiply by 100.0 or cast first.', 'PostgreSQL ROUND(x, n) needs a numeric argument; AVG of an integer column is already numeric, but an average of floats must be cast.'],
    practice: 'Also return each golden-hour customer’s total spend in peak hours, rounded to two decimals.',
  },
};
