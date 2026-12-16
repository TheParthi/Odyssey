import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select customer_id
from customer_transactions
group by customer_id
having sum(case when transaction_type = 'purchase' then 1 else 0 end) >= 3
   and max(transaction_date) - min(transaction_date) >= 30
   and avg(case when transaction_type = 'refund' then 1.0 else 0 end) < 0.2
order by customer_id;`;

export const loyalCustomerTransactions: SqlProblemDef = {
  id: 'loyal-customer-transactions',
  title: 'Loyal customers by purchases, tenure and refunds',
  catalogueIds: ['lc3657'],
  interpreted: false,
  area: 9,
  concepts: ['conditional counts with CASE inside SUM', 'date subtraction gives days', 'a refund rate as the average of 1s and 0s', 'integer vs numeric division', 'several group conditions in HAVING'],
  tables: [
    {
      name: 'customer_transactions',
      meaning: 'Purchases and refunds recorded by an online homeware shop.',
      columns: [
        { name: 'transaction_id', type: 'integer', primaryKey: true, meaning: 'Transaction number.' },
        { name: 'customer_id', type: 'integer', meaning: 'The customer who made the transaction.' },
        { name: 'transaction_date', type: 'date', meaning: 'Day of the transaction.' },
        { name: 'amount', type: 'numeric(10,2)', meaning: 'Value of the transaction in rupees.' },
        { name: 'transaction_type', type: 'text', meaning: "'purchase' or 'refund'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customer 101 buys three times over 36 days and 103 has one refund in six transactions (under 20%); 102’s one refund in five is exactly 20%, 104 buys within 20 days and 105 makes only two purchases.',
      rows: {
        customer_transactions: [
          [1, 101, '2025-01-05', 1299, 'purchase'],
          [2, 101, '2025-01-20', 450, 'purchase'],
          [3, 101, '2025-02-10', 899.5, 'purchase'],
          [4, 102, '2025-01-02', 2100, 'purchase'],
          [5, 102, '2025-01-15', 640, 'purchase'],
          [6, 102, '2025-02-01', 640, 'refund'],
          [7, 102, '2025-02-20', 375, 'purchase'],
          [8, 102, '2025-03-03', 990, 'purchase'],
          [9, 103, '2025-01-10', 520, 'purchase'],
          [10, 103, '2025-01-18', 780, 'purchase'],
          [11, 103, '2025-01-25', 780, 'refund'],
          [12, 103, '2025-02-03', 310, 'purchase'],
          [13, 103, '2025-02-14', 1450, 'purchase'],
          [14, 103, '2025-02-24', 260, 'purchase'],
          [15, 104, '2025-03-01', 499, 'purchase'],
          [16, 104, '2025-03-09', 899, 'purchase'],
          [17, 104, '2025-03-21', 1199, 'purchase'],
          [18, 105, '2025-01-04', 3500, 'purchase'],
          [19, 105, '2025-04-11', 2800, 'purchase'],
        ],
      },
    },
    {
      id: 'edges',
      name: 'Exactly 30 days, a leap February, a late refund and 25% refunds',
      why: 'Customer 201 spans exactly 30 days (31 Jan to 2 Mar 2025); 202 spans only 29 across leap-year February; 203’s span reaches 30 days only through a late refund; 204 has 1 refund in 4 transactions, which integer division would hide.',
      rows: {
        customer_transactions: [
          [31, 201, '2025-01-31', 650, 'purchase'],
          [32, 201, '2025-02-14', 720, 'purchase'],
          [33, 201, '2025-03-02', 410, 'purchase'],
          [34, 202, '2024-01-31', 980, 'purchase'],
          [35, 202, '2024-02-10', 330, 'purchase'],
          [36, 202, '2024-02-29', 545, 'purchase'],
          [37, 203, '2025-05-01', 220, 'purchase'],
          [38, 203, '2025-05-03', 180, 'purchase'],
          [39, 203, '2025-05-05', 640, 'purchase'],
          [40, 203, '2025-05-08', 300, 'purchase'],
          [41, 203, '2025-05-10', 150, 'purchase'],
          [42, 203, '2025-06-09', 640, 'refund'],
          [43, 204, '2025-07-01', 1100, 'purchase'],
          [44, 204, '2025-07-15', 860, 'purchase'],
          [45, 204, '2025-07-20', 860, 'refund'],
          [46, 204, '2025-08-12', 430, 'purchase'],
        ],
      },
    },
    {
      id: 'no-loyal',
      name: 'Nobody is loyal yet',
      why: 'One customer has too many refunds and the other only two purchases, so no customer qualifies and the answer is empty.',
      rows: {
        customer_transactions: [
          [51, 301, '2025-09-01', 700, 'purchase'],
          [52, 301, '2025-09-05', 700, 'refund'],
          [53, 301, '2025-09-20', 450, 'purchase'],
          [54, 301, '2025-10-15', 450, 'refund'],
          [55, 301, '2025-10-20', 900, 'purchase'],
          [56, 302, '2025-09-02', 1200, 'purchase'],
          [57, 302, '2025-11-30', 800, 'purchase'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id'],
      rows: [[101], [103]],
    },
    edges: {
      columns: ['customer_id'],
      rows: [[201], [203]],
    },
    'no-loyal': {
      columns: ['customer_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the customer number only.',
      why: 'The question asks for the list of loyal customers, nothing else.',
      how: 'Customers 101 and 103 come out of the sample.',
      alternatives: 'Adding the counts as extra columns helps when checking, but changes the answer’s shape.',
      tradeoff: 'Returning exactly the asked column keeps the result comparable.',
      when: 'Membership questions: “which customers …?”.',
    },
    {
      line: 2,
      what: 'Reads every purchase and refund.',
      why: 'Loyalty is judged on a customer’s complete history of both kinds.',
      how: 'Nineteen transactions for five customers in the sample.',
      alternatives: 'Filtering to purchases in WHERE would lose the refunds needed for the rate.',
      tradeoff: 'Keeping all rows and counting conditionally serves every rule at once.',
      when: 'Several conditions over different kinds of rows of one table.',
    },
    {
      line: 3,
      what: 'Makes one group per customer.',
      why: 'Each loyalty rule is a fact about one customer’s transactions.',
      how: 'Customer 103’s six transactions form one group.',
      alternatives: 'There is nothing else to group by: the customer is the unit.',
      tradeoff: 'The narrowest grouping gives exactly one row per candidate.',
      when: 'Summaries with one row per customer.',
    },
    {
      line: 4,
      what: 'Requires at least three purchases.',
      why: 'One or two purchases are not yet a habit.',
      how: 'Customer 105 has 2 purchases and fails; 101 has exactly 3 and passes.',
      alternatives: "count(*) filter (where transaction_type = 'purchase') >= 3 is the same count.",
      tradeoff: 'SUM of CASE works in every database; FILTER is shorter in PostgreSQL.',
      when: 'Counting only some kinds of rows within a group.',
    },
    {
      line: 5,
      what: 'Requires at least 30 days between the first and last transaction.',
      why: 'A loyal customer keeps coming back over time, not in one burst.',
      how: 'Customer 104 runs from 1 to 21 March, 20 days, and fails; 101 runs 5 January to 10 February, 36 days.',
      alternatives: "max(…) >= min(…) + interval '30 days' compares timestamps instead of a day count.",
      tradeoff: 'Subtracting two dates gives a plain integer, which is easy to compare.',
      when: 'Tenure or span rules on dated events.',
    },
    {
      line: 6,
      what: 'Requires refunds to be under 20% of all the customer’s transactions.',
      why: 'Frequent returns suggest dissatisfaction, not loyalty.',
      how: 'Customer 103: 1 refund in 6 = 0.17, which passes; 102: 1 in 5 = 0.20, which is not under 0.2.',
      alternatives: "5 * sum(refund flag) < count(*) avoids division altogether.",
      tradeoff: 'The 1.0 makes the average numeric, so no integer division can creep in.',
      when: 'Rate thresholds per group.',
    },
    {
      line: 7,
      what: 'Lists the loyal customers by number and ends the statement.',
      why: 'The question asks for ascending customer numbers.',
      how: 'Customer 101 is listed before customer 103.',
      alternatives: 'Ordering by tenure would answer a different question.',
      tradeoff: 'Key order is deterministic and easy to check.',
      when: 'Plain lists of identifiers.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER and no division',
      sql: `select customer_id
from customer_transactions
group by customer_id
having count(*) filter (where transaction_type = 'purchase') >= 3
   and max(transaction_date) - min(transaction_date) >= 30
   and 5 * count(*) filter (where transaction_type = 'refund') < count(*)
order by customer_id;`,
      verdict: 'equivalent',
      explanation: 'refunds / total < 0.2 is the same as 5 × refunds < total, which needs no division at all.',
      readability: 'Shorter conditions, but the 5 needs a comment to be understood.',
      performance: 'Identical.',
      prefer: 'Either; the rate form reads closer to the rule.',
    },
    {
      name: 'Span measured on purchases only',
      sql: `select customer_id
from customer_transactions
group by customer_id
having sum(case when transaction_type = 'purchase' then 1 else 0 end) >= 3
   and max(transaction_date) filter (where transaction_type = 'purchase')
       - min(transaction_date) filter (where transaction_type = 'purchase') >= 30
   and avg(case when transaction_type = 'refund' then 1.0 else 0 end) < 0.2
order by customer_id;`,
      verdict: 'differs',
      differsOn: ['edges'],
      explanation: 'Customer 203’s purchases span only 9 days; it is the late refund that stretches the history to 39 days.',
      readability: 'Longer.',
      performance: 'Identical.',
      prefer: 'The reference: the rule speaks of the first and last transaction, of any kind.',
    },
  ],
  debugging: [
    {
      name: 'Integer refund rate',
      sql: REFERENCE.replace("avg(case when transaction_type = 'refund' then 1.0 else 0 end) < 0.2", "sum(case when transaction_type = 'refund' then 1 else 0 end) / count(*) < 0.2"),
      errorPattern: null,
      differsOn: ['sample', 'edges', 'no-loyal'],
      what: 'No error, but customers 102, 204 and 301 appear although their refunds are 20%, 25% and 40%.',
      where: '`sum(…) / count(*)`.',
      why: 'Both are integers, so 1 / 5, 1 / 4 and even 2 / 5 are 0 in PostgreSQL, and 0 is always under 0.2.',
      diagnose: 'Print the rate: it is 0 for everyone who is not refunding everything.',
      fix: 'Average a 1.0/0 flag, or cast the sum to numeric before dividing.',
      prevent: 'Never compare an integer division with a fraction.',
    },
    {
      name: 'MySQL DATEDIFF',
      sql: `select customer_id
from customer_transactions
group by customer_id
having count(*) >= 3
   and datediff(max(transaction_date), min(transaction_date)) >= 30;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`datediff(max(…), min(…))`.',
      why: 'DATEDIFF is MySQL’s; PostgreSQL subtracts dates directly.',
      diagnose: 'The error names datediff with two date arguments.',
      fix: 'Write `max(transaction_date) - min(transaction_date)`.',
      prevent: 'Remember that date - date is a day count in PostgreSQL.',
    },
    {
      name: 'At most 20% instead of under 20%',
      sql: REFERENCE.replace("then 1.0 else 0 end) < 0.2", "then 1.0 else 0 end) <= 0.2"),
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but customer 102 appears with exactly one refund in five transactions.',
      where: 'The refund-rate comparison.',
      why: '1 / 5 is exactly 0.2, which is not less than 20%, but <= lets it through.',
      diagnose: 'Look for customers whose refund rate equals the threshold exactly.',
      fix: 'Use < 0.2: the rule says refunds must be under 20%.',
      prevent: 'Translate “under” and “less than” as <, and test a value exactly on the edge.',
    },
  ],
  experiments: [
    {
      name: 'Customer 101 returns an order',
      hypothesis: 'One refund makes 101’s refunds 1 in 4 = 25%, so 101 is no longer loyal.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into customer_transactions (transaction_id, customer_id, transaction_date, amount, transaction_type) values (60, 101, '2025-02-12', 450, 'refund')"],
      changesResult: true,
      why: 'The refund rate rises from 0 to 0.25, which is not under 0.2.',
      conclusion: 'One refund weighs heavily when a customer has few transactions.',
    },
    {
      name: 'More than 29 days instead of at least 30',
      hypothesis: 'Because date subtraction gives whole days, > 29 and >= 30 accept exactly the same customers.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace('>= 30', '> 29'),
      changesResult: false,
      why: 'Day counts are integers, so there is nothing between 29 and 30.',
      conclusion: 'With integer day counts both spellings are the same rule; >= 30 matches the wording.',
    },
  ],
  teaching: {
    scenario: 'An online homeware shop wants to reward loyal customers: people who buy repeatedly, over a period of time, and rarely send things back.',
    statement: 'A customer is loyal when they have made at least 3 purchases, at least 30 days separate their first and last transaction (of any type), and refunds make up less than 20% of all their transactions. Return the customer_id of every loyal customer in ascending order.',
    objective: 'Express three different rules about one customer’s rows in a single HAVING, with conditional counts, a date difference and a numeric rate.',
    assumptions: ["transaction_type is always 'purchase' or 'refund'.", 'The 30-day span uses every transaction, refunds included.', 'Exactly 20% refunds is not “less than 20%”.'],
    intuition: 'Group by customer and ask three questions of each group: how many purchases, how many days from first to last, and what share are refunds.',
    construction: ['Group the transactions by customer.', 'Count purchases with SUM(CASE …) and require at least 3.', 'Subtract min from max date and require at least 30.', 'Average a 1.0/0 refund flag and require it under 0.2.'],
    processing: 'FROM customer_transactions → GROUP BY customer_id → HAVING (purchases, span, refund rate) → SELECT customer_id → ORDER BY.',
    complexity: 'One grouping pass over the transactions: about O(n).',
    mistakes: ['Integer division in the refund rate.', 'Measuring the span on purchases only.', 'Using <= 0.2 so exactly 20% passes.'],
    hints: ['What is 1 / 5 in PostgreSQL?', 'What type does date - date return?', 'How can one SUM count only purchases?'],
    edgeCases: ['Exactly 30 days: loyal.', 'Leap-year February: 31 Jan to 29 Feb 2024 is 29 days.', 'Exactly 20% refunds: not loyal.', 'A refund that extends the span: counts.', 'No loyal customer: empty.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (1 / 5 = 0); MySQL returns 0.2000. Use a 1.0 flag or cast.', 'MySQL’s DATEDIFF(a, b) becomes a - b on two dates in PostgreSQL.'],
    practice: 'Also return each loyal customer’s total net spend: purchases minus refunds.',
  },
};
