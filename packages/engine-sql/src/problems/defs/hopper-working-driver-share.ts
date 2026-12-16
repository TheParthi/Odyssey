import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.month,
       coalesce(round(100.0 * (select count(distinct ar.driver_id)
                                 from accepted_rides ar
                                 join rides r on r.ride_id = ar.ride_id
                                where r.requested_at >= make_date(2020, m.month, 1)
                                  and r.requested_at < make_date(2020, m.month, 1) + interval '1 month')
                     / nullif((select count(*) from drivers d
                                where d.join_date < make_date(2020, m.month, 1) + interval '1 month'), 0), 2), 0.00) as working_percentage
from generate_series(1, 12) as m(month)
order by m.month;`;

export const hopperWorkingDriverShare: SqlProblemDef = {
  id: 'hopper-working-driver-share',
  title: 'Share of drivers who worked, every month of 2020',
  catalogueIds: ['lc1645'],
  interpreted: false,
  area: 12,
  concepts: ['generate_series makes all 12 months', 'COUNT(DISTINCT driver) counts a busy driver once', 'NULLIF avoids dividing by zero, COALESCE turns it into 0', 'decimal division and ROUND to 2 places'],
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
      why: 'January: driver 1 accepts two rides but is one of two available drivers (50.00). March: 2 of 3 drivers work (66.67). June: 1 of 3 (33.33). September: 3 of 4 (75.00). Rides from 2019 and 2021 are ignored.',
      rows: {
        drivers: [
          [1, '2019-10-03'],
          [2, '2020-01-08'],
          [3, '2020-03-17'],
          [4, '2020-08-21'],
          [5, '2021-02-01'],
        ],
        rides: [
          [301, 41, '2020-01-12'],
          [302, 42, '2020-01-25'],
          [303, 43, '2020-03-05'],
          [304, 41, '2020-03-20'],
          [305, 44, '2020-03-28'],
          [306, 42, '2020-06-10'],
          [307, 43, '2020-09-02'],
          [308, 41, '2020-09-14'],
          [309, 44, '2020-09-30'],
          [310, 45, '2019-12-30'],
          [311, 42, '2021-01-04'],
        ],
        accepted_rides: [
          [301, 1, 7, 18],
          [302, 1, 15, 29],
          [303, 2, 4, 12],
          [304, 3, 21, 37],
          [306, 1, 9, 20],
          [307, 4, 13, 26],
          [308, 2, 6, 14],
          [309, 3, 18, 31],
          [310, 1, 10, 22],
          [311, 2, 8, 17],
        ],
      },
    },
    {
      id: 'late-start',
      name: 'No drivers until the end of May',
      why: 'January to April have no available driver and must show 0.00, not an error or NULL. The first driver joins on 31 May and works that day (100.00); in July driver 22 accepts two rides and two of three drivers work (66.67).',
      rows: {
        drivers: [
          [21, '2020-05-31'],
          [22, '2020-07-01'],
          [23, '2020-07-19'],
        ],
        rides: [
          [401, 51, '2020-05-31'],
          [402, 52, '2020-07-02'],
          [403, 53, '2020-07-25'],
          [404, 51, '2020-07-26'],
          [405, 52, '2020-11-11'],
        ],
        accepted_rides: [
          [401, 21, 5, 13],
          [402, 22, 11, 24],
          [403, 22, 3, 8],
          [404, 23, 16, 30],
          [405, 21, 12, 25],
        ],
      },
    },
    {
      id: 'no-data',
      name: 'No drivers and no rides',
      why: 'With every table empty, all twelve months must still be listed, each with a working percentage of 0.00.',
      rows: { drivers: [], rides: [], accepted_rides: [] },
    },
  ],
  fixedRows: 12,
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'The FROM clause has a comma join, a subquery or a function call, which this trace does not take apart.',
  expected: {
    sample: {
      columns: ['month', 'working_percentage'],
      rows: [[1, '50.00'], [2, '0.00'], [3, '66.67'], [4, '0.00'], [5, '0.00'], [6, '33.33'], [7, '0.00'], [8, '0.00'], [9, '75.00'], [10, '0.00'], [11, '0.00'], [12, '0.00']],
    },
    'late-start': {
      columns: ['month', 'working_percentage'],
      rows: [[1, '0.00'], [2, '0.00'], [3, '0.00'], [4, '0.00'], [5, '100.00'], [6, '0.00'], [7, '66.67'], [8, '0.00'], [9, '0.00'], [10, '0.00'], [11, '33.33'], [12, '0.00']],
    },
    'no-data': {
      columns: ['month', 'working_percentage'],
      rows: [[1, '0.00'], [2, '0.00'], [3, '0.00'], [4, '0.00'], [5, '0.00'], [6, '0.00'], [7, '0.00'], [8, '0.00'], [9, '0.00'], [10, '0.00'], [11, '0.00'], [12, '0.00']],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the month number, 1 for January up to 12 for December.',
      why: 'The answer has exactly one row for every month of 2020.',
      how: 'm.month comes from generate_series, so all twelve months appear, including the empty ones.',
      alternatives: 'Grouping rides by extract(month …) would lose months without rides.',
      tradeoff: 'Generating the months costs nothing and guarantees the fixed twelve rows.',
      when: 'Any report over a fixed calendar.',
    },
    {
      line: 2,
      what: 'Starts the percentage: 100 times the number of different drivers who worked that month.',
      why: 'A working driver is one who accepted at least one ride requested in the month, counted once however many rides they took.',
      how: 'In January driver 1 accepted rides 301 and 302, so count(distinct driver_id) is 1, not 2.',
      alternatives: 'count(*) would count rides, which overstates the share when one driver is busy.',
      tradeoff: 'Writing 100.0 makes the arithmetic decimal, so 2 / 3 does not collapse to 0.',
      when: 'Any "share of people who did something" measure.',
    },
    {
      line: 3,
      what: 'Reads the accepted rides, the record of who worked.',
      why: 'Only accepted rides show a driver actually working.',
      how: 'Request 305 has no accepted row, so it plays no part.',
      alternatives: 'Starting from rides and testing EXISTS in accepted_rides gives the same set.',
      tradeoff: 'Starting from accepted_rides directly avoids counting unanswered requests.',
      when: 'Counting events recorded in their own table.',
    },
    {
      line: 4,
      what: 'Looks up each accepted ride’s request date.',
      why: 'The month of a ride comes from requested_at in rides.',
      how: 'Ride 304 joins to its request of 2020-03-20.',
      alternatives: 'A correlated EXISTS on rides with the same date range.',
      tradeoff: 'The join is direct because every accepted ride has a request.',
      when: 'When the counted fact and its date are in different tables.',
    },
    {
      line: 5,
      what: 'Keeps rides requested on or after the first day of the month.',
      why: 'This is the lower end of the month and keeps out December 2019.',
      how: 'Ride 310 (2019-12-30) never counts for January 2020.',
      alternatives: 'extract(year …) = 2020 and extract(month …) = m.month.',
      tradeoff: 'A plain date range can use an index; functions on the column cannot.',
      when: 'Filtering any date to a period.',
    },
    {
      line: 6,
      what: 'Keeps rides requested before the first day of the next month.',
      why: 'This is the upper end; for December it keeps out January 2021.',
      how: 'Ride 311 (2021-01-04) never counts for December.',
      alternatives: "date_trunc('month', r.requested_at) = make_date(2020, m.month, 1).",
      tradeoff: 'Half-open ranges work for every month length without listing last days.',
      when: 'Month, week or day buckets.',
    },
    {
      line: 7,
      what: 'Divides by the number of available drivers, turning 0 into NULL first.',
      why: 'Available drivers are those who joined by the month end; dividing by 0 would be an error.',
      how: 'March has drivers 1, 2 and 3 available, so the share is 100.0 × 2 / 3.',
      alternatives: 'CASE WHEN available = 0 THEN 0 ELSE … END makes the zero rule explicit.',
      tradeoff: 'NULLIF is short; the CASE form repeats the subquery.',
      when: 'Any ratio whose denominator can be zero.',
    },
    {
      line: 8,
      what: 'Finishes the driver count, rounds to 2 places and replaces a NULL with 0.00.',
      why: 'The question asks for two decimals and 0 when no driver is available.',
      how: 'March rounds 66.666… to 66.67; in the late-start case January has no driver, NULLIF gives NULL and COALESCE gives 0.00.',
      alternatives: 'round(…, 2) works on numeric; a double precision value would need ::numeric first.',
      tradeoff: 'Placing COALESCE outside ROUND means a real 0 and a missing denominator both print as 0.00.',
      when: 'Percentages with a fixed number of decimals.',
    },
    {
      line: 9,
      what: 'Generates the twelve month numbers that drive the query.',
      why: 'No table lists the months, and months with no drivers or rides must still appear.',
      how: 'generate_series(1, 12) gives one row per month.',
      alternatives: 'A recursive CTE counting from 1 to 12 is the MySQL 8 way.',
      tradeoff: 'generate_series is PostgreSQL-specific but one line long.',
      when: 'Reports over a fixed list of periods.',
    },
    {
      line: 10,
      what: 'Sorts by month number and ends the statement.',
      why: 'The question asks for the months in ascending order.',
      how: 'Rows come out from month 1 to month 12.',
      alternatives: 'order by 1 sorts by the first column.',
      tradeoff: 'Only ORDER BY guarantees the order of the result.',
      when: 'Whenever order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'CASE for the zero rule',
      sql: `select m.month,
       case when (select count(*) from drivers d
                   where d.join_date < make_date(2020, m.month, 1) + interval '1 month') = 0 then 0.00
            else round(100.0 * (select count(distinct ar.driver_id)
                                  from accepted_rides ar
                                  join rides r on r.ride_id = ar.ride_id
                                 where r.requested_at >= make_date(2020, m.month, 1)
                                   and r.requested_at < make_date(2020, m.month, 1) + interval '1 month')
                       / (select count(*) from drivers d
                           where d.join_date < make_date(2020, m.month, 1) + interval '1 month'), 2)
       end as working_percentage
from generate_series(1, 12) as m(month)
order by m.month;`,
      verdict: 'equivalent',
      explanation: 'Tests for zero available drivers first and only divides otherwise.',
      readability: 'The rule "0 when nobody is available" is visible, at the cost of repeating the subquery.',
      performance: 'The driver count runs twice per month; trivial for twelve months.',
      prefer: 'This when explaining the rule; NULLIF and COALESCE when brevity matters.',
    },
    {
      name: 'Counting rides instead of drivers',
      sql: `select m.month,
       coalesce(round(100.0 * (select count(*)
                                 from accepted_rides ar
                                 join rides r on r.ride_id = ar.ride_id
                                where r.requested_at >= make_date(2020, m.month, 1)
                                  and r.requested_at < make_date(2020, m.month, 1) + interval '1 month')
                     / nullif((select count(*) from drivers d
                                where d.join_date < make_date(2020, m.month, 1) + interval '1 month'), 0), 2), 0.00) as working_percentage
from generate_series(1, 12) as m(month)
order by m.month;`,
      verdict: 'differs',
      differsOn: ['sample', 'late-start'],
      explanation: 'A driver who accepts two rides is counted twice, so January in the sample shows 100.00 instead of 50.00.',
      readability: 'Differs from the reference by one word.',
      performance: 'Same.',
      prefer: 'The reference: the share is of drivers, not rides.',
    },
  ],
  debugging: [
    {
      name: 'Rounding a double precision value',
      sql: `select m.month,
       round((100.0 * (select count(distinct ar.driver_id) from accepted_rides ar)
             / nullif((select count(*) from drivers d), 0))::float, 2) as working_percentage
from generate_series(1, 12) as m(month);`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(…::float, 2)`.',
      why: 'PostgreSQL only has round(numeric, integer); there is no two-argument round for double precision.',
      diagnose: 'A "function round(double precision, integer) does not exist" error.',
      fix: 'Keep the value numeric (100.0 already is) or cast with ::numeric before rounding.',
      prevent: 'Use numeric for percentages and money in PostgreSQL.',
    },
    {
      name: 'Integer division',
      sql: `select m.month,
       coalesce(round(100 * (select count(distinct ar.driver_id)
                               from accepted_rides ar
                               join rides r on r.ride_id = ar.ride_id
                              where r.requested_at >= make_date(2020, m.month, 1)
                                and r.requested_at < make_date(2020, m.month, 1) + interval '1 month')
                     / nullif((select count(*) from drivers d
                                where d.join_date < make_date(2020, m.month, 1) + interval '1 month'), 0), 2), 0.00) as working_percentage
from generate_series(1, 12) as m(month)
order by m.month;`,
      errorPattern: null,
      differsOn: ['sample', 'late-start'],
      what: 'No error, but two thirds comes out as 66.00 instead of 66.67.',
      where: '`100 * count(…) / count(*)`: every part is an integer.',
      why: 'PostgreSQL divides two integers without a fraction: 200 / 3 is 66.',
      diagnose: 'Percentages that should have decimals all end in .00.',
      fix: 'Write 100.0, or cast one side to numeric.',
      prevent: 'Before dividing counts, make one side a decimal.',
    },
  ],
  experiments: [
    {
      name: 'A new driver who never works',
      hypothesis: 'Adding a driver who joined on 2020-01-01 and accepts no rides lowers every non-zero month.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into drivers (driver_id, join_date) values (6, '2020-01-01')"],
      changesResult: true,
      why: 'The denominator grows by one in every month while the number of working drivers stays the same: January drops from 50.00 to 33.33.',
      conclusion: 'Available drivers count whether or not they work.',
    },
    {
      name: 'Driver 3 accepts the unanswered March request',
      hypothesis: 'Driver 3 already worked in March, so one more accepted ride changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into accepted_rides (ride_id, driver_id, ride_distance, ride_duration) values (305, 3, 9, 19)'],
      changesResult: false,
      why: 'count(distinct driver_id) for March is still 2: drivers 2 and 3.',
      conclusion: 'More rides by the same driver do not raise the share of working drivers.',
    },
    {
      name: 'Without COALESCE',
      hypothesis: 'Removing COALESCE shows NULL instead of 0.00 in the months with no available driver.',
      caseId: 'late-start',
      before: REFERENCE,
      after: `select m.month,
       round(100.0 * (select count(distinct ar.driver_id)
                        from accepted_rides ar
                        join rides r on r.ride_id = ar.ride_id
                       where r.requested_at >= make_date(2020, m.month, 1)
                         and r.requested_at < make_date(2020, m.month, 1) + interval '1 month')
            / nullif((select count(*) from drivers d
                       where d.join_date < make_date(2020, m.month, 1) + interval '1 month'), 0), 2) as working_percentage
from generate_series(1, 12) as m(month)
order by m.month;`,
      changesResult: true,
      why: 'NULLIF turns the zero denominator into NULL, and anything divided by NULL is NULL.',
      conclusion: 'NULLIF avoids the division error; COALESCE then supplies the 0 the question asks for.',
    },
  ],
  teaching: {
    scenario: 'A ride-hailing company wants to see, for each month of 2020, what share of the drivers on its books actually took at least one ride.',
    statement: 'For each month 1 to 12 of 2020 return month and working_percentage = 100 × (drivers who accepted at least one ride requested that month) / (drivers who joined on or before the last day of that month), rounded to 2 decimals; 0 when no driver is available. Order by month.',
    objective: 'Combine a generated month list, a distinct count, a safe division and rounding in one per-month expression.',
    assumptions: ['Drivers never leave, so a driver is available from their join date onwards.', 'A ride belongs to the month of its request date.', 'A driver only accepts rides requested on or after their join date, so working drivers are always available drivers.'],
    intuition: 'For each month ask two questions: how many different drivers took a ride, and how many drivers existed by the month end. Divide, multiply by 100, round, and fall back to 0 when nobody existed.',
    construction: ['Generate months 1 … 12.', 'Count distinct drivers with an accepted ride requested in the month.', 'Count drivers who joined by the month end.', 'Divide safely with NULLIF, round to 2 places, COALESCE to 0.'],
    processing: 'generate_series(1, 12) → per month: distinct working drivers (accepted_rides JOIN rides) and available drivers (drivers) → 100.0 × working / NULLIF(available, 0) → ROUND → COALESCE → ORDER BY month.',
    complexity: '12 months × (accepted rides + drivers) checks: O(12 × (a + d)), tiny for one year.',
    mistakes: ['Counting rides instead of distinct drivers.', 'Integer division that drops the decimals.', 'Dividing by zero in months with no drivers.', 'Rounding a double precision value.'],
    hints: ['Driver 1 took two rides in January: how many working drivers is that?', 'What happens to 100 * 2 / 3 with integers?', 'Which function turns 0 into NULL?'],
    edgeCases: ['No available driver: 0.00.', 'One driver with several rides in a month.', 'A driver joining on the last day of a month and working that day.', 'Empty tables: twelve rows of 0.00.'],
    postgresNotes: ['PostgreSQL integer / integer drops the fraction; MySQL returns a decimal, so write 100.0.', 'PostgreSQL round(x, 2) needs a numeric x.', 'MySQL MONTH() and DATE_ADD become extract(month from …) and + interval in PostgreSQL.'],
    practice: 'Add a column with the number of available drivers, so the percentage can be checked by hand.',
  },
};
