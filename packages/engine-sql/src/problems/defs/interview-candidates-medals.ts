import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.name, u.mail
from users u
where (select count(*) from contests g where g.gold_medal = u.user_id) >= 3
   or exists (select 1
              from contests c1
              join contests c2 on c2.contest_id = c1.contest_id + 1
              join contests c3 on c3.contest_id = c1.contest_id + 2
              where u.user_id in (c1.gold_medal, c1.silver_medal, c1.bronze_medal)
                and u.user_id in (c2.gold_medal, c2.silver_medal, c2.bronze_medal)
                and u.user_id in (c3.gold_medal, c3.silver_medal, c3.bronze_medal))
order by u.name;`;

export const interviewCandidatesMedals: SqlProblemDef = {
  id: 'interview-candidates-medals',
  title: 'Interview candidates from contest medals',
  catalogueIds: ['lc1811'],
  interpreted: false,
  area: 14,
  concepts: [
    'two rules joined with OR, so a user who meets both appears once',
    'a correlated COUNT for “three or more golds”',
    'a three-way self-join on consecutive ids inside EXISTS',
    'IN over three medal columns',
    'gaps and islands with ROW_NUMBER as the window version',
  ],
  tables: [
    {
      name: 'users',
      meaning: 'People registered on a programming-contest site.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'The user’s number.' },
        { name: 'mail', type: 'text', meaning: 'The user’s e-mail address.' },
        { name: 'name', type: 'text', meaning: 'The user’s display name.' },
      ],
    },
    {
      name: 'contests',
      meaning: 'The site’s weekly contests and their three medal winners. Contest ids are consecutive with none skipped.',
      columns: [
        { name: 'contest_id', type: 'integer', primaryKey: true, meaning: 'The contest’s number; contest n + 1 is the next contest after n.' },
        { name: 'gold_medal', type: 'integer', references: 'users.user_id', meaning: 'User who finished first.' },
        { name: 'silver_medal', type: 'integer', references: 'users.user_id', meaning: 'User who finished second.' },
        { name: 'bronze_medal', type: 'integer', references: 'users.user_id', meaning: 'User who finished third.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Hana medals in contests 1, 2 and 3 in a row; Omar wins gold in contests 2, 4 and 6, which are not consecutive but are three golds. Bea medals in 1, 3 and 4 and Tariq in 2, 3, 5 and 6: many medals, but never three in a row.',
      rows: {
        users: [
          [1, 'hana.kovac@example.com', 'Hana Kovac'],
          [2, 'omar.lind@example.com', 'Omar Lind'],
          [3, 'bea.mwangi@example.com', 'Bea Mwangi'],
          [4, 'tariq.sol@example.com', 'Tariq Sol'],
          [5, 'ines.park@example.com', 'Ines Park'],
        ],
        contests: [
          [1, 1, 2, 3],
          [2, 2, 1, 4],
          [3, 3, 4, 1],
          [4, 2, 5, 3],
          [5, 4, 1, 5],
          [6, 2, 1, 4],
        ],
      },
    },
    {
      id: 'both-rules',
      name: 'One user meets both rules',
      why: 'Lena wins gold three times in a row, satisfying both rules, and must still be listed only once. Ravi and Yusuf medal in four or five contests running, which gives several streak starts but one row each. Zara has a single gold.',
      rows: {
        users: [
          [11, 'lena.fors@example.com', 'Lena Fors'],
          [12, 'ravi.dutt@example.com', 'Ravi Dutt'],
          [13, 'yusuf.ade@example.com', 'Yusuf Ade'],
          [14, 'zara.quill@example.com', 'Zara Quill'],
        ],
        contests: [
          [21, 11, 12, 13],
          [22, 11, 13, 12],
          [23, 11, 12, 13],
          [24, 13, 11, 12],
          [25, 14, 13, 11],
        ],
      },
    },
    {
      id: 'no-candidates',
      name: 'Nobody qualifies',
      why: 'Medals are spread across five users so that nobody wins in three consecutive contests and nobody has more than one gold, so the answer is empty even though user 31 has three medals.',
      rows: {
        users: [
          [31, 'ada.berg@example.com', 'Ada Berg'],
          [32, 'colm.rey@example.com', 'Colm Rey'],
          [33, 'dina.osei@example.com', 'Dina Osei'],
          [34, 'emil.varo@example.com', 'Emil Varo'],
          [35, 'fern.lutz@example.com', 'Fern Lutz'],
        ],
        contests: [
          [41, 31, 32, 33],
          [42, 34, 35, 31],
          [43, 32, 33, 34],
          [44, 35, 31, 32],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['name', 'mail'],
      rows: [['Hana Kovac', 'hana.kovac@example.com'], ['Omar Lind', 'omar.lind@example.com']],
    },
    'both-rules': {
      columns: ['name', 'mail'],
      rows: [['Lena Fors', 'lena.fors@example.com'], ['Ravi Dutt', 'ravi.dutt@example.com'], ['Yusuf Ade', 'yusuf.ade@example.com']],
    },
    'no-candidates': {
      columns: ['name', 'mail'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the name and e-mail address of each candidate.',
      why: 'The recruiting team needs to know who to contact and how.',
      how: 'For the sample this produces Hana Kovac and Omar Lind with their addresses.',
      alternatives: 'Returning user_id as well would help joins later, but the question asks for these two columns.',
      tradeoff: 'Selecting from users directly means each user can appear at most once.',
      when: 'Filtering a table of people by conditions on their activity elsewhere.',
    },
    {
      line: 2,
      what: 'Reads every registered user, calling the table u.',
      why: 'Each user is tested once against both rules, so no duplicates can arise.',
      how: 'The sample has five users, ids 1 to 5.',
      alternatives: 'Building candidate ids from contests and joining users afterwards is the UNION approach.',
      tradeoff: 'Starting from users avoids DISTINCT and makes the one-row-per-user grain explicit.',
      when: 'Any “which people meet rule A or rule B” question.',
    },
    {
      line: 3,
      what: 'Rule 2: counts the contests this user won gold in and keeps them at three or more.',
      why: 'Three golds qualify a user whether or not the contests are consecutive.',
      how: 'Omar (user 2) won gold in contests 2, 4 and 6, so the count is 3 and he qualifies.',
      alternatives: 'A grouped subquery `user_id in (select gold_medal … group by gold_medal having count(*) >= 3)` works too.',
      tradeoff: 'The correlated count runs once per user, which is fine for a small users table.',
      when: 'Checking a per-person count threshold inside WHERE.',
    },
    {
      line: 4,
      what: 'Rule 1, joined with OR: true when at least one streak of three medals exists.',
      why: 'OR keeps a user who meets either rule, and a user meeting both is still one row.',
      how: 'Hana fails rule 2 (no gold count of 3) but passes here through contests 1, 2 and 3.',
      alternatives: 'UNION of two separate queries gives the same set but needs a set operation.',
      tradeoff: 'OR in one WHERE keeps a single SELECT; UNION separates the rules more visibly.',
      when: 'Combining two independent qualifying rules on the same rows.',
    },
    {
      line: 5,
      what: 'Takes each contest as a possible first contest of a streak, called c1.',
      why: 'Every streak of three has a first contest, so trying each contest as the start finds all streaks.',
      how: 'In the sample c1 runs through contests 1 to 6.',
      alternatives: 'A window version numbers each user’s medal contests and groups by id minus row number.',
      tradeoff: 'The self-join is easy to read for a fixed length of three; windows scale to any length.',
      when: 'Finding a fixed number of consecutive rows.',
    },
    {
      line: 6,
      what: 'Pairs each start contest with the contest right after it.',
      why: 'Contest ids are consecutive with no gaps, so the next contest is exactly id + 1.',
      how: 'Contest 1 pairs with 2, contest 5 with 6, and contest 6 finds no partner and drops out.',
      alternatives: 'LEAD(contest_id) over (order by contest_id) gives the next id without a join.',
      tradeoff: 'id + 1 relies on the guarantee of no skipped ids; LEAD would not.',
      when: 'Looking at the next row when ids are known to be gap-free.',
    },
    {
      line: 7,
      what: 'Adds the contest two after the start, completing a window of three contests.',
      why: 'The rule needs three consecutive contests, so three copies of contests are joined.',
      how: 'Contest 1 becomes the triple (1, 2, 3); contest 4 becomes (4, 5, 6).',
      alternatives: 'Using c2.contest_id + 1 instead of c1.contest_id + 2 is the same condition.',
      tradeoff: 'Each extra copy grows the join; for three contests it is still tiny.',
      when: 'Short fixed-length runs of consecutive records.',
    },
    {
      line: 8,
      what: 'Requires the user to hold one of the three medals in the first contest of the triple.',
      why: 'Any medal counts toward the streak, so all three medal columns are checked.',
      how: 'Hana (user 1) is the gold medallist of contest 1, so the triple (1, 2, 3) passes this line.',
      alternatives: 'Three OR-ed equalities say the same thing as IN over three columns.',
      tradeoff: 'IN is shorter; the OR chain makes each column explicit.',
      when: 'Testing whether a value appears in any of several columns.',
    },
    {
      line: 9,
      what: 'Requires a medal for the same user in the second contest of the triple.',
      why: 'The streak breaks if the user missed the podium in any of the three contests.',
      how: 'Hana is the silver medallist of contest 2, so the triple (1, 2, 3) still passes.',
      alternatives: 'An EXISTS per contest would split the test into three subqueries.',
      tradeoff: 'Keeping all three tests in one WHERE is easiest to follow.',
      when: 'Each extra position in a fixed-length streak.',
    },
    {
      line: 10,
      what: 'Requires a medal in the third contest too and closes the EXISTS.',
      why: 'Only when all three contests have the user on the podium is the streak complete.',
      how: 'Hana is bronze in contest 3, so EXISTS is true; Bea fails because she has no medal in contest 2.',
      alternatives: 'A window answer would compare the streak length with count(*) >= 3.',
      tradeoff: 'The self-join is drawable and exact for length three.',
      when: 'Closing a correlated existence test.',
    },
    {
      line: 11,
      what: 'Sorts the candidates by name and ends the statement.',
      why: 'Any order is accepted; alphabetical order is easy to scan.',
      how: 'Hana Kovac comes before Omar Lind.',
      alternatives: 'Ordering by u.user_id would follow registration order.',
      tradeoff: 'Names may repeat in other data; the key would then be a safer order.',
      when: 'Presenting a list of people for a human reader.',
    },
  ],
  alternatives: [
    {
      name: 'Islands with ROW_NUMBER and UNION',
      sql: `select u.name, u.mail
from users u
where u.user_id in (
  select gold_medal from contests group by gold_medal having count(*) >= 3
  union
  select m.user_id
  from (select x.user_id, x.contest_id - row_number() over (partition by x.user_id order by x.contest_id) as grp
        from (select gold_medal as user_id, contest_id from contests
              union all select silver_medal, contest_id from contests
              union all select bronze_medal, contest_id from contests) x) m
  group by m.user_id, m.grp
  having count(*) >= 3)
order by u.name;`,
      verdict: 'equivalent',
      explanation: 'Medals are unpivoted to one row per user per contest; contest_id minus the row number is constant along a run of consecutive contests, so grouping by it finds runs of three or more.',
      readability: 'Harder to read, but the classic gaps-and-islands pattern.',
      performance: 'Scales to any run length without adding self-joins.',
      prefer: 'This when the streak length is large or a parameter; the reference for a fixed three.',
    },
    {
      name: 'UNION ALL of the two rules',
      sql: `select u.name, u.mail
from users u join contests g on g.gold_medal = u.user_id
group by u.user_id, u.name, u.mail
having count(*) >= 3
union all
select distinct u.name, u.mail
from users u
join contests c1 on u.user_id in (c1.gold_medal, c1.silver_medal, c1.bronze_medal)
join contests c2 on c2.contest_id = c1.contest_id + 1 and u.user_id in (c2.gold_medal, c2.silver_medal, c2.bronze_medal)
join contests c3 on c3.contest_id = c1.contest_id + 2 and u.user_id in (c3.gold_medal, c3.silver_medal, c3.bronze_medal);`,
      verdict: 'differs',
      differsOn: ['both-rules'],
      explanation: 'UNION ALL keeps duplicates, so a user who meets both rules is listed twice.',
      readability: 'Each rule is its own clear query.',
      performance: 'Skips the duplicate removal that UNION would do.',
      prefer: 'The reference, or UNION without ALL, so every candidate appears once.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting the gold rule',
      sql: `select u.name, u.mail
from users u
where exists (select 1
              from contests c1
              join contests c2 on c2.contest_id = c1.contest_id + 1
              join contests c3 on c3.contest_id = c1.contest_id + 2
              where u.user_id in (c1.gold_medal, c1.silver_medal, c1.bronze_medal)
                and u.user_id in (c2.gold_medal, c2.silver_medal, c2.bronze_medal)
                and u.user_id in (c3.gold_medal, c3.silver_medal, c3.bronze_medal))
order by u.name;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but Omar, who has three non-consecutive golds, is missing.',
      where: 'The WHERE clause has only the streak rule.',
      why: 'Three golds qualify a user on their own; they do not need to be consecutive.',
      diagnose: 'Count each user’s golds and check anyone with three or more is in the answer.',
      fix: 'Add `or (select count(*) from contests g where g.gold_medal = u.user_id) >= 3`.',
      prevent: 'Turn each rule in the question into its own condition before combining them.',
    },
    {
      name: 'Counting medals instead of finding a streak',
      sql: `select u.name, u.mail
from users u
where (select count(*) from contests g where g.gold_medal = u.user_id) >= 3
   or (select count(*) from contests c
       where u.user_id in (c.gold_medal, c.silver_medal, c.bronze_medal)) >= 3
order by u.name;`,
      errorPattern: null,
      differsOn: ['sample', 'no-candidates'],
      what: 'No error, but users with three scattered medals are wrongly listed.',
      where: 'The second condition counts medals without checking that the contests are consecutive.',
      why: 'Bea medals in contests 1, 3 and 4: three medals, but contest 2 breaks the run.',
      diagnose: 'List a suspicious user’s medal contests and look for a gap.',
      fix: 'Check consecutive contests with the self-join on id + 1 and id + 2.',
      prevent: 'When a rule says “consecutive”, the query must look at neighbours, not totals.',
    },
    {
      name: 'Selecting a column not in GROUP BY',
      sql: `select u.name, u.mail
from users u
join contests g on g.gold_medal = u.user_id
group by u.name
having count(*) >= 3;`,
      errorPattern: 'column "u\\.mail" must appear in the GROUP BY clause or be used in an aggregate function',
      what: 'PostgreSQL refuses the statement.',
      where: '`u.mail` in SELECT while the query groups only by u.name.',
      why: 'PostgreSQL only allows ungrouped columns that are functionally determined by the GROUP BY columns, and name is not a key.',
      diagnose: 'The error names the column that is missing from GROUP BY.',
      fix: 'Group by u.user_id, u.name, u.mail.',
      prevent: 'List every selected non-aggregated column in GROUP BY.',
    },
  ],
  experiments: [
    {
      name: 'Bea fills the gap',
      hypothesis: 'Giving Bea the bronze in contest 5 creates the streak 3, 4, 5 and makes her a candidate.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update contests set bronze_medal = 3 where contest_id = 5'],
      changesResult: true,
      why: 'Bea already has medals in contests 3 and 4, so one more in 5 completes three consecutive contests.',
      conclusion: 'A streak depends on neighbouring contests, so one changed medal can create it.',
    },
    {
      name: 'More than three golds',
      hypothesis: 'Changing `>= 3` to `> 3` in the gold rule removes Omar, who has exactly three golds.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select u.name, u.mail
from users u
where (select count(*) from contests g where g.gold_medal = u.user_id) > 3
   or exists (select 1
              from contests c1
              join contests c2 on c2.contest_id = c1.contest_id + 1
              join contests c3 on c3.contest_id = c1.contest_id + 2
              where u.user_id in (c1.gold_medal, c1.silver_medal, c1.bronze_medal)
                and u.user_id in (c2.gold_medal, c2.silver_medal, c2.bronze_medal)
                and u.user_id in (c3.gold_medal, c3.silver_medal, c3.bronze_medal))
order by u.name;`,
      changesResult: true,
      why: '“Three or more” includes three; a strict comparison needs four.',
      conclusion: 'Read “or more” as >=, and test the exact boundary value.',
    },
  ],
  teaching: {
    scenario: 'A programming-contest site wants to invite strong users to job interviews, using its record of who won the three medals in each weekly contest.',
    statement: 'Return the name and mail of every user who either won any medal in three or more consecutive contests, or won gold in three or more contests (consecutive or not). Each candidate appears once. Any order is accepted.',
    objective: 'Combine a counting rule and a consecutive-run rule with OR, finding runs with a self-join on consecutive ids.',
    assumptions: [
      'Contest ids are consecutive with none skipped, so the contest after n is n + 1.',
      'A user wins at most one medal per contest.',
      'The gold rule does not need the contests to be consecutive.',
    ],
    intuition: 'Test each user against both rules. For the streak, try every contest as the start and check the user is on the podium in it and the next two.',
    construction: [
      'Start from users.',
      'Rule 2: a correlated count of the user’s golds, at least 3.',
      'Rule 1: EXISTS a contest c1 with c1 + 1 and c1 + 2 where the user medals in all three.',
      'Combine the rules with OR and return name and mail.',
    ],
    processing: 'FROM users → WHERE (gold count ≥ 3) OR EXISTS (three consecutive contests with a medal each) → SELECT name, mail → ORDER BY.',
    complexity: 'For each user, one scan of contests for golds and one three-way join of contests: about O(users × contests) with indexes on contest_id.',
    mistakes: [
      'Ignoring the gold rule, or requiring the golds to be consecutive.',
      'Counting medals instead of checking they are consecutive.',
      'UNION ALL, which lists users who meet both rules twice.',
    ],
    hints: [
      'Which contest follows contest 4?',
      'How can you test that one user appears in any of three medal columns?',
      'What happens to a user who meets both rules if you glue two queries together?',
    ],
    edgeCases: [
      'A user meeting both rules: listed once.',
      'A streak longer than three: still listed once.',
      'Three medals with a gap: not a streak.',
      'Nobody qualifies: empty answer.',
    ],
    postgresNotes: [
      'PostgreSQL requires every selected non-aggregated column to be in GROUP BY unless it depends on a grouped key; older MySQL let it slide.',
      'UNION removes duplicates and UNION ALL keeps them, in both databases.',
    ],
    practice: 'Change the rule to four consecutive contests and decide whether the self-join or the window version is easier to adapt.',
  },
};
