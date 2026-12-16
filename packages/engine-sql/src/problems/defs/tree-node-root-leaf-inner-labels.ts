import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select t.n as "N",
       case
         when t.p is null then 'Root'
         when not exists (select 1 from tree c where c.p = t.n) then 'Leaf'
         else 'Inner'
       end as "Type"
from tree t
order by t.n;`;

export const treeNodeRootLeafInnerLabels: SqlProblemDef = {
  id: 'tree-node-root-leaf-inner-labels',
  title: 'Label every tree node Root, Leaf or Inner',
  catalogueIds: ['lc3054'],
  interpreted: false,
  area: 7,
  concepts: ['IS NULL finds the root', 'NOT EXISTS finds nodes without children', 'CASE branch order', 'the NOT IN trap with a NULL in the list', 'quoted output column names'],
  tables: [
    {
      name: 'tree',
      meaning: 'The reporting lines of a small volunteer organisation: each person (node) and the coordinator (parent) they report to.',
      columns: [
        { name: 'n', type: 'integer', primaryKey: true, meaning: 'Number of the node (a volunteer).' },
        { name: 'p', type: 'integer', nullable: true, references: 'tree.n', meaning: 'Number of the node this one reports to; NULL for the single node at the top.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Node 10 is the root; 4 and 15 report to it and have children of their own (Inner); 2, 7 and 20 have nobody under them (Leaf).',
      rows: {
        tree: [
          [2, 4],
          [4, 10],
          [7, 4],
          [10, null],
          [15, 10],
          [20, 15],
        ],
      },
    },
    {
      id: 'lone-root',
      name: 'A tree of one node',
      why: 'Node 42 has no parent and no children. It is both the top and the bottom, and the answer must call it Root, not Leaf.',
      rows: { tree: [[42, null]] },
    },
    {
      id: 'no-nodes',
      name: 'Empty tree',
      why: 'With no nodes at all there is nothing to label, so the correct answer is empty.',
      rows: { tree: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['N', 'Type'],
      rows: [[2, 'Leaf'], [4, 'Inner'], [7, 'Leaf'], [10, 'Root'], [15, 'Inner'], [20, 'Leaf']],
    },
    'lone-root': {
      columns: ['N', 'Type'],
      rows: [[42, 'Root']],
    },
    'no-nodes': {
      columns: ['N', 'Type'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each node’s number under the column name N.',
      why: 'The question names its output columns N and Type with capitals.',
      how: 'Node numbers 2, 4, 7, 10, 15 and 20 come out in the column "N".',
      alternatives: 'Writing as N without quotes would name the column n, because PostgreSQL folds it.',
      tradeoff: 'Quoted names keep the capital but must then always be quoted.',
      when: 'Output column names that must keep upper-case letters.',
    },
    {
      line: 2,
      what: 'Opens the CASE that picks one label per node.',
      why: 'Each node gets exactly one of three labels, decided by rules in order.',
      how: 'Every one of the six sample nodes runs through the WHEN branches below.',
      alternatives: 'Nested CASE or COALESCE tricks would work but read worse.',
      tradeoff: 'A flat CASE depends on branch order, which here is the whole point.',
      when: 'Classifying rows into a few named kinds.',
    },
    {
      line: 3,
      what: 'Labels the node with no parent Root.',
      why: 'The root is checked first so a lone root is not mistaken for a leaf.',
      how: 'Node 10 has p NULL and becomes Root; so does node 42 in the one-node tree.',
      alternatives: 't.p = null would never be true; IS NULL is the only correct test.',
      tradeoff: 'Putting this first costs nothing and settles the lone-root case.',
      when: 'Any time NULL marks a special row, such as the top of a hierarchy.',
    },
    {
      line: 4,
      what: 'Labels a node Leaf when no other node reports to it.',
      why: 'A leaf is a node that is nobody’s parent.',
      how: 'No row has p = 2, so node 2 is a Leaf; rows with p = 4 exist, so node 4 is not.',
      alternatives: 't.n not in (select p from tree) looks the same but fails because the root’s NULL p is in the list.',
      tradeoff: 'NOT EXISTS is NULL-safe; NOT IN is only safe when the list has no NULLs.',
      when: 'Finding rows with no matching row elsewhere (an anti-join).',
    },
    {
      line: 5,
      what: 'Labels every remaining node Inner.',
      why: 'A node that has a parent and at least one child is in the middle of the tree.',
      how: 'Nodes 4 and 15 reach the ELSE: each has a parent and a child.',
      alternatives: "An explicit when exists (...) then 'Inner' would repeat the subquery.",
      tradeoff: 'ELSE is safe because the two earlier branches cover every other node.',
      when: 'The final category of an exhaustive classification.',
    },
    {
      line: 6,
      what: 'Closes the CASE and names the column Type, with a capital T.',
      why: 'The expected column name is Type, which needs quotes in PostgreSQL.',
      how: 'The labels Leaf, Inner, Leaf, Root, Inner, Leaf fill the column for the sample.',
      alternatives: 'as type (unquoted) gives the same rows under a lower-case name.',
      tradeoff: 'Quotes keep the exact header the question shows.',
      when: 'Matching a required output header exactly.',
    },
    {
      line: 7,
      what: 'Reads every node, calling the table t.',
      why: 'Every node appears once in the answer, and the subquery needs a name to refer back to.',
      how: 'Six rows in the sample, one per node.',
      alternatives: 'A LEFT JOIN of tree to itself on child.p = t.n needs DISTINCT to undo the duplicates.',
      tradeoff: 'Reading the table once and asking a subquery avoids duplicate rows.',
      when: 'Per-row labels that depend on other rows of the same table.',
    },
    {
      line: 8,
      what: 'Lists nodes by number and ends the statement.',
      why: 'The question asks for the nodes ordered by N.',
      how: '2, 4, 7, 10, 15, 20: n is the key, so the order is fully fixed.',
      alternatives: 'order by "N" sorts by the output alias and gives the same order.',
      tradeoff: 'Sorting by the key leaves no ties to break.',
      when: 'Any result whose order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'Self LEFT JOIN with DISTINCT',
      sql: `select distinct t.n as "N",
       case
         when t.p is null then 'Root'
         when c.n is null then 'Leaf'
         else 'Inner'
       end as "Type"
from tree t
left join tree c on c.p = t.n
order by "N";`,
      verdict: 'equivalent',
      explanation: 'Each node is joined to its children; a node with none keeps one row with c.n NULL, and DISTINCT folds the rows of nodes with several children.',
      readability: 'Common in older answers; the DISTINCT is easy to forget.',
      performance: 'Builds one row per parent-child pair before folding them.',
      prefer: 'The reference; NOT EXISTS says “has no children” directly.',
    },
    {
      name: 'Leaf checked before Root',
      sql: `select t.n as "N",
       case
         when not exists (select 1 from tree c where c.p = t.n) then 'Leaf'
         when t.p is null then 'Root'
         else 'Inner'
       end as "Type"
from tree t
order by t.n;`,
      verdict: 'differs',
      differsOn: ['lone-root'],
      explanation: 'A root with no children also has no rows below it, so it is labelled Leaf before the Root branch is reached.',
      readability: 'Looks harmless; the problem only shows on a one-node tree.',
      performance: 'The same.',
      prefer: 'The reference: the root test must come first.',
    },
  ],
  debugging: [
    {
      name: 'NOT IN with a NULL in the list',
      sql: `select t.n as "N",
       case
         when t.p is null then 'Root'
         when t.n not in (select c.p from tree c) then 'Leaf'
         else 'Inner'
       end as "Type"
from tree t
order by t.n;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but every non-root node is labelled Inner; no Leaf appears at all.',
      where: 't.n not in (select c.p from tree c)',
      why: 'The root’s p is NULL, so the list contains NULL. x NOT IN (…, NULL) is never true — it is NULL or false — so the Leaf branch never fires.',
      diagnose: 'A tree with no leaves is impossible; look for NULLs in the NOT IN list.',
      fix: 'Use NOT EXISTS, or add where c.p is not null to the subquery.',
      prevent: 'Prefer NOT EXISTS for anti-joins; NOT IN breaks silently on NULLs.',
    },
    {
      name: 'MySQL IF()',
      sql: `select t.n as "N",
       if(t.p is null, 'Root', 'Other') as "Type"
from tree t
order by t.n;`,
      errorPattern: 'function if\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The IF(condition, a, b) call.',
      why: 'IF() is a MySQL function; PostgreSQL expresses the same choice with CASE WHEN.',
      diagnose: 'A “function if(...) does not exist” error.',
      fix: "Write case when t.p is null then 'Root' ... end.",
      prevent: 'Translate MySQL IF() to CASE whenever you port a query.',
    },
  ],
  experiments: [
    {
      name: 'Give node 20 a child',
      hypothesis: 'Adding node 25 under node 20 turns 20 from Leaf into Inner and adds 25 as a new Leaf.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into tree (n, p) values (25, 20)'],
      why: 'Node 20 now has a row pointing to it, so NOT EXISTS is false and it falls to Inner.',
      conclusion: 'A node’s label depends on other rows, which is why a correlated subquery is needed.',
      changesResult: true,
    },
    {
      name: 'Drop the quotes from the column names',
      hypothesis: 'Writing as N and as Type without quotes changes the headers to n and type but not the rows.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select t.n as N,
       case
         when t.p is null then 'Root'
         when not exists (select 1 from tree c where c.p = t.n) then 'Leaf'
         else 'Inner'
       end as Type
from tree t
order by t.n;`,
      why: 'PostgreSQL folds unquoted names to lower case; the values themselves are untouched.',
      conclusion: 'Odyssey compares rows, not headers, so the result counts as the same, but a strict grader would want the quotes.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A volunteer organisation records who reports to whom. To plan training, it wants each person labelled as the top coordinator, a middle coordinator, or someone with nobody reporting to them.',
    statement: "For every node of tree return N (its number) and Type: 'Root' if it has no parent, 'Leaf' if no node has it as parent, and 'Inner' otherwise. Order by N ascending.",
    objective: 'Classify rows of a self-referencing table with IS NULL and a NULL-safe NOT EXISTS.',
    assumptions: [
      'The table holds one tree, so exactly one node has a NULL parent when the table is not empty.',
      'A single node with no parent and no children is labelled Root (the root test comes first).',
      'Output headers are N and Type exactly, as the doocs example shows.',
    ],
    intuition: 'The root is the node with nobody above it. A leaf is a node whose number never appears in the parent column. Everything else sits in the middle.',
    construction: [
      'Read every node once.',
      'Test p IS NULL first for Root.',
      'Test NOT EXISTS a child row for Leaf.',
      'Everything else is Inner; sort by n.',
    ],
    processing: 'FROM tree t → SELECT evaluates the CASE per node, running the correlated NOT EXISTS where needed → ORDER BY t.n.',
    complexity: 'For each node the subquery scans the tree: O(n²) without an index on p, O(n log n) with one.',
    mistakes: [
      'Using NOT IN against a parent list that contains the root’s NULL.',
      'Checking Leaf before Root, which mislabels a one-node tree.',
      'Writing p = NULL instead of p IS NULL.',
      'A self LEFT JOIN without DISTINCT, which repeats nodes with several children.',
    ],
    hints: [
      'What makes the root different from every other node?',
      'How can you tell from the table that nobody reports to a node?',
      'What does 5 NOT IN (1, NULL) return?',
    ],
    edgeCases: [
      'A one-node tree: Root.',
      'A parent with several children: still one row.',
      'An empty table: empty answer.',
    ],
    postgresNotes: [
      'Output column names with capitals need double quotes in PostgreSQL ("N", "Type"), which folds unquoted names to lower case; MySQL keeps the case as written.',
      'MySQL IF() becomes CASE WHEN in PostgreSQL.',
    ],
    practice: 'Also return, for every node, how many nodes report to it directly.',
  },
};
