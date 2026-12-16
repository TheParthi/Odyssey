import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select least(from_id, to_id) as person1,
       greatest(from_id, to_id) as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by least(from_id, to_id), greatest(from_id, to_id)
order by person1, person2;`;

export const callPairsBothDirections: SqlProblemDef = {
  id: 'call-pairs-both-directions',
  title: 'Calls between two people, either direction',
  catalogueIds: ['lc1699'],
  interpreted: false,
  area: 10,
  concepts: ['LEAST and GREATEST put a pair in a fixed order', 'GROUP BY an expression', 'COUNT(*) counts duplicate rows', 'SUM per group', 'CASE as the portable form'],
  tables: [
    {
      name: 'calls',
      meaning: 'A phone log from a small courier office. One row per call; the table has no key, so the same call details can appear more than once.',
      columns: [
        { name: 'from_id', type: 'integer', meaning: 'The person who placed the call.' },
        { name: 'to_id', type: 'integer', meaning: 'The person who received the call; never the same as from_id.' },
        { name: 'duration', type: 'integer', meaning: 'Length of the call in seconds.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'People 3 and 8 call each other in both directions and must form one pair; 5 only ever calls 2, so that pair is written 2, 5 even though 5 dialled.',
      rows: {
        calls: [
          [3, 8, 120],
          [8, 3, 45],
          [3, 8, 300],
          [5, 2, 90],
          [5, 2, 15],
          [4, 9, 600],
          [9, 6, 30],
        ],
      },
    },
    {
      id: 'repeated-rows',
      name: 'Identical rows repeated',
      why: 'The same call row appears three times and must count three times, and a reversed call with the same length is still a separate call of the same pair.',
      rows: {
        calls: [
          [7, 1, 60],
          [7, 1, 60],
          [7, 1, 60],
          [1, 7, 60],
          [12, 10, 5],
        ],
      },
    },
    {
      id: 'no-calls',
      name: 'Empty log',
      why: 'With no calls logged there is no pair of people to report, so the correct answer has no rows.',
      rows: { calls: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['person1', 'person2', 'call_count', 'total_duration'],
      rows: [[2, 5, 2, 105], [3, 8, 3, 465], [4, 9, 1, 600], [6, 9, 1, 30]],
    },
    'repeated-rows': {
      columns: ['person1', 'person2', 'call_count', 'total_duration'],
      rows: [[1, 7, 4, 240], [10, 12, 1, 5]],
    },
    'no-calls': {
      columns: ['person1', 'person2', 'call_count', 'total_duration'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the smaller of the two person ids as person1.',
      why: 'A call from 8 to 3 and a call from 3 to 8 belong to the same pair, so the pair needs one fixed spelling.',
      how: 'least(8, 3) is 3 and least(3, 8) is 3, so both directions of the sample’s 3–8 calls give person1 = 3.',
      alternatives: 'case when from_id < to_id then from_id else to_id end does the same in any SQL dialect.',
      tradeoff: 'LEAST is shorter and clearer; CASE works even where LEAST is missing.',
      when: 'Any time an unordered pair must be stored or grouped in one canonical order.',
    },
    {
      line: 2,
      what: 'Returns the larger of the two person ids as person2.',
      why: 'Together with person1 it spells the pair the same way whichever person dialled.',
      how: 'greatest(5, 2) is 5, so the two calls 5 → 2 become the pair 2, 5.',
      alternatives: 'case when from_id > to_id then from_id else to_id end is the CASE spelling.',
      tradeoff: 'Because from_id never equals to_id, person1 is always strictly less than person2.',
      when: 'Undirected relationships such as calls, friendships or shared trips.',
    },
    {
      line: 3,
      what: 'Counts the calls in each pair, duplicates included.',
      why: 'Every row is a call, even when two rows carry exactly the same values.',
      how: 'The 3–8 pair has three rows (two from 3, one from 8), so call_count is 3.',
      alternatives: 'count(duration) would give the same here because duration is never NULL.',
      tradeoff: 'count(*) states the intent, counting rows, without depending on a column.',
      when: 'Counting events in a log that has no key.',
    },
    {
      line: 4,
      what: 'Adds up the seconds of every call in the pair.',
      why: 'The question wants the total talking time between the two people.',
      how: 'For 3 and 8 the total is 120 + 45 + 300 = 465 seconds.',
      alternatives: 'sum(duration)::numeric / 60 would report minutes instead, which the question does not ask for.',
      tradeoff: 'Summing integers keeps the exact value; PostgreSQL returns it as bigint.',
      when: 'Totalling a measure per group.',
    },
    {
      line: 5,
      what: 'Reads every row of the call log.',
      why: 'All calls count, in either direction, so no row is filtered out.',
      how: 'The sample log has seven rows across four distinct pairs.',
      alternatives: 'A WHERE clause could restrict to a date range if the log had one.',
      tradeoff: 'Reading the whole table is required: any call may belong to any pair.',
      when: 'Summaries over a complete event log.',
    },
    {
      line: 6,
      what: 'Makes one group per unordered pair by grouping on the same two expressions.',
      why: 'Grouping by from_id and to_id would keep 3 → 8 and 8 → 3 apart.',
      how: 'Rows (3, 8), (8, 3) and (3, 8) all produce the key (3, 8) and land in one group.',
      alternatives: 'group by person1, person2 also works in PostgreSQL, which resolves the output aliases.',
      tradeoff: 'Repeating the expressions works in every database; the aliases are shorter but less portable.',
      when: 'Grouping by a computed value rather than a stored column.',
    },
    {
      line: 7,
      what: 'Sorts the pairs by person1, then person2, and ends the statement.',
      why: 'Any order is accepted; a sorted list is easier to check by eye.',
      how: 'The sample’s pairs come out as 2–5, 3–8, 4–9 and 6–9.',
      alternatives: 'order by total_duration desc would show the chattiest pairs first.',
      tradeoff: 'The pair is unique per row, so this order is complete and stable.',
      when: 'Presenting a list of pairs for review.',
    },
  ],
  alternatives: [
    {
      name: 'CASE instead of LEAST and GREATEST',
      sql: `select case when from_id < to_id then from_id else to_id end as person1,
       case when from_id < to_id then to_id else from_id end as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by 1, 2
order by person1, person2;`,
      verdict: 'equivalent',
      explanation: 'The CASE picks the smaller and larger id explicitly, and GROUP BY 1, 2 groups by the first two output columns.',
      readability: 'Longer, but every database understands it.',
      performance: 'The same single grouping pass.',
      prefer: 'LEAST/GREATEST in PostgreSQL; CASE when the code must run on a database without them.',
    },
    {
      name: 'Grouping by the raw direction',
      sql: `select from_id as person1,
       to_id as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by from_id, to_id
order by person1, person2;`,
      verdict: 'differs',
      differsOn: ['sample', 'repeated-rows'],
      explanation: 'Each direction becomes its own row, so 3 → 8 and 8 → 3 are reported separately, and pairs dialled by the larger id come out with person1 > person2.',
      readability: 'Simple, which is what makes it tempting.',
      performance: 'Identical cost.',
      prefer: 'The reference: the question treats a pair as unordered.',
    },
  ],
  debugging: [
    {
      name: 'Keeping only one direction',
      sql: `select from_id as person1,
       to_id as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
where from_id < to_id
group by from_id, to_id;`,
      errorPattern: null,
      differsOn: ['sample', 'repeated-rows'],
      what: 'No error, but every call dialled by the larger id is thrown away.',
      where: 'The WHERE from_id < to_id filter.',
      why: 'The filter makes person1 < person2 true by discarding rows instead of reordering them.',
      diagnose: 'The 2–5 pair is missing altogether, and 3–8 shows 2 calls instead of 3.',
      fix: 'Reorder the ids with LEAST/GREATEST and keep every row.',
      prevent: 'Ask whether a condition should remove rows or merely rewrite them.',
    },
    {
      name: 'MySQL IF()',
      sql: `select if(from_id < to_id, from_id, to_id) as person1,
       if(from_id < to_id, to_id, from_id) as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by 1, 2;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL rejects the statement.',
      where: 'The if(...) call on line 1.',
      why: 'IF() is a MySQL function; PostgreSQL has no function by that name and uses CASE or LEAST/GREATEST.',
      diagnose: 'The error names if and its argument types.',
      fix: 'Write least(from_id, to_id) and greatest(from_id, to_id), or a CASE expression.',
      prevent: 'Use CASE for conditional values; it is standard SQL.',
    },
  ],
  experiments: [
    {
      name: 'Person 9 calls person 4 back',
      hypothesis: 'A reversed call joins the existing 4–9 pair instead of creating a new row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into calls (from_id, to_id, duration) values (9, 4, 40)'],
      why: '(9, 4) normalises to (4, 9), so that group grows to 2 calls and 640 seconds.',
      conclusion: 'Direction does not matter once the pair is put in canonical order.',
      changesResult: true,
    },
    {
      name: 'Group by the output aliases',
      hypothesis: 'Writing group by person1, person2 gives the same groups as repeating the expressions.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select least(from_id, to_id) as person1,
       greatest(from_id, to_id) as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by person1, person2
order by person1, person2;`,
      why: 'person1 and person2 are not columns of calls, so PostgreSQL resolves them to the SELECT expressions.',
      conclusion: 'The alias is a shorthand for the same expression; the result is unchanged.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A courier office reviews its phone log to see which staff members talk to each other most. A call counts for the pair no matter who dialled.',
    statement: 'Return person1, person2, call_count and total_duration for every pair of people who have spoken, with person1 < person2. Count every call in either direction, duplicates included, and add up their durations. Any order is accepted.',
    objective: 'Normalise an unordered pair with LEAST and GREATEST, then group and aggregate on the normalised pair.',
    assumptions: ['from_id never equals to_id.', 'The log has no key, so identical rows are separate calls.', 'duration is never NULL.'],
    intuition: 'Rewrite every call so that the smaller id comes first. After that, calls between the same two people look identical in the first two columns and can be grouped.',
    construction: ['Compute least(from_id, to_id) and greatest(from_id, to_id).', 'GROUP BY those two expressions.', 'COUNT(*) the calls and SUM the durations.'],
    processing: 'FROM calls → compute LEAST/GREATEST per row → GROUP BY the pair → COUNT and SUM → SELECT → ORDER BY.',
    complexity: 'One pass to compute the pair and one grouping pass: about O(n) with hashing, O(n log n) if sorted.',
    mistakes: ['Grouping by from_id, to_id and splitting each pair in two.', 'Filtering from_id < to_id and losing half of the calls.', 'Using MySQL’s IF(), which PostgreSQL lacks.'],
    hints: ['How can 3 → 8 and 8 → 3 be made to look the same?', 'Which function returns the smaller of two values?', 'Should identical rows be counted once or every time?'],
    edgeCases: ['A pair that only ever calls in one direction.', 'Identical duplicate rows: each counts.', 'An empty log: no rows.'],
    postgresNotes: ['MySQL’s IF(cond, a, b) is written CASE WHEN cond THEN a ELSE b END in PostgreSQL.', 'LEAST and GREATEST exist in both; in PostgreSQL they ignore NULL arguments, while in MySQL a NULL makes the result NULL.', 'PostgreSQL returns COUNT and SUM of integers as bigint.'],
    practice: 'Also return the longest single call between each pair as max_duration.',
  },
};
