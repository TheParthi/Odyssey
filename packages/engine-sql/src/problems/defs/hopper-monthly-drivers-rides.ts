import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.month,
       (select count(*) from drivers d
         where d.join_date < make_date(2020, m.month, 1) + interval '1 month') as active_drivers,
       (select count(*) from accepted_rides ar
          join rides r on r.ride_id = ar.ride_id
         where r.requested_at >= make_date(2020, m.month, 1)
           and r.requested_at < make_date(2020, m.month, 1) + interval '1 month') as accepted_rides
from generate_series(1, 12) as m(month)
order by m.month;`;

export const hopperMonthlyDriversRides: SqlProblemDef = {
  id: 'hopper-monthly-drivers-rides',
  title: 'Drivers on board and rides accepted, every month of 2020',
  catalogueIds: ['lc1635'],
  interpreted: false,
  area: 12,
  concepts: ['generate_series makes all 12 months, even empty ones', 'correlated subqueries count per month', 'a month as a half-open date range', 'a running total as "joined on or before the month end"'],
  tables: [
    {
      name: 'drivers',
      meaning: 'Drivers of a ride-hailing company and the day each one joined.',
      columns: [
        { name: 'driver_id', type: 'integer', primaryKey: true, meaning: 'Driver number.' },
        { name: 'join_date', type: 'date', meaning: 'The day the driver joined the company; drivers never leave in this data.' },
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
      why: 'Driver 1 joined in 2019 and counts from January; driver 5 joined in 2021 and never counts. Two requests were never accepted, and accepted rides from December 2019 and January 2021 are outside the year.',
      rows: {
        drivers: [
          [1, '2019-11-20'],
          [2, '2020-01-15'],
          [3, '2020-04-02'],
          [4, '2020-09-30'],
          [5, '2021-01-05'],
        ],
        rides: [
          [101, 7, '2019-12-28'],
          [102, 8, '2020-01-20'],
          [103, 9, '2020-02-11'],
          [104, 7, '2020-04-05'],
          [105, 8, '2020-04-22'],
          [106, 9, '2020-07-14'],
          [107, 10, '2020-10-03'],
          [108, 7, '2020-11-18'],
          [109, 8, '2021-01-09'],
        ],
        accepted_rides: [
          [101, 1, 12, 25],
          [102, 2, 8, 19],
          [104, 1, 30, 41],
          [105, 3, 5, 11],
          [106, 2, 17, 33],
          [108, 4, 22, 38],
          [109, 5, 9, 20],
        ],
      },
    },
    {
      id: 'month-edges',
      name: 'First and last days of months',
      why: 'A driver joining on 29 February counts in February; rides on 31 March and 31 December count in their months, a ride on 1 January 2021 does not, and January has no driver at all.',
      rows: {
        drivers: [
          [11, '2020-02-29'],
          [12, '2020-03-01'],
          [13, '2020-12-31'],
        ],
        rides: [
          [201, 21, '2020-02-29'],
          [202, 22, '2020-03-31'],
          [203, 21, '2020-12-31'],
          [204, 23, '2021-01-01'],
          [206, 22, '2020-12-01'],
        ],
        accepted_rides: [
          [201, 11, 6, 15],
          [202, 12, 14, 27],
          [203, 13, 3, 9],
          [204, 13, 11, 22],
        ],
      },
    },
    {
      id: 'no-data',
      name: 'No drivers and no rides',
      why: 'With every table empty, all twelve months must still be listed, each with 0 drivers and 0 rides.',
      rows: { drivers: [], rides: [], accepted_rides: [] },
    },
  ],
  fixedRows: 12,
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'The FROM clause has a comma join, a subquery or a function call, which this trace does not take apart.',
  expected: {
    sample: {
      columns: ['month', 'active_drivers', 'accepted_rides'],
      rows: [[1, 2, 1], [2, 2, 0], [3, 2, 0], [4, 3, 2], [5, 3, 0], [6, 3, 0], [7, 3, 1], [8, 3, 0], [9, 4, 0], [10, 4, 0], [11, 4, 1], [12, 4, 0]],
    },
    'month-edges': {
      columns: ['month', 'active_drivers', 'accepted_rides'],
      rows: [[1, 0, 0], [2, 1, 1], [3, 2, 1], [4, 2, 0], [5, 2, 0], [6, 2, 0], [7, 2, 0], [8, 2, 0], [9, 2, 0], [10, 2, 0], [11, 2, 0], [12, 3, 1]],
    },
    'no-data': {
      columns: ['month', 'active_drivers', 'accepted_rides'],
      rows: [[1, 0, 0], [2, 0, 0], [3, 0, 0], [4, 0, 0], [5, 0, 0], [6, 0, 0], [7, 0, 0], [8, 0, 0], [9, 0, 0], [10, 0, 0], [11, 0, 0], [12, 0, 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the month number, 1 for January up to 12 for December.',
      why: 'The answer has exactly one row per month of 2020, identified by its number.',
      how: 'm.month comes from generate_series, so it runs 1, 2, … 12 even in months with no data.',
      alternatives: 'extract(month from …) on ride dates would only produce months that have rides.',
      tradeoff: 'Generating the months is what guarantees that empty months still appear.',
      when: 'Calendar reports that must show every period, busy or not.',
    },
    {
      line: 2,
      what: 'Starts a subquery that counts drivers for the current month.',
      why: 'active_drivers is the number of drivers with the company by the end of that month.',
      how: 'For April the subquery counts drivers 1, 2 and 3, giving 3.',
      alternatives: 'A LEFT JOIN of months to drivers on the same condition, grouped by month, gives the same count.',
      tradeoff: 'A correlated subquery keeps the two counts independent, so neither inflates the other.',
      when: 'Computing several unrelated counts for each row of a driving list.',
    },
    {
      line: 3,
      what: 'Counts a driver if they joined before the first day of the next month.',
      why: 'Joining any day up to and including the month’s last day makes a driver active that month, including drivers who joined before 2020.',
      how: "For September the limit is 2020-10-01, so driver 4 (joined 2020-09-30) counts and September shows 4.",
      alternatives: "d.join_date <= (make_date(2020, m.month, 1) + interval '1 month - 1 day')::date names the last day instead.",
      tradeoff: 'A strict "< first day of next month" works for every month length, February 29 included.',
      when: 'Any "as of the end of the period" count.',
    },
    {
      line: 4,
      what: 'Starts a subquery that counts accepted rides for the current month.',
      why: 'accepted_rides counts the rides accepted from requests made in that month.',
      how: 'For April it finds rides 104 and 105, giving 2.',
      alternatives: 'count(r.ride_id) after LEFT JOINs from months to rides and accepted_rides is the grouped form.',
      tradeoff: 'Starting from accepted_rides means unaccepted requests are never counted.',
      when: 'Counting matching events per period.',
    },
    {
      line: 5,
      what: 'Looks up each accepted ride’s request to find its date.',
      why: 'The month of a ride comes from requested_at, which lives in rides, not in accepted_rides.',
      how: 'Ride 105 joins to its request dated 2020-04-22.',
      alternatives: 'where exists (select 1 from accepted_rides ar where ar.ride_id = r.ride_id) starting from rides.',
      tradeoff: 'An inner join is direct because every accepted ride has a request.',
      when: 'Whenever the fact you count and the date you filter on are in different tables.',
    },
    {
      line: 6,
      what: 'Keeps rides requested on or after the month’s first day.',
      why: 'This is the lower end of the month, and it also shuts out December 2019.',
      how: 'Ride 101 (2019-12-28) is before 2020-01-01, so it never counts for January.',
      alternatives: 'extract(year from r.requested_at) = 2020 and extract(month from r.requested_at) = m.month.',
      tradeoff: 'A plain range can use an index on requested_at; extract on the column cannot.',
      when: 'Filtering a date column to one period.',
    },
    {
      line: 7,
      what: 'Keeps rides requested before the next month’s first day.',
      why: 'This is the upper end, and for December it shuts out January 2021.',
      how: 'For December the limit is 2021-01-01, so ride 109 (2021-01-09) is not counted.',
      alternatives: "date_trunc('month', r.requested_at) = make_date(2020, m.month, 1) states the same in one comparison.",
      tradeoff: 'Half-open ranges never double-count a day that sits on a boundary.',
      when: 'Every month, week or day bucket.',
    },
    {
      line: 8,
      what: 'Generates the twelve month numbers that drive the whole query.',
      why: 'No table lists the months, and months with nothing in them must still appear.',
      how: 'generate_series(1, 12) gives 12 rows, one per month, before any counting.',
      alternatives: 'WITH RECURSIVE months(month) AS (SELECT 1 UNION ALL SELECT month + 1 FROM months WHERE month < 12) is the MySQL 8 way.',
      tradeoff: 'generate_series is PostgreSQL-specific but one line long.',
      when: 'Any report over a fixed list of periods.',
    },
    {
      line: 9,
      what: 'Sorts by month number and ends the statement.',
      why: 'The question asks for the months in order.',
      how: 'Rows come out January (1) to December (12).',
      alternatives: 'order by 1 sorts by the first column.',
      tradeoff: 'Without ORDER BY the order is not guaranteed, even if it looks right.',
      when: 'Whenever order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOINs and GROUP BY for the rides',
      sql: `select m.month,
       (select count(*) from drivers d
         where d.join_date < make_date(2020, m.month, 1) + interval '1 month') as active_drivers,
       count(ar.ride_id) as accepted_rides
from generate_series(1, 12) as m(month)
left join rides r on r.requested_at >= make_date(2020, m.month, 1)
                 and r.requested_at < make_date(2020, m.month, 1) + interval '1 month'
left join accepted_rides ar on ar.ride_id = r.ride_id
group by m.month
order by m.month;`,
      verdict: 'equivalent',
      explanation: 'Each month keeps its row through the LEFT JOINs; count(ar.ride_id) ignores unaccepted requests and the NULL row of an empty month.',
      readability: 'Closer to the usual MySQL solution.',
      performance: 'One join pass instead of one subquery per month; with 12 months either is instant.',
      prefer: 'This when more ride figures are needed per month.',
    },
    {
      name: 'Counting only drivers who joined in 2020',
      sql: `select m.month,
       (select count(*) from drivers d
         where d.join_date >= '2020-01-01'
           and d.join_date < make_date(2020, m.month, 1) + interval '1 month') as active_drivers,
       (select count(*) from accepted_rides ar
          join rides r on r.ride_id = ar.ride_id
         where r.requested_at >= make_date(2020, m.month, 1)
           and r.requested_at < make_date(2020, m.month, 1) + interval '1 month') as accepted_rides
from generate_series(1, 12) as m(month)
order by m.month;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'A driver who joined in 2019 is still with the company in 2020; leaving them out undercounts every month.',
      readability: 'Looks like a sensible "only this year" filter.',
      performance: 'Same.',
      prefer: 'The reference: active means joined by the month end, whenever that was.',
    },
  ],
  debugging: [
    {
      name: 'MySQL MONTH()',
      sql: `select month(r.requested_at) as month, count(*) as accepted_rides
from accepted_rides ar
join rides r on r.ride_id = ar.ride_id
group by month(r.requested_at);`,
      errorPattern: 'function month\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`month(r.requested_at)`.',
      why: 'MONTH() is a MySQL function; PostgreSQL reads the month with extract(month from …).',
      diagnose: 'A "function month(date) does not exist" error.',
      fix: 'Use extract(month from r.requested_at) or a date range per month.',
      prevent: 'Translate MySQL date functions before running them on PostgreSQL.',
    },
    {
      name: 'Counting every request, accepted or not',
      sql: `select m.month,
       (select count(*) from drivers d
         where d.join_date < make_date(2020, m.month, 1) + interval '1 month') as active_drivers,
       (select count(*) from rides r
         where r.requested_at >= make_date(2020, m.month, 1)
           and r.requested_at < make_date(2020, m.month, 1) + interval '1 month') as accepted_rides
from generate_series(1, 12) as m(month)
order by m.month;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edges'],
      what: 'No error, but months with unanswered requests show too many rides.',
      where: 'The second subquery reads rides without accepted_rides.',
      why: 'rides holds every request; only the ones in accepted_rides were accepted.',
      diagnose: 'February shows 1 in the sample although request 103 was never accepted.',
      fix: 'Join accepted_rides to rides and count those.',
      prevent: 'Check which table actually records the event you are asked to count.',
    },
    {
      name: 'Matching the month number without the year',
      sql: `select m.month,
       (select count(*) from drivers d
         where d.join_date < make_date(2020, m.month, 1) + interval '1 month') as active_drivers,
       (select count(*) from accepted_rides ar
          join rides r on r.ride_id = ar.ride_id
         where extract(month from r.requested_at) = m.month) as accepted_rides
from generate_series(1, 12) as m(month)
order by m.month;`,
      errorPattern: null,
      differsOn: ['sample', 'month-edges'],
      what: 'No error, but rides from other years are added to the same month number.',
      where: '`extract(month from r.requested_at) = m.month` with no year condition.',
      why: 'December 2019 and January 2021 have month numbers 12 and 1 too.',
      diagnose: 'January and December show more rides than 2020 had.',
      fix: 'Filter on a full date range inside 2020.',
      prevent: 'A month is a month of a particular year; always pin the year.',
    },
  ],
  experiments: [
    {
      name: 'A new driver joins in mid-June',
      hypothesis: 'A driver joining on 2020-06-15 raises active_drivers by 1 from June to December only.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into drivers (driver_id, join_date) values (6, '2020-06-15')"],
      changesResult: true,
      why: 'The driver joined before the end of June, so June and every later month count them.',
      conclusion: 'active_drivers is a running total of joins up to each month end.',
    },
    {
      name: 'An accepted ride from 2021',
      hypothesis: 'Adding an accepted ride requested in February 2021 changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into rides (ride_id, user_id, requested_at) values (110, 9, '2021-02-02')",
        'insert into accepted_rides (ride_id, driver_id, ride_distance, ride_duration) values (110, 5, 4, 9)',
      ],
      changesResult: false,
      why: 'Its request date is outside every 2020 month range.',
      conclusion: 'The date range keeps other years out without any extra year check.',
    },
  ],
  teaching: {
    scenario: 'A ride-hailing company reviews 2020: for each month, how many drivers were on its books and how many ride requests drivers accepted.',
    statement: 'For each month 1 to 12 of 2020 return month, active_drivers (drivers who joined on or before the last day of that month) and accepted_rides (accepted rides whose request was made in that month), ordered by month. Every month appears, even with zeros.',
    objective: 'Generate a fixed list of periods and compute independent counts for each with correlated subqueries.',
    assumptions: ['Drivers never leave, so a driver is active from their join date onwards.', 'A ride belongs to the month of its request date.', 'Every accepted ride has a matching request in rides.'],
    intuition: 'Write the twelve months down first, then for each month ask two separate questions: how many drivers had joined by its end, and how many accepted rides were requested inside it.',
    construction: ['Generate months 1 … 12.', 'Count drivers who joined before the next month’s first day.', 'Count accepted rides requested inside the month.', 'Sort by month.'],
    processing: 'generate_series(1, 12) → for each month, two correlated subqueries (drivers; accepted_rides JOIN rides) → SELECT → ORDER BY month.',
    complexity: '12 months × (drivers + accepted rides) checks: O(12 × (d + a)), tiny for a year of data.',
    mistakes: ['Grouping rides by month and losing months with no rides.', 'Counting requests that were never accepted.', 'Forgetting drivers who joined before 2020.', 'Matching month numbers without the year.'],
    hints: ['Where do the twelve months come from if no table lists them?', 'Which drivers are active in March?', 'Which table says a ride was accepted, and which one has its date?'],
    edgeCases: ['A month with no rides: 0.', 'A driver joining on a month’s last day counts that month.', 'Rides in December 2019 or January 2021 are excluded.', 'Empty tables: twelve rows of zeros.'],
    postgresNotes: ['MySQL MONTH(d) and YEAR(d) become extract(month from d) and extract(year from d).', "MySQL DATE_ADD(d, INTERVAL 1 MONTH) becomes d + interval '1 month'.", 'PostgreSQL generates the months with generate_series; MySQL needs a recursive CTE or a typed-out list.'],
    practice: 'Add a third column, new_drivers, with the number of drivers who joined during each month of 2020.',
  },
};
