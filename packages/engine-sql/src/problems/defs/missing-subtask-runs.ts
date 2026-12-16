import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with recursive numbered (task_id, subtask_id) as (
  select task_id, subtasks_count
  from tasks
  union all
  select task_id, subtask_id - 1
  from numbered
  where subtask_id > 1
)
select n.task_id, n.subtask_id
from numbered n
left join executed e on e.task_id = n.task_id and e.subtask_id = n.subtask_id
where e.task_id is null
order by n.task_id, n.subtask_id;`;

export const missingSubtaskRuns: SqlProblemDef = {
  id: 'missing-subtask-runs',
  title: 'Subtasks that never ran',
  catalogueIds: ['lc1767', 'tuf31'],
  interpreted: false,
  area: 13,
  concepts: ['recursive CTE that counts down', 'generating the rows that should exist', 'anti-join with LEFT JOIN … IS NULL', 'generate_series as the PostgreSQL shortcut'],
  tables: [
    {
      name: 'tasks',
      meaning: 'Nightly jobs of a data warehouse. Each job is split into subtasks numbered 1 up to its subtask count.',
      columns: [
        { name: 'task_id', type: 'integer', primaryKey: true, meaning: 'Job number, unique per job.' },
        { name: 'subtasks_count', type: 'integer', meaning: 'How many subtasks the job has (between 2 and 20); they are numbered 1 to this value.' },
      ],
    },
    {
      name: 'executed',
      meaning: 'The subtasks that actually finished. A subtask appears at most once.',
      columns: [
        { name: 'task_id', type: 'integer', primaryKey: true, references: 'tasks.task_id', meaning: 'The job the subtask belongs to.' },
        { name: 'subtask_id', type: 'integer', primaryKey: true, meaning: 'Which subtask of the job ran; never above the job’s subtasks_count.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Job 40 ran subtasks 1 and 4 of 4, job 41 ran none of its 2, and job 42 ran all 3, so only jobs 40 and 41 contribute missing subtasks.',
      rows: {
        tasks: [
          [40, 4],
          [41, 2],
          [42, 3],
        ],
        executed: [
          [40, 1],
          [40, 4],
          [42, 1],
          [42, 2],
          [42, 3],
        ],
      },
    },
    {
      id: 'nothing-ran',
      name: 'Nothing executed yet',
      why: 'The executed table is empty, so every subtask of every job is missing, including the last numbered one of the largest job.',
      rows: {
        tasks: [
          [7, 2],
          [8, 5],
        ],
        executed: [],
      },
    },
    {
      id: 'all-ran',
      name: 'Every subtask finished',
      why: 'Every subtask of every job appears in executed, so there is nothing missing and the correct answer is empty.',
      rows: {
        tasks: [
          [90, 2],
          [91, 3],
        ],
        executed: [
          [90, 1],
          [90, 2],
          [91, 1],
          [91, 2],
          [91, 3],
        ],
      },
    },
  ],
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['task_id', 'subtask_id'],
      rows: [[40, 2], [40, 3], [41, 1], [41, 2]],
    },
    'nothing-ran': {
      columns: ['task_id', 'subtask_id'],
      rows: [[7, 1], [7, 2], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5]],
    },
    'all-ran': {
      columns: ['task_id', 'subtask_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a recursive common table expression named numbered with two columns.',
      why: 'The subtasks that should exist are not stored anywhere; they have to be generated from subtasks_count.',
      how: 'numbered will hold (40, 4), (40, 3), (40, 2), (40, 1) for job 40, and similarly for the others.',
      alternatives: 'PostgreSQL’s generate_series(1, subtasks_count) produces the same numbers without recursion.',
      tradeoff: 'WITH RECURSIVE is portable to MySQL 8; generate_series is shorter but PostgreSQL-only.',
      when: 'Producing rows for numbers or dates that are implied but not stored.',
    },
    {
      line: 2,
      what: 'Seeds the recursion with each job and its highest subtask number.',
      why: 'Counting down from the count reaches every number from the count to 1.',
      how: 'Job 40 starts at 4, job 41 at 2, job 42 at 3.',
      alternatives: 'Seeding with 1 and counting up while subtask_id < subtasks_count works too, but needs the count carried along.',
      tradeoff: 'Counting down needs no extra column, because the stop condition is just > 1.',
      when: 'Expanding a count into individual numbered rows.',
    },
    {
      line: 3,
      what: 'Takes the seed rows from the tasks table.',
      why: 'Every job, executed or not, must produce its full list of subtasks.',
      how: 'All three sample jobs are read, including job 41 that never ran.',
      alternatives: 'A WHERE here could limit the expansion to some jobs.',
      tradeoff: 'Reading every job is required; the anti-join later decides what is missing.',
      when: 'The anchor part of any recursive query.',
    },
    {
      line: 4,
      what: 'Glues the seed rows to the rows each recursive step produces, keeping duplicates.',
      why: 'A recursive CTE is an anchor query joined to a recursive query by UNION ALL.',
      how: 'After the seed (40, 4) comes (40, 3), then (40, 2), then (40, 1).',
      alternatives: 'UNION would also work, since no two generated rows are identical, but must compare rows.',
      tradeoff: 'UNION ALL skips the duplicate check and is the usual choice for counters.',
      when: 'Every recursive common table expression.',
    },
    {
      line: 5,
      what: 'Produces the next lower subtask number for the same job.',
      why: 'Each step moves one number down, so the recursion visits every subtask once.',
      how: 'From (41, 2) the step produces (41, 1).',
      alternatives: 'subtask_id + 1 with a stop at the count would count upwards instead.',
      tradeoff: 'Going down keeps the stop test independent of the job.',
      when: 'Counters inside recursive queries.',
    },
    {
      line: 6,
      what: 'Reads the rows produced by the previous recursive step.',
      why: 'Referring to numbered inside its own definition is what makes the query recursive.',
      how: 'In the second round only (40, 3), (41, 1) and (42, 2) are visible here.',
      alternatives: 'Without RECURSIVE, PostgreSQL reports that relation numbered does not exist.',
      tradeoff: 'Each round sees only the newest rows, which keeps the work linear in the output.',
      when: 'The recursive part of a WITH RECURSIVE query.',
    },
    {
      line: 7,
      what: 'Stops the recursion once a job has reached subtask 1.',
      why: 'Without a stop the counter would run into 0 and negative numbers forever.',
      how: '(41, 1) fails subtask_id > 1, so job 41 produces no further rows.',
      alternatives: 'subtask_id >= 1 would wrongly produce a subtask 0 for every job.',
      tradeoff: 'The exact boundary decides whether 1 is the last number generated.',
      when: 'Every recursive query needs a condition that eventually returns no rows.',
    },
    {
      line: 9,
      what: 'Returns the job and subtask number of each missing subtask.',
      why: 'These two columns identify a subtask, as the question asks.',
      how: 'In the sample the answer includes (40, 2), (40, 3), (41, 1) and (41, 2).',
      alternatives: 'select n.* would return the same two columns.',
      tradeoff: 'Naming the columns protects the answer if the CTE gains columns later.',
      when: 'The final SELECT after a generating CTE.',
    },
    {
      line: 10,
      what: 'Reads every subtask that should exist, calling it n.',
      why: 'The list of expected subtasks is the population we search for gaps.',
      how: 'Nine rows in the sample: four for job 40, two for 41, three for 42.',
      alternatives: 'A cross join of tasks with generate_series would give the same nine rows.',
      tradeoff: 'Building the full list first makes the missing ones a simple anti-join.',
      when: 'Finding gaps against a generated reference list.',
    },
    {
      line: 11,
      what: 'Looks up each expected subtask in executed on both key columns.',
      why: 'A subtask ran only if the exact (task_id, subtask_id) pair is recorded.',
      how: '(40, 1) finds its executed row; (40, 2) finds none and keeps NULLs on the executed side.',
      alternatives: 'NOT EXISTS (select 1 from executed e where …) expresses the same anti-join.',
      tradeoff: 'LEFT JOIN … IS NULL and NOT EXISTS are planned alike in PostgreSQL.',
      when: 'Matching on a composite key.',
    },
    {
      line: 12,
      what: 'Keeps only the expected subtasks that found no executed row.',
      why: 'An unmatched row is exactly a subtask that never ran.',
      how: 'Five of the nine sample rows matched and are dropped; (40, 2), (40, 3), (41, 1) and (41, 2) remain.',
      alternatives: 'e.subtask_id is null tests the same thing, since both key columns are never NULL in a real row.',
      tradeoff: 'Test a column that cannot be NULL in executed, so NULL means “no match”.',
      when: 'Every LEFT JOIN anti-join.',
    },
    {
      line: 13,
      what: 'Sorts by job and subtask and ends the statement.',
      why: 'Any order is accepted; sorting makes the gaps easy to read.',
      how: 'The sample answer reads 40-2, 40-3, 41-1, 41-2.',
      alternatives: 'order by 1, 2 refers to the same columns by position.',
      tradeoff: 'The pair is unique, so the order is complete.',
      when: 'Presenting a list of missing items.',
    },
  ],
  alternatives: [
    {
      name: 'generate_series and NOT EXISTS',
      sql: `select t.task_id, g.subtask_id
from tasks t
cross join generate_series(1, t.subtasks_count) as g(subtask_id)
where not exists (
  select 1
  from executed e
  where e.task_id = t.task_id
    and e.subtask_id = g.subtask_id
)
order by t.task_id, g.subtask_id;`,
      verdict: 'equivalent',
      explanation: 'generate_series produces the numbers 1 to subtasks_count for each job directly, and NOT EXISTS keeps those with no executed row.',
      readability: 'Shorter and closer to the plain-English rule.',
      performance: 'No recursion rounds; usually the faster plan in PostgreSQL.',
      prefer: 'This in PostgreSQL; the recursive CTE where generate_series is not available.',
    },
    {
      name: 'Set difference with EXCEPT',
      sql: `select t.task_id, g.subtask_id
from tasks t
cross join generate_series(1, t.subtasks_count) as g(subtask_id)
except
select task_id, subtask_id
from executed
order by 1, 2;`,
      verdict: 'equivalent',
      explanation: 'Every expected pair minus every executed pair leaves the missing ones; EXCEPT also removes duplicates, of which there are none here.',
      readability: 'Reads like the definition: expected minus done.',
      performance: 'Sorts or hashes both sides; fine for small task lists.',
      prefer: 'When the “minus” framing is clearest to the team.',
    },
  ],
  debugging: [
    {
      name: 'Counting down to zero',
      sql: `with recursive numbered (task_id, subtask_id) as (
  select task_id, subtasks_count
  from tasks
  union all
  select task_id, subtask_id - 1
  from numbered
  where subtask_id >= 1
)
select n.task_id, n.subtask_id
from numbered n
left join executed e on e.task_id = n.task_id and e.subtask_id = n.subtask_id
where e.task_id is null;`,
      errorPattern: null,
      differsOn: ['sample', 'nothing-ran', 'all-ran'],
      what: 'No error, but every job reports a subtask 0 as missing.',
      where: 'The stop condition subtask_id >= 1.',
      why: 'From subtask 1 the step still runs and produces 0, which can never be in executed.',
      diagnose: 'A subtask_id of 0 appears for every job, even job 42 which ran everything.',
      fix: 'Stop with subtask_id > 1 so the last row generated is 1.',
      prevent: 'Check the first and last value a recursive counter produces.',
    },
    {
      name: 'Forgetting RECURSIVE',
      sql: `with numbered (task_id, subtask_id) as (
  select task_id, subtasks_count
  from tasks
  union all
  select task_id, subtask_id - 1
  from numbered
  where subtask_id > 1
)
select n.task_id, n.subtask_id
from numbered n
left join executed e on e.task_id = n.task_id and e.subtask_id = n.subtask_id
where e.task_id is null;`,
      errorPattern: 'relation "numbered" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'from numbered inside the definition of numbered.',
      why: 'Without RECURSIVE a CTE cannot refer to itself, so the name is unknown inside its own body.',
      diagnose: 'The error names the CTE itself as a missing relation.',
      fix: 'Write with recursive numbered (...) as (...).',
      prevent: 'Any CTE that reads from itself needs the RECURSIVE keyword.',
    },
  ],
  experiments: [
    {
      name: 'Job 41 runs its first subtask',
      hypothesis: 'Recording subtask 1 of job 41 removes it from the missing list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into executed (task_id, subtask_id) values (41, 1)'],
      why: '(41, 1) now finds a match in the LEFT JOIN, so the IS NULL filter drops it.',
      conclusion: 'The answer is exactly the expected list minus what executed records.',
      changesResult: true,
    },
    {
      name: 'Test the other key column for NULL',
      hypothesis: 'Writing e.subtask_id is null instead of e.task_id is null gives the same rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: `with recursive numbered (task_id, subtask_id) as (
  select task_id, subtasks_count
  from tasks
  union all
  select task_id, subtask_id - 1
  from numbered
  where subtask_id > 1
)
select n.task_id, n.subtask_id
from numbered n
left join executed e on e.task_id = n.task_id and e.subtask_id = n.subtask_id
where e.subtask_id is null
order by n.task_id, n.subtask_id;`,
      why: 'Both columns are part of the key and never NULL in a real executed row, so either is NULL only when there was no match.',
      conclusion: 'For an anti-join, test any column of the right table that cannot be NULL on its own.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A data warehouse runs nightly jobs split into numbered subtasks. The on-call engineer needs the list of subtasks that did not finish so they can be re-run.',
    statement: 'Each job in tasks has subtasks numbered 1 to subtasks_count. Return task_id and subtask_id for every subtask that does not appear in executed. Any order is accepted.',
    objective: 'Generate the rows that should exist with a recursive CTE (or generate_series), then find the missing ones with an anti-join.',
    assumptions: ['subtasks_count is between 2 and 20.', 'executed never names a subtask number above its job’s count.', 'Every task_id in executed exists in tasks.'],
    intuition: 'You cannot find what is missing by looking only at what is there. First list every subtask that should have run, then cross off the ones that did.',
    construction: ['Seed a recursive CTE with each job and its subtask count.', 'Count down by 1 until subtask 1.', 'LEFT JOIN executed on both columns.', 'Keep rows where the executed side is NULL.'],
    processing: 'WITH RECURSIVE builds numbered round by round → FROM numbered LEFT JOIN executed → WHERE executed side IS NULL → SELECT → ORDER BY.',
    complexity: 'Generates the sum of all subtask counts, at most 20 per job, and one hash anti-join: about O(total subtasks).',
    mistakes: ['A stop condition that produces subtask 0.', 'Forgetting RECURSIVE.', 'Joining on task_id only, which matches the wrong subtasks.'],
    hints: ['Where do the subtasks that never ran come from, if not from a table?', 'How do you count from 4 down to 1 in SQL?', 'Which join keeps rows that have no partner?'],
    edgeCases: ['Nothing executed: every subtask is listed.', 'A job that ran everything contributes nothing.', 'Everything ran: empty answer.'],
    postgresNotes: ['PostgreSQL has generate_series(1, n), which replaces the recursive counter in one line; MySQL needs WITH RECURSIVE.', 'WITH RECURSIVE works the same in MySQL 8 and PostgreSQL.', 'A set-returning function in FROM can refer to earlier tables (an implicit LATERAL) in PostgreSQL.'],
    practice: 'Return, per job, how many of its subtasks are missing, including jobs with 0 missing.',
  },
};
