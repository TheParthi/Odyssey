import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select d.driver_id, d.driver_name,
       round(avg(case when extract(month from t.trip_date) <= 6 then t.distance_km / t.fuel_consumed end), 2) as first_half_avg,
       round(avg(case when extract(month from t.trip_date) >= 7 then t.distance_km / t.fuel_consumed end), 2) as second_half_avg,
       round(avg(case when extract(month from t.trip_date) >= 7 then t.distance_km / t.fuel_consumed end)
           - avg(case when extract(month from t.trip_date) <= 6 then t.distance_km / t.fuel_consumed end), 2) as efficiency_improvement
from drivers d
join trips t on t.driver_id = d.driver_id
group by d.driver_id, d.driver_name
having avg(case when extract(month from t.trip_date) >= 7 then t.distance_km / t.fuel_consumed end)
     > avg(case when extract(month from t.trip_date) <= 6 then t.distance_km / t.fuel_consumed end)
order by efficiency_improvement desc, d.driver_name;`;

export const fuelEfficiencyGain: SqlProblemDef = {
  id: 'fuel-efficiency-gain',
  title: 'Drivers more fuel-efficient in the second half of the year',
  catalogueIds: ['lc3601'],
  interpreted: false,
  area: 10,
  concepts: ['conditional AVG with CASE … END (NULL is skipped)', 'average of per-trip ratios', 'HAVING compares two conditional averages', 'a NULL average drops drivers missing a half', 'ROUND on numeric, not double precision'],
  tables: [
    {
      name: 'drivers',
      meaning: 'Van drivers of a regional courier company.',
      columns: [
        { name: 'driver_id', type: 'integer', primaryKey: true, meaning: 'Driver number.' },
        { name: 'driver_name', type: 'text', meaning: 'The driver’s full name.' },
      ],
    },
    {
      name: 'trips',
      meaning: 'Delivery trips, with the distance driven and the fuel used. All trips fall in one calendar year.',
      columns: [
        { name: 'trip_id', type: 'integer', primaryKey: true, meaning: 'Trip number.' },
        { name: 'driver_id', type: 'integer', references: 'drivers.driver_id', meaning: 'The driver who drove the trip.' },
        { name: 'trip_date', type: 'date', meaning: 'Day of the trip.' },
        { name: 'distance_km', type: 'numeric(8,2)', meaning: 'Distance driven, in kilometres.' },
        { name: 'fuel_consumed', type: 'numeric(6,2)', meaning: 'Fuel used on the trip, in litres (always above zero).' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Ravi goes from 11.00 to 13.50 km/l, Uma from 11.75 to 13.83 and Victor from 10.00 to 11.00, with his trips on 30 June and 1 July either side of the split. Sara got worse and Tom drove only in the first half, so neither is listed.',
      rows: {
        drivers: [
          [1, 'Ravi Menon'],
          [2, 'Sara Lind'],
          [3, 'Tom Becker'],
          [4, 'Uma Rao'],
          [5, 'Victor Hale'],
        ],
        trips: [
          [1, 1, '2024-02-12', 300.0, 25.0],
          [2, 1, '2024-04-03', 240.0, 24.0],
          [3, 1, '2024-08-19', 420.0, 30.0],
          [4, 1, '2024-10-07', 260.0, 20.0],
          [5, 2, '2024-03-14', 180.0, 15.0],
          [6, 2, '2024-09-22', 150.0, 15.0],
          [7, 3, '2024-01-09', 200.0, 16.0],
          [8, 4, '2024-05-05', 100.0, 8.0],
          [9, 4, '2024-06-17', 99.0, 9.0],
          [10, 4, '2024-07-25', 310.0, 22.0],
          [11, 4, '2024-11-02', 95.0, 7.0],
          [12, 5, '2024-06-30', 120.0, 12.0],
          [13, 5, '2024-07-01', 121.0, 11.0],
        ],
      },
    },
    {
      id: 'rounding-ties',
      name: 'Rounding and a tie',
      why: 'Wes averages 10.004 then 11.006, shown as 10.00 and 11.01, but his real gain 1.002 rounds to 1.00, tying Anna’s exact 1.00; the name puts Anna first. Cole is equally efficient in both halves and Ida drove only in the second half.',
      rows: {
        drivers: [
          [10, 'Wes Grant'],
          [11, 'Anna Berg'],
          [12, 'Cole Ward'],
          [13, 'Ida Fry'],
        ],
        trips: [
          [1, 10, '2024-03-11', 100.04, 10.0],
          [2, 10, '2024-09-11', 110.06, 10.0],
          [3, 11, '2024-02-20', 100.0, 10.0],
          [4, 11, '2024-08-20', 110.0, 10.0],
          [5, 12, '2024-01-15', 90.0, 9.0],
          [6, 12, '2024-10-15', 50.0, 5.0],
          [7, 13, '2024-07-08', 200.0, 12.5],
          [8, 13, '2024-12-30', 180.0, 12.0],
        ],
      },
    },
    {
      id: 'no-gains',
      name: 'Nobody improved',
      why: 'One driver got worse in the second half and the other drove only from July, so nobody qualifies and the answer is empty.',
      rows: {
        drivers: [
          [20, 'Lena Holt'],
          [21, 'Max Ferro'],
        ],
        trips: [
          [1, 20, '2024-04-01', 300.0, 20.0],
          [2, 20, '2024-10-01', 280.0, 20.0],
          [3, 21, '2024-08-12', 150.0, 10.0],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['driver_id', 'driver_name', 'first_half_avg', 'second_half_avg', 'efficiency_improvement'],
      rows: [[1, 'Ravi Menon', '11.00', '13.50', '2.50'], [4, 'Uma Rao', '11.75', '13.83', '2.08'], [5, 'Victor Hale', '10.00', '11.00', '1.00']],
    },
    'rounding-ties': {
      columns: ['driver_id', 'driver_name', 'first_half_avg', 'second_half_avg', 'efficiency_improvement'],
      rows: [[11, 'Anna Berg', '10.00', '11.00', '1.00'], [10, 'Wes Grant', '10.00', '11.01', '1.00']],
    },
    'no-gains': {
      columns: ['driver_id', 'driver_name', 'first_half_avg', 'second_half_avg', 'efficiency_improvement'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the driver’s number and name as the first two columns.',
      why: 'The answer identifies each qualifying driver before showing the averages.',
      how: 'Ravi Menon is driver 1 in the sample.',
      alternatives: 'Taking driver_id from trips would work too, since the join makes the two equal.',
      tradeoff: 'Taking both from drivers keeps the identity in one place.',
      when: 'Per-person reports that need the name.',
    },
    {
      line: 2,
      what: 'Averages the per-trip efficiency of January–June trips, rounded to two decimals.',
      why: 'The question compares the average km per litre of the first half with the second.',
      how: 'Ravi’s first-half trips give 300/25 = 12 and 240/24 = 10, so first_half_avg is 11.00.',
      alternatives: 'avg(…) filter (where extract(month from t.trip_date) <= 6) says the same with FILTER.',
      tradeoff: 'CASE without ELSE yields NULL for other trips, and AVG skips NULLs, so only first-half trips count.',
      when: 'Several conditional averages side by side in one row.',
    },
    {
      line: 3,
      what: 'Averages the per-trip efficiency of July–December trips, rounded to two decimals.',
      why: 'This is the second half the first half is compared with.',
      how: 'Ravi’s second-half trips give 420/30 = 14 and 260/20 = 13, so second_half_avg is 13.50.',
      alternatives: 'sum(distance) / sum(fuel) would weight long trips more; the question averages each trip’s ratio.',
      tradeoff: 'Averaging ratios treats every trip equally, which is what the question asks.',
      when: 'Averages of per-row ratios.',
    },
    {
      line: 4,
      what: 'Starts the improvement: the unrounded second-half average …',
      why: 'The gain is computed from the real averages and only rounded at the end.',
      how: 'For Uma the second-half average is 13.8311…, not the displayed 13.83.',
      alternatives: 'Subtracting the two rounded columns gives 1.01 instead of 1.00 for Wes in the rounding case.',
      tradeoff: 'Rounding once at the end avoids compounding rounding error.',
      when: 'Differences of averages that are shown rounded.',
    },
    {
      line: 5,
      what: '… minus the unrounded first-half average, rounded to two decimals as efficiency_improvement.',
      why: 'Improvement is second half minus first half, so a positive number means better.',
      how: 'Uma: 13.8311… − 11.75 = 2.0811…, shown as 2.08.',
      alternatives: 'A CTE computing both averages once would avoid repeating the CASE expressions.',
      tradeoff: 'Repetition keeps the query to one drawable SELECT, at the cost of length.',
      when: 'When the same aggregate is needed in SELECT and HAVING.',
    },
    {
      line: 6,
      what: 'Reads every driver, calling the table `d`.',
      why: 'The answer is a list of drivers with their names.',
      how: 'Five drivers in the sample.',
      alternatives: 'Starting from trips and joining drivers gives the same groups.',
      tradeoff: 'Starting from the person reads as “for each driver”.',
      when: 'Per-person aggregates that also show the person’s name.',
    },
    {
      line: 7,
      what: 'Attaches each driver’s trips.',
      why: 'Efficiency comes from each trip’s distance and fuel.',
      how: 'Ravi gets four trip rows, Tom one.',
      alternatives: 'A LEFT JOIN would keep drivers with no trips, but they could never qualify.',
      tradeoff: 'The inner join drops them early, which is harmless here.',
      when: 'Combining people with their events.',
    },
    {
      line: 8,
      what: 'Makes one group per driver.',
      why: 'Both averages and the gain are reported per driver.',
      how: 'Uma’s four trips form one group, two in each half.',
      alternatives: 'Grouping by d.driver_id alone is also valid PostgreSQL, because driver_name depends on the key.',
      tradeoff: 'Listing driver_name too works in every database and keeps the trace drawable.',
      when: 'Per-entity aggregates after a join.',
    },
    {
      line: 9,
      what: 'Keeps drivers whose second-half average …',
      why: 'Only drivers who improved are listed.',
      how: 'Sara’s second half is 10.00 km/l against 12.00 in the first, so she will fail.',
      alternatives: 'HAVING efficiency_improvement > 0 reads better but PostgreSQL does not allow aliases in HAVING.',
      tradeoff: 'Repeating the aggregates is verbose but legal.',
      when: 'Filtering groups on a comparison of aggregates.',
    },
    {
      line: 10,
      what: '… is strictly higher than the first-half average.',
      why: 'An equal average is not an improvement, and a missing half makes the comparison NULL, which HAVING treats as false.',
      how: 'Tom has no second-half trips, so his second-half average is NULL and he is dropped.',
      alternatives: 'Adding count(…) > 0 checks for both halves would make the “both halves” rule explicit.',
      tradeoff: 'Relying on NULL is concise but the rule is implicit.',
      when: 'Requiring data in two periods and an improvement between them.',
    },
    {
      line: 11,
      what: 'Sorts by improvement, largest first, then by driver name, and ends the statement.',
      why: 'The question fixes this order, with the name breaking ties.',
      how: 'Ravi (2.50), Uma (2.08), Victor (1.00).',
      alternatives: 'ORDER BY 5 DESC, 2 sorts by position.',
      tradeoff: 'Sorting on the rounded output means equal displayed gains are tied and settled by name.',
      when: 'Ranked lists with a name tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'Both averages once, in a CTE',
      sql: `with halves as (
  select t.driver_id,
         avg(t.distance_km / t.fuel_consumed) filter (where extract(month from t.trip_date) <= 6) as h1,
         avg(t.distance_km / t.fuel_consumed) filter (where extract(month from t.trip_date) >= 7) as h2
  from trips t
  group by t.driver_id
)
select d.driver_id, d.driver_name, round(h.h1, 2) as first_half_avg, round(h.h2, 2) as second_half_avg,
       round(h.h2 - h.h1, 2) as efficiency_improvement
from halves h
join drivers d on d.driver_id = h.driver_id
where h.h2 > h.h1
order by efficiency_improvement desc, d.driver_name;`,
      verdict: 'equivalent',
      explanation: 'Computes each half’s average once with FILTER, then compares and rounds in the outer query.',
      readability: 'No repeated CASE expressions, and the filter is an ordinary WHERE.',
      performance: 'The same single pass over trips.',
      prefer: 'This for readability; the reference when the logical trace should be drawn.',
    },
    {
      name: 'Subtracting the rounded averages',
      sql: `select d.driver_id, d.driver_name,
       round(avg(case when extract(month from t.trip_date) <= 6 then t.distance_km / t.fuel_consumed end), 2) as first_half_avg,
       round(avg(case when extract(month from t.trip_date) >= 7 then t.distance_km / t.fuel_consumed end), 2) as second_half_avg,
       round(avg(case when extract(month from t.trip_date) >= 7 then t.distance_km / t.fuel_consumed end), 2)
           - round(avg(case when extract(month from t.trip_date) <= 6 then t.distance_km / t.fuel_consumed end), 2) as efficiency_improvement
from drivers d
join trips t on t.driver_id = d.driver_id
group by d.driver_id
having avg(case when extract(month from t.trip_date) >= 7 then t.distance_km / t.fuel_consumed end)
     > avg(case when extract(month from t.trip_date) <= 6 then t.distance_km / t.fuel_consumed end)
order by efficiency_improvement desc, d.driver_name;`,
      verdict: 'differs',
      differsOn: ['rounding-ties'],
      explanation: 'Rounding before subtracting gives Wes 11.01 − 10.00 = 1.01 instead of the true 1.002 rounded to 1.00, which also changes the order.',
      readability: 'Matches the displayed columns, which can look more consistent.',
      performance: 'The same.',
      prefer: 'The reference: round once, at the end.',
    },
  ],
  debugging: [
    {
      name: 'ROUND on double precision',
      sql: `select d.driver_id, round(avg(t.distance_km::float / t.fuel_consumed::float), 2) as avg_efficiency
from drivers d
join trips t on t.driver_id = d.driver_id
group by d.driver_id;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(avg(… ::float …), 2)`.',
      why: 'PostgreSQL only has a two-argument ROUND for numeric; an average of floats is double precision.',
      diagnose: 'A “function round(double precision, integer) does not exist” error.',
      fix: 'Keep the columns numeric, or cast: `round(avg(…)::numeric, 2)`.',
      prevent: 'Use numeric for measurements you will round, and cast before ROUND otherwise.',
    },
    {
      name: 'Ratio of totals instead of average of ratios',
      sql: `select d.driver_id, d.driver_name,
       round(sum(case when extract(month from t.trip_date) <= 6 then t.distance_km end) / sum(case when extract(month from t.trip_date) <= 6 then t.fuel_consumed end), 2) as first_half_avg,
       round(sum(case when extract(month from t.trip_date) >= 7 then t.distance_km end) / sum(case when extract(month from t.trip_date) >= 7 then t.fuel_consumed end), 2) as second_half_avg,
       round(sum(case when extract(month from t.trip_date) >= 7 then t.distance_km end) / sum(case when extract(month from t.trip_date) >= 7 then t.fuel_consumed end)
           - sum(case when extract(month from t.trip_date) <= 6 then t.distance_km end) / sum(case when extract(month from t.trip_date) <= 6 then t.fuel_consumed end), 2) as efficiency_improvement
from drivers d
join trips t on t.driver_id = d.driver_id
group by d.driver_id
having sum(case when extract(month from t.trip_date) >= 7 then t.distance_km end) / sum(case when extract(month from t.trip_date) >= 7 then t.fuel_consumed end)
     > sum(case when extract(month from t.trip_date) <= 6 then t.distance_km end) / sum(case when extract(month from t.trip_date) <= 6 then t.fuel_consumed end)
order by efficiency_improvement desc, d.driver_name;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but drivers with several trips per half get different averages.',
      where: 'Every `sum(distance) / sum(fuel)`.',
      why: 'Total distance over total fuel weights long trips more; the question averages each trip’s own efficiency.',
      diagnose: 'Recompute one driver by hand: Ravi’s first half is 540/49 = 11.02 here but (12 + 10) / 2 = 11.00 by the rule.',
      fix: 'Average `t.distance_km / t.fuel_consumed` per trip.',
      prevent: 'Read whether a question averages per-row ratios or divides totals; they differ whenever rows differ in size.',
    },
  ],
  experiments: [
    {
      name: 'Tom drives in the autumn',
      hypothesis: 'One efficient October trip gives Tom a second half, so he joins the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into trips (trip_id, driver_id, trip_date, distance_km, fuel_consumed) values (14, 3, '2024-10-14', 210.00, 15.00)"],
      changesResult: true,
      why: 'Tom’s second-half average is now 14.00 against 12.50, so the comparison is no longer NULL and is true.',
      conclusion: 'A driver missing a half is excluded only because their average for that half is NULL.',
    },
    {
      name: 'Truncate to whole numbers before dividing',
      hypothesis: 'Casting distance and fuel to integer makes the division drop fractions, which changes the averages.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.split('t.distance_km / t.fuel_consumed').join('t.distance_km::integer / t.fuel_consumed::integer'),
      changesResult: true,
      why: 'Integer division in PostgreSQL discards the fraction: Uma’s 100 / 8 becomes 12 instead of 12.5 and 95 / 7 becomes 13 instead of 13.57.',
      conclusion: 'Keep measurements numeric; integer division silently loses precision.',
    },
  ],
  teaching: {
    scenario: 'A courier company rewarded drivers who took an eco-driving course in the summer and wants to see who became more fuel-efficient in the second half of the year.',
    statement: 'A trip’s efficiency is distance_km / fuel_consumed. For each driver with trips in both January–June and July–December, average the efficiency of each half. Return drivers whose second-half average is higher, with driver_id, driver_name, first_half_avg, second_half_avg and efficiency_improvement (second minus first), all rounded to 2 decimals. Order by efficiency_improvement descending, then driver_name.',
    objective: 'Compute two conditional averages per group with CASE inside AVG, compare them in HAVING, and round only at the end.',
    assumptions: ['All trips fall in one calendar year.', 'fuel_consumed is always above zero.', 'The improvement is computed from unrounded averages and then rounded.'],
    intuition: 'Give each trip its km per litre, then for each driver average the first-half trips and the second-half trips separately; keep drivers whose second number is bigger.',
    construction: ['Join drivers to trips.', 'Compute distance / fuel per trip.', 'Average it twice per driver with CASE on the month.', 'Keep drivers whose second-half average is higher.', 'Round the averages and the difference; sort.'],
    processing: 'FROM drivers → JOIN trips → GROUP BY driver → conditional AVGs → HAVING second > first → SELECT with ROUND → ORDER BY.',
    complexity: 'A single pass over trips with one group per driver: linear in the number of trips.',
    mistakes: ['Dividing total distance by total fuel instead of averaging per-trip ratios.', 'Subtracting already-rounded averages.', 'Calling ROUND on a double precision value in PostgreSQL.', 'Integer division if the columns were integers.'],
    hints: ['What does AVG do with the NULL that CASE gives for the other half?', 'Why can a driver with no second-half trips not pass HAVING?', 'Where should rounding happen?'],
    edgeCases: ['Trips on 30 June and 1 July.', 'A driver with trips in only one half.', 'Equal averages in both halves.', 'Gains that tie after rounding, broken by name.', 'Nobody improved: empty.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) needs a numeric argument: cast double precision (or an average of floats) to numeric first.', 'MySQL MONTH(d) becomes EXTRACT(month FROM d) in PostgreSQL.', 'MySQL / always returns a decimal; PostgreSQL / on two integers drops the fraction.'],
    practice: 'Also report how many trips each qualifying driver made in each half.',
  },
};
