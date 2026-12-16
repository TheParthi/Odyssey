import type { SqlProblemDef } from '../model.js';

const REFERENCE = `(select u.name as results
from movie_rating r
join users u on u.user_id = r.user_id
group by u.user_id, u.name
order by count(*) desc, u.name
limit 1)
union all
(select m.title
from movie_rating r
join movies m on m.movie_id = r.movie_id
where r.created_at >= date '2020-02-01' and r.created_at < date '2020-03-01'
group by m.movie_id, m.title
order by avg(r.rating) desc, m.title
limit 1);`;

export const topRaterAndFilm: SqlProblemDef = {
  id: 'top-rater-and-film',
  title: 'The busiest rater and February’s best film',
  catalogueIds: ['lc1341', 'tuf34'],
  interpreted: false,
  area: 14,
  concepts: ['two separate top-1 queries in one result', 'UNION ALL keeps equal rows', 'parentheses around ORDER BY … LIMIT in a union branch', 'alphabetical tie-breaks'],
  tables: [
    {
      name: 'movies',
      meaning: 'Films listed on a small streaming club’s site.',
      columns: [
        { name: 'movie_id', type: 'integer', primaryKey: true, meaning: 'Film number.' },
        { name: 'title', type: 'text', meaning: 'Film title.' },
      ],
    },
    {
      name: 'users',
      meaning: 'Club members who rate films.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Member number.' },
        { name: 'name', type: 'text', meaning: 'Member’s display name.' },
      ],
    },
    {
      name: 'movie_rating',
      meaning: 'One row per member per film they rated. A member rates a film at most once.',
      columns: [
        { name: 'movie_id', type: 'integer', primaryKey: true, references: 'movies.movie_id', meaning: 'The film rated.' },
        { name: 'user_id', type: 'integer', primaryKey: true, references: 'users.user_id', meaning: 'The member who rated it.' },
        { name: 'rating', type: 'integer', meaning: 'Score from 1 to 5.' },
        { name: 'created_at', type: 'date', meaning: 'Day the rating was given.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Asha and Bilal both rated three films, so Asha wins alphabetically. Monsoon Road and Paper Kites both average 4.5 in February (Paper Kites’ March rating does not count), so Monsoon Road wins alphabetically.',
      rows: {
        movies: [
          [1, 'Monsoon Road'],
          [2, 'Paper Kites'],
          [3, 'The Long Tide'],
        ],
        users: [
          [1, 'Asha'],
          [2, 'Bilal'],
          [3, 'Chen'],
        ],
        movie_rating: [
          [1, 1, 4, '2020-02-03'],
          [1, 2, 5, '2020-02-11'],
          [2, 1, 5, '2020-02-14'],
          [2, 3, 4, '2020-02-20'],
          [2, 2, 5, '2020-03-02'],
          [3, 1, 3, '2020-01-28'],
          [3, 2, 2, '2020-02-25'],
        ],
      },
    },
    {
      id: 'same-name',
      name: 'A member named like a film',
      why: 'The top member is called Rebecca and the top February film is also titled Rebecca. Both rows must appear; a plain UNION would merge them into one.',
      rows: {
        movies: [
          [1, 'Rebecca'],
          [2, 'Vertigo Lane'],
        ],
        users: [
          [1, 'Rebecca'],
          [2, 'Omar'],
        ],
        movie_rating: [
          [1, 1, 5, '2020-02-05'],
          [2, 1, 3, '2020-02-06'],
          [1, 2, 4, '2020-02-07'],
        ],
      },
    },
    {
      id: 'no-ratings',
      name: 'No ratings yet',
      why: 'With no ratings there is no busiest member and no February film, so both halves are empty and so is the answer.',
      rows: {
        movies: [[1, 'Monsoon Road']],
        users: [[1, 'Asha']],
        movie_rating: [],
      },
    },
  ],
  orderMatters: false,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['results'],
      rows: [['Asha'], ['Monsoon Road']],
    },
    'same-name': {
      columns: ['results'],
      rows: [['Rebecca'], ['Rebecca']],
    },
    'no-ratings': {
      columns: ['results'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts the first half: the name of the member who rated the most films, in a column called results.',
      why: 'Both answers share one column, so the first half names it results.',
      how: 'The opening parenthesis lets this half keep its own ORDER BY and LIMIT.',
      alternatives: 'A CTE per half, combined at the end, reads the same way.',
      tradeoff: 'Parentheses keep the statement short; CTEs give each half a name.',
      when: 'Stacking two unrelated top-1 answers into one result.',
    },
    {
      line: 2,
      what: 'Reads every rating, calling the table `r`.',
      why: 'The busiest member is measured by how many ratings they gave, at any date.',
      how: 'Seven ratings in the sample; no date filter in this half.',
      alternatives: 'Counting in a subquery first and joining names afterwards also works.',
      tradeoff: 'Joining first keeps this half in one level.',
      when: 'Counting activity per person.',
    },
    {
      line: 3,
      what: 'Attaches the member’s name to each rating.',
      why: 'The answer is a name, which lives in users.',
      how: 'Each rating row matches exactly one member by user_id.',
      alternatives: 'A correlated subquery in SELECT could fetch the name instead.',
      tradeoff: 'The join is plainer and works with GROUP BY directly.',
      when: 'Adding a label from a lookup table before grouping.',
    },
    {
      line: 4,
      what: 'Makes one group per member.',
      why: 'The count is per member; the name is grouped so it can be shown.',
      how: 'user_id keeps two members with the same name apart.',
      alternatives: 'Grouping by the name alone would merge namesakes.',
      tradeoff: 'Group by the key, display the label.',
      when: 'Per-person counts that show a name.',
    },
    {
      line: 5,
      what: 'Puts the member with the most ratings first, and breaks ties alphabetically.',
      why: 'The question asks for the alphabetically smaller name when counts are equal.',
      how: 'Asha and Bilal both have 3; `u.name` puts Asha first.',
      alternatives: 'RANK() over the count would expose ties explicitly.',
      tradeoff: 'ORDER BY with a second key is the simplest deterministic tie-break.',
      when: 'Any top-1 answer that must be repeatable when values tie.',
    },
    {
      line: 6,
      what: 'Keeps only the first member and closes the first half.',
      why: 'The question wants one member.',
      how: 'The closing parenthesis ends the branch, so LIMIT applies to this half only.',
      alternatives: '`fetch first 1 row only` is the standard spelling.',
      tradeoff: 'LIMIT is shorter and also works in MySQL.',
      when: 'Top-1 answers inside a larger statement.',
    },
    {
      line: 7,
      what: 'Stacks the second half under the first without removing duplicates.',
      why: 'If the member’s name equals the film’s title, both rows must still appear.',
      how: 'UNION ALL appends rows as they are; UNION would merge identical values.',
      alternatives: 'Plain UNION, which is wrong when the two answers are the same text.',
      tradeoff: 'UNION ALL is also cheaper: it skips the duplicate check.',
      when: 'Combining results whose rows mean different things.',
    },
    {
      line: 8,
      what: 'Starts the second half: the title of the best-rated film in February 2020.',
      why: 'This half answers the film question into the same results column.',
      how: 'The column name comes from the first half, so no alias is needed here.',
      alternatives: 'Adding `as results` here too is allowed and changes nothing.',
      tradeoff: 'Only the first half’s names are used by a union.',
      when: 'The second branch of a union.',
    },
    {
      line: 9,
      what: 'Reads every rating again, independently of the first half.',
      why: 'The film question needs its own grouping and its own date filter.',
      how: 'Each half of a union is a complete query with its own FROM.',
      alternatives: 'A shared CTE of February ratings could feed this half.',
      tradeoff: 'Repeating the table is clearer than sharing one intermediate.',
      when: 'Two independent questions over the same table.',
    },
    {
      line: 10,
      what: 'Attaches the film’s title to each rating.',
      why: 'The answer is a title, which lives in movies.',
      how: 'Each rating row matches exactly one film by movie_id.',
      alternatives: 'Ranking movie_id first and looking the title up afterwards works too.',
      tradeoff: 'The join keeps the tie-break on title in the same ORDER BY.',
      when: 'Ranking items by a score and showing their label.',
    },
    {
      line: 11,
      what: 'Keeps only ratings given during February 2020.',
      why: 'The film is judged on February ratings only.',
      how: 'A half-open range: from 1 February up to, but not including, 1 March. Paper Kites’ 2 March rating is dropped.',
      alternatives: "to_char(created_at, 'YYYY-MM') = '2020-02' gives the same rows.",
      tradeoff: 'The range can use an index and needs no month length.',
      when: 'Filtering a calendar month.',
    },
    {
      line: 12,
      what: 'Makes one group per film for the averages.',
      why: 'The average is per film; the title is grouped so it can be shown.',
      how: 'movie_id keeps two films with the same title apart.',
      alternatives: 'Grouping by title alone would merge remakes with the same name.',
      tradeoff: 'Group by the key, display the label.',
      when: 'Per-item averages that show a name.',
    },
    {
      line: 13,
      what: 'Puts the highest February average first, breaking ties alphabetically by title.',
      why: 'The question asks for the alphabetically smaller title when averages are equal.',
      how: 'Monsoon Road and Paper Kites both average 4.5; `m.title` puts Monsoon Road first.',
      alternatives: 'Ordering by sum or count instead of avg would answer a different question.',
      tradeoff: 'avg of integers gives an exact numeric in PostgreSQL, so ties compare exactly.',
      when: 'Picking the best-scored item with a deterministic tie-break.',
    },
    {
      line: 14,
      what: 'Keeps only the first film, closes the second half and ends the statement.',
      why: 'The question wants one film.',
      how: 'With no February ratings this half returns nothing at all.',
      alternatives: '`fetch first 1 row only` inside the parentheses.',
      tradeoff: 'LIMIT is shorter and also works in MySQL.',
      when: 'Top-1 answers inside a union branch.',
    },
  ],
  alternatives: [
    {
      name: 'One CTE per half',
      sql: `with top_member as (
  select u.name as results
  from movie_rating r
  join users u on u.user_id = r.user_id
  group by u.user_id, u.name
  order by count(*) desc, u.name
  limit 1
), top_film as (
  select m.title as results
  from movie_rating r
  join movies m on m.movie_id = r.movie_id
  where r.created_at >= date '2020-02-01' and r.created_at < date '2020-03-01'
  group by m.movie_id, m.title
  order by avg(r.rating) desc, m.title
  limit 1
)
select results from top_member
union all
select results from top_film;`,
      verdict: 'equivalent',
      explanation: 'Each CTE holds one answer; the final UNION ALL stacks them exactly like the parenthesised branches.',
      readability: 'Each half has a name, which helps when the halves grow.',
      performance: 'The same work.',
      prefer: 'This when the halves are long; the parentheses when they are short.',
    },
    {
      name: 'Plain UNION',
      sql: `(select u.name as results
from movie_rating r
join users u on u.user_id = r.user_id
group by u.user_id, u.name
order by count(*) desc, u.name
limit 1)
union
(select m.title
from movie_rating r
join movies m on m.movie_id = r.movie_id
where r.created_at >= date '2020-02-01' and r.created_at < date '2020-03-01'
group by m.movie_id, m.title
order by avg(r.rating) desc, m.title
limit 1);`,
      verdict: 'differs',
      differsOn: ['same-name'],
      explanation: 'UNION removes duplicate rows, so when the member and the film are both called Rebecca only one row is left.',
      readability: 'Looks the same.',
      performance: 'Slightly slower: it has to check for duplicates.',
      prefer: 'The reference: the two rows mean different things.',
    },
  ],
  debugging: [
    {
      name: 'ORDER BY and LIMIT without parentheses',
      sql: `select u.name as results
from movie_rating r
join users u on u.user_id = r.user_id
group by u.user_id, u.name
order by count(*) desc, u.name
limit 1
union all
select m.title
from movie_rating r
join movies m on m.movie_id = r.movie_id
where r.created_at >= date '2020-02-01' and r.created_at < date '2020-03-01'
group by m.movie_id, m.title
order by avg(r.rating) desc, m.title
limit 1;`,
      errorPattern: 'syntax error at or near "union"',
      what: 'PostgreSQL refuses the statement.',
      where: 'The first `limit 1` followed by `union all`.',
      why: 'Without parentheses, ORDER BY and LIMIT may appear only once, at the end, and then apply to the whole union.',
      diagnose: 'A syntax error pointing at the word union.',
      fix: 'Wrap each half in parentheses, or move each half into a CTE.',
      prevent: 'Parenthesise any union branch that has its own ORDER BY or LIMIT.',
    },
    {
      name: 'Forgetting the February filter',
      sql: `(select u.name as results
from movie_rating r
join users u on u.user_id = r.user_id
group by u.user_id, u.name
order by count(*) desc, u.name
limit 1)
union all
(select m.title
from movie_rating r
join movies m on m.movie_id = r.movie_id
group by m.movie_id, m.title
order by avg(r.rating) desc, m.title
limit 1);`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; the film is judged on all its ratings, so Paper Kites’ March 5 lifts it above Monsoon Road.',
      where: 'The second half has no WHERE on created_at.',
      why: 'Only February 2020 ratings should count for the film.',
      diagnose: 'Recompute the winning film’s average from February ratings only.',
      fix: "Add `where r.created_at >= date '2020-02-01' and r.created_at < date '2020-03-01'`.",
      prevent: 'Re-read which half of the question carries the date condition.',
    },
  ],
  experiments: [
    {
      name: 'Bilal rates one more film, in December',
      hypothesis: 'A fourth rating makes Bilal the busiest member, and the film half is unchanged because December is outside February.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into movies (movie_id, title) values (4, 'Quiet Harbour')", "insert into movie_rating (movie_id, user_id, rating, created_at) values (4, 2, 1, '2019-12-30')"],
      why: 'The member count uses ratings from any date, so Bilal goes from 3 to 4; the film half still sees only February.',
      conclusion: 'The two halves answer separate questions and only one has a date filter.',
      changesResult: true,
    },
    {
      name: 'See every February average',
      hypothesis: 'Listing the averages without LIMIT shows the 4.5 tie that the title breaks.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select m.title, avg(r.rating) as avg_rating
from movie_rating r
join movies m on m.movie_id = r.movie_id
where r.created_at >= date '2020-02-01' and r.created_at < date '2020-03-01'
group by m.movie_id, m.title
order by avg(r.rating) desc, m.title;`,
      why: 'Monsoon Road and Paper Kites both show 4.5 and The Long Tide 2; the tie-break picks Monsoon Road.',
      conclusion: 'Look at the full ranking before trusting a top-1 with ties.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A small streaming club posts two facts each month: the member who has rated the most films, and the film with the best average rating in February 2020.',
    statement: 'Return one column, results, with two rows: the name of the member who rated the most films (alphabetically smaller name on a tie), and the title of the film with the highest average rating in February 2020 (alphabetically smaller title on a tie). Any row order is accepted.',
    objective: 'Answer two independent top-1 questions and stack them with UNION ALL, each half with its own ORDER BY and LIMIT.',
    assumptions: ['A member rates a film at most once.', 'Ratings are whole numbers from 1 to 5.'],
    intuition: 'Write two small queries — busiest member, best February film — each ending in ORDER BY … LIMIT 1, then stack them.',
    construction: ['Count ratings per member, order by count desc then name, take 1.', 'Average February ratings per film, order by average desc then title, take 1.', 'Parenthesise each half and join them with UNION ALL.'],
    processing: 'Half 1: FROM ratings → JOIN users → GROUP BY member → ORDER BY count, name → LIMIT 1. Half 2: FROM ratings → JOIN movies → WHERE February → GROUP BY film → ORDER BY avg, title → LIMIT 1. Then UNION ALL.',
    complexity: 'Two grouping passes over the ratings plus two small sorts: about O(r log r).',
    mistakes: ['UNION instead of UNION ALL.', 'ORDER BY / LIMIT inside a branch without parentheses.', 'Applying the February filter to the member count too.', 'Forgetting the alphabetical tie-break.'],
    hints: ['Are these one question or two?', 'What happens to two equal rows in a UNION?', 'Which half has a date condition?'],
    edgeCases: ['Ties broken alphabetically in both halves.', 'Member name equal to film title: two rows.', 'No ratings: empty answer.'],
    postgresNotes: ['PostgreSQL’s avg of integers returns an exact numeric, so 4.5 = 4.5 ties are exact; MySQL returns a decimal too.', 'Both databases need parentheses around a union branch with its own ORDER BY and LIMIT.'],
    practice: 'Add a third row: the film rated by the most members across all time.',
  },
};
