import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.month,
       round(coalesce((select sum(ar.ride_distance)
                         from accepted_rides ar
                         join rides r on r.ride_id = ar.ride_id
                        where r.requested_at >= make_date(2020, m.month, 1)
                          and r.requested_at < make_date(2020, m.month, 1) + interval '3 months'), 0) / 3.0, 2) as average_ride_distance,
       round(coalesce((select sum(ar.ride_duration)
                         from accepted_rides ar
                         join rides r on r.ride_id = ar.ride_id
                        where r.requested_at >= make_date(2020, m.month, 1)
                          and r.requested_at < make_date(2020, m.month, 1) + interval '3 months'), 0) / 3.0, 2) as average_ride_duration
from generate_series(1, 10) as m(month)
order by m.month;`;

export const hopperRollingRideAverages: SqlProblemDef = {
  id: 'hopper-rolling-ride-averages',
  title: 'Three-month rolling ride distance and duration in 2020',
  catalogueIds: ['lc1651'],
  interpreted: false,
  area: 12,
  concepts: ['generate_series makes the ten window starts', 'a three-month half-open date range', 'COALESCE turns an empty SUM into 0', 'divide by 3 as a decimal and round to 2 places'],
  tables: [
    {
      name: 'drivers',
      meaning: 'Drivers of a ride-hailing company and the day each one joined.',
      columns: [
        { name: 'driver_id', type: 'integer', primaryKey: true, meaning: 'Driver number.' },
        { name: 'join_date', type: 'date', meaning: 'The day the driver joined the company.' },
      ],
    },
    {
      name: 'rides',
      meaning: 'Every ride a passenger asked for, accepted or not.',
      columns: [
        { name: 'ride_id', type: 'integer', primaryKey: true, meaning: 'Ride request number.' },
        { name: 'user_id', type: 'integer', meaning: 'The passenger who asked for the ride.' },
        { name: 'requested_at', type: 'date', meaning: 'The day the ride was requested; a ride belongs to this day’s month.' },
      ],
    },
    {
      name: 'accepted_rides',
      meaning: 'The ride requests a driver accepted, with the trip’s length and time.',
      columns: [
        { name: 'ride_id', type: 'integer', primaryKey: true, references: 'rides.ride_id', meaning: 'The accepted ride request.' },
        { name: 'driver_id', type: 'integer', references: 'drivers.driver_id', meaning: 'The driver who accepted it.' },
        { name: 'ride_distance', type: 'integer', meaning: 'Trip length in kilometres.' },
        { name: 'ride_duration', type: 'integer', meaning: 'Trip time in minutes.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Accepted rides are spread over 2020 with empty months in between; January–March totals 37 km and 72 minutes (12.33 and 24.00). An unaccepted request and rides from December 2019 and January 2021 must not count.',
      rows: {
        drivers: [
          [1, '2019-09-14'],
          [2, '2020-02-03'],
          [3, '2020-06-21'],
        ],
        rides: [
          [501, 61, '2019-12-20'],
          [502, 62, '2020-01-10'],
          [503, 63, '2020-02-14'],
          [504, 61, '2020-02-27'],
          [505, 64, '2020-03-30'],
          [506, 62, '2020-05-05'],
          [507, 63, '2020-07-19'],
          [508, 64, '2020-10-08'],
          [509, 61, '2020-12-31'],
          [510, 62, '2021-01-02'],
        ],
        accepted_rides: [
          [501, 1, 40, 60],
          [502, 1, 10, 25],
          [503, 2, 20, 31],
          [505, 1, 7, 16],
          [506, 2, 12, 20],
          [507, 3, 30, 45],
          [508, 3, 5, 14],
          [509, 2, 16, 33],
          [510, 1, 50, 70],
        ],
      },
    },
    {
      id: 'year-edges',
      name: 'Rides only on the edges of the year',
      why: 'One ride on 1 January 2020 and one on 31 December 2020 count; rides on 31 December 2019 and 1 January 2021 do not. Each window still divides by 3, so a single 9 km ride gives 3.00, not 9.',
      rows: {
        drivers: [[31, '2019-06-01']],
        rides: [
          [601, 71, '2019-12-31'],
          [602, 72, '2020-01-01'],
          [603, 73, '2020-06-15'],
          [604, 71, '2020-12-31'],
          [605, 72, '2021-01-01'],
        ],
        accepted_rides: [
          [601, 31, 100, 100],
          [602, 31, 9, 10],
          [604, 31, 3, 4],
          [605, 31, 100, 100],
        ],
      },
    },
    {
      id: 'no-data',
      name: 'No drivers and no rides',
      why: 'With every table empty, all ten windows must still be listed, each with averages of 0.00.',
      rows: { drivers: [], rides: [], accepted_rides: [] },
    },
  ],
  fixedRows: 10,
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'The FROM clause has a comma join, a subquery or a function call, which this trace does not take apart.',
  expected: {
    sample: {
      columns: ['month', 'average_ride_distance', 'average_ride_duration'],
      rows: [[1, '12.33', '24.00'], [2, '9.00', '15.67'], [3, '6.33', '12.00'], [4, '4.00', '6.67'], [5, '14.00', '21.67'], [6, '10.00', '15.00'], [7, '10.00', '15.00'], [8, '1.67', '4.67'], [9, '1.67', '4.67'], [10, '7.00', '15.67']],
    },
    'year-edges': {
      columns: ['month', 'average_ride_distance', 'average_ride_duration'],
      rows: [[1, '3.00', '3.33'], [2, '0.00', '0.00'], [3, '0.00', '0.00'], [4, '0.00', '0.00'], [5, '0.00', '0.00'], [6, '0.00', '0.00'], [7, '0.00', '0.00'], [8, '0.00', '0.00'], [9, '0.00', '0.00'], [10, '1.00', '1.33']],
    },
    'no-data': {
      columns: ['month', 'average_ride_distance', 'average_ride_duration'],
      rows: [[1, '0.00', '0.00'], [2, '0.00', '0.00'], [3, '0.00', '0.00'], [4, '0.00', '0.00'], [5, '0.00', '0.00'], [6, '0.00', '0.00'], [7, '0.00', '0.00'], [8, '0.00', '0.00'], [9, '0.00', '0.00'], [10, '0.00', '0.00']],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the first month of each three-month window.',
      why: 'The question names each window by its starting month number.',
      how: 'Month 1 stands for January–March, month 10 for October–December.',
      alternatives: 'A label such as 2020-01..2020-03 would be clearer but is not the asked format.',
      tradeoff: 'A plain number keeps the answer easy to sort and compare.',
      when: 'Rolling-window reports that name a window by its start.',
    },
    {
      line: 2,
      what: 'Starts the distance figure: the window’s total distance, or 0 if it has no rides.',
      why: 'The average is defined as the three-month total divided by 3, so an empty window must total 0, not NULL.',
      how: 'Window 1 adds rides 502, 503 and 505: 10 + 20 + 7 = 37 km.',
      alternatives: 'avg(ar.ride_distance) would average per ride, which is a different number.',
      tradeoff: 'SUM of no rows is NULL, so COALESCE is needed to print 0.00.',
      when: 'Totals over periods that may be empty.',
    },
    {
      line: 3,
      what: 'Reads the accepted rides, which carry distance and duration.',
      why: 'Only accepted rides were actually driven and have a length and time.',
      how: 'Request 504 has no accepted row, so it adds nothing to window 1 or 2.',
      alternatives: 'Starting from rides with LEFT JOIN accepted_rides gives the same totals.',
      tradeoff: 'Starting from accepted_rides skips unanswered requests at once.',
      when: 'Summing a measure that lives on the accepted record.',
    },
    {
      line: 4,
      what: 'Looks up each accepted ride’s request date.',
      why: 'A ride’s month comes from requested_at in rides.',
      how: 'Ride 505 joins to its request of 2020-03-30, which is inside window 1.',
      alternatives: 'A correlated EXISTS on rides with the same date range.',
      tradeoff: 'The inner join is direct because every accepted ride has a request.',
      when: 'When the measure and its date are in different tables.',
    },
    {
      line: 5,
      what: 'Keeps rides requested on or after the window’s first day.',
      why: 'This is the lower end and keeps December 2019 out of window 1.',
      how: 'Ride 501 (2019-12-20, 40 km) does not count for window 1.',
      alternatives: 'extract(year …) and extract(month …) between m.month and m.month + 2.',
      tradeoff: 'A plain range uses dates as they are and works across year ends.',
      when: 'Any period filter on a date.',
    },
    {
      line: 6,
      what: 'Keeps rides before the day three months later, then divides the total by 3.0 and rounds.',
      why: 'The window is three whole months, and the average is always total / 3 to two decimals.',
      how: "For month 10 the end is 2021-01-01, so ride 510 (2021-01-02) is left out; window 1: 37 / 3.0 = 12.33.",
      alternatives: "make_date(2020, m.month, 1) + interval '3 months - 1 day' with <= names the last day instead.",
      tradeoff: 'Dividing by 3.0 keeps the decimals; dividing by 3 would truncate the integer total.',
      when: 'Rolling sums turned into per-month averages.',
    },
    {
      line: 7,
      what: 'Starts the duration figure the same way, with ride_duration.',
      why: 'The duration average follows exactly the same rule as the distance average.',
      how: 'Window 1 adds 25 + 31 + 16 = 72 minutes.',
      alternatives: 'A window-function query can compute both totals from one monthly summary.',
      tradeoff: 'Repeating the subquery is longer but keeps each column independent and simple.',
      when: 'Several measures over the same periods.',
    },
    {
      line: 8,
      what: 'Reads the accepted rides again, for their durations.',
      why: 'Each subquery is self-contained, so it needs its own FROM.',
      how: 'The same rides 502, 503 and 505 are found for window 1.',
      alternatives: 'One monthly CTE shared by both columns avoids the repetition.',
      tradeoff: 'Duplication here buys a query the beginner can read top to bottom.',
      when: 'Small reports where clarity beats brevity.',
    },
    {
      line: 9,
      what: 'Looks up each accepted ride’s request date for the duration total.',
      why: 'The month comes from rides, as for distance.',
      how: 'Ride 503 joins to its request of 2020-02-14.',
      alternatives: 'A correlated EXISTS on rides.',
      tradeoff: 'Same join as in the distance subquery, so both columns cover the same rides.',
      when: 'Keeping two measures consistent.',
    },
    {
      line: 10,
      what: 'Keeps rides requested on or after the window’s first day.',
      why: 'The lower end of the window, identical to the distance column.',
      how: 'Window 2 starts on 2020-02-01, so ride 502 of January is excluded.',
      alternatives: "date_trunc('month', r.requested_at) between two month starts.",
      tradeoff: 'Identical conditions in both subqueries are easy to check side by side.',
      when: 'Any period filter on a date.',
    },
    {
      line: 11,
      what: 'Keeps rides before the window’s end, divides by 3.0 and rounds.',
      why: 'Same window and same averaging rule as distance.',
      how: 'Window 2 covers February–April: 31 + 16 = 47 minutes, 47 / 3.0 = 15.67.',
      alternatives: 'round(… / 3, 2) on an integer total would give 15.00.',
      tradeoff: 'The decimal divisor keeps the fraction that ROUND then trims to two places.',
      when: 'Averages that must keep decimals.',
    },
    {
      line: 12,
      what: 'Generates the ten window starts, 1 to 10.',
      why: 'The last window, October–December, starts in month 10; no table lists these numbers.',
      how: 'generate_series(1, 10) gives ten rows before any summing.',
      alternatives: 'A recursive CTE counting from 1 to 10 is the MySQL 8 way.',
      tradeoff: 'generate_series is PostgreSQL-specific but one line long.',
      when: 'Reports over a fixed list of periods.',
    },
    {
      line: 13,
      what: 'Sorts by the starting month and ends the statement.',
      why: 'The question asks for the windows in ascending month order.',
      how: 'Rows come out from window 1 to window 10.',
      alternatives: 'order by 1 sorts by the first column.',
      tradeoff: 'Only ORDER BY guarantees the order of the result.',
      when: 'Whenever order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Monthly totals and a window function',
      sql: `with monthly as (
  select m.month,
         coalesce(sum(ar.ride_distance), 0) as dist,
         coalesce(sum(ar.ride_duration), 0) as dur
  from generate_series(1, 12) as m(month)
  left join rides r on r.requested_at >= make_date(2020, m.month, 1)
                   and r.requested_at < make_date(2020, m.month, 1) + interval '1 month'
  left join accepted_rides ar on ar.ride_id = r.ride_id
  group by m.month
),
rolling as (
  select month,
         sum(dist) over (order by month rows between current row and 2 following) as dist3,
         sum(dur) over (order by month rows between current row and 2 following) as dur3
  from monthly
)
select month,
       round(dist3 / 3.0, 2) as average_ride_distance,
       round(dur3 / 3.0, 2) as average_ride_duration
from rolling
where month <= 10
order by month;`,
      verdict: 'equivalent',
      explanation: 'Totals per month first, then a window frame adds each month and the next two; months 11 and 12 are dropped only after the window has used them.',
      readability: 'The usual shape of rolling-window answers; needs CTEs and a window frame.',
      performance: 'Reads the rides once instead of twenty times; irrelevant for one year, better for many.',
      prefer: 'This for long series or many measures; the reference to learn the idea.',
    },
    {
      name: 'Average per ride instead of per month',
      sql: `select m.month,
       round(coalesce((select avg(ar.ride_distance)
                         from accepted_rides ar
                         join rides r on r.ride_id = ar.ride_id
                        where r.requested_at >= make_date(2020, m.month, 1)
                          and r.requested_at < make_date(2020, m.month, 1) + interval '3 months'), 0), 2) as average_ride_distance,
       round(coalesce((select avg(ar.ride_duration)
                         from accepted_rides ar
                         join rides r on r.ride_id = ar.ride_id
                        where r.requested_at >= make_date(2020, m.month, 1)
                          and r.requested_at < make_date(2020, m.month, 1) + interval '3 months'), 0), 2) as average_ride_duration
from generate_series(1, 10) as m(month)
order by m.month;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edges'],
      explanation: 'AVG divides by the number of rides; the question divides the three-month total by 3 months.',
      readability: 'Reads naturally as "average", which is why it is tempting.',
      performance: 'Same.',
      prefer: 'The reference: the definition says total / 3.',
    },
  ],
  debugging: [
    {
      name: 'MySQL DATE_ADD with INTERVAL 3 MONTH',
      sql: `select m.month,
       (select sum(ar.ride_distance)
          from accepted_rides ar
          join rides r on r.ride_id = ar.ride_id
         where r.requested_at >= make_date(2020, m.month, 1)
           and r.requested_at < date_add(make_date(2020, m.month, 1), interval 3 month)) / 3.0 as average_ride_distance
from generate_series(1, 10) as m(month);`,
      errorPattern: 'syntax error at or near "3"',
      what: 'PostgreSQL refuses the statement.',
      where: '`interval 3 month` inside date_add(…).',
      why: "MySQL writes INTERVAL 3 MONTH; PostgreSQL wants the amount quoted (interval '3 months') and adds it with +.",
      diagnose: 'A syntax error pointing at the 3 after INTERVAL.',
      fix: "Write make_date(2020, m.month, 1) + interval '3 months'.",
      prevent: "Translate MySQL date arithmetic: DATE_ADD(d, INTERVAL n MONTH) → d + interval 'n months'.",
    },
    {
      name: 'Integer division by 3',
      sql: `select m.month,
       round(coalesce((select sum(ar.ride_distance)
                         from accepted_rides ar
                         join rides r on r.ride_id = ar.ride_id
                        where r.requested_at >= make_date(2020, m.month, 1)
                          and r.requested_at < make_date(2020, m.month, 1) + interval '3 months'), 0) / 3, 2) as average_ride_distance,
       round(coalesce((select sum(ar.ride_duration)
                         from accepted_rides ar
                         join rides r on r.ride_id = ar.ride_id
                        where r.requested_at >= make_date(2020, m.month, 1)
                          and r.requested_at < make_date(2020, m.month, 1) + interval '3 months'), 0) / 3, 2) as average_ride_duration
from generate_series(1, 10) as m(month)
order by m.month;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error, but 37 / 3 comes out as 12.00 instead of 12.33.',
      where: '`/ 3` after a SUM of integers.',
      why: 'SUM of integers is a bigint, and bigint / integer in PostgreSQL drops the fraction before ROUND ever sees it.',
      diagnose: 'Every average ends in .00 even when the total is not a multiple of 3.',
      fix: 'Divide by 3.0, or cast the total to numeric.',
      prevent: 'Make one side of a division a decimal whenever the answer can have a fraction.',
    },
  ],
  experiments: [
    {
      name: 'Accept the unanswered February request',
      hypothesis: 'Accepting request 504 (27 February) with 9 km and 15 minutes raises windows 1 and 2 only.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into accepted_rides (ride_id, driver_id, ride_distance, ride_duration) values (504, 2, 9, 15)'],
      changesResult: true,
      why: 'February belongs to the windows starting in January and February (and none other, since December 2019 is not a window).',
      conclusion: 'Each month feeds up to three windows: the ones starting in it and in the two months before.',
    },
    {
      name: 'A ride in January 2021',
      hypothesis: 'An accepted ride requested on 2021-01-20 changes nothing, because window 10 ends on 31 December.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into rides (ride_id, user_id, requested_at) values (511, 63, '2021-01-20')",
        'insert into accepted_rides (ride_id, driver_id, ride_distance, ride_duration) values (511, 3, 25, 40)',
      ],
      changesResult: false,
      why: 'The last window is October–December 2020; its range stops before 2021-01-01.',
      conclusion: 'Only ten windows exist, all inside 2020, so later rides never count.',
    },
  ],
  teaching: {
    scenario: 'A ride-hailing company smooths its 2020 trip figures with three-month rolling averages, to see trends without single-month noise.',
    statement: 'For each three-month window from January–March 2020 to October–December 2020 return month (the window’s first month number), average_ride_distance and average_ride_duration: the total distance and duration of accepted rides requested in those three months, divided by 3 and rounded to 2 decimals. Order by month.',
    objective: 'Build fixed rolling windows with generated starts and date ranges, and average a total over a fixed number of months.',
    assumptions: ['A ride belongs to the month of its request date.', 'The divisor is always 3, even for months with no rides.', 'Only accepted rides have a distance and duration.'],
    intuition: 'Slide a three-month frame from January to October. For each position add up the distance and the duration of every accepted ride inside the frame, then share each total equally over the three months.',
    construction: ['Generate window starts 1 … 10.', 'Sum distances of accepted rides requested in the three months from the start.', 'Treat an empty total as 0.', 'Divide by 3.0 and round; repeat for duration; sort by month.'],
    processing: 'generate_series(1, 10) → per start: SUM over accepted_rides JOIN rides inside a three-month range → COALESCE → / 3.0 → ROUND, for distance and duration → ORDER BY month.',
    complexity: '10 windows × 2 measures × accepted rides: O(20 × a), tiny for one year.',
    mistakes: ['Averaging per ride with AVG.', 'Integer division by 3.', 'Losing windows with no rides.', 'Counting rides from 2019 or 2021.'],
    hints: ['Which months does the window starting in month 10 cover?', 'Is "divide by 3" the same as AVG?', 'What does SUM return when no row matches?'],
    edgeCases: ['A window with no rides: 0.00.', 'A ride on 31 December 2020 counts in window 10.', 'Rides in December 2019 or January 2021 never count.', 'Empty tables: ten rows of 0.00.'],
    postgresNotes: ["MySQL DATE_ADD(d, INTERVAL 3 MONTH) becomes d + interval '3 months'.", 'PostgreSQL round(x, 2) needs a numeric x; dividing by 3.0 gives numeric.', 'MySQL / always returns a decimal; PostgreSQL integer division drops the fraction.'],
    practice: 'Change the windows to two months (January–February to November–December) and return eleven rows.',
  },
};
