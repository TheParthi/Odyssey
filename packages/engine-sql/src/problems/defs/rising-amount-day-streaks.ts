import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with flagged as (
  select a.customer_id, a.transaction_date,
         case when exists (select 1 from transactions b
                           where b.customer_id = a.customer_id
                             and b.transaction_date = a.transaction_date - 1
                             and b.amount < a.amount) then 0 else 1 end as starts_run
  from transactions a
),
runs as (
  select customer_id, transaction_date,
         sum(starts_run) over (partition by customer_id order by transaction_date) as run_id
  from flagged
)
select customer_id,
       min(transaction_date) as consecutive_start,
       max(transaction_date) as consecutive_end
from runs
group by customer_id, run_id
having count(*) >= 3
order by customer_id, consecutive_start, consecutive_end;`;

export const risingAmountDayStreaks: SqlProblemDef = {
  id: 'rising-amount-day-streaks',
  title: 'Streaks of three or more days with rising amounts',
  catalogueIds: ['lc2701'],
  interpreted: false,
  area: 14,
  concepts: ['gaps and islands', 'flagging the start of a run', 'a running SUM as a run number', 'date arithmetic for “the day before”', 'HAVING on the run length'],
  tables: [
    {
      name: 'transactions',
      meaning: 'Daily top-ups to prepaid transit cards; a customer tops up at most once per day.',
      columns: [
        { name: 'transaction_id', type: 'integer', primaryKey: true, meaning: 'Top-up number, unique for every row.' },
        { name: 'customer_id', type: 'integer', meaning: 'The card holder who topped up.' },
        { name: 'transaction_date', type: 'date', meaning: 'The day of the top-up; one row per customer per day at most.' },
        { name: 'amount', type: 'integer', meaning: 'How much was loaded onto the card, in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Customer 7 rises on 1–3 March and customer 10 on 10–13 March (one run of four); customer 9 rises for three days then drops; customer 8 rises every time but skips 3 March.',
      rows: {
        transactions: [
          [1, 7, '2024-03-01', 120],
          [2, 7, '2024-03-02', 180],
          [3, 7, '2024-03-03', 260],
          [4, 8, '2024-03-01', 100],
          [5, 8, '2024-03-02', 140],
          [6, 8, '2024-03-04', 190],
          [7, 8, '2024-03-05', 230],
          [8, 9, '2024-03-01', 50],
          [9, 9, '2024-03-02', 70],
          [10, 9, '2024-03-03', 90],
          [11, 9, '2024-03-04', 60],
          [12, 9, '2024-03-05', 80],
          [13, 10, '2024-03-10', 300],
          [14, 10, '2024-03-11', 310],
          [15, 10, '2024-03-12', 340],
          [16, 10, '2024-03-13', 400],
        ],
      },
    },
    {
      id: 'month-edges-and-equal-amounts',
      name: 'Month and year edges, equal amounts, two runs',
      why: 'Customer 20 rises across 31 January to 1 February; customer 21 repeats 100 on 27 and 28 February, so only 28 Feb–1 Mar counts; customer 22 has two runs either side of New Year; customer 23 tops up five days in a row but never more than before.',
      rows: {
        transactions: [
          [30, 20, '2024-01-30', 200],
          [31, 20, '2024-01-31', 250],
          [32, 20, '2024-02-01', 275],
          [33, 21, '2024-02-27', 100],
          [34, 21, '2024-02-28', 100],
          [35, 21, '2024-02-29', 150],
          [36, 21, '2024-03-01', 200],
          [37, 22, '2024-12-30', 10],
          [38, 22, '2024-12-31', 20],
          [39, 22, '2025-01-01', 30],
          [40, 22, '2025-01-03', 40],
          [41, 22, '2025-01-04', 50],
          [42, 22, '2025-01-05', 60],
          [43, 23, '2024-05-01', 500],
          [44, 23, '2024-05-02', 400],
          [45, 23, '2024-05-03', 400],
          [46, 23, '2024-05-04', 300],
          [47, 23, '2024-05-05', 200],
        ],
      },
    },
    {
      id: 'no-streaks',
      name: 'No streak long enough',
      why: 'Customer 40 rises on only two days and customer 41 tops up three days running with falling amounts, so nobody has a three-day rising run and the answer is empty.',
      rows: {
        transactions: [
          [60, 40, '2024-07-01', 150],
          [61, 40, '2024-07-02', 160],
          [62, 41, '2024-07-01', 90],
          [63, 41, '2024-07-02', 80],
          [64, 41, '2024-07-03', 70],
        ],
      },
    },
  ],
  orderMatters: true,
  traceRefused: 'Window functions are outside the first-release curriculum',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['customer_id', 'consecutive_start', 'consecutive_end'],
      rows: [[7, '2024-03-01', '2024-03-03'], [9, '2024-03-01', '2024-03-03'], [10, '2024-03-10', '2024-03-13']],
    },
    'month-edges-and-equal-amounts': {
      columns: ['customer_id', 'consecutive_start', 'consecutive_end'],
      rows: [[20, '2024-01-30', '2024-02-01'], [21, '2024-02-28', '2024-03-01'], [22, '2024-12-30', '2025-01-01'], [22, '2025-01-03', '2025-01-05']],
    },
    'no-streaks': {
      columns: ['customer_id', 'consecutive_start', 'consecutive_end'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, flagged, that marks which top-ups begin a new run.',
      why: 'Finding runs is easier once every row knows whether it continues the previous day or starts fresh.',
      how: 'Customer 9’s 4 March top-up of 60 will be marked as a start because 60 is not more than 90.',
      alternatives: 'The same flag could be computed with LAG over each customer’s dates.',
      tradeoff: 'A CTE splits the logic into readable steps but the trace cannot draw it.',
      when: 'Gaps-and-islands problems, where rows must first be labelled before grouping.',
    },
    {
      line: 2,
      what: 'Keeps the customer and the day of each top-up for the next steps.',
      why: 'The run number and the start and end dates are all built from these two columns.',
      how: 'Customer 7’s rows give (7, 2024-03-01), (7, 2024-03-02) and (7, 2024-03-03).',
      alternatives: 'Selecting a.* would also carry amount and id, which later steps do not need.',
      tradeoff: 'Carrying only the needed columns keeps each step easy to read.',
      when: 'Intermediate steps that feed a later grouping.',
    },
    {
      line: 3,
      what: 'Asks whether a top-up has a qualifying predecessor, using EXISTS inside a CASE.',
      why: 'A row continues a run only if yesterday has a top-up by the same customer with a smaller amount.',
      how: 'Customer 10’s 11 March top-up of 310 finds 300 on 10 March, so the check succeeds.',
      alternatives: 'A LEFT JOIN to the predecessor and a test for NULL gives the same flag.',
      tradeoff: 'EXISTS cannot multiply rows, which keeps the flag one per top-up.',
      when: 'Testing whether a related row exists without needing its columns.',
    },
    {
      line: 4,
      what: 'Limits the predecessor search to the same customer.',
      why: 'Another customer’s top-up yesterday must never extend this customer’s run.',
      how: 'Customer 8’s 2 March row only looks among customer 8’s top-ups.',
      alternatives: 'Without it, customer 9’s 1 March row could pair with customer 8’s, wrongly.',
      tradeoff: 'The correlation is cheap and is the condition that makes runs personal.',
      when: 'Per-entity comparisons in a correlated subquery.',
    },
    {
      line: 5,
      what: 'Requires the predecessor to be exactly one calendar day earlier.',
      why: 'The streak must be on consecutive days; a skipped day breaks it.',
      how: 'Customer 8’s 4 March row looks for 3 March, finds nothing, and so starts a new run.',
      alternatives: 'transaction_date - interval \'1 day\' gives a timestamp; date - 1 stays a date.',
      tradeoff: 'Subtracting an integer from a date is short and handles month and year ends.',
      when: 'Any “day before” or “next day” comparison on date columns.',
    },
    {
      line: 6,
      what: 'Requires a smaller amount yesterday, and turns the answer into 0 (continues) or 1 (starts a run).',
      why: 'Amounts must strictly increase, so an equal amount breaks the run.',
      how: 'Customer 21’s 28 February top-up of 100 follows 100, so it gets 1 and starts a fresh run.',
      alternatives: 'Using <= would let equal amounts continue a run, which the question forbids.',
      tradeoff: 'Coding a start as 1 lets a running sum number the runs in the next step.',
      when: 'Splitting ordered rows wherever a condition fails.',
    },
    {
      line: 7,
      what: 'Reads every top-up as a, the row being flagged.',
      why: 'Every row gets exactly one flag, so the run numbering covers the whole table.',
      how: 'The sample flags sixteen top-ups across customers 7, 8, 9 and 10.',
      alternatives: 'Filtering rows here would remove days and could create false gaps.',
      tradeoff: 'Reading all rows is required for the running sum to be correct.',
      when: 'Labelling steps in multi-step queries.',
    },
    {
      line: 9,
      what: 'Starts a second named step, runs, that gives every top-up a run number.',
      why: 'Rows of the same run must share one value so they can be grouped together.',
      how: 'Customer 9’s rows get run numbers 1, 1, 1, 2, 2.',
      alternatives: 'A subquery in FROM could hold this step instead of a CTE.',
      tradeoff: 'Naming the step documents its purpose at the cost of length.',
      when: 'When one derived value depends on another derived value.',
    },
    {
      line: 10,
      what: 'Carries the customer and day forward next to the run number.',
      why: 'The final step groups by customer and run and needs the dates for MIN and MAX.',
      how: 'Customer 10’s four rows keep their dates 10 to 13 March.',
      alternatives: 'Carrying starts_run too would help debugging but is not used later.',
      tradeoff: 'Only the needed columns keep the final query focused.',
      when: 'Preparing rows for a grouped summary.',
    },
    {
      line: 11,
      what: 'Adds up the start flags in date order per customer, giving each run its own number.',
      why: 'The running total only increases at a start, so it stays constant through a run.',
      how: 'Customer 9’s flags are 1, 0, 0, 1, 0, so the running sums are 1, 1, 1, 2, 2.',
      alternatives: 'The classic row_number() minus a date offset works for consecutive days but not for the amount rule.',
      tradeoff: 'A window function is the natural tool here and is outside the first-release trace.',
      when: 'Numbering islands of rows split by a condition.',
    },
    {
      line: 12,
      what: 'Reads the flagged rows produced by the first step.',
      why: 'The running sum is computed over the flags made there.',
      how: 'All sixteen sample rows with their starts_run flag enter this step.',
      alternatives: 'Nesting the first step as a subquery here would work the same.',
      tradeoff: 'Reading a CTE by name keeps each step small.',
      when: 'Chained CTEs where each step reads the one before it.',
    },
    {
      line: 14,
      what: 'Starts the final result, one row per qualifying run, with the customer first.',
      why: 'The answer lists who had the streak and when it began and ended.',
      how: 'Customer 7 appears with its single run of 1–3 March.',
      alternatives: 'Including the run number would expose an internal label the question does not ask for.',
      tradeoff: 'Only the requested columns are returned.',
      when: 'The presentation step after the analysis steps.',
    },
    {
      line: 15,
      what: 'Takes the first day of each run as consecutive_start.',
      why: 'A run starts on its earliest date.',
      how: 'Customer 10’s run covers 10–13 March, so consecutive_start is 2024-03-10.',
      alternatives: 'The date of the row whose starts_run is 1 is the same day.',
      tradeoff: 'MIN needs no extra condition, because every run is a set of dates.',
      when: 'Reporting the span of a group of dates.',
    },
    {
      line: 16,
      what: 'Takes the last day of each run as consecutive_end.',
      why: 'A run ends on its latest date.',
      how: 'Customer 10’s consecutive_end is 2024-03-13, so one four-day run is one row, not two.',
      alternatives: 'Listing every three-day window separately would report overlapping streaks.',
      tradeoff: 'Grouping whole runs reports each maximal streak once.',
      when: 'Summarising islands as start and end.',
    },
    {
      line: 17,
      what: 'Reads the numbered rows from the runs step.',
      why: 'Grouping needs each top-up’s customer and run number together.',
      how: 'All sixteen rows arrive, each with its run number.',
      alternatives: 'Running the whole logic in one level would need nested window calls.',
      tradeoff: 'The steps keep the window and the grouping apart, which PostgreSQL requires.',
      when: 'Grouping by a value computed with a window function.',
    },
    {
      line: 18,
      what: 'Makes one group per customer and run.',
      why: 'Each run is a separate streak, and run numbers restart for every customer.',
      how: 'Customer 9’s run 1 holds 1–3 March and run 2 holds 4–5 March.',
      alternatives: 'Grouping by run_id alone would merge runs of different customers with the same number.',
      tradeoff: 'Both columns are needed because run_id is only unique within a customer.',
      when: 'Grouping islands that are numbered per partition.',
    },
    {
      line: 19,
      what: 'Keeps runs of at least three days.',
      why: 'The question asks only for streaks of three or more consecutive rising days.',
      how: 'Customer 9’s run 2 has two days and is dropped; run 1 has three and stays.',
      alternatives: 'max(transaction_date) - min(transaction_date) >= 2 says the same because runs have no gaps.',
      tradeoff: 'Counting rows is clearer than date arithmetic on the bounds.',
      when: 'Filtering groups by their size.',
    },
    {
      line: 20,
      what: 'Orders by customer, then start, then end, and ends the statement.',
      why: 'The order is part of the answer.',
      how: 'Customer 22’s two runs come out with the December run before the January run.',
      alternatives: 'order by 1, 2, 3 is the same order by position.',
      tradeoff: 'Runs of one customer never share a start, so the order is complete.',
      when: 'Presenting several intervals per entity.',
    },
  ],
  alternatives: [
    {
      name: 'Run starts and ends without window functions',
      sql: `select s.customer_id, s.transaction_date as consecutive_start, e.transaction_date as consecutive_end
from transactions s
join transactions e on e.customer_id = s.customer_id
                   and e.transaction_date >= s.transaction_date + 2
where not exists (select 1 from transactions p
                  where p.customer_id = s.customer_id and p.transaction_date = s.transaction_date - 1 and p.amount < s.amount)
  and not exists (select 1 from transactions n
                  where n.customer_id = e.customer_id and n.transaction_date = e.transaction_date + 1 and n.amount > e.amount)
  and not exists (select 1 from transactions r
                  where r.customer_id = s.customer_id
                    and r.transaction_date > s.transaction_date and r.transaction_date <= e.transaction_date
                    and not exists (select 1 from transactions q
                                    where q.customer_id = r.customer_id and q.transaction_date = r.transaction_date - 1 and q.amount < r.amount))
order by s.customer_id, consecutive_start, consecutive_end;`,
      verdict: 'equivalent',
      explanation: 'Pairs a run start s with a run end e at least two days later, and requires every top-up after s up to e to continue from the day before, so s..e is one unbroken rising run.',
      readability: 'Harder to read: three NOT EXISTS conditions replace two short steps.',
      performance: 'Builds start–end pairs per customer, which is quadratic, against one sort for the window form.',
      prefer: 'The reference in real work; this form shows the same logic using only joins and subqueries.',
    },
    {
      name: 'Consecutive days, ignoring the amounts',
      sql: `with flagged as (
  select a.customer_id, a.transaction_date,
         case when exists (select 1 from transactions b
                           where b.customer_id = a.customer_id
                             and b.transaction_date = a.transaction_date - 1) then 0 else 1 end as starts_run
  from transactions a
),
runs as (
  select customer_id, transaction_date,
         sum(starts_run) over (partition by customer_id order by transaction_date) as run_id
  from flagged
)
select customer_id, min(transaction_date) as consecutive_start, max(transaction_date) as consecutive_end
from runs
group by customer_id, run_id
having count(*) >= 3
order by customer_id, consecutive_start, consecutive_end;`,
      verdict: 'differs',
      differsOn: ['sample', 'month-edges-and-equal-amounts', 'no-streaks'],
      explanation: 'Without the amount rule any three days in a row qualify, so customer 9’s 1–5 March, customer 23’s falling streak and customer 41 appear.',
      readability: 'Simpler, which is exactly why the missing condition is easy to overlook.',
      performance: 'The same as the reference.',
      prefer: 'The reference: the amounts must strictly increase.',
    },
  ],
  debugging: [
    {
      name: 'DATEDIFF from MySQL',
      sql: `select a.customer_id, a.transaction_date
from transactions a
join transactions b on b.customer_id = a.customer_id
where datediff(a.transaction_date, b.transaction_date) = 1
  and b.amount < a.amount;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'datediff(a.transaction_date, b.transaction_date).',
      why: 'DATEDIFF is MySQL’s; in PostgreSQL subtracting two dates already gives the number of days.',
      diagnose: 'The error says no function datediff(date, date) exists.',
      fix: 'Write a.transaction_date - b.transaction_date = 1, or b.transaction_date = a.transaction_date - 1.',
      prevent: 'Translate MySQL date functions into date arithmetic before running on PostgreSQL.',
    },
    {
      name: 'Equal amounts allowed to continue a run',
      sql: `with flagged as (
  select a.customer_id, a.transaction_date,
         case when exists (select 1 from transactions b
                           where b.customer_id = a.customer_id
                             and b.transaction_date = a.transaction_date - 1
                             and b.amount <= a.amount) then 0 else 1 end as starts_run
  from transactions a
),
runs as (
  select customer_id, transaction_date,
         sum(starts_run) over (partition by customer_id order by transaction_date) as run_id
  from flagged
)
select customer_id, min(transaction_date) as consecutive_start, max(transaction_date) as consecutive_end
from runs
group by customer_id, run_id
having count(*) >= 3
order by customer_id, consecutive_start, consecutive_end;`,
      errorPattern: null,
      differsOn: ['month-edges-and-equal-amounts'],
      what: 'No error, but customer 21’s streak starts on 27 February instead of 28 February.',
      where: 'b.amount <= a.amount in the predecessor test.',
      why: 'With <=, 100 followed by 100 counts as rising, so the equal day joins the run.',
      diagnose: 'Look for runs that contain two equal amounts on neighbouring days.',
      fix: 'Use the strict b.amount < a.amount.',
      prevent: 'Read “increasing” and “strictly” carefully and test with an equal pair.',
    },
  ],
  experiments: [
    {
      name: 'Fill customer 8’s missing day',
      hypothesis: 'A top-up of 160 on 3 March joins customer 8’s two halves into one five-day run.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into transactions (transaction_id, customer_id, transaction_date, amount) values (17, 8, '2024-03-03', 160)"],
      changesResult: true,
      why: '140 < 160 < 190, so 3 March continues the run and 4 March now has a predecessor.',
      conclusion: 'A single missing day is the only thing that split customer 8’s streak.',
    },
    {
      name: 'Show the flags and run numbers',
      hypothesis: 'Listing each row’s run number shows how the running sum separates the runs.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.customer_id, a.transaction_date, a.amount,
       sum(case when exists (select 1 from transactions b
                             where b.customer_id = a.customer_id
                               and b.transaction_date = a.transaction_date - 1
                               and b.amount < a.amount) then 0 else 1 end)
         over (partition by a.customer_id order by a.transaction_date) as run_id
from transactions a
order by a.customer_id, a.transaction_date;`,
      changesResult: true,
      why: 'Every top-up appears with its run number, and only runs with three or more rows reach the answer.',
      conclusion: 'The run number changes exactly where a day is missing or the amount fails to rise.',
    },
  ],
  teaching: {
    scenario: 'A transit-card company wants to find riders whose daily top-ups grew for at least three days in a row, a sign of rising travel.',
    statement: 'For each customer, find every maximal run of at least three consecutive calendar days on which the amount is strictly larger than the day before. Return customer_id, consecutive_start and consecutive_end, ordered by those three columns.',
    objective: 'Solve a gaps-and-islands problem: flag run starts, number the runs with a running sum, then group and filter by run length.',
    assumptions: ['A customer has at most one top-up per day.', 'A longer run is reported once with its full start and end, not as several three-day windows.', 'A missing day or an amount that is not strictly larger starts a new run.'],
    intuition: 'Walk each customer’s days in order and start a new run whenever yesterday is missing or did not have a smaller amount; runs of three or more days are the answer.',
    construction: ['Flag each top-up 1 if it starts a run, 0 if it continues yesterday’s.', 'Running-sum the flags per customer in date order to number the runs.', 'Group by customer and run number.', 'Keep groups of three or more rows and report MIN and MAX dates.'],
    processing: 'CTE flagged (EXISTS per row) → CTE runs (SUM … OVER per customer) → FROM runs → GROUP BY customer, run → HAVING count >= 3 → SELECT MIN, MAX → ORDER BY.',
    complexity: 'The flag lookup is one probe per row and the window is a sort per customer: about O(n log n) with an index on (customer_id, transaction_date).',
    mistakes: ['Allowing equal amounts to continue a run.', 'Ignoring missing days and treating consecutive rows as consecutive days.', 'Reporting every three-day window of a longer run instead of the run once.'],
    hints: ['When does a row start a new run?', 'If starts are 1 and continuations 0, what does a running total of those numbers give you?', 'How do you group rows that share the same run number?'],
    edgeCases: ['A run across a month or year end.', 'A run of four or more days: one row.', 'Two runs for one customer.', 'Equal amounts on neighbouring days.', 'No run long enough: empty.'],
    postgresNotes: ['MySQL date functions (DATE_FORMAT, DATEDIFF, DATE_SUB, YEAR, MONTH) become to_char, date subtraction, interval arithmetic and EXTRACT in PostgreSQL.', 'In PostgreSQL date - 1 is the previous day as a date, and date - date is an integer count of days.'],
    practice: 'Also return the total amount topped up during each streak.',
  },
};
