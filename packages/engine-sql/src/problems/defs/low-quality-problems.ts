import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select problem_id
from problems
where likes::numeric / (likes + dislikes) < 0.6
order by problem_id;`;

export const lowQualityProblems: SqlProblemDef = {
  id: 'low-quality-problems',
  title: 'Practice problems with a low like ratio',
  catalogueIds: ['lc2026'],
  interpreted: false,
  area: 9,
  concepts: ['a ratio compared with a threshold', 'casting before dividing integers', 'strict versus inclusive comparison', 'ORDER BY on the key'],
  tables: [
    {
      name: 'problems',
      meaning: 'Practice problems on a coding-club website, with the votes readers gave each one.',
      columns: [
        { name: 'problem_id', type: 'integer', primaryKey: true, meaning: 'Number of the practice problem.' },
        { name: 'likes', type: 'integer', meaning: 'How many readers gave the problem a thumbs-up.' },
        { name: 'dislikes', type: 'integer', meaning: 'How many readers gave the problem a thumbs-down.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Problems 2, 3, 5 and 6 sit below 60% liked (43.5%, 59.8%, 18.2% and 59.99%); problems 1 and 4 are comfortably above.',
      rows: {
        problems: [
          [1, 812, 133],
          [2, 47, 61],
          [3, 150, 101],
          [4, 390, 160],
          [5, 2, 9],
          [6, 1204, 803],
        ],
      },
    },
    {
      id: 'exactly-sixty',
      name: 'Exactly 60%, zero likes, zero dislikes',
      why: 'Problems 10 and 11 are exactly 60% liked and are NOT low quality because the rule is strictly below; 12 is 59.9%; 13 has no likes at all; 14 has no dislikes.',
      rows: {
        problems: [
          [10, 3, 2],
          [11, 30, 20],
          [12, 599, 401],
          [13, 0, 5],
          [14, 7, 0],
        ],
      },
    },
    {
      id: 'all-well-liked',
      name: 'Every problem is liked enough',
      why: 'Every problem is at or above 60% liked (23 sits exactly on 60%), so no problem is low quality and the answer is empty.',
      rows: {
        problems: [
          [21, 90, 10],
          [22, 61, 39],
          [23, 6, 4],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['problem_id'],
      rows: [[2], [3], [5], [6]],
    },
    'exactly-sixty': {
      columns: ['problem_id'],
      rows: [[12], [13]],
    },
    'all-well-liked': {
      columns: ['problem_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns only the number of each low-quality problem.',
      why: 'The question asks for the ids of the problems that fail the like-ratio rule, nothing else.',
      how: 'In the sample this column ends up holding 2, 3, 5 and 6, the four problems under the 60% line.',
      alternatives: 'Adding the ratio itself as a second column helps checking, but the answer must have one column.',
      tradeoff: 'Showing only the id keeps the output exactly as asked; extra columns would fail the comparison.',
      when: 'Whenever the output is a list of keys that pass or fail some rule.',
    },
    {
      line: 2,
      what: 'Reads every row of the problems table, one row per practice problem.',
      why: 'Each problem carries its own likes and dislikes, so no other table is needed.',
      how: 'The sample has six problems, numbered 1 to 6, each with its two vote counts.',
      alternatives: 'There is no other source of votes here, so the single table is the only choice.',
      tradeoff: 'One table and a row-by-row filter is the cheapest plan: a single scan.',
      when: 'Filtering a table on values stored in the same row.',
    },
    {
      line: 3,
      what: 'Keeps a problem when likes divided by all votes is strictly below 0.6.',
      why: 'Casting likes to numeric keeps the fraction; integer division would turn every ratio below 1 into 0.',
      how: 'Problem 3: 150 / 251 = 0.598, kept. Problem 4: 390 / 550 = 0.709, dropped. Problem 11 in the edge case is exactly 0.6 and is dropped.',
      alternatives: 'likes * 100 < 60 * (likes + dislikes) avoids division altogether and stays in whole numbers.',
      tradeoff: 'The division reads like the rule; the multiplication form never divides by zero if a problem had no votes.',
      when: 'Comparing a ratio of two integer counts against a percentage threshold.',
    },
    {
      line: 4,
      what: 'Sorts the surviving problems by their number and ends the statement.',
      why: 'The question asks for the ids in ascending order, so the order is part of the answer.',
      how: 'The sample survivors 2, 3, 5 and 6 come out in that order.',
      alternatives: 'Sorting by the ratio would show the worst problem first, which is a different report.',
      tradeoff: 'Sorting a handful of ids costs almost nothing and makes the result deterministic.',
      when: 'Any time the expected output is listed in key order.',
    },
  ],
  alternatives: [
    {
      name: 'Whole-number cross multiplication',
      sql: `select problem_id
from problems
where likes * 100 < 60 * (likes + dislikes)
order by problem_id;`,
      verdict: 'equivalent',
      explanation: 'Multiplying both sides of likes / total < 60 / 100 by 100 * total (a positive number) gives the same test without any division.',
      readability: 'Slightly less direct than the ratio, but each side is a plain integer.',
      performance: 'The same single scan; integer arithmetic is marginally cheaper than numeric.',
      prefer: 'This when a problem might have no votes at all, because it cannot divide by zero.',
    },
    {
      name: 'At or below 60%',
      sql: `select problem_id
from problems
where likes::numeric / (likes + dislikes) <= 0.6
order by problem_id;`,
      verdict: 'differs',
      differsOn: ['exactly-sixty', 'all-well-liked'],
      explanation: 'Problems exactly on 60% (10, 11 and 23) are wrongly listed as low quality, because the rule is strictly below.',
      readability: 'Identical apart from one character, which is exactly why it is easy to get wrong.',
      performance: 'The same.',
      prefer: 'The reference: the rule says strictly below 60%.',
    },
  ],
  debugging: [
    {
      name: 'Integer division',
      sql: `select problem_id
from problems
where likes / (likes + dislikes) < 0.6
order by problem_id;`,
      errorPattern: null,
      differsOn: ['sample', 'exactly-sixty', 'all-well-liked'],
      what: 'No error, but nearly every problem is listed, including well-liked ones such as problem 1.',
      where: '`likes / (likes + dislikes)` divides two integers.',
      why: 'PostgreSQL integer division drops the fraction: 812 / 945 is 0, and 0 < 0.6 is true. Only problems with no dislikes give 1.',
      diagnose: 'Select the ratio as a column and see that it is only ever 0 or 1.',
      fix: 'Cast one side to numeric (likes::numeric) or multiply out the comparison.',
      prevent: 'Whenever you divide two integer columns in PostgreSQL, make one of them numeric first.',
    },
    {
      name: 'Percent sign written as in a spreadsheet',
      sql: `select problem_id
from problems
where likes::numeric / (likes + dislikes) < 60%
order by problem_id;`,
      errorPattern: 'syntax error at or near',
      what: 'PostgreSQL refuses the statement with a syntax error.',
      where: '`< 60%`: the percent sign is the modulo operator and needs a right-hand number.',
      why: 'SQL has no percentage literal; % means remainder, so the expression is incomplete.',
      diagnose: 'The error points at or near the token after the percent sign.',
      fix: 'Write the threshold as a fraction, 0.6, or multiply the ratio by 100 and compare with 60.',
      prevent: 'Turn percentages into fractions before writing them into a query.',
    },
  ],
  experiments: [
    {
      name: 'Problem 3 gets two more likes',
      hypothesis: 'Two extra likes lift problem 3 from 59.8% to 60.2%, so it leaves the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update problems set likes = 152 where problem_id = 3'],
      changesResult: true,
      why: '152 / 253 = 0.6008, which is no longer strictly below 0.6.',
      conclusion: 'Problems near the threshold move in and out with a single vote, so the strict comparison matters.',
    },
    {
      name: 'Cast the other side instead',
      hypothesis: 'Casting the denominator instead of the numerator gives the same answer, because one numeric operand is enough.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select problem_id
from problems
where likes / (likes + dislikes)::numeric < 0.6
order by problem_id;`,
      changesResult: false,
      why: 'Integer divided by numeric is computed as numeric, so the fraction survives either way.',
      conclusion: 'What matters is that at least one operand of the division is not an integer.',
    },
  ],
  teaching: {
    scenario: 'A coding-club website lets readers vote on its practice problems. The editors want the problems readers dislike most often so they can rewrite them.',
    statement: 'A problem is low quality when its likes divided by its total votes (likes plus dislikes) is strictly below 60%. Return problem_id for every low-quality problem, sorted by problem_id ascending.',
    objective: 'Compare a ratio of two integer columns with a percentage, keeping the fraction and the strict inequality right.',
    assumptions: ['Every problem has at least one vote, so likes + dislikes is never 0.', 'Exactly 60% liked is not low quality, because the rule says strictly below.'],
    intuition: 'Work out the share of votes that are likes for each problem, then keep the ones whose share is under 0.6.',
    construction: ['Read the problems table.', 'Compute likes as a share of likes + dislikes, with numeric division.', 'Keep shares strictly below 0.6.', 'Sort the ids ascending.'],
    processing: 'FROM problems → WHERE ratio < 0.6 (evaluated row by row) → SELECT problem_id → ORDER BY problem_id.',
    complexity: 'One scan of the table plus a sort of the survivors: O(n log n) at worst, O(n) for the filter.',
    mistakes: ['Dividing two integers, which makes every ratio 0 or 1.', 'Using <= and listing problems that are exactly 60% liked.', 'Writing 60% as if SQL understood percentages.'],
    hints: ['What is 150 / 251 in PostgreSQL integer arithmetic?', 'Is a problem with exactly 60% likes below 60%?', 'Can you avoid the division by multiplying both sides?'],
    edgeCases: ['Exactly 60% liked: not low quality.', 'No likes at all: 0%, low quality.', 'No dislikes: 100%, fine.', 'Every problem well liked: empty result.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (150 / 251 = 0); MySQL returns a decimal. Cast one side to numeric or multiply by 1.0 before dividing.', 'The % sign is the modulo operator in both databases, never a percentage.'],
    practice: 'Also return each low-quality problem’s like percentage rounded to one decimal place, ordered from worst to best.',
  },
};
