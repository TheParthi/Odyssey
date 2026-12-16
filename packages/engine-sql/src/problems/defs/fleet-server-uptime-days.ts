import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select floor(sum(extract(epoch from
         (select min(t.status_time) from servers t
          where t.server_id = s.server_id and t.session_status = 'stop'
            and t.status_time > s.status_time) - s.status_time)) / 86400)::int as total_uptime_days
from servers s
where s.session_status = 'start';`;

export const fleetServerUptimeDays: SqlProblemDef = {
  id: 'fleet-server-uptime-days',
  title: 'Total running time of all servers, in whole days',
  catalogueIds: ['lc3126'],
  interpreted: false,
  area: 10,
  concepts: ['pairing each start with the next stop by a correlated MIN', 'timestamp subtraction and extract(epoch …)', 'summing seconds before rounding down', 'an aggregate without GROUP BY returns one row'],
  tables: [
    {
      name: 'servers',
      meaning: 'Start and stop events of the servers in a small hosting company. Each start is followed by its stop on the same server.',
      columns: [
        { name: 'server_id', type: 'integer', primaryKey: true, meaning: 'Number of the server.' },
        { name: 'status_time', type: 'timestamp', primaryKey: true, meaning: 'Moment the event happened.' },
        { name: 'session_status', type: 'text', primaryKey: true, meaning: "'start' when the server was switched on, 'stop' when it was switched off." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Server 1 runs 36 and then 12 hours, server 2 runs 30 hours: 78 hours in all, which is 3.25 days and rounds down to 3.',
      rows: {
        servers: [
          [1, '2024-01-03 08:00:00', 'start'],
          [1, '2024-01-04 20:00:00', 'stop'],
          [1, '2024-01-06 09:00:00', 'start'],
          [1, '2024-01-06 21:00:00', 'stop'],
          [2, '2024-01-02 00:00:00', 'start'],
          [2, '2024-01-03 06:00:00', 'stop'],
        ],
      },
    },
    {
      id: 'partial-days-add-up',
      name: 'Partial days add up across servers',
      why: 'Three sessions of 18, 18 and 12 hours cross New Year and the leap day; none is a full day alone, but together they make exactly 2 days.',
      rows: {
        servers: [
          [7, '2023-12-31 14:00:00', 'start'],
          [7, '2024-01-01 08:00:00', 'stop'],
          [8, '2024-02-28 20:00:00', 'start'],
          [8, '2024-02-29 14:00:00', 'stop'],
          [9, '2024-03-10 10:00:00', 'start'],
          [9, '2024-03-10 22:00:00', 'stop'],
        ],
      },
    },
    {
      id: 'just-under-a-day',
      name: 'One second short of a day',
      why: 'A single session of 23 hours 59 minutes 59 seconds is less than a day, so rounding down gives 0, not 1.',
      rows: {
        servers: [
          [4, '2024-05-01 00:00:00', 'start'],
          [4, '2024-05-01 23:59:59', 'stop'],
        ],
      },
    },
    {
      id: 'no-events',
      name: 'No server events',
      why: 'With no starts there is nothing to add up: SUM over no rows is NULL, so the single answer row holds NULL.',
      rows: { servers: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['total_uptime_days'],
      rows: [[3]],
    },
    'partial-days-add-up': {
      columns: ['total_uptime_days'],
      rows: [[2]],
    },
    'just-under-a-day': {
      columns: ['total_uptime_days'],
      rows: [[0]],
    },
    'no-events': {
      columns: ['total_uptime_days'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Adds up every session’s length in seconds, the subtraction continuing over the next lines.',
      why: 'extract(epoch …) turns an interval into seconds, so sessions of different lengths can be summed exactly.',
      how: 'Server 1’s first session, 8:00 on 3 January to 20:00 on 4 January, gives 129600 seconds.',
      alternatives: 'Summing the intervals themselves, then extracting epoch once, gives the same total.',
      tradeoff: 'Seconds are easy to divide; intervals keep days and hours apart and are harder to round.',
      when: 'Any total of durations that must be expressed in one unit.',
    },
    {
      line: 2,
      what: 'Finds the earliest moment after the start that the same server was stopped.',
      why: 'Each start is closed by the next stop on its server, which is the smallest later stop time.',
      how: 'For server 1’s start at 2024-01-06 09:00 the later stops are only 21:00 that day, so MIN gives 21:00.',
      alternatives: 'lead(status_time) over (partition by server_id order by status_time) reads the next event directly.',
      tradeoff: 'The correlated MIN needs no window function; LEAD reads the events once instead of once per start.',
      when: 'Pairing an event with the next matching event.',
    },
    {
      line: 3,
      what: 'Limits the search to stop events of the same server.',
      why: 'A start must be closed by its own server’s stop, never by another server’s or by another start.',
      how: 'Server 2’s stop at 06:00 on 3 January is never paired with a server 1 start.',
      alternatives: 'Without the server condition a start could be closed by an unrelated server stopping earlier.',
      tradeoff: 'Matching on server and status keeps the pairing exact at the cost of a longer condition.',
      when: 'Pairing events that belong to the same entity.',
    },
    {
      line: 4,
      what: 'Requires the stop to be after the start, subtracts the start, and rounds the total days down.',
      why: 'The total is reported in whole days, rounded down, after adding every session.',
      how: '129600 + 43200 + 108000 = 280800 seconds; divided by 86400 that is 3.25, and floor gives 3.',
      alternatives: 'div(total, 86400) or integer division of a bigint total gives the same whole number.',
      tradeoff: 'floor states the rounding direction; ::int turns the numeric result into a plain integer.',
      when: 'Converting a total in seconds to whole days, hours or minutes.',
    },
    {
      line: 5,
      what: 'Reads every server event, calling the table s.',
      why: 'Each start event is one session to measure.',
      how: 'The sample has six events: three starts and three stops.',
      alternatives: 'A self-join of starts to stops, grouped by the start, does the same pairing in FROM.',
      tradeoff: 'The scalar subquery keeps the query a single aggregate with no GROUP BY.',
      when: 'Measuring sessions recorded as separate start and stop rows.',
    },
    {
      line: 6,
      what: 'Keeps only the start events and ends the statement.',
      why: 'Each session is counted once, from its start; stops are only looked up.',
      how: 'Three starts remain in the sample, one per session.',
      alternatives: "Keeping stops and looking backwards for the latest earlier start works the same when events alternate.",
      tradeoff: 'Starting from starts reads naturally: a session begins, then ends.',
      when: 'Session lengths from event logs.',
    },
  ],
  alternatives: [
    {
      name: 'LEAD in a derived table',
      sql: `select floor(sum(extract(epoch from next_time - status_time)) / 86400)::int as total_uptime_days
from (
  select session_status, status_time,
         lead(status_time) over (partition by server_id order by status_time) as next_time
  from servers
) e
where session_status = 'start';`,
      verdict: 'equivalent',
      explanation: 'LEAD gives each event the time of the next event on its server; for a start that is its stop.',
      readability: 'Short once LEAD is familiar.',
      performance: 'One sort per server instead of a lookup per start.',
      prefer: 'This on large logs; it relies on starts and stops alternating.',
    },
    {
      name: 'Round down per server, then add',
      sql: `select sum(days)::int as total_uptime_days
from (
  select s.server_id,
         floor(sum(extract(epoch from
           (select min(t.status_time) from servers t
            where t.server_id = s.server_id and t.session_status = 'stop'
              and t.status_time > s.status_time) - s.status_time)) / 86400) as days
  from servers s
  where s.session_status = 'start'
  group by s.server_id
) per_server;`,
      verdict: 'differs',
      differsOn: ['partial-days-add-up'],
      explanation: 'Each server’s 18 or 12 hours rounds down to 0 before anything is added, so 2 days become 0.',
      readability: 'Plausible if the question is misread as per server.',
      performance: 'The same work plus a second level of grouping.',
      prefer: 'The reference: add all seconds first, round down once.',
    },
    {
      name: 'Round to the nearest day',
      sql: `select round(sum(extract(epoch from
         (select min(t.status_time) from servers t
          where t.server_id = s.server_id and t.session_status = 'stop'
            and t.status_time > s.status_time) - s.status_time)) / 86400)::int as total_uptime_days
from servers s
where s.session_status = 'start';`,
      verdict: 'differs',
      differsOn: ['just-under-a-day'],
      explanation: '86399 seconds is 0.99999 days, which rounds to 1 although the server never ran a whole day.',
      readability: 'Looks the same.',
      performance: 'The same.',
      prefer: 'The reference: the question asks to round down.',
    },
  ],
  debugging: [
    {
      name: 'MySQL TIMESTAMPDIFF',
      sql: `select floor(sum(timestampdiff(second, s.status_time, s.status_time)) / 86400) as total_uptime_days
from servers s;`,
      errorPattern: 'column "second" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`timestampdiff(second, …)`.',
      why: 'TIMESTAMPDIFF is MySQL only; PostgreSQL reads SECOND as a column name and cannot find it.',
      diagnose: 'An error about a column called "second" that you never meant as a column.',
      fix: 'Subtract the timestamps and take extract(epoch from …) to get seconds.',
      prevent: 'Translate MySQL date functions to timestamp subtraction and EXTRACT.',
    },
    {
      name: 'Adding only the day part of each session',
      sql: `select sum(extract(day from
         (select min(t.status_time) from servers t
          where t.server_id = s.server_id and t.session_status = 'stop'
            and t.status_time > s.status_time) - s.status_time))::int as total_uptime_days
from servers s
where s.session_status = 'start';`,
      errorPattern: null,
      differsOn: ['sample', 'partial-days-add-up'],
      what: 'No error, but the sample gives 2 instead of 3 and the edge case 0 instead of 2.',
      where: '`extract(day from …)` on each session.',
      why: 'extract(day …) returns only the days field of an interval; 36 hours is 1 day 12:00, so the 12 hours are lost from every session.',
      diagnose: 'Show each session’s interval next to its extracted day: the hours vanish.',
      fix: 'Sum the seconds with extract(epoch …) and round down only at the end.',
      prevent: 'Extract fields of an interval only when you really want that one field.',
    },
  ],
  experiments: [
    {
      name: 'A 20-hour session on a new server',
      hypothesis: 'Adding 20 hours brings the total from 78 to 98 hours, which is 4 days.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into servers (server_id, status_time, session_status) values (3, '2024-01-08 02:00:00', 'start')",
        "insert into servers (server_id, status_time, session_status) values (3, '2024-01-08 22:00:00', 'stop')",
      ],
      changesResult: true,
      why: '98 hours is 4.08 days, which rounds down to 4.',
      conclusion: 'Small sessions matter once they push the total past a whole day.',
    },
    {
      name: 'A 3-hour session',
      hypothesis: 'Adding 3 hours leaves the answer at 3 days.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into servers (server_id, status_time, session_status) values (2, '2024-01-09 10:00:00', 'start')",
        "insert into servers (server_id, status_time, session_status) values (2, '2024-01-09 13:00:00', 'stop')",
      ],
      changesResult: false,
      why: '81 hours is 3.375 days, still 3 after rounding down.',
      conclusion: 'Rounding down hides any total below the next whole day.',
    },
  ],
  teaching: {
    scenario: 'A small hosting company bills customers by the day and wants to know how long its servers have been running in total, counting only whole days.',
    statement: 'Each start of a server is followed by its stop. Add up the running time of every session on every server and return it in whole days, rounded down, as total_uptime_days.',
    objective: 'Pair each start with its stop through a correlated MIN, turn intervals into seconds, sum them, and round down once at the end.',
    assumptions: ['On each server starts and stops alternate, so each start is closed by the next stop.', 'The total is rounded down after adding all sessions.', 'With no events the answer is NULL, the result of SUM over no rows.'],
    intuition: 'A session is a start plus the first stop after it on the same server. Measure each in seconds, add them all, then cut to whole days.',
    construction: ['Keep the start events.', 'For each, find the earliest later stop on the same server.', 'Subtract and convert to seconds with extract(epoch …).', 'Sum over all starts.', 'Divide by 86400 and round down.'],
    processing: 'FROM servers → WHERE start → for each row the correlated MIN(stop) → SUM(seconds) → FLOOR(/ 86400) → SELECT one row.',
    complexity: 'The correlated lookup reads the events once per start: O(n²) without an index on (server_id, status_time); the LEAD form is O(n log n).',
    mistakes: ['Rounding each server or session down before adding.', 'Taking only the day part of each interval.', 'Rounding to the nearest day instead of down.'],
    hints: ['What is the first stop after a given start on the same server?', 'How do you turn an interval into a number of seconds?', 'When should the rounding down happen?'],
    edgeCases: ['Sessions crossing midnight, New Year or 29 February.', 'Several partial days adding up to whole days.', 'One second short of a day: 0.', 'No events: NULL.'],
    postgresNotes: ['MySQL’s TIMESTAMPDIFF(SECOND, a, b) becomes extract(epoch from b - a) in PostgreSQL.', 'Subtracting two timestamps gives an interval; extract(day …) on it returns only the days field.', 'The MySQL ENUM column becomes text here (a CHECK constraint or an enum type would also work).'],
    practice: 'Return the total running time per server in hours, rounded to one decimal.',
  },
};
