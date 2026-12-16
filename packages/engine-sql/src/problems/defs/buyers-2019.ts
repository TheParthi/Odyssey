import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.user_id as buyer_id, u.join_date, count(o.order_id) as orders_in_2019
from users u
left join orders o
  on o.buyer_id = u.user_id and o.order_date >= date '2019-01-01' and o.order_date < date '2020-01-01'
group by u.user_id, u.join_date
order by buyer_id;`;

export const buyers2019: SqlProblemDef = {
  id: 'buyers-2019',
  title: 'Orders each user placed in 2019',
  catalogueIds: ['lc1158'],
  interpreted: false,
  area: 12,
  concepts: ['LEFT JOIN with the date filter in ON', 'why the same filter in WHERE loses the zeros', 'COUNT of the optional side', 'a user as buyer, not as seller'],
  tables: [
    {
      name: 'items',
      meaning: 'Items sold on a second-hand marketplace, with their brand.',
      columns: [
        { name: 'item_id', type: 'integer', primaryKey: true, meaning: 'Item number.' },
        { name: 'item_brand', type: 'text', meaning: 'Brand of the item.' },
      ],
    },
    {
      name: 'users',
      meaning: 'Members of the marketplace; anyone can buy and sell.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Member number.' },
        { name: 'join_date', type: 'date', meaning: 'When they joined.' },
        { name: 'favorite_brand', type: 'text', meaning: 'The brand they like best.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'One row per order: who bought which item from whom, and when.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'order_date', type: 'date', meaning: 'Day of the order.' },
        { name: 'item_id', type: 'integer', references: 'items.item_id', meaning: 'The item.' },
        { name: 'buyer_id', type: 'integer', references: 'users.user_id', meaning: 'Who bought it.' },
        { name: 'seller_id', type: 'integer', references: 'users.user_id', meaning: 'Who sold it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1 bought twice in 2019 and once in 2020; user 2 only sold; user 3 bought once in 2019 — users 2 and 4 must still appear with 0.',
      rows: {
        items: [
          [1, 'Titan'],
          [2, 'Bata'],
          [3, 'Fabindia'],
        ],
        users: [
          [1, '2018-11-02', 'Titan'],
          [2, '2018-12-15', 'Bata'],
          [3, '2019-02-01', 'Fabindia'],
          [4, '2019-06-30', 'Titan'],
        ],
        orders: [
          [1, '2019-03-10', 1, 1, 2],
          [2, '2019-08-21', 2, 1, 3],
          [3, '2020-01-05', 3, 1, 2],
          [4, '2019-05-17', 3, 3, 2],
        ],
      },
    },
    {
      id: 'year-edges',
      name: 'Orders on 31 December and 1 January',
      why: 'An order on 31 December 2019 counts; one on 1 January 2019 counts; ones on 31 December 2018 and 1 January 2020 do not.',
      rows: {
        items: [[1, 'Titan']],
        users: [
          [1, '2018-01-01', 'Titan'],
          [2, '2018-01-01', 'Titan'],
        ],
        orders: [
          [1, '2018-12-31', 1, 1, 2],
          [2, '2019-01-01', 1, 1, 2],
          [3, '2019-12-31', 1, 1, 2],
          [4, '2020-01-01', 1, 1, 2],
        ],
      },
    },
    {
      id: 'no-users',
      name: 'No members',
      why: 'With no members there is nobody to report on, so the answer is empty.',
      rows: { items: [[1, 'Titan']], users: [], orders: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['buyer_id', 'join_date', 'orders_in_2019'],
      rows: [[1, '2018-11-02', 2], [2, '2018-12-15', 0], [3, '2019-02-01', 1], [4, '2019-06-30', 0]],
    },
    'year-edges': {
      columns: ['buyer_id', 'join_date', 'orders_in_2019'],
      rows: [[1, '2018-01-01', 2], [2, '2018-01-01', 0]],
    },
    'no-users': {
      columns: ['buyer_id', 'join_date', 'orders_in_2019'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each member’s id (as buyer_id), join date, and number of 2019 orders they placed as buyer.',
      why: 'The report lists every member with their 2019 buying.',
      how: '`count(o.order_id)` counts only real matched orders; the padded row of a member with none counts 0.',
      alternatives: '`count(*)` would count the padded row as 1.',
      tradeoff: 'COUNT of a column from the optional side is what makes zeros correct.',
      when: 'Per-entity counts where zero is possible.',
    },
    {
      line: 2,
      what: 'Reads every member, calling the table `u`.',
      why: 'Every member must appear, buyers or not.',
      how: 'Four members in the sample.',
      alternatives: 'Starting from orders would only see members who bought.',
      tradeoff: 'Start from the table whose rows must all appear.',
      when: 'Reports that must list everyone.',
    },
    {
      line: 3,
      what: 'Attaches orders, keeping members with no matching order.',
      why: 'A LEFT JOIN pads members with no matching order with NULLs instead of dropping them.',
      how: 'Which orders match is decided by the ON condition on the next line.',
      alternatives: 'An inner join would drop users 2 and 4.',
      tradeoff: 'LEFT JOIN keeps everyone at the cost of NULL-padded rows.',
      when: 'Optional relationships where zero must show.',
    },
    {
      line: 4,
      what: 'Matches only orders this member placed as buyer, dated in 2019.',
      why: 'Putting the year test in ON means an order from another year simply does not match — the member is still kept.',
      how: 'User 1’s 2020 order fails the ON test; user 1 still matches their two 2019 orders.',
      alternatives: 'Putting the year test in WHERE would remove the padded rows and lose members with no 2019 orders.',
      tradeoff: 'In a LEFT JOIN, ON decides matches and WHERE decides rows; that difference is the whole problem.',
      when: 'Filtering the optional side of a LEFT JOIN.',
    },
    {
      line: 5,
      what: 'Makes one group per member.',
      why: 'The count is per member; join_date is grouped so it can be shown.',
      how: 'user_id is the key, so adding join_date does not split groups.',
      alternatives: 'PostgreSQL also accepts grouping by user_id alone, because join_date depends on the key.',
      tradeoff: 'Listing it is explicit and works in every database.',
      when: 'Grouping by a key while showing other columns.',
    },
    {
      line: 6,
      what: 'Orders by member and ends the statement.',
      why: 'Any order is accepted; by id is easy to check.',
      how: '`buyer_id` is the output name.',
      alternatives: 'Order by the count to see the busiest buyers.',
      tradeoff: 'A stable order for comparison.',
      when: 'Per-member reports compared by id.',
    },
  ],
  alternatives: [
    {
      name: 'Count in a subquery per member',
      sql: `select u.user_id as buyer_id, u.join_date,
       (select count(*) from orders o
        where o.buyer_id = u.user_id and o.order_date >= date '2019-01-01' and o.order_date < date '2020-01-01') as orders_in_2019
from users u
order by buyer_id;`,
      verdict: 'equivalent',
      explanation: 'For each member, counts their 2019 orders directly; a member with none gets 0 because count(*) over no rows is 0.',
      readability: 'Very direct.',
      performance: 'One small count per member; fine with an index on buyer_id.',
      prefer: 'Either.',
    },
    {
      name: 'Year filter in WHERE',
      sql: `select u.user_id as buyer_id, u.join_date, count(o.order_id) as orders_in_2019
from users u
left join orders o on o.buyer_id = u.user_id
where o.order_date >= date '2019-01-01' and o.order_date < date '2020-01-01'
group by u.user_id, u.join_date
order by buyer_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'year-edges'],
      explanation: 'WHERE removes the NULL-padded rows (NULL is not a 2019 date), so members with no 2019 order vanish — the LEFT JOIN acts like an inner join.',
      readability: 'Looks equivalent, which is why this mistake is common.',
      performance: 'Same.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'COUNT(*) after the LEFT JOIN',
      sql: `select u.user_id as buyer_id, u.join_date, count(*) as orders_in_2019
from users u
left join orders o
  on o.buyer_id = u.user_id and o.order_date >= date '2019-01-01' and o.order_date < date '2020-01-01'
group by u.user_id, u.join_date
order by buyer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error; members with no 2019 orders show 1 instead of 0.',
      where: '`count(*)`.',
      why: 'COUNT(*) counts the padded row the LEFT JOIN made for them.',
      diagnose: 'Look for members who never bought in 2019 but show 1.',
      fix: 'Count `o.order_id`.',
      prevent: 'After a LEFT JOIN, count a column of the optional table.',
    },
    {
      name: 'Joining on the seller',
      sql: `select u.user_id as buyer_id, u.join_date, count(o.order_id) as orders_in_2019
from users u
left join orders o
  on o.seller_id = u.user_id and o.order_date >= date '2019-01-01' and o.order_date < date '2020-01-01'
group by u.user_id, u.join_date
order by buyer_id;`,
      errorPattern: null,
      differsOn: ['sample', 'year-edges'],
      what: 'No error; the counts are sales, not purchases.',
      where: '`o.seller_id = u.user_id`.',
      why: 'orders references users twice; the question is about the buyer.',
      diagnose: 'User 2 only sells, yet shows orders.',
      fix: 'Join on `o.buyer_id`.',
      prevent: 'When a table references another twice, name the role you need.',
    },
  ],
  experiments: [
    {
      name: 'User 4 buys in December 2019',
      hypothesis: 'A purchase on 31 December 2019 changes user 4 from 0 to 1.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, item_id, buyer_id, seller_id) values (5, '2019-12-31', 2, 4, 1)"],
      why: 'The last day of 2019 is inside the half-open range.',
      conclusion: 'The `< 2020-01-01` end keeps all of 31 December.',
      changesResult: true,
    },
    {
      name: 'Move the year test to WHERE',
      hypothesis: 'The same test in WHERE removes users 2 and 4.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select u.user_id as buyer_id, u.join_date, count(o.order_id) as orders_in_2019
from users u
left join orders o on o.buyer_id = u.user_id
where o.order_date >= date '2019-01-01' and o.order_date < date '2020-01-01'
group by u.user_id, u.join_date
order by buyer_id;`,
      why: 'Their padded rows have a NULL date, which fails the WHERE test, so their groups never form.',
      conclusion: 'ON filters matches; WHERE filters rows. For LEFT JOINs that is not the same.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A second-hand marketplace reviews 2019: for every member, how many orders did they place as a buyer that year?',
    statement: 'For every user, return buyer_id (their user_id), join_date and orders_in_2019, the number of orders they placed as buyer in 2019 — 0 if none. Any order is accepted.',
    objective: 'Put a filter on the optional side of a LEFT JOIN in the ON clause so that zeros survive.',
    assumptions: ['Every order has a buyer and a seller who are members.', 'Dates have no time part.'],
    intuition: 'Attach to every member only their 2019 purchases, then count those purchases.',
    construction: ['Start from users.', 'LEFT JOIN orders on buyer and year in ON.', 'Group by member.', 'Count o.order_id.'],
    processing: 'FROM users → LEFT JOIN orders (ON buyer and 2019) → GROUP BY user_id, join_date → SELECT count(o.order_id) → ORDER BY.',
    complexity: 'One join and one grouping pass: about O(u + o).',
    mistakes: ['Year filter in WHERE, which loses members with no 2019 orders.', 'COUNT(*) after a LEFT JOIN.', 'Joining on seller_id.'],
    hints: ['Where should the year test go so that members are not lost?', 'What does COUNT(*) count for a member with no orders?', 'Which column says who bought?'],
    edgeCases: ['Orders on 1 January and 31 December 2019 count.', 'A member with only 2020 orders shows 0.', 'No members: empty.'],
    postgresNotes: ['MySQL’s YEAR(order_date) = 2019 becomes EXTRACT(YEAR FROM order_date) = 2019 or a date range in PostgreSQL.'],
    practice: 'Add a column with how many orders each member sold in 2019.',
  },
};
