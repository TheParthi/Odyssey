import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select sum(b.apple_count + coalesce(c.apple_count, 0)) as apple_count,
       sum(b.orange_count + coalesce(c.orange_count, 0)) as orange_count
from boxes b
left join chests c on c.chest_id = b.chest_id;`;

export const chestAndBoxFruitTotals: SqlProblemDef = {
  id: 'chest-and-box-fruit-totals',
  title: 'Total fruit in boxes and the chests inside them',
  catalogueIds: ['lc1715'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN on a nullable foreign key', 'COALESCE a missing side to 0', 'NULL + number is NULL', 'SUM without GROUP BY returns one row'],
  tables: [
    {
      name: 'chests',
      meaning: 'Small chests packed with fruit at an orchard’s packing shed. A chest can be placed inside one or more boxes.',
      columns: [
        { name: 'chest_id', type: 'integer', primaryKey: true, meaning: 'Chest number, unique per chest.' },
        { name: 'apple_count', type: 'integer', meaning: 'Apples packed in the chest.' },
        { name: 'orange_count', type: 'integer', meaning: 'Oranges packed in the chest.' },
      ],
    },
    {
      name: 'boxes',
      meaning: 'Shipping boxes. Each holds loose fruit and may also hold one chest, whose fruit then ships with the box.',
      columns: [
        { name: 'box_id', type: 'integer', primaryKey: true, meaning: 'Box number, unique per box.' },
        { name: 'chest_id', type: 'integer', nullable: true, references: 'chests.chest_id', meaning: 'The chest inside the box, or NULL when the box has no chest.' },
        { name: 'apple_count', type: 'integer', meaning: 'Loose apples in the box, not counting any chest.' },
        { name: 'orange_count', type: 'integer', meaning: 'Loose oranges in the box, not counting any chest.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Box 71 has no chest and adds only its own fruit; chest 3 sits in two boxes and is counted for each; chest 5 sits in no box and adds nothing.',
      rows: {
        chests: [
          [3, 6, 4],
          [4, 10, 0],
          [5, 50, 50],
        ],
        boxes: [
          [70, 3, 12, 8],
          [71, null, 20, 15],
          [72, 4, 0, 9],
          [73, 3, 7, 1],
        ],
      },
    },
    {
      id: 'no-chests-used',
      name: 'Every box without a chest',
      why: 'No box holds a chest, so the totals are only the loose fruit; a join that does not keep chestless boxes would lose everything.',
      rows: {
        chests: [[8, 30, 30]],
        boxes: [
          [80, null, 5, 2],
          [81, null, 0, 11],
        ],
      },
    },
    {
      id: 'no-boxes',
      name: 'Nothing shipped',
      why: 'With no boxes there is nothing to add; SUM without GROUP BY still returns one row, holding NULL in both columns.',
      rows: { chests: [[9, 4, 4]], boxes: [] },
    },
  ],
  singleRow: true,
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['apple_count', 'orange_count'],
      rows: [[61, 41]],
    },
    'no-chests-used': {
      columns: ['apple_count', 'orange_count'],
      rows: [[5, 13]],
    },
    'no-boxes': {
      columns: ['apple_count', 'orange_count'],
      rows: [[null, null]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Adds up, over all boxes, each box’s loose apples plus the apples of its chest.',
      why: 'A box’s apples are its own plus those in its chest; a box without a chest has a NULL chest side that must count as 0.',
      how: 'Box 70: 12 + 6 = 18; box 71: 20 + coalesce(NULL, 0) = 20; box 72: 0 + 10 = 10; box 73: 7 + 6 = 13. Total 61.',
      alternatives: 'sum(b.apple_count) + coalesce(sum(c.apple_count), 0) adds the two sides separately and gives the same answer.',
      tradeoff: 'COALESCE inside the addition is essential: 20 + NULL would be NULL and SUM would skip box 71.',
      when: 'Adding a value from an optional joined row.',
    },
    {
      line: 2,
      what: 'Does the same for oranges.',
      why: 'The question asks for both fruit totals in one row.',
      how: 'Box 70: 8 + 4 = 12; box 71: 15 + 0 = 15; box 72: 9 + 0 = 9; box 73: 1 + 4 = 5. Total 41.',
      alternatives: 'A correlated subquery could fetch each box’s chest oranges instead of the join.',
      tradeoff: 'Both totals come from the same joined rows, so one pass serves both columns.',
      when: 'Several totals over the same set of rows.',
    },
    {
      line: 3,
      what: 'Reads every box, calling the table b.',
      why: 'The answer is about fruit that ships, so the boxes define what is counted.',
      how: 'The sample has four boxes, 70 to 73; chest 5 is not in any of them.',
      alternatives: 'Starting from chests would miss boxes with no chest and count unused chests.',
      tradeoff: 'Starting from boxes counts a chest once per box that holds it, which is the stated rule.',
      when: 'Totals driven by the table that represents the real shipments.',
    },
    {
      line: 4,
      what: 'Attaches each box’s chest, keeping boxes that have none.',
      why: 'Box 71’s chest_id is NULL; an inner join would drop it and its 20 apples.',
      how: 'Boxes 70 and 73 both match chest 3; box 71 gets a row of NULLs for the chest columns.',
      alternatives: 'USING (chest_id) gives the same rows, but then both tables’ apple_count columns still need qualifying.',
      tradeoff: 'The NULL chest columns must be handled by COALESCE, the cost of keeping every box.',
      when: 'Joining along a foreign key that is allowed to be NULL.',
    },
  ],
  alternatives: [
    {
      name: 'Sum each side separately',
      sql: `select sum(b.apple_count) + coalesce(sum(c.apple_count), 0) as apple_count,
       sum(b.orange_count) + coalesce(sum(c.orange_count), 0) as orange_count
from boxes b
left join chests c on c.chest_id = b.chest_id;`,
      verdict: 'equivalent',
      explanation: 'SUM skips the NULL chest values on its own, so only an all-NULL chest side needs COALESCE; with no boxes, NULL + 0 is still NULL.',
      readability: 'Makes the two sources of fruit visible as two terms.',
      performance: 'The same join and the same single pass.',
      prefer: 'Either; this one when the two parts might later be reported separately.',
    },
    {
      name: 'Inner join',
      sql: `select sum(b.apple_count + c.apple_count) as apple_count,
       sum(b.orange_count + c.orange_count) as orange_count
from boxes b
join chests c on c.chest_id = b.chest_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-chests-used'],
      explanation: 'Boxes without a chest have no partner and vanish together with their loose fruit.',
      readability: 'Shorter, because nothing can be NULL any more.',
      performance: 'Slightly cheaper, at the price of a wrong total.',
      prefer: 'The reference: boxes without chests still ship fruit.',
    },
  ],
  debugging: [
    {
      name: 'NULL swallowing a box',
      sql: `select sum(b.apple_count + c.apple_count) as apple_count,
       sum(b.orange_count + c.orange_count) as orange_count
from boxes b
left join chests c on c.chest_id = b.chest_id;`,
      errorPattern: null,
      differsOn: ['sample', 'no-chests-used'],
      what: 'No error, but boxes without a chest add nothing at all.',
      where: 'b.apple_count + c.apple_count on line 1.',
      why: 'For box 71 c.apple_count is NULL, and 20 + NULL is NULL, which SUM ignores.',
      diagnose: 'The total is smaller by exactly the loose fruit of chestless boxes; with no chests used it is NULL.',
      fix: 'Write b.apple_count + coalesce(c.apple_count, 0).',
      prevent: 'Every column from the optional side of a LEFT JOIN can be NULL; default it before arithmetic.',
    },
    {
      name: 'MySQL IFNULL',
      sql: `select sum(b.apple_count + ifnull(c.apple_count, 0)) as apple_count,
       sum(b.orange_count + ifnull(c.orange_count, 0)) as orange_count
from boxes b
left join chests c on c.chest_id = b.chest_id;`,
      errorPattern: 'function ifnull\\(integer, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'ifnull(c.apple_count, 0) on line 1.',
      why: 'IFNULL is MySQL-only; PostgreSQL provides the standard COALESCE instead.',
      diagnose: 'The error names ifnull with its argument types.',
      fix: 'Replace ifnull with coalesce.',
      prevent: 'Write COALESCE everywhere; it works in both databases.',
    },
  ],
  experiments: [
    {
      name: 'Put chest 5 into box 71',
      hypothesis: 'Giving the chestless box a chest adds that chest’s 50 apples and 50 oranges to the totals.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update boxes set chest_id = 5 where box_id = 71'],
      why: 'Box 71’s join now finds chest 5, so 50 apples and 50 oranges are added: 111 and 91.',
      conclusion: 'A chest counts only through the boxes that hold it; sitting unused in the shed it adds nothing.',
      changesResult: true,
    },
    {
      name: 'COALESCE the whole sum instead of each chest value',
      hypothesis: 'Adding the two sides as separate sums gives the same totals on the sample.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select sum(b.apple_count) + sum(coalesce(c.apple_count, 0)) as apple_count,
       sum(b.orange_count) + sum(coalesce(c.orange_count, 0)) as orange_count
from boxes b
left join chests c on c.chest_id = b.chest_id;`,
      why: 'Addition distributes over SUM once the NULLs are replaced by 0: 39 + 22 is still 61 apples.',
      conclusion: 'Where COALESCE goes is flexible, as long as no NULL meets a + before it is defaulted.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An orchard’s packing shed ships boxes of loose fruit. Some boxes also carry a small chest of fruit. The dispatcher wants the total apples and oranges leaving the shed.',
    statement: 'Return one row with apple_count and orange_count: the totals over all boxes of each box’s own fruit plus the fruit in its chest, if it holds one. A chest counts once for every box it is in; chests in no box are not counted.',
    objective: 'LEFT JOIN along a nullable foreign key and default the missing side to 0 before adding.',
    assumptions: ['Every non-NULL chest_id exists in chests.', 'Counts are never NULL.', 'With no boxes at all the single row holds NULL, as SUM over nothing does (the doocs solution behaves the same).'],
    intuition: 'For each box, its fruit is what is loose in it plus what is in its chest. Find the chest with a LEFT JOIN, treat “no chest” as an empty chest, then add up across boxes.',
    construction: ['Start from boxes.', 'LEFT JOIN chests on chest_id.', 'Add box and chest counts per row, with COALESCE on the chest side.', 'SUM over all rows.'],
    processing: 'FROM boxes → LEFT JOIN chests → per-row addition with COALESCE → SUM over the whole table → SELECT one row.',
    complexity: 'One join along a key and one pass: about O(b + c).',
    mistakes: ['An inner join that loses boxes without a chest.', 'Adding a NULL chest count, which makes the whole row NULL.', 'Counting every chest in the shed instead of those in boxes.'],
    hints: ['What is 20 + NULL in SQL?', 'Which join keeps a box whose chest_id is NULL?', 'Should a chest in two boxes count twice?'],
    edgeCases: ['A box without a chest: only its own fruit.', 'A chest shared by two boxes: counted twice.', 'A chest in no box: ignored.', 'No boxes: one row of NULLs.'],
    postgresNotes: ['MySQL’s IFNULL becomes COALESCE in PostgreSQL.', 'In both databases NULL + a number is NULL, and SUM skips NULLs.', 'SUM of integers returns bigint in PostgreSQL.'],
    practice: 'Also return the number of boxes that carry a chest as boxes_with_chest.',
  },
};
