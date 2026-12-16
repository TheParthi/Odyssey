import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select least(from_id, to_id) as person1,
       greatest(from_id, to_id) as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by least(from_id, to_id), greatest(from_id, to_id)
order by person1, person2;`;

export const callPairs: SqlProblemDef = {
  id: 'call-pairs',
  title: 'Number of calls between two people',
  catalogueIds: ['tuf82'],
  interpreted: true,
  area: 9,
  concepts: ['LEAST and GREATEST', 'grouping by an expression', 'an unordered pair', 'COUNT and SUM together'],
  tables: [
    {
      name: 'calls',
      meaning: 'One row per phone call, from the caller to the receiver, with its length in seconds. Two people can call each other in either direction.',
      columns: [
        { name: 'from_id', type: 'integer', meaning: 'Who made the call.' },
        { name: 'to_id', type: 'integer', meaning: 'Who received it; never the same as from_id.' },
        { name: 'duration', type: 'integer', meaning: 'Length of the call in seconds.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'People 1 and 2 call each other in both directions; their calls must form ONE pair: 2 calls, 70 seconds.',
      rows: {
        calls: [
          [1, 2, 59],
          [2, 1, 11],
          [1, 3, 20],
          [3, 4, 100],
          [3, 4, 200],
          [3, 4, 200],
          [4, 3, 499],
          [2, 5, 30],
        ],
      },
    },
    {
      id: 'one-way',
      name: 'Always the same caller',
      why: 'Person 5 always calls person 6, never the reverse, so the pair is already in order: 3 calls.',
      rows: {
        calls: [
          [5, 6, 10],
          [5, 6, 20],
          [5, 6, 30],
        ],
      },
    },
    {
      id: 'no-calls',
      name: 'No calls',
      why: 'An empty call log gives no pairs at all: an empty result, not a zero row.',
      rows: { calls: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['person1', 'person2', 'call_count', 'total_duration'],
      rows: [[1, 2, 2, 70], [1, 3, 1, 20], [2, 5, 1, 30], [3, 4, 4, 999]],
    },
    'one-way': {
      columns: ['person1', 'person2', 'call_count', 'total_duration'],
      rows: [[5, 6, 3, 60]],
    },
    'no-calls': {
      columns: ['person1', 'person2', 'call_count', 'total_duration'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Puts the smaller of the two ids first, as person1.',
      why: 'A call from 2 to 1 and a call from 1 to 2 are between the same two people; writing the pair smaller-first makes them look the same.',
      how: 'LEAST returns the smallest of its arguments: least(2, 1) is 1 and least(1, 2) is 1.',
      alternatives: '`case when from_id < to_id then from_id else to_id end` says the same thing longhand.',
      tradeoff: 'LEAST is shorter; CASE works in every SQL database.',
      when: 'Treating an ordered pair as unordered.',
    },
    {
      line: 2,
      what: 'Puts the larger id second, as person2.',
      why: 'Together with person1 it gives one fixed spelling for each pair.',
      how: 'GREATEST returns the largest argument: greatest(2, 1) and greatest(1, 2) are both 2.',
      alternatives: 'The mirror-image CASE expression.',
      tradeoff: 'As for LEAST: shorter than CASE, but specific to databases that have it.',
      when: 'The other half of an unordered pair.',
    },
    {
      line: 3,
      what: 'Counts the calls between the pair.',
      why: 'The question asks how many calls they had.',
      how: 'count(*) counts the rows that fell into the pair’s group, from either direction. People 3 and 4 have four calls: three one way, one back.',
      alternatives: '`count(duration)` counts the same, since duration is never NULL.',
      tradeoff: 'count(*) is the plain row count.',
      when: 'Counting events per group.',
    },
    {
      line: 4,
      what: 'Adds up the length of those calls.',
      why: 'The question also asks for their total duration.',
      how: 'SUM adds duration over the same group: 100 + 200 + 200 + 499 = 999 for people 3 and 4.',
      alternatives: 'AVG(duration) would give the typical call length instead.',
      tradeoff: 'Several aggregates can share one grouping.',
      when: 'Totals of a measure per group, next to a count.',
    },
    {
      line: 5,
      what: 'Reads every call in the log.',
      why: 'Every call belongs to exactly one pair.',
      how: 'All seven sample rows go to grouping.',
      alternatives: 'A WHERE on duration could ignore very short calls.',
      tradeoff: 'Filter first only if the question says so.',
      when: 'Summaries of an event log.',
    },
    {
      line: 6,
      what: 'Groups by the unordered pair.',
      why: 'Calls in both directions between the same people must land in one group.',
      how: 'GROUP BY may use expressions. Both (1, 2) and (2, 1) produce least 1 and greatest 2, so they share a group.',
      alternatives: '`group by person1, person2` — PostgreSQL also accepts output aliases in GROUP BY.',
      tradeoff: 'Repeating the expressions is portable; the alias is shorter but PostgreSQL-specific when it clashes with a column name.',
      when: 'Grouping by something computed from the row.',
    },
    {
      line: 7,
      what: 'Sorts the pairs and ends the statement.',
      why: 'A stable order makes the result comparable.',
      how: 'ORDER BY can name the output aliases person1 and person2.',
      alternatives: 'Sort by total_duration descending to find the longest talkers.',
      tradeoff: 'Lookup order versus ranking.',
      when: 'Any list of pairs a person will scan or compare.',
    },
  ],
  alternatives: [
    {
      name: 'Grouped by the raw columns',
      sql: `select from_id as person1, to_id as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by from_id, to_id
order by person1, person2;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Keeps (1, 2) and (2, 1) as two groups, and (3, 4) apart from (4, 3). Only the one-way log agrees.',
      readability: 'Simpler, and answers “calls from A to B”, not “calls between A and B”.',
      performance: 'Same.',
      prefer: 'The reference for the question as asked.',
    },
    {
      name: 'CASE instead of LEAST and GREATEST',
      sql: `select case when from_id < to_id then from_id else to_id end as person1,
       case when from_id < to_id then to_id else from_id end as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by 1, 2
order by 1, 2;`,
      verdict: 'equivalent',
      explanation: 'The same unordered pair, built with CASE; grouped and sorted by output position.',
      readability: 'Longer; works in databases without LEAST.',
      performance: 'Same.',
      prefer: 'LEAST and GREATEST in PostgreSQL.',
    },
  ],
  debugging: [
    {
      name: 'Grouping by only one expression',
      sql: `select least(from_id, to_id) as person1,
       greatest(from_id, to_id) as person2,
       count(*) as call_count
from calls
group by least(from_id, to_id);`,
      errorPattern: 'must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: 'SELECT `greatest(from_id, to_id)`.',
      why: 'Person 1 talks to 2 and to 3; with only person1 as the group, person2 has several values.',
      diagnose: 'The message names from_id or to_id inside GREATEST.',
      fix: 'Group by both expressions.',
      prevent: 'Group by every part of the pair.',
    },
    {
      name: 'MIN and MAX in place of LEAST and GREATEST',
      sql: `select min(from_id) as person1, max(to_id) as person2,
       count(*) as call_count,
       sum(duration) as total_duration
from calls
group by from_id + to_id
order by person1, person2;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but pairs whose ids add up to the same number merge: 2 + 5 and 3 + 4 are both 7, so the two pairs become one row.',
      where: '`group by from_id + to_id` and the MIN/MAX columns.',
      why: 'MIN and MAX work across rows of a group; LEAST and GREATEST work across columns of one row. And a sum does not identify a pair: 1 + 2 = 3 but also 0 + 3.',
      diagnose: 'Check the result against the pairs you can see in the data: (2, 5) is missing and (3, 4) has one call too many.',
      fix: 'Group by least(…) and greatest(…).',
      prevent: 'Across columns of one row: LEAST/GREATEST. Across rows: MIN/MAX.',
    },
  ],
  experiments: [
    {
      name: 'The direction made visible',
      hypothesis: 'Grouping by from_id, to_id splits pairs that called both ways into two rows each.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select from_id, to_id, count(*) as call_count
from calls
group by from_id, to_id
order by from_id, to_id;`,
      why: 'Six groups appear instead of four: (1,2), (1,3), (2,1), (2,5), (3,4), (4,3).',
      conclusion: 'LEAST and GREATEST are what merge the directions.',
      changesResult: true,
    },
    {
      name: 'Person 3 calls person 1 back',
      hypothesis: 'A call from 3 to 1 joins the existing (1, 3) pair rather than creating a new one.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into calls (from_id, to_id, duration) values (3, 1, 5)'],
      why: 'The pair (1, 3) now has 2 calls and 25 seconds; no new row appears.',
      conclusion: 'Both directions map to the same group.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A phone company reports, for each pair of people who spoke, how many calls they had and for how long.',
    statement: 'For every pair of people who called each other in either direction, return person1 (the smaller id), person2 (the larger id), the number of calls and their total duration, sorted by person1 then person2.',
    objective: 'Turn an ordered pair into an unordered one with LEAST and GREATEST, and group by those expressions.',
    assumptions: ['from_id and to_id are never equal.', 'No column is NULL.'],
    intuition: 'Write every call smaller-id-first, then count and add up calls with the same written pair.',
    construction: ['Compute least(from_id, to_id) and greatest(from_id, to_id).', 'Group by both expressions.', 'COUNT and SUM per group.', 'Sort.'],
    processing: 'Logically: FROM calls → GROUP BY least(…), greatest(…) → SELECT the pair, COUNT(*), SUM(duration) → ORDER BY person1, person2.',
    complexity: 'One grouping pass, sorting or hashing the rows by the group key: about O(n log n).',
    mistakes: ['Grouping by from_id, to_id.', 'Confusing MIN/MAX with LEAST/GREATEST.', 'Grouping by only half of the pair.'],
    hints: ['Is a call from 2 to 1 between the same people as one from 1 to 2?', 'How can both be written the same way?', 'Can GROUP BY use an expression?'],
    edgeCases: ['Calls in both directions merge.', 'One-way calls keep their order.', 'No calls: empty result.'],
    practice: 'Return each person and the total seconds they spent on the phone, counting calls they made and received.',
  },
};
