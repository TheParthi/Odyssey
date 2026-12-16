import { LIBRARY_DATASET_ID } from '@odyssey/engine-sql';
import { AUTHOR, type Project } from './project-types.js';

/**
 * M10 project 2 — a reporting tool over a real library borrowing history.
 *
 * Every milestone here is marked the way SQL Studio marks a query-writing exercise: the
 * learner's SQL and a reference query are both executed against the same real PostgreSQL over
 * the same dataset, and their result sets are compared. There is no answer key of expected
 * text, so a learner who reaches the right rows a different way passes.
 *
 * The dataset is `library-v1` — 1,200 books, 400 members, 3,000 loans, 600 of them still out —
 * and it exists because this project needed it. Running a library project over the SQL
 * lessons' staffing data would have been the cheaper move and a dishonest one.
 *
 * The two decisions are chosen so the change request in part 9 lands on them. D2 in particular
 * is Odyssey's own argument in miniature: a report dated `current_date` cannot be re-run and
 * compared, and a learner who picks it finds that out when finance asks for last month's
 * numbers back.
 */
export const libraryTool: Project = {
  id: 'proj-02-library',
  number: 2,
  title: 'A library borrowing report',
  summary:
    'Build a borrowing report against a real PostgreSQL database: who has what out, what is popular, what nobody has touched, and what is overdue — then survive a requirement that moves.',
  dependsOn: 'SQL Studio',
  engine: 'sql',
  datasetId: LIBRARY_DATASET_ID,
  provenance: AUTHOR,
  parts: [
    {
      n: 1,
      title: 'Requirements',
      status: 'implemented',
      body: 'A librarian wants to know what is happening with the collection: what is out right now, what gets borrowed, what never does, and what is late. That is the brief, and like every real brief it leaves the hard parts unsaid — it does not define "late", it does not say what date the report is for, and it does not say whether a member who has never borrowed anything belongs in it. Write your answers down; part 9 reopens two of them.',
    },
    {
      n: 2,
      title: 'Non-functional requirements',
      status: 'implemented',
      body: 'One librarian, run a few times a week, over a few thousand rows. So: no caching, no materialised views, no scheduled job, no index you have measured no need for. What it **does** need is to be **reproducible** — a report that cannot be re-run next month and compared with this month\'s is not a report, it is a snapshot nobody can check.',
    },
    {
      n: 3,
      title: 'Architecture',
      status: 'implemented',
      body: 'The whole tool is queries, so the architecture is where the shared rules live. "Currently out" means `returned_on is null`, and it appears in several places. Decision D1 asks whether you repeat that predicate or name it once. Record it before you write the fourth query.',
    },
    {
      n: 4,
      title: 'Data model',
      status: 'implemented',
      body: 'You do not own this schema — it already exists, and the one column that matters most is `loans.returned_on`, which is **nullable**. Null does not mean zero and it does not mean false: it means the book has not come back. Every milestone below turns on handling that correctly, and decision D2 asks the question the schema cannot answer for you: what date is the report *for*?',
    },
    {
      n: 5,
      title: 'API contract',
      status: 'implemented',
      body: 'A report\'s contract is its columns. Each milestone names the columns it must produce, and the comparison is over exactly those — an extra working column of your own is not a failure. Naming the output is the same promise as naming a function\'s parameters.',
    },
    {
      n: 6,
      title: 'Milestones',
      status: 'implemented',
      body: 'Five queries, each useful on its own and each checked before the next. They are ordered so that each one needs something the last did not: a null test, a join with a group, an ordering that decides ties, an anti-join, and date arithmetic.',
    },
    {
      n: 7,
      title: 'Tests',
      status: 'implemented',
      body: 'Each milestone runs **your** query and a reference query against the same real PostgreSQL, over the same 4,600 rows, and compares the result sets. Row order is only part of the answer where the milestone says it is. Nothing compares your SQL text to anything.',
    },
    {
      n: 8,
      title: 'Debugging scenario',
      status: 'implemented',
      body: 'A report that is already in use and quietly wrong. The query runs, returns rows, and has lost a hundred members — which is the shape most SQL defects take. Nothing raises an error.',
    },
    {
      n: 9,
      title: 'Change request',
      status: 'implemented',
      body: 'Finance asks for a variation, and the variation is chosen to press on both decisions you recorded. Nothing is punished; the point is to feel what the earlier choice cost.',
    },
    {
      n: 10,
      title: 'Quality review',
      status: 'implemented',
      body: 'A checklist against the queries you actually wrote, answered honestly rather than scored.',
    },
    {
      n: 11,
      title: 'Deployment',
      status: 'not-implementable',
      body: 'The twelve-part structure ends with packaging the tool, configuring it against a real database and scheduling it.',
      absent:
        'Odyssey has no process, filesystem or network capability, and the Git and Tools material on build, containers, CI/CD, deployment and operations is not written yet. A simulated deployment would teach the ceremony and none of the substance, so this part is absent rather than faked.',
    },
    {
      n: 12,
      title: 'Extensions',
      status: 'implemented',
      body: 'Loans per month as a time series; the gap between a book\'s copies and how often it is out at once; members whose borrowing stopped. Open-ended and unmarked.',
    },
  ],
  milestones: [
    {
      id: 'm1',
      engine: 'sql',
      title: 'What is out right now',
      goal: 'One row, one column `outstanding`: how many loans have not come back.',
      starter: 'select\nfrom loans\n',
      reference: 'select count(*) as outstanding from loans where returned_on is null',
      expectColumns: ['outstanding'],
      hints: [
        'A loan that is still out has no return date. The column is `returned_on`.',
        '`= null` is never true for anything. The test is `is null`.',
        'Name the column with `as outstanding` so the report\'s contract is kept.',
      ],
    },
    {
      id: 'm2',
      engine: 'sql',
      title: 'Who is holding them',
      goal: 'The five members holding the most books right now: `member_id`, `name`, `out_now`. Most first; break ties by `member_id` ascending.',
      starter: 'select m.id as member_id, m.name\nfrom loans l\njoin members m on m.id = l.member_id\n',
      reference:
        "select m.id as member_id, m.name, count(*) as out_now from loans l join members m on m.id = l.member_id where l.returned_on is null group by m.id, m.name order by out_now desc, m.id limit 5",
      expectColumns: ['member_id', 'name', 'out_now'],
      ordered: true,
      hints: [
        'Group by the member, not by the name: two different members share a name in this data.',
        'The `where` keeps only loans that are still out; it goes before the `group by`.',
        'Ties matter here. `order by out_now desc, m.id` decides them the same way every run.',
      ],
    },
    {
      id: 'm3',
      engine: 'sql',
      title: 'What gets borrowed',
      goal: 'The five most-borrowed titles ever: `title`, `times_borrowed`. Most first, ties broken by `title`.',
      starter: 'select b.title\nfrom loans l\njoin books b on b.id = l.book_id\n',
      reference:
        'select b.title, count(*) as times_borrowed from loans l join books b on b.id = l.book_id group by b.title order by times_borrowed desc, b.title limit 5',
      expectColumns: ['title', 'times_borrowed'],
      ordered: true,
      hints: [
        'This one counts every loan, returned or not. No `where` at all.',
        'Titles repeat across different books in this collection — 56 titles over 1,200 books — so grouping by title is a decision, and it is the one the requirement asked for.',
        'Five of these are tied on count. Without the second `order by` key the five you get would depend on the plan.',
      ],
    },
    {
      id: 'm4',
      engine: 'sql',
      title: 'What nobody has touched',
      goal: 'One row, one column `never_borrowed`: how many books have no loans at all.',
      starter: 'select\nfrom books b\n',
      reference:
        'select count(*) as never_borrowed from books b where not exists (select 1 from loans l where l.book_id = b.id)',
      expectColumns: ['never_borrowed'],
      hints: [
        'This is the opposite of a join: you want the books a join would *not* match.',
        '`not exists (select 1 from loans l where l.book_id = b.id)` says it directly.',
        'A `left join ... where l.id is null` reaches the same answer. Both are right; one is easier to read six months later.',
      ],
    },
    {
      id: 'm5',
      engine: 'sql',
      title: 'What is late',
      goal: 'One row, one column `overdue`: loans still out that went out more than 21 days before 2025-12-01.',
      starter: "select\nfrom loans\nwhere returned_on is null\n",
      reference:
        "select count(*) as overdue from loans where returned_on is null and borrowed_on < date '2025-12-01' - 21",
      expectColumns: ['overdue'],
      hints: [
        'Two conditions: still out, and out for too long.',
        "`date '2025-12-01' - 21` is a date 21 days earlier. A loan is late if it was borrowed before that.",
        'The reporting date is written into the query on purpose. Decision D2 is about exactly that, and part 9 is where it pays off or does not.',
      ],
    },
  ],
  decisions: [
    {
      id: 'd1',
      at: 'Part 3 — architecture',
      question: 'Where does the "currently out" rule live?',
      options: [
        'Repeated in each query that needs it',
        'Named once in a CTE and referenced',
      ],
      consequence: {
        'Repeated in each query that needs it':
          'The change request narrows what counts as a loan. You now have the old rule in three queries and the new one in a fourth, with nothing to tell you which is which — and the report that disagrees is the one nobody reruns. That is the cost you accepted, and it is the usual way a reporting suite rots.',
        'Named once in a CTE and referenced':
          'The change request narrows what counts as a loan, and you change one `with` clause. You paid for it in indirection: a reader of any single query has to go and look at the CTE to know what it means.',
      },
    },
    {
      id: 'd2',
      at: 'Part 4 — the reporting date',
      question: 'What date is the report for?',
      options: [
        'current_date, so it is always up to date',
        'A fixed date the report states',
      ],
      consequence: {
        'current_date, so it is always up to date':
          'Finance asks you to re-run last month\'s report and explain a difference. You cannot: your query answers a different question every day, so a change in the numbers could be a change in the data or a change in the date, and nothing in the output distinguishes them. This is the same failure Odyssey refuses to commit about its own results — an unreproducible answer is not an answer.',
        'A fixed date the report states':
          'Finance re-runs last month\'s report and gets last month\'s numbers back, so a difference is a real difference. You pay for it by having to move the date deliberately, which is a chore and is also the point: the report says what it is for.',
      },
    },
  ],
  defect: {
    engine: 'sql',
    symptom:
      'This query is already in use. It is meant to list every member with how many times they borrowed in 2025, including members who have never borrowed anything — those should show 0. The librarian says a hundred members are simply missing from the report. It raises no error and it returns plenty of rows.',
    starter: [
      'select m.id as member_id, m.name, count(l.id) as loans_2025',
      'from members m',
      'left join loans l on l.member_id = m.id',
      "where l.borrowed_on >= date '2025-01-01'",
      'group by m.id, m.name',
      'order by m.id',
    ].join('\n'),
    reference: [
      'select m.id as member_id, m.name, count(l.id) as loans_2025',
      'from members m',
      "left join loans l on l.member_id = m.id and l.borrowed_on >= date '2025-01-01'",
      'group by m.id, m.name',
      'order by m.id',
    ].join('\n'),
    expectColumns: ['member_id', 'name', 'loans_2025'],
    ordered: true,
    hints: [
      'Run it first and read the row count. How many members are there, and how many came back?',
      'A left join keeps a member who has no matching loan — and fills every `l.` column with null for them.',
      'What does `where l.borrowed_on >= ...` do to a row whose `l.borrowed_on` is null?',
      'A condition on the joined table belongs in the `on`, not the `where`, when the whole point is to keep the unmatched rows.',
    ],
    explanation:
      'The `left join` does keep all 400 members, and then the `where` throws 100 of them away again: for a member with no loans, `l.borrowed_on` is null, and `null >= date` is not true, so the row is filtered out. A condition in the `where` is applied **after** the join and judges the joined row; a condition in the `on` is part of **how** the join matches. Moving the date test into the `on` keeps the unmatched members and gives them 0. The deeper point is that this query was never loud about being wrong — it ran, it returned rows, and only knowing the expected row count exposed it.',
  },
  change: {
    engine: 'sql',
    request:
      'Finance wants the same per-member report, but counting only loans that were actually returned, and they want it to be re-runnable: the numbers for a given reporting date must not move. Report as of 2025-12-01, keep every member, and call the column `returned_loans`.',
    starter: [
      'select m.id as member_id, m.name, count(l.id) as returned_loans',
      'from members m',
      'left join loans l on l.member_id = m.id',
      'group by m.id, m.name',
      'order by m.id',
    ].join('\n'),
    reference: [
      'select m.id as member_id, m.name, count(l.id) as returned_loans',
      'from members m',
      'left join loans l',
      '  on l.member_id = m.id',
      ' and l.returned_on is not null',
      " and l.returned_on <= date '2025-12-01'",
      'group by m.id, m.name',
      'order by m.id',
    ].join('\n'),
    expectColumns: ['member_id', 'name', 'returned_loans'],
    ordered: true,
    hints: [
      'All 400 members must still be there. That means every new condition goes in the `on`, for the reason part 8 just taught you.',
      '"Actually returned" is `returned_on is not null`. "As of a date" is a second condition on the same column.',
      'Now reopen the journal. If you chose `current_date` in D2, what would finance see next month — and could they tell a data change from a date change?',
    ],
  },
  review: [
    'Does every query say in its column names what it is reporting, without a comment?',
    'Is there a single place that defines "currently out", or several places that agree by luck?',
    'Which of your queries would return different numbers tomorrow, and is that what you intended?',
    'Would a row count have caught the defect in part 8 before the librarian did?',
    'Which requirement from part 1 did you decide silently, rather than write down?',
    'If this report were wrong by a hundred rows again, how would you find out?',
  ],
};
