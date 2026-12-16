import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select actor_id, director_id
from actor_director
group by actor_id, director_id
having count(*) >= 3
order by actor_id, director_id;`;

export const actorDirectorDuos: SqlProblemDef = {
  id: 'actor-director-duos',
  title: 'Actor and director pairs who worked together at least three times',
  catalogueIds: ['tuf72', 'lc1050'],
  interpreted: true,
  area: 10,
  concepts: ['GROUP BY a pair', 'HAVING count(*)', 'pairs are ordered', 'at least means >='],
  tables: [
    {
      name: 'actor_director',
      meaning: 'One row per film an actor made with a director. The same pair appears once for each film together.',
      columns: [
        { name: 'film_id', type: 'integer', primaryKey: true, meaning: 'The film, which identifies the row.' },
        { name: 'actor_id', type: 'integer', meaning: 'The actor.' },
        { name: 'director_id', type: 'integer', meaning: 'The director.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Actor 1 worked with director 1 three times and with director 2 twice; only the first pair qualifies.',
      rows: {
        actor_director: [
          [0, 1, 1],
          [1, 1, 1],
          [2, 1, 1],
          [3, 1, 2],
          [4, 1, 2],
          [5, 2, 1],
          [6, 2, 1],
        ],
      },
    },
    {
      id: 'reversed-ids',
      name: 'Same numbers, other roles',
      why: 'Actor 3 with director 4 is not the same pair as actor 4 with director 3: each has two films, so neither qualifies — but adding them up would wrongly give four.',
      rows: {
        actor_director: [
          [10, 3, 4],
          [11, 3, 4],
          [12, 4, 3],
          [13, 4, 3],
          [14, 5, 5],
          [15, 5, 5],
          [16, 5, 5],
          [17, 5, 5],
        ],
      },
    },
    {
      id: 'one-offs',
      name: 'Only one-offs',
      why: 'Every pair made a single film together, so nobody qualifies: an empty result.',
      rows: {
        actor_director: [
          [20, 1, 2],
          [21, 2, 3],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['actor_id', 'director_id'],
      rows: [[1, 1]],
    },
    'reversed-ids': {
      columns: ['actor_id', 'director_id'],
      rows: [[5, 5]],
    },
    'one-offs': {
      columns: ['actor_id', 'director_id'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying actor and director pair.',
      why: 'The answer is a list of pairs.',
      how: 'Both columns are grouping columns, so each has one value per group.',
      alternatives: 'Also return `count(*) as films` to show how many films each pair made.',
      tradeoff: 'The count helps checking; the bare pair matches the question.',
      when: 'Listing the combinations that pass a rule.',
    },
    {
      line: 2,
      what: 'Reads the collaboration table, one row per film.',
      why: 'Each film is one collaboration between its actor and director.',
      how: 'film_id identifies the row; the same (actor, director) pair repeats once per film.',
      alternatives: 'No other table is needed: the pair and the count are both in this one.',
      tradeoff: 'A single-table query keeps the reasoning in one place.',
      when: 'Counting repeated combinations in an event table.',
    },
    {
      line: 3,
      what: 'Makes one group per (actor, director) pair.',
      why: 'The question counts films per pair, not per actor or per director.',
      how: 'The sample’s seven rows become three groups: (1, 1) with 3 rows, (1, 2) with 2 and (2, 1) with 2. The order of the two columns inside a pair matters: (3, 4) and (4, 3) are different groups.',
      alternatives: '`group by actor_id` alone would count all of an actor’s films with every director.',
      tradeoff: 'Grouping by both columns answers about pairs.',
      when: 'Counting how often each combination of two values occurs.',
    },
    {
      line: 4,
      what: 'Keeps pairs with three or more films.',
      why: '“At least three times” includes three.',
      how: 'count(*) is the number of films in the pair’s group; HAVING tests it after grouping.',
      alternatives: '`count(film_id)` counts the same, since film_id is never NULL.',
      tradeoff: 'count(*) is simplest for counting rows.',
      when: 'A threshold on how often something happened.',
    },
    {
      line: 5,
      what: 'Sorts the pairs, for readability only, and ends the statement.',
      why: 'A stable order makes the list easy to compare by eye. The checker does not compare row order on this problem: the same rows in any order pass.',
      how: 'By actor id first, then by director id within the same actor.',
      alternatives: 'Sort by the number of films, highest first.',
      tradeoff: 'Lookup order versus ranking.',
      when: 'Any list of pairs a person will scan or compare.',
    },
  ],
  alternatives: [
    {
      name: 'Pairs made unordered',
      sql: `select least(actor_id, director_id) as actor_id, greatest(actor_id, director_id) as director_id
from actor_director
group by least(actor_id, director_id), greatest(actor_id, director_id)
having count(*) >= 3
order by 1, 2;`,
      verdict: 'differs',
      differsOn: ['sample', 'reversed-ids'],
      explanation: 'Treats (1, 2) and (2, 1) as one pair with four films, and (3, 4) and (4, 3) likewise. But one is actor 3 with director 4 and the other actor 4 with director 3: different people in different roles.',
      readability: 'Clever, and answers a question nobody asked here.',
      performance: 'Same.',
      prefer: 'The reference. This shape is right for symmetric relations such as calls between two people.',
    },
    {
      name: 'Counting the film ids',
      sql: `select actor_id, director_id
from actor_director
group by actor_id, director_id
having count(film_id) >= 3
order by actor_id, director_id;`,
      verdict: 'equivalent',
      explanation: 'film_id is the key and never NULL, so counting it equals counting rows.',
      readability: 'Says what is being counted: films.',
      performance: 'Same.',
      prefer: 'Either.',
    },
  ],
  debugging: [
    {
      name: 'Count in WHERE',
      sql: `select actor_id, director_id
from actor_director
where count(*) >= 3
group by actor_id, director_id;`,
      errorPattern: 'aggregate functions are not allowed in WHERE',
      what: 'PostgreSQL refuses the statement.',
      where: 'WHERE `count(*)`.',
      why: 'WHERE runs on single rows before groups exist.',
      diagnose: 'An aggregate in an error about WHERE: the condition belongs in HAVING.',
      fix: 'Move it to HAVING.',
      prevent: 'Row conditions in WHERE, group conditions in HAVING.',
    },
    {
      name: 'More than three',
      sql: `select actor_id, director_id
from actor_director
group by actor_id, director_id
having count(*) > 3
order by actor_id, director_id;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error; the pair with exactly three films disappears.',
      where: 'HAVING `> 3`.',
      why: '“At least three” includes three.',
      diagnose: 'Test a pair with exactly three films.',
      fix: 'Use `>= 3`.',
      prevent: 'Translate “at least” to `>=`.',
    },
  ],
  experiments: [
    {
      name: 'Every pair with its count',
      hypothesis: 'Removing HAVING shows all pairs and how many films each made.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select actor_id, director_id, count(*) as films
from actor_director
group by actor_id, director_id
order by actor_id, director_id;`,
      why: 'Three pairs appear, with 3, 2 and 2 films.',
      conclusion: 'Look at the groups before filtering them.',
      changesResult: true,
    },
    {
      name: 'A third film for (2, 1)',
      hypothesis: 'One more film by actor 2 with director 1 makes that pair qualify.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into actor_director (film_id, actor_id, director_id) values (7, 2, 1)'],
      why: 'The pair (2, 1) reaches three films.',
      conclusion: 'A group passes HAVING as soon as its count reaches the threshold.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A film database wants to spot actor and director pairs who keep working together.',
    statement: 'Return every (actor_id, director_id) pair that made at least three films together. The rows may come in any order (the order of the two columns inside a pair still matters).',
    objective: 'Group by a pair of columns and filter the groups with HAVING.',
    assumptions: ['Each row is a different film.', 'An actor and a director are different roles, so the order inside a pair matters.'],
    intuition: 'Count how many rows each (actor, director) pair has, and keep the pairs with three or more.',
    construction: ['Group by actor_id, director_id.', 'Count rows per group.', 'HAVING count(*) >= 3.', 'Optionally sort by actor then director for readability; any row order is accepted.'],
    processing: 'Logically: FROM actor_director → GROUP BY actor_id, director_id → HAVING count(*) >= 3 → SELECT the pair → ORDER BY (for display only).',
    complexity: 'One grouping pass, sorting or hashing the rows by the group key: about O(n log n).',
    mistakes: ['Putting the count in WHERE.', 'Using `> 3`.', 'Merging (a, b) with (b, a).'],
    hints: ['What identifies a collaboration?', 'Which clause filters groups?', 'Is actor 3 with director 4 the same as actor 4 with director 3?'],
    edgeCases: ['Exactly three films qualifies.', 'Reversed ids are different pairs.', 'No repeated pairs: empty result.'],
    practice: 'For each actor, return the director they worked with most often.',
  },
};
