import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with recursive stops as (
  select b.bus_id, b.arrival_time, b.capacity,
         (select count(*) from passengers p where p.arrival_time <= b.arrival_time) as arrived
  from buses b
),
trip as (
  select s.bus_id, s.arrival_time,
         least(s.capacity, s.arrived) as boarded,
         least(s.capacity, s.arrived) as boarded_total
  from stops s
  where s.arrival_time = (select min(x.arrival_time) from stops x)
  union all
  select s.bus_id, s.arrival_time,
         least(s.capacity, s.arrived - t.boarded_total),
         t.boarded_total + least(s.capacity, s.arrived - t.boarded_total)
  from trip t
  join stops s on s.arrival_time = (select min(x.arrival_time) from stops x where x.arrival_time > t.arrival_time)
)
select bus_id, boarded as passengers_cnt
from trip
order by bus_id;`;

const NO_CAPACITY = `select b.bus_id,
       (select count(*)
        from passengers p
        where p.arrival_time <= b.arrival_time
          and not exists (select 1 from buses e where e.arrival_time >= p.arrival_time and e.arrival_time < b.arrival_time)) as passengers_cnt
from buses b
order by b.bus_id;`;

export const busPassengersWithCapacity: SqlProblemDef = {
  id: 'bus-passengers-with-capacity',
  title: 'Passengers per bus when seats run out',
  catalogueIds: ['lc2153'],
  interpreted: false,
  area: 14,
  concepts: [
    'recursive CTE walking buses in arrival order',
    'carrying a running state (passengers already boarded) from row to row',
    'LEAST to cap a value',
    'correlated COUNT of arrivals so far',
  ],
  tables: [
    {
      name: 'buses',
      meaning: 'Minibuses that stopped at a college gate one evening, with the minute each arrived and its free seats.',
      columns: [
        { name: 'bus_id', type: 'integer', primaryKey: true, meaning: 'Minibus number.' },
        { name: 'arrival_time', type: 'integer', meaning: 'Minutes after 17:00 when the bus arrived; no two buses share a minute.' },
        { name: 'capacity', type: 'integer', meaning: 'How many free seats the bus had when it reached the gate (always positive).' },
      ],
    },
    {
      name: 'passengers',
      meaning: 'Students who reached the gate that evening, with the minute each arrived.',
      columns: [
        { name: 'passenger_id', type: 'integer', primaryKey: true, meaning: 'Student’s pass number.' },
        { name: 'arrival_time', type: 'integer', meaning: 'Minutes after 17:00 when the student reached the gate.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample evening',
      why: 'Bus 31 leaves one student behind and bus 33 has one seat, so a queue builds up that bus 32 clears; student 208 arrives after the last bus.',
      rows: {
        buses: [
          [31, 10, 2],
          [32, 25, 3],
          [33, 18, 1],
          [34, 40, 4],
        ],
        passengers: [
          [201, 3],
          [202, 5],
          [203, 10],
          [204, 12],
          [205, 18],
          [206, 24],
          [207, 26],
          [208, 41],
        ],
      },
    },
    {
      id: 'backlog-clears',
      name: 'A queue carried across buses',
      why: 'Three students arrive before two one-seat buses; bus 42 takes one of them while student 4 joins the queue at minute 9, and bus 43 carries the two leftovers although nobody arrived just before it.',
      rows: {
        buses: [
          [41, 5, 1],
          [42, 9, 1],
          [43, 30, 5],
        ],
        passengers: [
          [1, 1],
          [2, 2],
          [3, 3],
          [4, 9],
        ],
      },
    },
    {
      id: 'empty-gate',
      name: 'Buses but no students',
      why: 'Nobody reached the gate, so every bus must still be listed with 0 passengers.',
      rows: {
        buses: [
          [51, 15, 3],
          [52, 5, 2],
        ],
        passengers: [],
      },
    },
    {
      id: 'no-buses',
      name: 'No buses came',
      why: 'Students waited but no bus arrived, so there is no bus to report and the answer is empty.',
      rows: {
        buses: [],
        passengers: [
          [1, 4],
          [2, 8],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'This statement is not a single SELECT',
  expected: {
    sample: {
      columns: ['bus_id', 'passengers_cnt'],
      rows: [[31, 2], [32, 3], [33, 1], [34, 1]],
    },
    'backlog-clears': {
      columns: ['bus_id', 'passengers_cnt'],
      rows: [[41, 1], [42, 1], [43, 2]],
    },
    'empty-gate': {
      columns: ['bus_id', 'passengers_cnt'],
      rows: [[51, 0], [52, 0]],
    },
    'no-buses': {
      columns: ['bus_id', 'passengers_cnt'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a recursive query and defines a helper table `stops`, one row per bus.',
      why: 'Each bus depends on how many students the earlier buses took, so the buses must be walked one by one.',
      how: 'RECURSIVE is needed because `trip`, defined below, refers to itself; `stops` itself is an ordinary CTE.',
      alternatives: 'A window-function form with a running minimum can avoid recursion, shown in the alternatives.',
      tradeoff: 'Recursion mirrors the story step by step; the closed form is shorter but needs a proof to trust.',
      when: 'Any process where each step depends on the state the previous step left behind.',
    },
    {
      line: 2,
      what: 'Copies each bus’s number, arrival minute and seat count into `stops`.',
      why: 'The recursive part needs these three facts for every bus it visits.',
      how: 'Bus 31 becomes (31, 10, 2) and bus 33 becomes (33, 18, 1).',
      alternatives: 'The recursive part could read buses directly and recompute the arrivals count each time.',
      tradeoff: 'Computing the arrivals count once in a helper keeps the recursive step short.',
      when: 'Preparing per-row facts before a recursive walk.',
    },
    {
      line: 3,
      what: 'Counts how many students had reached the gate by the time each bus arrived.',
      why: 'Students who boarded = arrivals so far minus those earlier buses already took, capped by seats.',
      how: 'By minute 10 three students (201, 202, 203) had arrived; by minute 25 six had.',
      alternatives: 'A LEFT JOIN of buses to passengers with GROUP BY gives the same counts.',
      tradeoff: 'The correlated count is easy to read and runs once per bus.',
      when: 'Running counts “up to this moment” without window functions.',
    },
    {
      line: 4,
      what: 'Reads every bus for the helper table.',
      why: 'Every bus must appear in the answer, even one that carries nobody.',
      how: 'Four buses in the sample give four rows in `stops`.',
      alternatives: 'Filtering buses here would lose empty buses from the walk.',
      tradeoff: 'No filter: the walk itself decides who boards.',
      when: 'Building the full list of steps a recursion will visit.',
    },
    {
      line: 6,
      what: 'Starts the recursive table `trip`, which holds one row per bus in arrival order.',
      why: 'Each row carries the running number of students boarded so far to the next bus.',
      how: 'Its rows will be 31, 33, 32, 34 for the sample, in the order the buses arrived.',
      alternatives: 'A procedural loop in application code would do the same walk outside SQL.',
      tradeoff: 'Keeping the walk in SQL makes the answer a single statement PostgreSQL can check.',
      when: 'Simulations that advance one event at a time.',
    },
    {
      line: 7,
      what: 'Selects the first bus’s number and arrival minute for the starting row.',
      why: 'The walk must begin at the earliest bus, before any student has boarded.',
      how: 'The earliest bus in the sample is 31 at minute 10.',
      alternatives: 'Starting from a dummy row at minute 0 with nothing boarded would also work.',
      tradeoff: 'Starting from the real first bus avoids filtering out a dummy row later.',
      when: 'The anchor (non-recursive) part of any recursive CTE.',
    },
    {
      line: 8,
      what: 'The first bus takes everyone waiting, up to its seats.',
      why: 'Nobody has boarded yet, so all arrivals are waiting.',
      how: 'Bus 31 has 2 seats and 3 waiting students: least(2, 3) = 2.',
      alternatives: 'CASE WHEN capacity < arrived THEN capacity ELSE arrived END is the long form of LEAST.',
      tradeoff: 'LEAST is shorter; CASE is portable to databases without LEAST.',
      when: 'Capping a number at a limit.',
    },
    {
      line: 9,
      what: 'Starts the running total of students who have boarded any bus.',
      why: 'The next bus needs to know how many students are already gone.',
      how: 'After bus 31 the total is 2.',
      alternatives: 'Storing the number still waiting instead of the number boarded works just as well.',
      tradeoff: 'A boarded total makes the next step one subtraction from the arrivals count.',
      when: 'Carrying state through a recursion.',
    },
    {
      line: 10,
      what: 'Reads the helper table for the starting row.',
      why: 'The anchor picks one bus out of `stops`.',
      how: 'All four buses are read and the WHERE on the next line keeps one.',
      alternatives: 'ORDER BY arrival_time LIMIT 1 is another way to pick the first bus.',
      tradeoff: 'A MIN subquery keeps the anchor free of ORDER BY inside a UNION branch.',
      when: 'Choosing a starting point for a walk.',
    },
    {
      line: 11,
      what: 'Keeps only the bus that arrived earliest.',
      why: 'The walk must start at the first bus in time, whatever its number.',
      how: 'The smallest arrival minute is 10, which is bus 31.',
      alternatives: 'NOT EXISTS (an earlier bus) expresses the same filter.',
      tradeoff: 'Arrival minutes are unique, so exactly one row is kept.',
      when: 'Finding the first row in time without window functions.',
    },
    {
      line: 12,
      what: 'Adds the rows produced by the recursive step after the starting row.',
      why: 'A recursive CTE is an anchor UNION ALL a step that reads the rows found so far.',
      how: 'Each round adds the next bus: 33, then 32, then 34.',
      alternatives: 'UNION (without ALL) would also remove duplicates, which cannot happen here.',
      tradeoff: 'UNION ALL is cheaper because it does not check for duplicates.',
      when: 'Every recursive CTE joins its anchor and step this way.',
    },
    {
      line: 13,
      what: 'Selects the next bus’s number and arrival minute.',
      why: 'Each round moves the walk one bus later in time.',
      how: 'After bus 31 (minute 10) the next bus is 33 (minute 18).',
      alternatives: 'Numbering buses by arrival with ROW_NUMBER and joining on number + 1 also finds the next bus.',
      tradeoff: 'The MIN-subquery join avoids a window function.',
      when: 'Stepping to the next event in time.',
    },
    {
      line: 14,
      what: 'This bus takes everyone still waiting, up to its seats.',
      why: 'Waiting students = arrivals so far minus those already boarded.',
      how: 'Bus 33: 5 arrived by minute 18, 2 already gone, so least(1, 3) = 1; bus 32: least(3, 6 − 3) = 3.',
      alternatives: 'Carrying a “waiting” count and adding new arrivals gives the same number.',
      tradeoff: 'Subtracting from a cumulative count avoids counting new arrivals separately.',
      when: 'Queues served by limited capacity.',
    },
    {
      line: 15,
      what: 'Updates the running total of boarded students.',
      why: 'The following bus must not count these students as waiting.',
      how: 'After bus 33 the total is 2 + 1 = 3; after bus 32 it is 3 + 3 = 6.',
      alternatives: 'Recomputing the total from all earlier rows would need a subquery over trip, which PostgreSQL forbids.',
      tradeoff: 'Carrying the total forward is the only cheap way to remember history in a recursion.',
      when: 'Running totals inside a recursive walk.',
    },
    {
      line: 16,
      what: 'Reads the rows produced in the previous round.',
      why: 'The step needs the last bus’s arrival minute and boarded total.',
      how: 'In round two it reads the row for bus 31 with total 2.',
      alternatives: 'There is no other way: the recursive term must reference trip exactly once.',
      tradeoff: 'Only the previous round’s rows are visible, which is all this step needs.',
      when: 'The recursive term of a recursive CTE.',
    },
    {
      line: 17,
      what: 'Joins the bus that arrives next after the previous one.',
      why: 'The walk must visit buses in time order, one per round, and stop after the last.',
      how: 'After minute 18 the next arrival is minute 25 (bus 32); after minute 40 there is none, so the walk ends.',
      alternatives: 'A NOT EXISTS (a bus in between) condition finds the same next bus.',
      tradeoff: 'When no later bus exists the MIN is NULL, the join finds nothing, and the recursion stops by itself.',
      when: 'Linking each event to its successor.',
    },
    {
      line: 19,
      what: 'Returns each bus and how many students it carried.',
      why: 'The question asks for bus_id and passengers_cnt only.',
      how: 'The sample gives 31 → 2, 33 → 1, 32 → 3 and 34 → 1.',
      alternatives: 'Also returning boarded_total would help check the walk.',
      tradeoff: 'Extra columns would not match the required output.',
      when: 'Projecting the final answer out of a working table.',
    },
    {
      line: 20,
      what: 'Reads the finished walk, one row per bus.',
      why: 'Every bus was visited once, so trip holds the full answer.',
      how: 'The sample walk holds four rows: buses 31, 33, 32 and 34.',
      alternatives: 'Joining back to buses would be needed only if some bus could be skipped.',
      tradeoff: 'Arrival minutes are unique, so no bus is skipped or visited twice.',
      when: 'The outer query of a recursive CTE.',
    },
    {
      line: 21,
      what: 'Lists buses by number, as the question asks.',
      why: 'The walk produced buses in time order, but the answer is ordered by bus_id.',
      how: 'Bus 32 moves before bus 33 although it arrived later.',
      alternatives: 'Ordering by arrival_time would show the evening in time order.',
      tradeoff: 'bus_id is unique, so this order is fully deterministic.',
      when: 'Whenever the question names the output order.',
    },
  ],
  alternatives: [
    {
      name: 'Closed form with a running minimum (window functions)',
      sql: `select bus_id,
       total - coalesce(lag(total) over (order by arrival_time), 0) as passengers_cnt
from (
  select bus_id, arrival_time,
         seats + least(0, min(arrived - seats) over (order by arrival_time)) as total
  from (
    select b.bus_id, b.arrival_time,
           (select count(*) from passengers p where p.arrival_time <= b.arrival_time) as arrived,
           sum(b.capacity) over (order by b.arrival_time) as seats
    from buses b
  ) x
) y
order by bus_id;`,
      verdict: 'equivalent',
      explanation: 'The total boarded after a bus is the total seats so far, reduced by the worst shortfall of arrivals versus seats at any earlier bus; each bus carries the difference from the previous total.',
      readability: 'Short, but the running-minimum formula needs an argument to be believed.',
      performance: 'Two sorts and no recursion; scales better on long timetables.',
      prefer: 'This for large data; the recursive walk when the story matters.',
    },
    {
      name: 'Ignoring capacity',
      sql: NO_CAPACITY,
      verdict: 'differs',
      differsOn: ['sample', 'backlog-clears'],
      explanation: 'Every waiting student boards the first bus, which is the answer only when no bus is ever full.',
      readability: 'A simpler problem’s answer.',
      performance: 'Cheaper, but answers a different question.',
      prefer: 'The reference: seats limit boarding here.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting RECURSIVE',
      sql: `with stops as (
  select b.bus_id, b.arrival_time, b.capacity,
         (select count(*) from passengers p where p.arrival_time <= b.arrival_time) as arrived
  from buses b
),
trip as (
  select s.bus_id, s.arrival_time, least(s.capacity, s.arrived) as boarded, least(s.capacity, s.arrived) as boarded_total
  from stops s
  where s.arrival_time = (select min(x.arrival_time) from stops x)
  union all
  select s.bus_id, s.arrival_time, least(s.capacity, s.arrived - t.boarded_total), t.boarded_total + least(s.capacity, s.arrived - t.boarded_total)
  from trip t
  join stops s on s.arrival_time = (select min(x.arrival_time) from stops x where x.arrival_time > t.arrival_time)
)
select bus_id, boarded as passengers_cnt from trip order by bus_id;`,
      errorPattern: 'relation "trip" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The `from trip t` inside the definition of trip.',
      why: 'Without WITH RECURSIVE a CTE cannot see its own name, so trip is unknown inside itself.',
      diagnose: 'A “relation "trip" does not exist” error that points at the CTE’s own name.',
      fix: 'Write WITH RECURSIVE once at the start; it applies to every CTE in the list.',
      prevent: 'Whenever a CTE reads itself, start with WITH RECURSIVE.',
    },
    {
      name: 'Capping only the newly arrived students',
      sql: `select b.bus_id,
       least(b.capacity,
             (select count(*) from passengers p
              where p.arrival_time <= b.arrival_time
                and p.arrival_time > coalesce((select max(e.arrival_time) from buses e where e.arrival_time < b.arrival_time), -1))) as passengers_cnt
from buses b
order by b.bus_id;`,
      errorPattern: null,
      differsOn: ['sample', 'backlog-clears'],
      what: 'No error, but students left behind by a full bus vanish instead of taking the next one.',
      where: 'The count only looks at students who arrived since the previous bus.',
      why: 'A full bus leaves people waiting, and they are not “new” for the next bus, so they are never counted.',
      diagnose: 'The counts add up to fewer students than arrived before the last bus.',
      fix: 'Carry the number already boarded from bus to bus, as the recursive walk does.',
      prevent: 'For queues, ask what happens to the people who did not fit.',
    },
    {
      name: 'MySQL IF() in PostgreSQL',
      sql: `select bus_id, if(capacity > 2, capacity, 2) as seats from buses;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(capacity > 2, capacity, 2)`, a MySQL habit when capping values.',
      why: 'IF() is a MySQL function; PostgreSQL has CASE, LEAST and GREATEST instead.',
      diagnose: 'A “function if(boolean, integer, integer) does not exist” error.',
      fix: 'Use GREATEST(capacity, 2) or CASE WHEN capacity > 2 THEN capacity ELSE 2 END.',
      prevent: 'Use CASE, LEAST and GREATEST, which PostgreSQL supports.',
    },
  ],
  experiments: [
    {
      name: 'Bus 33 has five seats',
      hypothesis: 'With more seats, bus 33 clears the queue and bus 32 is left with only one new student.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update buses set capacity = 5 where bus_id = 33'],
      why: 'Three students (203, 204, 205) are waiting at minute 18 and all now fit, so bus 33 takes 3 and bus 32 only gets student 206, who arrived later.',
      conclusion: 'Changing one bus changes the buses after it, because the queue is carried forward.',
      changesResult: true,
    },
    {
      name: 'CASE instead of LEAST',
      hypothesis: 'Writing the cap as a CASE gives exactly the same counts as LEAST.',
      caseId: 'sample',
      before: REFERENCE,
      after: `with recursive stops as (
  select b.bus_id, b.arrival_time, b.capacity,
         (select count(*) from passengers p where p.arrival_time <= b.arrival_time) as arrived
  from buses b
),
trip as (
  select s.bus_id, s.arrival_time,
         case when s.capacity < s.arrived then s.capacity else s.arrived end as boarded,
         case when s.capacity < s.arrived then s.capacity else s.arrived end as boarded_total
  from stops s
  where s.arrival_time = (select min(x.arrival_time) from stops x)
  union all
  select s.bus_id, s.arrival_time,
         case when s.capacity < s.arrived - t.boarded_total then s.capacity else s.arrived - t.boarded_total end,
         t.boarded_total + case when s.capacity < s.arrived - t.boarded_total then s.capacity else s.arrived - t.boarded_total end
  from trip t
  join stops s on s.arrival_time = (select min(x.arrival_time) from stops x where x.arrival_time > t.arrival_time)
)
select bus_id, boarded as passengers_cnt
from trip
order by bus_id;`,
      why: 'LEAST(a, b) is exactly CASE WHEN a < b THEN a ELSE b END for non-NULL values.',
      conclusion: 'LEAST is shorthand; the logic of the walk is unchanged.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'Students leave a college gate on shared minibuses that already carry some riders. The transport office wants to know how many students each minibus actually picked up.',
    statement: 'A student boards the first bus arriving at or after their arrival that still has a free seat; a bus takes at most capacity waiting students and the rest keep waiting. Return bus_id and passengers_cnt for every bus (0 when it took nobody), ordered by bus_id.',
    objective: 'Walk the buses in arrival order with a recursive CTE, carrying the number of students already boarded so each bus sees the real queue.',
    assumptions: ['No two buses arrive in the same minute.', 'A student arriving in the same minute as a bus can board it.', 'Capacity is always positive.', 'Only the number boarding matters, not which waiting students are chosen.'],
    intuition: 'At each bus, the queue is everyone who has arrived so far minus everyone already gone. The bus takes the smaller of its seats and that queue. Remember the running total and move to the next bus.',
    construction: [
      'Count, for each bus, the students who have arrived by its minute.',
      'Start the walk at the earliest bus: it takes least(seats, arrived).',
      'For each next bus, take least(seats, arrived − boarded so far) and add it to the total.',
      'Stop when there is no later bus.',
      'Return bus_id and the boarded count ordered by bus_id.',
    ],
    processing: 'stops: FROM buses → correlated COUNT of arrivals. trip: anchor (earliest bus) → repeated step (next bus by MIN arrival, LEAST of seats and queue) → UNION ALL. Outer: SELECT → ORDER BY bus_id.',
    complexity: 'Each recursive round scans stops to find the next bus, so about O(buses²) plus O(buses × passengers) for the counts; the window form is O(n log n).',
    mistakes: ['Ignoring capacity, which answers the easier problem.', 'Capping only new arrivals, so students left behind disappear.', 'Forgetting RECURSIVE.', 'Walking buses by bus_id instead of by arrival time.'],
    hints: ['What do you need to remember from one bus to the next?', 'How many students are waiting when bus k arrives?', 'How can a CTE visit buses one at a time in time order?'],
    edgeCases: ['A bus that arrives when the queue is empty: 0.', 'A queue carried across several full buses.', 'Students arriving after the last bus.', 'Bus numbers not in arrival order.', 'No buses: empty answer.'],
    postgresNotes: ['The doocs MySQL solution relies on user variables (@t) whose evaluation order is not guaranteed; PostgreSQL has no user variables, so the walk is written as a recursive CTE.', 'MySQL’s IF() becomes CASE, LEAST or GREATEST in PostgreSQL.', 'In both databases WITH RECURSIVE is written once and covers every CTE in the list.'],
    practice: 'Also return, for each bus, how many students were still waiting after it left.',
  },
};
