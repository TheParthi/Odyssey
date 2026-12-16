import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.id,
       case when t.p_id is null then 'Root'
            when count(c.id) > 0 then 'Inner'
            else 'Leaf' end as type
from tree t
left join tree c on c.p_id = t.id
group by t.id, t.p_id
order by t.id;`;

export const treeNodes: SqlProblemDef = {
  id: 'tree-nodes',
  title: 'Classify the nodes of a tree',
  catalogueIds: ['tuf22', 'lc608'],
  interpreted: true,
  area: 7,
  concepts: ['CASE with ordered branches', 'IS NULL', 'self LEFT JOIN to children', 'COUNT(column) ignores NULLs'],
  tables: [
    {
      name: 'tree',
      meaning: 'One row per node of a tree. p_id is the node’s parent, or NULL for the root.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'The node.' },
        { name: 'p_id', type: 'integer', nullable: true, references: 'tree.id', meaning: 'Its parent, or NULL for the root.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Node 1 is the root, 2 has children so it is inner, and 3, 4, 5 have none so they are leaves.',
      rows: {
        tree: [
          [1, null],
          [2, 1],
          [3, 1],
          [4, 2],
          [5, 2],
        ],
      },
    },
    {
      id: 'lone-root',
      name: 'A single node',
      why: 'The only node has no parent and no children; it is the Root, not a Leaf — the root rule must come first.',
      rows: { tree: [[1, null]] },
    },
    {
      id: 'empty',
      name: 'Empty tree',
      why: 'No nodes at all, so there is nothing to classify: an empty result.',
      rows: { tree: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id', 'type'],
      rows: [[1, 'Root'], [2, 'Inner'], [3, 'Leaf'], [4, 'Leaf'], [5, 'Leaf']],
    },
    'lone-root': {
      columns: ['id', 'type'],
      rows: [[1, 'Root']],
    },
    empty: {
      columns: ['id', 'type'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each node’s id, one row per node.',
      why: 'Every node gets one row with its type.',
      how: 'id is a grouping column, so it has one value per group.',
      alternatives: 'Return p_id too, to show the structure.',
      tradeoff: 'The question asks for id and type only.',
      when: 'Labelling every row of a table.',
    },
    {
      line: 2,
      what: 'A node with no parent is the Root.',
      why: 'The root is defined by having no parent, whatever else is true.',
      how: '`is null` is the only way to test for NULL; `= null` is UNKNOWN for every row. CASE stops at the first TRUE branch, so a root is never also called Inner or Leaf.',
      alternatives: 'Check this branch last and a lone root would be labelled Leaf.',
      tradeoff: 'The order of CASE branches is part of the logic.',
      when: 'Categories where one rule overrides the others.',
    },
    {
      line: 3,
      what: 'A node with at least one child is Inner.',
      why: 'An inner node has a parent (checked above) and children.',
      how: 'count(c.id) counts the joined children. For a node with none, the LEFT JOIN added one row with c.id NULL, and COUNT of a column skips NULLs: 0.',
      alternatives: '`count(*)` would count that padded row as 1 and call every node Inner.',
      tradeoff: 'COUNT(column) is what makes the padded row count as nothing.',
      when: 'Counting matches after a LEFT JOIN.',
    },
    {
      line: 4,
      what: 'Anything else is a Leaf: a parent but no children.',
      why: 'A node with a parent and no children is a leaf.',
      how: 'Reached only when both rules above failed.',
      alternatives: 'Spell out `when count(c.id) = 0 then \'Leaf\'` and leave ELSE as a guard.',
      tradeoff: 'ELSE covers every remaining case and cannot leave a NULL.',
      when: 'The last category of a complete classification.',
    },
    {
      line: 5,
      what: 'Reads every node, under the alias t.',
      why: 'Every node needs a type, so every node is read.',
      how: 'Five nodes in the sample, one of them the root.',
      alternatives: 'There is no other table: parents and children are rows of this one.',
      tradeoff: 'A self-join relates a row to the rows that point at it.',
      when: 'Trees stored as parent pointers.',
    },
    {
      line: 6,
      what: 'Attaches each node’s children, keeping nodes that have none.',
      why: 'Whether a node is inner depends on its children.',
      how: 'c.p_id = t.id finds the rows that name t as parent. Node 2 gets 4 and 5; node 3 gets one padded row.',
      alternatives: 'A subquery `t.id in (select p_id from tree)` tests for children without a join; subqueries come later.',
      tradeoff: 'The join needs only taught features and the trace can draw it.',
      when: 'Looking “down” a parent-pointer tree.',
    },
    {
      line: 7,
      what: 'Makes one group per node, holding its children.',
      why: 'Each node’s children must be counted together.',
      how: 'p_id is grouped as well because the CASE reads it outside an aggregate; id is the key, so this does not split groups.',
      alternatives: 'Group by t.id alone; PostgreSQL accepts it because id is the primary key.',
      tradeoff: 'Listing p_id is portable to other databases.',
      when: 'Counts per row of a self-join.',
    },
    {
      line: 8,
      what: 'Sorts by node id, for readability only, and ends the statement.',
      why: 'A stable order makes the result easy to check by eye. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'Applied to the five result rows.',
      alternatives: 'Sort by type to group roots, inner nodes and leaves.',
      tradeoff: 'By id matches the order of the input table.',
      when: 'Lists a person looks up by id.',
    },
  ],
  alternatives: [
    {
      name: 'COUNT(*) instead of COUNT(c.id)',
      sql: `select t.id,
       case when t.p_id is null then 'Root'
            when count(*) > 0 then 'Inner'
            else 'Leaf' end as type
from tree t
left join tree c on c.p_id = t.id
group by t.id, t.p_id
order by t.id;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'The padded row of a childless node counts as 1, so every non-root node is called Inner.',
      readability: 'One token different.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
    {
      name: 'Branches reordered',
      sql: `select t.id,
       case when count(c.id) > 0 and t.p_id is not null then 'Inner'
            when t.p_id is null then 'Root'
            else 'Leaf' end as type
from tree t
left join tree c on c.p_id = t.id
group by t.id, t.p_id
order by t.id;`,
      verdict: 'equivalent',
      explanation: 'Inner is checked first but explicitly excludes the root, so each node still lands in exactly one category.',
      readability: 'Longer conditions, order-independent.',
      performance: 'Same.',
      prefer: 'The reference: order the branches and keep each simple.',
    },
  ],
  debugging: [
    {
      name: '= NULL',
      sql: `select t.id,
       case when t.p_id = null then 'Root'
            when count(c.id) > 0 then 'Inner'
            else 'Leaf' end as type
from tree t
left join tree c on c.p_id = t.id
group by t.id, t.p_id
order by t.id;`,
      errorPattern: null,
      differsOn: ['sample', 'lone-root'],
      what: 'No error; the root is labelled Inner (or Leaf when alone).',
      where: '`t.p_id = null`.',
      why: 'Comparing anything with NULL using = is UNKNOWN, never TRUE, so the Root branch never fires.',
      diagnose: 'No Root in the result although a node has no parent.',
      fix: '`t.p_id is null`.',
      prevent: 'Always IS NULL / IS NOT NULL.',
    },
    {
      name: 'CASE without END',
      sql: `select t.id,
       case when t.p_id is null then 'Root' else 'Leaf' as type
from tree t;`,
      errorPattern: 'syntax error at or near "as"',
      what: 'PostgreSQL rejects the statement.',
      where: 'At `as`.',
      why: 'CASE must be closed with END before its alias.',
      diagnose: 'A syntax error right after a CASE.',
      fix: '`… else \'Leaf\' end as type`.',
      prevent: 'Write CASE … END first, then fill it in.',
    },
  ],
  experiments: [
    {
      name: 'Child counts',
      hypothesis: 'count(c.id) is 2 for nodes 1 and 2 and 0 for the leaves.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select t.id, t.p_id, count(c.id) as children
from tree t
left join tree c on c.p_id = t.id
group by t.id, t.p_id
order by t.id;`,
      why: 'Nodes 1 and 2 have two children each; 3, 4 and 5 have 0.',
      conclusion: 'The CASE reads these numbers and the parent column.',
      changesResult: true,
    },
    {
      name: 'A new grandchild',
      hypothesis: 'Giving node 3 a child turns it from Leaf into Inner.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into tree (id, p_id) values (6, 3)'],
      why: 'Node 3 now has one child; node 6 is a new leaf.',
      conclusion: 'A node’s type depends on the rows that point at it.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A company stores its organisation chart as a tree; each node needs a label for a diagram: Root, Inner or Leaf.',
    statement: 'For every node, return its id and its type: Root if it has no parent, Inner if it has a parent and at least one child, Leaf otherwise. The rows may come in any order.',
    objective: 'Classify rows with an ordered CASE, test NULL with IS NULL, and count children through a self LEFT JOIN.',
    assumptions: ['There is exactly one root in a non-empty tree.', 'Parent pointers form a tree (no cycles).'],
    intuition: 'No parent: Root. Otherwise, count the children: some means Inner, none means Leaf.',
    construction: ['Self LEFT JOIN tree c on c.p_id = t.id.', 'Group by node.', 'CASE: p_id IS NULL → Root; count(c.id) > 0 → Inner; else Leaf.', 'Optionally sort by id for readability; any order is accepted.'],
    processing: 'Logically: FROM tree t → LEFT JOIN children → GROUP BY node → SELECT id and CASE over p_id and COUNT(c.id) → ORDER BY id (for display only).',
    complexity: 'Each node is joined to its children: O(n) joined rows, then one grouping pass.',
    mistakes: ['`= null` instead of `is null`.', 'COUNT(*) after a LEFT JOIN.', 'Checking Leaf before Root.'],
    hints: ['What is true of the root?', 'How many children does a leaf have after a LEFT JOIN — and what does COUNT(*) say?', 'Does the order of CASE branches matter?'],
    edgeCases: ['A lone root is Root, not Leaf.', 'An inner node with one child.', 'Empty tree: empty result.'],
    practice: 'Return each node with the number of its grandchildren.',
  },
};
