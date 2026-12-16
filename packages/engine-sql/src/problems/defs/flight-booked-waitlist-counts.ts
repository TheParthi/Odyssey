import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f.flight_id,
       least(count(p.passenger_id), f.capacity) as booked_cnt,
       greatest(count(p.passenger_id) - f.capacity, 0) as waitlist_cnt
from flights f
left join passengers p on p.flight_id = f.flight_id
group by f.flight_id, f.capacity
order by f.flight_id;`;

export const flightBookedWaitlistCounts: SqlProblemDef = {
  id: 'flight-booked-waitlist-counts',
  title: 'Booked and waitlisted passengers per flight',
  catalogueIds: ['lc2783'],
  interpreted: false,
  area: 11,
  concepts: [
    'LEFT JOIN keeps flights with no passengers',
    'COUNT(column) ignores the NULL row of an outer join',
    'LEAST and GREATEST to cap and floor a number',
    'GROUP BY every selected column',
  ],
  tables: [
    {
      name: 'flights',
      meaning: 'Flights a regional airline operates, with the number of seats each can sell.',
      columns: [
        { name: 'flight_id', type: 'integer', primaryKey: true, meaning: 'Flight number.' },
        { name: 'capacity', type: 'integer', meaning: 'Seats available for booking on the flight.' },
      ],
    },
    {
      name: 'passengers',
      meaning: 'People who asked for a seat on a flight; those beyond its capacity go on the waitlist.',
      columns: [
        { name: 'passenger_id', type: 'integer', primaryKey: true, meaning: 'Passenger number.' },
        { name: 'flight_id', type: 'integer', references: 'flights.flight_id', meaning: 'The flight the passenger asked to travel on.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Flight 301 is oversold (5 requests for 3 seats), 302 has spare seats, 303 is exactly full and 304 has no passengers at all but must still be listed with zeros.',
      rows: {
        flights: [
          [301, 3],
          [302, 4],
          [303, 2],
          [304, 5],
        ],
        passengers: [
          [1, 301],
          [2, 302],
          [3, 301],
          [4, 303],
          [5, 301],
          [6, 301],
          [7, 303],
          [8, 302],
          [9, 301],
        ],
      },
    },
    {
      id: 'one-seat-flights',
      name: 'One-seat flights',
      why: 'A one-seat flight with four requests books 1 and waitlists 3; another with one request is exactly full; an empty one shows 0 and 0, not 1 booked from the outer join’s NULL row.',
      rows: {
        flights: [
          [410, 1],
          [411, 1],
          [412, 1],
        ],
        passengers: [
          [21, 410],
          [22, 410],
          [23, 411],
          [24, 410],
          [25, 410],
        ],
      },
    },
    {
      id: 'no-flights',
      name: 'No flights',
      why: 'With no flights scheduled there is nothing to report, so the answer is empty.',
      rows: { flights: [], passengers: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['flight_id', 'booked_cnt', 'waitlist_cnt'],
      rows: [[301, 3, 2], [302, 2, 0], [303, 2, 0], [304, 0, 0]],
    },
    'one-seat-flights': {
      columns: ['flight_id', 'booked_cnt', 'waitlist_cnt'],
      rows: [[410, 1, 3], [411, 1, 0], [412, 0, 0]],
    },
    'no-flights': {
      columns: ['flight_id', 'booked_cnt', 'waitlist_cnt'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each flight’s number, one row per flight.',
      why: 'The report has one line per flight, including flights nobody has booked.',
      how: 'flight_id comes from flights, so 304 appears even though no sample passenger chose it.',
      alternatives: 'p.flight_id would be NULL for flight 304 after the LEFT JOIN.',
      tradeoff: 'Take the key from the table that defines the rows of the answer.',
      when: 'Per-item reports built on an outer join.',
    },
    {
      line: 2,
      what: 'Counts the flight’s passengers but never more than its capacity: the booked seats.',
      why: 'Only as many people as there are seats can be booked; the rest wait.',
      how: 'Flight 301 has 5 requests and 3 seats, so least(5, 3) = 3; flight 302 has 2 requests, least(2, 4) = 2.',
      alternatives: 'case when count(p.passenger_id) > f.capacity then f.capacity else count(p.passenger_id) end says the same thing longhand.',
      tradeoff: 'LEAST is shorter; CASE spells the rule out for readers who do not know LEAST.',
      when: 'Capping any count or amount at a limit.',
    },
    {
      line: 3,
      what: 'Counts how many requests exceed the capacity, never below zero: the waitlist.',
      why: 'A flight with spare seats has nobody waiting, not a negative number of people.',
      how: 'Flight 301: greatest(5 − 3, 0) = 2. Flight 302: greatest(2 − 4, 0) = 0 instead of −2.',
      alternatives: 'count(p.passenger_id) - least(count(p.passenger_id), f.capacity) gives the same by subtracting the booked count.',
      tradeoff: 'GREATEST with 0 states the floor directly; the subtraction ties the two columns together.',
      when: 'Any overflow, shortfall or excess that cannot be negative.',
    },
    {
      line: 4,
      what: 'Reads every flight, calling the table `f`.',
      why: 'Every flight must be reported, even one with no passengers.',
      how: 'Four flights in the sample, 301 to 304.',
      alternatives: 'Starting from passengers would lose flight 304, which has no passenger rows.',
      tradeoff: 'Starting from the table that lists every reported item is what makes the LEFT JOIN work.',
      when: 'Reports that must cover every member of a list.',
    },
    {
      line: 5,
      what: 'Attaches each flight’s passengers, keeping flights that have none.',
      why: 'An inner join would drop flight 304 instead of showing it with zeros.',
      how: 'Flight 301 gets five rows; flight 304 gets one row whose p columns are all NULL.',
      alternatives: 'Correlated subqueries counting passengers per flight would avoid the join altogether.',
      tradeoff: 'The join plus GROUP BY counts everything in one pass; subqueries repeat the count per expression.',
      when: 'Counting children per parent when some parents have no children.',
    },
    {
      line: 6,
      what: 'Makes one group per flight, carrying its capacity along.',
      why: 'Counts are per flight, and capacity is used outside an aggregate so it must be grouped too.',
      how: 'Flight 301’s five joined rows form one group with capacity 3.',
      alternatives: 'group by f.flight_id alone is valid PostgreSQL because flight_id is the key, but Odyssey’s trace draws the explicit list.',
      tradeoff: 'Listing capacity costs nothing since it is fixed per flight, and makes the grouping obvious.',
      when: 'Whenever a non-aggregated column appears in SELECT.',
    },
    {
      line: 7,
      what: 'Lists flights in ascending number order and ends the statement.',
      why: 'The question asks for the rows ordered by flight_id.',
      how: 'Rows come out 301, 302, 303, 304 in the sample.',
      alternatives: 'Ordering by waitlist_cnt desc would put the most oversold flights first.',
      tradeoff: 'flight_id is unique, so the order is fully determined.',
      when: 'Every answer whose row order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'CASE instead of LEAST and GREATEST',
      sql: `select f.flight_id,
       case when count(p.passenger_id) > f.capacity then f.capacity else count(p.passenger_id) end as booked_cnt,
       case when count(p.passenger_id) > f.capacity then count(p.passenger_id) - f.capacity else 0 end as waitlist_cnt
from flights f
left join passengers p on p.flight_id = f.flight_id
group by f.flight_id, f.capacity
order by f.flight_id;`,
      verdict: 'equivalent',
      explanation: 'Both CASE expressions split the requests at the capacity: up to it are booked, beyond it are waitlisted.',
      readability: 'Longer, but every reader knows CASE.',
      performance: 'The same.',
      prefer: 'CASE when the audience may not know LEAST and GREATEST.',
    },
    {
      name: 'Inner join',
      sql: `select f.flight_id,
       least(count(p.passenger_id), f.capacity) as booked_cnt,
       greatest(count(p.passenger_id) - f.capacity, 0) as waitlist_cnt
from flights f
join passengers p on p.flight_id = f.flight_id
group by f.flight_id, f.capacity
order by f.flight_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'one-seat-flights'],
      explanation: 'Flights with no passengers (304, 412) have nothing to join to and disappear instead of showing 0 and 0.',
      readability: 'Looks identical.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: every flight must be reported.',
    },
  ],
  debugging: [
    {
      name: 'count(*) after a LEFT JOIN',
      sql: `select f.flight_id,
       least(count(*), f.capacity) as booked_cnt,
       greatest(count(*) - f.capacity, 0) as waitlist_cnt
from flights f
left join passengers p on p.flight_id = f.flight_id
group by f.flight_id, f.capacity
order by f.flight_id;`,
      errorPattern: null,
      differsOn: ['sample', 'one-seat-flights'],
      what: 'No error, but empty flights show 1 booked passenger.',
      where: '`count(*)` on lines 2 and 3.',
      why: 'The LEFT JOIN gives an empty flight one row full of NULLs, and count(*) counts that row.',
      diagnose: 'Flight 304, which nobody booked, reports booked_cnt 1.',
      fix: 'Count a column from passengers: count(p.passenger_id) skips the NULL.',
      prevent: 'After a LEFT JOIN, always count a column from the right-hand table.',
    },
    {
      name: 'MySQL IF()',
      sql: `select f.flight_id,
       if(count(p.passenger_id) > f.capacity, f.capacity, count(p.passenger_id)) as booked_cnt
from flights f
left join passengers p on p.flight_id = f.flight_id
group by f.flight_id, f.capacity;`,
      errorPattern: 'function if\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(count(p.passenger_id) > f.capacity, …)`.',
      why: 'IF() is a MySQL function; PostgreSQL has CASE, LEAST and GREATEST instead.',
      diagnose: 'The error says no function named if exists for those argument types.',
      fix: 'Use `least(count(p.passenger_id), f.capacity)` or a CASE expression.',
      prevent: 'Reach for CASE for any condition inside an expression in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'One more request for flight 302',
      hypothesis: 'A third request for flight 302 (4 seats) raises booked_cnt to 3 and leaves the waitlist at 0.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into passengers (passenger_id, flight_id) values (10, 302)'],
      why: 'Three requests are still within four seats, so LEAST returns the count itself.',
      conclusion: 'Below capacity every request is booked; the waitlist only grows once the seats run out.',
      changesResult: true,
    },
    {
      name: 'A bigger plane for flight 301',
      hypothesis: 'Raising flight 301’s capacity from 3 to 5 books all five passengers and empties its waitlist.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update flights set capacity = 5 where flight_id = 301'],
      why: 'least(5, 5) = 5 and greatest(5 − 5, 0) = 0.',
      conclusion: 'The split depends only on the count and the capacity, so changing either moves passengers between the two columns.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A regional airline overbooks some flights. Operations wants, for every flight, how many passengers hold a seat and how many are on the waitlist.',
    statement: 'Passengers beyond a flight’s capacity are waitlisted. For every flight return flight_id, booked_cnt (passengers holding a seat) and waitlist_cnt (passengers waiting), including flights with no passengers, which show 0 and 0. Order by flight_id ascending.',
    objective: 'Combine a LEFT JOIN with COUNT(column) and use LEAST / GREATEST to split one count at a limit.',
    assumptions: [
      'Every passenger row refers to an existing flight.',
      'Which passengers are booked does not matter here, only how many.',
      'Capacity is never negative.',
    ],
    intuition: 'Count each flight’s requests. If the count fits the capacity, all are booked; otherwise capacity are booked and the rest wait. That is “the smaller of count and capacity” and “the excess, but not below zero”.',
    construction: [
      'Start from flights and LEFT JOIN passengers.',
      'Group by flight_id and capacity.',
      'booked_cnt = least(count(p.passenger_id), capacity).',
      'waitlist_cnt = greatest(count(p.passenger_id) − capacity, 0), then order by flight_id.',
    ],
    processing: 'FROM flights → LEFT JOIN passengers → GROUP BY flight_id, capacity → count per group → LEAST / GREATEST in SELECT → ORDER BY flight_id.',
    complexity: 'One join and one grouping pass: about O(f + p) with a hash join.',
    mistakes: [
      'An inner join that drops flights with no passengers.',
      'count(*) after the LEFT JOIN, counting the NULL row as a passenger.',
      'A waitlist computed as count − capacity without the floor at 0, giving negative numbers.',
    ],
    hints: [
      'Which flights have no rows in passengers?',
      'What does count(*) count for a flight with no passengers after a LEFT JOIN?',
      'How do you stop count − capacity from going negative?',
    ],
    edgeCases: [
      'Flight with no passengers: 0 and 0.',
      'Flight exactly full: all booked, waitlist 0.',
      'One-seat flight with many requests.',
      'No flights: empty.',
    ],
    postgresNotes: [
      'MySQL’s IF(cond, a, b) does not exist in PostgreSQL; use CASE, or LEAST / GREATEST for caps and floors.',
      'MySQL lets GROUP BY 1 stand for the first column; PostgreSQL allows it too, but naming the columns is clearer.',
    ],
    practice: 'Add a column with the share of each flight’s requests that are waitlisted, as a percentage rounded to one decimal.',
  },
};
