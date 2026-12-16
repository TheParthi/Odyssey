import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select id, x, y, z,
       case when x + y > z and x + z > y and y + z > x then 'Yes' else 'No' end as triangle
from sides
order by id;`;

export const validTriangle: SqlProblemDef = {
  id: 'valid-triangle',
  title: 'Can these three lengths make a triangle?',
  catalogueIds: ['lc610'],
  interpreted: true,
  area: 7,
  concepts: ['CASE WHEN … THEN … ELSE … END', 'AND of several comparisons', 'strict versus non-strict inequality', 'NULL falls through to ELSE'],
  tables: [
    {
      name: 'sides',
      meaning: 'One row per set of three rods a carpenter’s apprentice measured, in centimetres.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Which set.' },
        { name: 'x', type: 'integer', nullable: true, meaning: 'First rod; NULL if not measured yet.' },
        { name: 'y', type: 'integer', nullable: true, meaning: 'Second rod; NULL if not measured yet.' },
        { name: 'z', type: 'integer', nullable: true, meaning: 'Third rod; NULL if not measured yet.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: '3-4-5 and 6-6-6 make triangles; 1-2-3 lies flat (1 + 2 equals 3, not more), and 10-2-2 cannot close.',
      rows: {
        sides: [
          [1, 3, 4, 5],
          [2, 1, 2, 3],
          [3, 10, 2, 2],
          [4, 6, 6, 6],
        ],
      },
    },
    {
      id: 'unmeasured',
      name: 'A rod not measured yet',
      why: 'With y NULL every test involving y is UNKNOWN, so WHEN is not TRUE and CASE falls through to ELSE: No.',
      rows: { sides: [[1, 3, null, 5]] },
    },
    {
      id: 'empty',
      name: 'Nothing measured',
      why: 'No rows in, no rows out: CASE runs per row and has nothing to run on.',
      rows: { sides: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'x', 'y', 'z', 'triangle'],
      rows: [
        [1, 3, 4, 5, 'Yes'],
        [2, 1, 2, 3, 'No'],
        [3, 10, 2, 2, 'No'],
        [4, 6, 6, 6, 'Yes'],
      ],
    },
    unmeasured: { columns: ['id', 'x', 'y', 'z', 'triangle'], rows: [[1, 3, null, 5, 'No']] },
    empty: { columns: ['id', 'x', 'y', 'z', 'triangle'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each set’s id and its three lengths…',
      why: 'The apprentice needs to see the numbers next to the verdict to check it.',
      how: 'Four columns straight from the row, in the order listed.',
      alternatives: 'Return only id and the verdict if the lengths are not needed.',
      tradeoff: 'Showing the inputs makes the verdict checkable by hand.',
      when: 'Any computed label a reader may want to verify.',
    },
    {
      line: 2,
      what: '…and Yes or No: do the three lengths satisfy the triangle rule?',
      why: 'A triangle exists only if every pair of sides is longer, together, than the third side.',
      how: 'CASE checks its WHEN condition row by row. All three comparisons must be TRUE for Yes. If any is FALSE — or UNKNOWN because a length is NULL — the WHEN is not TRUE and ELSE gives No.',
      alternatives: 'Sort the sides and test only the two smallest against the largest; in SQL that needs least() and greatest() and is harder to read.',
      tradeoff: 'Three explicit comparisons are longer but match the rule exactly as it is taught.',
      when: 'Turning a multi-part rule into a label on each row.',
    },
    {
      line: 3,
      what: 'Reads every measured set of rods.',
      why: 'All three lengths are on each set’s own row.',
      how: 'Four rows in the sample, each checked independently.',
      alternatives: 'No other table is needed; nothing here would justify a join.',
      tradeoff: 'A single table: each row carries everything its verdict needs.',
      when: 'Row-by-row classification.',
    },
    {
      line: 4,
      what: 'Sorts by set id and ends the statement.',
      why: 'A fixed order a reader can scan and compare between runs.',
      how: 'Applied after the verdicts are computed.',
      alternatives: '`order by triangle desc, id` puts the Yes rows first.',
      tradeoff: 'By id keeps the measuring order; by verdict groups the answers.',
      when: 'Any report a person reads.',
    },
  ],
  alternatives: [
    {
      name: 'The rule written the other way round',
      sql: `select id, x, y, z,
       case when z < x + y and y < x + z and x < y + z then 'Yes' else 'No' end as triangle
from sides
order by id;`,
      verdict: 'equivalent',
      explanation: '`a + b > c` and `c < a + b` are the same comparison.',
      readability: 'Reads as “each side is shorter than the other two together”, which some find more natural.',
      performance: 'Identical.',
      prefer: 'Either.',
    },
    {
      name: 'Non-strict inequality',
      sql: `select id, x, y, z,
       case when x + y >= z and x + z >= y and y + z >= x then 'Yes' else 'No' end as triangle
from sides
order by id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Calls 1-2-3 a triangle. With 1 + 2 = 3 the rods lie flat in a line — a degenerate triangle, not a real one.',
      readability: 'One character different.',
      performance: 'Same.',
      prefer: 'The reference: the rule is strictly greater than.',
    },
  ],
  debugging: [
    {
      name: 'Missing END',
      sql: `select id,
       case when x + y > z and x + z > y and y + z > x then 'Yes' else 'No' as triangle
from sides;`,
      errorPattern: 'syntax error at or near "as"',
      what: 'PostgreSQL rejects the statement.',
      where: 'At `as`, right after ELSE’s value.',
      why: 'Every CASE must be closed with END; without it PostgreSQL is still inside the CASE when it reaches AS.',
      diagnose: 'A syntax error just after a CASE: count CASE and END.',
      fix: 'Add `end` before `as triangle`.',
      prevent: 'Write CASE … END first, then fill in the WHEN and ELSE.',
    },
    {
      name: 'Only one of the three checks',
      sql: `select id, x, y, z,
       case when x + y > z then 'Yes' else 'No' end as triangle
from sides
order by id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; 10-2-2 is wrongly called a triangle.',
      where: 'The WHEN condition.',
      why: '10 + 2 > 2 is true, but 2 + 2 > 10 is not. The rule needs all three pairs.',
      diagnose: 'Test a set where one side is much longer than the others.',
      fix: 'Check all three sums.',
      prevent: 'Write the rule in words first and translate every part.',
    },
  ],
  experiments: [
    {
      name: 'See each check on its own',
      hypothesis: 'Showing the three comparisons as columns explains every verdict.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select id, x + y > z as xy, x + z > y as xz, y + z > x as yz
from sides
order by id;`,
      why: 'Set 2 fails only `x + y > z` (3 is not greater than 3); set 3 fails `y + z > x`.',
      conclusion: 'A compound condition is easiest to debug one part at a time.',
      changesResult: true,
    },
    {
      name: 'Shorten one rod',
      hypothesis: 'Cutting set 2’s third rod from 3 to 2 turns it into a triangle.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update sides set z = 2 where id = 2'],
      why: '1-2-2: 1 + 2 > 2, 1 + 2 > 2 and 2 + 2 > 1 — all three hold.',
      conclusion: 'The verdict is computed from the row every time the query runs; nothing is stored.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A carpenter’s apprentice measured sets of three rods and wants to know which sets can be joined into a triangle frame.',
    statement: 'For every set, return its id, its three lengths, and Yes if the lengths can form a triangle (each pair together longer than the third), otherwise No. A set with a missing length is No. Order by id.',
    objective: 'Label each row with CASE, combine several comparisons with AND, and see how NULL falls through to ELSE.',
    assumptions: ['Lengths are positive integers.', 'A missing length means the set cannot be judged, so it is No.'],
    intuition: 'Check the triangle rule three times, once per side; only if all three pass is the answer Yes.',
    construction: ['Write the three comparisons and run them as columns.', 'Combine them with AND inside CASE WHEN.', 'Add THEN \'Yes\' ELSE \'No\' END.', 'Sort by id.'],
    processing: 'Logically: FROM sides → SELECT evaluates the CASE on each row → ORDER BY id. There is no filtering and no grouping.',
    complexity: 'Constant work per row: O(n), plus the sort.',
    mistakes: ['Using >= and accepting flat triangles.', 'Checking only one pair.', 'Forgetting END.'],
    hints: ['Can rods of 1, 2 and 3 cm close into a triangle?', 'How many comparisons does the rule need?', 'What does CASE do when the condition is UNKNOWN?'],
    edgeCases: ['Degenerate (a + b = c): No.', 'A NULL length: No.', 'Equilateral: Yes.'],
    practice: 'Also label each valid triangle as equilateral, isosceles or scalene.',
  },
};
