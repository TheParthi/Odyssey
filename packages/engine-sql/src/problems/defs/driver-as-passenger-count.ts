import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select d.driver_id, count(distinct p.ride_id) as cnt
from rides d
left join rides p on p.passenger_id = d.driver_id
group by d.driver_id
order by d.driver_id;`;

export const driverAsPassengerCount: SqlProblemDef = {
  id: 'driver-as-passenger-count',
  title: 'How often each driver rode as a passenger',
  catalogueIds: ['lc2238'],
  interpreted: false,
  area: 11,
  concepts: ['self LEFT JOIN between two roles', 'zero counts kept by LEFT JOIN', 'COUNT(DISTINCT …) against join duplication', 'GROUP BY'],
  tables: [
    {
      name: 'rides',
      meaning: 'Trips in a campus car-pooling scheme. Members take turns driving; on each trip one member drives and another rides along.',
      columns: [
        { name: 'ride_id', type: 'integer', primaryKey: true, meaning: 'Trip number.' },
        { name: 'driver_id', type: 'integer', meaning: 'The member who drove this trip.' },
        { name: 'passenger_id', type: 'integer', meaning: 'The member who rode along; never the same person as the driver.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Members 14, 22, 37 and 51 drove. 14 rode twice, 22 twice, 37 once and 51 never, so 51 must appear with 0; member 40 only ever rode and must not appear.',
      rows: {
        rides: [
          [501, 14, 22],
          [502, 14, 37],
          [503, 22, 14],
          [504, 22, 40],
          [505, 37, 22],
          [506, 22, 14],
          [507, 51, 40],
        ],
      },
    },
    {
      id: 'mostly-never-passengers',
      name: 'Drivers who almost never ride',
      why: 'Driver 61 drove twice and rode once, so a plain COUNT after the join would double that ride; drivers 62 and 63 never rode and still need rows with 0.',
      rows: {
        rides: [
          [601, 61, 70],
          [602, 62, 71],
          [603, 61, 71],
          [604, 63, 61],
        ],
      },
    },
    {
      id: 'no-rides',
      name: 'No trips yet',
      why: 'With no trips nobody has driven, so there is no driver to report and the correct answer is empty.',
      rows: { rides: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['driver_id', 'cnt'],
      rows: [[14, 2], [22, 2], [37, 1], [51, 0]],
    },
    'mostly-never-passengers': {
      columns: ['driver_id', 'cnt'],
      rows: [[61, 1], [62, 0], [63, 0]],
    },
    'no-rides': {
      columns: ['driver_id', 'cnt'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each driver with the number of different trips on which they were the passenger.',
      why: 'A driver appears once per trip they drove, so the join repeats each passenger trip; counting distinct trip ids undoes that.',
      how: 'Driver 14 drove trips 501 and 502 and rode in 503 and 506, so the join gives 4 rows but only 2 distinct passenger trips.',
      alternatives: 'A correlated subquery (select count(*) from rides x where x.passenger_id = r.driver_id) avoids the duplication altogether.',
      tradeoff: 'DISTINCT inside COUNT fixes the duplication cheaply; starting from a distinct driver list avoids creating it.',
      when: 'Counting matches after a join whose left side already has several rows per group.',
    },
    {
      line: 2,
      what: 'Reads the trips in the driver role, calling this copy d.',
      why: 'Only people who have driven at least once belong in the answer, and this copy says who they are.',
      how: 'In the sample the drivers are 14, 22, 37 and 51; member 40 never appears as a driver.',
      alternatives: 'select distinct driver_id first (a CTE or derived table) and join to that list.',
      tradeoff: 'Using the raw table keeps a single SELECT the trace can draw, at the cost of the duplication fixed on line 1.',
      when: 'When the set of people to report is defined by one role in the table.',
    },
    {
      line: 3,
      what: 'Attaches every trip on which this driver was the passenger, keeping drivers who never were.',
      why: 'A LEFT JOIN gives a driver with no passenger trips one row of NULLs instead of dropping them.',
      how: 'Driver 51 has no trip with passenger_id 51, so they keep one row where p.ride_id is NULL.',
      alternatives: 'An inner join would lose driver 51 and every other driver with 0.',
      tradeoff: 'The NULL row counts as 0 because COUNT ignores NULLs, so no CASE is needed.',
      when: 'Every per-person count where some people have nothing to count.',
    },
    {
      line: 4,
      what: 'Makes one group per driver.',
      why: 'The answer has one row for each member who has driven.',
      how: 'Driver 22’s three driving rows, each joined to two passenger trips, form one group of six rows.',
      alternatives: 'Grouping by the passenger side would group the matches instead of the drivers.',
      tradeoff: 'Group by the column that defines one answer row.',
      when: 'Per-person summaries after a join.',
    },
    {
      line: 5,
      what: 'Lists drivers by id and ends the statement.',
      why: 'Any order is accepted; id order makes the result easy to check by eye.',
      how: 'The sample comes out as 14, 22, 37, 51.',
      alternatives: 'order by cnt desc would show the most frequent passengers first.',
      tradeoff: 'Sorting costs a little; leaving it out is also a correct answer here.',
      when: 'Presenting a per-person list to a reader.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated count per distinct driver',
      sql: `select distinct r.driver_id,
       (select count(*) from rides x where x.passenger_id = r.driver_id) as cnt
from rides r
order by r.driver_id;`,
      verdict: 'equivalent',
      explanation: 'For each distinct driver the subquery counts the trips with them as passenger, and returns 0 when there are none.',
      readability: 'Reads like the question: each driver, and how many times they were a passenger.',
      performance: 'One subquery per driver row; fine for small tables or with an index on passenger_id.',
      prefer: 'This when the join duplication is confusing; the join when you want to see the matching rows.',
    },
    {
      name: 'Inner join',
      sql: `select d.driver_id, count(distinct p.ride_id) as cnt
from rides d
join rides p on p.passenger_id = d.driver_id
group by d.driver_id
order by d.driver_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'mostly-never-passengers'],
      explanation: 'Drivers who never rode have no matching row and disappear instead of showing 0.',
      readability: 'Looks almost the same.',
      performance: 'Slightly cheaper, but incomplete.',
      prefer: 'The reference: every driver must appear.',
    },
  ],
  debugging: [
    {
      name: 'Counting joined rows instead of trips',
      sql: `select d.driver_id, count(p.ride_id) as cnt
from rides d
left join rides p on p.passenger_id = d.driver_id
group by d.driver_id
order by d.driver_id;`,
      errorPattern: null,
      differsOn: ['sample', 'mostly-never-passengers'],
      what: 'No error; drivers who drove several times get inflated counts.',
      where: '`count(p.ride_id)` without DISTINCT.',
      why: 'Each passenger trip is joined once per trip the person drove, so driver 14’s 2 passenger trips are counted 4 times.',
      diagnose: 'Compare a count with a manual look at passenger_id; a multiple of the true count points at join duplication.',
      fix: 'Count distinct p.ride_id, or start from a distinct list of drivers.',
      prevent: 'Before counting after a join, ask how many rows each left-side group already had.',
    },
    {
      name: 'Missing GROUP BY',
      sql: `select d.driver_id, count(distinct p.ride_id) as cnt
from rides d
left join rides p on p.passenger_id = d.driver_id;`,
      errorPattern: 'column "d.driver_id" must appear in the GROUP BY clause',
      what: 'PostgreSQL refuses the statement.',
      where: '`d.driver_id` next to an aggregate with no GROUP BY.',
      why: 'Without GROUP BY the whole table is one group, and there is no single driver_id for it.',
      diagnose: 'The error names the column that needs grouping.',
      fix: 'Add group by d.driver_id.',
      prevent: 'Every selected column that is not inside an aggregate goes in GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'Driver 51 finally rides along',
      hypothesis: 'A trip with 51 as the passenger moves 51 from 0 to 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into rides (ride_id, driver_id, passenger_id) values (508, 37, 51)'],
      why: 'The LEFT JOIN now finds a real match for 51 instead of a NULL row.',
      conclusion: 'Zero and non-zero counts are computed the same way; only the matches change.',
      changesResult: true,
    },
    {
      name: 'Driver 14 drives once more',
      hypothesis: 'Another trip driven by 14 adds a driving row, but 14’s passenger trips stay at 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into rides (ride_id, driver_id, passenger_id) values (508, 14, 40)'],
      why: 'The join now repeats 14’s passenger trips three times, but COUNT(DISTINCT ride_id) still sees two trips.',
      conclusion: 'COUNT(DISTINCT …) makes the answer independent of how many times a person drove.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A campus car-pooling scheme wants to know whether its drivers also share the load as passengers, so it counts how often each driver has ridden along.',
    statement: 'For every member who has driven at least once, return driver_id and cnt: the number of trips on which that member was the passenger. Drivers who never rode appear with 0; people who only rode do not appear. Any order is accepted.',
    objective: 'Join a table to itself across two roles with a LEFT JOIN and count without double counting.',
    assumptions: ['A member never drives and rides on the same trip.', 'A driver who never rode appears with 0.', 'Members who only ever rode are not drivers and are not listed.'],
    intuition: 'Take everyone who appears as a driver, look up the trips where that same person is the passenger, and count those trips; nobody found means 0.',
    construction: ['Read rides as the driver list d.', 'LEFT JOIN rides p where p.passenger_id = d.driver_id.', 'Group by driver.', 'Count distinct passenger trips.'],
    processing: 'FROM rides d → LEFT JOIN rides p (passenger = driver) → GROUP BY driver_id → COUNT(DISTINCT p.ride_id) → SELECT → ORDER BY.',
    complexity: 'The join can produce (driving trips × passenger trips) rows per person; with an index on passenger_id it is about O(n + matches).',
    mistakes: ['An inner join that drops drivers with 0.', 'Counting joined rows, which multiplies by the number of trips driven.', 'Listing people who only ever rode.'],
    hints: ['Which copy of the table decides who is in the answer?', 'How many rows does driver 14 have before the join?', 'What does COUNT do with NULL?'],
    edgeCases: ['A driver who never rode: 0.', 'A driver who drove many times: no inflated count.', 'A person who only rode: absent.', 'No trips: empty answer.'],
    postgresNotes: ['The source’s solution uses a CTE with SELECT DISTINCT driver_id; PostgreSQL runs that unchanged, but Odyssey’s trace draws only single SELECTs, so the reference counts distinct trips instead.', 'GROUP BY 1 (by position) works in both databases, but naming the column is clearer.'],
    practice: 'Also return how many trips each driver drove, next to how many times they rode.',
  },
};
