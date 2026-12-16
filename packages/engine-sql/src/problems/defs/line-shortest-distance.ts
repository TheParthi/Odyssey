import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select min(p2.x - p1.x) as shortest
from point p1
join point p2 on p2.x > p1.x;`;

export const lineShortestDistance: SqlProblemDef = {
  id: 'line-shortest-distance',
  title: 'Shortest gap between two survey stakes on a line',
  catalogueIds: ['lc613'],
  interpreted: false,
  area: 11,
  concepts: ['self-join on an inequality', 'each pair met once', 'MIN of a computed difference', 'aggregate without GROUP BY returns one row'],
  tables: [
    {
      name: 'point',
      meaning: 'Survey stakes hammered along a straight irrigation channel, one row per stake. No two stakes share a position.',
      columns: [{ name: 'x', type: 'integer', primaryKey: true, meaning: 'Position of the stake along the channel, in metres from the sluice gate (may be negative upstream).' }],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Five stakes at -12, 3, 17, 21 and 40 metres. The closest pair is 17 and 21, four metres apart.',
      rows: { point: [[17], [-12], [40], [3], [21]] },
    },
    {
      id: 'negatives-and-tie',
      name: 'Negative positions and a tied gap',
      why: 'Stakes at -9, -6, 0 and 3: two pairs are both 3 apart, and one pair crosses zero. The answer is still the single number 3.',
      rows: { point: [[-9], [-6], [0], [3]] },
    },
    {
      id: 'one-stake',
      name: 'Only one stake (outside the guarantee)',
      why: 'The task promises at least two stakes; with one there is no pair at all, and MIN over nothing returns a single NULL row.',
      rows: { point: [[25]] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['shortest'],
      rows: [[4]],
    },
    'negatives-and-tie': {
      columns: ['shortest'],
      rows: [[3]],
    },
    'one-stake': {
      columns: ['shortest'],
      rows: [[null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the smallest gap found among all pairs of stakes, named shortest.',
      why: 'The question asks for one number: the minimum distance between any two different stakes.',
      how: 'In the sample the gaps include 15 (from -12 to 3), 14 (3 to 17) and 4 (17 to 21); the minimum over all ten pairs is 4.',
      alternatives: 'min(abs(p1.x - p2.x)) with p1.x <> p2.x works too, but meets every pair twice.',
      tradeoff: 'Ordering the pair (p2.x > p1.x) makes the difference positive without needing abs().',
      when: 'Any “closest pair” question over a single numeric column.',
    },
    {
      line: 2,
      what: 'Reads every stake as the left end of a pair, calling it p1.',
      why: 'A pair needs two stakes, so the same table is read twice under two names.',
      how: 'All five sample stakes, -12 through 40, appear as possible left ends.',
      alternatives: 'A window function can compare each stake only with its neighbour after sorting.',
      tradeoff: 'The self-join is simple but builds about n²/2 pairs; the neighbour approach is n log n.',
      when: 'Small and medium tables, or when the logic should stay visible.',
    },
    {
      line: 3,
      what: 'Pairs each stake with every stake further along the channel.',
      why: 'Requiring p2.x > p1.x keeps each pair once and excludes a stake paired with itself.',
      how: 'Stake 17 pairs with 21 and 40; stake 40 pairs with nothing because it is the furthest.',
      alternatives: 'p1.x <> p2.x keeps both orders of every pair and needs abs() in the SELECT.',
      tradeoff: 'The strict inequality halves the pairs and removes the zero self-distance in one step.',
      when: 'Whenever unordered pairs from one table are needed.',
    },
  ],
  alternatives: [
    {
      name: 'Every ordered pair with abs()',
      sql: `select min(abs(p1.x - p2.x)) as shortest
from point p1
join point p2 on p1.x <> p2.x;`,
      verdict: 'equivalent',
      explanation: 'Each pair appears twice, once in each order, and abs() makes both differences positive; the minimum is the same.',
      readability: 'Easy to read, but the doubled pairs are hidden work.',
      performance: 'Builds twice as many joined rows as the reference.',
      prefer: 'The reference: the inequality does the same job with half the rows.',
    },
    {
      name: 'Neighbour gap with LEAD',
      sql: `select min(next_x - x) as shortest
from (select x, lead(x) over (order by x) as next_x from point) gaps;`,
      verdict: 'equivalent',
      explanation: 'After sorting, the closest pair must be two neighbours, so only n - 1 gaps need checking; the last stake has no neighbour and its NULL gap is ignored by MIN.',
      readability: 'Needs the insight that the answer lies between neighbours.',
      performance: 'One sort instead of a quadratic join; much faster on large tables.',
      prefer: 'This on large tables; the self-join while learning joins.',
    },
  ],
  debugging: [
    {
      name: 'Pairing a stake with itself',
      sql: `select min(abs(p1.x - p2.x)) as shortest
from point p1
cross join point p2;`,
      errorPattern: null,
      differsOn: ['sample', 'negatives-and-tie', 'one-stake'],
      what: 'No error; the answer is always 0.',
      where: 'The cross join has no condition, so every stake meets itself.',
      why: 'A stake paired with itself is 0 metres away, and 0 beats every real gap.',
      diagnose: 'A shortest distance of 0 on data that promises distinct positions.',
      fix: 'Join on p2.x > p1.x (or p1.x <> p2.x) so a stake never pairs with itself.',
      prevent: 'In every self-join, ask what happens when a row meets itself.',
    },
    {
      name: 'Grouping per stake',
      sql: `select min(p2.x - p1.x) as shortest
from point p1
join point p2 on p2.x > p1.x
group by p1.x;`,
      errorPattern: null,
      differsOn: ['sample', 'negatives-and-tie', 'one-stake'],
      what: 'No error; one row per stake instead of one overall number.',
      where: 'The GROUP BY p1.x splits the minimum by left end.',
      why: 'Each group gives the gap to the next stake on the right, which is a list, not the answer.',
      diagnose: 'Several rows come back where one number was asked for.',
      fix: 'Remove the GROUP BY so MIN runs over every pair at once.',
      prevent: 'Only group when the answer has one row per something.',
    },
  ],
  experiments: [
    {
      name: 'Drive a new stake between 17 and 21',
      hypothesis: 'A stake at 19 is 2 metres from both neighbours, so the answer drops from 4 to 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into point (x) values (19)'],
      why: 'The new pairs (17, 19) and (19, 21) are both 2 apart, smaller than the old best of 4.',
      conclusion: 'Adding a point can only keep or lower the minimum distance.',
      changesResult: true,
    },
    {
      name: 'Pull up the furthest stake',
      hypothesis: 'Removing the stake at 40 does not change the answer, because it was not part of the closest pair.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['delete from point where x = 40'],
      why: 'The closest pair is still 17 and 21; the stake at 40 only took part in longer gaps.',
      conclusion: 'Only the rows in the winning pair matter to a MIN; removing others leaves it unchanged.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A farm survey team hammered stakes along an irrigation channel. Before laying pipe, they want to know the shortest gap between any two stakes.',
    statement: 'Return one column, shortest: the smallest distance between any two different stakes in point. Positions are distinct integers and there are at least two stakes.',
    objective: 'Build each unordered pair once with a self-join on an inequality and take the minimum difference.',
    assumptions: ['Positions are distinct, so no gap is 0.', 'There are at least two stakes; the one-stake case only shows what the query does outside that guarantee.'],
    intuition: 'List every pair of stakes with the left one first; the difference is the gap, and the smallest gap is the answer.',
    construction: ['Read point twice as p1 and p2.', 'Keep pairs where p2 is further along than p1.', 'Compute p2.x - p1.x.', 'Take the MIN over all pairs.'],
    processing: 'FROM point p1 → JOIN point p2 ON p2.x > p1.x → MIN over the whole set (no GROUP BY) → SELECT shortest.',
    complexity: 'The self-join builds about n²/2 pairs, so O(n²); the LEAD alternative sorts once in O(n log n).',
    mistakes: ['Letting a stake pair with itself, which makes the answer 0.', 'Adding GROUP BY and getting a list instead of one number.', 'Forgetting abs() when keeping both orders of a pair.'],
    hints: ['How many times does the pair (17, 21) appear if you join on p1.x <> p2.x?', 'Which condition both removes self-pairs and keeps each pair once?'],
    edgeCases: ['Negative positions: the difference still works.', 'Several pairs tied for the minimum: still one number.', 'Fewer than two stakes: MIN returns NULL.'],
    postgresNotes: ['PostgreSQL and MySQL behave the same here; MIN over no rows is NULL in both.'],
    practice: 'Also return the two positions that form the closest pair, breaking ties by the smaller left position.',
  },
};
