import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select question_id as survey_log
from survey_log
group by question_id
order by sum(case when action = 'answer' then 1 else 0 end)::numeric
         / nullif(sum(case when action = 'show' then 1 else 0 end), 0) desc nulls last,
         question_id
limit 1;`;

export const bestAnswerRateQuestion: SqlProblemDef = {
  id: 'best-answer-rate-question',
  title: 'Question with the highest answer rate',
  catalogueIds: ['lc578'],
  interpreted: false,
  area: 9,
  concepts: ['conditional counts with SUM(CASE …)', 'a rate as one count over another', 'decimal division instead of integer division', 'ORDER BY an expression with a tie-break and LIMIT 1'],
  tables: [
    {
      name: 'survey_log',
      meaning: 'Event log of an in-app customer survey. Each row is one thing that happened to one question for one user: it was shown, answered or skipped. Rows can repeat, and the table has no key.',
      columns: [
        { name: 'id', type: 'integer', meaning: 'The user the event belongs to.' },
        { name: 'action', type: 'text', meaning: "What happened: 'show', 'answer' or 'skip'." },
        { name: 'question_id', type: 'integer', meaning: 'The survey question involved.' },
        { name: 'answer_id', type: 'integer', nullable: true, meaning: 'The chosen answer for an answer event; NULL for show and skip events.' },
        { name: 'q_num', type: 'integer', meaning: 'Where the question sat in that user’s survey (1 = first question).' },
        { name: 'timestamp', type: 'integer', meaning: 'When the event happened, as a counter of seconds.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Question 410 was answered 2 of 3 times it was shown, 415 3 of 5 times and 402 never. 415 has the most answers, but 410 has the highest rate.',
      rows: {
        survey_log: [
          [31, 'show', 410, null, 1, 1001],
          [31, 'answer', 410, 8801, 1, 1004],
          [32, 'show', 410, null, 1, 1010],
          [32, 'skip', 410, null, 1, 1015],
          [33, 'show', 410, null, 1, 1020],
          [33, 'answer', 410, 8802, 1, 1026],
          [31, 'show', 415, null, 2, 1030],
          [31, 'answer', 415, 8810, 2, 1033],
          [34, 'show', 415, null, 1, 1040],
          [34, 'skip', 415, null, 1, 1044],
          [35, 'show', 415, null, 1, 1050],
          [35, 'answer', 415, 8811, 1, 1057],
          [36, 'show', 415, null, 1, 1060],
          [36, 'answer', 415, 8812, 1, 1062],
          [37, 'show', 415, null, 1, 1070],
          [37, 'skip', 415, null, 1, 1071],
          [34, 'show', 402, null, 2, 1080],
          [34, 'skip', 402, null, 2, 1083],
        ],
      },
    },
    {
      id: 'tied-rates',
      name: 'Two questions tie on rate',
      why: 'Question 512 is answered 1 of 2 times and 507 2 of 4 times (one show row is logged twice): both 0.5, so the smaller id, 507, wins; 503 is never answered.',
      rows: {
        survey_log: [
          [41, 'show', 512, null, 1, 2001],
          [41, 'answer', 512, 9101, 1, 2003],
          [42, 'show', 512, null, 1, 2010],
          [42, 'skip', 512, null, 1, 2012],
          [41, 'show', 507, null, 2, 2020],
          [41, 'answer', 507, 9102, 2, 2024],
          [43, 'show', 507, null, 1, 2030],
          [43, 'show', 507, null, 1, 2030],
          [43, 'skip', 507, null, 1, 2035],
          [44, 'show', 507, null, 1, 2040],
          [44, 'answer', 507, 9103, 1, 2041],
          [44, 'show', 503, null, 2, 2050],
          [44, 'skip', 503, null, 2, 2052],
        ],
      },
    },
    {
      id: 'no-events',
      name: 'Survey not launched',
      why: 'With no events logged there is no question to rank, so the answer is empty.',
      rows: { survey_log: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['survey_log'],
      rows: [[410]],
    },
    'tied-rates': {
      columns: ['survey_log'],
      rows: [[507]],
    },
    'no-events': {
      columns: ['survey_log'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the question id under the column name survey_log.',
      why: 'The question asks for the winning question’s id in a column called survey_log.',
      how: 'In the sample the single row returned is 410.',
      alternatives: 'Returning the rate as well would show why it won.',
      tradeoff: 'The extra column helps checking but is not part of the answer.',
      when: 'Reports that name one winning item.',
    },
    {
      line: 2,
      what: 'Reads every logged survey event.',
      why: 'Shows and answers both live in this one log.',
      how: 'Eighteen events in the sample, for questions 402, 410 and 415.',
      alternatives: 'Two separate counts joined together would read the table twice.',
      tradeoff: 'One pass with conditional sums is simpler and cheaper.',
      when: 'Event logs where several kinds of event share a table.',
    },
    {
      line: 3,
      what: 'Makes one group per question.',
      why: 'The answer rate is a property of a question, computed over all its events.',
      how: 'Question 415 collects its ten events (5 shows, 3 answers, 2 skips).',
      alternatives: 'Grouping by question and user would give per-user rates instead.',
      tradeoff: 'Grouping by question alone is exactly the level the rate is defined at.',
      when: 'Per-item rates over an event log.',
    },
    {
      line: 4,
      what: 'Counts the question’s answer events as a numeric value.',
      why: 'The rate’s numerator is the number of answer actions, and numeric keeps the fraction.',
      how: 'Question 410 has 2 answer events.',
      alternatives: "count(*) filter (where action = 'answer') counts the same rows.",
      tradeoff: 'The cast to numeric prevents integer division on the next line.',
      when: 'Any numerator of a rate built from conditional counts.',
    },
    {
      line: 5,
      what: 'Divides by the question’s show events and sorts the highest rate first, empty rates last.',
      why: 'The rate is answers over shows; nullif avoids dividing by zero, and nulls last keeps such a question from winning.',
      how: '410: 2 / 3 = 0.667, 415: 3 / 5 = 0.6, 402: 0 / 1 = 0, so 410 comes first.',
      alternatives: 'Comparing answers * other_shows across pairs avoids division but is clumsy.',
      tradeoff: 'NULLs sort first in DESC order in PostgreSQL, which is why NULLS LAST is spelled out.',
      when: 'Ranking by a ratio whose denominator could be zero.',
    },
    {
      line: 6,
      what: 'Breaks equal rates by the smaller question id.',
      why: 'The question says a tie goes to the smallest question_id.',
      how: 'In the tie case 507 and 512 both have 0.5, and 507 sorts first.',
      alternatives: 'min(question_id) over the tied questions gives the same result.',
      tradeoff: 'Without it, which tied question appears first is not defined.',
      when: 'Every top-1 query whose ranking value can tie.',
    },
    {
      line: 7,
      what: 'Keeps only the first question and ends the statement.',
      why: 'Exactly one question is wanted.',
      how: 'In the sample 415 and 402 are cut off, leaving 410.',
      alternatives: 'FETCH FIRST 1 ROW ONLY is the standard spelling.',
      tradeoff: 'Safe here because the tie-break makes the first row unique.',
      when: 'Picking the top row after a fully deterministic ORDER BY.',
    },
  ],
  alternatives: [
    {
      name: 'FILTER counts',
      sql: `select question_id as survey_log
from survey_log
group by question_id
order by count(*) filter (where action = 'answer')::numeric
         / nullif(count(*) filter (where action = 'show'), 0) desc nulls last,
         question_id
limit 1;`,
      verdict: 'equivalent',
      explanation: 'FILTER restricts each count to one kind of action, which is the same as summing a CASE of 1s and 0s.',
      readability: 'Reads closer to the definition: answers counted, shows counted.',
      performance: 'The same single grouping pass.',
      prefer: 'Either in PostgreSQL; SUM(CASE) also works in MySQL, FILTER does not.',
    },
    {
      name: 'Most answers instead of best rate',
      sql: `select question_id as survey_log
from survey_log
group by question_id
order by sum(case when action = 'answer' then 1 else 0 end) desc, question_id
limit 1;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'It ignores how often a question was shown, so a question shown more often wins with a lower rate (415 with 3 of 5 beats 410 with 2 of 3).',
      readability: 'Simpler, and tempting when a question is answered a lot.',
      performance: 'The same.',
      prefer: 'The reference: the rate divides by shows.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select question_id as survey_log
from survey_log
group by question_id
order by sum(case when action = 'answer' then 1 else 0 end)
         / nullif(sum(case when action = 'show' then 1 else 0 end), 0) desc nulls last,
         question_id
limit 1;`,
      errorPattern: null,
      differsOn: ['sample', 'tied-rates'],
      what: 'No error, but every rate below 1 becomes 0, so all questions tie and the smallest id wins.',
      where: 'Dividing one integer sum by another.',
      why: 'PostgreSQL drops the fraction when both sides are integers: 2 / 3 is 0.',
      diagnose: 'The sample returns 402, a question that was never answered.',
      fix: 'Cast one side to numeric before dividing.',
      prevent: 'Make one side numeric whenever you divide two counts.',
    },
    {
      name: 'MySQL IF()',
      sql: `select question_id as survey_log
from survey_log
group by question_id
order by sum(if(action = 'answer', 1, 0)) / sum(if(action = 'show', 1, 0)) desc, question_id
limit 1;`,
      errorPattern: 'function if\\(boolean, integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(action = …, 1, 0)`.',
      why: 'IF() is a MySQL function; PostgreSQL uses the standard CASE expression.',
      diagnose: 'A “function if(boolean, integer, integer) does not exist” error.',
      fix: "Write `case when action = 'answer' then 1 else 0 end`.",
      prevent: 'Use CASE for conditional values; it works in every SQL database.',
    },
    {
      name: 'Ties to the largest id',
      sql: `select question_id as survey_log
from survey_log
group by question_id
order by sum(case when action = 'answer' then 1 else 0 end)::numeric
         / nullif(sum(case when action = 'show' then 1 else 0 end), 0) desc nulls last,
         question_id desc
limit 1;`,
      errorPattern: null,
      differsOn: ['tied-rates'],
      what: 'No error, and the sample is right, but a tie goes to the larger question id.',
      where: '`question_id desc` in the tie-break.',
      why: 'The tie-break must be ascending to pick the smallest id.',
      diagnose: 'The tie case returns 512 instead of 507.',
      fix: 'Sort the tie-break ascending.',
      prevent: 'Build a test case with a tie whenever the statement mentions one.',
    },
  ],
  experiments: [
    {
      name: 'Two more users answer question 415',
      hypothesis: 'Two more shown-and-answered events lift 415 from 3/5 to 5/7, above 410’s 2/3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into survey_log (id, action, question_id, answer_id, q_num, timestamp) values (38, 'show', 415, null, 1, 1090), (38, 'answer', 415, 8813, 1, 1092), (39, 'show', 415, null, 1, 1095), (39, 'answer', 415, 8814, 1, 1099)",
      ],
      changesResult: true,
      why: '5 / 7 is about 0.714, more than 0.667, so 415 now sorts first.',
      conclusion: 'The winner depends on both counts; more answers help only if they raise the ratio.',
    },
    {
      name: 'Drop NULLS LAST',
      hypothesis: 'On the sample nothing changes, because every question was shown at least once.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select question_id as survey_log
from survey_log
group by question_id
order by sum(case when action = 'answer' then 1 else 0 end)::numeric
         / nullif(sum(case when action = 'show' then 1 else 0 end), 0) desc,
         question_id
limit 1;`,
      changesResult: false,
      why: 'No rate is NULL in the sample, so where NULLs sort does not matter.',
      conclusion: 'NULLS LAST is a guard for a question with answers logged but no show; it only acts when a rate is NULL.',
    },
  ],
  teaching: {
    scenario: 'A shopping app runs a short in-app survey and logs every time a question is shown, answered or skipped. The research team wants the question people are most willing to answer.',
    statement: 'A question’s answer rate is its number of answer actions divided by its number of show actions. Return the question_id with the highest answer rate, in a column named survey_log; when several questions share the highest rate, return the smallest question_id.',
    objective: 'Compute a rate from two conditional counts in one GROUP BY and rank by it with a tie-break.',
    assumptions: ['Duplicate rows are counted as they appear.', 'A question with no show events has no rate and cannot win.', 'With no events at all the answer is empty.'],
    intuition: 'For each question, count answers and shows, divide, and pick the biggest ratio, breaking ties by the smaller question id.',
    construction: ['Group survey_log by question_id.', 'Count answer events and show events with SUM(CASE …).', 'Divide as numeric, guarding against zero shows.', 'Order by the rate descending, then question_id ascending, and keep one row.'],
    processing: 'FROM survey_log → GROUP BY question_id → SUM(CASE) twice per group → ORDER BY ratio DESC NULLS LAST, question_id → LIMIT 1 → SELECT.',
    complexity: 'One grouping pass over the log and a sort of the questions: about O(n + q log q).',
    mistakes: ['Dividing integers and getting 0 for every rate.', 'Ranking by answer count instead of rate.', 'Forgetting the tie-break or sorting it the wrong way.'],
    hints: ['What is 2 / 3 in PostgreSQL?', 'Which question has the most answers in the sample, and is it the winner?', 'Which way must the tie-break sort?'],
    edgeCases: ['Two questions with equal rates.', 'Duplicate log rows.', 'A question never answered: rate 0.', 'No events: empty.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (5/2 = 2); MySQL returns a decimal. Multiply by 1.0 or cast before dividing.', 'MySQL LIMIT a, b becomes LIMIT b OFFSET a in PostgreSQL.', 'MySQL ENUM columns become text with a CHECK constraint (or a PostgreSQL enum type).', 'MySQL IF(cond, a, b) is written CASE WHEN cond THEN a ELSE b END.'],
    practice: 'Return every question with its answer rate rounded to two decimals, highest first.',
  },
};
