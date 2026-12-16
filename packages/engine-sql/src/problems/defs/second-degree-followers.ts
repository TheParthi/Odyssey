import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select f1.follower, count(distinct f2.follower) as num
from follow f1
join follow f2 on f2.followee = f1.follower
group by f1.follower
order by f1.follower;`;

export const secondDegreeFollowers: SqlProblemDef = {
  id: 'second-degree-followers',
  title: 'Second-degree followers and their audience',
  catalogueIds: ['lc614'],
  interpreted: false,
  area: 11,
  concepts: ['self-join along a follow edge', 'an inner join that enforces two conditions at once', 'COUNT(DISTINCT) against join fan-out', 'GROUP BY with ORDER BY'],
  tables: [
    {
      name: 'follow',
      meaning: 'Who follows whom on a recipe-sharing app. Each row means follower follows followee.',
      columns: [
        { name: 'followee', type: 'text', primaryKey: true, meaning: 'The user being followed.' },
        { name: 'follower', type: 'text', primaryKey: true, meaning: 'The user doing the following. Never the same as followee.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Priya follows Chef_Ravi and is followed by Gokul and Hema, so she reports 2; Gokul follows Priya and is followed by Ilan, so he reports 1. Chef_Ravi follows nobody and is excluded.',
      rows: {
        follow: [
          ['chef_ravi', 'priya'],
          ['priya', 'gokul'],
          ['priya', 'hema'],
          ['gokul', 'ilan'],
          ['chef_ravi', 'hema'],
        ],
      },
    },
    {
      id: 'fan-out',
      name: 'A user who follows several people',
      why: 'Asha follows three accounts and has two followers. The join repeats each follower three times, so only COUNT(DISTINCT) gives the true 2.',
      rows: {
        follow: [
          ['bala', 'asha'],
          ['chitra', 'asha'],
          ['dev', 'asha'],
          ['asha', 'esther'],
          ['asha', 'faiz'],
        ],
      },
    },
    {
      id: 'one-way-stars',
      name: 'Followers who are never followed',
      why: 'Everyone follows one of two celebrity chefs who follow nobody, so no user both follows and is followed: the answer is empty.',
      rows: {
        follow: [
          ['chef_ravi', 'priya'],
          ['chef_ravi', 'gokul'],
          ['chef_meena', 'priya'],
          ['chef_meena', 'hema'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['follower', 'num'],
      rows: [['gokul', 1], ['priya', 2]],
    },
    'fan-out': {
      columns: ['follower', 'num'],
      rows: [['asha', 2]],
    },
    'one-way-stars': {
      columns: ['follower', 'num'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each second-degree user and how many different people follow them.',
      why: 'The output is the user (shown in the follower column) and their follower count, num.',
      how: 'Priya appears as f1.follower; her followers via f2 are gokul and hema, so num is 2.',
      alternatives: 'count(*) would count joined rows, inflated by every account the user follows.',
      tradeoff: 'DISTINCT costs a sort or hash per group, but it is what makes the count honest.',
      when: 'Counting after a join that can repeat the counted values.',
    },
    {
      line: 2,
      what: 'Reads each follow edge as “this user follows someone”, calling it f1.',
      why: 'f1.follower is a user who follows at least one person, the first of the two conditions.',
      how: 'Rows like (chef_ravi, priya) say priya follows someone.',
      alternatives: 'A WHERE EXISTS on follow can test the “follows someone” condition instead.',
      tradeoff: 'The join brings both conditions together in one place.',
      when: 'Graph questions stored as an edge table.',
    },
    {
      line: 3,
      what: 'Finds the people who follow that same user, calling those edges f2.',
      why: 'An inner join keeps only users who are also followed, the second condition.',
      how: 'priya matches f2 rows (priya, gokul) and (priya, hema); chef_ravi follows nobody, so it is never an f1.follower.',
      alternatives: 'A correlated subquery counting follow rows where followee = the user.',
      tradeoff: 'The join can multiply rows (fan-out), so the count must be DISTINCT.',
      when: 'Walking one step along a graph edge.',
    },
    {
      line: 4,
      what: 'Makes one group per second-degree user.',
      why: 'The count is reported per user.',
      how: 'Priya’s joined rows form one group, Gokul’s another.',
      alternatives: 'Grouping by f2.followee is the same value after the join condition.',
      tradeoff: 'Group by the column you select, so the output and the grouping agree.',
      when: 'Per-entity aggregates after a self-join.',
    },
    {
      line: 5,
      what: 'Sorts the users alphabetically.',
      why: 'The question asks for the result ordered by the user’s name.',
      how: 'gokul sorts before priya, so Gokul’s row (num 1) is printed first.',
      alternatives: 'order by 1 sorts by the first column by position.',
      tradeoff: 'The name is unique per group, so this order is fully determined.',
      when: 'Any list presented by name.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated count with EXISTS',
      sql: `select f.followee as follower, count(*) as num
from follow f
where exists (select 1 from follow g where g.follower = f.followee)
group by f.followee
order by f.followee;`,
      verdict: 'equivalent',
      explanation: 'Count each user’s followers directly from the edges where they are the followee, keeping only users who also appear as a follower somewhere. Each (followee, follower) edge is unique, so count(*) needs no DISTINCT.',
      readability: 'States the two conditions separately, which some find clearer.',
      performance: 'No fan-out; the EXISTS check stops at the first match.',
      prefer: 'This on large graphs; the join when practising self-joins.',
    },
    {
      name: 'Plain COUNT after the join',
      sql: `select f1.follower, count(*) as num
from follow f1
join follow f2 on f2.followee = f1.follower
group by f1.follower
order by f1.follower;`,
      verdict: 'differs',
      differsOn: ['fan-out'],
      explanation: 'Asha follows three accounts, so each of her two followers is joined three times and the count becomes 6.',
      readability: 'Looks identical apart from one keyword.',
      performance: 'Saves the DISTINCT step and is wrong.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Joining the wrong way round',
      sql: `select f1.follower, count(distinct f2.follower) as num
from follow f1
join follow f2 on f2.follower = f1.followee
group by f1.follower
order by f1.follower;`,
      errorPattern: null,
      differsOn: ['sample', 'fan-out'],
      what: 'No error; the wrong users are reported with the wrong numbers.',
      where: 'The ON condition matches f2.follower with f1.followee.',
      why: 'That edge says “the person I follow also follows someone”, a different relationship from “I am followed”.',
      diagnose: 'A user nobody follows shows up, or a known second-degree user is missing.',
      fix: 'Join on f2.followee = f1.follower: the user being followed is the same person who follows.',
      prevent: 'Read each join aloud as a sentence about the graph before running it.',
    },
    {
      name: 'A text value in double quotes',
      sql: `select f1.follower, count(distinct f2.follower) as num
from follow f1
join follow f2 on f2.followee = f1.follower
where f2.follower <> "ilan"
group by f1.follower
order by f1.follower;`,
      errorPattern: 'column "ilan" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The comparison with "ilan" in the WHERE clause.',
      why: 'In PostgreSQL double quotes name a column or table; only single quotes make a text value. MySQL accepts both for strings.',
      diagnose: 'An error saying column "ilan" does not exist, although ilan is a user name.',
      fix: "Write the value in single quotes: <> 'ilan'.",
      prevent: 'Single quotes for values, double quotes only for identifiers.',
    },
  ],
  experiments: [
    {
      name: 'Chef_Ravi follows someone back',
      hypothesis: 'If chef_ravi follows hema, chef_ravi becomes second-degree with 2 followers, and hema with 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into follow (followee, follower) values ('hema', 'chef_ravi')"],
      why: 'Both users now follow someone and are followed by someone.',
      conclusion: 'One new edge can satisfy the two conditions for two different users at once.',
      changesResult: true,
    },
    {
      name: 'Remove DISTINCT on the sample',
      hypothesis: 'In the sample each second-degree user follows exactly one account, so count(*) gives the same numbers.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select f1.follower, count(*) as num
from follow f1
join follow f2 on f2.followee = f1.follower
group by f1.follower
order by f1.follower;`,
      why: 'Without fan-out, each follower is joined once.',
      conclusion: 'A bug that hides on one dataset is still a bug; the fan-out case exposes it.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A recipe-sharing app wants to find “connector” users: people who follow at least one cook and are themselves followed, to invite them to a creator programme.',
    statement: 'From follow, return each user who both follows at least one user and is followed by at least one user, with num, the number of distinct users following them. Name the user column follower and sort by it.',
    objective: 'Use a self-join along the follow edge to enforce both conditions, and COUNT(DISTINCT) so join fan-out does not inflate the count.',
    assumptions: ['(followee, follower) pairs are unique.', 'Nobody follows themselves.', 'Names compare in plain alphabetical order.'],
    intuition: 'Join “X follows someone” to “someone follows X”; only users with both kinds of edge survive, and their distinct followers are the count.',
    construction: ['Read follow as f1 (X follows someone).', 'Join follow as f2 where f2.followee = f1.follower (someone follows X).', 'Group by X.', 'Count distinct f2.follower.', 'Order by X.'],
    processing: 'FROM follow f1 → JOIN follow f2 → GROUP BY f1.follower → COUNT(DISTINCT f2.follower) → SELECT → ORDER BY.',
    complexity: 'The self-join can produce (followed accounts × followers) rows per user; DISTINCT then collapses them. With an index on followee it is near linear in the output.',
    mistakes: ['Plain count(*), inflated by every account the user follows.', 'Joining followee to followee or follower to follower.', 'Including users who are followed but follow nobody.'],
    hints: ['Which column of f2 must equal f1.follower?', 'If Asha follows three people, how many times is each of her followers joined?'],
    edgeCases: ['A user who follows many accounts (fan-out).', 'Celebrities who follow nobody: excluded.', 'No connector users: empty result.'],
    postgresNotes: ['MySQL accepts "text" in double quotes as a string; PostgreSQL reads it as a column name, so values must use single quotes.', 'COUNT(DISTINCT …) behaves the same in both.'],
    practice: 'Also show how many accounts each connector user follows.',
  },
};
