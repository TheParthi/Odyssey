import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select round(avg(n.num), 1) as median
from numbers n
where (select sum(m.frequency) from numbers m where m.num <= n.num)
      >= (select sum(t.frequency) from numbers t) / 2.0
  and (select coalesce(sum(m.frequency), 0) from numbers m where m.num < n.num)
      <= (select sum(t.frequency) from numbers t) / 2.0;`;

export const medianFromFrequencies: SqlProblemDef = {
  id: 'median-from-frequencies',
  title: 'Median from a frequency table',
  catalogueIds: ['lc571'],
  interpreted: false,
  area: 14,
  concepts: ['median of a list stored as value + count', 'cumulative counts before and up to a value', 'averaging the one or two middle values', 'aggregate without GROUP BY returns one row', 'ROUND on numeric'],
  tables: [
    {
      name: 'numbers',
      meaning: 'A tally of a class quiz: each row is one possible score and how many students got exactly that score.',
      columns: [
        { name: 'num', type: 'integer', primaryKey: true, meaning: 'A quiz score; each score appears once in the table.' },
        { name: 'frequency', type: 'integer', meaning: 'How many students got that score; at least 1.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Eleven students: scores 4 (×3), 5 (×2), 6 (×3), 7, 9 and 11. The 6th score in order is a 6, and 5 students sit exactly below it.',
      rows: {
        numbers: [
          [4, 3],
          [5, 2],
          [6, 3],
          [7, 1],
          [9, 1],
          [11, 1],
        ],
      },
    },
    {
      id: 'even-halves',
      name: 'Even count, median between two scores',
      why: 'Six students: 3, 3, 12, 15, 15, 20. The two middle scores are 12 and 15, so the median is 13.5, and 12 ends exactly at the halfway count of 3.',
      rows: {
        numbers: [
          [3, 2],
          [12, 1],
          [15, 2],
          [20, 1],
        ],
      },
    },
    {
      id: 'one-score',
      name: 'Everyone got the same score',
      why: 'Seven students all scored 8, so the single row in the tally is the median, shown as 8.0.',
      rows: { numbers: [[8, 7]] },
    },
    {
      id: 'no-scores',
      name: 'Empty tally',
      why: 'With no scores there is no median; the aggregate still returns one row, holding NULL.',
      rows: { numbers: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['median'],
      rows: [['6.0']],
    },
    'even-halves': {
      columns: ['median'],
      rows: [['13.5']],
    },
    'one-score': {
      columns: ['median'],
      rows: [['8.0']],
    },
    'no-scores': {
      columns: ['median'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Averages the middle score or scores and rounds to one decimal.',
      why: 'For an odd count one score is in the middle; for an even count two are, and the median is their average.',
      how: 'In the sample only 6 qualifies, so avg is 6 and the answer is 6.0; in the even case 12 and 15 give 13.5.',
      alternatives: 'percentile_cont(0.5) over the expanded list gives the same value.',
      tradeoff: 'avg of an integer is numeric in PostgreSQL, so round(…, 1) works without a cast.',
      when: 'Combining one or two middle values into a single median.',
    },
    {
      line: 2,
      what: 'Reads every distinct score in the tally, calling it n.',
      why: 'Each score is tested on whether the middle of the expanded list falls on it.',
      how: 'The six sample scores 4, 5, 6, 7, 9 and 11 are tested one at a time.',
      alternatives: 'Expanding the tally with generate_series would read one row per student instead.',
      tradeoff: 'Working on the tally stays small even when frequencies are huge.',
      when: 'Statistics over data stored as value-and-count.',
    },
    {
      line: 3,
      what: 'Counts students who scored at most this score.',
      why: 'A score can be the median only if the list has reached the halfway point by the end of it.',
      how: 'For 6 this is 3 + 2 + 3 = 8 students.',
      alternatives: 'sum(frequency) over (order by num) gives the same running count.',
      tradeoff: 'A correlated subquery per score; the window does it in one pass.',
      when: 'Running totals when windows are not used.',
    },
    {
      line: 4,
      what: 'Requires that running count to reach at least half the students.',
      why: 'If fewer than half are at or below the score, the middle lies further up.',
      how: 'Half of 11 is 5.5; score 5 reaches only 5, score 6 reaches 8, so 6 passes.',
      alternatives: 'Comparing 2 * running count >= total avoids the decimal.',
      tradeoff: '2.0 keeps the half exact: integer 11 / 2 would be 5 and let score 5 in.',
      when: 'Any “has reached half” test on counts.',
    },
    {
      line: 5,
      what: 'Counts students who scored strictly below this score, 0 when there are none.',
      why: 'A score can be the median only if no more than half the list lies before it.',
      how: 'For 6 this is 3 + 2 = 5 students; for 4 it is 0 thanks to coalesce.',
      alternatives: 'The running count minus the score’s own frequency gives the same number.',
      tradeoff: 'sum over no rows is NULL, so coalesce is needed for the lowest score.',
      when: 'Counting what lies strictly before a value.',
    },
    {
      line: 6,
      what: 'Requires that count to be at most half the students.',
      why: 'If more than half lie below, the middle was passed before this score.',
      how: 'Before 6 there are 5 <= 5.5 students, so 6 passes; before 7 there are 8, so 7 fails.',
      alternatives: 'Writing 2 * before <= total keeps everything in integers.',
      tradeoff: 'Using <= here and >= above is what lets two scores pass for an even count.',
      when: 'Choosing the middle of a list from cumulative counts.',
    },
  ],
  alternatives: [
    {
      name: 'Running totals with windows',
      sql: `select round(avg(num), 1) as median
from (
  select num,
         sum(frequency) over (order by num) as upto,
         sum(frequency) over (order by num) - frequency as before,
         sum(frequency) over () as total
  from numbers
) t
where upto >= total / 2.0 and before <= total / 2.0;`,
      verdict: 'equivalent',
      explanation: 'The windows compute the running count, the count before, and the total in one pass; the same two conditions pick the middle scores.',
      readability: 'Names the three counts, which makes the rule easy to read.',
      performance: 'One sort instead of three subqueries per score.',
      prefer: 'This in practice; the subquery form to see each count on its own.',
    },
    {
      name: 'Expand the tally and use percentile_cont',
      sql: `select round(percentile_cont(0.5) within group (order by n.num)::numeric, 1) as median
from numbers n
cross join generate_series(1, n.frequency) as g;`,
      verdict: 'equivalent',
      explanation: 'generate_series repeats each score frequency times, and percentile_cont takes the median of that expanded list.',
      readability: 'The most direct statement of “median of the expanded list”.',
      performance: 'Builds one row per student, which is costly when frequencies are large.',
      prefer: 'For small tallies; the cumulative form scales with the number of distinct scores.',
    },
    {
      name: 'Median of the distinct scores',
      sql: `select round(percentile_cont(0.5) within group (order by num)::numeric, 1) as median
from numbers;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'It ignores the frequencies and takes the middle of the six distinct scores (6.5), not of the eleven students (6.0). It agrees elsewhere only by coincidence.',
      readability: 'Short and plausible-looking.',
      performance: 'Cheap, but answers a different question.',
      prefer: 'The reference: every student counts, not every score.',
    },
  ],
  debugging: [
    {
      name: 'Integer half',
      sql: `select round(avg(n.num), 1) as median
from numbers n
where (select sum(m.frequency) from numbers m where m.num <= n.num)
      >= (select sum(t.frequency) from numbers t) / 2
  and (select coalesce(sum(m.frequency), 0) from numbers m where m.num < n.num)
      <= (select sum(t.frequency) from numbers t) / 2;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but with an odd number of students the answer can be the average of two scores.',
      where: 'Dividing the total by the integer 2.',
      why: '11 / 2 is 5 in PostgreSQL, so score 5 (whose running count is exactly 5) wrongly passes the first test.',
      diagnose: 'The sample returns 5.5 instead of 6.0.',
      fix: 'Divide by 2.0.',
      prevent: 'Whenever a count is halved, check an odd total by hand.',
    },
    {
      name: 'Rounding a float',
      sql: `select round(avg(n.num)::float, 1) as median
from numbers n;`,
      errorPattern: 'function round\\(double precision, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`round(… ::float, 1)`.',
      why: 'PostgreSQL only has a two-argument ROUND for numeric; MySQL accepts any number type.',
      diagnose: 'A “function round(double precision, integer) does not exist” error.',
      fix: 'Round a numeric value: avg of an integer already is one, or cast with ::numeric.',
      prevent: 'Keep decimals as numeric when they will be rounded.',
    },
  ],
  experiments: [
    {
      name: 'One more student scores 11',
      hypothesis: 'Adding a score at the top barely moves the median: it stays 6.0.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update numbers set frequency = 2 where num = 11'],
      changesResult: false,
      why: 'Twelve students now: the 6th and 7th scores are both 6, so their average is still 6.0.',
      conclusion: 'The median moves only when the middle positions land on different scores.',
    },
    {
      name: 'Three more students score 4',
      hypothesis: 'Adding low scores pulls the middle down to 5.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update numbers set frequency = 6 where num = 4'],
      changesResult: true,
      why: 'Fourteen students: 4 runs to position 6 and 5 covers positions 7 and 8, which are the middle pair.',
      conclusion: 'Frequencies, not the distinct scores, decide where the middle falls.',
    },
  ],
  teaching: {
    scenario: 'A teacher keeps a quiz tally instead of a list of students: each score with how many students got it. She wants the median score of the class.',
    statement: 'The numbers table stores each distinct num with its frequency. Treat it as the list where each num appears frequency times and return that list’s median, rounded to one decimal, in a column named median.',
    objective: 'Find the median of an expanded list using cumulative counts, without expanding it.',
    assumptions: ['Every frequency is at least 1.', 'An empty table has no median, so the single result row holds NULL.'],
    intuition: 'Walk up the scores adding frequencies. The median score is the one where the running count first reaches half the class while the count before it has not passed half; for an even class two scores can qualify, and the median is their average.',
    construction: ['Compute the total number of students.', 'For each score, count students up to and including it, and strictly before it.', 'Keep scores with up-to >= total / 2.0 and before <= total / 2.0.', 'Average the kept scores and round to one decimal.'],
    processing: 'FROM numbers n → WHERE (running count >= half) AND (count before <= half), each a correlated subquery → AVG over the kept rows → ROUND → SELECT.',
    complexity: 'O(d²) for d distinct scores with the subqueries; O(d log d) with windows; expanding the list costs O(total students).',
    mistakes: ['Halving the total with integer division.', 'Taking the median of the distinct scores and ignoring frequency.', 'Calling ROUND on a float value.'],
    hints: ['How many students are below score 6 in the sample, and how many up to it?', 'Why can two scores pass when the class is even?', 'What is 11 / 2 in PostgreSQL?'],
    edgeCases: ['An even class whose two middle scores differ: average with .5.', 'A single score: that score.', 'The halfway count ending exactly at a score.', 'An empty tally: one row with NULL.'],
    postgresNotes: ['PostgreSQL ROUND(x, n) needs a numeric argument: cast double precision (or an average of floats) to numeric first.', 'avg of an integer column is numeric in PostgreSQL, so it can be rounded directly.', 'PostgreSQL has percentile_cont(0.5) WITHIN GROUP (ORDER BY …) for a median; MySQL has no built-in median.'],
    practice: 'Also return the mode: the score with the highest frequency, breaking ties by the lower score.',
  },
};
