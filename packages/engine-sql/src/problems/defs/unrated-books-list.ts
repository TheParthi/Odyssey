import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select book_id, title, author, published_year
from books
where rating is null
order by book_id;`;

export const unratedBooksList: SqlProblemDef = {
  id: 'unrated-books-list',
  title: 'Books nobody has rated yet',
  catalogueIds: ['lc3358'],
  interpreted: false,
  area: 6,
  concepts: ['IS NULL tests for a missing value', '= NULL is never true', 'a zero rating is not a missing rating', 'ORDER BY the key'],
  tables: [
    {
      name: 'books',
      meaning: 'The catalogue of a community library, with the average reader rating once a book has been rated.',
      columns: [
        { name: 'book_id', type: 'integer', primaryKey: true, meaning: 'Catalogue number of the book.' },
        { name: 'title', type: 'text', meaning: 'Title of the book.' },
        { name: 'author', type: 'text', meaning: 'Author of the book.' },
        { name: 'published_year', type: 'integer', meaning: 'Year the book was first published.' },
        { name: 'rating', type: 'numeric(3,1)', nullable: true, meaning: 'Average reader rating from 0.0 to 5.0; NULL while no reader has rated the book.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two of the five books have no rating yet and are listed in catalogue order; the three rated books are left out.',
      rows: {
        books: [
          [12, 'River of Lanterns', 'Meera Pillai', 2016, 4.3],
          [15, 'The Salt Road', 'Tomas Ekberg', 2021, null],
          [18, 'Quiet Engines', 'Ada Okafor', 2009, 3.8],
          [21, 'Monsoon Ledger', 'Kiran Rao', 2023, null],
          [24, 'A Map of Small Hours', 'Lena Fischer', 2018, 4.9],
        ],
      },
    },
    {
      id: 'zero-is-a-rating',
      name: 'A zero rating is still a rating',
      why: 'Book 33 has a rating of 0.0, which is a real (very low) rating, not a missing one, so only book 31 is listed.',
      rows: {
        books: [
          [33, 'Paper Kites', 'Sam Hollis', 2020, 0.0],
          [31, 'Northern Glass', 'Ingrid Lund', 2015, null],
          [35, 'The Long Tide', 'Paolo Ricci', 2012, 2.5],
        ],
      },
    },
    {
      id: 'all-rated',
      name: 'Every book is rated',
      why: 'Every book in this catalogue already has a rating, so there is nothing to list and the answer is empty.',
      rows: {
        books: [
          [41, 'Copper Sky', 'Rhea Das', 2019, 4.0],
          [42, 'Field Notes on Rain', 'Owen Marsh', 2011, 3.1],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['book_id', 'title', 'author', 'published_year'],
      rows: [[15, 'The Salt Road', 'Tomas Ekberg', 2021], [21, 'Monsoon Ledger', 'Kiran Rao', 2023]],
    },
    'zero-is-a-rating': {
      columns: ['book_id', 'title', 'author', 'published_year'],
      rows: [[31, 'Northern Glass', 'Ingrid Lund', 2015]],
    },
    'all-rated': {
      columns: ['book_id', 'title', 'author', 'published_year'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the four descriptive columns of each unrated book, leaving out the rating.',
      why: 'The rating of every listed book is NULL, so showing it would add nothing.',
      how: 'For book 15 this gives 15, The Salt Road, Tomas Ekberg, 2021.',
      alternatives: 'select * would also return the empty rating column, which the answer does not include.',
      tradeoff: 'Naming the columns keeps the output stable if the table later gains columns.',
      when: 'Whenever the output columns are fixed by the question.',
    },
    {
      line: 2,
      what: 'Reads every book in the library catalogue table.',
      why: 'Both the rating and the descriptive columns live in this single table.',
      how: 'The sample catalogue has five books, two of them without a rating.',
      alternatives: 'No join is needed; a separate ratings table would need an anti-join instead.',
      tradeoff: 'A single-table filter is the simplest and cheapest possible query shape.',
      when: 'Filtering one table on one of its own columns.',
    },
    {
      line: 3,
      what: 'Keeps only the books whose rating is missing.',
      why: 'NULL means no reader has rated the book yet, and only IS NULL can detect it.',
      how: 'Books 15 and 21 have NULL and pass; 12, 18 and 24 have numbers and are dropped.',
      alternatives: 'coalesce(rating, -1) = -1 works only while ratings can never be negative.',
      tradeoff: 'IS NULL states the intent exactly; rating = NULL is never true and returns nothing.',
      when: 'Finding rows where an optional value has not been filled in yet.',
    },
    {
      line: 4,
      what: 'Sorts the unrated books by catalogue number and ends the statement.',
      why: 'The question asks for the books in book_id order, ascending.',
      how: 'Book 15 comes before book 21 in the sample answer.',
      alternatives: 'Ordering by published_year would show the oldest unrated books first, but is not asked.',
      tradeoff: 'book_id is the key, so the order is fully deterministic.',
      when: 'Any list with a stated order.',
    },
  ],
  alternatives: [
    {
      name: 'NOT (rating IS NOT NULL)',
      sql: `select book_id, title, author, published_year
from books
where not (rating is not null)
order by book_id;`,
      verdict: 'equivalent',
      explanation: 'IS NOT NULL is true for every rated book, so its negation is true exactly for the unrated ones.',
      readability: 'A double negative that is harder to read.',
      performance: 'The same filter.',
      prefer: 'The reference; this only shows that IS NULL and IS NOT NULL never return NULL themselves.',
    },
    {
      name: 'Treating a zero rating as unrated',
      sql: `select book_id, title, author, published_year
from books
where rating is null or rating = 0
order by book_id;`,
      verdict: 'differs',
      differsOn: ['zero-is-a-rating'],
      explanation: 'A 0.0 rating was given by readers and is real data, so this lists book 33 by mistake.',
      readability: 'Looks cautious.',
      performance: 'The same.',
      prefer: 'The reference: missing and zero are different facts.',
    },
  ],
  debugging: [
    {
      name: 'Comparing with = NULL',
      sql: `select book_id, title, author, published_year
from books
where rating = null
order by book_id;`,
      errorPattern: null,
      differsOn: ['sample', 'zero-is-a-rating'],
      what: 'No error, but no books are ever returned.',
      where: '`rating = null`.',
      why: 'Any comparison with NULL gives NULL (unknown), never true, so WHERE drops every row.',
      diagnose: 'An empty result even though you can see NULL ratings in the table.',
      fix: 'Write rating IS NULL.',
      prevent: 'Always use IS NULL or IS NOT NULL to test for missing values.',
    },
    {
      name: 'MySQL ISNULL function',
      sql: `select book_id, title, author, published_year
from books
where isnull(rating)
order by book_id;`,
      errorPattern: 'function isnull\\(numeric\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`isnull(rating)`.',
      why: 'ISNULL(x) is a MySQL function; PostgreSQL has no such function (only the ISNULL postfix keyword).',
      diagnose: 'An error saying function isnull(numeric) does not exist.',
      fix: 'Write rating IS NULL.',
      prevent: 'Use the standard IS NULL predicate, which both databases understand.',
    },
  ],
  experiments: [
    {
      name: 'A reader rates The Salt Road',
      hypothesis: 'Once book 15 has a rating it leaves the list, and only book 21 remains.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update books set rating = 3.6 where book_id = 15'],
      changesResult: true,
      why: 'Book 15 no longer has a NULL rating.',
      conclusion: 'The list is exactly the set of rows whose rating is still missing.',
    },
    {
      name: 'Ask for low ratings too',
      hypothesis: 'Adding rating < 4 to the filter brings in book 18, whose rating is 3.8.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select book_id, title, author, published_year
from books
where rating is null or rating < 4
order by book_id;`,
      changesResult: true,
      why: 'Book 18 is rated, but below 4; the NULL books still pass through the IS NULL branch.',
      conclusion: 'rating < 4 alone would drop the unrated books, because NULL < 4 is unknown.',
    },
  ],
  teaching: {
    scenario: 'A community library wants to nudge readers towards books that have not been rated yet, so it needs a list of them.',
    statement: 'Return book_id, title, author and published_year of every book whose rating is NULL, ordered by book_id ascending.',
    objective: 'Test for a missing value with IS NULL and see why = NULL never matches.',
    assumptions: ['A NULL rating means the book has not been rated; a 0.0 rating is a real rating.'],
    intuition: 'NULL is not a value you can compare with; it is the absence of one. Ask the database “is this missing?” rather than “is this equal to missing?”.',
    construction: ['Read the books table.', 'Keep rows where rating IS NULL.', 'Return the four descriptive columns.', 'Order by book_id.'],
    processing: 'FROM books → WHERE rating IS NULL → SELECT four columns → ORDER BY book_id.',
    complexity: 'One scan of n books, then a sort of the unrated ones: O(n + k log k).',
    mistakes: ['Writing rating = NULL, which never matches.', 'Treating a zero rating as missing.', 'Using MySQL’s ISNULL() function.'],
    hints: ['What does NULL = NULL return?', 'Which predicate is made for missing values?'],
    edgeCases: ['A rating of 0.0: rated, not listed.', 'Every book rated: empty.', 'Every book unrated: all listed.'],
    postgresNotes: ['MySQL’s ISNULL(x) function does not exist in PostgreSQL; use x IS NULL.', 'Both databases treat = NULL as unknown, never true.'],
    practice: 'Count how many books are unrated per publication decade.',
  },
};
