import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with events as (
  select t.country, t.state, t.amount, t.trans_date
  from transactions t
  where t.state = 'approved'
  union all
  select t.country, 'chargeback', t.amount, c.trans_date
  from chargebacks c
  join transactions t on t.id = c.trans_id
)
select to_char(e.trans_date, 'YYYY-MM') as month,
       e.country,
       count(*) filter (where e.state = 'approved') as approved_count,
       coalesce(sum(e.amount) filter (where e.state = 'approved'), 0) as approved_amount,
       count(*) filter (where e.state = 'chargeback') as chargeback_count,
       coalesce(sum(e.amount) filter (where e.state = 'chargeback'), 0) as chargeback_amount
from events e
group by to_char(e.trans_date, 'YYYY-MM'), e.country
order by month, e.country;`;

export const monthlyApprovalsChargebacks: SqlProblemDef = {
  id: 'monthly-approvals-chargebacks',
  title: 'Monthly approvals and chargebacks per country',
  catalogueIds: ['lc1205'],
  interpreted: false,
  area: 14,
  concepts: ['UNION ALL to merge two kinds of event into one stream', 'a chargeback dated by its own date', 'conditional aggregates with FILTER', 'formatting a month with to_char'],
  tables: [
    {
      name: 'transactions',
      meaning: 'Card payments taken by an online bicycle-parts shop.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Payment number.' },
        { name: 'country', type: 'text', meaning: 'Two-letter code of the buyer’s country.' },
        { name: 'state', type: 'text', meaning: "'approved' or 'declined'." },
        { name: 'amount', type: 'integer', meaning: 'Payment amount in whole currency units.' },
        { name: 'trans_date', type: 'date', meaning: 'The day of the payment.' },
      ],
    },
    {
      name: 'chargebacks',
      meaning: 'Payments disputed by the card holder and reversed by the bank.',
      columns: [
        { name: 'trans_id', type: 'integer', references: 'transactions.id', meaning: 'The payment that was charged back.' },
        { name: 'trans_date', type: 'date', meaning: 'The day of the chargeback, not of the original payment.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Payment 1 (April) is charged back in May, so it counts as approved in April and as a chargeback in May. Brazil’s June row has only chargebacks, one of them for a declined payment. Payments 4 and 9 are identical apart from their id.',
      rows: {
        transactions: [
          [1, 'DE', 'approved', 1200, '2024-04-03'],
          [2, 'DE', 'declined', 800, '2024-04-11'],
          [3, 'BR', 'approved', 450, '2024-04-20'],
          [4, 'DE', 'approved', 300, '2024-05-02'],
          [5, 'BR', 'declined', 700, '2024-05-15'],
          [6, 'BR', 'approved', 950, '2024-05-28'],
          [7, 'DE', 'approved', 2000, '2024-05-30'],
          [8, 'BR', 'declined', 600, '2024-06-05'],
          [9, 'DE', 'approved', 300, '2024-05-02'],
        ],
        chargebacks: [
          [1, '2024-05-10'],
          [6, '2024-06-02'],
          [5, '2024-06-20'],
        ],
      },
    },
    {
      id: 'year-edge',
      name: 'Across a year end',
      why: 'A payment on 31 December is charged back on 1 January, landing in a different month and year. Japan’s December has only a declined payment, so it is dropped as all zeros.',
      rows: {
        transactions: [
          [11, 'FR', 'approved', 500, '2024-12-31'],
          [12, 'FR', 'declined', 300, '2025-01-15'],
          [13, 'JP', 'declined', 900, '2024-12-05'],
          [14, 'JP', 'approved', 250, '2025-01-31'],
          [15, 'FR', 'approved', 120, '2025-01-02'],
        ],
        chargebacks: [
          [11, '2025-01-01'],
          [14, '2025-01-31'],
        ],
      },
    },
    {
      id: 'only-declines',
      name: 'Only declined payments',
      why: 'Every payment was declined and none was charged back, so every month-country row would be all zeros and the answer is empty.',
      rows: {
        transactions: [
          [21, 'IT', 'declined', 400, '2024-09-09'],
          [22, 'IT', 'declined', 150, '2024-10-01'],
        ],
      },
    },
  ],
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['month', 'country', 'approved_count', 'approved_amount', 'chargeback_count', 'chargeback_amount'],
      rows: [['2024-04', 'BR', 1, 450, 0, 0], ['2024-04', 'DE', 1, 1200, 0, 0], ['2024-05', 'BR', 1, 950, 0, 0], ['2024-05', 'DE', 3, 2600, 1, 1200], ['2024-06', 'BR', 0, 0, 2, 1650]],
    },
    'year-edge': {
      columns: ['month', 'country', 'approved_count', 'approved_amount', 'chargeback_count', 'chargeback_amount'],
      rows: [['2024-12', 'FR', 1, 500, 0, 0], ['2025-01', 'FR', 1, 120, 1, 500], ['2025-01', 'JP', 1, 250, 1, 250]],
    },
    'only-declines': {
      columns: ['month', 'country', 'approved_count', 'approved_amount', 'chargeback_count', 'chargeback_amount'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, events, that merges approvals and chargebacks into one list.',
      why: 'A chargeback belongs to the month it happened, which may have no approvals at all; one stream of dated events handles both.',
      how: 'The sample becomes six approvals plus three chargebacks: nine event rows.',
      alternatives: 'A FULL OUTER JOIN of two separate monthly summaries would also combine them, with COALESCE everywhere.',
      tradeoff: 'The single stream needs only one GROUP BY; the full join needs two and careful NULL handling.',
      when: 'Reports that combine several event types dated independently.',
    },
    {
      line: 2,
      what: 'Takes country, state, amount and date of each payment.',
      why: 'These four columns are all the report needs from an approval.',
      how: 'Payment 1 becomes (DE, approved, 1200, 2024-04-03).',
      alternatives: 'select * would carry the id too, which the report does not use.',
      tradeoff: 'Naming columns keeps the two halves of the UNION aligned on purpose.',
      when: 'The first branch of a merged event stream.',
    },
    {
      line: 3,
      what: 'Reads the payments table for the approvals branch.',
      why: 'Approvals and their amounts come from transactions.',
      how: 'Nine payments in the sample.',
      alternatives: 'There is no other source of payments.',
      tradeoff: 'The table is read twice, once per branch; that is cheap at this size.',
      when: 'The approvals branch of the stream.',
    },
    {
      line: 4,
      what: 'Keeps only approved payments.',
      why: 'Declined payments are not counted anywhere, so they would only produce all-zero rows.',
      how: 'Payments 2, 5 and 8 are declined and do not enter events.',
      alternatives: 'Keeping all payments and dropping all-zero groups with HAVING gives the same answer.',
      tradeoff: 'Filtering early is simpler than removing empty groups later.',
      when: 'Excluding rows that can never contribute to any measure.',
    },
    {
      line: 5,
      what: 'Appends the chargebacks without removing duplicates.',
      why: 'Two events can look identical (same country, state, amount and date) and both must count.',
      how: 'Payments 4 and 9 both give (DE, approved, 300, 2024-05-02); both rows must stay.',
      alternatives: 'UNION would merge them and undercount.',
      tradeoff: 'UNION ALL is correct and avoids a de-duplication sort.',
      when: 'Stacking events that must all be counted.',
    },
    {
      line: 6,
      what: 'Turns each chargeback into an event with the payment’s country and amount but the chargeback’s own date.',
      why: 'A chargeback is reported in the month it happened, for the amount of the original payment.',
      how: 'The chargeback of payment 1 becomes (DE, chargeback, 1200, 2024-05-10).',
      alternatives: 'Using t.trans_date here would date chargebacks by the original payment, which is wrong.',
      tradeoff: "The literal 'chargeback' extends the state values only inside this query.",
      when: 'Re-labelling rows so that two kinds of event share one shape.',
    },
    {
      line: 7,
      what: 'Reads every chargeback, one row per dispute.',
      why: 'Each one is an event in the month it happened.',
      how: 'Three chargebacks in the sample.',
      alternatives: 'Starting from transactions and joining chargebacks gives the same rows.',
      tradeoff: 'Starting from chargebacks says “one event per chargeback” plainly.',
      when: 'The second branch of the stream.',
    },
    {
      line: 8,
      what: 'Fetches the country and amount of the payment that was charged back.',
      why: 'Chargebacks hold only the payment id and their own date.',
      how: 'Chargeback for payment 5 picks up BR and 700, even though payment 5 was declined.',
      alternatives: 'Two scalar subqueries could fetch country and amount separately.',
      tradeoff: 'An inner join is right because every chargeback references an existing payment.',
      when: 'Resolving a foreign key to the columns a report needs.',
    },
    {
      line: 10,
      what: 'Formats each event date as a year-month label.',
      why: 'The report is per month, written YYYY-MM.',
      how: '2024-05-10 becomes 2024-05.',
      alternatives: "date_trunc('month', e.trans_date) groups the same way but returns a date, not a label.",
      tradeoff: 'to_char gives the requested text; date_trunc sorts as a date if the label is not needed.',
      when: 'Monthly reports with a text month column.',
    },
    {
      line: 11,
      what: 'Returns the country of each month-country row.',
      why: 'The report is per month and per country.',
      how: 'Germany and Brazil appear as DE and BR.',
      alternatives: 'There is no alternative: country is one of the grouping keys.',
      tradeoff: 'Countries without events in a month simply have no row for it.',
      when: 'Every grouped report repeats its keys in the SELECT.',
    },
    {
      line: 12,
      what: 'Counts approvals in the group.',
      why: 'approved_count is the number of approved payments in that month and country.',
      how: 'DE in May 2024 has payments 4, 7 and 9: 3.',
      alternatives: "sum(case when e.state = 'approved' then 1 else 0 end) gives the same number.",
      tradeoff: 'FILTER reads well and is standard SQL; CASE works in MySQL too.',
      when: 'Counting a subset of a group.',
    },
    {
      line: 13,
      what: 'Adds up approved amounts, using 0 when there are none.',
      why: 'sum over no rows is NULL, but the report wants 0.',
      how: 'DE in May 2024: 300 + 2000 + 300 = 2600. BR in June 2024 has no approvals: 0.',
      alternatives: "sum(case when e.state = 'approved' then e.amount else 0 end) returns 0 without COALESCE.",
      tradeoff: 'FILTER plus COALESCE is explicit about the empty case.',
      when: 'Conditional sums that must show 0.',
    },
    {
      line: 14,
      what: 'Counts chargebacks in the group.',
      why: 'chargeback_count is the number of chargebacks dated in that month for that country.',
      how: 'BR in June 2024 has two chargebacks (payments 6 and 5).',
      alternatives: "sum(case when e.state = 'chargeback' then 1 else 0 end) is the portable form.",
      tradeoff: 'Same reasoning as the approval count.',
      when: 'Counting the second event type of a merged stream.',
    },
    {
      line: 15,
      what: 'Adds up the amounts of charged-back payments, using 0 when there are none.',
      why: 'chargeback_amount is the value reversed in that month.',
      how: 'BR in June 2024: 950 + 700 = 1650.',
      alternatives: "sum(case when e.state = 'chargeback' then e.amount else 0 end) avoids COALESCE.",
      tradeoff: 'Same reasoning as the approved amount.',
      when: 'Conditional sums of the second event type.',
    },
    {
      line: 16,
      what: 'Reads the merged event stream.',
      why: 'All four measures are computed over the same events.',
      how: 'Nine events in the sample.',
      alternatives: 'A derived table in FROM could replace the CTE name.',
      tradeoff: 'The named step keeps the main query short.',
      when: 'The aggregation over a merged stream.',
    },
    {
      line: 17,
      what: 'Makes one group per month and country.',
      why: 'Those are the two keys of each output row.',
      how: 'The sample has five groups: DE and BR in April and May, BR in June.',
      alternatives: 'group by 1, 2 refers to the first two SELECT columns by position.',
      tradeoff: 'Repeating the expression is explicit and works where positions are not allowed.',
      when: 'Grouping by a computed key.',
    },
    {
      line: 18,
      what: 'Lists rows by month, then country.',
      why: 'Any order is accepted; this one reads like a ledger.',
      how: '2024-04 BR, 2024-04 DE, 2024-05 BR, 2024-05 DE, 2024-06 BR.',
      alternatives: 'Ordering by country first groups each country’s history together.',
      tradeoff: 'The YYYY-MM label sorts correctly as text.',
      when: 'Presenting monthly reports.',
    },
  ],
  alternatives: [
    {
      name: 'All payments, then drop all-zero rows with HAVING',
      sql: `with events as (
  select t.country, t.state, t.amount, t.trans_date
  from transactions t
  union all
  select t.country, 'chargeback', t.amount, c.trans_date
  from chargebacks c
  join transactions t on t.id = c.trans_id
)
select to_char(e.trans_date, 'YYYY-MM') as month,
       e.country,
       count(*) filter (where e.state = 'approved') as approved_count,
       coalesce(sum(e.amount) filter (where e.state = 'approved'), 0) as approved_amount,
       count(*) filter (where e.state = 'chargeback') as chargeback_count,
       coalesce(sum(e.amount) filter (where e.state = 'chargeback'), 0) as chargeback_amount
from events e
group by to_char(e.trans_date, 'YYYY-MM'), e.country
having count(*) filter (where e.state in ('approved', 'chargeback')) > 0
order by month, e.country;`,
      verdict: 'equivalent',
      explanation: 'Declined payments now create groups, and HAVING removes the ones with no approval and no chargeback, which are exactly the all-zero rows.',
      readability: 'Mirrors the wording “drop rows where everything is zero”.',
      performance: 'Carries declined payments through the grouping for nothing.',
      prefer: 'The reference; this if declined counts are later added to the report.',
    },
    {
      name: 'Chargebacks dated by the original payment',
      sql: `with events as (
  select t.country, t.state, t.amount, t.trans_date
  from transactions t
  where t.state = 'approved'
  union all
  select t.country, 'chargeback', t.amount, t.trans_date
  from chargebacks c
  join transactions t on t.id = c.trans_id
)
select to_char(e.trans_date, 'YYYY-MM') as month,
       e.country,
       count(*) filter (where e.state = 'approved') as approved_count,
       coalesce(sum(e.amount) filter (where e.state = 'approved'), 0) as approved_amount,
       count(*) filter (where e.state = 'chargeback') as chargeback_count,
       coalesce(sum(e.amount) filter (where e.state = 'chargeback'), 0) as chargeback_amount
from events e
group by to_char(e.trans_date, 'YYYY-MM'), e.country
order by month, e.country;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edge'],
      explanation: 'Each chargeback lands in the month of the payment instead of the month of the dispute: payment 1’s chargeback moves from May to April, and payment 11’s from January 2025 back to December 2024.',
      readability: 'Differs from the reference by one table alias.',
      performance: 'The same.',
      prefer: 'The reference: a chargeback is reported when it happens.',
    },
  ],
  debugging: [
    {
      name: 'UNION instead of UNION ALL',
      sql: `with events as (
  select t.country, t.state, t.amount, t.trans_date
  from transactions t
  where t.state = 'approved'
  union
  select t.country, 'chargeback', t.amount, c.trans_date
  from chargebacks c
  join transactions t on t.id = c.trans_id
)
select to_char(e.trans_date, 'YYYY-MM') as month,
       e.country,
       count(*) filter (where e.state = 'approved') as approved_count,
       coalesce(sum(e.amount) filter (where e.state = 'approved'), 0) as approved_amount,
       count(*) filter (where e.state = 'chargeback') as chargeback_count,
       coalesce(sum(e.amount) filter (where e.state = 'chargeback'), 0) as chargeback_amount
from events e
group by to_char(e.trans_date, 'YYYY-MM'), e.country
order by month, e.country;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Germany’s May shows 2 approvals worth 2300 instead of 3 worth 2600.',
      where: '`union` between the two branches.',
      why: 'Payments 4 and 9 produce identical event rows once the id is left out, and UNION keeps only one.',
      diagnose: 'Totals that fall short of a direct count of the payments.',
      fix: 'Use UNION ALL, or keep the payment id in the event rows.',
      prevent: 'Use UNION only when removing duplicates is intended.',
    },
    {
      name: 'DATE_FORMAT from MySQL',
      sql: `select date_format(trans_date, '%Y-%m') as month, country, count(*) as approved_count
from transactions
where state = 'approved'
group by 1, 2;`,
      errorPattern: 'function date_format\\(date, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`date_format(trans_date, '%Y-%m')`.",
      why: 'DATE_FORMAT is MySQL’s; PostgreSQL formats dates with to_char and its own pattern letters.',
      diagnose: 'A “function date_format(date, unknown) does not exist” error.',
      fix: "Write to_char(trans_date, 'YYYY-MM').",
      prevent: 'Translate MySQL date functions: DATE_FORMAT → to_char, YEAR() → extract(year from …).',
    },
    {
      name: 'Summing a condition, MySQL style',
      sql: `select to_char(trans_date, 'YYYY-MM') as month, country,
       sum(state = 'approved') as approved_count
from transactions
group by 1, 2;`,
      errorPattern: 'function sum\\(boolean\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: "`sum(state = 'approved')`.",
      why: 'MySQL treats true as 1; PostgreSQL booleans are not numbers and cannot be summed.',
      diagnose: 'A “function sum(boolean) does not exist” error.',
      fix: "Use count(*) filter (where state = 'approved'), or sum(case when … then 1 else 0 end).",
      prevent: 'Turn conditions into numbers with CASE, or use FILTER, before aggregating.',
    },
  ],
  experiments: [
    {
      name: 'A chargeback in July for payment 3',
      hypothesis: 'A chargeback dated July creates a new Brazil row for 2024-07 with only chargeback figures.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into chargebacks (trans_id, trans_date) values (3, '2024-07-01')"],
      changesResult: true,
      why: 'The chargeback is an event in July even though no payment was taken then.',
      conclusion: 'Months come from events of both kinds, not only from payments.',
    },
    {
      name: 'Another declined payment in April',
      hypothesis: 'A declined payment adds nothing to any measure, so the report does not change.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (id, country, state, amount, trans_date) values (10, 'DE', 'declined', 500, '2024-04-25')"],
      changesResult: false,
      why: 'Declined payments are filtered out before grouping.',
      conclusion: 'Only approvals and chargebacks can move the numbers.',
    },
  ],
  teaching: {
    scenario: 'An online bicycle-parts shop reconciles its card payments every month. Finance wants, per month and country, what was approved and what was reversed through chargebacks.',
    statement: 'For each month (YYYY-MM) and country return month, country, approved_count, approved_amount, chargeback_count and chargeback_amount. Approvals count in the month of the payment; a chargeback counts in the month of the chargeback, for the original payment’s amount. Leave out rows where all four numbers are zero. Any order.',
    objective: 'Merge two kinds of dated event into one stream with UNION ALL, then compute several conditional aggregates per group.',
    assumptions: ['A chargeback can refer to any payment, declined ones included, and is counted for the payment’s country and amount.', 'A month-country row appears only if it has at least one approval or chargeback.', 'Amounts are positive.'],
    intuition: 'Write every approval and every chargeback as a line in one ledger dated when it happened, then total the ledger per month and country.',
    construction: ['List approved payments with their own date.', 'List chargebacks with the payment’s country and amount and the chargeback date.', 'UNION ALL the two lists.', 'Group by month label and country and count and sum each kind with FILTER.'],
    processing: 'events: FROM transactions WHERE approved, UNION ALL FROM chargebacks JOIN transactions. Main: FROM events → GROUP BY month, country → FILTERed COUNT and SUM → SELECT → ORDER BY.',
    complexity: 'One pass over payments, one join for chargebacks, and one grouping: about O(t + c) plus the grouping sort.',
    mistakes: ['Dating chargebacks by the original payment.', 'UNION instead of UNION ALL.', 'Joining chargebacks to payments and grouping once, which loses months with only chargebacks.'],
    hints: ['In which month does a chargeback belong?', 'What happens to two identical rows under UNION?', 'What should a month with only chargebacks show for approvals?'],
    edgeCases: ['A chargeback in a month with no approvals.', 'A chargeback crossing a year end.', 'A chargeback for a declined payment.', 'A month with only declined payments: no row.', 'Only declined payments: empty.'],
    postgresNotes: ["MySQL's DATE_FORMAT(d, '%Y-%m') becomes to_char(d, 'YYYY-MM') in PostgreSQL.", 'MySQL can SUM a condition; PostgreSQL needs FILTER or CASE because booleans are not numbers.', "The MySQL ENUM state is a text column here; a CHECK (state in ('approved', 'declined')) could restrict it."],
    practice: 'Add declined_count and declined_amount to the report, keeping the rule that all-zero rows are left out.',
  },
};
