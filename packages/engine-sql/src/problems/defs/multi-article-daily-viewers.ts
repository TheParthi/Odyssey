import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select distinct viewer_id as id
from views
group by viewer_id, view_date
having count(distinct article_id) > 1
order by id;`;

export const multiArticleDailyViewers: SqlProblemDef = {
  id: 'multi-article-daily-viewers',
  title: 'Readers who opened several articles in one day',
  catalogueIds: ['lc1149'],
  interpreted: false,
  area: 10,
  concepts: ['GROUP BY two columns', 'HAVING with COUNT(DISTINCT)', 'DISTINCT after grouping', 'duplicate rows in a log'],
  tables: [
    {
      name: 'views',
      meaning: 'Article views on a local-news website. The log has no key and can repeat a row.',
      columns: [
        { name: 'article_id', type: 'integer', meaning: 'The article that was opened.' },
        { name: 'author_id', type: 'integer', meaning: 'The journalist who wrote the article.' },
        { name: 'viewer_id', type: 'integer', meaning: 'The reader who opened it; may be the author.' },
        { name: 'view_date', type: 'date', meaning: 'The day of the view.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Reader 3 read two articles on 2 June; reader 6 did so on two different days but is listed once. Reader 5 read one article twice in a day, and another the next day, so does not qualify.',
      rows: {
        views: [
          [11, 70, 3, '2025-06-02'],
          [12, 71, 3, '2025-06-02'],
          [13, 72, 5, '2025-06-02'],
          [13, 72, 5, '2025-06-02'],
          [14, 70, 5, '2025-06-03'],
          [11, 70, 6, '2025-06-02'],
          [13, 72, 6, '2025-06-02'],
          [14, 70, 6, '2025-06-02'],
          [11, 70, 6, '2025-06-04'],
          [12, 71, 6, '2025-06-04'],
          [12, 71, 2, '2025-06-03'],
          [14, 70, 70, '2025-06-03'],
        ],
      },
    },
    {
      id: 'duplicate-views',
      name: 'Repeated views of one article',
      why: 'Reader 8 opened article 21 three times on one day and qualifies nowhere; reader 9 read two articles but on different days. Readers 1 and 4 each read two articles on one day.',
      rows: {
        views: [
          [21, 80, 8, '2025-07-14'],
          [21, 80, 8, '2025-07-14'],
          [21, 80, 8, '2025-07-14'],
          [21, 80, 9, '2025-07-14'],
          [22, 81, 9, '2025-07-15'],
          [22, 81, 4, '2025-07-15'],
          [23, 81, 4, '2025-07-15'],
          [21, 80, 1, '2025-07-16'],
          [23, 81, 1, '2025-07-16'],
        ],
      },
    },
    {
      id: 'one-a-day',
      name: 'Everyone reads one article a day',
      why: 'Every reader opens at most one distinct article per day, so nobody qualifies and the answer is empty.',
      rows: {
        views: [
          [31, 90, 5, '2025-08-01'],
          [32, 90, 5, '2025-08-02'],
          [31, 90, 6, '2025-08-01'],
          [31, 90, 6, '2025-08-01'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['id'],
      rows: [[3], [6]],
    },
    'duplicate-views': {
      columns: ['id'],
      rows: [[1], [4]],
    },
    'one-a-day': {
      columns: ['id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying reader once, named id.',
      why: 'A reader can qualify on several days, which would give several groups and so several rows.',
      how: 'Reader 6 qualifies on 2 June and on 4 June; DISTINCT folds the two rows into one.',
      alternatives: 'Grouping the outer result by viewer_id again, through a subquery, would also remove repeats.',
      tradeoff: 'DISTINCT after GROUP BY is short; it runs after HAVING, so it never hides a qualifying day.',
      when: 'Listing entities that meet a condition in at least one of their groups.',
    },
    {
      line: 2,
      what: 'Reads the article-view log, one row per view.',
      why: 'Readers, articles and days all live in this table.',
      how: 'Twelve rows in the sample, including one exact duplicate for reader 5.',
      alternatives: 'There is no other source for views.',
      tradeoff: 'A keyless log forces us to think about duplicates in every count.',
      when: 'Behaviour questions asked of a raw event log.',
    },
    {
      line: 3,
      what: 'Makes one group per reader per day.',
      why: 'The condition is about articles read by one reader on one date.',
      how: 'Reader 6 gets two groups: 2 June with three rows and 4 June with two rows.',
      alternatives: 'A self-join of views on the same viewer and date with different articles finds the same pairs.',
      tradeoff: 'Grouping scales linearly; a self-join produces a pair for every two views of a reader on a day.',
      when: 'Whenever a rule says “on the same day” or “in the same period”.',
    },
    {
      line: 4,
      what: 'Keeps reader-days with more than one different article.',
      why: 'Opening the same article twice is not reading two articles, so COUNT must be DISTINCT.',
      how: 'Reader 5 on 2 June has two rows but one distinct article (13), so the group is dropped.',
      alternatives: 'min(article_id) <> max(article_id) is the same test without DISTINCT.',
      tradeoff: 'COUNT(DISTINCT) states the rule; the min/max trick is cheaper but needs a comment.',
      when: 'Thresholds on how many different things a group contains.',
    },
    {
      line: 5,
      what: 'Sorts readers by id, smallest first.',
      why: 'The answer is required in ascending id order.',
      how: 'Readers 3 and 6 come out as 3 then 6.',
      alternatives: 'order by 1 sorts by the first column the same way.',
      tradeoff: 'Naming the column is clearer than a position number.',
      when: 'Any result whose order is part of the answer.',
    },
  ],
  alternatives: [
    {
      name: 'EXISTS another article that day',
      sql: `select v.viewer_id as id
from views v
where exists (select 1 from views w
              where w.viewer_id = v.viewer_id
                and w.view_date = v.view_date
                and w.article_id <> v.article_id)
group by v.viewer_id
order by id;`,
      verdict: 'equivalent',
      explanation: 'A view qualifies if the same reader viewed a different article on the same day; grouping by reader lists each one once.',
      readability: 'Reads as the rule in words, but needs a correlated subquery.',
      performance: 'Probes the table once per row; fine with an index on (viewer_id, view_date).',
      prefer: 'The reference for clarity; this when you also want the qualifying views themselves.',
    },
    {
      name: 'Counting views instead of articles',
      sql: `select distinct viewer_id as id
from views
group by viewer_id, view_date
having count(article_id) > 1
order by id;`,
      verdict: 'differs',
      differsOn: ['sample', 'duplicate-views', 'one-a-day'],
      explanation: 'A reader who opened one article twice in a day now qualifies: reader 5 in the sample, reader 8 in the duplicates case and reader 6 in the one-a-day case.',
      readability: 'One word shorter.',
      performance: 'The same.',
      prefer: 'The reference: the question is about distinct articles.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting DISTINCT',
      sql: `select viewer_id as id
from views
group by viewer_id, view_date
having count(distinct article_id) > 1
order by id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but reader 6 appears twice.',
      where: 'The SELECT list returns one row per group, and groups are reader-days.',
      why: 'Reader 6 qualifies on two days, so there are two qualifying groups.',
      diagnose: 'Repeated ids in a list that should be unique.',
      fix: 'Add DISTINCT to the SELECT.',
      prevent: 'Check the grain: when grouping by more columns than you return, repeats are possible.',
    },
    {
      name: 'An aggregate in WHERE',
      sql: `select distinct viewer_id as id
from views
where count(distinct article_id) > 1
group by viewer_id, view_date
order by id;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: '`where count(distinct article_id) > 1`.',
      why: 'WHERE filters single rows before groups exist, so it cannot count anything.',
      diagnose: 'An “aggregate functions are not allowed in WHERE” error.',
      fix: 'Move the condition to HAVING, after GROUP BY.',
      prevent: 'Conditions on counts, sums and averages belong in HAVING.',
    },
  ],
  experiments: [
    {
      name: 'Reader 2 opens a second article the same day',
      hypothesis: 'Viewing article 14 on 3 June, next to article 12, makes reader 2 qualify.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into views (article_id, author_id, viewer_id, view_date) values (14, 70, 2, '2025-06-03')"],
      changesResult: true,
      why: 'Reader 2 on 3 June now has articles 12 and 14: two distinct articles.',
      conclusion: 'The list becomes 2, 3, 6.',
    },
    {
      name: 'Reader 3 opens article 11 again',
      hypothesis: 'A repeat view by a reader who already qualifies does not change the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into views (article_id, author_id, viewer_id, view_date) values (11, 70, 3, '2025-06-02')"],
      changesResult: false,
      why: 'Reader 3 still read the same two distinct articles that day.',
      conclusion: 'COUNT(DISTINCT) ignores repeats, and DISTINCT keeps reader 3 once.',
    },
  ],
  teaching: {
    scenario: 'A local-news website wants to find its most engaged readers: people who opened more than one different article on the same day.',
    statement: 'Return, as a single column id, every viewer who viewed more than one distinct article on the same date. Each viewer appears once, sorted by id ascending.',
    objective: 'Group by two columns, filter groups with HAVING and COUNT(DISTINCT), then remove repeats with DISTINCT.',
    assumptions: ['Repeated rows are repeated views of the same article and do not count twice.', 'Authors viewing their own articles count like any reader.'],
    intuition: 'Bucket the log by reader and day; any bucket holding two or more different articles marks its reader as engaged, and each reader is reported once.',
    construction: ['Group views by viewer_id and view_date.', 'Keep groups whose distinct article count is above 1.', 'Return the viewer once with DISTINCT.', 'Sort by id.'],
    processing: 'FROM views → GROUP BY viewer, date → HAVING count(distinct article) > 1 → SELECT viewer_id → DISTINCT → ORDER BY id.',
    complexity: 'One grouping pass over the log plus distinct counting, about O(n log n).',
    mistakes: ['Counting rows instead of distinct articles.', 'Leaving out DISTINCT, so readers qualifying on several days repeat.', 'Putting the count in WHERE.'],
    hints: ['What one bucket should the rule look inside?', 'Is opening one article twice “more than one article”?', 'How many rows does a reader who qualifies on two days produce?'],
    edgeCases: ['Exact duplicate rows.', 'Two articles on different days do not qualify.', 'A reader who qualifies on several days.', 'Nobody qualifies: empty.'],
    postgresNotes: [
      'This query runs unchanged in MySQL and PostgreSQL; the one portability point is that PostgreSQL requires every non-aggregated SELECT column to be in GROUP BY, which viewer_id is.',
      'ORDER BY id may use the output alias in both databases, because ORDER BY runs after SELECT.',
    ],
    practice: 'Also return, for each qualifying reader, the number of days on which they read more than one article.',
  },
};
