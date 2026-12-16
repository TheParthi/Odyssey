import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.passenger_id,
       case when (select count(*)
                  from passengers e
                  where e.flight_id = p.flight_id
                    and e.booking_time < p.booking_time) < f.capacity
            then 'Confirmed' else 'Waitlist' end as "Status"
from passengers p
join flights f on f.flight_id = p.flight_id
order by p.passenger_id;`;

export const flightTicketConfirmedWaitlist: SqlProblemDef = {
  id: 'flight-ticket-confirmed-waitlist',
  title: 'Confirmed or waitlisted, in booking order',
  catalogueIds: ['lc2793'],
  interpreted: false,
  area: 14,
  concepts: [
    'a correlated subquery that counts earlier rows',
    'position in a group without a window function',
    'CASE to turn a comparison into a label',
    'quoting an output column with a capital letter',
  ],
  tables: [
    {
      name: 'flights',
      meaning: 'Flights a charter company sells seats on, with the number of seats each has.',
      columns: [
        { name: 'flight_id', type: 'integer', primaryKey: true, meaning: 'Flight number.' },
        { name: 'capacity', type: 'integer', meaning: 'Seats available on the flight.' },
      ],
    },
    {
      name: 'passengers',
      meaning: 'Seat requests, each from one passenger for one flight, with the moment the request was made.',
      columns: [
        { name: 'passenger_id', type: 'integer', primaryKey: true, meaning: 'Passenger number; not related to booking order.' },
        { name: 'flight_id', type: 'integer', references: 'flights.flight_id', meaning: 'The flight the passenger asked for.' },
        { name: 'booking_time', type: 'timestamp', meaning: 'When the request was made; no two requests share a moment.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'On flight 501 (2 seats) passenger 4 booked first and 3 second, so passenger 1, despite the lowest number, is waitlisted; flight 502 has one seat for two people; 503 has room to spare.',
      rows: {
        flights: [
          [501, 2],
          [502, 1],
          [503, 3],
        ],
        passengers: [
          [1, 501, '2024-06-01 10:15:00'],
          [2, 502, '2024-06-01 09:00:00'],
          [3, 501, '2024-06-01 08:40:00'],
          [4, 501, '2024-05-31 18:00:00'],
          [5, 502, '2024-06-01 11:30:00'],
          [6, 503, '2024-06-01 12:00:00'],
        ],
      },
    },
    {
      id: 'seconds-apart',
      name: 'Bookings seconds apart around midnight',
      why: 'On one-seat flight 601, passenger 11 booked one second before passenger 10 and takes the seat; on 603 the evening booking of 29 June beats two morning bookings of 30 June.',
      rows: {
        flights: [
          [601, 1],
          [602, 3],
          [603, 2],
        ],
        passengers: [
          [10, 601, '2024-07-01 23:59:59'],
          [11, 601, '2024-07-01 23:59:58'],
          [12, 602, '2024-07-02 00:00:01'],
          [13, 603, '2024-06-30 08:00:00'],
          [14, 603, '2024-06-30 08:05:00'],
          [15, 603, '2024-06-29 22:00:00'],
        ],
      },
    },
    {
      id: 'no-passengers',
      name: 'No passengers',
      why: 'A flight exists but nobody has asked for a seat, so there are no passengers to label and the answer is empty.',
      rows: {
        flights: [[701, 2]],
        passengers: [],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['passenger_id', 'Status'],
      rows: [[1, 'Waitlist'], [2, 'Confirmed'], [3, 'Confirmed'], [4, 'Confirmed'], [5, 'Waitlist'], [6, 'Confirmed']],
    },
    'seconds-apart': {
      columns: ['passenger_id', 'Status'],
      rows: [[10, 'Waitlist'], [11, 'Confirmed'], [12, 'Confirmed'], [13, 'Confirmed'], [14, 'Waitlist'], [15, 'Confirmed']],
    },
    'no-passengers': {
      columns: ['passenger_id', 'Status'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each passenger’s number, one row per seat request.',
      why: 'Every passenger needs a status, and the answer is keyed by passenger.',
      how: 'Six passengers in the sample give six rows, 1 to 6.',
      alternatives: 'Adding p.flight_id would make the report easier to check but is not asked for.',
      tradeoff: 'Only the requested columns are returned so the answer matches exactly.',
      when: 'Per-row labelling reports.',
    },
    {
      line: 2,
      what: 'Starts a CASE whose test is a count of the requests made before this one.',
      why: 'A passenger’s place in the queue is how many people on the same flight booked earlier.',
      how: 'For passenger 1 on flight 501, passengers 3 and 4 booked earlier, so the count is 2.',
      alternatives: 'rank() over (partition by flight_id order by booking_time) - 1 gives the same position with a window.',
      tradeoff: 'The subquery is drawable step by step; the window is shorter and faster on large tables.',
      when: 'Finding a row’s position in its group when windows are not available or not wanted.',
    },
    {
      line: 3,
      what: 'Looks at every seat request again, as `e` (the earlier ones).',
      why: 'The subquery needs a second copy of passengers to compare against the current one.',
      how: 'For each of the six sample passengers, all six requests are scanned again.',
      alternatives: 'A self-join of passengers with GROUP BY would gather the same earlier requests.',
      tradeoff: 'The scalar subquery keeps one output row per passenger without regrouping.',
      when: 'Comparing a row against other rows of the same table.',
    },
    {
      line: 4,
      what: 'Restricts the comparison to requests for the same flight.',
      why: 'Seats are per flight; a booking on another flight does not take this flight’s seat.',
      how: 'For passenger 1 only passengers 3 and 4 (also flight 501) remain, besides passenger 1 itself.',
      alternatives: 'Leaving this out would rank passengers across all flights at once.',
      tradeoff: 'This correlation is what makes the subquery a per-flight queue.',
      when: 'Per-group positions with a correlated subquery.',
    },
    {
      line: 5,
      what: 'Counts only strictly earlier requests and compares the count with the seats.',
      why: 'If fewer people booked before you than there are seats, a seat is still free for you.',
      how: 'Passenger 3: one earlier request (4) < 2 seats, confirmed. Passenger 1: two earlier < 2 is false, waitlisted.',
      alternatives: 'Counting earlier-or-equal requests and comparing with <= capacity gives the same result.',
      tradeoff: 'Strict < on both sides avoids counting the passenger themselves.',
      when: 'First-come, first-served allocation of a limited number of places.',
    },
    {
      line: 6,
      what: 'Labels the passenger Confirmed or Waitlist and names the column "Status".',
      why: 'The answer uses those two words and a column called Status with a capital S.',
      how: 'In the sample passengers 2, 3, 4 and 6 are Confirmed; 1 and 5 are on the Waitlist.',
      alternatives: 'Without the double quotes PostgreSQL would name the column status in lower case.',
      tradeoff: 'Quoted names must be quoted every time they are referred to later.',
      when: 'Matching an output column name that has capitals or spaces.',
    },
    {
      line: 7,
      what: 'Reads each seat request as `p`.',
      why: 'Every request is a row of the answer.',
      how: 'Six sample requests on three flights.',
      alternatives: 'Starting from flights would add rows for flights without passengers, which are not wanted.',
      tradeoff: 'Starting from passengers gives exactly one row per passenger.',
      when: 'When the answer has one row per item of a table.',
    },
    {
      line: 8,
      what: 'Attaches the flight’s capacity to each request.',
      why: 'The CASE needs the number of seats on the passenger’s flight.',
      how: 'Passengers 1, 3 and 4 get capacity 2 from flight 501.',
      alternatives: '(select capacity from flights where flight_id = p.flight_id) inside the CASE would avoid the join.',
      tradeoff: 'An inner join is safe because every request refers to an existing flight.',
      when: 'Fetching a per-parent setting for each child row.',
    },
    {
      line: 9,
      what: 'Lists passengers by number and ends the statement.',
      why: 'The question asks for ascending passenger_id, not booking order.',
      how: 'Passenger 1 (waitlisted) comes first even though they booked last on 501.',
      alternatives: 'Ordering by booking_time would show the queue as it formed.',
      tradeoff: 'passenger_id is unique, so the order is fully determined.',
      when: 'Every answer whose row order is part of the specification.',
    },
  ],
  alternatives: [
    {
      name: 'RANK window',
      sql: `select p.passenger_id,
       case when rank() over (partition by p.flight_id order by p.booking_time) <= f.capacity
            then 'Confirmed' else 'Waitlist' end as "Status"
from passengers p
join flights f on f.flight_id = p.flight_id
order by p.passenger_id;`,
      verdict: 'equivalent',
      explanation: 'rank() numbers each flight’s requests by booking time; the first capacity of them get seats. Because booking times are distinct, rank − 1 is exactly the count of earlier requests.',
      readability: 'Shorter and the usual way to write it.',
      performance: 'One sort per flight instead of a subquery per passenger: better on large tables.',
      prefer: 'The window when it is available and the table is large.',
    },
    {
      name: 'Queue by passenger number',
      sql: `select p.passenger_id,
       case when (select count(*)
                  from passengers e
                  where e.flight_id = p.flight_id
                    and e.passenger_id < p.passenger_id) < f.capacity
            then 'Confirmed' else 'Waitlist' end as "Status"
from passengers p
join flights f on f.flight_id = p.flight_id
order by p.passenger_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'seconds-apart'],
      explanation: 'Passenger numbers do not follow booking order: on flight 501 passenger 1 would wrongly take a seat from passenger 4, who booked first.',
      readability: 'Looks reasonable, which is why it is tempting.',
      performance: 'The same.',
      prefer: 'The reference: seats go in booking order.',
    },
  ],
  debugging: [
    {
      name: 'Off by one with <=',
      sql: `select p.passenger_id,
       case when (select count(*)
                  from passengers e
                  where e.flight_id = p.flight_id
                    and e.booking_time < p.booking_time) <= f.capacity
            then 'Confirmed' else 'Waitlist' end as "Status"
from passengers p
join flights f on f.flight_id = p.flight_id
order by p.passenger_id;`,
      errorPattern: null,
      differsOn: ['sample', 'seconds-apart'],
      what: 'No error, but each full flight confirms one passenger too many.',
      where: '`<= f.capacity` after the subquery.',
      why: 'The count is of people ahead of you; with 2 seats and 2 people ahead, you are third and should wait.',
      diagnose: 'Count the Confirmed rows on flight 501: three, for two seats.',
      fix: 'Use strict `<`: people ahead must be fewer than the seats.',
      prevent: 'Check the boundary with a tiny example: one seat, two passengers.',
    },
    {
      name: 'Single-quoted column alias',
      sql: `select p.passenger_id,
       case when (select count(*)
                  from passengers e
                  where e.flight_id = p.flight_id
                    and e.booking_time < p.booking_time) < f.capacity
            then 'Confirmed' else 'Waitlist' end as 'Status'
from passengers p
join flights f on f.flight_id = p.flight_id
order by p.passenger_id;`,
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL refuses the statement with a syntax error.',
      where: "`as 'Status'`.",
      why: 'Single quotes make a string value, not a name. MySQL accepts a string as an alias; PostgreSQL needs double quotes for names.',
      diagnose: "The error points at 'Status'.",
      fix: 'Write `as "Status"`.',
      prevent: 'Single quotes for values, double quotes for names, always.',
    },
  ],
  experiments: [
    {
      name: 'Passenger 4 cancels',
      hypothesis: 'If the first booker on flight 501 cancels, passenger 1 moves up into a confirmed seat.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['delete from passengers where passenger_id = 4'],
      why: 'Only passenger 3 now booked before passenger 1, and 1 < 2 seats.',
      conclusion: 'Status depends on who is ahead in the queue, so removing one request can promote another.',
      changesResult: true,
    },
    {
      name: 'More seats on a flight with room',
      hypothesis: 'Raising flight 503’s capacity from 3 to 10 changes nothing, because its only passenger is already confirmed.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update flights set capacity = 10 where flight_id = 503'],
      why: 'Passenger 6 has 0 people ahead, which is below 3 and below 10 alike.',
      conclusion: 'Capacity only matters on flights where the queue is longer than the seats.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A charter company sells seats first come, first served. Once a flight is full, later requests go on a waitlist, and the desk needs each passenger’s status.',
    statement: 'Seats on each flight go to requests in order of booking_time; once the flight’s capacity is used up, later requests are waitlisted. Return passenger_id and Status (\'Confirmed\' or \'Waitlist\') for every passenger, ordered by passenger_id ascending.',
    objective: 'Find a row’s position within its group with a correlated count of earlier rows, and label it with CASE.',
    assumptions: [
      'No two requests share a booking_time.',
      'Every request is for an existing flight.',
      'The column is named Status with a capital S, so it is quoted in PostgreSQL.',
    ],
    intuition: 'You get a seat if fewer people booked the same flight before you than there are seats. Count those earlier bookings and compare with the capacity.',
    construction: [
      'Join each passenger to their flight’s capacity.',
      'Count the same flight’s requests with an earlier booking_time.',
      'If that count is below capacity, Confirmed; otherwise Waitlist.',
      'Quote the "Status" alias and order by passenger_id.',
    ],
    processing: 'FROM passengers → JOIN flights → for each row, run the correlated count → CASE in SELECT → ORDER BY passenger_id.',
    complexity: 'The subquery scans passengers once per passenger: O(p²) without an index on (flight_id, booking_time); the window form is O(p log p).',
    mistakes: [
      'Ordering the queue by passenger_id instead of booking_time.',
      'Comparing with <= capacity and confirming one passenger too many.',
      'Writing the alias in single quotes as MySQL allows.',
    ],
    hints: [
      'How many people are ahead of you in the queue for your flight?',
      'With 2 seats and 2 people ahead, do you get a seat?',
      'Which quotes does PostgreSQL use for names?',
    ],
    edgeCases: [
      'Bookings one second apart: the earlier one wins.',
      'Passenger numbers that do not follow booking order.',
      'A flight with spare seats: everyone confirmed.',
      'No passengers: empty.',
    ],
    postgresNotes: [
      'Output column names with capitals need double quotes in PostgreSQL, which folds unquoted names to lower case.',
      'MySQL accepts a single-quoted alias such as AS \'Status\'; PostgreSQL treats it as a string and reports a syntax error.',
      'MySQL’s IF(cond, a, b) becomes CASE WHEN cond THEN a ELSE b END.',
    ],
    practice: 'Also return each waitlisted passenger’s position on the waitlist (1 for the first person waiting).',
  },
};
