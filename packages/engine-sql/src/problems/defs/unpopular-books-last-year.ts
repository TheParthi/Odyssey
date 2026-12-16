import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select b.book_id, b.name
from books b
left join orders o
  on o.book_id = b.book_id and o.dispatch_date >= date '2018-06-23'
where b.available_from < date '2019-05-23'
group by b.book_id, b.name
having coalesce(sum(o.quantity), 0) < 10
order by b.book_id;`;

export const unpopularBooksLastYear: SqlProblemDef = {
  id: 'unpopular-books-last-year',
  title: 'Books that sold fewer than 10 copies in the last year',
  catalogueIds: ['lc1098'],
  interpreted: false,
  area: 11,
  concepts: [
    'LEFT JOIN keeps books with no recent orders',
    'a date condition in ON instead of WHERE',
    'COALESCE turns a missing sum into 0',
    'HAVING on an aggregate',
    'fixed “today” date windows',
  ],
  tables: [
    {
      name: 'books',
      meaning: 'Titles an independent online bookshop lists for sale.',
      columns: [
        { name: 'book_id', type: 'integer', primaryKey: true, meaning: 'Catalogue number of the title.' },
        { name: 'name', type: 'text', meaning: 'The book’s title as shown in the shop.' },
        { name: 'available_from', type: 'date', meaning: 'The first day the title could be ordered.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'Customer orders, one row per dispatched parcel of a single title.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'book_id', type: 'integer', references: 'books.book_id', meaning: 'The title that was ordered.' },
        { name: 'quantity', type: 'integer', meaning: 'How many copies were in the parcel.' },
        { name: 'dispatch_date', type: 'date', meaning: 'The day the parcel left the warehouse.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Book 1 sold 4 copies in the year, book 4 sold only before the window, book 5 sold 3 in the window and 9 before it; all three are unpopular. Book 2 sold 12 and book 3 is too new to judge.',
      rows: {
        books: [
          [1, 'The Salt Road', '2016-04-11'],
          [2, 'Paper Lanterns', '2018-09-02'],
          [3, 'River of Clocks', '2019-06-01'],
          [4, 'Mangrove Letters', '2015-01-20'],
          [5, 'Quiet Engines', '2017-08-14'],
        ],
        orders: [
          [101, 1, 3, '2018-08-19'],
          [102, 1, 1, '2019-03-02'],
          [103, 2, 7, '2018-11-25'],
          [104, 2, 5, '2019-04-10'],
          [105, 4, 20, '2017-11-05'],
          [106, 5, 9, '2018-05-30'],
          [107, 5, 3, '2019-02-14'],
        ],
      },
    },
    {
      id: 'boundaries',
      name: 'Exactly one month and one year',
      why: 'Book 12 became available on 2019-05-23, exactly one month ago, so it is left out; book 11 a day earlier stays. Book 13 sold exactly 10 copies on 2018-06-23, the first day of the window, so it is not unpopular.',
      rows: {
        books: [
          [11, 'Harbour Weather', '2019-05-22'],
          [12, 'Cardamom Winters', '2019-05-23'],
          [13, 'The Ninth Lighthouse', '2018-01-01'],
          [14, 'Small Hours', '2018-01-01'],
        ],
        orders: [
          [201, 13, 10, '2018-06-23'],
          [202, 13, 50, '2018-06-22'],
          [203, 14, 6, '2018-12-12'],
          [204, 14, 3, '2019-06-02'],
        ],
      },
    },
    {
      id: 'no-unpopular',
      name: 'Nothing to flag',
      why: 'One book is only three days old and the other sold 15 copies this year, so no book is reported.',
      rows: {
        books: [
          [21, 'Tidewater', '2019-06-20'],
          [22, 'An Atlas of Rain', '2017-03-03'],
        ],
        orders: [[301, 22, 15, '2019-01-09']],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['book_id', 'name'],
      rows: [[1, 'The Salt Road'], [4, 'Mangrove Letters'], [5, 'Quiet Engines']],
    },
    boundaries: {
      columns: ['book_id', 'name'],
      rows: [[11, 'Harbour Weather'], [14, 'Small Hours']],
    },
    'no-unpopular': {
      columns: ['book_id', 'name'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the number and title of each unpopular book.',
      why: 'The report names the books the shop might discount or stop stocking.',
      how: 'In the sample the surviving groups are books 1, 4 and 5 with their titles.',
      alternatives: 'Selecting o.book_id instead would give NULL for books with no recent orders, such as book 4.',
      tradeoff: 'Take the columns from books, the table that has every title, not from the joined side.',
      when: 'Any report of “members with too little activity” after a LEFT JOIN.',
    },
    {
      line: 2,
      what: 'Reads every listed book, calling the table `b`.',
      why: 'A book with no orders at all must still be judged, so books drives the query.',
      how: 'Five books enter in the sample; book 3 is removed later by the WHERE filter.',
      alternatives: 'Starting from orders would never see books that were never ordered.',
      tradeoff: 'Start from the table that defines who can appear in the answer.',
      when: 'Reports that must consider every member of a population.',
    },
    {
      line: 3,
      what: 'Attaches each book’s orders, keeping books that have none.',
      why: 'Books with no qualifying orders sold 0 copies, which is fewer than 10.',
      how: 'Book 4’s only order is from 2017, so after the ON condition it keeps one row of NULLs.',
      alternatives: 'A correlated subquery in HAVING or WHERE can sum each book’s recent quantity directly.',
      tradeoff: 'An inner join would silently drop exactly the least popular books.',
      when: 'Counting or summing things per entity when some entities have none.',
    },
    {
      line: 4,
      what: 'Matches orders of the same book dispatched on or after 2018-06-23, one year before today.',
      why: 'Putting the date test in ON keeps the book even when all its orders are older.',
      how: 'Order 105 (2017-11-05) and order 106 (2018-05-30) fail the test; order 107 (2019-02-14) passes.',
      alternatives: "date '2019-06-23' - interval '1 year' computes the same boundary instead of a literal.",
      tradeoff: 'In WHERE the same test would remove book 4 entirely, because its NULL date fails the comparison.',
      when: 'Restricting the joined side of a LEFT JOIN without losing unmatched rows.',
    },
    {
      line: 5,
      what: 'Leaves out books that became available less than a month ago, that is on or after 2019-05-23.',
      why: 'A brand-new title has not had a fair chance to sell, so it is not judged.',
      how: 'Book 3 (available 2019-06-01) is removed; books 1, 2, 4 and 5 stay.',
      alternatives: "available_from < date '2019-06-23' - interval '1 month' states the rule rather than the date.",
      tradeoff: 'A literal is easy to read; interval arithmetic is easier to move when “today” changes.',
      when: 'Excluding recent members from a performance report.',
    },
    {
      line: 6,
      what: 'Makes one group per book, by its number and title.',
      why: 'Sales are totalled per book, and the title is selected, so both are listed.',
      how: 'Book 2’s two recent orders (7 and 5 copies) form one group.',
      alternatives: 'group by b.book_id alone is valid PostgreSQL because book_id is the key, but the trace cannot draw it.',
      tradeoff: 'Listing the title too costs nothing and works in every database.',
      when: 'Per-entity totals that also show descriptive columns.',
    },
    {
      line: 7,
      what: 'Keeps books whose recent copies add up to fewer than 10, counting no orders as 0.',
      why: 'sum over only NULLs is NULL, and NULL < 10 is not true, so COALESCE is needed.',
      how: 'Book 1: 3 + 1 = 4 passes; book 2: 7 + 5 = 12 fails; book 4: NULL becomes 0 and passes.',
      alternatives: 'having sum(o.quantity) < 10 or sum(o.quantity) is null says the same thing more verbosely.',
      tradeoff: 'COALESCE is short and makes “no sales means zero” explicit.',
      when: 'Thresholds on sums where some groups may have nothing to sum.',
    },
    {
      line: 8,
      what: 'Lists the books by number and ends the statement.',
      why: 'Any order is accepted; book order makes the result easy to compare.',
      how: 'Books 1, 4 and 5 appear in that order in the sample.',
      alternatives: 'Ordering by the copies sold would show the weakest sellers first.',
      tradeoff: 'Key order is neutral and deterministic.',
      when: 'Presenting a short list of entities to a person.',
    },
  ],
  alternatives: [
    {
      name: 'Date test inside the SUM',
      sql: `select b.book_id, b.name
from books b
left join orders o on o.book_id = b.book_id
where b.available_from < date '2019-05-23'
group by b.book_id, b.name
having coalesce(sum(case when o.dispatch_date >= date '2018-06-23' then o.quantity end), 0) < 10
order by b.book_id;`,
      verdict: 'equivalent',
      explanation: 'Every order is joined, but only recent ones contribute to the sum; older ones add NULL, which SUM ignores.',
      readability: 'Keeps the join simple and puts the whole sales rule in one place.',
      performance: 'Joins old orders too, so it handles more rows than the reference.',
      prefer: 'This when several windows (last year, last month) are summed side by side.',
    },
    {
      name: 'Date test in WHERE',
      sql: `select b.book_id, b.name
from books b
left join orders o on o.book_id = b.book_id
where b.available_from < date '2019-05-23'
  and o.dispatch_date >= date '2018-06-23'
group by b.book_id, b.name
having coalesce(sum(o.quantity), 0) < 10
order by b.book_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'boundaries'],
      explanation: 'A book with no recent orders has a NULL dispatch date after the join, and WHERE removes it, so book 4 and book 11 vanish although they sold nothing.',
      readability: 'Looks tidy, which is why the mistake is common.',
      performance: 'Filters earlier, but answers a different question.',
      prefer: 'The reference: the LEFT JOIN only helps if its conditions stay in ON.',
    },
  ],
  debugging: [
    {
      name: 'MySQL IFNULL',
      sql: `select b.book_id, b.name
from books b
left join orders o
  on o.book_id = b.book_id and o.dispatch_date >= date '2018-06-23'
where b.available_from < date '2019-05-23'
group by b.book_id, b.name
having ifnull(sum(o.quantity), 0) < 10;`,
      errorPattern: 'function ifnull\\(bigint, integer\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`ifnull(sum(o.quantity), 0)` in HAVING.',
      why: 'IFNULL is MySQL’s two-argument null replacement; PostgreSQL only has the standard COALESCE.',
      diagnose: 'A “function ifnull(bigint, integer) does not exist” error.',
      fix: 'Write `coalesce(sum(o.quantity), 0)`.',
      prevent: 'Use COALESCE everywhere; it is standard SQL and works in MySQL too.',
    },
    {
      name: 'No COALESCE',
      sql: `select b.book_id, b.name
from books b
left join orders o
  on o.book_id = b.book_id and o.dispatch_date >= date '2018-06-23'
where b.available_from < date '2019-05-23'
group by b.book_id, b.name
having sum(o.quantity) < 10
order by b.book_id;`,
      errorPattern: null,
      differsOn: ['sample', 'boundaries'],
      what: 'No error, but books that sold nothing in the year are missing, such as book 4 and book 11.',
      where: '`having sum(o.quantity) < 10`.',
      why: 'Their sum is NULL, and NULL < 10 is unknown, which HAVING treats as false.',
      diagnose: 'The books with zero recent sales, the least popular of all, are absent from the list.',
      fix: 'Wrap the sum: `coalesce(sum(o.quantity), 0) < 10`.',
      prevent: 'After a LEFT JOIN, ask what each aggregate returns for a group of only NULLs.',
    },
  ],
  experiments: [
    {
      name: 'Book 1 sells six more copies',
      hypothesis: 'A recent order of 6 copies lifts book 1 from 4 to 10 copies, so it is no longer unpopular.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, book_id, quantity, dispatch_date) values (108, 1, 6, '2019-05-30')"],
      why: '3 + 1 + 6 = 10, and the rule is fewer than 10, so 10 is not enough to be listed.',
      conclusion: 'The threshold is strict: exactly 10 copies is popular enough.',
      changesResult: true,
    },
    {
      name: 'Write the window with interval arithmetic',
      hypothesis: 'Deriving both boundaries from today with intervals gives the same books as the literal dates.',
      caseId: 'boundaries',
      before: REFERENCE,
      after: `select b.book_id, b.name
from books b
left join orders o
  on o.book_id = b.book_id and o.dispatch_date >= date '2019-06-23' - interval '1 year'
where b.available_from < date '2019-06-23' - interval '1 month'
group by b.book_id, b.name
having coalesce(sum(o.quantity), 0) < 10
order by b.book_id;`,
      why: "date '2019-06-23' - interval '1 year' is 2018-06-23 00:00 and minus one month is 2019-05-23 00:00, the same edges.",
      conclusion: 'Intervals make the rule readable and movable; the dates they produce match the literals exactly.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'An independent online bookshop wants to spot titles that are not selling, so it can discount them or stop restocking. Today is taken to be 2019-06-23.',
    statement: 'Return book_id and name of every book that sold fewer than 10 copies in the last year (dispatched on or after 2018-06-23), leaving out books that have been available for less than one month (available on or after 2019-05-23). Books with no orders count as 0 copies. Any order is accepted.',
    objective: 'Keep unmatched books with a LEFT JOIN whose date filter sits in ON, then compare a COALESCEd sum with a threshold in HAVING.',
    assumptions: [
      'Today is fixed at 2019-06-23, and no order is dispatched after today.',
      '“The last year” starts on 2018-06-23 and includes that day.',
      '“Available for less than one month” means available_from on or after 2019-05-23, so a book listed exactly one month ago is left out.',
    ],
    intuition: 'For each old-enough book, add up the copies dispatched in the window; a book with no such orders sold 0. Keep the books whose total stays under 10.',
    construction: [
      'Start from books and drop titles available on or after 2019-05-23.',
      'LEFT JOIN orders on the book and on a dispatch date in the window.',
      'Group per book and sum the quantities.',
      'Keep groups whose COALESCEd sum is below 10.',
    ],
    processing: 'FROM books → LEFT JOIN orders (same book, recent dispatch) → WHERE old enough → GROUP BY book → HAVING sum < 10 → SELECT → ORDER BY.',
    complexity: 'One join and one grouping pass, about O(b + o) with hashing; both tables are read once.',
    mistakes: [
      'Putting the dispatch-date test in WHERE, which drops books with no recent orders.',
      'Forgetting COALESCE, so a NULL sum fails the comparison.',
      'Using <= 10 instead of < 10.',
      'Using IFNULL or DATE_SUB from MySQL.',
    ],
    hints: [
      'What does SUM return when a book has no matching orders?',
      'Where must a condition on the right table of a LEFT JOIN go to keep unmatched rows?',
      'Which day is exactly one month before 2019-06-23?',
    ],
    edgeCases: [
      'A book with no orders at all: 0 copies, reported if old enough.',
      'A book whose orders are all older than a year: also 0.',
      'Exactly 10 copies: not reported.',
      'Available exactly one month ago: left out.',
      'No unpopular books: an empty result.',
    ],
    postgresNotes: [
      "MySQL’s DATE_SUB('2019-06-23', INTERVAL 1 YEAR) becomes date '2019-06-23' - interval '1 year' in PostgreSQL.",
      'MySQL’s IFNULL becomes COALESCE, which takes any number of arguments.',
      'Subtracting an interval from a date gives a timestamp in PostgreSQL; comparing it with a date column still works.',
    ],
    practice: 'Also return how many copies each unpopular book sold in the window, showing 0 for books with no recent orders.',
  },
};
