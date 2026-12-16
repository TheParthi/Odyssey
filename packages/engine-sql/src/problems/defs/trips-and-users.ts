import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.request_at as day,
       round(avg(case when t.status <> 'completed' then 1.0 else 0 end), 2) as cancellation_rate
from trips t
join users c on c.users_id = t.client_id and c.banned = 'No'
join users d on d.users_id = t.driver_id and d.banned = 'No'
where t.request_at between date '2013-10-01' and date '2013-10-03'
group by t.request_at
order by day;`;

export const tripsAndUsers: SqlProblemDef = {
  id: 'trips-and-users',
  title: 'Daily cancellation rate without banned users',
  catalogueIds: ['lc262'],
  interpreted: false,
  area: 14,
  concepts: ['joining one table twice in two roles', 'filtering inside ON', 'AVG of a 1/0 flag is a rate', 'integer versus decimal division', 'ROUND on numeric'],
  tables: [
    {
      name: 'users',
      meaning: 'Everyone on a taxi app — riders (clients), drivers and partners — and whether they are banned.',
      columns: [
        { name: 'users_id', type: 'integer', primaryKey: true, meaning: 'User number.' },
        { name: 'banned', type: "text check (banned in ('Yes', 'No'))", meaning: 'Yes if the account is banned.' },
        { name: 'role', type: "text check (role in ('client', 'driver', 'partner'))", meaning: 'What the user does on the app.' },
      ],
    },
    {
      name: 'trips',
      meaning: 'One row per trip request: who asked, which driver took it, and how it ended.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Trip number.' },
        { name: 'client_id', type: 'integer', references: 'users.users_id', meaning: 'The rider who requested it.' },
        { name: 'driver_id', type: 'integer', references: 'users.users_id', meaning: 'The driver assigned.' },
        { name: 'city_id', type: 'integer', meaning: 'City of the trip.' },
        { name: 'status', type: "text check (status in ('completed', 'cancelled_by_driver', 'cancelled_by_client'))", meaning: 'How the trip ended.' },
        { name: 'request_at', type: 'date', meaning: 'Day of the request.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'On 1 October one of three valid trips was cancelled; on 2 October a banned rider’s trip must be ignored, leaving one completed trip; on 3 October both valid trips were cancelled.',
      rows: {
        users: [
          [1, 'No', 'client'],
          [2, 'Yes', 'client'],
          [3, 'No', 'client'],
          [10, 'No', 'driver'],
          [11, 'No', 'driver'],
        ],
        trips: [
          [1, 1, 10, 4, 'completed', '2013-10-01'],
          [2, 3, 11, 4, 'cancelled_by_driver', '2013-10-01'],
          [3, 1, 11, 4, 'completed', '2013-10-01'],
          [4, 2, 10, 4, 'cancelled_by_client', '2013-10-02'],
          [5, 3, 10, 4, 'completed', '2013-10-02'],
          [6, 1, 10, 4, 'cancelled_by_client', '2013-10-03'],
          [7, 3, 11, 4, 'cancelled_by_driver', '2013-10-03'],
        ],
      },
    },
    {
      id: 'edges',
      name: 'Days outside the window and a banned driver',
      why: 'Trips on 30 September and 4 October are outside the window, a banned driver’s trip on 2 October is ignored, and 1 October has no cancellations, so its rate is 0.00, not missing.',
      rows: {
        users: [
          [1, 'No', 'client'],
          [10, 'No', 'driver'],
          [12, 'Yes', 'driver'],
        ],
        trips: [
          [1, 1, 10, 7, 'cancelled_by_client', '2013-09-30'],
          [2, 1, 10, 7, 'completed', '2013-10-01'],
          [3, 1, 10, 7, 'completed', '2013-10-01'],
          [4, 1, 12, 7, 'cancelled_by_driver', '2013-10-02'],
          [5, 1, 10, 7, 'completed', '2013-10-02'],
          [6, 1, 10, 7, 'cancelled_by_driver', '2013-10-04'],
        ],
      },
    },
    {
      id: 'all-banned',
      name: 'Every trip involves a banned user',
      why: 'Each trip has a banned rider or a banned driver, so no trip counts on any day and the answer is empty.',
      rows: {
        users: [
          [1, 'Yes', 'client'],
          [2, 'No', 'client'],
          [10, 'No', 'driver'],
          [11, 'Yes', 'driver'],
        ],
        trips: [
          [1, 1, 10, 2, 'completed', '2013-10-01'],
          [2, 2, 11, 2, 'cancelled_by_client', '2013-10-02'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['day', 'cancellation_rate'],
      rows: [['2013-10-01', '0.33'], ['2013-10-02', '0.00'], ['2013-10-03', '1.00']],
    },
    edges: {
      columns: ['day', 'cancellation_rate'],
      rows: [['2013-10-01', '0.00'], ['2013-10-02', '0.00']],
    },
    'all-banned': {
      columns: ['day', 'cancellation_rate'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the day of the trips as the first column, named day.',
      why: 'The rate is reported per day.',
      how: 'request_at is the grouping column, so it can be shown as it is.',
      alternatives: 'to_char(t.request_at, \'YYYY-MM-DD\') would turn it into text with the same look.',
      tradeoff: 'Keeping the date type lets later steps compare and sort it as a date.',
      when: 'Daily reports keyed by a date column.',
    },
    {
      line: 2,
      what: 'Computes the share of the day’s valid trips that were cancelled, rounded to two decimals.',
      why: 'A cancelled trip counts 1 and a completed trip 0, so their average is the cancelled fraction.',
      how: 'On 1 October: (0 + 1 + 0) / 3 = 0.333…, rounded to 0.33. Writing 1.0 makes the values numeric, so ROUND(…, 2) is allowed.',
      alternatives: 'sum(case …) / count(*) works, but with whole numbers PostgreSQL divides as integers and gives 0.',
      tradeoff: 'AVG of a flag is short and avoids integer division entirely.',
      when: 'Rates, percentages and shares per group.',
    },
    {
      line: 3,
      what: 'Reads the trips, calling the table `t`.',
      why: 'Each trip is one request to be counted for its day.',
      how: 'Seven trips in the sample.',
      alternatives: 'Starting from users would make every user a row, which is not what is counted.',
      tradeoff: 'Start from the thing being counted.',
      when: 'Event-based reports that count one kind of row.',
    },
    {
      line: 4,
      what: 'Attaches the rider of each trip, but only if the rider is not banned.',
      why: 'Trips with a banned rider must not count at all.',
      how: 'The condition sits inside ON. In an inner join a trip without a matching unbanned rider disappears, exactly as if the test were in WHERE.',
      alternatives: '`where t.client_id not in (select users_id from users where banned = \'Yes\')`.',
      tradeoff: 'For inner joins ON and WHERE filters are the same; for LEFT JOINs they are not.',
      when: 'Joining a lookup table and filtering on it at the same time.',
    },
    {
      line: 5,
      what: 'Attaches the driver of each trip — the same users table in a second role — again only if not banned.',
      why: 'Trips with a banned driver must not count either.',
      how: 'A second alias `d` reads users again; trip 4’s banned rider has already removed it.',
      alternatives: 'One NOT IN listing banned users for both client_id and driver_id.',
      tradeoff: 'Two joins make both roles explicit.',
      when: 'A table referenced twice by one row, such as sender and receiver.',
    },
    {
      line: 6,
      what: 'Keeps trips requested from 1 to 3 October 2013, both days included.',
      why: 'The report covers just those three days.',
      how: 'BETWEEN includes both ends; on a date column that is exactly the three days.',
      alternatives: '`>= date \'2013-10-01\' and < date \'2013-10-04\'` — the safer form if the column were a timestamp.',
      tradeoff: 'BETWEEN is fine for dates, risky for timestamps.',
      when: 'Fixed date windows on a date column.',
    },
    {
      line: 7,
      what: 'Makes one group per day from the trips that are left.',
      why: 'The rate is reported separately for each day.',
      how: 'A day only gets a group if at least one valid trip is left on it.',
      alternatives: 'Joining a calendar table would list days with no valid trips too.',
      tradeoff: 'Days with no valid trip are simply not reported, as the question asks.',
      when: 'Per-day summaries of an event table.',
    },
    {
      line: 8,
      what: 'Lists the days in order and ends the statement.',
      why: 'Any order is accepted; date order reads naturally.',
      how: '`day` is the output name, which ORDER BY may use.',
      alternatives: 'Ordering by the rate would show the worst days first.',
      tradeoff: 'Date order suits a report.',
      when: 'Time series output read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'SUM / COUNT with numeric division',
      sql: `select t.request_at as day,
       round(sum(case when t.status <> 'completed' then 1 else 0 end)::numeric / count(*), 2) as cancellation_rate
from trips t
join users c on c.users_id = t.client_id
join users d on d.users_id = t.driver_id
where c.banned = 'No' and d.banned = 'No'
  and t.request_at between date '2013-10-01' and date '2013-10-03'
group by t.request_at
order by day;`,
      verdict: 'equivalent',
      explanation: 'Counts cancellations and divides by the number of valid trips; the cast to numeric avoids integer division. The banned tests sit in WHERE, which is the same for inner joins.',
      readability: 'Spells out numerator and denominator.',
      performance: 'Same.',
      prefer: 'Either; the cast is easy to forget.',
    },
    {
      name: 'Integer division',
      sql: `select t.request_at as day,
       round(sum(case when t.status <> 'completed' then 1 else 0 end) / count(*), 2) as cancellation_rate
from trips t
join users c on c.users_id = t.client_id and c.banned = 'No'
join users d on d.users_id = t.driver_id and d.banned = 'No'
where t.request_at between date '2013-10-01' and date '2013-10-03'
group by t.request_at
order by day;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Both sides are whole numbers, so PostgreSQL divides as integers: 1 / 3 is 0. Only days where every trip was cancelled survive as 1.',
      readability: 'Looks right; in MySQL it would be right.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Ignoring the banned driver',
      sql: `select t.request_at as day,
       round(avg(case when t.status <> 'completed' then 1.0 else 0 end), 2) as cancellation_rate
from trips t
join users c on c.users_id = t.client_id and c.banned = 'No'
where t.request_at between date '2013-10-01' and date '2013-10-03'
group by t.request_at
order by day;`,
      errorPattern: null,
      differsOn: ['edges', 'all-banned'],
      what: 'No error; trips with a banned driver are still counted.',
      where: 'Only the rider is joined and checked.',
      why: 'The rule excludes a trip when either side is banned; checking one role is half the rule.',
      diagnose: 'Look for a trip whose driver is banned and see whether its day changed.',
      fix: 'Join users a second time for the driver, with banned = \'No\'.',
      prevent: 'When a row references a table twice, check each reference.',
    },
    {
      name: 'ROUND on double precision',
      sql: `select t.request_at as day,
       round(avg(case when t.status <> 'completed' then 1.0 else 0 end)::float, 2) as cancellation_rate
from trips t
join users c on c.users_id = t.client_id and c.banned = 'No'
join users d on d.users_id = t.driver_id and d.banned = 'No'
where t.request_at between date '2013-10-01' and date '2013-10-03'
group by t.request_at;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(…::float, 2)`.',
      why: 'PostgreSQL only rounds to a number of decimal places for numeric values, not for floating point.',
      diagnose: 'The error names round with double precision.',
      fix: 'Keep the value numeric (1.0 is numeric) or cast with `::numeric` before ROUND.',
      prevent: 'Use numeric for money, rates and anything rounded to decimals.',
    },
  ],
  experiments: [
    {
      name: 'Unban rider 2',
      hypothesis: 'If rider 2 is unbanned, their cancelled trip on 2 October counts and the rate becomes 0.50.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update users set banned = 'No' where users_id = 2"],
      why: '2 October now has two valid trips, one cancelled: 1 / 2 = 0.50.',
      conclusion: 'Excluded rows change both the numerator and the denominator.',
      changesResult: true,
    },
    {
      name: 'Show counts beside the rate',
      hypothesis: 'Printing the counts makes each rate easy to check by hand.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select t.request_at as day,
       count(*) as valid_trips,
       count(*) filter (where t.status <> 'completed') as cancelled
from trips t
join users c on c.users_id = t.client_id and c.banned = 'No'
join users d on d.users_id = t.driver_id and d.banned = 'No'
where t.request_at between date '2013-10-01' and date '2013-10-03'
group by t.request_at
order by day;`,
      why: '1 October: 3 valid, 1 cancelled; 2 October: 1 valid, 0 cancelled; 3 October: 2 valid, 2 cancelled.',
      conclusion: 'A rate is only as trustworthy as the counts behind it.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A taxi app reviews three days of trips. Trips involving a banned rider or a banned driver are excluded, and for the rest it wants each day’s cancellation rate.',
    statement: 'For each day from 2013-10-01 to 2013-10-03 that has at least one trip with an unbanned rider and an unbanned driver, return day and cancellation_rate: the share of those trips cancelled by either side, rounded to two decimals.',
    objective: 'Join one table twice in two roles, filter on both, and compute a per-day rate without integer division.',
    assumptions: ['Every trip has a rider and a driver who exist in users.', 'Any status other than completed is a cancellation.'],
    intuition: 'Throw away trips with a banned person on either side; for each day, the rate is the average of 1 for cancelled and 0 for completed.',
    construction: ['Join users as the rider and keep unbanned ones.', 'Join users again as the driver and keep unbanned ones.', 'Keep the three days.', 'Group by day and average a 1/0 cancellation flag.', 'Round to two decimals.'],
    processing: 'FROM trips → JOIN users c (unbanned rider) → JOIN users d (unbanned driver) → WHERE day in window → GROUP BY day → SELECT round(avg(flag), 2) → ORDER BY day.',
    complexity: 'Two key lookups per trip and one grouping pass: about O(n).',
    mistakes: ['Integer division (SUM / COUNT of whole numbers) in PostgreSQL.', 'Checking only the rider or only the driver.', 'ROUND on a float in PostgreSQL.', 'Counting banned users’ trips in the denominator.'],
    hints: ['What is the average of a column of 1s and 0s?', 'How do you read the users table once for the rider and once for the driver?', 'What is 1 / 3 in PostgreSQL?'],
    edgeCases: ['A day with no cancellations shows 0.00.', 'Trips just outside the window are ignored.', 'If every trip involves a banned user, the answer is empty.'],
    postgresNotes: [
      'In PostgreSQL integer / integer truncates: 1 / 3 is 0. MySQL returns 0.3333. Use a numeric value (1.0) or a cast.',
      'ROUND(x, 2) needs a numeric x in PostgreSQL; ROUND of double precision with a second argument does not exist.',
      'The source uses MySQL ENUM columns; Odyssey uses text with a CHECK constraint, and stores request_at as a date rather than text.',
      'The source names its output columns Day and Cancellation Rate; in PostgreSQL those need double quotes, so Odyssey uses day and cancellation_rate.',
    ],
    practice: 'Add a column showing how many trips were excluded each day because of a ban.',
  },
};
