import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.name, coalesce(sum(r.distance), 0) as travelled
from users u
left join rides r on r.user_id = u.id
group by u.id, u.name
order by travelled desc, u.name;`;

export const topTravellers: SqlProblemDef = {
  id: 'top-travellers',
  title: 'Distance travelled by every rider',
  catalogueIds: ['lc1407'],
  interpreted: true,
  area: 13,
  concepts: ['LEFT JOIN', 'SUM over no rows is NULL', 'COALESCE', 'two people with the same name', 'grouping by a key, not a label'],
  tables: [
    {
      name: 'users',
      meaning: 'One row per person registered with a bike-taxi app. Names are not unique.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Account number.' },
        { name: 'name', type: 'text', meaning: 'The name on the account.' },
      ],
    },
    {
      name: 'rides',
      meaning: 'One row per completed ride.',
      columns: [
        { name: 'id', type: 'integer', primaryKey: true, meaning: 'Ride number.' },
        { name: 'user_id', type: 'integer', references: 'users.id', meaning: 'Who took the ride.' },
        { name: 'distance', type: 'integer', meaning: 'Kilometres travelled.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Two different people are both called Ravi and must stay separate; Zoya has no rides and must show 0; three people tie on 200.',
      rows: {
        users: [
          [1, 'Meera'],
          [2, 'Ravi'],
          [3, 'Ravi'],
          [4, 'Tanvi'],
          [5, 'Zoya'],
        ],
        rides: [
          [1, 1, 120],
          [2, 1, 80],
          [3, 2, 200],
          [4, 3, 50],
          [5, 4, 200],
        ],
      },
    },
    {
      id: 'no-rides',
      name: 'Launch day: no rides yet',
      why: 'Everyone has travelled 0. Without COALESCE they would show NULL instead.',
      rows: {
        users: [
          [1, 'Meera'],
          [2, 'Ravi'],
        ],
        rides: [],
      },
    },
    {
      id: 'no-users',
      name: 'No accounts',
      why: 'With no users there is nobody to report, so the answer is empty.',
      rows: { users: [], rides: [] },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'travelled'],
      rows: [
        ['Meera', 200],
        ['Ravi', 200],
        ['Tanvi', 200],
        ['Ravi', 50],
        ['Zoya', 0],
      ],
    },
    'no-rides': {
      columns: ['name', 'travelled'],
      rows: [
        ['Meera', 0],
        ['Ravi', 0],
      ],
    },
    'no-users': { columns: ['name', 'travelled'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each rider’s name and total distance, with 0 for riders who never rode.',
      why: 'The app wants a leaderboard that includes everyone.',
      how: '`sum(r.distance)` adds the distances in the group. For Zoya the group holds one padded row whose distance is NULL; SUM ignores NULLs and, with nothing left to add, returns NULL. COALESCE replaces that NULL with 0.',
      alternatives: '`sum(coalesce(r.distance, 0))` replaces NULL before adding; the result is the same.',
      tradeoff: 'COALESCE outside the SUM is applied once per group; inside, once per row. Both are correct here.',
      when: 'Totals after a LEFT JOIN, where “nothing” must read as 0.',
    },
    {
      line: 2,
      what: 'Reads every user, calling the table `u`.',
      why: 'Riders with no rides must appear, so users is the preserved, left side.',
      how: 'Five users in the sample, two of them called Ravi.',
      alternatives: 'Starting from rides would leave Zoya out entirely.',
      tradeoff: 'Start from the table whose every row belongs in the answer.',
      when: 'Leaderboards and reports that list every member.',
    },
    {
      line: 3,
      what: 'Attaches each user’s rides; a user with none gets one row of NULLs.',
      why: 'The distances are in rides, and the LEFT JOIN keeps users who have none.',
      how: 'Meera matches two rides and becomes two rows; Zoya matches nothing and stays as one row with NULL distance.',
      alternatives: 'An INNER JOIN, which drops Zoya because she has no ride to match.',
      tradeoff: 'LEFT JOIN keeps everyone and brings NULLs that SUM and COALESCE then handle.',
      when: 'Whenever “has none” is a valid answer.',
    },
    {
      line: 4,
      what: 'Makes one group per ACCOUNT, not per name.',
      why: 'Two different people are called Ravi. Grouping by name alone would merge them into one Ravi with 250 km.',
      how: '`u.id` is unique, so each group is one person; `u.name` is listed so it can be shown (PostgreSQL would also accept it without, because id is the primary key).',
      alternatives: '`group by u.name` — wrong whenever names repeat.',
      tradeoff: 'A label (name) is for display; a key (id) is for grouping. Mixing the two up silently merges different things.',
      when: 'Any group-by where the readable column is not unique.',
    },
    {
      line: 5,
      what: 'Ranks by distance, highest first, then by name, and ends the statement.',
      why: 'A leaderboard is highest first; the name makes ties come out in a fixed order.',
      how: '`travelled` is the output column’s alias — ORDER BY may name an output column on its own. Meera, Ravi and Tanvi tie on 200 and are ordered by name.',
      alternatives: '`order by 2 desc, 1` uses column positions, which break silently if the SELECT list changes.',
      tradeoff: 'An alias reads best, but only on its own: an expression such as `travelled + 0` cannot use it (see Debugging).',
      when: 'Rankings with possible ties.',
    },
  ],
  alternatives: [
    {
      name: 'Group by name only',
      sql: `select u.name, coalesce(sum(r.distance), 0) as travelled
from users u
left join rides r on r.user_id = u.id
group by u.name
order by travelled desc, u.name;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Merges the two Ravis into one row of 250 km. The other datasets have unique names, so they agree.',
      readability: 'Looks simpler.',
      performance: 'Same.',
      prefer: 'The reference: group by the key.',
    },
    {
      name: 'No COALESCE',
      sql: `select u.name, sum(r.distance) as travelled
from users u
left join rides r on r.user_id = u.id
group by u.id, u.name
order by travelled desc, u.name;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-rides'],
      explanation: 'Riders with no rides get NULL instead of 0 — and with DESC, PostgreSQL sorts NULL first, so Zoya jumps to the top of the leaderboard.',
      readability: 'Shorter.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Inner join',
      sql: `select u.name, coalesce(sum(r.distance), 0) as travelled
from users u
join rides r on r.user_id = u.id
group by u.id, u.name
order by travelled desc, u.name;`,
      errorPattern: null,
      differsOn: ['sample', 'no-rides'],
      what: 'No error; riders with no rides are missing.',
      where: '`join rides` without LEFT.',
      why: 'An inner join drops users with no matching ride before grouping, so COALESCE never gets a chance.',
      diagnose: 'Compare the number of result rows with the number of users.',
      fix: 'Use `left join rides`.',
      prevent: 'Decide first whether “none” belongs in the answer; if it does, use LEFT JOIN.',
    },
    {
      name: 'Alias inside an ORDER BY expression',
      sql: `select u.name, coalesce(sum(r.distance), 0) as travelled
from users u
left join rides r on r.user_id = u.id
group by u.id, u.name
order by travelled + 0 desc;`,
      errorPattern: 'column "travelled" does not exist',
      what: 'PostgreSQL says the column does not exist, although it is right there in SELECT.',
      where: 'ORDER BY `travelled + 0`.',
      why: 'ORDER BY can name an output alias only on its own. Inside an expression the name is looked up among the input columns, where there is no `travelled`.',
      diagnose: 'A “does not exist” error for a name you defined with AS: check whether it is used inside an expression.',
      fix: 'Order by the alias alone, or repeat the expression: `order by coalesce(sum(r.distance), 0) desc`.',
      prevent: 'Use aliases in ORDER BY only bare.',
    },
  ],
  experiments: [
    {
      name: 'Group by key or by name',
      hypothesis: 'Grouping by name merges the two Ravis.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select u.name, coalesce(sum(r.distance), 0) as travelled
from users u
left join rides r on r.user_id = u.id
group by u.name
order by travelled desc, u.name;`,
      why: 'Ravi (2) rode 200 and Ravi (3) rode 50; merged they become one Ravi with 250 at the top.',
      conclusion: 'Group by what identifies a thing, then show what describes it.',
      changesResult: true,
    },
    {
      name: 'Zoya takes a long ride',
      hypothesis: 'One ride of 500 km moves Zoya from last to first.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['insert into rides (id, user_id, distance) values (6, 5, 500)'],
      why: 'Zoya’s group now has a real distance, so SUM returns 500 and COALESCE leaves it alone.',
      conclusion: 'COALESCE only fills in a total that does not exist; it never changes a real one.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A bike-taxi app shows a leaderboard of how far each rider has travelled, and everyone should be on it — including people who have not ridden yet.',
    statement: 'Return every user’s name and total distance travelled (0 if none), highest first, ties broken by name. Two users can share a name and must be kept apart.',
    objective: 'Total values after a LEFT JOIN, turn a missing total into 0 with COALESCE, and group by a key rather than a display name.',
    assumptions: ['Every ride belongs to a registered user.', 'Names are not unique.'],
    intuition: 'Attach rides to every user, add up each person’s distances, and say 0 for people with nothing to add up.',
    construction: ['LEFT JOIN users to rides.', 'Group by user id and name; SUM the distance.', 'Notice the NULL for a user with no rides.', 'Wrap the SUM in COALESCE(…, 0).', 'Order by the total, then name.'],
    processing: 'Logically: FROM users → LEFT JOIN rides → GROUP BY u.id, u.name → SELECT computes COALESCE(SUM(distance), 0) → ORDER BY travelled DESC, name.',
    complexity: 'One join and one grouping pass: about O(u + r), plus sorting the users.',
    mistakes: ['Grouping by name, which merges different people.', 'Forgetting COALESCE, so “none” is NULL and sorts first in DESC.', 'Using an inner join.'],
    hints: ['What does SUM return for a group whose only value is NULL?', 'How many people are called Ravi?', 'What does DESC do with NULL?'],
    edgeCases: ['Same name, different people: separate rows.', 'No rides: 0.', 'Ties on distance: ordered by name.'],
    practice: 'Add a column with each rider’s number of rides (0 for none) and keep only riders whose average ride is over 60 km.',
  },
};
