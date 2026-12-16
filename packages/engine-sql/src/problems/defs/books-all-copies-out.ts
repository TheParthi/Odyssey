import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select b.book_id, b.title, b.author, b.genre, b.publication_year, count(r.record_id) as current_borrowers
from library_books b
join borrowing_records r on r.book_id = b.book_id
where r.return_date is null
group by b.book_id, b.title, b.author, b.genre, b.publication_year, b.total_copies
having count(r.record_id) = b.total_copies
order by current_borrowers desc, b.title;`;

export const booksAllCopiesOut: SqlProblemDef = {
  id: 'books-all-copies-out',
  title: 'Books with every copy on loan',
  catalogueIds: ['lc3570'],
  interpreted: false,
  area: 10,
  concepts: ['IS NULL marks an open loan', 'count open loans per book', 'HAVING compares a count with a column of the group', 'GROUP BY the primary key carries the other columns', 'LEFT JOIN with the filter in ON as the alternative'],
  tables: [
    {
      name: 'library_books',
      meaning: 'The titles a neighbourhood library owns, with how many physical copies of each it holds.',
      columns: [
        { name: 'book_id', type: 'integer', primaryKey: true, meaning: 'Catalogue number of the title.' },
        { name: 'title', type: 'text', meaning: 'Title of the book.' },
        { name: 'author', type: 'text', meaning: 'Author of the book.' },
        { name: 'genre', type: 'text', meaning: 'Shelf genre, such as Fiction or Travel.' },
        { name: 'publication_year', type: 'integer', meaning: 'Year the edition was published.' },
        { name: 'total_copies', type: 'integer', meaning: 'How many physical copies of the title the library owns (at least 1).' },
      ],
    },
    {
      name: 'borrowing_records',
      meaning: 'Every loan of a copy: who took it, when, and when it came back. A loan that has not come back has no return date.',
      columns: [
        { name: 'record_id', type: 'integer', primaryKey: true, meaning: 'Loan number.' },
        { name: 'book_id', type: 'integer', references: 'library_books.book_id', meaning: 'The title that was borrowed.' },
        { name: 'borrower_name', type: 'text', meaning: 'Name of the library member who borrowed it.' },
        { name: 'borrow_date', type: 'date', meaning: 'Day the copy was taken out.' },
        { name: 'return_date', type: 'date', nullable: true, meaning: 'Day the copy came back; NULL while it is still out.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'The Salt Road has both of its 2 copies out, and Clockwork Gardens its only copy, so both are listed. Moths has 2 of 3 out, Quiet Numbers 1 of 2, and Harbour Lights has never been borrowed, so none of those three is listed.',
      rows: {
        library_books: [
          [1, 'The Salt Road', 'Mira Okafor', 'Fiction', 2016, 2],
          [2, 'Clockwork Gardens', 'Tobias Reyes', 'Science Fiction', 2019, 1],
          [3, 'A Field Guide to Moths', 'Hanna Lindqvist', 'Nature', 2011, 3],
          [4, 'Quiet Numbers', 'Arun Pillai', 'Mathematics', 2020, 2],
          [5, 'Harbour Lights', 'Elena Rossi', 'Fiction', 2018, 1],
        ],
        borrowing_records: [
          [1, 1, 'Priya Nair', '2025-01-03', null],
          [2, 1, 'Sam Cole', '2025-01-10', null],
          [3, 2, 'Lena Fox', '2024-12-01', '2024-12-20'],
          [4, 2, 'Omar Haddad', '2025-01-05', null],
          [5, 3, 'Kofi Mensah', '2025-01-02', null],
          [6, 3, 'Julia Brandt', '2025-01-04', null],
          [7, 3, 'Ravi Das', '2024-11-11', '2024-12-01'],
          [8, 4, 'Ines Moreau', '2025-01-07', null],
          [9, 4, 'Ines Moreau', '2024-10-01', '2024-10-15'],
        ],
      },
    },
    {
      id: 'ties-and-returns',
      name: 'Ties, and old loans that came back',
      why: 'Two titles both have 2 of 2 copies out, so the title breaks the tie. River Maths has exactly 2 loans for 2 copies, but both were returned, so counting every loan instead of open ones would wrongly list it.',
      rows: {
        library_books: [
          [10, 'Winter Orchard', 'Grace Lim', 'Poetry', 2015, 2],
          [11, 'Atlas of Small Islands', 'Noah Berg', 'Travel', 2021, 2],
          [12, 'River Maths', 'Dee Patel', 'Mathematics', 2009, 2],
          [13, 'Brass Keys', 'Ola Nowak', 'Mystery', 2022, 1],
        ],
        borrowing_records: [
          [1, 10, 'Ama Boateng', '2025-02-01', null],
          [2, 10, 'Luis Ortega', '2025-02-03', null],
          [3, 11, 'Hana Kim', '2025-01-28', null],
          [4, 11, 'Peter Walsh', '2025-02-02', null],
          [5, 12, 'Zoe Martin', '2024-09-01', '2024-09-20'],
          [6, 12, 'Raj Kumar', '2024-10-05', '2024-10-30'],
          [7, 13, 'Ida Holm', '2024-12-12', '2025-01-02'],
          [8, 13, 'Ben Shaw', '2025-01-20', null],
        ],
      },
    },
    {
      id: 'copies-on-shelf',
      name: 'A copy of everything is on the shelf',
      why: 'Every title still has at least one copy free, so no book is fully on loan and the answer is empty.',
      rows: {
        library_books: [
          [20, 'Paper Moons', 'Kit Adler', 'Fiction', 2017, 3],
          [21, 'Small Engines', 'Joe Brandt', 'Technology', 2013, 1],
        ],
        borrowing_records: [
          [1, 20, 'Maya Singh', '2025-03-01', null],
          [2, 20, 'Tom Ellis', '2025-02-10', '2025-02-24'],
          [3, 21, 'Ana Costa', '2025-01-15', '2025-02-01'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['book_id', 'title', 'author', 'genre', 'publication_year', 'current_borrowers'],
      rows: [[1, 'The Salt Road', 'Mira Okafor', 'Fiction', 2016, 2], [2, 'Clockwork Gardens', 'Tobias Reyes', 'Science Fiction', 2019, 1]],
    },
    'ties-and-returns': {
      columns: ['book_id', 'title', 'author', 'genre', 'publication_year', 'current_borrowers'],
      rows: [[11, 'Atlas of Small Islands', 'Noah Berg', 'Travel', 2021, 2], [10, 'Winter Orchard', 'Grace Lim', 'Poetry', 2015, 2], [13, 'Brass Keys', 'Ola Nowak', 'Mystery', 2022, 1]],
    },
    'copies-on-shelf': {
      columns: ['book_id', 'title', 'author', 'genre', 'publication_year', 'current_borrowers'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the book’s details and how many people currently hold a copy.',
      why: 'The question asks for book_id, title, author, genre, publication_year and current_borrowers.',
      how: 'The Salt Road shows 2 current borrowers: Priya Nair and Sam Cole.',
      alternatives: 'count(*) gives the same number here, because every joined row is a real loan after the inner join.',
      tradeoff: 'count(r.record_id) also stays correct if the join is ever changed to a LEFT JOIN.',
      when: 'Counting child rows per parent.',
    },
    {
      line: 2,
      what: 'Reads every title the library owns, calling the table `b`.',
      why: 'The answer is a list of books, and the copy count lives on the book row.',
      how: 'Five titles in the sample, from The Salt Road to Harbour Lights.',
      alternatives: 'Starting from borrowing_records and joining books gives the same pairs.',
      tradeoff: 'Starting from the book reads naturally as “for each book…”.',
      when: 'Reports whose rows are the parent entity.',
    },
    {
      line: 3,
      what: 'Attaches each book’s loans, dropping books that were never borrowed.',
      why: 'A book with no loans cannot have every copy out, so losing it is harmless.',
      how: 'Harbour Lights has no loans and disappears; The Salt Road gets its two loan rows.',
      alternatives: 'A LEFT JOIN with the open-loan test in ON keeps every book and counts 0 for those.',
      tradeoff: 'The inner join is simpler and relies on every title owning at least one copy.',
      when: 'When only parents with at least one child can qualify.',
    },
    {
      line: 4,
      what: 'Keeps only loans that have not come back yet.',
      why: 'Only open loans hold a copy; returned loans are history.',
      how: 'Lena Fox’s returned loan of Clockwork Gardens is dropped; Omar Haddad’s open loan stays.',
      alternatives: 'return_date = null looks similar but is never true, because nothing equals NULL.',
      tradeoff: 'IS NULL is the only correct test for a missing value.',
      when: 'Any “still open” or “not yet finished” condition stored as a NULL date.',
    },
    {
      line: 5,
      what: 'Makes one group per book, keyed by its catalogue number.',
      why: 'Open loans are counted per title.',
      how: 'The two open loans of A Field Guide to Moths form one group of 2.',
      alternatives: 'Grouping by b.book_id alone is also valid PostgreSQL, because the other columns depend on the key.',
      tradeoff: 'Listing every shown column works in every database and keeps Odyssey’s step-by-step trace drawable.',
      when: 'Grouping by a table’s key while showing its other columns too.',
    },
    {
      line: 6,
      what: 'Keeps books whose open loans equal the copies owned.',
      why: 'A book has no copy available exactly when every copy is out on a loan.',
      how: 'Moths has 2 open loans but 3 copies and is dropped; Clockwork Gardens has 1 of 1 and stays.',
      alternatives: '>= would also catch data errors where more loans are open than copies exist.',
      tradeoff: 'Equality matches the question; >= hides inconsistent data instead of revealing it.',
      when: 'Comparing an aggregate with a per-group attribute.',
    },
    {
      line: 7,
      what: 'Sorts by current borrowers, most first, then by title, and ends the statement.',
      why: 'The question fixes this order, and titles break ties between equally popular books.',
      how: 'The Salt Road (2) comes before Clockwork Gardens (1).',
      alternatives: 'ORDER BY 6 DESC, 2 sorts by position.',
      tradeoff: 'The output name current_borrowers says what is being sorted.',
      when: 'Ranked lists with a deterministic tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'LEFT JOIN with the open-loan test in ON',
      sql: `select b.book_id, b.title, b.author, b.genre, b.publication_year, count(r.record_id) as current_borrowers
from library_books b
left join borrowing_records r on r.book_id = b.book_id and r.return_date is null
group by b.book_id
having count(r.record_id) = b.total_copies
order by current_borrowers desc, b.title;`,
      verdict: 'equivalent',
      explanation: 'Every book is kept, with a count of 0 if nothing is out; since every title owns at least one copy, 0 never equals total_copies.',
      readability: 'Shows the full picture of books and open loans before the HAVING filter.',
      performance: 'Keeps unborrowed books until HAVING, so slightly more work.',
      prefer: 'This when you also want to report free copies; the inner join for this exact question.',
    },
    {
      name: 'Counting every loan ever made',
      sql: `select b.book_id, b.title, b.author, b.genre, b.publication_year, count(r.record_id) as current_borrowers
from library_books b
join borrowing_records r on r.book_id = b.book_id
group by b.book_id
having count(r.record_id) = b.total_copies
order by current_borrowers desc, b.title;`,
      verdict: 'differs',
      differsOn: ['sample', 'ties-and-returns', 'copies-on-shelf'],
      explanation: 'Without the return_date test, returned loans count too, so books are matched on their history rather than on what is out now.',
      readability: 'One line shorter.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: only loans with no return date hold a copy.',
    },
  ],
  debugging: [
    {
      name: 'Comparing with = NULL',
      sql: `select b.book_id, b.title, b.author, b.genre, b.publication_year, count(r.record_id) as current_borrowers
from library_books b
join borrowing_records r on r.book_id = b.book_id
where r.return_date = null
group by b.book_id
having count(r.record_id) = b.total_copies
order by current_borrowers desc, b.title;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-returns'],
      what: 'No error, and always an empty answer.',
      where: '`where r.return_date = null`.',
      why: 'Comparing anything with NULL using = gives NULL, not true, so WHERE removes every row.',
      diagnose: 'Run the query without HAVING: it still returns nothing, which points at WHERE.',
      fix: 'Write `r.return_date is null`.',
      prevent: 'Always test for a missing value with IS NULL or IS NOT NULL.',
    },
    {
      name: 'Output alias in HAVING',
      sql: `select b.book_id, b.title, b.author, b.genre, b.publication_year, count(r.record_id) as current_borrowers
from library_books b
join borrowing_records r on r.book_id = b.book_id
where r.return_date is null
group by b.book_id
having current_borrowers = b.total_copies
order by current_borrowers desc, b.title;`,
      errorPattern: 'column "current_borrowers" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`having current_borrowers = b.total_copies`.',
      why: 'HAVING runs before SELECT gives its columns their names, so the alias is unknown there. MySQL tolerates it; PostgreSQL does not.',
      diagnose: 'A “column "current_borrowers" does not exist” error.',
      fix: 'Repeat the aggregate: `having count(r.record_id) = b.total_copies`.',
      prevent: 'Use output aliases only in ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Sam Cole returns The Salt Road',
      hypothesis: 'Once one copy comes back, The Salt Road has a copy free and leaves the list.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update borrowing_records set return_date = '2025-01-24' where record_id = 2"],
      changesResult: true,
      why: 'Only one loan is still open for two copies, so 1 ≠ 2 and HAVING drops the book.',
      conclusion: 'The answer reflects what is out right now, not how often a book has been borrowed.',
    },
    {
      name: 'Move the open-loan test into the join',
      hypothesis: 'For an inner join, a condition in ON filters exactly like the same condition in WHERE.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select b.book_id, b.title, b.author, b.genre, b.publication_year, count(r.record_id) as current_borrowers
from library_books b
join borrowing_records r on r.book_id = b.book_id and r.return_date is null
group by b.book_id
having count(r.record_id) = b.total_copies
order by current_borrowers desc, b.title;`,
      changesResult: false,
      why: 'An inner join drops unmatched rows either way, so ON and WHERE remove the same returned loans.',
      conclusion: 'ON versus WHERE only matters for outer joins.',
    },
  ],
  teaching: {
    scenario: 'A neighbourhood library wants a list of titles that have no copy on the shelf right now, so it can decide which ones to buy more copies of.',
    statement: 'A loan with no return_date is still out. Return book_id, title, author, genre, publication_year and current_borrowers (the number of open loans) for every book whose open loans equal its total_copies. Order by current_borrowers descending, then title ascending.',
    objective: 'Count only the open loans per book with an IS NULL filter, and compare that count with the book’s own copy count in HAVING.',
    assumptions: ['Every title owns at least one copy.', 'Each open loan holds exactly one copy.', 'Open loans never exceed the copies owned.'],
    intuition: 'Throw away the loans that came back; what remains are the copies that are out. A book is unavailable when that number reaches the number of copies it owns.',
    construction: ['Join books to their loans.', 'Keep loans with return_date IS NULL.', 'Group by book and count the open loans.', 'Keep books where the count equals total_copies.', 'Sort by the count descending, then title.'],
    processing: 'FROM library_books → JOIN borrowing_records → WHERE return_date IS NULL → GROUP BY book → HAVING count = total_copies → SELECT → ORDER BY.',
    complexity: 'One join and one grouping pass over the loans: roughly linear in the number of loan records.',
    mistakes: ['Writing = NULL instead of IS NULL.', 'Counting every loan ever made rather than the open ones.', 'Using the output alias in HAVING.'],
    hints: ['How is a loan that has not come back stored?', 'Which clause can compare a count with a column of the book?', 'What should break a tie between two books with the same count?'],
    edgeCases: ['A book never borrowed.', 'A book whose loans all came back.', 'Two books tied on current borrowers.', 'Every book has a copy free: empty.'],
    postgresNotes: ['PostgreSQL lets SELECT and HAVING use any column of a table grouped by its primary key; older MySQL modes either allow anything or reject it.', 'MySQL accepts an output alias in HAVING; PostgreSQL does not.'],
    practice: 'List, for every book, how many copies are free right now, including books that were never borrowed.',
  },
};
