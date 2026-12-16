import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.car_id,
       sum(p.fee_paid) as total_fee_paid,
       round(sum(p.fee_paid) / (extract(epoch from sum(p.exit_time - p.entry_time)) / 3600), 2) as avg_hourly_fee,
       (select q.lot_id
        from parking_transactions q
        where q.car_id = p.car_id
        group by q.lot_id
        order by sum(q.exit_time - q.entry_time) desc, q.lot_id
        limit 1) as most_time_lot
from parking_transactions p
group by p.car_id
order by p.car_id;`;

export const parkingFeesHourlyRateAndMainLot: SqlProblemDef = {
  id: 'parking-fees-hourly-rate-and-main-lot',
  title: 'Parking spend, hourly rate and favourite lot per car',
  catalogueIds: ['lc3166'],
  interpreted: false,
  area: 14,
  concepts: ['subtracting timestamps gives an interval', 'extract(epoch from …) turns an interval into seconds', 'rate as total fee over total hours', 'correlated subquery picks the top lot per car'],
  tables: [
    {
      name: 'parking_transactions',
      meaning: 'Every stay of a car in one of a city’s parking lots, with the fee paid for it.',
      columns: [
        { name: 'lot_id', type: 'integer', primaryKey: true, meaning: 'The parking lot used.' },
        { name: 'car_id', type: 'integer', primaryKey: true, meaning: 'The car that parked.' },
        { name: 'entry_time', type: 'timestamp', primaryKey: true, meaning: 'When the car entered the lot.' },
        { name: 'exit_time', type: 'timestamp', meaning: 'When the car left the lot; always after entry_time.' },
        { name: 'fee_paid', type: 'numeric(6,2)', meaning: 'Fee paid for this stay, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Car 3001 uses two lots across two days, car 3002 two lots in one day and car 3003 parks once for 40 minutes, so the hours are fractional.',
      rows: {
        parking_transactions: [
          [1, 3001, '2025-05-12 08:00:00', '2025-05-12 10:30:00', 5.0],
          [2, 3001, '2025-05-12 12:00:00', '2025-05-12 13:00:00', 3.0],
          [1, 3001, '2025-05-13 09:00:00', '2025-05-13 10:00:00', 2.0],
          [2, 3002, '2025-05-12 07:15:00', '2025-05-12 09:45:00', 6.5],
          [3, 3002, '2025-05-12 18:00:00', '2025-05-12 21:00:00', 4.5],
          [3, 3003, '2025-05-14 10:00:00', '2025-05-14 10:40:00', 1.5],
        ],
      },
    },
    {
      id: 'many-short-visits',
      name: 'Many short visits beat one long one',
      why: 'Car 4001 spends 4 hours once in lot 5 but 4.5 hours over three visits in lot 6, so lot 6 wins on total time; car 4003 parks overnight across a month end; car 4002 rounds 3.333 down to 3.33.',
      rows: {
        parking_transactions: [
          [5, 4001, '2025-03-03 09:00:00', '2025-03-03 13:00:00', 8.0],
          [6, 4001, '2025-03-04 09:00:00', '2025-03-04 10:30:00', 3.0],
          [6, 4001, '2025-03-05 09:00:00', '2025-03-05 10:30:00', 3.0],
          [6, 4001, '2025-03-06 09:00:00', '2025-03-06 10:30:00', 3.0],
          [5, 4002, '2025-03-10 14:00:00', '2025-03-10 17:00:00', 10.0],
          [7, 4003, '2025-03-31 22:00:00', '2025-04-01 07:00:00', 13.5],
          [5, 4003, '2025-04-01 08:00:00', '2025-04-01 09:00:00', 2.5],
        ],
      },
    },
    {
      id: 'no-transactions',
      name: 'No parking yet',
      why: 'With no stays recorded there are no cars to report, so the answer has no rows.',
      rows: { parking_transactions: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['car_id', 'total_fee_paid', 'avg_hourly_fee', 'most_time_lot'],
      rows: [[3001, '10.00', '2.22', 1], [3002, '11.00', '2.00', 3], [3003, '1.50', '2.25', 3]],
    },
    'many-short-visits': {
      columns: ['car_id', 'total_fee_paid', 'avg_hourly_fee', 'most_time_lot'],
      rows: [[4001, '17.00', '2.00', 6], [4002, '10.00', '3.33', 5], [4003, '16.00', '1.60', 7]],
    },
    'no-transactions': {
      columns: ['car_id', 'total_fee_paid', 'avg_hourly_fee', 'most_time_lot'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the car number as the first output column.',
      why: 'The report has one row per car, and car_id is the grouping column.',
      how: 'The sample produces three rows, for cars 3001, 3002 and 3003.',
      alternatives: 'Grouping by car and lot would give one row per car and lot, which is a different report.',
      tradeoff: 'One row per car means the favourite lot must come from a separate lookup, line 4 onwards.',
      when: 'Per-entity summaries where one column comes from a different grouping.',
    },
    {
      line: 2,
      what: 'Adds up every fee the car paid, across all lots.',
      why: 'total_fee_paid is the car’s total spending, whatever lot it parked in.',
      how: 'Car 3001 paid 5.00 + 3.00 + 2.00 = 10.00.',
      alternatives: 'A per-lot total would need lot_id in the grouping, which the output does not want.',
      tradeoff: 'Summing numeric keeps the two decimals exactly, with no float rounding.',
      when: 'Any total of money across a group.',
    },
    {
      line: 3,
      what: 'Divides the total fee by the total hours parked and rounds to two decimals.',
      why: 'The average hourly fee is total money over total time, not an average of each stay’s own rate.',
      how: 'Car 3001 parked 2.5 + 1 + 1 = 4.5 hours: 10.00 / 4.5 = 2.222…, shown as 2.22. Car 3003: 1.50 over 40 minutes is 2.25.',
      alternatives: 'sum(extract(epoch from exit_time - entry_time)) adds seconds per row instead of summing intervals first.',
      tradeoff: 'extract returns numeric in PostgreSQL 14 and later, so round(…, 2) accepts it without a cast.',
      when: 'Rates where each piece has a different size, such as fee per hour or cost per kilo.',
    },
    {
      line: 4,
      what: 'Starts a subquery that returns the single lot where this car spent the most time.',
      why: 'The favourite lot needs a grouping by lot, which the outer query (grouped by car) cannot give.',
      how: 'For car 3001 it looks at lots 1 and 2 and returns lot 1.',
      alternatives: 'A ROW_NUMBER() window over per-lot totals, in a CTE, does the same ranking for all cars at once.',
      tradeoff: 'The correlated subquery reads like the question; the window form scales better on many cars.',
      when: 'Picking the top related row for each row of an outer result.',
    },
    {
      line: 5,
      what: 'Reads the parking stays again, under the name q.',
      why: 'The inner query needs its own copy of the table to group by lot.',
      how: 'For car 3002 this copy holds two stays, one in lot 2 and one in lot 3.',
      alternatives: 'A pre-aggregated per-car-per-lot table in a CTE would avoid reading the stays again.',
      tradeoff: 'Reading the table again is simple and cheap on small data.',
      when: 'Correlated subqueries that summarise related rows.',
    },
    {
      line: 6,
      what: 'Keeps only the stays of the car on the current outer row.',
      why: 'This is the correlation: each car’s favourite lot comes from its own stays only.',
      how: 'When the outer row is car 3001, only its three stays are kept.',
      alternatives: 'Joining a per-lot totals table on car_id is the set-based way to express the same link.',
      tradeoff: 'Without this line every car would get the same lot, the busiest lot overall.',
      when: 'Every correlated subquery needs a condition tying it to the outer row.',
    },
    {
      line: 7,
      what: 'Makes one group per lot within this car’s stays.',
      why: 'The time that counts is the total per lot, adding all visits together.',
      how: 'Car 3001’s two visits to lot 1 form one group of 3.5 hours; lot 2 is one group of 1 hour.',
      alternatives: 'Ordering single stays by length without grouping would pick the longest visit instead.',
      tradeoff: 'Grouping first is what lets several short visits outweigh one long stay.',
      when: 'Whenever “most time” means total time, not the longest single visit.',
    },
    {
      line: 8,
      what: 'Orders the lots from most total time to least, breaking ties by the smaller lot number.',
      why: 'The first lot in this order is the favourite; the tie-break makes the answer deterministic.',
      how: 'For car 4001, lot 6 totals 4.5 hours and lot 5 totals 4 hours, so lot 6 comes first.',
      alternatives: 'Ordering by count(*) desc would rank by number of visits rather than time.',
      tradeoff: 'The lot-number tie-break is Odyssey’s choice; the source leaves ties unspecified.',
      when: 'Top-1 lookups where equal values are possible.',
    },
    {
      line: 9,
      what: 'Keeps only the first lot and names the column most_time_lot.',
      why: 'The output needs one lot per car, not a list.',
      how: 'Car 3002 gets lot 3 (3 hours) rather than lot 2 (2.5 hours).',
      alternatives: 'FETCH FIRST 1 ROW ONLY is the standard spelling of LIMIT 1.',
      tradeoff: 'A scalar subquery must return at most one row, so LIMIT 1 is required here, not optional.',
      when: 'Scalar subqueries that pick one row from many.',
    },
    {
      line: 10,
      what: 'Reads every parking stay for the outer query, under the name p.',
      why: 'The totals per car come from all of that car’s stays.',
      how: 'The sample has six stays for three cars.',
      alternatives: 'A WHERE clause here could limit the report to a date range before grouping.',
      tradeoff: 'Filtering here would also need the same filter inside the subquery to stay consistent.',
      when: 'The main source of a per-entity summary.',
    },
    {
      line: 11,
      what: 'Makes one group per car, across all of its lots.',
      why: 'The fee total and hourly rate are per car, across all lots.',
      how: 'Car 3001’s three stays form one group.',
      alternatives: 'Adding lot_id here would split each car into one row per lot.',
      tradeoff: 'Grouping by car alone forces the per-lot logic into the subquery.',
      when: 'Per-entity totals such as spend per customer or per car.',
    },
    {
      line: 12,
      what: 'Sorts the cars by number and ends the statement.',
      why: 'The question asks for the result ordered by car_id ascending.',
      how: 'Car 3001 first, then 3002, then 3003.',
      alternatives: 'ORDER BY 1 sorts by the first output column too, less readably.',
      tradeoff: 'Naming the column keeps the sort correct if the select list changes.',
      when: 'Whenever the output order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'Window ranking in CTEs',
      sql: `with per_lot as (
  select car_id, lot_id, sum(exit_time - entry_time) as lot_time
  from parking_transactions
  group by car_id, lot_id
),
ranked as (
  select car_id, lot_id,
         row_number() over (partition by car_id order by lot_time desc, lot_id) as rn
  from per_lot
)
select p.car_id,
       sum(p.fee_paid) as total_fee_paid,
       round(sum(p.fee_paid) / (extract(epoch from sum(p.exit_time - p.entry_time)) / 3600), 2) as avg_hourly_fee,
       r.lot_id as most_time_lot
from parking_transactions p
join ranked r on r.car_id = p.car_id and r.rn = 1
group by p.car_id, r.lot_id
order by p.car_id;`,
      verdict: 'equivalent',
      explanation: 'Totals per car and lot are ranked once with ROW_NUMBER, and the rank-1 lot is joined to the per-car totals.',
      readability: 'More steps, but each step is a plain query.',
      performance: 'Ranks every car’s lots in one pass instead of one subquery per car.',
      prefer: 'This on large tables; the correlated subquery for teaching and small data.',
    },
    {
      name: 'Favourite lot by longest single stay',
      sql: `select p.car_id,
       sum(p.fee_paid) as total_fee_paid,
       round(sum(p.fee_paid) / (extract(epoch from sum(p.exit_time - p.entry_time)) / 3600), 2) as avg_hourly_fee,
       (select q.lot_id
        from parking_transactions q
        where q.car_id = p.car_id
        order by q.exit_time - q.entry_time desc, q.lot_id
        limit 1) as most_time_lot
from parking_transactions p
group by p.car_id
order by p.car_id;`,
      verdict: 'differs',
      differsOn: ['many-short-visits'],
      explanation: 'Without grouping by lot, car 4001’s single 4-hour stay in lot 5 beats its three 1.5-hour stays in lot 6.',
      readability: 'One line shorter.',
      performance: 'Skips the inner grouping.',
      prefer: 'The reference: the question is about total time per lot.',
    },
  ],
  debugging: [
    {
      name: 'TIMESTAMPDIFF from MySQL',
      sql: `select car_id,
       sum(fee_paid) as total_fee_paid,
       round(sum(fee_paid) / (sum(timestampdiff(second, entry_time, exit_time)) / 3600), 2) as avg_hourly_fee
from parking_transactions
group by car_id
order by car_id;`,
      errorPattern: 'column "second" does not exist|function timestampdiff',
      what: 'PostgreSQL refuses the statement.',
      where: '`timestampdiff(second, entry_time, exit_time)` on the third line.',
      why: 'TIMESTAMPDIFF is MySQL only; PostgreSQL reads second as a column name and has no such function.',
      diagnose: 'The error names a column “second” that does not exist.',
      fix: 'Subtract the timestamps and take extract(epoch from exit_time - entry_time) for seconds.',
      prevent: 'In PostgreSQL, timestamp minus timestamp is an interval; extract epoch from it for a number.',
    },
    {
      name: 'Averaging each stay’s own rate',
      sql: `select p.car_id,
       sum(p.fee_paid) as total_fee_paid,
       round(avg(p.fee_paid / (extract(epoch from p.exit_time - p.entry_time) / 3600)), 2) as avg_hourly_fee,
       (select q.lot_id
        from parking_transactions q
        where q.car_id = p.car_id
        group by q.lot_id
        order by sum(q.exit_time - q.entry_time) desc, q.lot_id
        limit 1) as most_time_lot
from parking_transactions p
group by p.car_id
order by p.car_id;`,
      errorPattern: null,
      differsOn: ['sample', 'many-short-visits'],
      what: 'No error, but cars whose stays have different lengths get a wrong rate.',
      where: 'avg(fee / hours) on the third line.',
      why: 'Every stay counts equally regardless of length: car 3001’s rates 2.00, 3.00 and 2.00 average 2.33, while 10.00 over 4.5 hours is 2.22.',
      diagnose: 'Recompute one car’s rate as total fee over total hours and compare.',
      fix: 'Divide the summed fee by the summed hours.',
      prevent: 'An average of ratios is not the ratio of totals; decide which one the question means.',
    },
  ],
  experiments: [
    {
      name: 'Car 3002 returns to lot 2',
      hypothesis: 'Two more hours in lot 2 make it car 3002’s favourite lot and lower its hourly rate.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into parking_transactions (lot_id, car_id, entry_time, exit_time, fee_paid) values (2, 3002, '2025-05-15 08:00:00', '2025-05-15 10:00:00', 3.00)"],
      changesResult: true,
      why: 'Lot 2 now totals 4.5 hours against lot 3’s 3 hours, and 14.00 over 7.5 hours is 1.87.',
      conclusion: 'Both the favourite lot and the rate are recomputed from totals, so a single new stay can change both.',
    },
    {
      name: 'Drop the lot-number tie-break',
      hypothesis: 'Removing “, q.lot_id” from the subquery’s ORDER BY changes nothing on the sample, because no car has two lots with equal time.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace('desc, q.lot_id', 'desc'),
      changesResult: false,
      why: 'Every car’s lot totals differ (3.5 h vs 1 h, 3 h vs 2.5 h, one lot), so the first row is the same either way.',
      conclusion: 'A tie-break only matters on ties, but without it the answer on tied data would depend on the plan.',
    },
  ],
  teaching: {
    scenario: 'A city parking authority wants a summary for each car: how much it paid, what it effectively paid per hour, and which lot it uses most.',
    statement: 'For each car return car_id, total_fee_paid (sum of all fees), avg_hourly_fee (total fee divided by total hours parked, rounded to 2 decimals) and most_time_lot (the lot where the car spent the most total time). Order by car_id ascending.',
    objective: 'Combine time arithmetic, a ratio of totals and a per-group top-1 lookup in one query.',
    assumptions: [
      'The hourly fee is total fee divided by total hours, not the average of each stay’s rate.',
      'Most time means the largest total over all visits to a lot.',
      'A tie between lots goes to the smaller lot_id.',
      'Every stay has exit_time after entry_time, so total hours is never zero.',
    ],
    intuition: 'Add up money and time per car to get the rate; separately, add up time per car and lot and take the biggest lot.',
    construction: ['Group stays by car.', 'Sum the fees.', 'Sum the stay intervals, convert to hours, divide and round.', 'In a correlated subquery, group the car’s stays by lot, order by total time and take one.', 'Order by car_id.'],
    processing: 'FROM parking_transactions → GROUP BY car → SUM fee, SUM interval → subquery per car (WHERE car → GROUP BY lot → ORDER BY total → LIMIT 1) → SELECT → ORDER BY car_id.',
    complexity: 'One grouping pass over the stays plus one small grouped subquery per car: about O(n) for few lots per car.',
    mistakes: ['Averaging per-stay rates instead of dividing totals.', 'Picking the lot with the longest single stay.', 'Using TIMESTAMPDIFF, which PostgreSQL lacks.', 'Calling round(double precision, 2), which PostgreSQL refuses.'],
    hints: ['What type do you get from exit_time - entry_time?', 'How many seconds are in an hour?', 'Why must the subquery group by lot before ordering?'],
    edgeCases: ['A single short stay gives a fractional number of hours.', 'Several short visits can outweigh one long stay.', 'An overnight stay across a month end.', 'Rounding like 3.333 to 3.33.', 'No stays: empty.'],
    postgresNotes: [
      "MySQL's TIMESTAMPDIFF(SECOND, a, b) becomes extract(epoch from b - a) in PostgreSQL.",
      'round(x, 2) needs a numeric x in PostgreSQL; extract returns numeric from version 14, but a double precision value must be cast with ::numeric first.',
      'Timestamp minus timestamp is an interval in PostgreSQL, and intervals can be summed directly with SUM.',
    ],
    practice: 'Add a column with the total hours each car parked, rounded to one decimal.',
  },
};
