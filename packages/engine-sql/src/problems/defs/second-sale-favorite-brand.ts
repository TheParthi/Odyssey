import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select u.user_id as seller_id,
       case when u.favorite_brand = (
              select i.item_brand
              from orders o
              join items i on i.item_id = o.item_id
              where o.seller_id = u.user_id
                and (select count(*) from orders o2
                     where o2.seller_id = o.seller_id
                       and o2.order_date < o.order_date) = 1
            ) then 'yes' else 'no' end as "2nd_item_fav_brand"
from users u
order by u.user_id;`;

export const secondSaleFavoriteBrand: SqlProblemDef = {
  id: 'second-sale-favorite-brand',
  title: 'Was each seller’s second sale their favourite brand?',
  catalogueIds: ['lc1159'],
  interpreted: false,
  area: 14,
  concepts: ['the n-th row per group without a window function', 'a correlated COUNT as a rank', 'a scalar subquery that may return no row', 'CASE with a NULL comparison falls to ELSE'],
  tables: [
    {
      name: 'users',
      meaning: 'Members of a second-hand marketplace for audio gear; every member can buy and sell.',
      columns: [
        { name: 'user_id', type: 'integer', primaryKey: true, meaning: 'Member number.' },
        { name: 'join_date', type: 'date', meaning: 'The day the member joined.' },
        { name: 'favorite_brand', type: 'text', meaning: 'The brand the member named as their favourite.' },
      ],
    },
    {
      name: 'items',
      meaning: 'Catalogue of item models that can be listed.',
      columns: [
        { name: 'item_id', type: 'integer', primaryKey: true, meaning: 'Item model number.' },
        { name: 'item_brand', type: 'text', meaning: 'The brand of the item.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'Completed sales. A seller never sells more than one item on the same day.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number; not necessarily in date order.' },
        { name: 'order_date', type: 'date', meaning: 'The day of the sale.' },
        { name: 'item_id', type: 'integer', references: 'items.item_id', meaning: 'The item model sold.' },
        { name: 'buyer_id', type: 'integer', references: 'users.user_id', meaning: 'The member who bought it.' },
        { name: 'seller_id', type: 'integer', references: 'users.user_id', meaning: 'The member who sold it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'User 1’s second sale is a Lumio, their favourite (yes). User 3’s first sale matches but the second does not (no). User 2 sold once and user 4 never (no). User 5’s second sale matches (yes).',
      rows: {
        users: [
          [1, '2024-01-04', 'Lumio'],
          [2, '2024-01-19', 'Fernhill'],
          [3, '2024-02-02', 'Quillsy'],
          [4, '2024-02-14', 'Brightway'],
          [5, '2024-03-01', 'Fernhill'],
        ],
        items: [
          [1, 'Lumio'],
          [2, 'Fernhill'],
          [3, 'Quillsy'],
          [4, 'Brightway'],
        ],
        orders: [
          [101, '2024-03-02', 2, 4, 1],
          [102, '2024-03-15', 3, 2, 1],
          [103, '2024-03-09', 1, 5, 1],
          [104, '2024-03-05', 2, 1, 2],
          [105, '2024-03-06', 3, 4, 3],
          [106, '2024-03-20', 4, 1, 3],
          [107, '2024-03-21', 1, 2, 5],
          [108, '2024-04-02', 2, 3, 5],
        ],
      },
    },
    {
      id: 'ids-out-of-date-order',
      name: 'Order numbers out of date order',
      why: 'Seller 11’s order numbers do not follow the dates, so “second by order_id” and “second by date” disagree. User 12 buys a lot but sells nothing (no). Seller 13’s favourite only appears on the third sale.',
      rows: {
        users: [
          [11, '2024-05-01', 'Brightway'],
          [12, '2024-05-02', 'Lumio'],
          [13, '2024-05-03', 'Quillsy'],
        ],
        items: [
          [1, 'Lumio'],
          [3, 'Quillsy'],
          [4, 'Brightway'],
        ],
        orders: [
          [201, '2024-06-20', 1, 12, 11],
          [202, '2024-06-03', 1, 12, 11],
          [203, '2024-06-11', 4, 12, 11],
          [204, '2024-06-04', 4, 12, 13],
          [205, '2024-06-08', 1, 12, 13],
          [206, '2024-06-12', 3, 11, 13],
        ],
      },
    },
    {
      id: 'no-members',
      name: 'No members yet',
      why: 'With no users there is nobody to report on, so the answer is empty even though items exist.',
      rows: {
        items: [
          [1, 'Lumio'],
        ],
      },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['seller_id', '2nd_item_fav_brand'],
      rows: [[1, 'yes'], [2, 'no'], [3, 'no'], [4, 'no'], [5, 'yes']],
    },
    'ids-out-of-date-order': {
      columns: ['seller_id', '2nd_item_fav_brand'],
      rows: [[11, 'yes'], [12, 'no'], [13, 'no']],
    },
    'no-members': {
      columns: ['seller_id', '2nd_item_fav_brand'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns every member’s number under the name seller_id.',
      why: 'The answer has one row per member, sellers or not, so it starts from users.',
      how: 'All five sample members appear, including user 4 who never sold anything.',
      alternatives: 'o.seller_id from a joined orders table would be NULL or missing for non-sellers.',
      tradeoff: 'Taking the id from users keeps members with no sales without any special handling.',
      when: 'Per-member reports that must include inactive members.',
    },
    {
      line: 2,
      what: 'Compares the member’s favourite brand with the brand of their second sale.',
      why: 'The answer is yes exactly when the two brands are equal.',
      how: 'User 1’s favourite Lumio is compared with the brand found by the subquery below, also Lumio.',
      alternatives: 'A LEFT JOIN to a ranked orders subquery and a CASE on i.item_brand does the same.',
      tradeoff: 'A scalar subquery keeps one row per user; it must return at most one row.',
      when: 'Looking up one value per row from a related table.',
    },
    {
      line: 3,
      what: 'Inside the subquery, returns the brand of the chosen sale.',
      why: 'The comparison needs the brand, not the item number.',
      how: 'For user 3 the chosen sale is item 4, so this returns Brightway.',
      alternatives: 'Returning i.item_brand = u.favorite_brand as a boolean would push the test inside.',
      tradeoff: 'Returning the brand keeps the subquery reusable and the test visible.',
      when: 'Scalar subqueries that fetch one attribute.',
    },
    {
      line: 4,
      what: 'Reads all sales inside the subquery, calling them o.',
      why: 'The second sale is one of the member’s orders as a seller.',
      how: 'User 1 has three sales in the sample: orders 101, 103 and 102.',
      alternatives: 'A ranked derived table could be read here instead of the raw orders.',
      tradeoff: 'Reading orders directly keeps the query a single SELECT with no window.',
      when: 'Picking one specific row of a child table.',
    },
    {
      line: 5,
      what: 'Attaches the brand of each sold item.',
      why: 'Orders hold only the item number; the brand lives in items.',
      how: 'Order 103 is item 1, whose brand is Lumio.',
      alternatives: 'A second scalar subquery on items would also fetch the brand.',
      tradeoff: 'An inner join is right because every order’s item exists in items.',
      when: 'Resolving a foreign key to a descriptive column.',
    },
    {
      line: 6,
      what: 'Keeps only sales made by the member on the current outer row.',
      why: 'This correlation makes the subquery answer for one member at a time.',
      how: 'For user 1 only orders 101, 102 and 103 remain.',
      alternatives: 'Joining orders to users in the outer query would need a GROUP BY or a filter instead.',
      tradeoff: 'A correlated subquery runs once per member; an index on seller_id keeps it fast.',
      when: 'Per-row lookups that depend on the outer row.',
    },
    {
      line: 7,
      what: 'Starts counting the same seller’s sales that happened earlier than this one.',
      why: 'A sale is the second one exactly when one sale came before it.',
      how: 'For order 103 on 9 March, user 1 has one earlier sale (101 on 2 March).',
      alternatives: 'row_number() over (partition by seller_id order by order_date) = 2 is the window form.',
      tradeoff: 'The counting subquery is quadratic per seller but needs no window functions.',
      when: 'Ranking rows when window functions are not allowed or not drawn.',
    },
    {
      line: 8,
      what: 'Restricts the count to the same seller as the candidate sale.',
      why: 'Earlier sales by other sellers must not count towards this seller’s rank.',
      how: 'For order 103, orders by sellers 2, 3 and 5 are ignored.',
      alternatives: 'o2.seller_id = u.user_id would give the same, since o.seller_id equals u.user_id here.',
      tradeoff: 'Correlating with o keeps the ranking logic self-contained.',
      when: 'Every correlated rank: partition first, then compare.',
    },
    {
      line: 9,
      what: 'Counts only strictly earlier sales and asks for exactly one.',
      why: 'Exactly one earlier sale means this is the second sale; no seller sells twice a day, so there are no ties.',
      how: 'Order 101 has 0 earlier, 103 has 1 and 102 has 2, so only 103 survives for user 1.',
      alternatives: 'Comparing order_id instead of order_date would rank by number, which is wrong in ids-out-of-date-order.',
      tradeoff: 'Strict < is safe here only because a seller has at most one sale per day.',
      when: 'Picking the n-th event by time.',
    },
    {
      line: 10,
      what: 'Answers yes when the brands match and no otherwise, naming the column 2nd_item_fav_brand.',
      why: 'When there is no second sale the subquery is NULL, the comparison is unknown, and CASE falls to ELSE.',
      how: 'Users 2 and 4 get NULL from the subquery and therefore no.',
      alternatives: "coalesce(u.favorite_brand = (…), false) with a CASE on it makes the NULL handling explicit.",
      tradeoff: 'The name starts with a digit, so PostgreSQL needs it in double quotes.',
      when: 'Yes/no flags derived from an optional lookup.',
    },
    {
      line: 11,
      what: 'Reads every member, calling the table u.',
      why: 'Every member must have a row, whether or not they ever sold.',
      how: 'Five members in the sample, three of whom have two or more sales.',
      alternatives: 'Starting from orders would lose members with no sales.',
      tradeoff: 'Start from the table that defines the rows of the answer.',
      when: 'Reports over a whole population.',
    },
    {
      line: 12,
      what: 'Lists members by their member number.',
      why: 'Any order is accepted; member order makes the output easy to check.',
      how: 'Members 1 to 5 in increasing order.',
      alternatives: 'Leaving ORDER BY out is allowed because the order does not matter here.',
      tradeoff: 'A sort costs a little; it makes results reproducible.',
      when: 'Presenting per-member lists.',
    },
  ],
  alternatives: [
    {
      name: 'ROW_NUMBER in a derived table',
      sql: `select u.user_id as seller_id,
       case when u.favorite_brand = i.item_brand then 'yes' else 'no' end as "2nd_item_fav_brand"
from users u
left join (select seller_id, item_id,
                  row_number() over (partition by seller_id order by order_date) as rn
           from orders) o
  on o.seller_id = u.user_id and o.rn = 2
left join items i on i.item_id = o.item_id
order by u.user_id;`,
      verdict: 'equivalent',
      explanation: 'Number each seller’s sales by date, keep number 2 in the join condition, and left-join so members without a second sale stay with NULLs.',
      readability: 'The usual way to pick the n-th row per group.',
      performance: 'One sort of orders instead of a count per order; better on large tables.',
      prefer: 'This in production; the reference when window functions are not available.',
    },
    {
      name: 'Second sale by order number',
      sql: `select u.user_id as seller_id,
       case when u.favorite_brand = (
              select i.item_brand
              from orders o
              join items i on i.item_id = o.item_id
              where o.seller_id = u.user_id
                and (select count(*) from orders o2
                     where o2.seller_id = o.seller_id
                       and o2.order_id < o.order_id) = 1
            ) then 'yes' else 'no' end as "2nd_item_fav_brand"
from users u
order by u.user_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'ids-out-of-date-order'],
      explanation: 'Order numbers are not guaranteed to follow dates. In the sample user 1’s second order by number is 102 (a Quillsy), not 103 (the Lumio sold second), so user 1 flips to no. By date seller 11 sold 202, then 203 (a Brightway, the favourite: yes); by number the second is 202, a Lumio, so this query says no.',
      readability: 'Looks identical.',
      performance: 'The same.',
      prefer: 'The reference: “second” is by date.',
    },
  ],
  debugging: [
    {
      name: 'Unquoted column name starting with a digit',
      sql: `select u.user_id as seller_id, 'no' as 2nd_item_fav_brand
from users u;`,
      errorPattern: 'trailing junk after numeric literal|syntax error',
      what: 'PostgreSQL refuses the statement.',
      where: '`as 2nd_item_fav_brand`.',
      why: 'An identifier cannot start with a digit unless it is quoted; MySQL is more lenient.',
      diagnose: 'A syntax error pointing at the start of the alias.',
      fix: 'Write the alias in double quotes: as "2nd_item_fav_brand".',
      prevent: 'Quote any identifier that starts with a digit or contains capitals you want to keep.',
    },
    {
      name: 'Inner join drops members without a second sale',
      sql: `select u.user_id as seller_id,
       case when u.favorite_brand = i.item_brand then 'yes' else 'no' end as "2nd_item_fav_brand"
from users u
join orders o on o.seller_id = u.user_id
join items i on i.item_id = o.item_id
where (select count(*) from orders o2
       where o2.seller_id = o.seller_id
         and o2.order_date < o.order_date) = 1
order by u.user_id;`,
      errorPattern: null,
      differsOn: ['sample', 'ids-out-of-date-order'],
      what: 'No error, but members with fewer than two sales vanish instead of showing no.',
      where: 'The inner joins and the WHERE condition on the second sale.',
      why: 'A member with no second sale has no row that passes the WHERE, so they are removed.',
      diagnose: 'Fewer output rows than members.',
      fix: 'Start from users and look the second sale up in a subquery or a LEFT JOIN.',
      prevent: 'When every member must appear, never filter the joined child rows in WHERE.',
    },
    {
      name: 'Any later sale instead of the second',
      sql: `select u.user_id as seller_id,
       case when u.favorite_brand = (
              select i.item_brand
              from orders o
              join items i on i.item_id = o.item_id
              where o.seller_id = u.user_id
                and o.order_date > (select min(o2.order_date) from orders o2 where o2.seller_id = u.user_id)
            ) then 'yes' else 'no' end as "2nd_item_fav_brand"
from users u
order by u.user_id;`,
      errorPattern: 'more than one row returned by a subquery used as an expression',
      what: 'PostgreSQL stops with an error at run time.',
      where: 'The scalar subquery after `u.favorite_brand =`.',
      why: 'User 1 has two sales after the first one, so the subquery returns two brands where one value is expected.',
      diagnose: 'A “more than one row returned by a subquery used as an expression” error.',
      fix: 'Pin the subquery to exactly one sale, the one with exactly one earlier sale.',
      prevent: 'Make sure a scalar subquery can return at most one row on every dataset.',
    },
  ],
  experiments: [
    {
      name: 'User 2 sells a second item',
      hypothesis: 'A Fernhill sale on 2024-03-25 makes user 2’s second sale their favourite brand, turning no into yes.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, item_id, buyer_id, seller_id) values (109, '2024-03-25', 2, 3, 2)"],
      changesResult: true,
      why: 'User 2 now has two sales; the later one, a Fernhill, is the second.',
      conclusion: 'Only the member with a new second sale changes.',
    },
    {
      name: 'User 1 sells a fourth item',
      hypothesis: 'A later sale does not change who the second sale was, so the answer stays the same.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, item_id, buyer_id, seller_id) values (110, '2024-04-10', 4, 5, 1)"],
      changesResult: false,
      why: 'Order 103 still has exactly one earlier sale.',
      conclusion: 'Only sales before the second one can change the answer.',
    },
  ],
  teaching: {
    scenario: 'A marketplace for second-hand audio gear wants to know whether its sellers’ second sale was an item of the brand they told us they love, as a signal of who sells what they know.',
    statement: 'For every user, return seller_id and 2nd_item_fav_brand: yes if the brand of the second item they sold (ordered by order date) is their favourite brand, and no otherwise, including when they sold fewer than two items. Any order is accepted.',
    objective: 'Pick the second row per group by date without a window function, and handle members for whom that row does not exist.',
    assumptions: ['No seller sells more than one item on the same day, so the order of a seller’s sales by date has no ties.', 'Order numbers say nothing about time.', 'Every member appears, buyers and non-sellers included.'],
    intuition: 'A sale is someone’s second exactly when one of their sales came earlier; look that sale up for each member, and compare its brand with their favourite.',
    construction: ['Start from users so every member has a row.', 'In a subquery, find the member’s sale with exactly one earlier sale.', 'Fetch that sale’s brand from items.', 'Compare with favorite_brand; a missing sale gives NULL and so no.'],
    processing: 'FROM users → for each row, the scalar subquery runs: FROM orders JOIN items → WHERE seller matches and one earlier sale → its brand → CASE → SELECT → ORDER BY.',
    complexity: 'For each member, each of their sales counts earlier sales: O(u + s²) per seller in the worst case; fine for small data.',
    mistakes: ['Ranking by order_id instead of order_date.', 'An inner join that drops members with fewer than two sales.', 'A subquery that can return several sales.'],
    hints: ['How many sales came before a seller’s second sale?', 'What does a scalar subquery return when no row matches?', 'What does CASE do when its comparison is NULL?'],
    edgeCases: ['A member who never sold: no.', 'A member with one sale: no.', 'Order numbers out of date order.', 'The favourite brand appearing on the first or third sale only: no.', 'No members: empty.'],
    postgresNotes: ['A column name that starts with a digit, like 2nd_item_fav_brand, must be double-quoted in PostgreSQL; MySQL accepts it bare or in backticks.', 'MySQL backticks become double quotes in PostgreSQL.'],
    practice: 'Change the query to report the brand of each member’s second sale, or NULL when there is none.',
  },
};
