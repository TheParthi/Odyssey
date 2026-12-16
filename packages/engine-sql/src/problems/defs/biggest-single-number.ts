import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select max(a.num) as num
from my_numbers a
left join my_numbers b on b.num = a.num and b.id <> a.id
where b.id is null;`;

export const biggestSingleNumber: SqlProblemDef = {
  id: 'biggest-single-number',
  title: 'Biggest number that appears only once',
  catalogueIds: ['lc619'],
  interpreted: true,
  area: 11,
  concepts: ['anti-join to find unique values', 'MAX over a filtered set', 'NULL when nothing qualifies', 'why GROUP BY … LIMIT 1 returns no row'],
  tables: [
    {
      name: 'my_numbers',
      meaning: 'A list of numbers that may repeat. Each row has its own id so two equal numbers can be told apart.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Identifies the row.' },
        { name: 'num', type: 'integer', meaning: 'The number.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: '8 is the biggest number but appears twice; the biggest that appears once is 6.',
      rows: {
        my_numbers: [
          [1, 8],
          [2, 8],
          [3, 3],
          [4, 3],
          [5, 1],
          [6, 4],
          [7, 5],
          [8, 6],
        ],
      },
    },
    {
      id: 'all-single',
      name: 'Nothing repeats',
      why: 'Every number appears once, so the answer is simply the biggest number: 9.',
      rows: {
        my_numbers: [
          [1, 2],
          [2, 9],
          [3, 4],
        ],
      },
    },
    {
      id: 'all-repeat',
      name: 'Everything repeats',
      why: 'No number appears exactly once, so there is no answer: one row holding NULL.',
      rows: {
        my_numbers: [
          [1, 8],
          [2, 8],
          [3, 7],
          [4, 7],
        ],
      },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['num'],
      rows: [[6]],
    },
    'all-single': {
      columns: ['num'],
      rows: [[9]],
    },
    'all-repeat': {
      columns: ['num'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the largest of the numbers that survive the filter, or NULL if none does.',
      why: 'The question asks for the biggest single number, and for NULL when there is none.',
      how: 'MAX without GROUP BY makes the whole filtered set one group. If the set is empty, MAX returns NULL and there is still exactly one row.',
      alternatives: '`group by num having count(*) = 1 order by num desc limit 1` finds the same number but returns NO row when none exists.',
      tradeoff: 'An aggregate without GROUP BY always returns one row; that is what makes the NULL answer possible.',
      when: 'A single summary value that must exist even when nothing qualifies.',
    },
    {
      line: 2,
      what: 'Reads every number as a candidate, under the alias a.',
      why: 'Any number could be the answer.',
      how: 'All eight sample rows are candidates.',
      alternatives: 'There is no other table: the comparison is between rows of this one.',
      tradeoff: 'A self-join compares rows of one table with each other.',
      when: 'Comparing each row with its peers.',
    },
    {
      line: 3,
      what: 'Looks for ANOTHER row holding the same number.',
      why: 'A number appears once exactly when no other row has it.',
      how: '`b.id <> a.id` stops a row from matching itself. Row 1 (8) finds row 2 (8); row 8 (6) finds nothing, so the LEFT JOIN keeps it with b all NULL.',
      alternatives: 'Counting with GROUP BY num gives each number’s count, but then MAX needs a second step (a subquery).',
      tradeoff: 'The anti-join does it in one query block, using only joins.',
      when: 'Finding values with no duplicate.',
    },
    {
      line: 4,
      what: 'Keeps only numbers no other row shares.',
      why: 'b.id is NULL only on the padded row added when no duplicate was found.',
      how: 'In the sample 1, 4, 5 and 6 survive; MAX of them is 6. When every number repeats, nothing survives and MAX gives NULL.',
      alternatives: '`where b.num is null` is the same here, since num is NOT NULL in real rows.',
      tradeoff: 'Test the key after a LEFT JOIN: it is never NULL in a matched row.',
      when: 'Every anti-join: LEFT JOIN, then IS NULL on the key.',
    },
  ],
  alternatives: [
    {
      name: 'GROUP BY, HAVING, LIMIT',
      sql: `select num
from my_numbers
group by num
having count(*) = 1
order by num desc
limit 1;`,
      verdict: 'differs',
      differsOn: ['all-repeat'],
      explanation: 'Finds 6 and 9 correctly, but when no number is single it returns no row at all instead of a row with NULL.',
      readability: 'Reads naturally: single numbers, biggest first, take one.',
      performance: 'One grouping pass, cheaper than the self-join on large lists.',
      prefer: 'This when “no row” is an acceptable answer; the reference when the question demands NULL.',
    },
    {
      name: 'Without the self-exclusion',
      sql: `select max(a.num) as num
from my_numbers a
left join my_numbers b on b.num = a.num
where b.id is null;`,
      verdict: 'differs',
      differsOn: ['sample', 'all-single'],
      explanation: 'Every row matches itself, so nothing is ever left unmatched and the answer is always NULL.',
      readability: 'One condition shorter.',
      performance: 'Same.',
      prefer: 'The reference: a self-join comparing equal values must exclude the row itself.',
    },
  ],
  debugging: [
    {
      name: 'Ambiguous column',
      sql: `select max(num) as num
from my_numbers a
left join my_numbers b on b.num = a.num and b.id <> a.id
where b.id is null;`,
      errorPattern: 'column reference "num" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: '`max(num)`.',
      why: 'Both copies of the table have num.',
      diagnose: 'The message names num; qualify it.',
      fix: '`max(a.num)`.',
      prevent: 'In a self-join, qualify every column.',
    },
    {
      name: 'MAX of everything',
      sql: `select max(num) as num
from my_numbers;`,
      errorPattern: null,
      differsOn: ['sample', 'all-repeat'],
      what: 'No error; returns 8 though 8 appears twice.',
      where: 'The missing filter.',
      why: 'MAX looks at every number, repeated or not.',
      diagnose: 'Check whether the returned number appears more than once.',
      fix: 'Filter to single numbers first.',
      prevent: 'Apply the condition before the aggregate.',
    },
  ],
  experiments: [
    {
      name: 'The single numbers',
      hypothesis: 'Without MAX, the anti-join lists exactly the numbers that appear once.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select a.num
from my_numbers a
left join my_numbers b on b.num = a.num and b.id <> a.id
where b.id is null
order by a.num;`,
      why: '1, 4, 5 and 6.',
      conclusion: 'MAX then picks 6.',
      changesResult: true,
    },
    {
      name: 'A second 6',
      hypothesis: 'Adding another 6 makes 5 the biggest single number.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into my_numbers (id, num) values (9, 6)'],
      why: '6 now repeats; 5 is the largest left.',
      conclusion: 'One new row can remove a value from the single set.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A list of numbers may contain repeats; the task is to find the biggest number that is not repeated.',
    statement: 'Return the largest number that appears exactly once in my_numbers, as num. If no number appears exactly once, return a single row with NULL.',
    objective: 'Find values without duplicates using an anti-join, then aggregate them so the answer is NULL when none exists.',
    assumptions: ['id identifies each row.', 'num is never NULL.'],
    intuition: 'A number is single if no other row has it; take the biggest single number.',
    construction: ['Self LEFT JOIN on equal num and different id.', 'Keep rows with no match.', 'Take MAX.', 'No GROUP BY, so always one row.'],
    processing: 'Logically: FROM my_numbers a → LEFT JOIN other rows with the same num → WHERE no match → one group → SELECT MAX(a.num).',
    complexity: 'The self-join compares rows with equal numbers: O(n) to O(n²) depending on how many repeats there are.',
    mistakes: ['Forgetting b.id <> a.id.', 'MAX over all numbers.', 'Returning no row instead of NULL.'],
    hints: ['Does a row match itself on num?', 'How do you keep rows with no partner?', 'What does MAX return over no rows?'],
    edgeCases: ['The biggest number repeats.', 'Nothing repeats.', 'Everything repeats: NULL.'],
    practice: 'Return the smallest number that appears more than once.',
  },
};
