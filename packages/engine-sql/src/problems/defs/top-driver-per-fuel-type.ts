import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with per_driver as (
  select v.fuel_type, d.driver_id, d.accidents,
         round(avg(t.rating), 2) as rating,
         sum(t.distance) as distance
  from drivers d
  join vehicles v on v.driver_id = d.driver_id
  join trips t on t.vehicle_id = v.vehicle_id
  group by v.fuel_type, d.driver_id, d.accidents
), ranked as (
  select fuel_type, driver_id, rating, distance,
         rank() over (partition by fuel_type order by rating desc, distance desc, accidents) as rk
  from per_driver
)
select fuel_type, driver_id, rating, distance
from ranked
where rk = 1
order by fuel_type, driver_id;`;

export const topDriverPerFuelType: SqlProblemDef = {
  id: 'top-driver-per-fuel-type',
  title: 'Top-rated driver for each fuel type',
  catalogueIds: ['lc3308'],
  interpreted: false,
  area: 14,
  concepts: ['three-table inner join', 'GROUP BY fuel type and driver', 'ROUND of an average', 'RANK with a three-level tie-break', 'keeping every tied winner'],
  tables: [
    {
      name: 'drivers',
      meaning: 'Drivers employed by a regional courier company.',
      columns: [
        { name: 'driver_id', type: 'integer', primaryKey: true, meaning: 'Driver number.' },
        { name: 'name', type: 'text', meaning: 'The driver’s full name.' },
        { name: 'age', type: 'integer', meaning: 'Age in years.' },
        { name: 'experience', type: 'integer', meaning: 'Years of professional driving.' },
        { name: 'accidents', type: 'integer', meaning: 'Number of accidents on the driver’s record.' },
      ],
    },
    {
      name: 'vehicles',
      meaning: 'Vans and cars assigned to drivers; a driver can have several vehicles with different fuel types.',
      columns: [
        { name: 'vehicle_id', type: 'integer', primaryKey: true, meaning: 'Vehicle number, unique in practice.' },
        { name: 'driver_id', type: 'integer', primaryKey: true, references: 'drivers.driver_id', meaning: 'The driver the vehicle is assigned to.' },
        { name: 'model', type: 'text', meaning: 'Make or model name.' },
        { name: 'fuel_type', type: 'text', primaryKey: true, meaning: 'What the vehicle runs on, such as Electric, Hybrid or Diesel.' },
        { name: 'mileage', type: 'integer', meaning: 'Odometer reading in miles.' },
      ],
    },
    {
      name: 'trips',
      meaning: 'Completed delivery runs and the customer rating each received.',
      columns: [
        { name: 'trip_id', type: 'integer', primaryKey: true, meaning: 'Trip number.' },
        { name: 'vehicle_id', type: 'integer', meaning: 'The vehicle that made the trip.' },
        { name: 'distance', type: 'integer', meaning: 'Miles driven on the trip.' },
        { name: 'duration', type: 'integer', meaning: 'Minutes the trip took.' },
        { name: 'rating', type: 'integer', meaning: 'Customer rating from 1 to 5.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Electric is won on rating (4.50 beats 4.33), Hybrid has two drivers on 5.00 and is decided by distance (90 beats 75), and driver 1 drives two fuel types and is ranked separately in each.',
      rows: {
        drivers: [
          [1, 'Meera Pillai', 34, 8, 1],
          [2, 'Tomasz Nowak', 41, 15, 0],
          [3, 'Ana Ribeiro', 29, 4, 2],
          [4, 'Kwame Mensah', 52, 22, 3],
          [5, 'Lucia Ferraro', 38, 11, 0],
        ],
        vehicles: [
          [10, 1, 'Nissan Leaf', 'Electric', 21000],
          [11, 2, 'Hyundai Ioniq 5', 'Electric', 34000],
          [12, 3, 'Toyota Corolla', 'Hybrid', 58000],
          [13, 4, 'Toyota Prius', 'Hybrid', 91000],
          [14, 5, 'Ford Transit', 'Diesel', 120000],
          [15, 1, 'VW Golf', 'Diesel', 73000],
        ],
        trips: [
          [100, 10, 30, 45, 5],
          [101, 10, 20, 30, 4],
          [102, 11, 60, 80, 5],
          [103, 11, 15, 25, 4],
          [104, 11, 25, 40, 4],
          [105, 12, 40, 55, 5],
          [106, 12, 35, 50, 5],
          [107, 13, 90, 110, 5],
          [108, 14, 120, 150, 3],
          [109, 14, 80, 95, 4],
          [110, 15, 50, 60, 4],
          [111, 15, 30, 40, 4],
        ],
      },
    },
    {
      id: 'accident-and-full-ties',
      name: 'Accidents decide, full ties keep both',
      why: 'On Petrol drivers 21 and 22 tie on rating 4.00 and distance 60, so driver 21’s single accident beats driver 22’s two even though 21 made more trips; on LPG drivers 23 and 24 tie on everything and both are returned; driver 25’s van has no trips and is ignored.',
      rows: {
        drivers: [
          [21, 'Ivan Petrov', 45, 20, 1],
          [22, 'Grace Okafor', 31, 6, 2],
          [23, 'Hiro Tanaka', 39, 12, 0],
          [24, 'Sofia Lindqvist', 27, 3, 0],
          [25, 'Omar Haddad', 50, 25, 0],
        ],
        vehicles: [
          [30, 21, 'Ford Fiesta', 'Petrol', 64000],
          [31, 22, 'Renault Clio', 'Petrol', 47000],
          [32, 23, 'Dacia Duster', 'LPG', 88000],
          [33, 24, 'Opel Astra', 'LPG', 52000],
          [34, 25, 'Peugeot Partner', 'Petrol', 99000],
        ],
        trips: [
          [200, 30, 20, 30, 4],
          [201, 30, 20, 25, 4],
          [202, 30, 20, 35, 4],
          [203, 31, 60, 70, 4],
          [204, 32, 40, 50, 5],
          [205, 33, 40, 45, 5],
        ],
      },
    },
    {
      id: 'no-trips',
      name: 'Fleet with no trips yet',
      why: 'Drivers and vehicles exist but no trip has been made, so no one has a rating and the answer is empty.',
      rows: {
        drivers: [
          [41, 'Nadia Benali', 33, 7, 0],
        ],
        vehicles: [
          [50, 41, 'Kia Niro', 'Hybrid', 15000],
        ],
        trips: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'Window functions are outside the first-release curriculum',
  expected: {
    sample: {
      columns: ['fuel_type', 'driver_id', 'rating', 'distance'],
      rows: [['Diesel', 1, '4.00', 80], ['Electric', 1, '4.50', 50], ['Hybrid', 4, '5.00', 90]],
    },
    'accident-and-full-ties': {
      columns: ['fuel_type', 'driver_id', 'rating', 'distance'],
      rows: [['LPG', 23, '5.00', 40], ['LPG', 24, '5.00', 40], ['Petrol', 21, '4.00', 60]],
    },
    'no-trips': {
      columns: ['fuel_type', 'driver_id', 'rating', 'distance'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step holding one summary row per fuel type and driver.',
      why: 'A driver’s rating and distance must be known before drivers can be compared.',
      how: 'In the sample driver 1 gets two rows: one for Electric and one for Diesel.',
      alternatives: 'A derived table in FROM would do the same without a name.',
      tradeoff: 'The CTE makes the summarise-then-rank structure obvious.',
      when: 'Ranking aggregated values.',
    },
    {
      line: 2,
      what: 'Keeps the fuel type, the driver and the driver’s accident count.',
      why: 'Fuel type is the competition, driver is the competitor, accidents are the final tie-break.',
      how: 'Driver 4 carries accidents 3 into the Hybrid comparison.',
      alternatives: 'Summing accidents over trips, as some solutions do, counts the same accidents once per trip.',
      tradeoff: 'Taking accidents straight from drivers keeps it the driver’s real record.',
      when: 'Carrying a per-entity attribute through an aggregation.',
    },
    {
      line: 3,
      what: 'Averages the driver’s trip ratings on this fuel type and rounds to two decimals.',
      why: 'Performance is the average rating, reported to two decimals.',
      how: 'Driver 2 on Electric: (5 + 4 + 4) / 3 = 4.33; driver 1: (5 + 4) / 2 = 4.50.',
      alternatives: 'avg(t.rating)::numeric(4,2) would round the same way by casting.',
      tradeoff: 'avg of integers is already numeric in PostgreSQL, so round(…, 2) works without a cast.',
      when: 'Reporting averages to a fixed number of decimals.',
    },
    {
      line: 4,
      what: 'Adds up the miles of the driver’s trips on this fuel type.',
      why: 'Total distance breaks ties between equal ratings.',
      how: 'Driver 3 on Hybrid drove 40 + 35 = 75; driver 4 drove 90.',
      alternatives: 'sum(t.duration) would measure time on the road instead.',
      tradeoff: 'Distance is the rule’s second criterion and is also shown in the answer.',
      when: 'Secondary measures for tie-breaking.',
    },
    {
      line: 5,
      what: 'Reads every driver on the courier company payroll.',
      why: 'The driver’s accidents come from this table.',
      how: 'Five drivers in the sample.',
      alternatives: 'Starting from trips and joining outward gives the same inner join.',
      tradeoff: 'Inner joins are order-independent; this order follows driver → vehicle → trip.',
      when: 'Multi-table joins along foreign keys.',
    },
    {
      line: 6,
      what: 'Attaches each driver’s vehicles, bringing in the fuel type.',
      why: 'Fuel type is a property of the vehicle, not of the driver.',
      how: 'Driver 1 is joined to both the Nissan Leaf and the VW Golf.',
      alternatives: 'join vehicles v using (driver_id) is the same join.',
      tradeoff: 'A driver with two fuel types appears in two competitions, which is intended.',
      when: 'Moving along a one-to-many relationship.',
    },
    {
      line: 7,
      what: 'Attaches the trips made in each vehicle.',
      why: 'Ratings and distances live on trips.',
      how: 'The Nissan Leaf (vehicle 10) brings trips 100 and 101.',
      alternatives: 'A LEFT JOIN would keep vehicles with no trips, whose average would be NULL.',
      tradeoff: 'The inner join drops vehicles with no trips, such as driver 25’s van, since they have no rating.',
      when: 'Joining events to the things that produced them.',
    },
    {
      line: 8,
      what: 'Makes one group per fuel type and driver, keeping accidents for later.',
      why: 'Ratings are compared per driver within one fuel type.',
      how: 'Driver 2 on Electric forms one group of three trips.',
      alternatives: 'group by v.fuel_type, d.driver_id alone is valid because driver_id is drivers’ key, but the trace cannot draw it.',
      tradeoff: 'Listing accidents explicitly works in every database.',
      when: 'Per-competitor aggregation within categories.',
    },
    {
      line: 9,
      what: 'Ends the summary step and starts the ranking step.',
      why: 'RANK must see the finished averages and totals.',
      how: 'ranked will read the six summary rows of the sample.',
      alternatives: 'The window could sit in the first step, ranking over the aggregates directly.',
      tradeoff: 'Two steps keep the query readable at the cost of a few lines.',
      when: 'Queries that summarise first and then rank the summaries.',
    },
    {
      line: 10,
      what: 'Carries the four answer columns into the ranking.',
      why: 'These are what the final answer shows.',
      how: 'Rows like (Hybrid, 4, 5.00, 90) and (Hybrid, 3, 5.00, 75).',
      alternatives: 'select * would also carry accidents, which is not shown.',
      tradeoff: 'Accidents is still readable in the window below because it is in per_driver.',
      when: 'Intermediate steps of a ranking query.',
    },
    {
      line: 11,
      what: 'Ranks drivers within each fuel type by rating, then distance, then fewer accidents.',
      why: 'This is the stated order of criteria, and RANK lets fully tied drivers share first place.',
      how: 'Hybrid: both drivers have 5.00, so 90 miles puts driver 4 first.',
      alternatives: 'row_number() would pick one of two fully tied drivers arbitrarily.',
      tradeoff: 'RANK can return more than one winner per fuel type, which the source’s own solution also does.',
      when: 'Top-per-group where full ties must all be kept.',
    },
    {
      line: 12,
      what: 'Reads the per-driver summaries.',
      why: 'The ranking works on the rows built in the first step.',
      how: 'Six rows in the sample, one per fuel type and driver.',
      alternatives: 'Reading a derived table here would do the same.',
      tradeoff: 'Named steps are easier to inspect one at a time.',
      when: 'Chained CTEs where each step reads the previous one.',
    },
    {
      line: 14,
      what: 'Returns the fuel type, winning driver, rating and distance.',
      why: 'These are the four columns the question asks for.',
      how: 'Electric returns driver 1 with 4.50 and 50.',
      alternatives: 'Adding the driver’s name would need a join back to drivers.',
      tradeoff: 'Only the requested columns are shown.',
      when: 'The final projection of a ranking.',
    },
    {
      line: 15,
      what: 'Reads the ranked rows with their rank inside the fuel type.',
      why: 'A window result can only be filtered in a later step.',
      how: 'Every summary row with its rank inside its fuel type.',
      alternatives: 'PostgreSQL has no QUALIFY clause, so the extra step is needed.',
      tradeoff: 'One more step, but standard SQL.',
      when: 'Filtering on a window function.',
    },
    {
      line: 16,
      what: 'Keeps only the drivers ranked first in their fuel type.',
      why: 'The question asks for the top performer per fuel type.',
      how: 'Diesel keeps driver 1 (4.00) and drops driver 5 (3.50).',
      alternatives: 'where rk <= 2 would show a runner-up as well.',
      tradeoff: 'Fully tied drivers all have rank 1 and are all kept.',
      when: 'Top-N per group selections such as podiums.',
    },
    {
      line: 17,
      what: 'Orders by fuel type, then driver, and ends the statement.',
      why: 'The question asks for ascending fuel_type; driver_id makes tied winners come out in a fixed order.',
      how: 'Diesel, Electric, Hybrid in the sample; LPG 23 before LPG 24 in the tie case.',
      alternatives: 'order by fuel_type alone would leave tied winners in an unspecified order.',
      tradeoff: 'The extra key costs nothing and makes the output deterministic.',
      when: 'Ordered output that may contain ties.',
    },
  ],
  alternatives: [
    {
      name: 'NOT EXISTS a better driver',
      sql: `with per_driver as (
  select v.fuel_type, d.driver_id, d.accidents,
         round(avg(t.rating), 2) as rating,
         sum(t.distance) as distance
  from drivers d
  join vehicles v on v.driver_id = d.driver_id
  join trips t on t.vehicle_id = v.vehicle_id
  group by v.fuel_type, d.driver_id, d.accidents
)
select p.fuel_type, p.driver_id, p.rating, p.distance
from per_driver p
where not exists (
  select 1 from per_driver q
  where q.fuel_type = p.fuel_type
    and (q.rating > p.rating
         or (q.rating = p.rating and q.distance > p.distance)
         or (q.rating = p.rating and q.distance = p.distance and q.accidents < p.accidents))
)
order by p.fuel_type, p.driver_id;`,
      verdict: 'equivalent',
      explanation: 'A driver is a winner when no other driver on the same fuel type beats them on the three criteria in order; fully tied drivers beat nobody, so both stay.',
      readability: 'Spells the tie-break rules out as conditions, which is longer than a window ORDER BY.',
      performance: 'Compares every pair of drivers per fuel type; fine for small fleets.',
      prefer: 'This where window functions are unavailable; RANK otherwise.',
    },
    {
      name: 'Summing accidents over trips',
      sql: `with per_driver as (
  select v.fuel_type, d.driver_id,
         round(avg(t.rating), 2) as rating,
         sum(t.distance) as distance,
         sum(d.accidents) as accidents
  from drivers d
  join vehicles v on v.driver_id = d.driver_id
  join trips t on t.vehicle_id = v.vehicle_id
  group by v.fuel_type, d.driver_id
), ranked as (
  select fuel_type, driver_id, rating, distance,
         rank() over (partition by fuel_type order by rating desc, distance desc, accidents) as rk
  from per_driver
)
select fuel_type, driver_id, rating, distance
from ranked
where rk = 1
order by fuel_type, driver_id;`,
      verdict: 'differs',
      differsOn: ['accident-and-full-ties'],
      explanation: 'After the join a driver’s accident count is repeated on every trip row, so summing it multiplies it by the number of trips: driver 21 (1 accident, 3 trips) becomes 3 and loses to driver 22 (2 accidents, 1 trip).',
      readability: 'Looks reasonable, which is why the fan-out goes unnoticed.',
      performance: 'The same.',
      prefer: 'The reference: fewer accidents means the driver’s own record, counted once.',
    },
  ],
  debugging: [
    {
      name: 'Rounding a float average',
      sql: `select v.fuel_type, d.driver_id,
       round(avg(t.rating)::float, 2) as rating,
       sum(t.distance) as distance
from drivers d
join vehicles v on v.driver_id = d.driver_id
join trips t on t.vehicle_id = v.vehicle_id
group by v.fuel_type, d.driver_id;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(avg(t.rating)::float, 2)`.',
      why: 'PostgreSQL only has a two-argument ROUND for numeric, not for double precision.',
      diagnose: 'An error saying function round(double precision, integer) does not exist.',
      fix: 'Keep the average numeric (avg of integers already is) or cast to numeric before rounding.',
      prevent: 'Round numeric values; cast floats with ::numeric first.',
    },
    {
      name: 'ROW_NUMBER drops a tied winner',
      sql: `with per_driver as (
  select v.fuel_type, d.driver_id, d.accidents,
         round(avg(t.rating), 2) as rating,
         sum(t.distance) as distance
  from drivers d
  join vehicles v on v.driver_id = d.driver_id
  join trips t on t.vehicle_id = v.vehicle_id
  group by v.fuel_type, d.driver_id, d.accidents
), ranked as (
  select fuel_type, driver_id, rating, distance,
         row_number() over (partition by fuel_type order by rating desc, distance desc, accidents, driver_id) as rk
  from per_driver
)
select fuel_type, driver_id, rating, distance
from ranked
where rk = 1
order by fuel_type, driver_id;`,
      errorPattern: null,
      differsOn: ['accident-and-full-ties'],
      what: 'No error, but one of two fully tied drivers is missing.',
      where: '`row_number()` in the ranking step.',
      why: 'ROW_NUMBER always gives distinct numbers, so on LPG driver 24 gets 2 although they tie with driver 23 on every criterion.',
      diagnose: 'A fuel type has a single winner even though another driver has identical rating, distance and accidents.',
      fix: 'Use rank() so that complete ties share first place.',
      prevent: 'Decide whether ties should be kept before choosing between RANK and ROW_NUMBER.',
    },
  ],
  experiments: [
    {
      name: 'Driver 2 gets another five-star trip',
      hypothesis: 'A 5-star, 25-mile trip lifts driver 2 to 4.50 over 125 miles, tying driver 1’s rating and winning Electric on distance.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into trips (trip_id, vehicle_id, distance, duration, rating) values (112, 11, 25, 35, 5)'],
      why: '(5 + 4 + 4 + 5) / 4 = 4.50 equals driver 1’s 4.50, and 125 miles beats 50.',
      conclusion: 'The second criterion only matters once the first is tied after rounding.',
      changesResult: true,
    },
    {
      name: 'Rank on the unrounded average',
      hypothesis: 'Ranking on avg(t.rating) before rounding picks the same winners here, because no two drivers are separated only by digits beyond the second decimal.',
      caseId: 'sample',
      before: REFERENCE,
      after: `with per_driver as (
  select v.fuel_type, d.driver_id, d.accidents,
         avg(t.rating) as raw_rating,
         round(avg(t.rating), 2) as rating,
         sum(t.distance) as distance
  from drivers d
  join vehicles v on v.driver_id = d.driver_id
  join trips t on t.vehicle_id = v.vehicle_id
  group by v.fuel_type, d.driver_id, d.accidents
), ranked as (
  select fuel_type, driver_id, rating, distance,
         rank() over (partition by fuel_type order by raw_rating desc, distance desc, accidents) as rk
  from per_driver
)
select fuel_type, driver_id, rating, distance
from ranked
where rk = 1
order by fuel_type, driver_id;`,
      why: 'The averages 4.50 and 4.33 differ already in the first decimal, and the Hybrid tie is exact (5.00 and 5.00).',
      conclusion: 'Whether to rank on the rounded or raw average only matters when averages agree to two decimals but not beyond; the reference ranks on the rounded value the question reports.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A regional courier company runs electric, hybrid and diesel vans. For a fleet review it wants to know which driver performs best on each fuel type, judged by customer ratings.',
    statement: 'For each fuel type, find the driver with the highest average trip rating (rounded to two decimals) on vehicles of that fuel type. Break ties by longer total distance, then by fewer accidents; drivers still tied are all returned. Return fuel_type, driver_id, rating and distance, ordered by fuel_type.',
    objective: 'Aggregate across a three-table join, then rank within groups by several criteria while keeping complete ties.',
    assumptions: [
      'Ranking uses the rounded average, as reported, since the question states the rating to two decimals.',
      'Fewer accidents means the driver’s own accident count, counted once, not multiplied by the number of trips.',
      'Drivers or vehicles without trips have no rating and take no part.',
      'Tied winners are listed in driver_id order within their fuel type.',
    ],
    intuition: 'Collapse trips into one line per fuel type and driver with an average rating and total miles. Then line those up within each fuel type, best first by rating, distance and accidents, and keep whoever is first.',
    construction: ['Join drivers → vehicles → trips.', 'Group by fuel type and driver: round(avg(rating), 2) and sum(distance).', 'Rank within fuel type by rating desc, distance desc, accidents asc.', 'Keep rank 1 and order by fuel_type, driver_id.'],
    processing: 'per_driver: FROM drivers JOIN vehicles JOIN trips → GROUP BY → AVG/ROUND, SUM. ranked: RANK() OVER (PARTITION BY fuel_type …). Final: WHERE rk = 1 → ORDER BY.',
    complexity: 'Joins and grouping are about O(t) for t trips; ranking sorts the per-driver rows, O(n log n).',
    mistakes: ['Summing accidents after the join, which multiplies them by trip count.', 'Using ROW_NUMBER and losing tied winners.', 'Rounding a double precision value in PostgreSQL.', 'Ordering by distance ascending instead of descending.'],
    hints: ['What is a driver’s rating on one fuel type made of?', 'Which window function lets two rows share first place?', 'How many times does a driver’s accident count appear after joining to three trips?'],
    edgeCases: ['A driver with two fuel types competes in both.', 'Equal rating: longer distance wins.', 'Equal rating and distance: fewer accidents wins.', 'Complete tie: both returned.', 'No trips: empty answer.'],
    postgresNotes: [
      'PostgreSQL ROUND(x, n) needs a numeric argument; AVG of an integer column already returns numeric, but a float must be cast first.',
      'PostgreSQL has no QUALIFY, so filtering on a window result needs a CTE or subquery.',
    ],
    practice: 'Add each winner’s name and also list the runner-up per fuel type.',
  },
};
