import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select w.id
from weather w
join weather y on y.record_date = w.record_date - 1
where w.temperature > y.temperature
order by w.id;`;

export const warmerDays: SqlProblemDef = {
  id: 'warmer-days',
  title: 'Days warmer than the day before',
  catalogueIds: ['tuf4', 'lc197'],
  interpreted: true,
  area: 11,
  concepts: ['self-join on yesterday', 'date minus an integer', 'gaps in dates', 'why ids are not days'],
  tables: [
    {
      name: 'weather',
      meaning: 'One row per day a temperature was recorded at a weather station. Days can be missing, and ids are not in date order.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Identifies the record; says nothing about the date.' },
        { name: 'record_date', type: 'date', meaning: 'The day; at most one record per day.' },
        { name: 'temperature', type: 'integer', meaning: 'That day’s temperature in °C.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Four consecutive days; the 2nd and 4th are warmer than the day before.',
      rows: {
        weather: [
          [1, '2026-01-01', 10],
          [2, '2026-01-02', 25],
          [3, '2026-01-03', 20],
          [4, '2026-01-04', 30],
        ],
      },
    },
    {
      id: 'gaps-and-order',
      name: 'Missing days, shuffled ids',
      why: 'The 5th is warmer than the 3rd, but the 4th is missing, so the 5th has no “day before” and must not count; ids do not follow the dates.',
      rows: {
        weather: [
          [7, '2026-03-05', 18],
          [3, '2026-03-03', 10],
          [9, '2026-03-02', 12],
          [5, '2026-03-06', 21],
        ],
      },
    },
    {
      id: 'cooling',
      name: 'A cooling week',
      why: 'Every day is colder than the one before, so no day qualifies: an empty result.',
      rows: {
        weather: [
          [1, '2026-10-01', 15],
          [2, '2026-10-02', 12],
          [3, '2026-10-03', 9],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id'],
      rows: [[2], [4]],
    },
    'gaps-and-order': {
      columns: ['id'],
      rows: [[5]],
    },
    cooling: {
      columns: ['id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the id of each warmer day.',
      why: 'The question asks for the ids of the days that qualify.',
      how: 'w is the day being judged; its id is returned.',
      alternatives: 'Also return w.record_date and both temperatures to make the result self-explaining.',
      tradeoff: 'The id alone matches the question.',
      when: 'Reporting rows that pass a comparison with another row.',
    },
    {
      line: 2,
      what: 'Reads each day as “today”, under the alias w.',
      why: 'Every recorded day is a candidate.',
      how: 'All records are candidates; the join below finds each one’s yesterday.',
      alternatives: 'No other table: yesterday is a row of the same table.',
      tradeoff: 'A self-join compares rows of one table.',
      when: 'Comparing a row with an earlier or later row.',
    },
    {
      line: 3,
      what: 'Finds the record of the day before, under the alias y.',
      why: 'A day can be compared only with the day directly before it.',
      how: 'In PostgreSQL, a date minus an integer is a date that many days earlier: date \'2026-01-04\' - 1 is 2026-01-03. When that day was not recorded, there is no partner and the inner join drops the candidate — which is what “no day before” should mean.',
      alternatives: '`y.record_date + 1 = w.record_date` says the same; `w.record_date - interval \'1 day\'` gives a timestamp, which also compares correctly with a date.',
      tradeoff: 'date - 1 stays a date and is the shortest form; intervals are more general (months, hours).',
      when: 'Matching a row with the previous or next day.',
    },
    {
      line: 4,
      what: 'Keeps the days warmer than their yesterday.',
      why: 'That is exactly what the question asks.',
      how: 'Compared on each joined pair: 25 > 10 keeps 2026-01-02; 20 > 25 is FALSE for 2026-01-03.',
      alternatives: 'Put the comparison in ON: for an inner join the result is the same.',
      tradeoff: 'WHERE keeps the “which pairs” (ON) separate from the “which of them we want”.',
      when: 'Filtering pairs after they are formed.',
    },
    {
      line: 5,
      what: 'Sorts by id, for readability only, and ends the statement.',
      why: 'A predictable order makes the result easy to check by eye. The checker does not compare row order on this problem: the same ids in any order pass.',
      how: 'Sorted by id, not by date — ids are just labels.',
      alternatives: 'Sort by w.record_date for a chronological list.',
      tradeoff: 'The question’s answer is a set of ids, so either order is fine.',
      when: 'Any result that is a list of ids.',
    },
  ],
  alternatives: [
    {
      name: 'Comparing with the previous id',
      sql: `select w.id
from weather w
join weather y on y.id = w.id - 1
where w.temperature > y.temperature
order by w.id;`,
      verdict: 'differs',
      differsOn: ['gaps-and-order'],
      explanation: 'Assumes ids follow the dates. In “gaps-and-order” ids are shuffled, so the comparison is with the wrong day.',
      readability: 'Looks reasonable, relies on something the table does not promise.',
      performance: 'Same.',
      prefer: 'The reference: compare by date.',
    },
    {
      name: 'Yesterday plus one',
      sql: `select w.id
from weather w
join weather y on y.record_date + 1 = w.record_date
where w.temperature > y.temperature
order by w.id;`,
      verdict: 'equivalent',
      explanation: 'The same pairing, with the arithmetic on the other side.',
      readability: 'Equally clear.',
      performance: 'The reference puts the arithmetic on w, which leaves y.record_date bare for an index; this version the opposite.',
      prefer: 'Either at this size.',
    },
  ],
  debugging: [
    {
      name: 'Subtracting a date and text',
      sql: `select w.id
from weather w
join weather y on y.record_date = w.record_date - 'one day'
where w.temperature > y.temperature;`,
      errorPattern: 'invalid input syntax for type',
      what: 'PostgreSQL refuses the statement.',
      where: '`\'one day\'`.',
      why: 'A date minus a date is a valid subtraction, so PostgreSQL tries to read the quoted text as a date — and “one day” is not one.',
      diagnose: 'The message names the type it tried (date) and the text it could not read.',
      fix: 'Subtract the integer 1 (or `interval \'1 day\'`).',
      prevent: 'Date arithmetic takes numbers of days or intervals, not words.',
    },
    {
      name: 'Compared with the wrong day',
      sql: `select w.id
from weather w
join weather y on y.record_date = w.record_date + 1
where w.temperature > y.temperature
order by w.id;`,
      errorPattern: null,
      differsOn: ['sample', 'gaps-and-order', 'cooling'],
      what: 'No error; it finds days warmer than TOMORROW.',
      where: '`+ 1` instead of `- 1`.',
      why: 'w.record_date + 1 is the next day.',
      diagnose: 'Read one pair aloud: “today is the 2nd, y is the 3rd” is backwards.',
      fix: '`w.record_date - 1`.',
      prevent: 'Name the aliases after their meaning and check one pair.',
    },
  ],
  experiments: [
    {
      name: 'The pairs before the filter',
      hypothesis: 'The join pairs each day with its yesterday; days without a recorded yesterday get no pair.',
      caseId: 'gaps-and-order',
      before: REFERENCE,
      after: `select w.record_date as today, w.temperature as t_today, y.record_date as yesterday, y.temperature as t_yesterday
from weather w
join weather y on y.record_date = w.record_date - 1
order by w.record_date;`,
      why: 'Only two pairs exist: 3rd with 2nd, and 6th with 5th. The 2nd has no 1st and the 5th has no 4th.',
      conclusion: 'Missing days drop out of the comparison by themselves.',
      changesResult: true,
    },
    {
      name: 'Ids are not days',
      hypothesis: 'Pairing by id instead of by date picks different “yesterdays” when ids are shuffled.',
      caseId: 'gaps-and-order',
      before: REFERENCE,
      after: `select w.id
from weather w
join weather y on y.id = w.id - 1
where w.temperature > y.temperature
order by w.id;`,
      why: 'The ids here are 3, 5, 7 and 9, so no record has a “previous id” at all and the result is empty — while by date, 6 March (id 5) is warmer than 5 March.',
      conclusion: 'Only the date says which day came before.',
      changesResult: true,
    },
    {
      name: 'A cold snap on the 5th',
      hypothesis: 'A new record for 5 January at 5 °C is colder than the 4th, so the result does not change.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into weather (id, record_date, temperature) values (5, '2026-01-05', 5)"],
      why: 'The 5th is compared with the 4th (30 °C) and is not warmer.',
      conclusion: 'A new day only appears when it is warmer than its own yesterday.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A weather station logs one temperature per day, though some days are missing; a report needs every day that was warmer than the day before.',
    statement: 'Return the id of every record whose temperature is higher than the temperature recorded on the previous calendar day. A day with no record for the previous day does not qualify. The ids may come in any order.',
    objective: 'Join a table to itself on “the day before” using date arithmetic, and see why ids must not stand in for dates.',
    assumptions: ['At most one record per day.', 'Temperatures are never NULL.'],
    intuition: 'Pair each day with the record dated one day earlier, then keep the pairs where today is warmer.',
    construction: ['Self-join: y.record_date = w.record_date - 1.', 'WHERE w.temperature > y.temperature.', 'Select w.id.', 'Optionally sort by id for readability; any order is accepted.'],
    processing: 'Logically: FROM weather w JOIN weather y (yesterday, if recorded) → WHERE today warmer → SELECT w.id → ORDER BY w.id (for display only).',
    complexity: 'One lookup per day: O(n log n) with an index on record_date.',
    mistakes: ['Comparing with the previous id.', 'Adding instead of subtracting.', 'Treating a gap as “yesterday”.'],
    hints: ['What is date \'2026-01-04\' - 1?', 'Are ids in date order?', 'What should happen when yesterday is missing?'],
    edgeCases: ['A missing day breaks the chain.', 'Shuffled ids.', 'No warmer day: empty result.'],
    practice: 'Return the days that were warmer than BOTH of the two days before them.',
  },
};
