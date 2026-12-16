import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.sub_id as post_id, count(distinct c.sub_id) as number_of_comments
from submissions p
left join submissions c on c.parent_id = p.sub_id
where p.parent_id is null
group by p.sub_id
order by p.sub_id;`;

export const distinctCommentsPerPost: SqlProblemDef = {
  id: 'distinct-comments-per-post',
  title: 'Distinct comments on every post',
  catalogueIds: ['lc1241'],
  interpreted: false,
  area: 11,
  concepts: ['self-join from posts to their comments', 'LEFT JOIN keeps posts with no comments', 'COUNT(DISTINCT …) ignores duplicate rows', 'IS NULL, not = NULL'],
  tables: [
    {
      name: 'submissions',
      meaning: 'A community gardening forum’s export of posts and comments in one table. The export has no key and sometimes repeats a row.',
      columns: [
        { name: 'sub_id', type: 'integer', meaning: 'Number of the post or comment.' },
        { name: 'parent_id', type: 'integer', nullable: true, meaning: 'NULL for a post; for a comment, the sub_id of the post it replies to.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Post 101 has comments 201 and 202, and 202 was exported twice; post 102 has one comment; post 103 has none and must show 0.',
      rows: {
        submissions: [
          [101, null],
          [102, null],
          [201, 101],
          [202, 101],
          [203, 102],
          [103, null],
          [202, 101],
        ],
      },
    },
    {
      id: 'duplicates-and-strays',
      name: 'Repeated post, repeated comment, stray comment',
      why: 'Post 300 appears twice and comment 301 appears twice, yet 300 has exactly 2 distinct comments; comment 320 replies to post 330, which is not in the export, so it is not reported; post 310 has none.',
      rows: {
        submissions: [
          [300, null],
          [301, 300],
          [300, null],
          [302, 300],
          [301, 300],
          [310, null],
          [320, 330],
        ],
      },
    },
    {
      id: 'comments-only',
      name: 'Only comments in the export',
      why: 'The export holds two comments but no posts at all, so there is no post to report and the answer is empty.',
      rows: {
        submissions: [
          [401, 500],
          [402, 500],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['post_id', 'number_of_comments'],
      rows: [[101, 2], [102, 1], [103, 0]],
    },
    'duplicates-and-strays': {
      columns: ['post_id', 'number_of_comments'],
      rows: [[300, 2], [310, 0]],
    },
    'comments-only': {
      columns: ['post_id', 'number_of_comments'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each post’s number and how many different comments it received.',
      why: 'Duplicated export rows must not count twice, so the count is of distinct comment numbers.',
      how: 'Post 101 joins to 201, 202 and 202 again; count(distinct c.sub_id) gives 2, not 3.',
      alternatives: 'Removing duplicates first with SELECT DISTINCT in a derived table, then counting, is equivalent.',
      tradeoff: 'COUNT(DISTINCT …) is shortest; de-duplicating first is clearer when other columns also repeat.',
      when: 'Counting real things in data that may contain repeated rows.',
    },
    {
      line: 2,
      what: 'Reads the submissions as the post side, calling it p.',
      why: 'The answer is one row per post, so posts drive the query.',
      how: 'All seven sample rows are read; the WHERE below keeps the post rows.',
      alternatives: 'A separate posts table would remove the need for a self-join, but the schema has one table.',
      tradeoff: 'One table for two roles needs two aliases to keep the roles apart.',
      when: 'Hierarchies stored in a single table with a parent column.',
    },
    {
      line: 3,
      what: 'Attaches every comment row whose parent is this submission, keeping submissions without any.',
      why: 'A LEFT JOIN keeps post 103, which has no comments, with one NULL comment row.',
      how: 'Post 101 gets three comment rows (201, 202, 202); post 103 gets one row of NULLs.',
      alternatives: 'A correlated subquery in the SELECT list could count the comments per post instead.',
      tradeoff: 'The join reads the table twice in one pass; the subquery runs once per post.',
      when: 'Counting children per parent where some parents have no children.',
    },
    {
      line: 4,
      what: 'Keeps only rows whose own parent is NULL, that is, the posts.',
      why: 'Comments must not be listed as if they were posts.',
      how: 'Rows 201, 202 and 203 are dropped as post candidates; 101, 102 and 103 remain.',
      alternatives: 'Putting this test in the ON clause would keep comments as zero-comment posts.',
      tradeoff: 'A condition about the left table belongs in WHERE after a LEFT JOIN.',
      when: 'Filtering the preserved side of an outer join.',
    },
    {
      line: 5,
      what: 'Makes one group per post number, merging duplicated post rows.',
      why: 'A post exported twice must still appear once in the answer.',
      how: 'In the edge case the two rows for post 300 fall into one group.',
      alternatives: 'Selecting DISTINCT posts first in a derived table would also merge the duplicates.',
      tradeoff: 'GROUP BY does the merging and the counting in the same step.',
      when: 'Per-entity counts when the entity rows themselves may repeat.',
    },
    {
      line: 6,
      what: 'Lists posts by number and ends the statement.',
      why: 'The question asks for the posts in ascending post_id order.',
      how: 'The sample prints 101, 102 and 103 in that order.',
      alternatives: 'order by post_id uses the output alias for the same column.',
      tradeoff: 'Post numbers are unique after grouping, so the order is fully determined.',
      when: 'Presenting a per-entity list in a stable order.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated count per distinct post',
      sql: `select distinct s.sub_id as post_id,
       (select count(distinct c.sub_id) from submissions c where c.parent_id = s.sub_id) as number_of_comments
from submissions s
where s.parent_id is null
order by post_id;`,
      verdict: 'equivalent',
      explanation: 'DISTINCT merges duplicated posts, and the subquery counts distinct comments for each; a post with none counts 0 without any join.',
      readability: 'Reads like the question: for each post, count its comments.',
      performance: 'One subquery per post row; an index on parent_id keeps it fast.',
      prefer: 'This when you find subqueries easier to read; the join when you want one grouping pass.',
    },
    {
      name: 'Plain COUNT without DISTINCT',
      sql: `select p.sub_id as post_id, count(c.sub_id) as number_of_comments
from submissions p
left join submissions c on c.parent_id = p.sub_id
where p.parent_id is null
group by p.sub_id
order by p.sub_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'duplicates-and-strays'],
      explanation: 'Every repeated comment row counts again, and a repeated post doubles all its comment rows.',
      readability: 'Looks natural, which is why the duplicates are easy to miss.',
      performance: 'Slightly cheaper: no de-duplication per group.',
      prefer: 'The reference: the question counts distinct comments.',
    },
  ],
  debugging: [
    {
      name: 'Post test in the ON clause',
      sql: `select p.sub_id as post_id, count(distinct c.sub_id) as number_of_comments
from submissions p
left join submissions c on c.parent_id = p.sub_id and p.parent_id is null
group by p.sub_id
order by p.sub_id;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicates-and-strays', 'comments-only'],
      what: 'No error, but every comment is also listed as a post with 0 comments.',
      where: '`and p.parent_id is null` inside the LEFT JOIN’s ON.',
      why: 'A LEFT JOIN never removes left rows; a failed ON condition only gives them NULL partners.',
      diagnose: 'Comment numbers such as 201 appear in post_id with a count of 0.',
      fix: 'Move the post test to WHERE.',
      prevent: 'After a LEFT JOIN, filter the left table in WHERE and the right table in ON.',
    },
    {
      name: 'Comparing with = NULL',
      sql: `select p.sub_id as post_id, count(distinct c.sub_id) as number_of_comments
from submissions p
left join submissions c on c.parent_id = p.sub_id
where p.parent_id = null
group by p.sub_id
order by p.sub_id;`,
      errorPattern: null,
      differsOn: ['sample', 'duplicates-and-strays'],
      what: 'No error and no rows at all.',
      where: '`p.parent_id = null`.',
      why: 'Any comparison with NULL is unknown, never true, so WHERE drops every row.',
      diagnose: 'An empty result even though posts clearly exist.',
      fix: 'Write `p.parent_id is null`.',
      prevent: 'Test for missing values only with IS NULL or IS NOT NULL.',
    },
    {
      name: 'MySQL IFNULL around the count',
      sql: `select p.sub_id as post_id, ifnull(count(distinct c.sub_id), 0) as number_of_comments
from submissions p
left join submissions c on c.parent_id = p.sub_id
where p.parent_id is null
group by p.sub_id;`,
      errorPattern: 'function ifnull\\(bigint, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(…)`.',
      why: 'IFNULL is MySQL; PostgreSQL spells it COALESCE. Here it is not even needed, because COUNT never returns NULL.',
      diagnose: 'The error names a function ifnull(bigint, integer) that does not exist.',
      fix: 'Drop the wrapper; count(distinct c.sub_id) is already 0 for a post with no comments.',
      prevent: 'Remember that COUNT returns 0 for an empty group while SUM returns NULL.',
    },
  ],
  experiments: [
    {
      name: 'Export comment 203 a second time',
      hypothesis: 'Another copy of an existing comment row does not change any count.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into submissions (sub_id, parent_id) values (203, 102)'],
      why: 'Post 102 still has only one distinct comment number, 203.',
      conclusion: 'COUNT(DISTINCT …) makes the answer immune to repeated export rows.',
      changesResult: false,
    },
    {
      name: 'Someone finally comments on post 103',
      hypothesis: 'A new comment 204 on post 103 moves its count from 0 to 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into submissions (sub_id, parent_id) values (204, 103)'],
      why: 'The LEFT JOIN now finds a real comment row for 103 instead of a NULL row.',
      conclusion: 'A post with no comments is counted 0 because COUNT skips the NULL from the LEFT JOIN.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A community gardening forum exports its posts and comments into one table to see which posts start conversations. The export tool sometimes writes a row twice.',
    statement: 'Posts have a NULL parent_id; comments have the sub_id of the post they reply to. For every post, return post_id and number_of_comments, the number of distinct comments on it, counting a repeated post only once and showing 0 for posts with no comments. Order by post_id.',
    objective: 'Self-join a table to itself with a LEFT JOIN, filter the post side in WHERE, and count distinct children.',
    assumptions: ['A comment whose parent is not a post in the table is ignored, because only posts are reported.', 'Comments reply to posts, not to other comments.', 'Identical rows are copies of the same submission.'],
    intuition: 'Treat the table as two lists: posts (no parent) and comments (with a parent). Match each post to the comments pointing at it and count the different comment numbers.',
    construction: ['Read submissions as p.', 'LEFT JOIN submissions as c where c.parent_id = p.sub_id.', 'Keep p rows with parent_id IS NULL.', 'Group by p.sub_id and count distinct c.sub_id.', 'Order by post id.'],
    processing: 'FROM submissions p → LEFT JOIN submissions c → WHERE p.parent_id IS NULL → GROUP BY p.sub_id → COUNT(DISTINCT c.sub_id) → SELECT → ORDER BY.',
    complexity: 'The self-join is about posts × comments per post; one grouping pass with a distinct count per group.',
    mistakes: ['Counting without DISTINCT, so copies inflate the count.', 'Putting the post test in ON, so comments appear as posts.', 'Writing = NULL instead of IS NULL.', 'An inner join that loses posts with no comments.'],
    hints: ['Which rows are posts, and how do you test that in SQL?', 'What happens to post 101’s count if comment 202 appears twice?', 'What does COUNT return for a group whose only row is a NULL?'],
    edgeCases: ['A post with no comments: 0.', 'A repeated post: listed once.', 'A repeated comment: counted once.', 'A comment to a post that does not exist: ignored.', 'No posts: empty.'],
    postgresNotes: ['MySQL’s IFNULL is COALESCE in PostgreSQL, and around COUNT it is unnecessary anyway.', 'Both databases treat = NULL as unknown; only IS NULL finds missing values.'],
    practice: 'Also return the number of comment rows including copies, so the forum can see how many duplicates the export wrote per post.',
  },
};
