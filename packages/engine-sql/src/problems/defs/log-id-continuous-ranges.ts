import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.log_id as start_id,
       (select min(e.log_id) from logs e
        where e.log_id >= s.log_id
          and not exists (select 1 from logs n where n.log_id = e.log_id + 1)) as end_id
from logs s
where not exists (select 1 from logs p where p.log_id = s.log_id - 1)
order by s.log_id;`;

export const logIdContinuousRanges: SqlProblemDef = {
  id: 'log-id-continuous-ranges',
  title: 'Continuous ranges of surviving log ids',
  catalogueIds: ['lc1285', 'tuf33'],
  interpreted: false,
  area: 13,
  concepts: ['gaps and islands on integers', 'a range starts where the previous id is missing', 'the end is the first id whose successor is missing', 'id minus ROW_NUMBER as the window version'],
  tables: [
    {
      name: 'logs',
      meaning: 'Ids of audit-log entries that survived a clean-up on a ticketing server; deleted entries leave gaps.',
      columns: [
        { name: 'log_id', type: 'integer', primaryKey: true, meaning: 'Id of a surviving log entry.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Ids 1–3 survived, 4–6 were deleted, 7–8 survived, 9 was deleted and 10 survived alone: three ranges, the last one a single id.',
      rows: {
        logs: [[1], [2], [3], [7], [8], [10]],
      },
    },
    {
      id: 'unsorted-and-single',
      name: 'Stored out of order, single-id ranges',
      why: 'The rows are stored newest first and start at 13, not 1; 20 stands alone between two gaps, and 22–23 is a range of two.',
      rows: {
        logs: [[23], [22], [20], [15], [14], [13]],
      },
    },
    {
      id: 'all-cleared',
      name: 'Every entry deleted',
      why: 'The clean-up removed every entry, so the table is empty and there is no range to report.',
      rows: { logs: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['start_id', 'end_id'],
      rows: [[1, 3], [7, 8], [10, 10]],
    },
    'unsorted-and-single': {
      columns: ['start_id', 'end_id'],
      rows: [[13, 15], [20, 20], [22, 23]],
    },
    'all-cleared': {
      columns: ['start_id', 'end_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the first id of each range as start_id.',
      why: 'Every range is reported once, by its first id, and the WHERE below keeps only first ids.',
      how: 'In the sample 1, 7 and 10 are the ids whose predecessor is missing.',
      alternatives: 'min(log_id) per group after labelling groups with log_id - row_number() gives the same starts.',
      tradeoff: 'Finding starts directly needs no window function, so the trace can draw it.',
      when: 'Gaps-and-islands where a window function is unavailable or not yet taught.',
    },
    {
      line: 2,
      what: 'Starts a subquery that looks for the smallest qualifying id at or after the start.',
      why: 'The end of a range is the nearest id after the start whose successor is missing.',
      how: 'For start 1, ids 1, 2, 3, 7, 8 and 10 are candidates; MIN picks the first that ends a run.',
      alternatives: 'max(log_id) per group in the window version reads the end straight off the group.',
      tradeoff: 'The correlated subquery runs once per start; fine for small tables or with an index.',
      when: 'Pairing each start with its matching end.',
    },
    {
      line: 3,
      what: 'Only looks at ids from the range start onwards.',
      why: 'An end before the start would belong to an earlier range.',
      how: 'For start 7 the candidates are 7, 8 and 10.',
      alternatives: 'A strict > would miss single-id ranges such as 10, whose start is also its end.',
      tradeoff: 'The >= keeps the start itself as a possible end.',
      when: 'Searching forward from a position.',
    },
    {
      line: 4,
      what: 'Keeps a candidate only when the next id does not exist, so it ends a run.',
      why: 'A run ends exactly where the following integer is missing.',
      how: 'For start 7: 7 has 8 after it and is skipped; 8 has no 9, so the end is 8.',
      alternatives: 'LEAD(log_id) over (order by log_id) <> log_id + 1 marks the same ends in the window style.',
      tradeoff: 'NOT EXISTS uses the key index directly and needs no ordering pass.',
      when: 'Detecting the last element of each consecutive run.',
    },
    {
      line: 5,
      what: 'Reads the surviving ids as possible range starts, calling the table s.',
      why: 'Every range start is itself a surviving id.',
      how: 'Six ids in the sample; three of them will survive the WHERE.',
      alternatives: 'Reading logs as e and finding ends first, then the matching start, is the mirror image.',
      tradeoff: 'Starting from range starts matches the order the question asks for.',
      when: 'The driving table of a gaps-and-islands query.',
    },
    {
      line: 6,
      what: 'Keeps only ids whose predecessor is missing, which are the starts of ranges.',
      why: 'An id with a predecessor is in the middle or end of a range, not its start.',
      how: '2 has 1 before it and is dropped; 7 has no 6, so it is kept.',
      alternatives: 'A LEFT JOIN logs p on p.log_id = s.log_id - 1 with p.log_id IS NULL does the same anti-join.',
      tradeoff: 'NOT EXISTS reads as the rule itself: no id just before this one.',
      when: 'Finding the first element of each island.',
    },
    {
      line: 7,
      what: 'Lists the ranges in id order and ends the statement.',
      why: 'The question asks for the ranges ordered by start_id.',
      how: 'The edge case prints 13, 20 and 22 even though the rows were stored newest first.',
      alternatives: 'order by start_id uses the output name for the same column.',
      tradeoff: 'Start ids are unique, so the order is fully determined.',
      when: 'Any report whose rows must come out in a fixed order.',
    },
  ],
  alternatives: [
    {
      name: 'id minus ROW_NUMBER labels each range',
      sql: `select min(log_id) as start_id, max(log_id) as end_id
from (select log_id, log_id - row_number() over (order by log_id) as grp from logs) as t
group by grp
order by start_id;`,
      verdict: 'equivalent',
      explanation: 'Inside a range id and position rise together, so their difference is constant; MIN and MAX per difference are the start and end.',
      readability: 'Short once the trick is known, puzzling before.',
      performance: 'One sort and one grouping pass, O(n log n), whatever the number of ranges.',
      prefer: 'This on large tables; the NOT EXISTS form when teaching or when windows are off-limits.',
    },
  ],
  debugging: [
    {
      name: 'MAX picks the last end of all',
      sql: `select s.log_id as start_id,
       (select max(e.log_id) from logs e
        where e.log_id >= s.log_id
          and not exists (select 1 from logs n where n.log_id = e.log_id + 1)) as end_id
from logs s
where not exists (select 1 from logs p where p.log_id = s.log_id - 1)
order by s.log_id;`,
      errorPattern: null,
      differsOn: ['sample', 'unsorted-and-single'],
      what: 'No error, but every range ends at the very last id in the table.',
      where: '`max(e.log_id)` in the end subquery.',
      why: 'Every later range also has an end after the start; the nearest one is the minimum, not the maximum.',
      diagnose: 'All end_id values are the same, the table’s largest id.',
      fix: 'Use min(e.log_id).',
      prevent: 'When pairing a start with its end, ask which candidate is the nearest.',
    },
    {
      name: 'Start test looks the wrong way',
      sql: `select s.log_id as start_id,
       (select min(e.log_id) from logs e
        where e.log_id >= s.log_id
          and not exists (select 1 from logs n where n.log_id = e.log_id + 1)) as end_id
from logs s
where not exists (select 1 from logs p where p.log_id = s.log_id + 1)
order by s.log_id;`,
      errorPattern: null,
      differsOn: ['sample', 'unsorted-and-single'],
      what: 'No error, but the rows are range ENDS paired with themselves.',
      where: '`p.log_id = s.log_id + 1` in the outer WHERE.',
      why: 'A missing successor marks the end of a run; a start is marked by a missing predecessor.',
      diagnose: 'start_id and end_id are equal on every row, even for long ranges.',
      fix: 'Test s.log_id - 1 in the outer WHERE.',
      prevent: 'Say the rule in words first: a start has no id just before it.',
    },
    {
      name: 'Window function in WHERE',
      sql: `select log_id
from logs
where log_id - row_number() over (order by log_id) = 0;`,
      errorPattern: 'window functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: '`row_number() over (…)` inside WHERE.',
      why: 'Window functions are computed after WHERE has filtered the rows, so WHERE cannot use them.',
      diagnose: 'The error says window functions are not allowed in WHERE.',
      fix: 'Compute the window in a derived table or CTE, then filter or group outside it.',
      prevent: 'Remember the order: FROM, WHERE, GROUP BY, HAVING, then window functions, then ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Restore entry 9',
      hypothesis: 'Putting id 9 back joins 7–8 and 10 into one range 7–10.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into logs (log_id) values (9)'],
      why: '10 now has a predecessor, so it stops being a start, and 8 now has a successor, so it stops being an end.',
      conclusion: 'One id can merge two ranges; starts and ends are decided only by their neighbours.',
      changesResult: true,
    },
    {
      name: 'Window version on the same data',
      hypothesis: 'The id-minus-ROW_NUMBER query gives exactly the same ranges.',
      caseId: 'unsorted-and-single',
      before: REFERENCE,
      after: `select min(log_id) as start_id, max(log_id) as end_id
from (select log_id, log_id - row_number() over (order by log_id) as grp from logs) as t
group by grp
order by start_id;`,
      why: 'Both define a range by consecutive integers; only the method of finding the edges differs.',
      conclusion: 'The storage order does not matter to either form, because both order by log_id.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A ticketing server’s audit log was cleaned up and some entries deleted. The auditors want the surviving entries described as ranges instead of a long list of ids.',
    statement: 'Return start_id and end_id for every maximal range of consecutive log_id values in logs, ordered by start_id. A single id with gaps on both sides is a range whose start and end are the same.',
    objective: 'Find islands of consecutive integers with NOT EXISTS for the starts and a correlated MIN for the ends.',
    assumptions: ['log_id values are unique integers.', 'Consecutive means differing by exactly 1.'],
    intuition: 'A range starts at an id whose predecessor is missing and ends at an id whose successor is missing; each start pairs with the nearest end at or after it.',
    construction: ['Read every id as a candidate start.', 'Keep it only if id - 1 does not exist.', 'For each start, find the smallest id ≥ start whose id + 1 does not exist.', 'Order by the start.'],
    processing: 'FROM logs s → WHERE NOT EXISTS (s.log_id - 1) → SELECT start and correlated MIN end → ORDER BY start.',
    complexity: 'With the key index, each existence check is a lookup, but the MIN subquery scans forward from each start: up to O(n²) in the worst case; the window form is O(n log n).',
    mistakes: ['Using MAX instead of MIN for the end.', 'Testing the successor for the start.', 'Using > instead of >= and losing single-id ranges.', 'Putting a window function in WHERE.'],
    hints: ['What is true of the first id of every range?', 'Among the ids that end some run after a start, which one ends THIS run?', 'In a run, what happens to id minus its position?'],
    edgeCases: ['A single-id range: start equals end.', 'Rows stored out of order.', 'Ids that do not start at 1.', 'An empty table: empty answer.'],
    postgresNotes: ['Both databases refuse window functions in WHERE; compute them in a subquery first.', 'PostgreSQL row_number() is bigint, so id - row_number() is bigint too; it groups the same way.'],
    practice: 'Also return the gaps: for every missing block of ids between the first and last surviving id, its first and last missing id.',
  },
};
