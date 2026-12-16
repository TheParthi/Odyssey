import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select w.week_of_month, m.membership,
       coalesce(sum(p.amount_spend), 0) as total_amount
from generate_series(1, 4) as w(week_of_month)
cross join (values ('Premium'), ('VIP')) as m(membership)
left join users u on u.membership = m.membership
left join purchases p on p.user_id = u.user_id
                     and extract(isodow from p.purchase_date) = 5
                     and (extract(day from p.purchase_date)::int + 6) / 7 = w.week_of_month
group by w.week_of_month, m.membership
order by w.week_of_month, m.membership;`;

export const fridayPremiumVipSpendByWeek: SqlProblemDef = {
  id: 'friday-premium-vip-spend-by-week',
  title: 'Friday spending of Premium and VIP members, week by week',
  catalogueIds: ['lc3118'],
  interpreted: false,
  area: 10,
  concepts: ['a grid of weeks × memberships built with generate_series and VALUES', 'LEFT JOIN conditions that keep empty cells', 'ISO weekday and week of month from a date', 'COALESCE turns a missing sum into 0'],
  tables: [
    {
      name: 'users',
      meaning: 'Members of a supermarket’s loyalty scheme and their tier.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Member number.' },
        { name: 'membership', type: 'text', meaning: "Tier of the member: 'Standard', 'Premium' or 'VIP'." },
      ],
    },
    {
      name: 'purchases',
      meaning: 'Purchases made by members in November 2023. One member can buy several times on one day.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, references: 'users.user_id', meaning: 'Member who made the purchase.' },
        { name: 'purchase_date', type: 'date', primaryKey: true, meaning: 'Day of the purchase, always in November 2023.' },
        { name: 'amount_spend', type: 'integer', primaryKey: true, meaning: 'Amount paid, in rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Premium members spend on the first and fourth Fridays and a VIP on the second and fourth; a Standard Friday purchase and a VIP Saturday purchase are ignored, and every empty cell shows 0.',
      rows: {
        users: [
          [1, 'Premium'],
          [2, 'VIP'],
          [3, 'Standard'],
          [4, 'Premium'],
          [5, 'VIP'],
        ],
        purchases: [
          [1, '2023-11-03', 1200],
          [4, '2023-11-03', 800],
          [2, '2023-11-10', 2500],
          [3, '2023-11-10', 900],
          [2, '2023-11-11', 4000],
          [5, '2023-11-24', 1750],
          [1, '2023-11-24', 300],
        ],
      },
    },
    {
      id: 'same-friday-twice',
      name: 'Two purchases on one Friday, and near misses',
      why: 'Member 7 buys twice on Friday 17 November and both count; Thursday 16 and Thursday 30 November and Wednesday 1 November do not, and a member with no purchases changes nothing.',
      rows: {
        users: [
          [7, 'VIP'],
          [8, 'Premium'],
          [9, 'Premium'],
          [10, 'VIP'],
        ],
        purchases: [
          [7, '2023-11-17', 600],
          [7, '2023-11-17', 450],
          [8, '2023-11-17', 150],
          [8, '2023-11-30', 5000],
          [9, '2023-11-01', 700],
          [7, '2023-11-16', 333],
        ],
      },
    },
    {
      id: 'no-data',
      name: 'No members and no purchases',
      why: 'With both tables empty all eight week-and-tier cells must still appear, each with a total of 0.',
      rows: { users: [], purchases: [] },
    },
  ],
  fixedRows: 8,
  orderMatters: true,
  traceRefused: 'The FROM clause has a comma join, a subquery or a function call, which this trace does not take apart.',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['week_of_month', 'membership', 'total_amount'],
      rows: [[1, 'Premium', 2000], [1, 'VIP', 0], [2, 'Premium', 0], [2, 'VIP', 2500], [3, 'Premium', 0], [3, 'VIP', 0], [4, 'Premium', 300], [4, 'VIP', 1750]],
    },
    'same-friday-twice': {
      columns: ['week_of_month', 'membership', 'total_amount'],
      rows: [[1, 'Premium', 0], [1, 'VIP', 0], [2, 'Premium', 0], [2, 'VIP', 0], [3, 'Premium', 150], [3, 'VIP', 1050], [4, 'Premium', 0], [4, 'VIP', 0]],
    },
    'no-data': {
      columns: ['week_of_month', 'membership', 'total_amount'],
      rows: [[1, 'Premium', 0], [1, 'VIP', 0], [2, 'Premium', 0], [2, 'VIP', 0], [3, 'Premium', 0], [3, 'VIP', 0], [4, 'Premium', 0], [4, 'VIP', 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the week number and the membership tier of each cell of the grid.',
      why: 'Both come from the generated grid, so they exist even when nobody bought anything.',
      how: 'The sample answer starts with week 1, Premium and week 1, VIP.',
      alternatives: 'Taking u.membership instead would be NULL for a tier with no members at all, as in the empty case.',
      tradeoff: 'Read labels from the side of the join that always has rows.',
      when: 'Reports that must list every combination of two dimensions.',
    },
    {
      line: 2,
      what: 'Adds up the matching Friday purchases of the cell, giving 0 when there are none.',
      why: 'SUM over only NULLs is NULL, but the question asks for 0 in empty cells.',
      how: 'Week 1, Premium: members 1 and 4 spent 1200 + 800 = 2000; week 1, VIP has only NULL rows and becomes 0.',
      alternatives: 'sum(coalesce(p.amount_spend, 0)) gives the same result by adding zeros.',
      tradeoff: 'COALESCE around the SUM makes it obvious where the 0 comes from.',
      when: 'Totals that must show 0 rather than NULL.',
    },
    {
      line: 3,
      what: 'Generates the week numbers 1 to 4 and calls the column week_of_month.',
      why: 'The Fridays of November 2023 fall on days 3, 10, 17 and 24, which are weeks 1 to 4.',
      how: 'generate_series(1, 4) gives four rows: 1, 2, 3 and 4.',
      alternatives: 'A recursive CTE counting from 1 to 4, as the MySQL solution does, or VALUES (1), (2), (3), (4).',
      tradeoff: 'generate_series is the shortest PostgreSQL form; the recursive CTE is portable.',
      when: 'Whenever a list of numbers must exist independently of the data.',
    },
    {
      line: 4,
      what: 'Pairs every week with both tiers, making an 8-cell grid.',
      why: 'Every week must be reported for Premium and for VIP, even with no spending.',
      how: '4 weeks × 2 tiers = 8 rows before any purchase is attached.',
      alternatives: "A small table of tiers, or select distinct membership from users where membership <> 'Standard' (which loses tiers with no members).",
      tradeoff: 'Writing the two tiers out keeps them even when the users table is empty.',
      when: 'Building the full set of output rows up front.',
    },
    {
      line: 5,
      what: 'Attaches the members of each tier to every cell, keeping cells whose tier has no members.',
      why: 'Purchases only name a member, so the member’s tier is needed to put a purchase in the right cell.',
      how: 'The Premium cells each pick up members 1 and 4; the VIP cells pick up 2 and 5; member 3 joins no cell.',
      alternatives: 'Joining purchases to users first, in a subquery, and then left-joining that to the grid.',
      tradeoff: 'Two chained LEFT JOINs avoid a subquery but multiply the grid by members before filtering.',
      when: 'Filling a grid through a lookup table.',
    },
    {
      line: 6,
      what: 'Attaches each member’s purchases, keeping members who bought nothing that matches.',
      why: 'A LEFT JOIN with every condition in ON keeps the cell even when nothing matches.',
      how: 'Member 2 in the week 2 VIP cell finds the 2500 on 10 November.',
      alternatives: 'An inner join here would drop every member without a matching purchase, and with it the empty cells.',
      tradeoff: 'Every purchase condition must stay in ON; moving one to WHERE turns this back into an inner join.',
      when: 'Conditional matching where empty matches must survive.',
    },
    {
      line: 7,
      what: 'Only purchases made on a Friday match.',
      why: 'The report is about Fridays; in ISO numbering Monday is 1 and Friday is 5.',
      how: 'Saturday 11 November has ISO weekday 6, so member 2’s 4000 is left out.',
      alternatives: 'extract(dow …) = 5 also means Friday (Sunday is 0 there); MySQL’s DAYOFWEEK uses 6 for Friday.',
      tradeoff: 'isodow avoids the Sunday-first confusion between numbering schemes.',
      when: 'Any weekday filter on dates.',
    },
    {
      line: 8,
      what: 'The purchase must fall in the cell’s week of the month.',
      why: 'Days 1–7 are week 1, days 8–14 week 2 and so on, which is the day plus 6, divided by 7 with integer division.',
      how: '24 November gives (24 + 6) / 7 = 4, so the 1750 and the 300 land in week 4.',
      alternatives: 'ceil(extract(day from p.purchase_date) / 7) gives the same week number.',
      tradeoff: 'The integer form avoids decimals; CEIL reads more like the definition.',
      when: 'Week-of-month counted from the first day of the month.',
    },
    {
      line: 9,
      what: 'Makes one group per week and tier.',
      why: 'Each of the eight cells is one output row with one total.',
      how: 'Week 4, VIP collects member 5’s 1750 and member 2’s NULL row.',
      alternatives: 'group by 1, 2 refers to the output columns by position and means the same.',
      tradeoff: 'Naming the columns is safer if the SELECT list changes.',
      when: 'Per-cell totals over a generated grid.',
    },
    {
      line: 10,
      what: 'Sorts by week, then by tier, and ends the statement.',
      why: 'The answer is ordered by week_of_month and then membership, both ascending.',
      how: "'Premium' sorts before 'VIP', so each week shows Premium first.",
      alternatives: 'order by 1, 2 is the same order by column position.',
      tradeoff: 'Both keys are needed; the week alone would leave the two tiers in any order.',
      when: 'Grids presented row by row.',
    },
  ],
  alternatives: [
    {
      name: 'Recursive CTE, as in MySQL',
      sql: `with recursive t as (
  select 1 as week_of_month
  union all
  select week_of_month + 1 from t where week_of_month < 4
), m as (
  select 'Premium' as membership
  union all
  select 'VIP'
), p as (
  select (extract(day from pu.purchase_date)::int + 6) / 7 as week_of_month, u.membership, pu.amount_spend
  from purchases pu
  join users u on u.user_id = pu.user_id
  where extract(isodow from pu.purchase_date) = 5
)
select t.week_of_month, m.membership, coalesce(sum(p.amount_spend), 0) as total_amount
from t
cross join m
left join p on p.week_of_month = t.week_of_month and p.membership = m.membership
group by t.week_of_month, m.membership
order by t.week_of_month, m.membership;`,
      verdict: 'equivalent',
      explanation: 'Builds the weeks with a recursive CTE, the tiers with a UNION, and the Friday purchases in a third CTE before joining them to the grid.',
      readability: 'Longer, but each piece has a name.',
      performance: 'The same small amount of work.',
      prefer: 'This form when the query must also run on MySQL 8; generate_series on PostgreSQL.',
    },
    {
      name: 'Friday filter in WHERE',
      sql: `select w.week_of_month, m.membership,
       coalesce(sum(p.amount_spend), 0) as total_amount
from generate_series(1, 4) as w(week_of_month)
cross join (values ('Premium'), ('VIP')) as m(membership)
left join users u on u.membership = m.membership
left join purchases p on p.user_id = u.user_id
                     and (extract(day from p.purchase_date)::int + 6) / 7 = w.week_of_month
where extract(isodow from p.purchase_date) = 5
group by w.week_of_month, m.membership
order by w.week_of_month, m.membership;`,
      verdict: 'differs',
      differsOn: ['sample', 'same-friday-twice', 'no-data'],
      explanation: 'WHERE runs after the joins and removes the NULL rows of empty cells, so only cells with Friday spending remain.',
      readability: 'Looks harmless.',
      performance: 'Slightly less work, for the wrong answer.',
      prefer: 'The reference: conditions on the optional side of a LEFT JOIN belong in ON.',
    },
  ],
  debugging: [
    {
      name: 'MySQL DAYOFWEEK',
      sql: `select w.week_of_month, m.membership, coalesce(sum(p.amount_spend), 0) as total_amount
from generate_series(1, 4) as w(week_of_month)
cross join (values ('Premium'), ('VIP')) as m(membership)
left join users u on u.membership = m.membership
left join purchases p on p.user_id = u.user_id and dayofweek(p.purchase_date) = 6
group by w.week_of_month, m.membership;`,
      errorPattern: 'function dayofweek\\(date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`dayofweek(p.purchase_date)`.',
      why: 'DAYOFWEEK is a MySQL function; PostgreSQL extracts the weekday with EXTRACT(isodow …) or EXTRACT(dow …).',
      diagnose: 'A "function … does not exist" error naming the MySQL function.',
      fix: 'Use extract(isodow from p.purchase_date) = 5 for Friday.',
      prevent: 'Translate MySQL date functions to EXTRACT, to_char and interval arithmetic.',
    },
    {
      name: 'Keeping MySQL’s Friday number',
      sql: `select w.week_of_month, m.membership,
       coalesce(sum(p.amount_spend), 0) as total_amount
from generate_series(1, 4) as w(week_of_month)
cross join (values ('Premium'), ('VIP')) as m(membership)
left join users u on u.membership = m.membership
left join purchases p on p.user_id = u.user_id
                     and extract(dow from p.purchase_date) = 6
                     and (extract(day from p.purchase_date)::int + 6) / 7 = w.week_of_month
group by w.week_of_month, m.membership
order by w.week_of_month, m.membership;`,
      errorPattern: null,
      differsOn: ['sample', 'same-friday-twice'],
      what: 'No error, but Saturday purchases are reported and Friday purchases vanish: week 2, VIP shows 4000.',
      where: '`extract(dow …) = 6`.',
      why: 'MySQL’s DAYOFWEEK gives Friday 6, but PostgreSQL’s dow gives Friday 5 and Saturday 6.',
      diagnose: 'Run select purchase_date, extract(dow from purchase_date) for a known Friday.',
      fix: 'Use extract(isodow …) = 5 (or dow = 5).',
      prevent: 'Check the weekday numbering of every dialect against a known date.',
    },
  ],
  experiments: [
    {
      name: 'Member 4 drops to Standard',
      hypothesis: 'Week 1, Premium falls from 2000 to 1200.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update users set membership = 'Standard' where user_id = 4"],
      changesResult: true,
      why: 'Member 4’s 800 now belongs to a tier that is not reported.',
      conclusion: 'A purchase is placed by the buyer’s current tier through the users table.',
    },
    {
      name: 'A Thursday purchase',
      hypothesis: 'A purchase on Thursday 23 November changes nothing.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into purchases (user_id, purchase_date, amount_spend) values (5, '2023-11-23', 999)"],
      changesResult: false,
      why: '23 November has ISO weekday 4, so the purchase fails the Friday condition and joins no cell.',
      conclusion: 'The weekday test in ON filters purchases without removing any cell.',
    },
  ],
  teaching: {
    scenario: 'A supermarket runs Friday offers for its loyalty members and wants to see, for each Friday of November 2023, how much its Premium and its VIP members spent.',
    statement: 'For each week of November 2023 (week 1 = days 1–7, and so on) return week_of_month, membership and total_amount: the total spent on that week’s Friday by Premium members and by VIP members. Show 0 when a tier spent nothing. Order by week_of_month, then membership.',
    objective: 'Build a complete grid of weeks and tiers, then attach the matching purchases with LEFT JOINs so empty cells survive as 0.',
    assumptions: ['Week of month is the day of the month divided by 7, rounded up.', 'November 2023 has four Fridays (3, 10, 17, 24), so weeks 1 to 4 are reported.', 'Standard members are not reported.'],
    intuition: 'The answer’s eight rows are known before looking at the data, so make them first and then pour the Friday purchases into them.',
    construction: ['Generate weeks 1 to 4.', 'Cross join them with the two tiers.', 'LEFT JOIN the members of each tier.', 'LEFT JOIN their purchases on Fridays of the same week.', 'Sum with COALESCE, group by week and tier, and sort.'],
    processing: 'FROM weeks × tiers → LEFT JOIN users → LEFT JOIN purchases (Friday, same week) → GROUP BY week, tier → SELECT COALESCE(SUM) → ORDER BY.',
    complexity: 'The grid has 8 cells; each joins the tier’s members and their purchases, so about O(8 × members per tier + purchases).',
    mistakes: ['Starting from purchases, which loses empty weeks and tiers.', 'Putting the Friday test in WHERE, which removes empty cells.', 'Using MySQL’s Friday number 6 with PostgreSQL’s dow.'],
    hints: ['How many rows must the answer have, whatever the data?', 'Where must a condition on the right side of a LEFT JOIN go?', 'Which number is Friday in extract(isodow …)?'],
    edgeCases: ['A week with no spending for a tier: 0.', 'Two purchases by one member on one Friday: both count.', 'Thursday 30 November: not a Friday.', 'Standard members: ignored.', 'Empty tables: eight rows of 0.'],
    postgresNotes: ['MySQL’s DAYOFWEEK (Friday = 6) becomes EXTRACT(isodow …) = 5 or EXTRACT(dow …) = 5 in PostgreSQL.', 'Neither dialect has a week-of-month function; compute it from the day of the month.', 'MySQL’s recursive CTE for numbers 1 to 4 can be generate_series(1, 4) in PostgreSQL.', 'The MySQL ENUM column becomes text here (a CHECK constraint or an enum type would also work).'],
    practice: 'Add Standard members as a third tier and also report how many purchases each cell contains.',
  },
};
