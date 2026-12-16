import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select s.score,
       (select count(distinct x.score) from scores x where x.score >= s.score) as rank
from scores s
order by s.score desc;`;

export const rankScores: SqlProblemDef = {
  id: 'rank-scores',
  title: 'Rank scores with no gaps',
  catalogueIds: ['lc178'],
  interpreted: false,
  area: 14,
  concepts: ['dense ranking', 'correlated subquery in SELECT', 'DENSE_RANK window function', 'exact decimals come back as text'],
  tables: [
    {
      name: 'scores',
      meaning: 'One row per entry in a school quiz league, with the entry’s score to two decimal places.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Entry number.' },
        { name: 'score', type: 'numeric(4,2)', meaning: 'The score, from 0.00 to 10.00.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Six entries with two ties: 8.75 twice and 6.10 twice. The ranks are 1, 2, 2, 3, 3, 4 — no number is skipped after a tie.',
      rows: {
        scores: [
          [1, '6.10'],
          [2, '9.20'],
          [3, '8.75'],
          [4, '5.00'],
          [5, '8.75'],
          [6, '6.10'],
        ],
      },
    },
    {
      id: 'all-equal',
      name: 'Everyone tied',
      why: 'All three entries scored 7.50, so all three share rank 1.',
      rows: {
        scores: [
          [1, '7.50'],
          [2, '7.50'],
          [3, '7.50'],
        ],
      },
    },
    {
      id: 'empty',
      name: 'No entries yet',
      why: 'Before the quiz, the table is empty, so there is nothing to rank and the answer is empty.',
      rows: { scores: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['score', 'rank'],
      rows: [['9.20', 1], ['8.75', 2], ['8.75', 2], ['6.10', 3], ['6.10', 3], ['5.00', 4]],
    },
    'all-equal': {
      columns: ['score', 'rank'],
      rows: [['7.50', 1], ['7.50', 1], ['7.50', 1]],
    },
    empty: {
      columns: ['score', 'rank'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each entry’s score as the first column.',
      why: 'The league table shows the score next to its rank.',
      how: 'score is numeric(4,2); PostgreSQL keeps exactly two decimals, and Odyssey shows it as text such as 8.75.',
      alternatives: 'Casting to float would lose the fixed two decimals.',
      tradeoff: 'Exact numeric is right for scores that are compared for equality.',
      when: 'Showing a value next to a computed rank.',
    },
    {
      line: 2,
      what: 'Computes the rank: how many different scores are greater than or equal to this one.',
      why: 'The top score has exactly one distinct score at or above it (itself), the next level two, and so on — dense ranking.',
      how: 'For 8.75: the distinct scores at or above it are 9.20 and 8.75, so its rank is 2.',
      alternatives: '`dense_rank() over (order by score desc)` computes the same in one pass.',
      tradeoff: 'The subquery shows what a dense rank means; the window function is far faster on large tables.',
      when: 'Ranking with ties sharing a place and no gaps.',
    },
    {
      line: 3,
      what: 'Reads every entry, calling the table `s`.',
      why: 'Every entry appears in the league table, ties included.',
      how: 'Six entries in the sample.',
      alternatives: 'Ranking only distinct scores would drop duplicate rows the question keeps.',
      tradeoff: 'One output row per entry is what the question asks.',
      when: 'Ranking each row of a table.',
    },
    {
      line: 4,
      what: 'Sorts from the highest score down and ends the statement.',
      why: 'The question asks for the scores in descending order; here the order is part of the answer.',
      how: 'Tied scores have identical rows, so their order among themselves cannot change the result.',
      alternatives: 'Sorting by rank gives the same order.',
      tradeoff: 'Sorting by the score states the rule directly.',
      when: 'League tables and leaderboards.',
    },
  ],
  alternatives: [
    {
      name: 'DENSE_RANK window function',
      sql: `select score, dense_rank() over (order by score desc) as rank
from scores
order by score desc;`,
      verdict: 'equivalent',
      explanation: 'DENSE_RANK numbers the score levels from the top, ties sharing a number, no number skipped.',
      readability: 'Says exactly what it does once window functions are known.',
      performance: 'One sort instead of a subquery per row.',
      prefer: 'This one in real work. Odyssey’s trace cannot draw window functions, so the reference uses the subquery.',
    },
    {
      name: 'RANK window function',
      sql: `select score, rank() over (order by score desc) as rank
from scores
order by score desc;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'RANK leaves a gap after each tie: after two entries at rank 2 comes rank 4.',
      readability: 'Looks the same as DENSE_RANK.',
      performance: 'Same.',
      prefer: 'DENSE_RANK, because the question asks for no gaps.',
    },
  ],
  debugging: [
    {
      name: 'Counting rows instead of distinct scores',
      sql: `select s.score,
       (select count(*) from scores x where x.score >= s.score) as rank
from scores s
order by s.score desc;`,
      errorPattern: null,
      differsOn: ['sample', 'all-equal'],
      what: 'No error; ties get a rank that counts every tied entry, and ranks jump.',
      where: '`count(*)` in the subquery.',
      why: 'Two entries at 8.75 both count, so 8.75 gets rank 3 instead of 2.',
      diagnose: 'Check two tied rows: does their rank equal the number of rows at or above them?',
      fix: 'Count `distinct x.score`.',
      prevent: 'A dense rank counts levels, not rows.',
    },
    {
      name: 'Window function without ORDER BY inside OVER',
      sql: `select score, dense_rank() over () as rank
from scores
order by score desc;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; every entry gets rank 1.',
      where: '`over ()` is empty.',
      why: 'Without an order inside OVER, all rows are peers, so they all share the first rank.',
      diagnose: 'A rank column that is all 1s.',
      fix: 'Write `over (order by score desc)`.',
      prevent: 'Ranking functions need ORDER BY inside OVER; the query’s own ORDER BY is separate.',
    },
  ],
  experiments: [
    {
      name: 'A new top score',
      hypothesis: 'A new 9.90 pushes every existing rank down by one.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into scores (id, score) values (7, '9.90')"],
      why: '9.90 becomes rank 1; every other score now has one more distinct score above it.',
      conclusion: 'A dense rank is relative: it changes for everyone when a new level appears above.',
      changesResult: true,
    },
    {
      name: 'A tie with an existing score',
      hypothesis: 'A new 5.00 joins the last level and changes no rank.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into scores (id, score) values (7, '5.00')"],
      why: 'No new level is created, so the existing ranks stay; the result just gains another row at rank 4.',
      conclusion: 'Ties add rows but not levels.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A school quiz league publishes a table of all entries ranked by score, where equal scores share a place and the next place follows without a gap.',
    statement: 'Return score and rank for every entry, highest score first. Equal scores get the same rank, and the next distinct score gets the next whole number.',
    objective: 'Compute a dense rank by hand with a correlated subquery and with DENSE_RANK, and tell it apart from RANK.',
    assumptions: ['Scores have exactly two decimals.', 'Every entry is ranked, even when its score repeats.'],
    intuition: 'A score’s rank is the number of different scores at or above it.',
    construction: ['For each entry, count the distinct scores greater than or equal to it.', 'Show the score and the count.', 'Sort by score, highest first.'],
    processing: 'FROM scores → for each row the SELECT runs the subquery → ORDER BY score DESC.',
    complexity: 'The subquery reads the table once per row: O(n²). DENSE_RANK needs one sort: O(n log n).',
    mistakes: ['COUNT(*) instead of COUNT(DISTINCT score).', 'RANK, which leaves gaps after ties.', 'An empty OVER () that gives everyone rank 1.'],
    hints: ['How many different scores are at or above the top score?', 'Should two equal scores push the next one down by one or by two?', 'Which window function has no gaps?'],
    edgeCases: ['Ties share a rank.', 'Everyone tied: all rank 1.', 'No entries: empty answer.'],
    postgresNotes: [
      'rank is a function name but not a reserved word in PostgreSQL, so it can be used as a column alias; MySQL 8 requires backquotes around it.',
      'Exact numeric values such as 8.75 are shown as text so no digits are lost.',
    ],
    practice: 'Add a third column showing RANK next to DENSE_RANK, and find the first entry where they differ.',
  },
};
