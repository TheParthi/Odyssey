import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct author_id as id
from views
where author_id = viewer_id
order by id;`;

export const selfViewingAuthors: SqlProblemDef = {
  id: 'self-viewing-authors',
  title: 'Authors who read their own articles',
  catalogueIds: ['lc1148'],
  interpreted: false,
  area: 13,
  concepts: ['comparing two columns of one row', 'SELECT DISTINCT', 'duplicate rows in a log'],
  tables: [
    {
      name: 'views',
      meaning: 'A log of article views on a blogging site. The log has no key: the same view can be recorded twice.',
      columns: [
        { name: 'article_id', type: 'integer', meaning: 'The article viewed.' },
        { name: 'author_id', type: 'integer', meaning: 'Who wrote the article.' },
        { name: 'viewer_id', type: 'integer', meaning: 'Who viewed it.' },
        { name: 'view_date', type: 'date', meaning: 'Day of the view.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Author 7 viewed their own article on two days, and one of those views was logged twice; they must be listed once. Author 4 viewed their own article once. Author 3 was only read by others.',
      rows: {
        views: [
          [1, 3, 5, '2026-08-01'],
          [1, 3, 6, '2026-08-02'],
          [2, 7, 7, '2026-08-01'],
          [2, 7, 7, '2026-08-01'],
          [3, 7, 7, '2026-08-04'],
          [4, 4, 4, '2026-08-03'],
          [4, 4, 1, '2026-08-03'],
        ],
      },
    },
    {
      id: 'nobody',
      name: 'Nobody reads themselves',
      why: 'Every view is by someone other than the author, so the answer is empty.',
      rows: {
        views: [
          [5, 2, 9, '2026-09-01'],
          [6, 9, 2, '2026-09-01'],
        ],
      },
    },
    {
      id: 'every-author',
      name: 'Every author',
      why: 'Both authors read their own work; the ids come back sorted and once each.',
      rows: {
        views: [
          [8, 12, 12, '2026-09-05'],
          [9, 11, 11, '2026-09-06'],
          [9, 11, 11, '2026-09-07'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: { columns: ['id'], rows: [[4], [7]] },
    nobody: { columns: ['id'], rows: [] },
    'every-author': { columns: ['id'], rows: [[11], [12]] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying author id once, under the heading id.',
      why: 'The question asks which authors did it, not how often.',
      how: 'DISTINCT removes repeated ids after the filter: author 7 has three matching rows and is returned once.',
      alternatives: '`group by author_id` gives the same rows and allows `count(*)` per author.',
      tradeoff: 'DISTINCT is shortest for “which”; GROUP BY is needed for “how many”.',
      when: 'Listing the members of a set drawn from a log with repeats.',
    },
    {
      line: 2,
      what: 'Reads the whole view log, row by row.',
      why: 'Every view is a candidate.',
      how: 'All rows, duplicates included, go on to WHERE.',
      alternatives: 'There is no other source of views.',
      tradeoff: 'Nothing to weigh: the log is the only record of views.',
      when: 'Reading an append-only event log.',
    },
    {
      line: 3,
      what: 'Keeps the views where the viewer is the author.',
      why: 'That is what reading one’s own article means.',
      how: 'The comparison is between two columns of the same row; rows with any other viewer are dropped.',
      alternatives: '`where viewer_id = author_id` is the same test written the other way round.',
      tradeoff: 'Nothing to weigh: equality reads the same both ways.',
      when: 'Finding rows where two attributes coincide (a person paying themselves, a reply to oneself).',
    },
    {
      line: 4,
      what: 'Sorts the ids in ascending order and ends the statement.',
      why: 'The answer is asked for in ascending id order.',
      how: 'ORDER BY can use the output name id.',
      alternatives: '`order by author_id` sorts by the source column and gives the same order.',
      tradeoff: 'The output name is what the reader sees; either works.',
      when: 'Any list of ids read by a person.',
    },
  ],
  alternatives: [
    {
      name: 'GROUP BY instead of DISTINCT',
      sql: `select author_id as id
from views
where author_id = viewer_id
group by author_id
order by id;`,
      verdict: 'equivalent',
      explanation: 'One group per author leaves one row per author, just like DISTINCT.',
      readability: 'Slightly longer; ready for a count per author.',
      performance: 'Both de-duplicate with a sort or a hash.',
      prefer: 'DISTINCT for this question.',
    },
  ],
  debugging: [
    {
      name: 'No DISTINCT',
      sql: `select author_id as id
from views
where author_id = viewer_id
order by id;`,
      errorPattern: null,
      differsOn: ['sample', 'every-author'],
      what: 'No error; some authors appear several times.',
      where: 'The select list: DISTINCT is missing.',
      why: 'Every matching view is a row; author 7 has three of them.',
      diagnose: 'Repeated ids in a “which” question mean the rows were not de-duplicated.',
      fix: 'Add DISTINCT.',
      prevent: 'Ask whether the source can repeat before returning one of its columns as a set.',
    },
    {
      name: 'Misspelt column',
      sql: `select distinct author_id as id
from views
where author_id = viewer
order by id;`,
      errorPattern: 'column "viewer" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE: `viewer`.',
      why: 'The column is called viewer_id.',
      diagnose: 'The message names the unknown column; compare it with the table definition.',
      fix: 'Write `viewer_id`.',
      prevent: 'Check column names in the schema panel.',
    },
  ],
  experiments: [
    {
      name: 'Rows, then a set',
      hypothesis: 'Without DISTINCT, author 7 appears three times.',
      caseId: 'sample',
      before: `select author_id as id
from views
where author_id = viewer_id
order by id;`,
      after: REFERENCE,
      why: 'Three of author 7’s rows pass the filter: two days, one of them logged twice.',
      conclusion: 'DISTINCT turns matching rows into a set of authors.',
      changesResult: true,
    },
    {
      name: 'Another duplicate',
      hypothesis: 'Logging author 4’s self-view again changes nothing in the answer.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into views (article_id, author_id, viewer_id, view_date) values (4, 4, 4, '2026-08-03')"],
      why: 'Author 4 was already in the set; another copy of the same fact adds nothing.',
      conclusion: 'A set answer is immune to duplicate rows.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A blogging site wants to know which authors look at their own articles, to leave those views out of its popularity figures.',
    statement: 'Return, in ascending order and without repeats, the id of every author who viewed at least one of their own articles.',
    objective: 'Compare two columns of the same row, and remove repeats with DISTINCT.',
    assumptions: ['The log may contain exact duplicate rows.', 'Ids are never NULL.'],
    intuition: 'A self-view is a row whose author and viewer are the same person; collect those people once each.',
    construction: ['Filter rows with author_id = viewer_id.', 'Look at the result: author 7 repeats.', 'Add DISTINCT.', 'Sort.'],
    processing: 'Logically: FROM views → WHERE author = viewer → SELECT author_id → DISTINCT → ORDER BY id.',
    complexity: 'One scan plus de-duplication: about O(n log n).',
    mistakes: ['Forgetting DISTINCT.', 'Misnaming viewer_id.', 'Counting views when the question asks for authors.'],
    hints: ['What is true of a row where someone reads their own article?', 'Can an author match more than once?'],
    edgeCases: ['Duplicate log rows.', 'An author who reads their own work on several days.', 'Nobody reads themselves: empty answer.'],
    practice: 'For each author, count how many of their articles they viewed themselves.',
  },
};
