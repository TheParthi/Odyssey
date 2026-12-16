import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select b.bus_id,
       count(case when e.bus_id is null then p.passenger_id end) as passengers_cnt
from buses b
left join passengers p on p.arrival_time <= b.arrival_time
left join buses e on e.arrival_time >= p.arrival_time and e.arrival_time < b.arrival_time
group by b.bus_id
order by b.bus_id;`;

export const busPassengersFirstBus: SqlProblemDef = {
  id: 'bus-passengers-first-bus',
  title: 'Passengers per bus when everyone takes the first bus',
  catalogueIds: ['lc2142'],
  interpreted: false,
  area: 11,
  concepts: [
    'non-equi LEFT JOIN (arrived at or before the bus)',
    'anti-join on a second copy of the same table',
    'conditional COUNT keeps buses with zero passengers',
    'one bus per arrival time',
  ],
  tables: [
    {
      name: 'buses',
      meaning: 'Buses that stopped at a hill-station shuttle stop on one morning, with the minute each arrived.',
      columns: [
        { name: 'bus_id', type: 'integer', primaryKey: true, meaning: 'Bus number painted on the shuttle.' },
        { name: 'arrival_time', type: 'integer', meaning: 'Minutes after the stop opened when the bus arrived; no two buses share a minute.' },
      ],
    },
    {
      name: 'passengers',
      meaning: 'People who walked up to the same stop that morning, with the minute each arrived.',
      columns: [
        { name: 'passenger_id', type: 'integer', primaryKey: true, meaning: 'Ticket number of the passenger.' },
        { name: 'arrival_time', type: 'integer', meaning: 'Minutes after the stop opened when the passenger reached the stop.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample morning',
      why: 'Passenger 102 arrives in the same minute as bus 11 and still boards it; bus 14 comes after everyone is gone and carries nobody; passenger 107 misses the last bus.',
      rows: {
        buses: [
          [11, 8],
          [12, 21],
          [13, 15],
          [14, 30],
        ],
        passengers: [
          [101, 2],
          [102, 8],
          [103, 9],
          [104, 14],
          [105, 15],
          [106, 16],
          [107, 33],
        ],
      },
    },
    {
      id: 'bunched-arrivals',
      name: 'Everyone arrives before the first bus',
      why: 'All four passengers are waiting when bus 22 (the earliest by time, not by number) arrives, so it takes them all and buses 21 and 23 run empty.',
      rows: {
        buses: [
          [21, 50],
          [22, 20],
          [23, 35],
        ],
        passengers: [
          [1, 3],
          [2, 7],
          [3, 20],
          [4, 20],
        ],
      },
    },
    {
      id: 'quiet-stop',
      name: 'Buses but no passengers',
      why: 'Nobody came to the stop, yet both buses must still be listed with a count of 0.',
      rows: {
        buses: [
          [5, 40],
          [6, 10],
        ],
        passengers: [],
      },
    },
    {
      id: 'no-buses',
      name: 'No buses ran',
      why: 'Passengers waited but no bus came, so there is no bus to report and the answer is empty.',
      rows: {
        buses: [],
        passengers: [
          [1, 5],
          [2, 6],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['bus_id', 'passengers_cnt'],
      rows: [[11, 2], [12, 1], [13, 3], [14, 0]],
    },
    'bunched-arrivals': {
      columns: ['bus_id', 'passengers_cnt'],
      rows: [[21, 0], [22, 4], [23, 0]],
    },
    'quiet-stop': {
      columns: ['bus_id', 'passengers_cnt'],
      rows: [[5, 0], [6, 0]],
    },
    'no-buses': {
      columns: ['bus_id', 'passengers_cnt'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number of each bus, one row per bus.',
      why: 'The answer has one line per bus, including buses that carried nobody.',
      how: 'bus_id comes from the buses copy `b`, so bus 14 in the sample appears even though no passenger boards it.',
      alternatives: 'Taking p or e columns here would give NULL for empty buses, which is why the key comes from b.',
      tradeoff: 'Reading the key from the table that defines the rows is always safe after LEFT JOINs.',
      when: 'Any per-item report built on top of outer joins.',
    },
    {
      line: 2,
      what: 'Counts the passengers for whom this bus is the first bus at or after their arrival.',
      why: 'A passenger joined to this bus only boards it when no earlier bus was also available to them.',
      how: 'For bus 13 (minute 15), passengers 103, 104 and 105 have no bus between their arrival and minute 15, so e is NULL and they count: 3.',
      alternatives: 'count(p.passenger_id) filter (where e.bus_id is null) says the same thing with FILTER.',
      tradeoff: 'CASE inside COUNT works in every SQL dialect; FILTER is PostgreSQL syntax that reads more plainly.',
      when: 'Counting only the joined rows that passed an anti-join test.',
    },
    {
      line: 3,
      what: 'Reads every bus, calling this copy of the table `b`.',
      why: 'Every bus must appear in the answer, even one that carried nobody.',
      how: 'The sample has four buses: 11, 12, 13 and 14, arriving at minutes 8, 21, 15 and 30.',
      alternatives: 'Starting from passengers would lose the empty buses entirely.',
      tradeoff: 'Start from the table whose rows the question lists.',
      when: 'Per-bus, per-shop or per-person reports where some have nothing.',
    },
    {
      line: 4,
      what: 'Pairs each bus with every passenger who had arrived by the time it came.',
      why: 'Only a passenger already at the stop can board; arriving in the same minute counts.',
      how: 'Bus 11 at minute 8 pairs with passengers 101 (minute 2) and 102 (minute 8); bus 14 pairs with the first six passengers.',
      alternatives: 'Using < instead of <= would wrongly make passenger 102 wait for a later bus.',
      tradeoff: 'A non-equi join produces many pairs; the next line throws away the ones that boarded earlier.',
      when: 'Matching events to the first later event, such as orders to shipments.',
    },
    {
      line: 5,
      what: 'Looks for an earlier bus that this passenger could have taken instead.',
      why: 'If such a bus exists, the passenger left on it and must not be counted for this bus.',
      how: 'For bus 14 and passenger 106 (minute 16) it finds bus 12 at minute 21, so that pair is not counted for bus 14.',
      alternatives: 'A NOT EXISTS subquery in a correlated count expresses the same anti-join.',
      tradeoff: 'The extra join multiplies rows a little, but keeps the whole query one flat SELECT.',
      when: 'Finding the first, last or nearest matching row without window functions.',
    },
    {
      line: 6,
      what: 'Makes one group per bus so its passengers can be counted.',
      why: 'The answer is one count per bus.',
      how: 'Bus 13 gets one group holding its joined rows for passengers 101 to 105, of which 103, 104 and 105 count.',
      alternatives: 'Grouping by b.bus_id and b.arrival_time gives the same groups, since bus_id is the key.',
      tradeoff: 'Grouping by the key alone is enough here because only the key is selected.',
      when: 'Per-row aggregates after a join that fans rows out.',
    },
    {
      line: 7,
      what: 'Lists buses by number, which the question asks for.',
      why: 'The required order is bus_id ascending, not arrival order.',
      how: 'The sample comes out as 11, 12, 13, 14 even though bus 13 arrived before bus 12.',
      alternatives: 'Ordering by b.arrival_time would show the morning in time order instead.',
      tradeoff: 'bus_id is unique, so this order is fully deterministic.',
      when: 'Whenever the question names the output order.',
    },
  ],
  alternatives: [
    {
      name: 'Running total minus the previous bus (LAG)',
      sql: `select b.bus_id,
       count(p.passenger_id) - lag(count(p.passenger_id), 1, 0) over (order by b.arrival_time) as passengers_cnt
from buses b
left join passengers p on p.arrival_time <= b.arrival_time
group by b.bus_id, b.arrival_time
order by b.bus_id;`,
      verdict: 'equivalent',
      explanation: 'Each bus counts everyone who arrived by its time; subtracting the previous bus’s count (by arrival time) leaves only those who boarded this bus.',
      readability: 'Short once LAG is known, but the window runs over grouped counts, which takes a moment to read.',
      performance: 'One join and one sort for the window; similar on small data.',
      prefer: 'This when window functions are allowed; the reference when the query must stay a plain SELECT.',
    },
    {
      name: 'Correlated count with NOT EXISTS',
      sql: `select b.bus_id,
       (select count(*)
        from passengers p
        where p.arrival_time <= b.arrival_time
          and not exists (select 1 from buses e where e.arrival_time >= p.arrival_time and e.arrival_time < b.arrival_time)) as passengers_cnt
from buses b
order by b.bus_id;`,
      verdict: 'equivalent',
      explanation: 'For each bus, count the passengers who had arrived and for whom no earlier bus was available.',
      readability: 'Reads almost like the rule in English.',
      performance: 'Runs the subquery once per bus; fine for a timetable.',
      prefer: 'This when explaining the rule; the join form when you want one flat query.',
    },
    {
      name: 'Arriving in the same minute does not count',
      sql: `select b.bus_id,
       count(case when e.bus_id is null then p.passenger_id end) as passengers_cnt
from buses b
left join passengers p on p.arrival_time < b.arrival_time
left join buses e on e.arrival_time > p.arrival_time and e.arrival_time < b.arrival_time
group by b.bus_id
order by b.bus_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'bunched-arrivals'],
      explanation: 'With strict comparisons a passenger who reaches the stop in the same minute as a bus waits for the next one, which the rule forbids.',
      readability: 'Looks identical; the difference is one character.',
      performance: 'The same.',
      prefer: 'The reference: a passenger arriving at the bus’s minute boards it.',
    },
  ],
  debugging: [
    {
      name: 'Counting everyone who has arrived so far',
      sql: `select b.bus_id, count(p.passenger_id) as passengers_cnt
from buses b
left join passengers p on p.arrival_time <= b.arrival_time
group by b.bus_id
order by b.bus_id;`,
      errorPattern: null,
      differsOn: ['sample', 'bunched-arrivals'],
      what: 'No error, but later buses get running totals: bus 14 shows 6 instead of 0.',
      where: 'The query has no step that removes passengers who already left on an earlier bus.',
      why: 'Every passenger who arrived by a bus’s minute is counted, including those an earlier bus already took.',
      diagnose: 'The counts only ever grow with arrival time and add up to more than the number of passengers.',
      fix: 'Add the anti-join on an earlier bus (or subtract the previous bus’s total).',
      prevent: 'Check that the per-bus counts add up to at most the number of passengers.',
    },
    {
      name: 'Inner join loses empty buses',
      sql: `select b.bus_id, count(*) as passengers_cnt
from buses b
join passengers p on p.arrival_time <= b.arrival_time
left join buses e on e.arrival_time >= p.arrival_time and e.arrival_time < b.arrival_time
where e.bus_id is null
group by b.bus_id
order by b.bus_id;`,
      errorPattern: null,
      differsOn: ['sample', 'bunched-arrivals', 'quiet-stop'],
      what: 'No error, but buses that carried nobody disappear instead of showing 0.',
      where: 'The inner `join passengers` and the WHERE filter on e.',
      why: 'A bus with no boarding passenger has no row left after the filter, so it never forms a group.',
      diagnose: 'Fewer rows than buses, and no zero anywhere in the answer.',
      fix: 'Keep both joins LEFT and move the e test into the COUNT.',
      prevent: 'When the question says “each bus”, count the rows of buses in the answer.',
    },
    {
      name: 'IFNULL from MySQL',
      sql: `select b.bus_id,
       ifnull(count(case when e.bus_id is null then p.passenger_id end), 0) as passengers_cnt
from buses b
left join passengers p on p.arrival_time <= b.arrival_time
left join buses e on e.arrival_time >= p.arrival_time and e.arrival_time < b.arrival_time
group by b.bus_id;`,
      errorPattern: 'function ifnull\\(bigint, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(…, 0)`.',
      why: 'IFNULL is a MySQL function; PostgreSQL only has the standard COALESCE. COUNT never returns NULL anyway.',
      diagnose: 'A “function ifnull(bigint, integer) does not exist” error.',
      fix: 'Drop the wrapper: COUNT already returns 0 for an empty group. Use COALESCE where a NULL is really possible.',
      prevent: 'Use COALESCE, which works in both databases.',
    },
  ],
  experiments: [
    {
      name: 'A passenger arrives in the same minute as bus 12',
      hypothesis: 'A new passenger at minute 21 boards bus 12, raising its count from 1 to 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into passengers (passenger_id, arrival_time) values (108, 21)'],
      why: 'Minute 21 is at or before bus 12’s arrival, and no other bus comes between minute 21 and bus 12.',
      conclusion: 'The <= on line 4 is what lets same-minute passengers board.',
      changesResult: true,
    },
    {
      name: 'FILTER instead of CASE inside COUNT',
      hypothesis: 'Writing the condition as FILTER (WHERE e.bus_id IS NULL) gives exactly the same counts.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select b.bus_id,
       count(p.passenger_id) filter (where e.bus_id is null) as passengers_cnt
from buses b
left join passengers p on p.arrival_time <= b.arrival_time
left join buses e on e.arrival_time >= p.arrival_time and e.arrival_time < b.arrival_time
group by b.bus_id
order by b.bus_id;`,
      why: 'Both count only the rows where no earlier bus was found and the passenger is not NULL.',
      conclusion: 'FILTER and CASE-in-COUNT are two spellings of the same conditional count.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A hill-station shuttle stop logs when each bus and each passenger arrives. The operator wants to know how full each bus was to plan the timetable.',
    statement: 'Each passenger takes the first bus that arrives at or after the minute they reached the stop. Return bus_id and passengers_cnt, the number of passengers who rode each bus, for every bus (0 when nobody boarded), ordered by bus_id.',
    objective: 'Match each passenger to the first later bus with a non-equi LEFT JOIN plus an anti-join, and keep empty buses with a conditional COUNT.',
    assumptions: ['No two buses arrive in the same minute.', 'A passenger who arrives in the same minute as a bus boards it.', 'Buses have no capacity limit.', 'Passengers who arrive after the last bus ride nothing and are not reported.'],
    intuition: 'A passenger rides bus B when they had arrived by B’s minute and no bus came between their arrival and B. Join each bus to the passengers who had arrived, then cross off pairs where an earlier bus was available.',
    construction: [
      'Start from buses so every bus appears.',
      'LEFT JOIN passengers who arrived at or before the bus.',
      'LEFT JOIN a second copy of buses that came between the passenger and this bus.',
      'Count only the pairs where that earlier bus does not exist.',
      'Group per bus and order by bus_id.',
    ],
    processing: 'FROM buses → LEFT JOIN passengers (arrived by then) → LEFT JOIN buses e (an earlier choice) → GROUP BY bus → COUNT(CASE e is NULL) → SELECT → ORDER BY bus_id.',
    complexity: 'The pairs grow as buses × passengers, then × buses for the anti-join: fine for a day’s timetable; the LAG form needs only buses × passengers.',
    mistakes: ['Counting everyone who had arrived so far, so later buses get running totals.', 'Using < and making same-minute passengers wait.', 'An inner join or WHERE filter that drops buses with nobody.'],
    hints: ['For one passenger, which bus do they take? Describe it with “no bus between”.', 'How can a LEFT JOIN tell you that something does NOT exist?', 'Where must the “no earlier bus” test go so empty buses survive?'],
    edgeCases: ['Passenger arriving in the same minute as a bus: boards it.', 'Bus that arrives when nobody is waiting: 0.', 'Passengers after the last bus: not counted anywhere.', 'Bus numbers not in arrival order.', 'No buses: empty answer.'],
    postgresNotes: ['MySQL’s IFNULL becomes COALESCE in PostgreSQL.', 'PostgreSQL supports COUNT(…) FILTER (WHERE …); MySQL needs the CASE form.', 'MySQL’s GROUP BY 1 also works in PostgreSQL, but naming the column is clearer.'],
    practice: 'Also return, for each bus, the longest time any of its passengers waited (NULL for an empty bus).',
  },
};
