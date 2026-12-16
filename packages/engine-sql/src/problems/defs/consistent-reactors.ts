import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select r.user_id,
       r.reaction as dominant_reaction,
       round(count(*)::numeric / (select count(*) from reactions t where t.user_id = r.user_id), 2) as reaction_ratio
from reactions r
group by r.user_id, r.reaction
having (select count(*) from reactions t where t.user_id = r.user_id) >= 5
   and 10 * count(*) >= 6 * (select count(*) from reactions t where t.user_id = r.user_id)
order by reaction_ratio desc, r.user_id;`;

const WINDOW_FORM = `with per_reaction as (
  select user_id, reaction, count(*) as n,
         sum(count(*)) over (partition by user_id) as total,
         row_number() over (partition by user_id order by count(*) desc, reaction) as rn
  from reactions
  group by user_id, reaction
)
select user_id,
       reaction as dominant_reaction,
       round(n / total, 2) as reaction_ratio
from per_reaction
where rn = 1
  and total >= 5
  and n >= 0.6 * total
order by reaction_ratio desc, user_id;`;

export const consistentReactors: SqlProblemDef = {
  id: 'consistent-reactors',
  title: 'Users who nearly always react the same way',
  catalogueIds: ['lc3808'],
  interpreted: false,
  area: 10,
  concepts: ['grouping by user and value to count each value', 'a correlated subquery for the user’s total', 'a share of 60% or more is automatically the most common', 'numeric division and ROUND', 'ROW_NUMBER as the window version'],
  tables: [
    {
      name: 'reactions',
      meaning: 'Reactions people left on posts in a neighbourhood community app. A user reacts to a post at most once.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The person who reacted.' },
        { name: 'content_id', type: 'integer', primaryKey: true, meaning: 'The post they reacted to.' },
        { name: 'reaction', type: 'text', meaning: "The reaction chosen: 'like', 'love', 'haha', 'wow', 'sad' or 'angry'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1 likes 5 of 6 posts (0.83), user 5 says wow on 5 of 8 (0.625 rounds to 0.63) and user 2 loves exactly 3 of 5 (0.60). User 3 has only four reactions and user 4’s top reaction is 4 of 7, under 60%.',
      rows: {
        reactions: [
          [1, 201, 'like'], [1, 202, 'like'], [1, 203, 'love'], [1, 204, 'like'], [1, 205, 'like'], [1, 206, 'like'],
          [2, 201, 'love'], [2, 207, 'haha'], [2, 208, 'love'], [2, 209, 'wow'], [2, 210, 'love'],
          [3, 201, 'like'], [3, 202, 'like'], [3, 203, 'like'], [3, 204, 'like'],
          [4, 205, 'haha'], [4, 206, 'like'], [4, 207, 'haha'], [4, 208, 'like'], [4, 209, 'haha'], [4, 210, 'like'], [4, 211, 'haha'],
          [5, 201, 'wow'], [5, 202, 'like'], [5, 203, 'wow'], [5, 204, 'sad'], [5, 205, 'wow'], [5, 206, 'like'], [5, 207, 'wow'], [5, 208, 'wow'],
        ],
      },
    },
    {
      id: 'ties-and-splits',
      name: 'Tied ratios and a split favourite',
      why: 'Users 11 (6 of 10) and 12 (3 of 5) both land on exactly 0.60, so user id breaks the tie; user 10 is 100% sad; user 13 splits 2-2-1 with no reaction reaching 60%.',
      rows: {
        reactions: [
          [10, 301, 'sad'], [10, 302, 'sad'], [10, 303, 'sad'], [10, 304, 'sad'], [10, 305, 'sad'],
          [11, 301, 'like'], [11, 302, 'love'], [11, 303, 'like'], [11, 304, 'love'], [11, 305, 'like'],
          [11, 306, 'love'], [11, 307, 'like'], [11, 308, 'love'], [11, 309, 'like'], [11, 310, 'like'],
          [12, 301, 'love'], [12, 302, 'like'], [12, 303, 'like'], [12, 304, 'love'], [12, 305, 'like'],
          [13, 301, 'like'], [13, 302, 'love'], [13, 303, 'like'], [13, 304, 'love'], [13, 305, 'wow'],
          [14, 301, 'angry'], [14, 302, 'angry'], [14, 303, 'sad'], [14, 304, 'angry'], [14, 305, 'angry'],
          [14, 306, 'wow'], [14, 307, 'angry'], [14, 308, 'sad'], [14, 309, 'angry'],
        ],
      },
    },
    {
      id: 'no-consistent-users',
      name: 'Nobody is consistent',
      why: 'One user always loves but has reacted only three times, and the other reacted six times with no reaction above half, so the answer is empty.',
      rows: {
        reactions: [
          [21, 401, 'love'], [21, 402, 'love'], [21, 403, 'love'],
          [22, 401, 'like'], [22, 402, 'haha'], [22, 403, 'like'], [22, 404, 'wow'], [22, 405, 'haha'], [22, 406, 'like'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['user_id', 'dominant_reaction', 'reaction_ratio'],
      rows: [[1, 'like', '0.83'], [5, 'wow', '0.63'], [2, 'love', '0.60']],
    },
    'ties-and-splits': {
      columns: ['user_id', 'dominant_reaction', 'reaction_ratio'],
      rows: [[10, 'sad', '1.00'], [14, 'angry', '0.67'], [11, 'like', '0.60'], [12, 'like', '0.60']],
    },
    'no-consistent-users': {
      columns: ['user_id', 'dominant_reaction', 'reaction_ratio'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the user number for each kept (user, reaction) group.',
      why: 'Only a user’s dominant reaction can pass the 60% rule, so each kept group is one user.',
      how: 'User 1 has groups like (5 rows) and love (1 row); only the like group survives.',
      alternatives: 'A version grouped by user alone would need another step to find the top reaction.',
      tradeoff: 'Grouping by user and reaction gives the per-reaction counts directly.',
      when: 'Finding a dominant value per entity.',
    },
    {
      line: 2,
      what: 'Shows the reaction of the surviving group as the dominant one.',
      why: 'A reaction used on at least 60% of posts is more common than all the others combined.',
      how: 'For user 5 the wow group (5 of 8) is kept, so dominant_reaction is wow.',
      alternatives: 'mode() within group (order by reaction) finds the most common value, but needs a tie rule.',
      tradeoff: 'Relying on the 60% rule avoids ever deciding a tie: two reactions cannot both reach 60%.',
      when: 'Majority or super-majority questions.',
    },
    {
      line: 3,
      what: 'Divides the group’s count by the user’s total reactions and rounds to two decimals.',
      why: 'reaction_ratio is the dominant reaction’s share; ::numeric prevents integer division.',
      how: 'User 5: 5 / 8 = 0.625, which rounds to 0.63. User 2: 3 / 5 = 0.60.',
      alternatives: 'A window sum(count(*)) over (partition by user_id) gives the total without a subquery.',
      tradeoff: 'A correlated count is easy to follow and keeps the query a single SELECT.',
      when: 'Shares of a whole computed per group.',
    },
    {
      line: 4,
      what: 'Reads every reaction, calling the table `r`.',
      why: 'The alias lets the subqueries count the same user’s reactions.',
      how: 'The sample has 30 reactions from five users.',
      alternatives: 'A users table is not needed: everyone of interest has reactions.',
      tradeoff: 'One table with correlated counts is simple and drawable.',
      when: 'Single-table share calculations.',
    },
    {
      line: 5,
      what: 'Makes one group per user and reaction.',
      why: 'Counting each reaction separately is how the most common one is found.',
      how: 'User 4 forms two groups: haha with 4 rows and like with 3 rows.',
      alternatives: 'Grouping by user only would give the total but lose the per-reaction counts.',
      tradeoff: 'Two grouping columns, with the total fetched separately.',
      when: 'Value frequency tables per entity.',
    },
    {
      line: 6,
      what: 'Keeps only users with at least five reactions.',
      why: 'Too few reactions say nothing about consistency.',
      how: 'User 3 has four reactions, so its like group (4 of 4) is dropped despite being 100%.',
      alternatives: 'A CTE or IN subquery of users with count(*) >= 5 would filter before grouping.',
      tradeoff: 'The subquery is evaluated per group; fine for small data, a CTE is better at scale.',
      when: 'Minimum-sample-size rules.',
    },
    {
      line: 7,
      what: 'Keeps the group if its count is at least 60% of the user’s total.',
      why: 'Cross-multiplying by 10 and 6 compares the share exactly, with no division at all.',
      how: 'User 4: 10 × 4 = 40 is less than 6 × 7 = 42, so haha fails. User 2: 30 ≥ 30 passes.',
      alternatives: 'count(*)::numeric / total >= 0.6 is the same test written as a share.',
      tradeoff: 'Integer cross-multiplication is exact and cannot fall into integer division.',
      when: 'Percentage thresholds on counts.',
    },
    {
      line: 8,
      what: 'Lists the most consistent users first, ties broken by smaller user id.',
      why: 'The question orders by the ratio descending, then user id ascending.',
      how: 'Sample: user 1 (0.83), user 5 (0.63), user 2 (0.60). Users 11 and 12 tie at 0.60, so 11 comes first.',
      alternatives: 'Ordering by the unrounded share would give the same order here.',
      tradeoff: 'Sorting by the shown value matches what the reader sees.',
      when: 'Ranked lists with a tie-breaker.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER over reaction counts',
      sql: WINDOW_FORM,
      verdict: 'equivalent',
      explanation: 'Counts each reaction, adds a window total per user and ranks the reactions; the top one is kept if it reaches 60%.',
      readability: 'Shows the “most common reaction” step explicitly, including a tie rule (alphabetical) that never matters for kept users.',
      performance: 'One grouping and one sort per user, without repeated subqueries.',
      prefer: 'This on large tables; the reference to learn the reasoning and see it traced.',
    },
    {
      name: 'Forgetting the five-reaction minimum',
      sql: `select r.user_id,
       r.reaction as dominant_reaction,
       round(count(*)::numeric / (select count(*) from reactions t where t.user_id = r.user_id), 2) as reaction_ratio
from reactions r
group by r.user_id, r.reaction
having 10 * count(*) >= 6 * (select count(*) from reactions t where t.user_id = r.user_id)
order by reaction_ratio desc, r.user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-consistent-users'],
      explanation: 'Users with very few reactions, like user 3 (4 likes) and user 21 (3 loves), show up with a perfect 1.00.',
      readability: 'Shorter.',
      performance: 'Slightly cheaper.',
      prefer: 'The reference: the minimum sample size is part of the question.',
    },
  ],
  debugging: [
    {
      name: 'Integer division in the share',
      sql: `select r.user_id,
       r.reaction as dominant_reaction,
       round(count(*) / (select count(*) from reactions t where t.user_id = r.user_id), 2) as reaction_ratio
from reactions r
group by r.user_id, r.reaction
having (select count(*) from reactions t where t.user_id = r.user_id) >= 5
   and count(*) / (select count(*) from reactions t where t.user_id = r.user_id) >= 0.6
order by reaction_ratio desc, r.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'ties-and-splits'],
      what: 'No error, but only users who used one reaction every time remain, all with 1.00.',
      where: '`count(*) / (select count(*) …)` divides two bigints.',
      why: 'PostgreSQL integer division truncates: 5 / 6 is 0, so the share is 0 unless it is 100%.',
      diagnose: 'Every ratio is exactly 0.00 or 1.00.',
      fix: 'Cast the numerator to numeric, or cross-multiply as the reference does.',
      prevent: 'Make one side numeric before dividing counts.',
    },
    {
      name: 'Output alias in HAVING',
      sql: `select r.user_id,
       r.reaction as dominant_reaction,
       round(count(*)::numeric / (select count(*) from reactions t where t.user_id = r.user_id), 2) as reaction_ratio
from reactions r
group by r.user_id, r.reaction
having reaction_ratio >= 0.6;`,
      errorPattern: 'column "reaction_ratio" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`having reaction_ratio >= 0.6`.',
      why: 'HAVING runs before SELECT, so the alias does not exist yet. MySQL allows this; PostgreSQL does not.',
      diagnose: 'The error names the alias as a missing column.',
      fix: 'Repeat the expression in HAVING (or compute it in a CTE).',
      prevent: 'Only ORDER BY may use SELECT aliases in PostgreSQL.',
    },
  ],
  experiments: [
    {
      name: 'User 4 laughs once more',
      hypothesis: 'One more haha makes user 4’s favourite 5 of 8 = 62.5%, enough to qualify.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into reactions (user_id, content_id, reaction) values (4, 212, 'haha')"],
      why: '10 × 5 = 50 is at least 6 × 8 = 48, so user 4 now appears with haha and 0.63.',
      conclusion: 'The threshold is on the share, so adding a reaction raises both the count and the total.',
      changesResult: true,
    },
    {
      name: 'Share written as a numeric division',
      hypothesis: 'Replacing the cross-multiplication with count(*)::numeric / total >= 0.6 changes nothing, even at exactly 60%.',
      caseId: 'ties-and-splits',
      before: REFERENCE,
      after: `select r.user_id,
       r.reaction as dominant_reaction,
       round(count(*)::numeric / (select count(*) from reactions t where t.user_id = r.user_id), 2) as reaction_ratio
from reactions r
group by r.user_id, r.reaction
having (select count(*) from reactions t where t.user_id = r.user_id) >= 5
   and count(*)::numeric / (select count(*) from reactions t where t.user_id = r.user_id) >= 0.6
order by reaction_ratio desc, r.user_id;`,
      why: 'numeric division is exact for 6 / 10 and 3 / 5, so both users at exactly 0.60 still pass.',
      conclusion: 'With numeric, division and cross-multiplication agree; the trap is only integer division.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A neighbourhood community app wants to spot members whose reactions are predictable — always a like, always a sad face — to test a one-tap reaction button with them.',
    statement: 'For each user with at least 5 reactions, find their most common reaction and its share of all their reactions. Return user_id, dominant_reaction and reaction_ratio (the share, rounded to 2 decimals) for users whose share is at least 0.60. Order by reaction_ratio descending, then user_id ascending.',
    objective: 'Count each value per user, compare it with the user’s total, and notice that a 60% share makes ties for “most common” impossible.',
    assumptions: ['A user reacts to a post at most once.', 'The 60% threshold is inclusive and applied to the exact, unrounded share.'],
    intuition: 'Count how many times each user used each reaction. If one reaction covers at least 60% of a user’s reactions, it must be their favourite, so just keep those (user, reaction) groups.',
    construction: ['Group reactions by user and reaction.', 'Fetch the user’s total reactions with a correlated count.', 'Keep groups where the total is at least 5 and the count is at least 60% of it.', 'Return the share rounded to 2 decimals.', 'Order by the share descending, then user id.'],
    processing: 'FROM reactions r → GROUP BY user, reaction → HAVING total ≥ 5 AND 10·count ≥ 6·total → SELECT share → ORDER BY reaction_ratio DESC, user_id.',
    complexity: 'One grouping pass plus a correlated count per group: about O(n + g · k) for g groups and k reactions per user; the window version is O(n log n).',
    mistakes: ['Integer division making every share 0 or 1.', 'Using the output alias in HAVING.', 'Forgetting the five-reaction minimum.', 'Worrying about tied favourites, which can never reach 60% together.'],
    hints: ['If one reaction has 60%, how much is left for all the others?', 'How do you get the user’s total while grouped by user and reaction?', 'What is 3 / 5 with integers in PostgreSQL?'],
    edgeCases: ['Exactly 60% passes.', 'A split such as 2-2-1 never passes.', 'Fewer than five reactions never pass, even at 100%.', 'Ties on the ratio: user id decides.', 'Nobody qualifies: empty.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (3 / 5 = 0); MySQL returns 0.6. Cast to numeric first.', 'PostgreSQL ROUND(x, n) needs numeric; a float share must be cast with ::numeric.', 'MySQL lets HAVING use SELECT aliases; PostgreSQL does not.'],
    practice: 'Also return the user’s second most common reaction, or NULL if they used only one.',
  },
};
