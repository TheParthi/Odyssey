/**
 * `library-v1` — the dataset M10 project 2 runs against.
 *
 * **Why a second dataset at all.** The approved project registry's project 2 is a *library*
 * data tool, and `staffing-v2` holds employees, departments and budgets. Re-domaining the
 * project to staffing would have been the cheap move; it would also have quietly rewritten an
 * approved curriculum artefact to match what the engine happened to have. So the engine grew
 * the capability instead, which is the direction `04-project-engineering-lab.md` §R23 assumes.
 *
 * **Why a schema rather than a second engine.** `PGliteSqlEngine.prepare` refuses to swap the
 * dataset inside a live engine, and that rule stands: the primary dataset is still
 * `staffing-v2` and still the one the SQL lessons use. This dataset lives beside it in its own
 * PostgreSQL schema, is seeded only when something asks for it, and is named in the envelope
 * of every query that runs against it — so a result can never be read as having come from the
 * lesson dataset. A second PGlite instance was the alternative and was rejected: it would have
 * meant a second `initdb` and a second ~500 MB of resident memory to seed 4,600 rows.
 *
 * **Why these rows.** Three tables with one genuinely nullable column (`returned_on`), because
 * a project about reporting on borrowing is the first place a learner meets the difference
 * between "no loans" and "a loan that has not come back". Exactly 600 of the 3,000 loans are
 * outstanding, so a count a learner computes has a right answer that does not drift. Every
 * value is integer arithmetic on the row's own id — no `random()`, for the same reason
 * `dataset.ts` gives: an answer key over a random dataset cannot be verified.
 */

export const LIBRARY_DATASET_ID = 'library-v1';
export const LIBRARY_SCHEMA = 'library';
export const LIBRARY_SEED_VERSION = 'library-v1.seed.1';

export const BOOK_ROWS = 1_200;
export const MEMBER_ROWS = 400;
export const LOAN_ROWS = 3_000;
/** `g % 5 == 0` over 1..3000. Stated here so a lesson's claim can be checked against it. */
export const OUTSTANDING_LOANS = 600;

/**
 * The long tail, and why it is there.
 *
 * A uniform spread was tried first and is wrong for this project: `1 + (g * 7) % 1200` over
 * 3,000 loans touches every book at least twice, so "which books has nobody borrowed?" answers
 * zero and the anti-join milestone teaches nothing. A quadratic spread (`g * g`) was tried
 * next and is wrong in the other direction: modulo 1200 it lands on so few residues that four
 * members held every outstanding loan between them.
 *
 * So the loans are deliberately two populations. A third of them fall on 120 popular books and
 * a quarter on 40 heavy borrowers; the rest spread evenly over books 1–800 and members 1–300.
 * Books 801–1200 and members 301–400 are therefore never touched, which is where these two
 * numbers come from, and the mix is uneven enough that a `group by` has something to show.
 *
 * The member spread divides `g` by four before multiplying. `(g * 11) % 300` was the obvious
 * expression and was wrong: because 300 is a multiple of 4, every `g` congruent to `r` mod 300
 * is also congruent to `r` mod 4, so the quarter of rows taken by the heavy-borrower branch
 * removed a quarter of the *members* as well — 165 untouched members instead of 100. Measuring
 * it is the only reason that was noticed.
 *
 * Both numbers are **re-counted against real PostgreSQL** by
 * `library.integration.test.ts`, which fails if either moves.
 */
export const BOOKS_NEVER_BORROWED = 400;
export const MEMBERS_NEVER_BORROWED = 100;

export const LIBRARY_SCHEMA_SQL = `
create schema if not exists library;
create table library.books (
  id             integer primary key,
  title          text    not null,
  author         text    not null,
  published_year integer not null,
  copies         integer not null
);
create table library.members (
  id        integer primary key,
  name      text    not null,
  joined_on date    not null
);
create table library.loans (
  id          integer primary key,
  book_id     integer not null references library.books(id),
  member_id   integer not null references library.members(id),
  borrowed_on date    not null,
  returned_on date
);
create index loans_book_id_idx   on library.loans (book_id);
create index loans_member_id_idx on library.loans (member_id);
`;

export const LIBRARY_SEED_SQL = `
insert into library.books (id, title, author, published_year, copies)
select g,
  (array['The','A','Small','Quiet','Long','Lost','First'])[1 + (g * 3) % 7]
    || ' ' ||
  (array['River','Machine','Garden','Signal','Harbour','Archive','Winter','Letter'])[1 + (g * 5) % 8],
  (array['Okafor','Lindqvist','Rao','Tanaka','Petrov','Silva','Haddad','Chen','Iyer','Mwangi'])[1 + (g * 7) % 10],
  1950 + (g * 11) % 76,
  1 + (g * 13) % 4
from generate_series(1, ${String(BOOK_ROWS)}) as g;

insert into library.members (id, name, joined_on)
select g,
  (array['Asha','Brian','Chitra','Daniel','Esha','Farid','Gita','Hari','Ida','Jonas','Kavya','Liam'])[1 + (g * 5) % 12]
    || ' ' ||
  (array['Anand','Baptiste','Chen','Dlamini','Edwards','Ferreira','Gupta','Haddad'])[1 + (g * 3) % 8],
  date '2022-01-01' + ((g * 17) % 1400)
from generate_series(1, ${String(MEMBER_ROWS)}) as g;

insert into library.loans (id, book_id, member_id, borrowed_on, returned_on)
select g,
  case when g % 3 = 0
       then 1 + (g * 7) % 120
       else 1 + (g * 13) % 800
  end,
  case when g % 4 = 0
       then 1 + (g * 3) % 40
       else 1 + ((g / 4) * 11) % 300
  end,
  date '2025-01-01' + ((g * 13) % 330),
  case when (g % 5) = 0
       then null
       else date '2025-01-01' + ((g * 13) % 330) + (1 + (g * 3) % 21)
  end
from generate_series(1, ${String(LOAN_ROWS)}) as g;
`;

/** What the manifest claims. Counted after seeding, never assumed — see `DatasetIntegrity`. */
export const LIBRARY_COUNTS: ReadonlyArray<{ table: string; rows: number }> = [
  { table: 'library.books', rows: BOOK_ROWS },
  { table: 'library.members', rows: MEMBER_ROWS },
  { table: 'library.loans', rows: LOAN_ROWS },
];

/** The schema a learner reads in the project's own explorer. */
export const LIBRARY_TABLES: ReadonlyArray<{
  readonly name: string;
  readonly columns: ReadonlyArray<{ readonly name: string; readonly type: string; readonly note?: string }>;
}> = [
  {
    name: 'books',
    columns: [
      { name: 'id', type: 'integer' },
      { name: 'title', type: 'text', note: 'Titles repeat: 56 combinations over 1,200 rows.' },
      { name: 'author', type: 'text' },
      { name: 'published_year', type: 'integer' },
      { name: 'copies', type: 'integer', note: 'One to four. A loan does not decrement it.' },
    ],
  },
  {
    name: 'members',
    columns: [
      { name: 'id', type: 'integer' },
      { name: 'name', type: 'text' },
      { name: 'joined_on', type: 'date' },
    ],
  },
  {
    name: 'loans',
    columns: [
      { name: 'id', type: 'integer' },
      { name: 'book_id', type: 'integer' },
      { name: 'member_id', type: 'integer' },
      { name: 'borrowed_on', type: 'date' },
      {
        name: 'returned_on',
        type: 'date, nullable',
        note: 'Null means the book is still out. 600 of the 3,000 loans are.',
      },
    ],
  },
];
